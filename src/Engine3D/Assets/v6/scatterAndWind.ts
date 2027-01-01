import * as THREE from 'three';
import type { ShaderPatchHook } from '../../Core/contracts/shaderPatchPipeline';
import { createRng, hashString } from '../../../engine/core/prng';
import {
  type BiplanarTerrainSpec,
  sampleBiplanarTerrainHeight,
  sampleBiplanarTerrainNormal,
} from './biplanarTerrain';

export interface ScatterExclusionCircle {
  x: number;
  z: number;
  radiusM: number;
}

export interface BiomeScatterSpec {
  seed: string;
  count: number;
  halfExtentM: number;
  minSpacingM: number;
  maxSlope: number;
  minElevationM?: number;
  maxElevationM?: number;
  scaleRange?: [number, number];
  prototypeCount: number;
  terrain: BiplanarTerrainSpec;
  exclusionCircles?: readonly ScatterExclusionCircle[];
  exclusionCorridor?: {
    centerX: (z: number) => number;
    halfWidthM: number;
  };
}

export interface BiomeScatterInstance {
  position: [number, number, number];
  rotationY: number;
  /** Strictly positive scale vector (`BatchedMesh` forbids negative determinants). */
  scale: [number, number, number];
  prototypeIndex: number;
  tintHex: string;
}

/**
 * Deterministic Poisson/Voronoi-spaced biome scatter obeying terrain slope, elevation,
 * road corridor, and circular structure exclusion zones.
 */
export function generateBiomeScatter(spec: BiomeScatterSpec): BiomeScatterInstance[] {
  const rng = createRng(hashString(`scatter:${spec.seed}`));
  const out: BiomeScatterInstance[] = [];
  const maxAttempts = spec.count * 24;
  const minSpacingSq = spec.minSpacingM * spec.minSpacingM;
  const [sMin, sMax] = spec.scaleRange ?? [0.75, 1.35];
  const tints = ['#FFFFFF', '#EDF2E6', '#E8E3D8', '#D8E3CF'];

  for (let attempt = 0; attempt < maxAttempts && out.length < spec.count; attempt++) {
    const x = (rng() * 2 - 1) * spec.halfExtentM;
    const z = (rng() * 2 - 1) * spec.halfExtentM;

    if (spec.exclusionCorridor) {
      const cx = spec.exclusionCorridor.centerX(z);
      if (Math.abs(x - cx) < spec.exclusionCorridor.halfWidthM) continue;
    }

    let blocked = false;
    if (spec.exclusionCircles) {
      for (const c of spec.exclusionCircles) {
        if ((x - c.x) ** 2 + (z - c.z) ** 2 < c.radiusM * c.radiusM) {
          blocked = true;
          break;
        }
      }
    }
    if (blocked) continue;

    const y = sampleBiplanarTerrainHeight(x, z, spec.terrain);
    if (spec.minElevationM !== undefined && y < spec.minElevationM) continue;
    if (spec.maxElevationM !== undefined && y > spec.maxElevationM) continue;

    const normal = sampleBiplanarTerrainNormal(x, z, spec.terrain);
    const slope = 1 - Math.abs(normal.y);
    if (slope > spec.maxSlope) continue;

    let tooClose = false;
    for (const prev of out) {
      const dx = x - prev.position[0];
      const dz = z - prev.position[2];
      if (dx * dx + dz * dz < minSpacingSq) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;

    const uniformS = Math.max(0.05, sMin + rng() * (sMax - sMin));
    out.push({
      position: [x, y, z],
      rotationY: rng() * Math.PI * 2,
      scale: [uniformS, uniformS * (0.9 + rng() * 0.25), uniformS],
      prototypeIndex: Math.floor(rng() * Math.max(1, spec.prototypeCount)),
      tintHex: tints[Math.floor(rng() * tints.length)],
    });
  }

  return out;
}

/**
 * Strips extra attributes & ensures matching indexed geometry (`position`, `normal`, `uv`)
 * required by `THREE.BatchedMesh` in `three@0.174.0`.
 */
function normalizeBatchPrototype(src: THREE.BufferGeometry): THREE.BufferGeometry {
  const geo = src.clone();
  for (const attr of Object.keys(geo.attributes)) {
    if (attr !== 'position' && attr !== 'normal' && attr !== 'uv') {
      geo.deleteAttribute(attr);
    }
  }
  if (!geo.attributes.normal) geo.computeVertexNormals();
  if (!geo.attributes.uv) {
    const n = geo.attributes.position.count;
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  }
  if (!geo.index) {
    const count = geo.attributes.position.count;
    const idx = new Uint32Array(count);
    for (let i = 0; i < count; i++) idx[i] = i;
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
  }
  return geo;
}

export interface BatchedScatterResult {
  batchedMesh: THREE.BatchedMesh;
  drawCallReductionPct: number;
  normalizedPrototypes: THREE.BufferGeometry[];
}

/**
 * Packs multiple distinct prototype geometries + scattered instances into ONE `THREE.BatchedMesh`
 * draw call (enforcing positive scale determinants and matching attributes).
 */
export function buildBatchedScatterMesh(
  prototypes: readonly THREE.BufferGeometry[],
  instances: readonly BiomeScatterInstance[],
  material: THREE.Material
): BatchedScatterResult {
  const normalized = prototypes.map(normalizeBatchPrototype);
  let totalVerts = 0;
  let totalIdx = 0;
  for (const g of normalized) {
    totalVerts += g.attributes.position.count;
    totalIdx += g.index ? g.index.count : g.attributes.position.count;
  }

  const maxInstances = Math.max(1, instances.length);
  const batchedMesh = new THREE.BatchedMesh(
    maxInstances,
    Math.max(3, totalVerts),
    Math.max(3, totalIdx),
    material
  );
  const geoIds = normalized.map((g) => batchedMesh.addGeometry(g));

  const mat4 = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  const col = new THREE.Color();

  for (const inst of instances) {
    const gId = geoIds[Math.abs(inst.prototypeIndex) % geoIds.length];
    const id = batchedMesh.addInstance(gId);
    pos.set(inst.position[0], inst.position[1], inst.position[2]);
    euler.set(0, inst.rotationY, 0);
    quat.setFromEuler(euler);
    // Strict positive scales (`BatchedMesh` rejects negative determinants)
    scl.set(
      Math.max(0.01, Math.abs(inst.scale[0])),
      Math.max(0.01, Math.abs(inst.scale[1])),
      Math.max(0.01, Math.abs(inst.scale[2]))
    );
    mat4.compose(pos, quat, scl);
    batchedMesh.setMatrixAt(id, mat4);
    col.set(inst.tintHex);
    batchedMesh.setColorAt(id, col);
  }

  batchedMesh.computeBoundingBox();
  batchedMesh.computeBoundingSphere();

  const drawCallReductionPct =
    instances.length <= 1 ? 0 : ((instances.length - 1) / instances.length) * 100;

  return { batchedMesh, drawCallReductionPct, normalizedPrototypes: normalized };
}

export interface TwoTierWindOptions {
  macroStrength?: number;
  microStrength?: number;
  heightScaleM?: number;
}

/**
 * Deterministic 2-tier vertex wind hook (`macro` trunk sway + `micro` frond flutter)
 * registered via `shaderPatchPipeline`. Pass `onTimeUniform` to update `uWindTime`
 * in `useLayoutEffect` with zero shader recompilation.
 */
export function createTwoTierWindPatchHook(
  options: TwoTierWindOptions = {},
  onTimeUniform?: (uTime: { value: number }) => void
): ShaderPatchHook {
  return {
    id: 'two-tier-wind',
    order: 18,
    cacheKey: 'wind_2tier_v6',
    apply: (shader) => {
      const uWindTime = { value: 0 };
      shader.uniforms.uWindTime = uWindTime;
      shader.uniforms.uWindMacro = { value: options.macroStrength ?? 0.14 };
      shader.uniforms.uWindMicro = { value: options.microStrength ?? 0.045 };
      shader.uniforms.uWindHeight = { value: Math.max(0.5, options.heightScaleM ?? 3.5) };
      onTimeUniform?.(uWindTime);

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          uniform float uWindTime;
          uniform float uWindMacro;
          uniform float uWindMicro;
          uniform float uWindHeight;
          `
        )
        .replace(
          '#include <begin_vertex>',
          /* glsl */ `
          #include <begin_vertex>
          float wH = clamp(position.y / uWindHeight, 0.0, 1.5);
          float wPhase = position.x * 1.7 + position.z * 2.1;
          float macroBend = wH * wH * sin(uWindTime * 1.4 + wPhase) * uWindMacro;
          float microFlutter = wH * sin(uWindTime * 5.2 + position.y * 4.5 + wPhase) * uWindMicro;
          transformed.x += macroBend + microFlutter;
          transformed.z += macroBend * 0.45 - microFlutter * 0.35;
          `
        );
    },
  };
}
