import * as THREE from 'three';

export interface SwingTwistResult {
  swing: THREE.Quaternion;
  twist: THREE.Quaternion;
}

/**
 * Pure deterministic swing-twist quaternion decomposition around `twistAxis`.
 * Satisfies `q ≈ swing * twist` with unit norms and zero NaNs even at singular angles.
 */
export function decomposeSwingTwist(
  q: THREE.Quaternion,
  twistAxis: THREE.Vector3
): SwingTwistResult {
  const axis = twistAxis.clone().normalize();
  const r = new THREE.Vector3(q.x, q.y, q.z);
  const dot = r.dot(axis);
  const proj = axis.clone().multiplyScalar(dot);

  const twist = new THREE.Quaternion(proj.x, proj.y, proj.z, q.w);
  const lenSq = twist.lengthSq();
  if (lenSq < 1e-10) {
    twist.set(0, 0, 0, 1);
  } else {
    twist.normalize();
  }

  const swing = q.clone().multiply(twist.clone().invert()).normalize();
  return { swing, twist };
}

/**
 * Extracts signed twist angle (radians) around a unit `twistAxis`.
 */
export function getTwistAngle(twist: THREE.Quaternion, twistAxis: THREE.Vector3): number {
  const axis = twistAxis.clone().normalize();
  const sinHalf = twist.x * axis.x + twist.y * axis.y + twist.z * axis.z;
  const angle = 2 * Math.atan2(sinHalf, twist.w);
  if (angle > Math.PI) return angle - Math.PI * 2;
  if (angle < -Math.PI) return angle + Math.PI * 2;
  return angle;
}

/**
 * Anatomical cone-and-twist quaternion clamping (eliminates Euler gimbal lock on shoulders/hips).
 */
export function clampSwingTwistCone(
  q: THREE.Quaternion,
  twistAxis: THREE.Vector3,
  maxSwingRad: number,
  minTwistRad: number,
  maxTwistRad: number
): THREE.Quaternion {
  const axis = twistAxis.clone().normalize();
  const { swing, twist } = decomposeSwingTwist(q.clone().normalize(), axis);

  // Clamp swing angle
  const swingAngle = 2 * Math.acos(Math.max(-1, Math.min(1, Math.abs(swing.w))));
  if (swingAngle > maxSwingRad && swingAngle > 1e-6) {
    const s = new THREE.Vector3(swing.x, swing.y, swing.z);
    if (swing.w < 0) s.negate();
    s.normalize();
    swing.setFromAxisAngle(s, maxSwingRad);
  }

  // Clamp twist angle
  const rawTwist = getTwistAngle(twist, axis);
  const clampedTwist = Math.max(minTwistRad, Math.min(maxTwistRad, rawTwist));
  const outTwist = new THREE.Quaternion().setFromAxisAngle(axis, clampedTwist);

  return swing.multiply(outTwist).normalize();
}

/**
 * Distributes fractions of a child joint's twist quaternion across helper twist bones
 * (fixes LBS "candy-wrapper" collapse on forearms, upper arms, thighs, and shins).
 */
export function distributeTwistToHelperBones(
  q: THREE.Quaternion,
  twistAxis: THREE.Vector3,
  fractions: readonly number[]
): THREE.Quaternion[] {
  const axis = twistAxis.clone().normalize();
  const { twist } = decomposeSwingTwist(q.clone().normalize(), axis);
  const totalTwist = getTwistAngle(twist, axis);
  return fractions.map((f) => new THREE.Quaternion().setFromAxisAngle(axis, totalTwist * f));
}
