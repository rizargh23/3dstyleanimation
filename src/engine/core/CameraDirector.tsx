import type React from 'react';
import { useLayoutEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { CameraKeyframe3D, ShotScale } from '../../schema/storyboard';
import { applyEasing, lerp, noise1D } from './prng';

export interface CameraTransitionImpulse {
  /** Horizontal whip-pan offset in world units */
  whipOffsetX?: number;
  /** Temporary FOV delta in degrees (zoom-match punch) */
  zoomFovDelta?: number;
}

export interface CameraDirectorProps {
  keyframe: CameraKeyframe3D;
  progress: number; // 0..1 deterministic progress inside current scene
  /** Optional elapsed scene time in seconds (drives deterministic handheld drift & shake) */
  timeSec?: number;
  /** Optional active character world positions for deterministic occlusion guard */
  characterPositions?: Array<[number, number, number]>;
  /** Optional transition impulse synced with whip-pan / zoom-match cuts */
  transitionImpulse?: CameraTransitionImpulse;
}

export interface ComputedCameraTransform {
  position: [number, number, number];
  lookAt: [number, number, number];
  fov: number;
}

const SHOT_SCALE_MULTIPLIER: Record<ShotScale, number> = {
  establishing: 1.55,
  wide: 1.3,
  'medium-wide': 1.12,
  medium: 1.0,
  ots: 0.92,
  closeup: 0.72,
};

/**
 * Pure deterministic camera math helper (unit-testable without React/WebGL).
 * Supports shotScale, distanceMultiplier, autoAspectCompensate (spacious 9:16 POV),
 * framingOffset, dampedLookAt, orbit arcs, handheld breathing, shake, and occlusionGuard.
 */
export function computeCameraTransform(
  keyframe: CameraKeyframe3D,
  progress: number,
  timeSec: number,
  aspect: number,
  options?: {
    splinePoint?: [number, number, number] | null;
    characterPositions?: Array<[number, number, number]>;
    transitionImpulse?: CameraTransitionImpulse;
  }
): ComputedCameraTransform {
  const clampedProgress = Math.max(0, Math.min(1, progress));
  const easing = keyframe.easing ?? 'ease-in-out';
  const eased = applyEasing(clampedProgress, easing);

  // Documentary damped lookAt (smooth lagged tracking inspired by Fern/LEMMiNO)
  const damped = Math.max(0, Math.min(0.85, keyframe.dampedLookAt ?? 0));
  const lookProgress = damped > 0 ? Math.max(0, clampedProgress - damped * 0.14) : clampedProgress;
  const lookEased = applyEasing(lookProgress, easing);

  let lx = lerp(keyframe.startLookAt[0], keyframe.endLookAt[0], lookEased);
  let ly = lerp(keyframe.startLookAt[1], keyframe.endLookAt[1], lookEased);
  const lz = lerp(keyframe.startLookAt[2], keyframe.endLookAt[2], lookEased);

  // Framing offset for headroom & lower subtitle safe-zone
  if (keyframe.framingOffset) {
    lx += keyframe.framingOffset[0];
    ly += keyframe.framingOffset[1];
  }

  let px: number;
  let py: number;
  let pz: number;

  if (options?.splinePoint) {
    [px, py, pz] = options.splinePoint;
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

  // Shot scale + distance multiplier + Auto Aspect-Ratio Pullback for 9:16 vertical POV
  const shotScaleMult = keyframe.shotScale ? SHOT_SCALE_MULTIPLIER[keyframe.shotScale] : 1.0;
  const distMult = keyframe.distanceMultiplier ?? 1.0;
  const aspectFactor =
    keyframe.autoAspectCompensate && aspect < 0.85
      ? 1 + Math.min(0.56, (0.85 - Math.max(0.4, aspect)) * 1.78)
      : 1.0;
  const radialScale = shotScaleMult * distMult * aspectFactor;

  if (Math.abs(radialScale - 1.0) > 0.0001) {
    px = lx + (px - lx) * radialScale;
    py = ly + (py - ly) * radialScale;
    pz = lz + (pz - lz) * radialScale;
  }

  // Deterministic Camera Occlusion Guard (keeps camera clear of placed character capsules)
  if (keyframe.occlusionGuard && options?.characterPositions?.length) {
    const minClearance = 0.82;
    for (const [cx, cy, cz] of options.characterPositions) {
      if (py >= cy - 0.2 && py <= cy + 2.35) {
        const dx = px - cx;
        const dz = pz - cz;
        const horizDist = Math.hypot(dx, dz);
        if (horizDist < minClearance) {
          let dirX = dx;
          let dirZ = dz;
          const len = Math.hypot(dirX, dirZ);
          if (len < 0.01) {
            dirX = px - lx;
            dirZ = pz - lz;
          }
          const norm = Math.hypot(dirX, dirZ) || 1;
          const push = minClearance - horizDist + 0.06;
          px += (dirX / norm) * push;
          pz += (dirZ / norm) * push;
          py += 0.1;
        }
      }
    }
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

  // Deterministic high-frequency camera shake (e.g. hoofbeats, impact)
  const shake = keyframe.shakeIntensity ?? 0;
  if (shake > 0) {
    px += Math.sin(timeSec * 37.0) * shake * 0.65 + noise1D(timeSec * 19.0, 9511) * shake * 0.4;
    py += Math.cos(timeSec * 43.0) * shake * 0.55;
    lookOffsetY += Math.sin(timeSec * 29.0) * shake * 0.3;
  }

  // Transition impulse (whip-pan & zoom-match)
  const whipX = options?.transitionImpulse?.whipOffsetX ?? 0;
  const zoomDelta = options?.transitionImpulse?.zoomFovDelta ?? 0;
  if (Math.abs(whipX) > 0.0001) {
    px += whipX;
    lookOffsetX += whipX * 0.65;
  }

  const startFov = keyframe.fov ?? 44;
  const baseFov =
    keyframe.endFov !== undefined ? lerp(startFov, keyframe.endFov, eased) : startFov;
  const fov = Math.max(22, Math.min(78, baseFov + zoomDelta));

  return {
    position: [px, py, pz],
    lookAt: [lx + lookOffsetX, ly + lookOffsetY, lz],
    fov,
  };
}

/**
 * Deterministic 3D Camera Director v3.0 driven strictly by Remotion frame progress & timeSec.
 * Features auto 9:16 pullback, shotScale presets, damped documentary tracking,
 * occlusion guard, and primitive-keyed CatmullRomCurve3 memoization.
 */
export const CameraDirector: React.FC<CameraDirectorProps> = ({
  keyframe,
  progress,
  timeSec = 0,
  characterPositions,
  transitionImpulse,
}) => {
  const camera = useThree((state) => state.camera) as THREE.PerspectiveCamera;
  const size = useThree((state) => state.size);
  const aspect = size.width / Math.max(1, size.height);

  const waypointsKey = keyframe.waypoints
    ? keyframe.waypoints.map((pt) => `${pt[0]},${pt[1]},${pt[2]}`).join('|')
    : '';

  const splineCurve = useMemo(() => {
    if (!waypointsKey) return null;
    const pts = waypointsKey.split('|').map((pair) => {
      const [x, y, z] = pair.split(',').map(Number);
      return new THREE.Vector3(x, y, z);
    });
    if (pts.length < 2) return null;
    return new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);
  }, [waypointsKey]);

  const eased = applyEasing(Math.max(0, Math.min(1, progress)), keyframe.easing ?? 'ease-in-out');
  const splinePoint = splineCurve
    ? (() => {
        const pt = splineCurve.getPoint(eased);
        return [pt.x, pt.y, pt.z] as [number, number, number];
      })()
    : null;

  const { position, lookAt, fov } = computeCameraTransform(keyframe, progress, timeSec, aspect, {
    splinePoint,
    characterPositions,
    transitionImpulse,
  });

  const [px, py, pz] = position;
  const [lx, ly, lz] = lookAt;

  useLayoutEffect(() => {
    camera.position.set(px, py, pz);
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(lx, ly, lz);
    camera.updateMatrixWorld();
  }, [camera, px, py, pz, lx, ly, lz, fov]);

  return null;
};
