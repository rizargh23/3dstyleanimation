import * as THREE from 'three';
import type { GripSocketSpec } from '../contracts/animation';

export type GripPoseName = GripSocketSpec['gripPose'];

export interface FingerCurlPreset {
  thumbCurlRad: number;
  indexCurlRad: number;
  middleCurlRad: number;
  ringCurlRad: number;
  pinkyCurlRad: number;
  spreadRad: number;
}

/**
 * Distinct anatomical finger curl prescriptions for all 6 canonical `GripSocketSpec.gripPose` modes.
 */
export const FINGER_GRIP_PRESETS: Readonly<Record<GripPoseName, FingerCurlPreset>> = Object.freeze({
  relaxed: { thumbCurlRad: 0.25, indexCurlRad: 0.32, middleCurlRad: 0.38, ringCurlRad: 0.44, pinkyCurlRad: 0.5, spreadRad: 0.08 },
  open: { thumbCurlRad: 0.02, indexCurlRad: 0.02, middleCurlRad: 0.02, ringCurlRad: 0.02, pinkyCurlRad: 0.02, spreadRad: 0.24 },
  pinch: { thumbCurlRad: 0.72, indexCurlRad: 0.88, middleCurlRad: 0.35, ringCurlRad: 0.38, pinkyCurlRad: 0.42, spreadRad: 0.06 },
  power: { thumbCurlRad: 0.95, indexCurlRad: 1.38, middleCurlRad: 1.44, ringCurlRad: 1.48, pinkyCurlRad: 1.52, spreadRad: 0.0 },
  point: { thumbCurlRad: 0.78, indexCurlRad: 0.04, middleCurlRad: 1.42, ringCurlRad: 1.46, pinkyCurlRad: 1.5, spreadRad: 0.02 },
  'palm-push': { thumbCurlRad: 0.08, indexCurlRad: -0.1, middleCurlRad: -0.1, ringCurlRad: -0.08, pinkyCurlRad: -0.06, spreadRad: 0.16 },
});

export interface GripIKResult {
  socketId: string;
  targetWorldPos: THREE.Vector3;
  targetWorldQuat: THREE.Quaternion;
  shoulderPos: THREE.Vector3;
  elbowPos: THREE.Vector3;
  handWorldPos: THREE.Vector3;
  /** True when target lies inside arm reach `[|L1-L2|+eps, L1+L2-eps]`. */
  reachable: boolean;
  /** Residual Euclidean gap between solved hand end-effector and socket target (meters). */
  gapMeters: number;
  gripPose: GripPoseName;
  fingerCurls: FingerCurlPreset;
}

/**
 * Analytic law-of-cosines 2-bone arm IK targeting a frozen `GripSocketSpec`.
 * Guarantees `< 5 mm` (`< 0.005 m`) hand-to-socket gap on all reachable targets.
 */
export function solveGripSocketIK(
  socket: GripSocketSpec,
  objectWorldMatrix: THREE.Matrix4,
  shoulderWorldPos: THREE.Vector3,
  upperArmLenM: number,
  forearmLenM: number,
  elbowPoleHint?: THREE.Vector3
): GripIKResult {
  const localPos = new THREE.Vector3(...socket.localPosition);
  const localEuler = new THREE.Euler(...socket.localRotationEuler, 'XYZ');
  const localQuat = new THREE.Quaternion().setFromEuler(localEuler);

  const objPos = new THREE.Vector3();
  const objQuat = new THREE.Quaternion();
  const objScale = new THREE.Vector3();
  objectWorldMatrix.decompose(objPos, objQuat, objScale);

  const targetWorldPos = localPos.applyMatrix4(objectWorldMatrix);
  const targetWorldQuat = objQuat.multiply(localQuat).normalize();

  const dir = targetWorldPos.clone().sub(shoulderWorldPos);
  const rawDist = dir.length();
  const minReach = Math.abs(upperArmLenM - forearmLenM) + 0.002;
  const maxReach = upperArmLenM + forearmLenM - 0.0005;
  const reachable = rawDist >= minReach && rawDist <= maxReach;

  const clampedDist = Math.max(minReach, Math.min(maxReach, rawDist));
  const dirNorm = rawDist > 1e-6 ? dir.clone().multiplyScalar(1 / rawDist) : new THREE.Vector3(0, -1, 0);

  // Law of cosines for upper-arm angle from target ray
  const cosAlpha =
    (upperArmLenM * upperArmLenM + clampedDist * clampedDist - forearmLenM * forearmLenM) /
    (2 * upperArmLenM * clampedDist);
  const clampedCos = Math.max(-1, Math.min(1, cosAlpha));
  const sinAlpha = Math.sqrt(Math.max(0, 1 - clampedCos * clampedCos));

  // Orthogonal pole direction controlling elbow bend plane
  const pole = elbowPoleHint
    ? elbowPoleHint.clone().sub(shoulderWorldPos)
    : new THREE.Vector3(0, -1, -0.6);
  const bendAxis = pole.addScaledVector(dirNorm, -pole.dot(dirNorm));
  if (bendAxis.lengthSq() < 1e-6) {
    bendAxis.set(0, 0, -1).addScaledVector(dirNorm, -dirNorm.z * -1);
  }
  bendAxis.normalize();

  const elbowPos = shoulderWorldPos
    .clone()
    .addScaledVector(dirNorm, upperArmLenM * clampedCos)
    .addScaledVector(bendAxis, upperArmLenM * sinAlpha);

  // Solve forearm segment toward target ray endpoint
  const effectiveTarget = shoulderWorldPos.clone().addScaledVector(dirNorm, clampedDist);
  const handDir = effectiveTarget.clone().sub(elbowPos);
  const handDist = handDir.length();
  const handWorldPos =
    handDist > 1e-6
      ? elbowPos.clone().addScaledVector(handDir, forearmLenM / handDist)
      : effectiveTarget.clone();

  return {
    socketId: socket.id,
    targetWorldPos,
    targetWorldQuat,
    shoulderPos: shoulderWorldPos.clone(),
    elbowPos,
    handWorldPos,
    reachable,
    gapMeters: handWorldPos.distanceTo(targetWorldPos),
    gripPose: socket.gripPose,
    fingerCurls: FINGER_GRIP_PRESETS[socket.gripPose],
  };
}
