import React, { useLayoutEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { CameraKeyframe3D } from '../schema/storyboard';
import { applyEasing, lerp, noise1D } from './prng';

export interface CameraDirectorProps {
  keyframe: CameraKeyframe3D;
  progress: number; // 0..1 deterministic progress inside current scene
  /** Optional elapsed scene time in seconds (drives deterministic handheld drift & shake) */
  timeSec?: number;
}

/**
 * Deterministic 3D Camera Director v2 driven strictly by Remotion frame progress & timeSec.
 * Supports:
 * - Per-shot configurable easing (`linear`, `ease-in-out`, `ease-out`, `ease-out-expo`, `ease-in`)
 * - Multi-point `CatmullRomCurve3` spline camera paths (`waypoints`)
 * - Smooth orbital camera arcs (`orbitAngle`)
 * - Dynamic FOV transitions (`fov` -> `endFov`)
 * - Deterministic documentary handheld micro-drift (`handheldIntensity`) & impact shake (`shakeIntensity`)
 */
export const CameraDirector: React.FC<CameraDirectorProps> = ({
  keyframe,
  progress,
  timeSec = 0,
}) => {
  const camera = useThree((state) => state.camera) as THREE.PerspectiveCamera;
  const eased = applyEasing(progress, keyframe.easing ?? 'ease-in-out');

  const splineCurve = useMemo(() => {
    if (!keyframe.waypoints || keyframe.waypoints.length < 2) return null;
    return new THREE.CatmullRomCurve3(
      keyframe.waypoints.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
      false,
      'catmullrom',
      0.5
    );
  }, [keyframe.waypoints]);

  const lx = lerp(keyframe.startLookAt[0], keyframe.endLookAt[0], eased);
  const ly = lerp(keyframe.startLookAt[1], keyframe.endLookAt[1], eased);
  const lz = lerp(keyframe.startLookAt[2], keyframe.endLookAt[2], eased);

  let px: number;
  let py: number;
  let pz: number;

  if (splineCurve) {
    const pt = splineCurve.getPoint(eased);
    px = pt.x;
    py = pt.y;
    pz = pt.z;
  } else {
    px = lerp(keyframe.startPosition[0], keyframe.endPosition[0], eased);
    py = lerp(keyframe.startPosition[1], keyframe.endPosition[1], eased);
    pz = lerp(keyframe.startPosition[2], keyframe.endPosition[2], eased);
  }

  // Optional smooth horizontal orbit arc around the lookAt point
  if (keyframe.orbitAngle && Math.abs(keyframe.orbitAngle) > 0.0001) {
    const angle = keyframe.orbitAngle * eased;
    const dx = px - lx;
    const dz = pz - lz;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    px = lx + dx * cos - dz * sin;
    pz = lz + dx * sin + dz * cos;
  }

  // Deterministic subtle documentary handheld breathing / micro-drift
  const handheld = keyframe.handheldIntensity ?? 0;
  let lookOffsetX = 0;
  let lookOffsetY = 0;
  if (handheld > 0) {
    px += noise1D(timeSec * 0.72, 9101) * handheld;
    py += noise1D(timeSec * 0.58, 9203) * handheld * 0.7;
    lookOffsetX += noise1D(timeSec * 0.65, 9307) * handheld * 0.45;
    lookOffsetY += noise1D(timeSec * 0.52, 9409) * handheld * 0.35;
  }

  // Deterministic high-frequency camera shake (e.g. hoofbeats, battle impact)
  const shake = keyframe.shakeIntensity ?? 0;
  if (shake > 0) {
    px += Math.sin(timeSec * 37.0) * shake * 0.65 + noise1D(timeSec * 19.0, 9511) * shake * 0.4;
    py += Math.cos(timeSec * 43.0) * shake * 0.55;
    lookOffsetY += Math.sin(timeSec * 29.0) * shake * 0.3;
  }

  const startFov = keyframe.fov ?? 48;
  const targetFov = keyframe.endFov !== undefined ? lerp(startFov, keyframe.endFov, eased) : startFov;

  useLayoutEffect(() => {
    camera.position.set(px, py, pz);
    if (Math.abs(camera.fov - targetFov) > 0.01) {
      camera.fov = targetFov;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(lx + lookOffsetX, ly + lookOffsetY, lz);
    camera.updateMatrixWorld();
  }, [camera, px, py, pz, lx, ly, lz, lookOffsetX, lookOffsetY, targetFov]);

  return null;
};
