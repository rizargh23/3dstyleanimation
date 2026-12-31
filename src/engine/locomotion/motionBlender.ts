import type { HumanLocomotionPose } from './humanLocomotion';

/**
 * Engine3D V5.0 — Quaternion Minimum-Jerk Motion Blender.
 * Prevents Euler gimbal flips and mechanical popping between locomotion states.
 */

export function minimumJerkWeight(t: number): number {
  const u = Math.max(0, Math.min(1, t));
  return u * u * u * (10 + u * (-15 + 6 * u));
}

function lerpVec3(
  a: [number, number, number],
  b: [number, number, number],
  w: number
): [number, number, number] {
  return [
    a[0] + (b[0] - a[0]) * w,
    a[1] + (b[1] - a[1]) * w,
    a[2] + (b[2] - a[2]) * w,
  ];
}

/**
 * Smoothly blends two `HumanLocomotionPose` states via shortest-arc quaternion SLERP
 * and minimum-jerk easing for natural inertia continuity.
 */
export function blendLocomotionPoses(
  from: HumanLocomotionPose,
  to: HumanLocomotionPose,
  rawWeight: number
): HumanLocomotionPose {
  const w = minimumJerkWeight(rawWeight);
  if (w <= 0.0001) return from;
  if (w >= 0.9999) return to;

  return {
    state: w >= 0.5 ? to.state : from.state,
    timeSec: to.timeSec,
    distanceTraveled: from.distanceTraveled + (to.distanceTraveled - from.distanceTraveled) * w,
    speedMps: from.speedMps + (to.speedMps - from.speedMps) * w,
    pelvisOffset: lerpVec3(from.pelvisOffset, to.pelvisOffset, w),
    pelvisQuat: from.pelvisQuat.clone().slerp(to.pelvisQuat, w).normalize(),
    spineLowerQuat: from.spineLowerQuat.clone().slerp(to.spineLowerQuat, w).normalize(),
    spineMidQuat: from.spineMidQuat.clone().slerp(to.spineMidQuat, w).normalize(),
    chestQuat: from.chestQuat.clone().slerp(to.chestQuat, w).normalize(),
    neckQuat: from.neckQuat.clone().slerp(to.neckQuat, w).normalize(),
    headQuat: from.headQuat.clone().slerp(to.headQuat, w).normalize(),
    leftShoulderQuat: from.leftShoulderQuat.clone().slerp(to.leftShoulderQuat, w).normalize(),
    leftElbowAngle: from.leftElbowAngle + (to.leftElbowAngle - from.leftElbowAngle) * w,
    rightShoulderQuat: from.rightShoulderQuat.clone().slerp(to.rightShoulderQuat, w).normalize(),
    rightElbowAngle: from.rightElbowAngle + (to.rightElbowAngle - from.rightElbowAngle) * w,
    leftFoot: {
      position: lerpVec3(from.leftFoot.position, to.leftFoot.position, w),
      pitch: from.leftFoot.pitch + (to.leftFoot.pitch - from.leftFoot.pitch) * w,
      roll: from.leftFoot.roll + (to.leftFoot.roll - from.leftFoot.roll) * w,
      phase: w >= 0.5 ? to.leftFoot.phase : from.leftFoot.phase,
      planted: w >= 0.5 ? to.leftFoot.planted : from.leftFoot.planted,
      lift: from.leftFoot.lift + (to.leftFoot.lift - from.leftFoot.lift) * w,
      subPhase: w >= 0.5 ? to.leftFoot.subPhase : from.leftFoot.subPhase,
    },
    rightFoot: {
      position: lerpVec3(from.rightFoot.position, to.rightFoot.position, w),
      pitch: from.rightFoot.pitch + (to.rightFoot.pitch - from.rightFoot.pitch) * w,
      roll: from.rightFoot.roll + (to.rightFoot.roll - from.rightFoot.roll) * w,
      phase: w >= 0.5 ? to.rightFoot.phase : from.rightFoot.phase,
      planted: w >= 0.5 ? to.rightFoot.planted : from.rightFoot.planted,
      lift: from.rightFoot.lift + (to.rightFoot.lift - from.rightFoot.lift) * w,
      subPhase: w >= 0.5 ? to.rightFoot.subPhase : from.rightFoot.subPhase,
    },
    comOffset: lerpVec3(from.comOffset, to.comOffset, w),
    groundReaction: from.groundReaction + (to.groundReaction - from.groundReaction) * w,
    airborne: w >= 0.5 ? to.airborne : from.airborne,
    acceleration: lerpVec3(from.acceleration, to.acceleration, w),
  };
}
