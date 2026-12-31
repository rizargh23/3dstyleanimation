import * as THREE from 'three';
import type { BodyProportionSpec } from '../character/anatomy';

/**
 * Engine3D V5.0 — Hierarchical Humanoid Skeleton Architecture.
 * 29 anatomically placed bones with quaternion transforms and hard anatomical joint limits.
 */
export type HumanoidBoneId =
  | 'root'
  | 'pelvis'
  | 'spineLower'
  | 'spineMid'
  | 'chest'
  | 'neck'
  | 'head'
  | 'clavicleL'
  | 'upperArmL'
  | 'forearmL'
  | 'wristL'
  | 'handL'
  | 'fingersL'
  | 'thumbL'
  | 'clavicleR'
  | 'upperArmR'
  | 'forearmR'
  | 'wristR'
  | 'handR'
  | 'fingersR'
  | 'thumbR'
  | 'thighL'
  | 'shinL'
  | 'ankleL'
  | 'toeL'
  | 'thighR'
  | 'shinR'
  | 'ankleR'
  | 'toeR';

export const HUMANOID_BONE_ORDER: readonly HumanoidBoneId[] = [
  'root',
  'pelvis',
  'spineLower',
  'spineMid',
  'chest',
  'neck',
  'head',
  'clavicleL',
  'upperArmL',
  'forearmL',
  'wristL',
  'handL',
  'fingersL',
  'thumbL',
  'clavicleR',
  'upperArmR',
  'forearmR',
  'wristR',
  'handR',
  'fingersR',
  'thumbR',
  'thighL',
  'shinL',
  'ankleL',
  'toeL',
  'thighR',
  'shinR',
  'ankleR',
  'toeR',
] as const;

export interface JointLimit {
  min: [number, number, number];
  max: [number, number, number];
}

/**
 * Hard anatomical rotation limits (radians, XYZ order).
 * Prevents hyper-extended knees, backwards elbows, and impossible spine/neck twists.
 */
export const BONE_JOINT_LIMITS: Record<HumanoidBoneId, JointLimit> = {
  root: { min: [-Math.PI, -Math.PI, -Math.PI], max: [Math.PI, Math.PI, Math.PI] },
  pelvis: { min: [-0.85, -Math.PI, -0.55], max: [0.85, Math.PI, 0.55] },
  spineLower: { min: [-0.45, -0.45, -0.35], max: [0.65, 0.45, 0.35] },
  spineMid: { min: [-0.4, -0.5, -0.35], max: [0.6, 0.5, 0.35] },
  chest: { min: [-0.35, -0.5, -0.3], max: [0.55, 0.5, 0.3] },
  neck: { min: [-0.65, -0.85, -0.5], max: [0.65, 0.85, 0.5] },
  head: { min: [-0.7, -1.15, -0.55], max: [0.7, 1.15, 0.55] },
  clavicleL: { min: [-0.2, -0.35, -0.18], max: [0.2, 0.35, 0.35] },
  upperArmL: { min: [-2.8, -1.45, -0.35], max: [1.15, 1.45, 2.35] },
  forearmL: { min: [-2.55, -1.35, -0.05], max: [0.02, 1.35, 0.05] },
  wristL: { min: [-1.1, -0.55, -0.55], max: [1.1, 0.55, 0.55] },
  handL: { min: [-0.6, -0.4, -0.4], max: [0.6, 0.4, 0.4] },
  fingersL: { min: [-0.2, -0.25, -0.2], max: [1.7, 0.25, 0.2] },
  thumbL: { min: [-0.5, -0.8, -0.6], max: [1.2, 0.8, 0.6] },
  clavicleR: { min: [-0.2, -0.35, -0.35], max: [0.2, 0.35, 0.18] },
  upperArmR: { min: [-2.8, -1.45, -2.35], max: [1.15, 1.45, 0.35] },
  forearmR: { min: [-2.55, -1.35, -0.05], max: [0.02, 1.35, 0.05] },
  wristR: { min: [-1.1, -0.55, -0.55], max: [1.1, 0.55, 0.55] },
  handR: { min: [-0.6, -0.4, -0.4], max: [0.6, 0.4, 0.4] },
  fingersR: { min: [-0.2, -0.25, -0.2], max: [1.7, 0.25, 0.2] },
  thumbR: { min: [-0.5, -0.8, -0.6], max: [1.2, 0.8, 0.6] },
  thighL: { min: [-2.15, -0.75, -0.45], max: [0.85, 0.75, 0.85] },
  shinL: { min: [0.0, -0.18, -0.04], max: [2.52, 0.18, 0.04] },
  ankleL: { min: [-0.65, -0.35, -0.42], max: [0.85, 0.35, 0.42] },
  toeL: { min: [-0.85, -0.1, -0.1], max: [0.45, 0.1, 0.1] },
  thighR: { min: [-2.15, -0.75, -0.85], max: [0.85, 0.75, 0.45] },
  shinR: { min: [0.0, -0.18, -0.04], max: [2.52, 0.18, 0.04] },
  ankleR: { min: [-0.65, -0.35, -0.42], max: [0.85, 0.35, 0.42] },
  toeR: { min: [-0.85, -0.1, -0.1], max: [0.45, 0.1, 0.1] },
};

/**
 * Clamps a joint Euler rotation `[x, y, z]` safely to anatomical limits for the bone.
 */
export function clampJointEuler(
  boneId: HumanoidBoneId,
  euler: [number, number, number]
): [number, number, number] {
  const lim = BONE_JOINT_LIMITS[boneId];
  return [
    Math.max(lim.min[0], Math.min(lim.max[0], euler[0])),
    Math.max(lim.min[1], Math.min(lim.max[1], euler[1])),
    Math.max(lim.min[2], Math.min(lim.max[2], euler[2])),
  ];
}

/**
 * Clamps a quaternion via XYZ Euler anatomical limits and returns a normalized quaternion.
 */
export function clampJointQuaternion(boneId: HumanoidBoneId, q: THREE.Quaternion): THREE.Quaternion {
  const e = new THREE.Euler().setFromQuaternion(q, 'XYZ');
  const [x, y, z] = clampJointEuler(boneId, [e.x, e.y, e.z]);
  return new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'XYZ')).normalize();
}

export interface BuiltHumanoidSkeleton {
  rootBone: THREE.Bone;
  bones: Record<HumanoidBoneId, THREE.Bone>;
  boneList: THREE.Bone[];
  boneIndexMap: Record<HumanoidBoneId, number>;
  skeleton: THREE.Skeleton;
}

/**
 * Builds an anatomically positioned 29-bone `THREE.Skeleton` from `BodyProportionSpec`.
 * Every bone transform starts in clean rest pose with feet grounded at `y = 0`.
 */
export function buildHumanoidSkeleton(spec: BodyProportionSpec): BuiltHumanoidSkeleton {
  const bones = {} as Record<HumanoidBoneId, THREE.Bone>;
  const boneIndexMap = {} as Record<HumanoidBoneId, number>;
  const boneList: THREE.Bone[] = [];

  const make = (id: HumanoidBoneId, parent: THREE.Bone | null, x: number, y: number, z = 0) => {
    const b = new THREE.Bone();
    b.name = id;
    b.position.set(x, y, z);
    if (parent) parent.add(b);
    bones[id] = b;
    boneIndexMap[id] = boneList.length;
    boneList.push(b);
    return b;
  };

  const root = make('root', null, 0, 0, 0);
  const pelvis = make('pelvis', root, 0, spec.pelvisY, 0);

  const spineLen = spec.torsoLength;
  const spineLower = make('spineLower', pelvis, 0, spineLen * 0.22, 0);
  const spineMid = make('spineMid', spineLower, 0, spineLen * 0.3, 0);
  const chest = make('chest', spineMid, 0, spineLen * 0.32, 0);
  const neck = make('neck', chest, 0, spineLen * 0.16, 0);
  make('head', neck, 0, spec.neckLength * 0.55 + spec.headHeight * 0.45, 0);

  const clavY = spineLen * 0.08;
  const clavHalf = spec.shoulderWidth * 0.22;
  const upperArmOffset = spec.shoulderWidth * 0.28;

  // Left arm chain (-X)
  const clavL = make('clavicleL', chest, -clavHalf, clavY, 0);
  const uArmL = make('upperArmL', clavL, -upperArmOffset, -0.02, 0);
  const fArmL = make('forearmL', uArmL, 0, -spec.upperArmLength, 0);
  const wristL = make('wristL', fArmL, 0, -spec.forearmLength, 0);
  const handL = make('handL', wristL, 0, -spec.handLength * 0.25, 0);
  make('fingersL', handL, 0, -spec.handLength * 0.38, 0);
  make('thumbL', handL, spec.handWidth * 0.45, -spec.handLength * 0.08, spec.handWidth * 0.28);

  // Right arm chain (+X)
  const clavR = make('clavicleR', chest, clavHalf, clavY, 0);
  const uArmR = make('upperArmR', clavR, upperArmOffset, -0.02, 0);
  const fArmR = make('forearmR', uArmR, 0, -spec.upperArmLength, 0);
  const wristR = make('wristR', fArmR, 0, -spec.forearmLength, 0);
  const handR = make('handR', wristR, 0, -spec.handLength * 0.25, 0);
  make('fingersR', handR, 0, -spec.handLength * 0.38, 0);
  make('thumbR', handR, -spec.handWidth * 0.45, -spec.handLength * 0.08, spec.handWidth * 0.28);

  // Left leg chain (-X)
  const thighL = make('thighL', pelvis, -spec.hipOffsetX, 0, 0);
  const shinL = make('shinL', thighL, 0, -spec.thighLength, 0);
  const ankleL = make('ankleL', shinL, 0, -spec.calfLength, 0);
  make('toeL', ankleL, 0, -spec.ankleHeight * 0.6, spec.footLength * 0.56);

  // Right leg chain (+X)
  const thighR = make('thighR', pelvis, spec.hipOffsetX, 0, 0);
  const shinR = make('shinR', thighR, 0, -spec.thighLength, 0);
  const ankleR = make('ankleR', shinR, 0, -spec.calfLength, 0);
  make('toeR', ankleR, 0, -spec.ankleHeight * 0.6, spec.footLength * 0.56);

  root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(boneList);

  return { rootBone: root, bones, boneList, boneIndexMap, skeleton };
}

/**
 * Evaluates current world-space positions of every bone in the skeleton.
 */
export function computeWorldBonePositions(
  built: BuiltHumanoidSkeleton
): Record<HumanoidBoneId, [number, number, number]> {
  built.rootBone.updateMatrixWorld(true);
  const out = {} as Record<HumanoidBoneId, [number, number, number]>;
  const v = new THREE.Vector3();
  for (const id of HUMANOID_BONE_ORDER) {
    built.bones[id].getWorldPosition(v);
    out[id] = [v.x, v.y, v.z];
  }
  return out;
}

export interface LocalBoneAnchor {
  position: [number, number, number];
  quaternion: [number, number, number, number];
}

/**
 * Computes every bone's position & orientation strictly in **character-local space**
 * relative to `rootBone` (ignoring `rootBone.parent` so world `position`/`rotationY`
 * are NEVER double-applied). Safe to call synchronously during render/useMemo!
 */
export function computeLocalBoneAnchors(
  built: BuiltHumanoidSkeleton
): Record<HumanoidBoneId, LocalBoneAnchor> {
  const localMats = new Map<THREE.Bone, THREE.Matrix4>();
  const out = {} as Record<HumanoidBoneId, LocalBoneAnchor>;
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scale = new THREE.Vector3();

  for (const bone of built.boneList) {
    bone.updateMatrix();
    const mat = new THREE.Matrix4();
    const parent = bone.parent;
    if (parent instanceof THREE.Bone && localMats.has(parent)) {
      mat.multiplyMatrices(localMats.get(parent) as THREE.Matrix4, bone.matrix);
    } else {
      mat.copy(bone.matrix);
    }
    localMats.set(bone, mat);
    mat.decompose(pos, quat, scale);
    out[bone.name as HumanoidBoneId] = {
      position: [pos.x, pos.y, pos.z],
      quaternion: [quat.x, quat.y, quat.z, quat.w],
    };
  }
  return out;
}
