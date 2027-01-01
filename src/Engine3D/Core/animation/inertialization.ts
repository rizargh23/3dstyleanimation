import * as THREE from 'three';

/**
 * Bollo (GDC 2018) analytical C2-continuous quintic polynomial inertialization.
 * Decays an initial offset state `(x0, v0, a0)` strictly to `(0, 0, 0)` at `t = duration`
 * using a single target pose evaluation (`1×` eval, zero double-pose cross-fade cost).
 */
export function computeQuinticInertialOffset(
  x0: number,
  v0: number,
  a0: number,
  t: number,
  duration: number
): number {
  if (duration <= 1e-6 || t >= duration) return 0;
  if (t <= 0) return x0;

  // Ensure initial acceleration cannot produce extreme overshoot during rapid reversals
  let a = a0;
  const maxNegAccel = -5 * (v0 / duration) - (10 * x0) / (duration * duration);
  if (x0 > 0) {
    a = Math.min(a, maxNegAccel);
  } else if (x0 < 0) {
    a = Math.max(a, maxNegAccel);
  }

  const T = duration;
  const T2 = T * T;
  const T3 = T2 * T;
  const T4 = T3 * T;
  const T5 = T4 * T;

  const A = -(a * T2 + 6 * v0 * T + 12 * x0) / (2 * T5);
  const B = (3 * a * T2 + 16 * v0 * T + 30 * x0) / (2 * T4);
  const C = -(3 * a * T2 + 12 * v0 * T + 20 * x0) / (2 * T3);

  const t2 = t * t;
  const t3 = t2 * t;
  const t4 = t3 * t;
  const t5 = t4 * t;

  return A * t5 + B * t4 + C * t3 + 0.5 * a * t2 + v0 * t + x0;
}

/**
 * Applies scalar quintic inertialization to `targetValue` from prior offset `(x0, v0, a0)`.
 */
export function inertializeScalar(
  targetValue: number,
  x0: number,
  v0: number,
  a0: number,
  elapsedSec: number,
  durationSec: number
): number {
  return targetValue + computeQuinticInertialOffset(x0, v0, a0, elapsedSec, durationSec);
}

/**
 * Applies component-wise quintic inertialization to a `THREE.Vector3` target.
 */
export function inertializeVector3(
  target: THREE.Vector3,
  x0: THREE.Vector3,
  v0: THREE.Vector3,
  a0: THREE.Vector3,
  elapsedSec: number,
  durationSec: number,
  out = new THREE.Vector3()
): THREE.Vector3 {
  out.set(
    target.x + computeQuinticInertialOffset(x0.x, v0.x, a0.x, elapsedSec, durationSec),
    target.y + computeQuinticInertialOffset(x0.y, v0.y, a0.y, elapsedSec, durationSec),
    target.z + computeQuinticInertialOffset(x0.z, v0.z, a0.z, elapsedSec, durationSec)
  );
  return out;
}

/**
 * Applies log/exp axis-angle quintic inertialization to a unit `THREE.Quaternion`.
 * Always guarantees a normalized unit quaternion output with zero gimbal lock.
 */
export function inertializeQuaternion(
  target: THREE.Quaternion,
  prevRotation: THREE.Quaternion,
  angularVelRadPerSec: number,
  elapsedSec: number,
  durationSec: number,
  out = new THREE.Quaternion()
): THREE.Quaternion {
  if (durationSec <= 1e-6 || elapsedSec >= durationSec) {
    return out.copy(target).normalize();
  }

  // Shortest-arc difference qDiff = prev * target^-1
  const qTargetInv = target.clone().normalize().invert();
  const qDiff = prevRotation.clone().normalize().multiply(qTargetInv);
  if (qDiff.w < 0) {
    qDiff.set(-qDiff.x, -qDiff.y, -qDiff.z, -qDiff.w);
  }

  const sinHalf = Math.hypot(qDiff.x, qDiff.y, qDiff.z);
  if (sinHalf < 1e-6) {
    return out.copy(target).normalize();
  }

  const angle0 = 2 * Math.atan2(sinHalf, Math.min(1, Math.max(-1, qDiff.w)));
  const axisX = qDiff.x / sinHalf;
  const axisY = qDiff.y / sinHalf;
  const axisZ = qDiff.z / sinHalf;

  const angle = computeQuinticInertialOffset(angle0, angularVelRadPerSec, 0, elapsedSec, durationSec);
  const half = angle * 0.5;
  const s = Math.sin(half);
  const qOffset = new THREE.Quaternion(axisX * s, axisY * s, axisZ * s, Math.cos(half));
  return out.copy(qOffset).multiply(target).normalize();
}

/**
 * 8 canonical gait phases for clean locomotion transition matching (avoids leg cross-over).
 */
export const GAIT_PHASES_8 = [
  'heelStrikeL',
  'loadingL',
  'midStanceL',
  'pushOffL',
  'heelStrikeR',
  'loadingR',
  'midStanceR',
  'pushOffR',
] as const;

export type GaitPhase8Name = (typeof GAIT_PHASES_8)[number];

export interface PhaseMatchResult {
  phaseIndex: number;
  phaseName: GaitPhase8Name;
  /** Matched quantized phase in [0..1) aligned to target cycle boundaries. */
  matchedPhase01: number;
  /** Continuous phase offset delta wrapped within (-0.5..0.5]. */
  phaseError: number;
}

function wrap01(v: number): number {
  const f = v - Math.floor(v);
  return f < 0 ? f + 1 : f;
}

/**
 * Quantizes and aligns a source locomotion phase to the closest of the 8 canonical gait phases,
 * shifting seamlessly by `targetCycleOffset` across cycle boundaries.
 */
export function matchLocomotionPhase8(
  sourcePhase01: number,
  targetCycleOffset = 0
): PhaseMatchResult {
  const src = wrap01(sourcePhase01);
  const scaled = src * 8;
  const phaseIndex = Math.round(scaled) % 8;
  const quantized = phaseIndex / 8;
  const matchedPhase01 = wrap01(quantized + targetCycleOffset);

  let error = matchedPhase01 - src;
  if (error > 0.5) error -= 1;
  if (error <= -0.5) error += 1;

  return {
    phaseIndex,
    phaseName: GAIT_PHASES_8[phaseIndex],
    matchedPhase01,
    phaseError: error,
  };
}
