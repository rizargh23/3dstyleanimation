import * as THREE from 'three';

/**
 * Engine3D V5.0 — Analytic Quaternion IK Solvers.
 * 100% deterministic, zero iteration drift, gimbal-safe, safe reach clamping.
 */

export type Vec3 = [number, number, number];

export interface TwoBoneIKResult {
  midPos: Vec3;
  endPos: Vec3;
  /** World-space upper limb direction quaternion (maps local -Y to upper bone direction) */
  upperQuat: THREE.Quaternion;
  /** Local lower-limb bend angle in radians (relative to straight extension) */
  bendAngle: number;
  /** World-space lower limb direction quaternion */
  lowerQuat: THREE.Quaternion;
  /** True when target exceeded max or fell inside min reach */
  clamped: boolean;
  /** Normalized target distance / (midLen + endLen) */
  reachRatio: number;
}

const DOWN_Y = new THREE.Vector3(0, -1, 0);

function quatFromDownToDir(dir: THREE.Vector3, poleHint: THREE.Vector3): THREE.Quaternion {
  const d = dir.clone().normalize();
  if (d.lengthSq() < 1e-8) return new THREE.Quaternion();

  // Construct orthonormal limb frame with -Y along bone axis and Z aligned cleanly with pole hint
  const yAxis = d.clone().negate(); // +Y points from end back to root
  const zRaw = poleHint.clone().addScaledVector(yAxis, -poleHint.dot(yAxis));
  const zAxis =
    zRaw.lengthSq() > 1e-6
      ? zRaw.normalize()
      : Math.abs(yAxis.z) < 0.9
        ? new THREE.Vector3(0, 0, 1).addScaledVector(yAxis, -yAxis.z).normalize()
        : new THREE.Vector3(1, 0, 0).addScaledVector(yAxis, -yAxis.x).normalize();
  const xAxis = new THREE.Vector3().crossVectors(yAxis, zAxis).normalize();
  zAxis.crossVectors(xAxis, yAxis).normalize();

  const mat = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis);
  return new THREE.Quaternion().setFromRotationMatrix(mat).normalize();
}

/**
 * Analytic Law-of-Cosines Two-Bone IK Solver.
 * Works for legs (thigh -> shin -> ankle) and arms (upperArm -> forearm -> wrist).
 */
export function solveTwoBoneIK(
  rootPos: Vec3,
  midLen: number,
  endLen: number,
  targetPos: Vec3,
  poleVec: Vec3
): TwoBoneIKResult {
  const root = new THREE.Vector3(...rootPos);
  const target = new THREE.Vector3(...targetPos);
  const pole = new THREE.Vector3(...poleVec);

  const toTarget = new THREE.Vector3().subVectors(target, root);
  const rawDist = toTarget.length();
  const maxReach = Math.max(0.02, (midLen + endLen) * 0.998);
  const minReach = Math.max(0.02, Math.abs(midLen - endLen) + 0.015);
  const dist = Math.max(minReach, Math.min(maxReach, rawDist || minReach));
  const clamped = rawDist > maxReach || rawDist < minReach;

  const dir = rawDist > 1e-6 ? toTarget.clone().divideScalar(rawDist) : DOWN_Y.clone();
  const endVec = root.clone().addScaledVector(dir, dist);

  // Law of cosines for angle at root joint
  const cosAngle = Math.max(
    -1,
    Math.min(1, (midLen * midLen + dist * dist - endLen * endLen) / (2 * midLen * dist))
  );
  const sinAngle = Math.sqrt(Math.max(0, 1 - cosAngle * cosAngle));

  // Project pole vector onto plane perpendicular to dir to pick consistent knee/elbow plane
  let bendAxis = pole.clone().addScaledVector(dir, -pole.dot(dir));
  if (bendAxis.lengthSq() < 1e-6) {
    bendAxis = Math.abs(dir.z) < 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
    bendAxis.addScaledVector(dir, -bendAxis.dot(dir));
  }
  bendAxis.normalize();

  const midVec = root
    .clone()
    .addScaledVector(dir, cosAngle * midLen)
    .addScaledVector(bendAxis, sinAngle * midLen);

  const upperDir = new THREE.Vector3().subVectors(midVec, root).normalize();
  const lowerDir = new THREE.Vector3().subVectors(endVec, midVec).normalize();

  const bendAngle = Math.acos(Math.max(-1, Math.min(1, upperDir.dot(lowerDir))));

  const upperQuat = quatFromDownToDir(upperDir, bendAxis);
  const lowerQuat = quatFromDownToDir(lowerDir, bendAxis);

  return {
    midPos: [midVec.x, midVec.y, midVec.z],
    endPos: [endVec.x, endVec.y, endVec.z],
    upperQuat,
    lowerQuat,
    bendAngle,
    clamped,
    reachRatio: rawDist / Math.max(0.01, midLen + endLen),
  };
}

export interface FootGroundIKResult {
  ik: TwoBoneIKResult;
  ankleTarget: Vec3;
  groundY: number;
  /** Quaternion aligning foot sole with terrain surface normal */
  footSlopeQuat: THREE.Quaternion;
  /** Pelvis drop required (>= 0) when ground is below reachable straight leg */
  requiredPelvisDrop: number;
  /** Pitch angle along forward direction matched to terrain slope */
  slopePitch: number;
}

/**
 * Foot Ground-Contact IK solver that snaps ankle vertically onto terrain, aligns sole
 * with the ground normal, and reports any downward pelvis drop needed to avoid leg stretch.
 */
export function solveFootGroundIK(
  hipPos: Vec3,
  desiredFootWorldPos: Vec3,
  thighLen: number,
  shinLen: number,
  ankleHeight: number,
  terrainHeightFn: (x: number, z: number) => number = () => 0,
  terrainNormalFn: (x: number, z: number) => Vec3 = () => [0, 1, 0],
  forwardVec: Vec3 = [0, 0, 1],
  kneePoleOffset: Vec3 = [0, 0, 1]
): FootGroundIKResult {
  const groundY = terrainHeightFn(desiredFootWorldPos[0], desiredFootWorldPos[2]);
  const normalRaw = terrainNormalFn(desiredFootWorldPos[0], desiredFootWorldPos[2]);
  const groundNormal = new THREE.Vector3(...normalRaw).normalize();
  const minAnkleY = groundY + ankleHeight;
  const ankleTarget: Vec3 = [
    desiredFootWorldPos[0],
    Math.max(desiredFootWorldPos[1], minAnkleY),
    desiredFootWorldPos[2],
  ];

  // Check if leg can reach down to groundY without hyper-extending
  const dx = ankleTarget[0] - hipPos[0];
  const dy = ankleTarget[1] - hipPos[1];
  const dz = ankleTarget[2] - hipPos[2];
  const dist = Math.hypot(dx, dy, dz);
  const maxLegReach = (thighLen + shinLen) * 0.992;
  const requiredPelvisDrop =
    dist > maxLegReach && ankleTarget[1] < hipPos[1] ? Math.min(0.35, dist - maxLegReach) : 0;

  const adjustedHip: Vec3 = [hipPos[0], hipPos[1] - requiredPelvisDrop, hipPos[2]];
  const ik = solveTwoBoneIK(adjustedHip, thighLen, shinLen, ankleTarget, kneePoleOffset);

  const up = new THREE.Vector3(0, 1, 0);
  const footSlopeQuat = new THREE.Quaternion().setFromUnitVectors(up, groundNormal).normalize();

  const fwd = new THREE.Vector3(...forwardVec).normalize();
  const slopePitch = Math.atan2(fwd.dot(groundNormal), groundNormal.y) * -1;

  return {
    ik,
    ankleTarget,
    groundY,
    footSlopeQuat,
    requiredPelvisDrop,
    slopePitch: Number.isFinite(slopePitch) ? slopePitch : 0,
  };
}

export interface ArmHandIKResult {
  ik: TwoBoneIKResult;
  /** Local forearm twist angle distributed along forearm axis (radians) */
  forearmTwist: number;
  wristQuat: THREE.Quaternion;
}

/**
 * Arm & Hand IK solver with natural forearm pronation/supination twist distribution.
 */
export function solveArmHandIK(
  shoulderPos: Vec3,
  handTargetPos: Vec3,
  upperArmLen: number,
  forearmLen: number,
  elbowPoleVec: Vec3,
  desiredHandQuat?: THREE.Quaternion
): ArmHandIKResult {
  const ik = solveTwoBoneIK(shoulderPos, upperArmLen, forearmLen, handTargetPos, elbowPoleVec);
  let forearmTwist = 0;
  let wristQuat = new THREE.Quaternion();

  if (desiredHandQuat) {
    const localWrist = ik.lowerQuat.clone().invert().multiply(desiredHandQuat).normalize();
    const e = new THREE.Euler().setFromQuaternion(localWrist, 'YXZ');
    // Distribute 55% of roll/twist along the forearm radius/ulna and 45% at the wrist
    forearmTwist = Math.max(-1.2, Math.min(1.2, e.y * 0.55));
    wristQuat = new THREE.Quaternion()
      .setFromEuler(new THREE.Euler(e.x, e.y * 0.45, e.z, 'YXZ'))
      .normalize();
  }

  return { ik, forearmTwist, wristQuat };
}

export interface LookAtIKResult {
  chestYaw: number;
  neckYaw: number;
  headYaw: number;
  neckPitch: number;
  headPitch: number;
  eyeYaw: number;
  eyePitch: number;
}

/**
 * Distributes target gaze smoothly across chest -> neck -> head -> eyes within anatomical bounds.
 */
export function solveLookAtIK(
  eyeOrigin: Vec3,
  characterYaw: number,
  targetPos: Vec3,
  weights: { chest?: number; neck?: number; head?: number; eye?: number } = {}
): LookAtIKResult {
  const dx = targetPos[0] - eyeOrigin[0];
  const dy = targetPos[1] - eyeOrigin[1];
  const dz = targetPos[2] - eyeOrigin[2];
  const horiz = Math.max(0.001, Math.hypot(dx, dz));

  const worldYaw = Math.atan2(dx, dz);
  let relYaw = worldYaw - characterYaw;
  while (relYaw > Math.PI) relYaw -= Math.PI * 2;
  while (relYaw < -Math.PI) relYaw += Math.PI * 2;
  relYaw = Math.max(-1.55, Math.min(1.55, relYaw));

  const relPitch = Math.max(-0.42, Math.min(0.36, -Math.atan2(dy, horiz)));

  const wChest = weights.chest ?? 0.16;
  const wNeck = weights.neck ?? 0.24;
  const wHead = weights.head ?? 0.42;
  const wEye = weights.eye ?? 0.18;

  return {
    chestYaw: Math.max(-0.4, Math.min(0.4, relYaw * wChest)),
    neckYaw: Math.max(-0.55, Math.min(0.55, relYaw * wNeck)),
    headYaw: Math.max(-0.9, Math.min(0.9, relYaw * wHead)),
    neckPitch: Math.max(-0.22, Math.min(0.22, relPitch * 0.32)),
    headPitch: Math.max(-0.34, Math.min(0.3, relPitch * 0.48)),
    eyeYaw: Math.max(-0.45, Math.min(0.45, relYaw * wEye)),
    eyePitch: Math.max(-0.25, Math.min(0.25, relPitch * 0.2)),
  };
}

export interface FullBodyIKInput {
  pelvisPos: Vec3;
  characterYaw: number;
  hipOffsetX: number;
  shoulderOffsetX: number;
  shoulderOffsetY: number;
  thighLen: number;
  shinLen: number;
  ankleHeight: number;
  upperArmLen: number;
  forearmLen: number;
  leftFootTarget: Vec3;
  rightFootTarget: Vec3;
  leftHandTarget?: Vec3;
  rightHandTarget?: Vec3;
  lookAtTarget?: Vec3;
  terrainHeightFn?: (x: number, z: number) => number;
  terrainNormalFn?: (x: number, z: number) => Vec3;
}

export interface FullBodyIKResult {
  pelvisDrop: number;
  adjustedPelvisPos: Vec3;
  leftFoot: FootGroundIKResult;
  rightFoot: FootGroundIKResult;
  leftArm?: ArmHandIKResult;
  rightArm?: ArmHandIKResult;
  lookAt?: LookAtIKResult;
}

/**
 * Combined deterministic full-body IK pass:
 * 1. Solves left/right foot ground contact and computes shared pelvis drop
 * 2. Re-solves legs from adjusted pelvis height so neither leg stretches
 * 3. Solves optional left/right hand targets & gaze Look-At
 */
export function solveFullBodyIK(input: FullBodyIKInput): FullBodyIKResult {
  const cosY = Math.cos(input.characterYaw);
  const sinY = Math.sin(input.characterYaw);
  const fwd: Vec3 = [sinY, 0, cosY];
  const kneePole: Vec3 = [sinY, 0, cosY];

  const leftHip: Vec3 = [
    input.pelvisPos[0] - cosY * input.hipOffsetX,
    input.pelvisPos[1],
    input.pelvisPos[2] + sinY * input.hipOffsetX,
  ];
  const rightHip: Vec3 = [
    input.pelvisPos[0] + cosY * input.hipOffsetX,
    input.pelvisPos[1],
    input.pelvisPos[2] - sinY * input.hipOffsetX,
  ];

  const preL = solveFootGroundIK(
    leftHip,
    input.leftFootTarget,
    input.thighLen,
    input.shinLen,
    input.ankleHeight,
    input.terrainHeightFn,
    input.terrainNormalFn,
    fwd,
    kneePole
  );
  const preR = solveFootGroundIK(
    rightHip,
    input.rightFootTarget,
    input.thighLen,
    input.shinLen,
    input.ankleHeight,
    input.terrainHeightFn,
    input.terrainNormalFn,
    fwd,
    kneePole
  );

  const pelvisDrop = Math.max(preL.requiredPelvisDrop, preR.requiredPelvisDrop);
  const adjustedPelvisPos: Vec3 = [
    input.pelvisPos[0],
    input.pelvisPos[1] - pelvisDrop,
    input.pelvisPos[2],
  ];

  const leftFoot =
    pelvisDrop > 0
      ? solveFootGroundIK(
          [leftHip[0], leftHip[1] - pelvisDrop, leftHip[2]],
          input.leftFootTarget,
          input.thighLen,
          input.shinLen,
          input.ankleHeight,
          input.terrainHeightFn,
          input.terrainNormalFn,
          fwd,
          kneePole
        )
      : preL;
  const rightFoot =
    pelvisDrop > 0
      ? solveFootGroundIK(
          [rightHip[0], rightHip[1] - pelvisDrop, rightHip[2]],
          input.rightFootTarget,
          input.thighLen,
          input.shinLen,
          input.ankleHeight,
          input.terrainHeightFn,
          input.terrainNormalFn,
          fwd,
          kneePole
        )
      : preR;

  let leftArm: ArmHandIKResult | undefined;
  let rightArm: ArmHandIKResult | undefined;
  const shoulderY = adjustedPelvisPos[1] + input.shoulderOffsetY;
  if (input.leftHandTarget) {
    const lShoulder: Vec3 = [
      adjustedPelvisPos[0] - cosY * input.shoulderOffsetX,
      shoulderY,
      adjustedPelvisPos[2] + sinY * input.shoulderOffsetX,
    ];
    leftArm = solveArmHandIK(
      lShoulder,
      input.leftHandTarget,
      input.upperArmLen,
      input.forearmLen,
      [-cosY * 0.7 - sinY * 0.5, -0.3, sinY * 0.7 - cosY * 0.5]
    );
  }
  if (input.rightHandTarget) {
    const rShoulder: Vec3 = [
      adjustedPelvisPos[0] + cosY * input.shoulderOffsetX,
      shoulderY,
      adjustedPelvisPos[2] - sinY * input.shoulderOffsetX,
    ];
    rightArm = solveArmHandIK(
      rShoulder,
      input.rightHandTarget,
      input.upperArmLen,
      input.forearmLen,
      [cosY * 0.7 - sinY * 0.5, -0.3, -sinY * 0.7 - cosY * 0.5]
    );
  }

  const lookAt = input.lookAtTarget
    ? solveLookAtIK(
        [adjustedPelvisPos[0], shoulderY + 0.24, adjustedPelvisPos[2]],
        input.characterYaw,
        input.lookAtTarget
      )
    : undefined;

  return {
    pelvisDrop,
    adjustedPelvisPos,
    leftFoot,
    rightFoot,
    leftArm,
    rightArm,
    lookAt,
  };
}
