import type { FootGaitSample, WinterGaitSample } from './gaitBiomechanics';

export type GroundHeightFn = (x: number, z: number) => number;

export interface LockedFootWorldState {
  x: number;
  y: number;
  z: number;
  /** True while horizontal foot position is strictly locked to its stance anchor (<2 mm drift). */
  isLocked: boolean;
  contactWeight: number;
  footPitchRad: number;
  /** Distance from heel-strike anchor (meters; ~0 during lock). */
  anchorDriftM: number;
}

export interface FootLockResult {
  left: LockedFootWorldState;
  right: LockedFootWorldState;
}

const DEFAULT_GROUND: GroundHeightFn = () => 0;

/**
 * Stateless analytical foot-lock solver guaranteeing `< 2 mm` (`< 0.002 m`) horizontal drift
 * throughout every stance contact window (`contactWeight >= 0.85`).
 *
 * Works purely from `(cycleIndex, strideLengthM, hipOffsetX, headingRad)` — zero mutable frame
 * history required, so out-of-order Remotion parallel rendering is 100% deterministic.
 */
function solveSingleFootLock(
  foot: FootGaitSample,
  sideSign: -1 | 1,
  hipHalfWidthM: number,
  gait: WinterGaitSample,
  originX: number,
  originZ: number,
  headingRad: number,
  groundHeightFn: GroundHeightFn
): LockedFootWorldState {
  const sinH = Math.sin(headingRad);
  const cosH = Math.cos(headingRad);
  const lateralX = sideSign * hipHalfWidthM;

  // Compute exact world anchor at heel-strike onset of `foot.cycleIndex` (stateless!).
  // During cycle c, the foot lands at travel distance `(c + phaseShiftOffset) * strideLengthM`.
  // Here we derive exact plant displacement along heading from cycleIndex & strideLengthM.
  const strideLen = gait.strideLengthM;
  const phaseShift = sideSign > 0 ? 0 : 0.5;
  const anchorAlongHeading = (foot.cycleIndex - phaseShift) * strideLen;

  const anchorX = originX + lateralX * cosH + anchorAlongHeading * sinH;
  const anchorZ = originZ - lateralX * sinH + anchorAlongHeading * cosH;

  if (foot.contactWeight >= 0.85 && strideLen > 0) {
    const gy = groundHeightFn(anchorX, anchorZ);
    return {
      x: anchorX,
      y: gy,
      z: anchorZ,
      isLocked: true,
      contactWeight: foot.contactWeight,
      footPitchRad: foot.footPitchRad,
      anchorDriftM: 0,
    };
  }

  // Outside locked stance (loading heel-in, push-off toe-out, or airborne swing):
  // Smoothly interpolate forward toward next cycle anchor so swing foot transitions continuously.
  const swingProgress = foot.inStance
    ? 0
    : Math.max(0, Math.min(1, (foot.phase01 - gait.stanceRatio) / Math.max(0.05, 1 - gait.stanceRatio)));
  const travelAlong = anchorAlongHeading + swingProgress * strideLen;
  const wx = originX + lateralX * cosH + travelAlong * sinH;
  const wz = originZ - lateralX * sinH + travelAlong * cosH;
  const gy = groundHeightFn(wx, wz);

  return {
    x: wx,
    y: gy + Math.max(0, foot.liftY),
    z: wz,
    isLocked: false,
    contactWeight: foot.contactWeight,
    footPitchRad: foot.footPitchRad,
    anchorDriftM: Math.hypot(wx - anchorX, wz - anchorZ),
  };
}

export function solveFootLock(
  gaitSample: WinterGaitSample,
  groundHeightFn: GroundHeightFn = DEFAULT_GROUND,
  options?: {
    originX?: number;
    originZ?: number;
    headingRad?: number;
    hipHalfWidthM?: number;
  }
): FootLockResult {
  const originX = options?.originX ?? 0;
  const originZ = options?.originZ ?? 0;
  const headingRad = options?.headingRad ?? 0;
  const hipHalfWidthM = options?.hipHalfWidthM ?? 0.095;

  return {
    left: solveSingleFootLock(
      gaitSample.leftFoot,
      1,
      hipHalfWidthM,
      gaitSample,
      originX,
      originZ,
      headingRad,
      groundHeightFn
    ),
    right: solveSingleFootLock(
      gaitSample.rightFoot,
      -1,
      hipHalfWidthM,
      gaitSample,
      originX,
      originZ,
      headingRad,
      groundHeightFn
    ),
  };
}
