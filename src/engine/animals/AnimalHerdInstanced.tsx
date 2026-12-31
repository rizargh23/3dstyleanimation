import type React from 'react';
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { AnimalHerdSpec, AnimalSpeciesId } from '../../schema/animals';
import {
  getCachedCapsuleGeometry,
  getCachedRoundedBoxGeometry,
  getCachedSphereGeometry,
  getStylizedToonMaterial,
  useLightingMood,
} from '../core/materials';
import { createRng, hashString, range } from '../core/prng';
import {
  computeAnimalGaitPose,
  isBirdSpecies,
  mapAnimalSurfaceToTexture,
  SPECIES_SURFACE_MAP,
} from './animalGaits';

export interface HerdInstanceRecord {
  index: number;
  baseOffset: [number, number, number];
  yawOffset: number;
  scale: number;
  phaseOffset: number;
  coatColor: string;
}

const DEFAULT_HERD_COLORS: Record<AnimalSpeciesId, string[]> = {
  horse: ['#5E3B26', '#7A4F32', '#3F2D22', '#8B684A'],
  camel: ['#B38554', '#C49A68', '#9B6F42', '#D1AB7A'],
  elephant: ['#73777D', '#666A70', '#80848A'],
  dog: ['#A87444', '#6E4C2E', '#C49B6E'],
  wolf: ['#6F747C', '#565A62', '#888D96'],
  sheep: ['#EDE8DC', '#E2DACB', '#F4F1EA'],
  ox: ['#5A3D2E', '#473024', '#704E3B'],
  eagle: ['#4C3626', '#5C4330'],
  dove: ['#F1EFEA', '#E2DED5', '#FFFFFF'],
  raven: ['#242730', '#2E3340'],
  crocodile: ['#4A5D3B', '#3E4F30', '#586D46'],
};

const DEFAULT_AVOIDANCE: Record<AnimalSpeciesId, number> = {
  horse: 1.8,
  camel: 2.0,
  elephant: 3.1,
  dog: 1.0,
  wolf: 1.2,
  sheep: 1.05,
  ox: 1.9,
  eagle: 1.6,
  dove: 0.9,
  raven: 1.1,
  crocodile: 2.2,
};

const BODY_DIMENSIONS: Record<AnimalSpeciesId, { radius: number; length: number; yOffset: number }> = {
  horse: { radius: 0.34, length: 0.88, yOffset: 1.24 },
  camel: { radius: 0.4, length: 0.84, yOffset: 1.48 },
  elephant: { radius: 0.68, length: 0.92, yOffset: 1.46 },
  dog: { radius: 0.18, length: 0.44, yOffset: 0.54 },
  wolf: { radius: 0.2, length: 0.58, yOffset: 0.64 },
  sheep: { radius: 0.32, length: 0.34, yOffset: 0.62 },
  ox: { radius: 0.42, length: 0.86, yOffset: 1.12 },
  eagle: { radius: 0.18, length: 0.42, yOffset: 0 },
  dove: { radius: 0.11, length: 0.24, yOffset: 0 },
  raven: { radius: 0.14, length: 0.32, yOffset: 0 },
  crocodile: { radius: 0.24, length: 1.05, yOffset: 0.24 },
};

/**
 * Pure deterministic herd placement generator (ZERO Math.random()).
 * Performs 2 relaxation passes enforcing minimum `avoidanceRadius` spacing,
 * assigns per-instance scale, animation phase, heading jitter, and coat color.
 */
export function generateHerdInstances(spec: AnimalHerdSpec): HerdInstanceRecord[] {
  const rng = createRng(spec.seed ?? hashString(spec.herdId));
  const count = Math.max(0, Math.floor(spec.count));
  const spreadX = spec.spreadRadiusX ?? 6;
  const spreadZ = spec.spreadRadiusZ ?? 6;
  const minDist = spec.avoidanceRadius ?? DEFAULT_AVOIDANCE[spec.species];
  const minDistSq = minDist * minDist;
  const [scaleMin, scaleMax] = spec.scaleRange ?? [0.88, 1.14];
  const palette =
    spec.coatColors && spec.coatColors.length > 0
      ? spec.coatColors
      : DEFAULT_HERD_COLORS[spec.species];
  const isBird = isBirdSpecies(spec.species);
  const [altMin, altMax] = spec.altitudeRange ?? [3.5, 6.5];

  const positions: Array<[number, number, number]> = [];
  for (let i = 0; i < count; i++) {
    const angle = rng() * Math.PI * 2;
    const distNorm = Math.sqrt(rng());
    const ox = Math.cos(angle) * spreadX * distNorm;
    const oz = Math.sin(angle) * spreadZ * distNorm;
    const oy = isBird ? range(rng, altMin, altMax) : 0;
    positions.push([ox, oy, oz]);
  }

  // 2 deterministic avoidance relaxation passes
  for (let iter = 0; iter < 2; iter++) {
    for (let i = 0; i < count; i++) {
      for (let j = i + 1; j < count; j++) {
        const dx = positions[j][0] - positions[i][0];
        const dz = positions[j][2] - positions[i][2];
        const dSq = dx * dx + dz * dz;
        if (dSq < minDistSq) {
          const d = Math.max(0.001, Math.sqrt(dSq));
          const push = (minDist - d) * 0.5;
          const nx = dSq < 0.0001 ? 1 : dx / d;
          const nz = dSq < 0.0001 ? 0 : dz / d;
          positions[i][0] -= nx * push;
          positions[i][2] -= nz * push;
          positions[j][0] += nx * push;
          positions[j][2] += nz * push;
        }
      }
    }
  }

  const records: HerdInstanceRecord[] = [];
  for (let i = 0; i < count; i++) {
    records.push({
      index: i,
      baseOffset: positions[i],
      yawOffset: range(rng, -0.22, 0.22),
      scale: range(rng, scaleMin, scaleMax),
      phaseOffset: rng() * Math.PI * 2,
      coatColor: palette[Math.floor(rng() * palette.length) % palette.length],
    });
  }
  return records;
}

export interface AnimalHerdInstancedProps {
  spec: AnimalHerdSpec;
  timeSec: number;
  cameraPos?: [number, number, number];
  maxInstances?: number;
}

/**
 * GPU-efficient Instanced Herd & Flock Renderer (v4.0).
 * Updates all InstancedMesh matrices & colors strictly inside `useLayoutEffect`
 * with distance-based LOD culling and ZERO `useFrame()` / `Math.random()`.
 */
export const AnimalHerdInstanced: React.FC<AnimalHerdInstancedProps> = ({
  spec,
  timeSec,
  cameraPos,
  maxInstances = 256,
}) => {
  const mood = useLightingMood();
  const isBird = isBirdSpecies(spec.species);
  const bodyDims = BODY_DIMENSIONS[spec.species];
  const surfaceTex = mapAnimalSurfaceToTexture(SPECIES_SURFACE_MAP[spec.species]);

  const rawInstances = useMemo(() => generateHerdInstances(spec), [spec]);
  const instances = useMemo(
    () => rawInstances.slice(0, Math.max(0, Math.min(rawInstances.length, maxInstances))),
    [rawInstances, maxInstances]
  );

  const bodyRef = useRef<THREE.InstancedMesh | null>(null);
  const headRef = useRef<THREE.InstancedMesh | null>(null);
  const wingLRef = useRef<THREE.InstancedMesh | null>(null);
  const wingRRef = useRef<THREE.InstancedMesh | null>(null);

  const dummy = useMemo(() => {
    const obj = new THREE.Object3D();
    obj.rotation.order = 'YXZ';
    return obj;
  }, []);
  const qLayFlat = useMemo(
    () => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2),
    []
  );
  const colorObj = useMemo(() => new THREE.Color(), []);

  const bodyGeo = useMemo(
    () => getCachedCapsuleGeometry(bodyDims.radius, bodyDims.length, 6, 10),
    [bodyDims.radius, bodyDims.length]
  );
  const headGeo = useMemo(
    () => getCachedSphereGeometry(bodyDims.radius * 0.62, 10, 8),
    [bodyDims.radius]
  );
  const wingGeo = useMemo(() => {
    const span = spec.species === 'eagle' ? 0.86 : spec.species === 'dove' ? 0.5 : 0.64;
    return getCachedRoundedBoxGeometry(span, 0.04, 0.24, 2, 0.014);
  }, [spec.species]);

  const toonMat = useMemo(
    () =>
      getStylizedToonMaterial({
        color: '#FFFFFF',
        surfaceTexture: surfaceTex,
        mood,
        outlineLayer: 'environment',
      }),
    [surfaceTex, mood]
  );

  useLayoutEffect(() => {
    const bodyMesh = bodyRef.current;
    if (!bodyMesh) return;
    for (let i = 0; i < instances.length; i++) {
      colorObj.set(instances[i].coatColor);
      bodyMesh.setColorAt(i, colorObj);
      headRef.current?.setColorAt(i, colorObj);
      wingLRef.current?.setColorAt(i, colorObj);
      wingRRef.current?.setColorAt(i, colorObj);
    }
    if (bodyMesh.instanceColor) bodyMesh.instanceColor.needsUpdate = true;
    if (headRef.current?.instanceColor) headRef.current.instanceColor.needsUpdate = true;
    if (wingLRef.current?.instanceColor) wingLRef.current.instanceColor.needsUpdate = true;
    if (wingRRef.current?.instanceColor) wingRRef.current.instanceColor.needsUpdate = true;
  }, [instances, colorObj]);

  useLayoutEffect(() => {
    const bodyMesh = bodyRef.current;
    if (!bodyMesh) return;

    const lodNear = spec.lodNear ?? 18;
    const lodFar = spec.lodFar ?? 55;
    const baseRotY = spec.rotationY ?? 0;
    const [cx, cy, cz] = spec.center;

    for (let i = 0; i < instances.length; i++) {
      const rec = instances[i];
      const wx = cx + rec.baseOffset[0];
      const wy = cy + rec.baseOffset[1];
      const wz = cz + rec.baseOffset[2];

      let culled = false;
      let animTime = timeSec;
      if (cameraPos) {
        const dx = wx - cameraPos[0];
        const dy = wy - cameraPos[1];
        const dz = wz - cameraPos[2];
        const dist = Math.hypot(dx, dy, dz);
        if (dist > lodFar) {
          culled = true;
        } else if (dist > lodNear) {
          animTime = Math.floor(timeSec * 10) / 10;
        }
      }

      if (culled) {
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();
        bodyMesh.setMatrixAt(i, dummy.matrix);
        headRef.current?.setMatrixAt(i, dummy.matrix);
        wingLRef.current?.setMatrixAt(i, dummy.matrix);
        wingRRef.current?.setMatrixAt(i, dummy.matrix);
        continue;
      }

      const pose = computeAnimalGaitPose(spec.species, spec.gait, animTime, rec.phaseOffset);
      const yaw = baseRotY + rec.yawOffset;
      const sinY = Math.sin(yaw);
      const cosY = Math.cos(yaw);
      const s = rec.scale;

      // Body transform (apply world YXZ pose first, then lay Y-up capsule flat along heading)
      const bobY = wy + (bodyDims.yOffset + pose.bodyBob) * s;
      dummy.position.set(wx, bobY, wz);
      dummy.rotation.set(pose.bodyPitch, yaw, pose.bodyRoll);
      dummy.quaternion.multiply(qLayFlat);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      bodyMesh.setMatrixAt(i, dummy.matrix);

      // Head transform
      if (headRef.current) {
        const fwd = (bodyDims.length * 0.56 + bodyDims.radius * 0.45) * s;
        const headUp = (bodyDims.radius * 0.72 - pose.neckPitch * 0.25) * s;
        dummy.position.set(wx + sinY * fwd, bobY + headUp, wz + cosY * fwd);
        dummy.rotation.set(pose.neckPitch + pose.headPitch, yaw + pose.neckYaw, 0);
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        headRef.current.setMatrixAt(i, dummy.matrix);
      }

      // Bird wings
      if (isBird && wingLRef.current && wingRRef.current) {
        const wingOffset =
          (spec.species === 'eagle' ? 0.52 : spec.species === 'dove' ? 0.3 : 0.4) * s;
        const rightX = cosY;
        const rightZ = -sinY;

        dummy.position.set(wx - rightX * wingOffset, bobY + 0.06 * s, wz - rightZ * wingOffset);
        dummy.rotation.set(0, yaw, -pose.wingFlapL);
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        wingLRef.current.setMatrixAt(i, dummy.matrix);

        dummy.position.set(wx + rightX * wingOffset, bobY + 0.06 * s, wz + rightZ * wingOffset);
        dummy.rotation.set(0, yaw, pose.wingFlapR);
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        wingRRef.current.setMatrixAt(i, dummy.matrix);
      }
    }

    bodyMesh.instanceMatrix.needsUpdate = true;
    if (headRef.current) headRef.current.instanceMatrix.needsUpdate = true;
    if (wingLRef.current) wingLRef.current.instanceMatrix.needsUpdate = true;
    if (wingRRef.current) wingRRef.current.instanceMatrix.needsUpdate = true;
  }, [instances, spec, timeSec, cameraPos, bodyDims, isBird, dummy, qLayFlat]);

  if (instances.length === 0) return null;

  return (
    <group>
      <instancedMesh
        ref={bodyRef}
        args={[bodyGeo, toonMat, instances.length]}
        castShadow
        receiveShadow
        frustumCulled={false}
      />
      <instancedMesh
        ref={headRef}
        args={[headGeo, toonMat, instances.length]}
        castShadow
        receiveShadow
        frustumCulled={false}
      />
      {isBird ? (
        <>
          <instancedMesh
            ref={wingLRef}
            args={[wingGeo, toonMat, instances.length]}
            castShadow
            frustumCulled={false}
          />
          <instancedMesh
            ref={wingRRef}
            args={[wingGeo, toonMat, instances.length]}
            castShadow
            frustumCulled={false}
          />
        </>
      ) : null}
    </group>
  );
};
