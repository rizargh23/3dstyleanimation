import * as THREE from 'three';
import type { HumanoidV6BoneId } from './skeletonV6';

export interface RbfCorrectiveSpec {
  id: string;
  boneId: HumanoidV6BoneId;
  /** Target local joint quaternion at peak corrective activation. */
  targetQuat: [number, number, number, number];
  /** Gaussian kernel angular bandwidth in radians. */
  sigmaRad: number;
  maxWeight?: number;
}

function qEuler(x: number, y: number, z: number): [number, number, number, number] {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'XYZ')).normalize();
  return [q.x, q.y, q.z, q.w];
}

/**
 * 12 canonical anatomical Pose-Space Deformation (PSD) RBF corrective targets (`R-CHR-09`).
 * All weights evaluate strictly to `0.0` at rest pose and peak near `1.0` at extreme bends.
 */
export const DEFAULT_BODY_RBF_CORRECTIVES: readonly RbfCorrectiveSpec[] = Object.freeze([
  { id: 'elbow_flex_L', boneId: 'forearmL', targetQuat: qEuler(-2.0, 0, 0), sigmaRad: 0.72 },
  { id: 'elbow_flex_R', boneId: 'forearmR', targetQuat: qEuler(-2.0, 0, 0), sigmaRad: 0.72 },
  { id: 'shoulder_abduct_L', boneId: 'upperArmL', targetQuat: qEuler(0, 0, 1.55), sigmaRad: 0.68 },
  { id: 'shoulder_abduct_R', boneId: 'upperArmR', targetQuat: qEuler(0, 0, -1.55), sigmaRad: 0.68 },
  { id: 'shoulder_flex_L', boneId: 'upperArmL', targetQuat: qEuler(-1.6, 0, 0), sigmaRad: 0.7 },
  { id: 'shoulder_flex_R', boneId: 'upperArmR', targetQuat: qEuler(-1.6, 0, 0), sigmaRad: 0.7 },
  { id: 'hip_flex_L', boneId: 'thighL', targetQuat: qEuler(-1.45, 0, 0), sigmaRad: 0.65 },
  { id: 'hip_flex_R', boneId: 'thighR', targetQuat: qEuler(-1.45, 0, 0), sigmaRad: 0.65 },
  { id: 'knee_flex_L', boneId: 'shinL', targetQuat: qEuler(1.9, 0, 0), sigmaRad: 0.72 },
  { id: 'knee_flex_R', boneId: 'shinR', targetQuat: qEuler(1.9, 0, 0), sigmaRad: 0.72 },
  { id: 'wrist_flex_L', boneId: 'wristL', targetQuat: qEuler(-0.9, 0, 0), sigmaRad: 0.55 },
  { id: 'wrist_flex_R', boneId: 'wristR', targetQuat: qEuler(-0.9, 0, 0), sigmaRad: 0.55 },
]);

/**
 * Pure stateless Gaussian RBF corrective solver (`R-CHR-09`).
 * Evaluates angular geodesic distance between each bone's current local quaternion
 * and its target pose, returning `0.0` at rest pose via baseline subtraction.
 */
export function solveRbfCorrectives(
  boneLocalQuats: Partial<Record<HumanoidV6BoneId, THREE.Quaternion>>,
  specs: readonly RbfCorrectiveSpec[] = DEFAULT_BODY_RBF_CORRECTIVES,
  maxActive = 24
): Record<string, number> {
  const weights: Record<string, number> = {};
  const restQ = new THREE.Quaternion(0, 0, 0, 1);
  const tgtQ = new THREE.Quaternion();
  const scored: Array<[string, number]> = [];

  for (const spec of specs) {
    const curQ = boneLocalQuats[spec.boneId];
    if (!curQ) {
      weights[spec.id] = 0;
      continue;
    }
    tgtQ.set(spec.targetQuat[0], spec.targetQuat[1], spec.targetQuat[2], spec.targetQuat[3]).normalize();
    const curDot = Math.min(1, Math.abs(curQ.dot(tgtQ)));
    const curAngle = 2 * Math.acos(curDot);
    const restDot = Math.min(1, Math.abs(restQ.dot(tgtQ)));
    const restAngle = 2 * Math.acos(restDot);

    const invTwoSig2 = 1 / (2 * Math.max(0.05, spec.sigmaRad) ** 2);
    const raw = Math.exp(-(curAngle * curAngle) * invTwoSig2);
    const restBaseline = Math.exp(-(restAngle * restAngle) * invTwoSig2);
    const normalized = Math.max(0, (raw - restBaseline) / Math.max(1e-5, 1 - restBaseline));
    const clamped = Math.min(spec.maxWeight ?? 1, normalized);

    scored.push([spec.id, clamped]);
  }

  // Enforce deterministic cap on simultaneously active correctives
  scored.sort((a, b) => (b[1] !== a[1] ? b[1] - a[1] : a[0].localeCompare(b[0])));
  for (let i = 0; i < scored.length; i++) {
    const [id, w] = scored[i];
    weights[id] = i < maxActive ? w : 0;
  }

  return weights;
}
