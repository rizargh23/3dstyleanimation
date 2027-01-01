import * as THREE from 'three';
import type { BodyProportionsV6 } from './anatomyV6';
import { distributeTwistToHelperBones } from './swingTwist';

/**
 * Engine3D V6 — Canonical 73-Bone `humanoid-v6` Skeleton (`DL-07`).
 *
 * Exact arithmetic:
 *   25 retained core V5 bones (replacing aggregate `fingersL/R` & `thumbL/R`)
 * +  2 scapulae (`scapulaL`, `scapulaR`)
 * +  8 twist bones (`upperArmTwist`, `forearmTwist`, `thighTwist`, `shinTwist` × L/R)
 * + 30 finger phalanges (5 fingers × 3 segments × L/R)
 * +  8 facial bones (`jaw`, `eyeL/R`, `lidUpperL/R`, `lidLowerL/R`, `tongueRoot`)
 * = 73 bones total.
 */
export type HumanoidV6BoneId =
  // 25 retained core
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
  | 'clavicleR'
  | 'upperArmR'
  | 'forearmR'
  | 'wristR'
  | 'handR'
  | 'thighL'
  | 'shinL'
  | 'ankleL'
  | 'toeL'
  | 'thighR'
  | 'shinR'
  | 'ankleR'
  | 'toeR'
  // 2 scapulae
  | 'scapulaL'
  | 'scapulaR'
  // 8 twist bones
  | 'upperArmTwistL'
  | 'forearmTwistL'
  | 'upperArmTwistR'
  | 'forearmTwistR'
  | 'thighTwistL'
  | 'shinTwistL'
  | 'thighTwistR'
  | 'shinTwistR'
  // 30 finger phalanges (Left)
  | 'thumb1L'
  | 'thumb2L'
  | 'thumb3L'
  | 'index1L'
  | 'index2L'
  | 'index3L'
  | 'middle1L'
  | 'middle2L'
  | 'middle3L'
  | 'ring1L'
  | 'ring2L'
  | 'ring3L'
  | 'pinky1L'
  | 'pinky2L'
  | 'pinky3L'
  // 30 finger phalanges (Right)
  | 'thumb1R'
  | 'thumb2R'
  | 'thumb3R'
  | 'index1R'
  | 'index2R'
  | 'index3R'
  | 'middle1R'
  | 'middle2R'
  | 'middle3R'
  | 'ring1R'
  | 'ring2R'
  | 'ring3R'
  | 'pinky1R'
  | 'pinky2R'
  | 'pinky3R'
  // 8 facial bones
  | 'jaw'
  | 'eyeL'
  | 'eyeR'
  | 'lidUpperL'
  | 'lidLowerL'
  | 'lidUpperR'
  | 'lidLowerR'
  | 'tongueRoot';

export const HUMANOID_V6_BONE_ORDER: readonly HumanoidV6BoneId[] = [
  // 25 core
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
  'clavicleR',
  'upperArmR',
  'forearmR',
  'wristR',
  'handR',
  'thighL',
  'shinL',
  'ankleL',
  'toeL',
  'thighR',
  'shinR',
  'ankleR',
  'toeR',
  // 2 scapulae
  'scapulaL',
  'scapulaR',
  // 8 twist
  'upperArmTwistL',
  'forearmTwistL',
  'upperArmTwistR',
  'forearmTwistR',
  'thighTwistL',
  'shinTwistL',
  'thighTwistR',
  'shinTwistR',
  // 15 Left phalanges
  'thumb1L',
  'thumb2L',
  'thumb3L',
  'index1L',
  'index2L',
  'index3L',
  'middle1L',
  'middle2L',
  'middle3L',
  'ring1L',
  'ring2L',
  'ring3L',
  'pinky1L',
  'pinky2L',
  'pinky3L',
  // 15 Right phalanges
  'thumb1R',
  'thumb2R',
  'thumb3R',
  'index1R',
  'index2R',
  'index3R',
  'middle1R',
  'middle2R',
  'middle3R',
  'ring1R',
  'ring2R',
  'ring3R',
  'pinky1R',
  'pinky2R',
  'pinky3R',
  // 8 facial
  'jaw',
  'eyeL',
  'eyeR',
  'lidUpperL',
  'lidLowerL',
  'lidUpperR',
  'lidLowerR',
  'tongueRoot',
] as const;

export interface BuiltHumanoidV6Skeleton {
  rootBone: THREE.Bone;
  bones: Record<HumanoidV6BoneId, THREE.Bone>;
  boneList: THREE.Bone[];
  boneIndexMap: Record<HumanoidV6BoneId, number>;
  skeleton: THREE.Skeleton;
}

const Y_AXIS = new THREE.Vector3(0, 1, 0);

/**
 * Builds the exact 73-bone `humanoid-v6` `THREE.Skeleton` grounded cleanly at `y = 0`.
 */
export function buildHumanoidSkeletonV6(spec: BodyProportionsV6): BuiltHumanoidV6Skeleton {
  const bones = {} as Record<HumanoidV6BoneId, THREE.Bone>;
  const boneIndexMap = {} as Record<HumanoidV6BoneId, number>;
  const boneList: THREE.Bone[] = [];

  const make = (id: HumanoidV6BoneId, parent: THREE.Bone | null, x: number, y: number, z = 0) => {
    const b = new THREE.Bone();
    b.name = id;
    b.position.set(x, y, z);
    if (parent) parent.add(b);
    bones[id] = b;
    boneIndexMap[id] = boneList.length;
    boneList.push(b);
    return b;
  };

  // Core trunk & head
  const root = make('root', null, 0, 0, 0);
  const pelvis = make('pelvis', root, 0, spec.pelvisY, 0);
  const spineLower = make('spineLower', pelvis, 0, spec.pelvisHeight * 0.5, 0);
  const spineMid = make('spineMid', spineLower, 0, spec.torsoLength * 0.34, 0);
  const chest = make('chest', spineMid, 0, spec.torsoLength * 0.34, 0);
  const neck = make('neck', chest, 0, spec.torsoLength * 0.32, 0);
  const head = make('head', neck, 0, spec.neckLength, 0);

  // Arms + scapulae + twist bones + 15 phalanges per side
  for (const side of ['L', 'R'] as const) {
    const s = side === 'L' ? 1 : -1;
    const clav = make(`clavicle${side}`, chest, s * spec.chestWidth * 0.14, spec.torsoLength * 0.25, 0);
    make(`scapula${side}`, clav, s * spec.chestWidth * 0.16, -0.02, -spec.chestDepth * 0.35);
    const upper = make(
      `upperArm${side}`,
      clav,
      s * (spec.shoulderWidth * 0.5 - spec.chestWidth * 0.14),
      -0.02,
      0
    );
    make(`upperArmTwist${side}`, upper, 0, -spec.upperArmLength * 0.5, 0);
    const fore = make(`forearm${side}`, upper, 0, -spec.upperArmLength, 0);
    make(`forearmTwist${side}`, fore, 0, -spec.forearmLength * 0.5, 0);
    const wrist = make(`wrist${side}`, fore, 0, -spec.forearmLength, 0);
    const hand = make(`hand${side}`, wrist, 0, -spec.handLength * 0.45, 0);

    const hw = spec.handWidth;
    const fLen = spec.handLength * 0.5;
    const addFinger = (
      name: 'thumb' | 'index' | 'middle' | 'ring' | 'pinky',
      ox: number,
      oy: number,
      oz: number,
      lenScale: number
    ) => {
      const seg1 = make(`${name}1${side}` as HumanoidV6BoneId, hand, ox, oy, oz);
      const seg2 = make(`${name}2${side}` as HumanoidV6BoneId, seg1, 0, -fLen * 0.44 * lenScale, 0);
      make(`${name}3${side}` as HumanoidV6BoneId, seg2, 0, -fLen * 0.3 * lenScale, 0);
    };

    addFinger('thumb', s * hw * 0.46, spec.handLength * 0.12, hw * 0.16, 0.72);
    addFinger('index', s * hw * 0.34, -spec.handLength * 0.08, 0, 0.94);
    addFinger('middle', s * hw * 0.11, -spec.handLength * 0.09, 0, 1.02);
    addFinger('ring', -s * hw * 0.12, -spec.handLength * 0.08, 0, 0.96);
    addFinger('pinky', -s * hw * 0.34, -spec.handLength * 0.06, 0, 0.78);
  }

  // Legs + twist bones
  for (const side of ['L', 'R'] as const) {
    const s = side === 'L' ? 1 : -1;
    const thigh = make(`thigh${side}`, pelvis, s * spec.hipOffsetX, 0, 0);
    make(`thighTwist${side}`, thigh, 0, -spec.thighLength * 0.5, 0);
    const shin = make(`shin${side}`, thigh, 0, -spec.thighLength, 0);
    make(`shinTwist${side}`, shin, 0, -spec.calfLength * 0.5, 0);
    const ankle = make(`ankle${side}`, shin, 0, -spec.calfLength, 0);
    make(`toe${side}`, ankle, 0, -spec.ankleHeight * 0.5, spec.footLength * 0.52);
  }

  // 8 facial bones
  const jaw = make('jaw', head, 0, spec.headHeight * 0.28, spec.headDepth * 0.08);
  make('tongueRoot', jaw, 0, -spec.headHeight * 0.04, spec.headDepth * 0.16);
  for (const side of ['L', 'R'] as const) {
    const s = side === 'L' ? 1 : -1;
    const eyeY = spec.headHeight * 0.55;
    const eyeX = s * spec.headWidth * 0.21;
    const eyeZ = spec.headDepth * 0.32;
    make(`eye${side}`, head, eyeX, eyeY, eyeZ);
    make(`lidUpper${side}`, head, eyeX, eyeY, eyeZ);
    make(`lidLower${side}`, head, eyeX, eyeY, eyeZ);
  }

  // Order bone list deterministically by HUMANOID_V6_BONE_ORDER
  const orderedList = HUMANOID_V6_BONE_ORDER.map((id) => bones[id]);
  const orderedIndexMap = {} as Record<HumanoidV6BoneId, number>;
  HUMANOID_V6_BONE_ORDER.forEach((id, i) => {
    orderedIndexMap[id] = i;
  });

  root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(orderedList);

  return {
    rootBone: root,
    bones,
    boneList: orderedList,
    boneIndexMap: orderedIndexMap,
    skeleton,
  };
}

/**
 * Applies deterministic local quaternions and automatically propagates decomposed
 * twist fractions to the 8 twist helper bones before calling `skeleton.update()`.
 */
export function applySwingTwistToSkeletonV6(
  built: BuiltHumanoidV6Skeleton,
  rotations: Partial<Record<HumanoidV6BoneId, THREE.Quaternion>>
): void {
  for (const [id, q] of Object.entries(rotations) as Array<[HumanoidV6BoneId, THREE.Quaternion]>) {
    if (q && built.bones[id]) {
      built.bones[id].quaternion.copy(q).normalize();
    }
  }

  const pairs: Array<[HumanoidV6BoneId, HumanoidV6BoneId, number]> = [
    ['upperArmL', 'upperArmTwistL', 0.5],
    ['forearmL', 'forearmTwistL', 0.55],
    ['upperArmR', 'upperArmTwistR', 0.5],
    ['forearmR', 'forearmTwistR', 0.55],
    ['thighL', 'thighTwistL', 0.45],
    ['shinL', 'shinTwistL', 0.45],
    ['thighR', 'thighTwistR', 0.45],
    ['shinR', 'shinTwistR', 0.45],
  ];

  for (const [srcId, twistId, frac] of pairs) {
    const srcQ = built.bones[srcId].quaternion;
    const [twistQ] = distributeTwistToHelperBones(srcQ, Y_AXIS, [frac]);
    built.bones[twistId].quaternion.copy(twistQ);
  }

  built.rootBone.updateMatrixWorld(true);
  built.skeleton.update();
}
