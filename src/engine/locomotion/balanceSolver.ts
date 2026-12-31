import * as THREE from 'three';
import type { BodyProportionSpec } from '../character/anatomy';
import type { HumanLocomotionPose } from './humanLocomotion';

/**
 * Engine3D V5.0 — Center-of-Mass Balance Solver & Sequenced Body Turning.
 */

export interface BalanceAdjustedPose {
  pose: HumanLocomotionPose;
  /** Lean angle compensating linear acceleration/braking (radians) */
  inertialPitchLean: number;
  /** Lateral banking angle compensating angular velocity during turns (radians) */
  centrifugalRollLean: number;
  /** Horizontal distance from CoM projection to support center (meters) */
  supportMargin: number;
}

const GRAVITY = 9.81;

/**
 * Adjusts pelvis shift and torso lean so the character's center-of-mass stays
 * physically balanced over its active support foot/polygon and reacts to acceleration.
 */
export function solveWeightAndBalance(
  pose: HumanLocomotionPose,
  linearAccelFwd: number,
  angularVelYaw: number,
  speedMps: number,
  _anatomy: BodyProportionSpec
): BalanceAdjustedPose {
  // Support polygon center between planted feet
  const lPlanted = pose.leftFoot.planted;
  const rPlanted = pose.rightFoot.planted;
  const supportX =
    lPlanted && rPlanted
      ? (pose.leftFoot.position[0] + pose.rightFoot.position[0]) * 0.5
      : lPlanted
        ? pose.leftFoot.position[0]
        : rPlanted
          ? pose.rightFoot.position[0]
          : 0;

  // Gentle weight pull toward stance leg
  const targetShiftX = supportX * (lPlanted && rPlanted ? 0.1 : 0.26);
  const adjustedPelvisX = pose.pelvisOffset[0] * 0.65 + targetShiftX * 0.35;

  // Physical inertial lean: tan(theta) = a / g
  const inertialPitchLean = Math.max(-0.24, Math.min(0.28, Math.atan(linearAccelFwd / GRAVITY) * 0.85));
  // Centrifugal bank lean in curved turns: tan(phi) = v * omega / g
  const centrifugalRollLean = Math.max(
    -0.22,
    Math.min(0.22, Math.atan((speedMps * angularVelYaw) / GRAVITY) * 0.72)
  );

  const pitchQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(inertialPitchLean, 0, centrifugalRollLean));
  const newSpineLower = pose.spineLowerQuat.clone().multiply(pitchQ).normalize();

  const supportMargin = Math.abs(adjustedPelvisX - supportX);

  return {
    pose: {
      ...pose,
      pelvisOffset: [adjustedPelvisX, pose.pelvisOffset[1], pose.pelvisOffset[2]],
      spineLowerQuat: newSpineLower,
      comOffset: [adjustedPelvisX, pose.comOffset[1], pose.comOffset[2] + Math.sin(inertialPitchLean) * 0.12],
    },
    inertialPitchLean,
    centrifugalRollLean,
    supportMargin,
  };
}

export interface SequencedTurnAngles {
  eyeYaw: number;
  headYaw: number;
  neckYaw: number;
  chestYaw: number;
  pelvisYaw: number;
  footStepPhase: number;
}

function minJerk(u: number): number {
  const t = Math.max(0, Math.min(1, u));
  return t * t * t * (10 + t * (-15 + 6 * t));
}

/**
 * Eliminates rigid "rotating statue" turns by sequencing segments with realistic neural lag:
 * Eyes lead (+0.16) -> Head (+0.10) -> Neck (+0.05) -> Chest (0.0) -> Pelvis (-0.10).
 */
export function computeSequencedBodyTurn(
  startYaw: number,
  endYaw: number,
  progress: number
): SequencedTurnAngles {
  let delta = endYaw - startYaw;
  while (delta > Math.PI) delta -= Math.PI * 2;
  while (delta < -Math.PI) delta += Math.PI * 2;

  const p = Math.max(0, Math.min(1, progress));
  const sample = (offset: number) => startYaw + delta * minJerk((p + offset) / (1 + Math.max(0, offset * 0.3)));

  return {
    eyeYaw: sample(0.18),
    headYaw: sample(0.12),
    neckYaw: sample(0.06),
    chestYaw: sample(0.0),
    pelvisYaw: sample(-0.1),
    footStepPhase: Math.min(1, Math.max(0, (p - 0.12) / 0.88)),
  };
}
