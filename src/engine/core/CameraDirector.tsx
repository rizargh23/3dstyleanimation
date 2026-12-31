import type React from 'react';
import { useLayoutEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { CameraKeyframe3D, ShotScale } from '../../schema/storyboard';
import { evaluatePhysicalCamera } from './cameraPhysics';
import { applyEasing, lerp, noise1D } from './prng';

export interface CameraTransitionImpulse {
  /** Horizontal whip-pan offset in world units */
  whipOffsetX?: number;
  /** Temporary FOV delta in degrees (zoom-match punch) */
  zoomFovDelta?: number;
}

export interface CameraFollowTarget {
  position: [number, number, number];
  /** Optional unit forward tangent vector (for chase-cam / wingman-cam) */
  forward?: [number, number, number];
  /** Optional unit right vector */
  right?: [number, number, number];
}

export interface CameraRoomBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  maxY: number;
}

export interface CameraDirectorProps {
  keyframe: CameraKeyframe3D;
  progress: number; // 0..1 deterministic progress inside current scene
  /** Optional elapsed scene time in seconds (drives deterministic handheld drift & shake) */
  timeSec?: number;
  /** Optional active character world positions for deterministic occlusion guard */
  characterPositions?: Array<[number, number, number]>;
  /** v3.4 Optional interior room bounds to keep camera cleanly inside walls (prevents wall blocking) */
  roomBounds?: CameraRoomBounds;
  /** Optional tracked techEntity transform for `chase-cam`, `wingman-cam`, `high-speed-flyby` */
  followTarget?: CameraFollowTarget;
  /** Optional transition impulse synced with whip-pan / zoom-match cuts */
  transitionImpulse?: CameraTransitionImpulse;
}

export interface ComputedCameraTransform {
  position: [number, number, number];
  lookAt: [number, number, number];
  fov: number;
  /** Optional unit quaternion [x, y, z, w] when `useQuaternionSlerp` is enabled */
  quaternion?: [number, number, number, number];
  /** Computed or explicit optical focus distance in meters */
  focusDistance?: number;
  /** Simulated lens aperture (f-stop) if specified on the keyframe */
  aperture?: number;
}

/**
 * Converts a 35mm cinema lens focal length (mm) into vertical FOV (degrees).
 * Clamped to [12, 78] degrees to match BeforeTheDawn lens safety bounds.
 */
export function focalLengthMmToFov(focalLengthMm: number, sensorHeightMm = 24): number {
  const safeFocal = Math.max(8, focalLengthMm);
  const fovDeg = 2 * Math.atan(sensorHeightMm / (2 * safeFocal)) * (180 / Math.PI);
  return Math.max(12, Math.min(78, fovDeg));
}

function buildLookAtQuaternion(
  eye: [number, number, number],
  target: [number, number, number]
): THREE.Quaternion {
  const eyeVec = new THREE.Vector3(eye[0], eye[1], eye[2]);
  const targetVec = new THREE.Vector3(target[0], target[1], target[2]);
  const dir = new THREE.Vector3().subVectors(targetVec, eyeVec);
  if (dir.lengthSq() < 1e-8) {
    return new THREE.Quaternion();
  }
  dir.normalize();
  const up =
    Math.abs(dir.y) > 0.985 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0);
  const mat = new THREE.Matrix4().lookAt(eyeVec, targetVec, up);
  return new THREE.Quaternion().setFromRotationMatrix(mat);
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
 * Pure deterministic camera math helper (unit-testable without React/WebGL, also reused by Callout3D).
 * Supports v3 framing (`shotScale`, `autoAspectCompensate`, `dampedLookAt`, `occlusionGuard`),
 * v3.2 Tech/Vehicle camera modes (`chase-cam`, `wingman-cam`, `high-speed-flyby`,
 * `macro-orbit`, `blueprint-ortho-transition`), and v4.0 cinematic film modes
 * (`crane`, `arc`, `reveal`, `fly-through`, `aerial`, `pull-back`), focal length lens math,
 * and gimbal-safe quaternion SLERP orientation.
 */
export function computeCameraTransform(
  keyframe: CameraKeyframe3D,
  progress: number,
  timeSec: number,
  aspect: number,
  options?: {
    splinePoint?: [number, number, number] | null;
    characterPositions?: Array<[number, number, number]>;
    roomBounds?: CameraRoomBounds;
    followTarget?: CameraFollowTarget;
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
  let lz = lerp(keyframe.startLookAt[2], keyframe.endLookAt[2], lookEased);

  let px: number;
  let py: number;
  let pz: number;

  const startFov =
    keyframe.focalLengthMm !== undefined
      ? focalLengthMmToFov(keyframe.focalLengthMm)
      : (keyframe.fov ?? 44);
  let baseFov =
    keyframe.endFov !== undefined ? lerp(startFov, keyframe.endFov, eased) : startFov;

  const follow = options?.followTarget;

  // === v3.2 Tech & Vehicle Camera Modes ===
  if ((keyframe.shotType === 'chase-cam' || keyframe.shotType === 'wingman-cam') && follow) {
    const [fx, fy, fz] = follow.position;
    const fwd = follow.forward ?? [0, 0, -1];
    const rgt = follow.right ?? [1, 0, 0];
    const defaultOff: [number, number, number] =
      keyframe.shotType === 'wingman-cam' ? [3.6, 1.15, -3.2] : [0.35, 1.35, -5.2];
    const [ox, oy, oz] = keyframe.chaseOffset ?? defaultOff;

    // Interpolate subtle lateral drift across scene so camera breathes dynamically
    const driftX = lerp(-0.35, 0.35, eased);
    px = fx + rgt[0] * (ox + driftX) + fwd[0] * oz;
    py = fy + oy + fwd[1] * oz * 0.4;
    pz = fz + rgt[2] * (ox + driftX) + fwd[2] * oz;

    lx = fx + fwd[0] * 1.4;
    ly = fy + 0.15;
    lz = fz + fwd[2] * 1.4;
  } else if (keyframe.shotType === 'high-speed-flyby') {
    px = lerp(keyframe.startPosition[0], keyframe.endPosition[0], eased);
    py = lerp(keyframe.startPosition[1], keyframe.endPosition[1], eased);
    pz = lerp(keyframe.startPosition[2], keyframe.endPosition[2], eased);

    if (follow) {
      lx = follow.position[0];
      ly = follow.position[1];
      lz = follow.position[2];
      // Dramatic FOV compression at closest approach (peak speed sensation)
      const dist = Math.hypot(px - lx, py - ly, pz - lz);
      const proximityBoost = Math.max(0, 1 - dist / 16);
      baseFov = baseFov + proximityBoost * 10;
    }
  } else if (keyframe.shotType === 'macro-orbit') {
    const startVecX = keyframe.startPosition[0] - lx;
    const startVecY = keyframe.startPosition[1] - ly;
    const startVecZ = keyframe.startPosition[2] - lz;
    const radius = Math.hypot(startVecX, startVecZ) || 3.2;
    const startAngle = Math.atan2(startVecX, startVecZ);
    const turns = keyframe.macroTurns ?? 0.65;
    const angle = startAngle + turns * Math.PI * 2 * eased;
    const endYOffset = keyframe.endPosition[1] - ly;

    px = lx + Math.sin(angle) * radius;
    py = ly + lerp(startVecY, endYOffset, eased);
    pz = lz + Math.cos(angle) * radius;
  } else if (keyframe.shotType === 'blueprint-ortho-transition') {
    // Smoothly transition from 3D perspective angle to telephoto near-orthographic profile
    const profile = keyframe.orthoProfile ?? 'top-down';
    const distStart = Math.hypot(
      keyframe.startPosition[0] - lx,
      keyframe.startPosition[1] - ly,
      keyframe.startPosition[2] - lz
    );
    const orthoDist = Math.max(18, distStart * 3.1);
    const targetPos: [number, number, number] =
      profile === 'top-down'
        ? [lx, ly + orthoDist, lz + 0.08]
        : [lx + orthoDist, ly + 0.2, lz];

    px = lerp(keyframe.startPosition[0], targetPos[0], eased);
    py = lerp(keyframe.startPosition[1], targetPos[1], eased);
    pz = lerp(keyframe.startPosition[2], targetPos[2], eased);
    // Narrow FOV toward 14° mimics true orthographic projection without swapping camera instance
    baseFov = lerp(startFov, 14, eased);
  } else if (keyframe.shotType === 'crane') {
    // v4.0 Vertical sweeping boom arc rising/lowering with gentle push toward subject
    const [sx, sy, sz] = keyframe.startPosition;
    const [ex, ey, ez] = keyframe.endPosition;
    const posDeltaSq = (ex - sx) ** 2 + (ey - sy) ** 2 + (ez - sz) ** 2;
    if (posDeltaSq < 1e-4) {
      // Synthesize a classic vertical boom rise + subtle push-in when anchors match
      const dx = sx - lx;
      const dz = sz - lz;
      const pushFactor = lerp(1.0, 0.88, eased);
      px = lx + dx * pushFactor;
      py = sy + lerp(0, 2.2, eased) + Math.sin(Math.PI * eased) * 0.4;
      pz = lz + dz * pushFactor;
    } else {
      const boomDelta = ey - sy;
      const arcBump =
        Math.sin(Math.PI * eased) * Math.max(0.32, Math.abs(boomDelta) * 0.16) * (boomDelta >= 0 ? 1 : -0.5);
      const pushScale = lerp(1.0, 0.94, Math.sin(Math.PI * eased));
      const baseX = lerp(sx, ex, eased);
      const baseZ = lerp(sz, ez, eased);
      px = lx + (baseX - lx) * pushScale;
      py = lerp(sy, ey, eased) + arcBump;
      pz = lz + (baseZ - lz) * pushScale;
    }
  } else if (keyframe.shotType === 'arc') {
    // v4.0 Smooth sweeping curved orbital arc around lookAt target
    const startVecX = keyframe.startPosition[0] - lx;
    const startVecY = keyframe.startPosition[1] - ly;
    const startVecZ = keyframe.startPosition[2] - lz;
    const endVecX = keyframe.endPosition[0] - lx;
    const endVecY = keyframe.endPosition[1] - ly;
    const endVecZ = keyframe.endPosition[2] - lz;
    const startRadius = Math.hypot(startVecX, startVecZ) || 4.0;
    const endRadius = Math.hypot(endVecX, endVecZ) || startRadius;
    const startAngle = Math.atan2(startVecX, startVecZ);
    const sweepAngle = keyframe.orbitAngle ?? 0.65;
    const angle = startAngle + sweepAngle * eased;
    const radius = lerp(startRadius, endRadius, eased);

    px = lx + Math.sin(angle) * radius;
    py = ly + lerp(startVecY, endVecY, eased);
    pz = lz + Math.cos(angle) * radius;
  } else if (keyframe.shotType === 'reveal') {
    // v4.0 Starts low/tucked off-axis and sweeps smoothly upward/laterally to unveil full scene
    const [sx, sy, sz] = keyframe.startPosition;
    const [ex, ey, ez] = keyframe.endPosition;
    const liftT = Math.sin(eased * Math.PI * 0.5);
    const posDeltaSq = (ex - sx) ** 2 + (ey - sy) ** 2 + (ez - sz) ** 2;
    if (posDeltaSq < 1e-4) {
      const dx = ex - lx;
      const dz = ez - lz;
      const len = Math.hypot(dx, dz) || 1;
      const rightX = dz / len;
      const rightZ = -dx / len;
      const tuck = 1 - liftT;
      px = ex - rightX * tuck * 1.45;
      py = ey - tuck * 0.85;
      pz = ez - rightZ * tuck * 1.45;
    } else {
      const dx = ex - sx;
      const dz = ez - sz;
      const len = Math.hypot(dx, dz) || 1;
      const latX = -dz / len;
      const latZ = dx / len;
      const lateralArc = Math.sin(Math.PI * eased) * 0.42;
      px = lerp(sx, ex, eased) + latX * lateralArc;
      py = lerp(sy, ey, liftT);
      pz = lerp(sz, ez, eased) + latZ * lateralArc;
    }
  } else if (keyframe.shotType === 'fly-through') {
    // v4.0 Smooth spline forward glide (uses waypoints if supplied, else gentle forward wave)
    if (options?.splinePoint) {
      [px, py, pz] = options.splinePoint;
    } else {
      const [sx, sy, sz] = keyframe.startPosition;
      const [ex, ey, ez] = keyframe.endPosition;
      const dx = ex - sx;
      const dz = ez - sz;
      const len = Math.hypot(dx, dz) || 1;
      const perpX = -dz / len;
      const perpZ = dx / len;
      const wave = Math.sin(Math.PI * eased);
      px = lerp(sx, ex, eased) + perpX * wave * 0.45;
      py = lerp(sy, ey, eased) + wave * 0.22;
      pz = lerp(sz, ez, eased) + perpZ * wave * 0.45;
    }
  } else if (keyframe.shotType === 'aerial') {
    // v4.0 Elevated sweeping bird's-eye establishing drift
    const [sx, sy, sz] = keyframe.startPosition;
    const [ex, ey, ez] = keyframe.endPosition;
    const sweep = Math.sin(Math.PI * eased);
    px = lerp(sx, ex, eased) + sweep * 0.35;
    py = lerp(sy, ey, eased) + sweep * 0.55;
    pz = lerp(sz, ez, eased);
  } else if (keyframe.shotType === 'pull-back') {
    // v4.0 Dramatic slow retreat expanding context around the hero subject
    const [sx, sy, sz] = keyframe.startPosition;
    const [ex, ey, ez] = keyframe.endPosition;
    const pullT = applyEasing(clampedProgress, 'ease-out');
    const posDeltaSq = (ex - sx) ** 2 + (ey - sy) ** 2 + (ez - sz) ** 2;
    if (posDeltaSq < 1e-4) {
      const retreatScale = lerp(1.0, 1.48, pullT);
      px = lx + (sx - lx) * retreatScale;
      py = ly + (sy - ly) * lerp(1.0, 1.25, pullT);
      pz = lz + (sz - lz) * retreatScale;
    } else {
      px = lerp(sx, ex, pullT);
      py = lerp(sy, ey, pullT);
      pz = lerp(sz, ez, pullT);
    }
  } else if (options?.splinePoint) {
    [px, py, pz] = options.splinePoint;
  } else {
    px = lerp(keyframe.startPosition[0], keyframe.endPosition[0], eased);
    py = lerp(keyframe.startPosition[1], keyframe.endPosition[1], eased);
    pz = lerp(keyframe.startPosition[2], keyframe.endPosition[2], eased);
  }

  // Framing offset for headroom & lower subtitle safe-zone
  if (keyframe.framingOffset) {
    lx += keyframe.framingOffset[0];
    ly += keyframe.framingOffset[1];
  }

  // Optional smooth horizontal orbit arc around the lookAt point (standard shots)
  if (
    keyframe.shotType !== 'macro-orbit' &&
    keyframe.shotType !== 'arc' &&
    keyframe.orbitAngle &&
    Math.abs(keyframe.orbitAngle) > 0.0001
  ) {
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

  // Deterministic Camera Occlusion Guard (v3.4 Anti-Blocking):
  // 1) Keeps camera clear of placed character capsules (proximity guard)
  // 2) Checks camera -> lookAt line-of-sight ray so foreground characters never block the subject (non-OTS)
  // 3) Clamps camera cleanly inside optional interior room bounds so walls never block the lens
  if (keyframe.occlusionGuard && options?.characterPositions?.length) {
    const minClearance = 0.88;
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
          const push = minClearance - horizDist + 0.08;
          px += (dirX / norm) * push;
          pz += (dirZ / norm) * push;
          py += 0.1;
        }
      }
    }

    // Line-of-sight ray-to-capsule clearance (disabled for intentional OTS shoulder framing)
    if (keyframe.shotType !== 'ots' && keyframe.shotScale !== 'ots') {
      const segX = lx - px;
      const segZ = lz - pz;
      const segLenSq = segX * segX + segZ * segZ;
      if (segLenSq > 0.25) {
        const segLen = Math.sqrt(segLenSq);
        const blockerRadius = 0.56;
        for (const [cx, cy, cz] of options.characterPositions) {
          if (py < cy - 0.15 || py > cy + 2.2) continue;
          const t = ((cx - px) * segX + (cz - pz) * segZ) / segLenSq;
          // Strictly between camera and subject (ignore the subject itself at t ~ 1)
          if (t > 0.08 && t < 0.84) {
            const closestX = px + segX * t;
            const closestZ = pz + segZ * t;
            const perpX = closestX - cx;
            const perpZ = closestZ - cz;
            const perpDist = Math.hypot(perpX, perpZ);
            if (perpDist < blockerRadius) {
              // Sidestep camera cleanly toward the unobstructed side + slight elevation
              const rightX = -segZ / segLen;
              const rightZ = segX / segLen;
              const sideSign = perpX * rightX + perpZ * rightZ >= 0 ? 1 : -1;
              const shift = blockerRadius - perpDist + 0.28;
              px += rightX * sideSign * shift;
              pz += rightZ * sideSign * shift;
              py += 0.14;
            }
          }
        }
      }
    }
  }

  // Clamp inside interior room walls so 9:16 aspect pullback never clips behind walls
  if (options?.roomBounds) {
    const rb = options.roomBounds;
    px = Math.max(rb.minX, Math.min(rb.maxX, px));
    pz = Math.max(rb.minZ, Math.min(rb.maxZ, pz));
    py = Math.min(rb.maxY, py);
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

  // Deterministic aerodynamic jet turbulence shake (chase-cam / wingman-cam / flyby)
  const aeroShake =
    keyframe.aeroShake ??
    (keyframe.shotType === 'chase-cam' || keyframe.shotType === 'wingman-cam' ? 0.025 : 0);
  if (aeroShake > 0) {
    px += noise1D(timeSec * 9.5, 9719) * aeroShake;
    py += Math.sin(timeSec * 23.0) * aeroShake * 0.45 + noise1D(timeSec * 12.2, 9817) * aeroShake;
    lookOffsetY += noise1D(timeSec * 8.4, 9901) * aeroShake * 0.3;
  }

  // Deterministic high-frequency camera shake (e.g. hoofbeats, impact, sonic boom)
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

  const fov = Math.max(12, Math.min(78, baseFov + zoomDelta));
  const finalLookAt: [number, number, number] = [lx + lookOffsetX, ly + lookOffsetY, lz];
  const finalPos: [number, number, number] = [px, py, pz];

  const computedDistance = Math.hypot(
    finalPos[0] - finalLookAt[0],
    finalPos[1] - finalLookAt[1],
    finalPos[2] - finalLookAt[2]
  );
  const focusDistance =
    keyframe.focusDistance !== undefined ? keyframe.focusDistance : computedDistance;

  let quaternion: [number, number, number, number] | undefined;
  if (keyframe.useQuaternionSlerp) {
    const startFrameOffX = keyframe.framingOffset ? keyframe.framingOffset[0] : 0;
    const startFrameOffY = keyframe.framingOffset ? keyframe.framingOffset[1] : 0;
    const startTarget: [number, number, number] = [
      keyframe.startLookAt[0] + startFrameOffX,
      keyframe.startLookAt[1] + startFrameOffY,
      keyframe.startLookAt[2],
    ];
    const endTarget: [number, number, number] = [
      keyframe.endLookAt[0] + startFrameOffX + lookOffsetX,
      keyframe.endLookAt[1] + startFrameOffY + lookOffsetY,
      keyframe.endLookAt[2],
    ];
    let qEndPos: [number, number, number] = keyframe.endPosition;
    if (keyframe.shotType === 'arc') {
      const svx = keyframe.startPosition[0] - startTarget[0];
      const svz = keyframe.startPosition[2] - startTarget[2];
      const evx = keyframe.endPosition[0] - endTarget[0];
      const evz = keyframe.endPosition[2] - endTarget[2];
      const endRadius = Math.hypot(evx, evz) || Math.hypot(svx, svz) || 4.0;
      const endAngle = Math.atan2(svx, svz) + (keyframe.orbitAngle ?? 0.65);
      qEndPos = [
        endTarget[0] + Math.sin(endAngle) * endRadius,
        keyframe.endPosition[1],
        endTarget[2] + Math.cos(endAngle) * endRadius,
      ];
    }
    const qStart = buildLookAtQuaternion(keyframe.startPosition, startTarget);
    const qEnd = buildLookAtQuaternion(qEndPos, endTarget);
    const qOut = new THREE.Quaternion().slerpQuaternions(qStart, qEnd, lookEased).normalize();
    quaternion = [qOut.x, qOut.y, qOut.z, qOut.w];
  }

  return {
    position: finalPos,
    lookAt: finalLookAt,
    fov,
    quaternion,
    focusDistance,
    aperture: keyframe.aperture,
  };
}

/**
 * Deterministic 3D Camera Director v4.0 driven strictly by Remotion frame progress & timeSec.
 * Supports documentary character shots, aerospace/vehicle/gadget modes, and cinematic film
 * moves (`crane`, `arc`, `reveal`, `fly-through`, `aerial`, `pull-back`) with focal length math
 * and gimbal-safe quaternion SLERP orientation.
 */
export const CameraDirector: React.FC<CameraDirectorProps> = ({
  keyframe,
  progress,
  timeSec = 0,
  characterPositions,
  roomBounds,
  followTarget,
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

  const baseTransform = computeCameraTransform(
    keyframe,
    progress,
    timeSec,
    aspect,
    {
      splinePoint,
      characterPositions,
      roomBounds,
      followTarget,
      transitionImpulse,
    }
  );

  let position = baseTransform.position;
  let lookAt = baseTransform.lookAt;
  let fov = baseTransform.fov;
  const quaternion = baseTransform.quaternion;

  if (keyframe.cameraPhysics) {
    const inferredDur = progress > 0.001 && timeSec > 0 ? Math.max(0.5, timeSec / progress) : 4.0;
    const phys = evaluatePhysicalCamera(
      (sampleT) => {
        const p = Math.max(0, Math.min(1, sampleT / inferredDur));
        const sp = splineCurve
          ? (() => {
              const pt = splineCurve.getPoint(applyEasing(p, keyframe.easing ?? 'ease-in-out'));
              return [pt.x, pt.y, pt.z] as [number, number, number];
            })()
          : null;
        return computeCameraTransform(keyframe, p, sampleT, aspect, {
          splinePoint: sp,
          characterPositions,
          roomBounds,
          followTarget,
          transitionImpulse,
        });
      },
      timeSec,
      keyframe.cameraPhysics
    );
    position = phys.position;
    lookAt = phys.lookAt;
    fov = phys.fov;
  }

  const [px, py, pz] = position;
  const [lx, ly, lz] = lookAt;

  useLayoutEffect(() => {
    camera.position.set(px, py, pz);
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    if (quaternion) {
      camera.quaternion.set(quaternion[0], quaternion[1], quaternion[2], quaternion[3]);
    } else {
      camera.lookAt(lx, ly, lz);
    }
    camera.updateMatrixWorld();
  }, [camera, px, py, pz, lx, ly, lz, fov, quaternion]);

  return null;
};
