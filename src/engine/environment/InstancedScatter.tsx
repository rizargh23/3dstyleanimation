import type React from 'react';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type {
  InstancedScatterKind,
  InstancedScatterSpec,
  ProceduralTerrainSpec,
} from '../../schema/quality';
import { getStylizedToonMaterial, useLightingMood } from '../core/materials';
import { createRng, lerp, range, smoothstepRange } from '../core/prng';
import { getTerrainHeight } from './ProceduralTerrain';

export interface ScatterInstance {
  x: number;
  y: number;
  z: number;
  rotY: number;
  scale: number;
  colorHex: string;
  chunkKey: string;
}

interface ScatterKindDefaults {
  seed: number;
  scaleRange: [number, number];
  palette: string[];
  trunkColor?: string;
  swayScale: number;
  distantFloor: number;
}

const SCATTER_DEFAULTS: Record<InstancedScatterKind, ScatterKindDefaults> = {
  'pine-trees': {
    seed: 9101,
    scaleRange: [0.85, 1.48],
    palette: ['#2D4A36', '#35563E', '#253E2E', '#3D6246'],
    trunkColor: '#543C2A',
    swayScale: 0.045,
    distantFloor: 0.62,
  },
  'olive-trees': {
    seed: 9203,
    scaleRange: [0.82, 1.32],
    palette: ['#627248', '#738258', '#56663E', '#7F8D65'],
    trunkColor: '#66533F',
    swayScale: 0.036,
    distantFloor: 0.62,
  },
  'palm-trees': {
    seed: 9307,
    scaleRange: [0.88, 1.38],
    palette: ['#4D7336', '#5C823F', '#3F632C', '#6B8F48'],
    trunkColor: '#7A5B3E',
    swayScale: 0.068,
    distantFloor: 0.62,
  },
  boulders: {
    seed: 9409,
    scaleRange: [0.55, 1.55],
    palette: ['#6B6258', '#5D554E', '#7A7065', '#524C48'],
    swayScale: 0,
    distantFloor: 0.56,
  },
  'grass-tufts': {
    seed: 9511,
    scaleRange: [0.7, 1.35],
    palette: ['#6E8444', '#7E9450', '#5E7238', '#8FA05C'],
    swayScale: 0.14,
    distantFloor: 0.25,
  },
  'desert-scrub': {
    seed: 9613,
    scaleRange: [0.68, 1.32],
    palette: ['#645C3A', '#736842', '#574F31', '#82734A'],
    swayScale: 0.09,
    distantFloor: 0.35,
  },
};

function blendHexColors(a: string, b: string, amount: number): string {
  const ca = new THREE.Color(a);
  const cb = new THREE.Color(b);
  ca.lerp(cb, amount);
  return `#${ca.getHexString()}`;
}

/**
 * Pure deterministic scatter generator (Node/Vitest safe — zero WebGL required).
 * Respects `excludeZones`, `minRadius`, `alignToTerrain`, and `maxCountBudget`.
 */
export function generateScatterInstances(
  spec: InstancedScatterSpec,
  terrain?: ProceduralTerrainSpec,
  maxCountBudget?: number
): ScatterInstance[] {
  const defaults = SCATTER_DEFAULTS[spec.kind];
  const requestedCount = Math.max(0, Math.floor(spec.count));
  const count =
    maxCountBudget !== undefined
      ? Math.max(0, Math.min(requestedCount, Math.floor(maxCountBudget)))
      : requestedCount;

  if (count === 0) return [];

  const rng = createRng(spec.seed ?? defaults.seed);
  const areaWidth = spec.areaWidth ?? 68;
  const areaDepth = spec.areaDepth ?? 68;
  const [centerX, centerZ] = spec.center ?? [0, 0];
  const minRadius = Math.max(0, spec.minRadius ?? 6.0);
  const [minScale, maxScale] = spec.scaleRange ?? defaults.scaleRange;
  const excludeZones = spec.excludeZones ?? [];
  const alignToTerrain = spec.alignToTerrain !== false;

  const instances: ScatterInstance[] = [];
  const maxAttempts = Math.max(count * 14, 120);
  let attempts = 0;

  while (instances.length < count && attempts < maxAttempts) {
    attempts += 1;
    const x = centerX + range(rng, -areaWidth * 0.5, areaWidth * 0.5);
    const z = centerZ + range(rng, -areaDepth * 0.5, areaDepth * 0.5);

    if (Math.hypot(x - centerX, z - centerZ) < minRadius) {
      continue;
    }

    let excluded = false;
    for (let j = 0; j < excludeZones.length; j++) {
      const [ex, ez, er] = excludeZones[j];
      if (Math.hypot(x - ex, z - ez) < er) {
        excluded = true;
        break;
      }
    }
    if (excluded) continue;

    const y = alignToTerrain && terrain ? getTerrainHeight(x, z, terrain) : (terrain?.yOffset ?? 0);
    const rotY = range(rng, 0, Math.PI * 2);
    const scale = range(rng, minScale, maxScale);
    const baseHex = defaults.palette[Math.floor(rng() * defaults.palette.length)];
    const colorHex = spec.colorTint ? blendHexColors(baseHex, spec.colorTint, 0.35) : baseHex;
    const chunkKey = `${Math.floor(x / 8)}_${Math.floor(z / 8)}`;

    instances.push({ x, y, z, rotY, scale, colorHex, chunkKey });
  }

  return instances;
}

/**
 * Merges an array of BufferGeometries into a single non-indexed BufferGeometry
 * containing position + normal attributes. Disposes every input part safely.
 */
function mergePartGeometries(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const normalized = parts.map((raw) => {
    const g = raw.index ? raw.toNonIndexed() : raw.clone();
    if (!g.getAttribute('normal')) {
      g.computeVertexNormals();
    }
    raw.dispose();
    return g;
  });

  let totalVerts = 0;
  for (const g of normalized) {
    totalVerts += g.getAttribute('position').count;
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  let offset = 0;

  for (const g of normalized) {
    const p = g.getAttribute('position');
    const n = g.getAttribute('normal');
    for (let i = 0; i < p.count; i++) {
      const dst = (offset + i) * 3;
      positions[dst] = p.getX(i);
      positions[dst + 1] = p.getY(i);
      positions[dst + 2] = p.getZ(i);
      normals[dst] = n.getX(i);
      normals[dst + 1] = n.getY(i);
      normals[dst + 2] = n.getZ(i);
    }
    offset += p.count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.computeBoundingSphere();
  return merged;
}

interface ScatterGeometryBundle {
  primary: THREE.BufferGeometry;
  trunk: THREE.BufferGeometry | null;
}

function buildScatterGeometries(kind: InstancedScatterKind): ScatterGeometryBundle {
  switch (kind) {
    case 'pine-trees': {
      const trunk = new THREE.CylinderGeometry(0.11, 0.2, 1.35, 7);
      trunk.translate(0, 0.65, 0);

      const tier1 = new THREE.ConeGeometry(1.18, 1.75, 7);
      tier1.translate(0, 1.65, 0);
      const tier2 = new THREE.ConeGeometry(0.92, 1.6, 7);
      tier2.translate(0, 2.55, 0);
      tier2.rotateY(0.45);
      const tier3 = new THREE.ConeGeometry(0.62, 1.4, 7);
      tier3.translate(0, 3.35, 0);
      tier3.rotateY(0.9);

      return {
        primary: mergePartGeometries([tier1, tier2, tier3]),
        trunk: mergePartGeometries([trunk]),
      };
    }

    case 'olive-trees': {
      const trunkMain = new THREE.CylinderGeometry(0.13, 0.24, 1.45, 7);
      trunkMain.rotateZ(0.08);
      trunkMain.translate(0, 0.68, 0);
      const branchA = new THREE.CylinderGeometry(0.07, 0.11, 0.72, 6);
      branchA.rotateZ(-0.55);
      branchA.translate(0.24, 1.25, 0.08);
      const branchB = new THREE.CylinderGeometry(0.06, 0.1, 0.66, 6);
      branchB.rotateZ(0.5);
      branchB.translate(-0.22, 1.22, -0.06);

      const puffA = new THREE.DodecahedronGeometry(0.76, 0);
      puffA.scale(1.22, 0.78, 1.05);
      puffA.translate(0, 1.88, 0);
      const puffB = new THREE.DodecahedronGeometry(0.58, 0);
      puffB.scale(1.12, 0.74, 0.96);
      puffB.translate(0.56, 1.68, 0.2);
      const puffC = new THREE.DodecahedronGeometry(0.54, 0);
      puffC.scale(1.08, 0.72, 1.0);
      puffC.translate(-0.52, 1.72, -0.18);
      const puffD = new THREE.DodecahedronGeometry(0.48, 0);
      puffD.scale(1.0, 0.7, 0.95);
      puffD.translate(0.12, 2.28, -0.14);

      return {
        primary: mergePartGeometries([puffA, puffB, puffC, puffD]),
        trunk: mergePartGeometries([trunkMain, branchA, branchB]),
      };
    }

    case 'palm-trees': {
      const segs: THREE.BufferGeometry[] = [];
      let cx = 0;
      let cy = 0;
      for (let i = 0; i < 4; i++) {
        const seg = new THREE.CylinderGeometry(0.11 - i * 0.012, 0.15 - i * 0.014, 0.92, 6);
        const tilt = 0.08 + i * 0.05;
        seg.rotateZ(tilt);
        seg.translate(cx - Math.sin(tilt) * 0.22, cy + 0.44, 0);
        segs.push(seg);
        cx -= Math.sin(tilt) * 0.56;
        cy += Math.cos(tilt) * 0.86;
      }

      const fronds: THREE.BufferGeometry[] = [];
      const frondCount = 6;
      for (let i = 0; i < frondCount; i++) {
        const angle = (i / frondCount) * Math.PI * 2;
        const frond = new THREE.ConeGeometry(0.28, 1.55, 4);
        frond.scale(1.0, 1.0, 0.3);
        frond.rotateZ(-1.18);
        frond.translate(0.68, -0.12, 0);
        frond.rotateY(angle);
        frond.translate(cx, cy + 0.05, 0);
        fronds.push(frond);
      }

      return {
        primary: mergePartGeometries(fronds),
        trunk: mergePartGeometries(segs),
      };
    }

    case 'boulders': {
      const main = new THREE.DodecahedronGeometry(0.62, 0);
      main.scale(1.22, 0.72, 1.04);
      main.translate(0, 0.32, 0);
      const side = new THREE.DodecahedronGeometry(0.36, 0);
      side.scale(1.12, 0.68, 0.92);
      side.rotateY(0.8);
      side.translate(0.46, 0.18, 0.22);
      return {
        primary: mergePartGeometries([main, side]),
        trunk: null,
      };
    }

    case 'grass-tufts': {
      const blades: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 5; i++) {
        const angle = (i / 5) * Math.PI * 2 + 0.2;
        const h = 0.42 + (i % 2) * 0.16;
        const blade = new THREE.ConeGeometry(0.06, h, 4);
        blade.translate(0, h * 0.5, 0);
        blade.rotateZ(0.28 + (i % 3) * 0.06);
        blade.rotateY(angle);
        blades.push(blade);
      }
      return {
        primary: mergePartGeometries(blades),
        trunk: null,
      };
    }

    case 'desert-scrub': {
      const parts: THREE.BufferGeometry[] = [];
      const offsets: Array<[number, number, number, number]> = [
        [0, 0.24, 0, 0.34],
        [0.24, 0.18, 0.14, 0.25],
        [-0.22, 0.2, -0.1, 0.24],
        [0.08, 0.22, -0.22, 0.2],
      ];
      for (const [ox, oy, oz, r] of offsets) {
        const clump = new THREE.DodecahedronGeometry(r, 0);
        clump.scale(1.18, 0.72, 1.05);
        clump.translate(ox, oy, oz);
        parts.push(clump);
      }
      return {
        primary: mergePartGeometries(parts),
        trunk: null,
      };
    }
  }
}

export interface InstancedScatterProps {
  spec: InstancedScatterSpec;
  terrain?: ProceduralTerrainSpec;
  maxInstances?: number;
  timeSec?: number;
  windStrength?: number;
}

/**
 * High-efficiency Stylized Instanced Scatter (Engine3D v4.0).
 * Renders hundreds of terrain-aligned foliage/rock props in 1–2 GPU draw calls
 * with deterministic wind sway, per-instance color variation, and smooth distance LOD taper.
 */
export const InstancedScatter: React.FC<InstancedScatterProps> = ({
  spec,
  terrain,
  maxInstances,
  timeSec = 0,
  windStrength = 0.35,
}) => {
  const mood = useLightingMood();
  const primaryRef = useRef<THREE.InstancedMesh>(null);
  const trunkRef = useRef<THREE.InstancedMesh>(null);

  const defaults = SCATTER_DEFAULTS[spec.kind];
  const instances = useMemo(
    () => generateScatterInstances(spec, terrain, maxInstances),
    [spec, terrain, maxInstances]
  );

  const geometries = useMemo(() => buildScatterGeometries(spec.kind), [spec.kind]);

  useEffect(() => {
    return () => {
      geometries.primary.dispose();
      if (geometries.trunk) {
        geometries.trunk.dispose();
      }
    };
  }, [geometries]);

  const primaryMat = useMemo(
    () =>
      getStylizedToonMaterial({
        color: '#FFFFFF',
        mood,
        rimIntensityScale: 0.42,
      }),
    [mood]
  );

  const trunkMat = useMemo(
    () =>
      defaults.trunkColor
        ? getStylizedToonMaterial({
            color: defaults.trunkColor,
            mood,
            rimIntensityScale: 0.28,
          })
        : null,
    [defaults.trunkColor, mood]
  );

  // Per-instance colors updated strictly inside useLayoutEffect
  useLayoutEffect(() => {
    const primary = primaryRef.current;
    if (!primary || instances.length === 0) return;

    const color = new THREE.Color();
    for (let i = 0; i < instances.length; i++) {
      color.set(instances[i].colorHex);
      primary.setColorAt(i, color);
    }
    if (primary.instanceColor) {
      primary.instanceColor.needsUpdate = true;
    }
  }, [instances]);

  // Matrices, deterministic wind sway, and distance LOD taper updated in useLayoutEffect
  useLayoutEffect(() => {
    const primary = primaryRef.current;
    if (!primary || instances.length === 0) return;

    const trunk = trunkRef.current;
    const dummy = new THREE.Object3D();
    const lodNear = spec.lodNear ?? 22;
    const lodFar = Math.max(lodNear + 4, spec.lodFar ?? 54);
    const [cx, cz] = spec.center ?? [0, 0];
    const effectiveWind = Math.max(0, windStrength) * defaults.swayScale;

    for (let i = 0; i < instances.length; i++) {
      const item = instances[i];
      const dist = Math.hypot(item.x - cx, item.z - cz);
      const nearToFar = smoothstepRange(lodNear, lodFar, dist);
      const baseLodScale = lerp(1.0, defaults.distantFloor, nearToFar);
      const beyondFade = 1.0 - smoothstepRange(lodFar, lodFar * 1.45, dist) * 0.6;
      const sc = Math.max(0.001, item.scale * baseLodScale * beyondFade);

      const phase = item.x * 0.42 + item.z * 0.34 + item.rotY;
      const swayX = Math.sin(timeSec * 1.65 + phase) * effectiveWind;
      const swayZ = Math.cos(timeSec * 1.28 + phase * 1.15) * effectiveWind * 0.72;

      dummy.position.set(item.x, item.y - 0.04 * sc, item.z);
      dummy.rotation.set(swayX, item.rotY, swayZ);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      primary.setMatrixAt(i, dummy.matrix);

      if (trunk) {
        dummy.rotation.set(swayX * 0.45, item.rotY, swayZ * 0.45);
        dummy.updateMatrix();
        trunk.setMatrixAt(i, dummy.matrix);
      }
    }

    primary.instanceMatrix.needsUpdate = true;
    if (trunk) {
      trunk.instanceMatrix.needsUpdate = true;
    }
  }, [instances, timeSec, windStrength, spec.lodNear, spec.lodFar, spec.center, defaults.swayScale, defaults.distantFloor]);

  if (instances.length === 0) return null;

  return (
    <group>
      <instancedMesh
        ref={primaryRef}
        args={[geometries.primary, primaryMat, instances.length]}
        castShadow={spec.kind !== 'grass-tufts'}
        receiveShadow
        frustumCulled={false}
      />
      {geometries.trunk && trunkMat ? (
        <instancedMesh
          ref={trunkRef}
          args={[geometries.trunk, trunkMat, instances.length]}
          castShadow
          receiveShadow
          frustumCulled={false}
        />
      ) : null}
    </group>
  );
};
