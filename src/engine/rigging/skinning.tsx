import type React from 'react';
import * as THREE from 'three';
import type { BodyProportionSpec } from '../character/anatomy';
import { OutlinedCapsule, OutlinedRoundedBox } from '../core/materials';
import {
  buildHumanoidSkeleton,
  type BuiltHumanoidSkeleton,
  type HumanoidBoneId,
} from './skeleton';

/**
 * Engine3D V5.0 — Smooth Procedural Skinning & Articulated Hand Components.
 * Generates seamless tapered `THREE.SkinnedMesh` limbs & torso with normalized
 * multi-bone skin weights (sum === 1.0) so elbows, knees, waist, and shoulders
 * deform cleanly without gaps or intersecting primitive spheres.
 */

interface TubeRingSpec {
  centerY: number;
  centerX: number;
  rx: number;
  rz: number;
  weights: Array<[HumanoidBoneId, number]>;
}

function appendSkinnedLoft(
  targetPos: number[],
  targetNorm: number[],
  targetUv: number[],
  targetSkinIdx: number[],
  targetSkinWt: number[],
  targetIndices: number[],
  rings: TubeRingSpec[],
  radialSegs: number,
  boneIndexMap: Record<HumanoidBoneId, number>
): void {
  const baseVertex = targetPos.length / 3;

  for (let r = 0; r < rings.length; r++) {
    const ring = rings[r];
    const vCoord = r / Math.max(1, rings.length - 1);

    // Normalize up to 4 bone influences per ring
    const sorted = [...ring.weights].sort((a, b) => b[1] - a[1]).slice(0, 4);
    let wSum = 0;
    for (const [, w] of sorted) wSum += w;
    const invSum = wSum > 1e-6 ? 1 / wSum : 1;

    const idxs = [0, 0, 0, 0];
    const wts = [0, 0, 0, 0];
    for (let k = 0; k < sorted.length; k++) {
      idxs[k] = boneIndexMap[sorted[k][0]];
      wts[k] = sorted[k][1] * invSum;
    }

    for (let s = 0; s <= radialSegs; s++) {
      const u = s / radialSegs;
      const theta = u * Math.PI * 2;
      const cx = Math.cos(theta);
      const sz = Math.sin(theta);

      targetPos.push(ring.centerX + cx * ring.rx, ring.centerY, sz * ring.rz);
      targetNorm.push(cx, 0, sz);
      targetUv.push(u, vCoord);
      targetSkinIdx.push(idxs[0], idxs[1], idxs[2], idxs[3]);
      targetSkinWt.push(wts[0], wts[1], wts[2], wts[3]);
    }
  }

  const stride = radialSegs + 1;
  const ascending = rings[rings.length - 1].centerY >= rings[0].centerY;
  for (let r = 0; r < rings.length - 1; r++) {
    for (let s = 0; s < radialSegs; s++) {
      const a = baseVertex + r * stride + s;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      // Ensure outward-facing CCW winding regardless of whether rings ascend (+Y torso) or descend (-Y limbs)
      if (ascending) {
        targetIndices.push(a, c, b, b, c, d);
      } else {
        targetIndices.push(a, b, c, b, d, c);
      }
    }
  }
}

/**
 * Generates a single unified, anatomically contoured `BufferGeometry` with smooth
 * normalized `skinIndex` + `skinWeight` attributes bound to the 29-bone humanoid skeleton.
 * Organized into 4 material groups:
 *   0: torso (pelvis -> chest)
 *   1: neck (chest -> top of neck, skin tone)
 *   2: legs (trouser color)
 *   3: arms (sleeve color)
 */
export function createSkinnedBodyGeometry(
  spec: BodyProportionSpec,
  boneIndexMap: Record<HumanoidBoneId, number>
): THREE.BufferGeometry {
  const pos: number[] = [];
  const norm: number[] = [];
  const uv: number[] = [];
  const skinIdx: number[] = [];
  const skinWt: number[] = [];
  const indices: number[] = [];

  const py = spec.pelvisY;
  const tl = spec.torsoLength;

  // Group 0: Continuous Pelvis -> Waist -> Ribcage -> Chest smooth torso loft (ascending +Y)
  const torsoStart = indices.length;
  const torsoRings: TubeRingSpec[] = [
    {
      centerX: 0,
      centerY: py - spec.pelvisHeight * 0.45,
      rx: spec.pelvisWidth * 0.46,
      rz: spec.pelvisDepth * 0.46,
      weights: [['pelvis', 1.0]],
    },
    {
      centerX: 0,
      centerY: py + spec.pelvisHeight * 0.15,
      rx: spec.pelvisWidth * 0.5,
      rz: spec.pelvisDepth * 0.5,
      weights: [
        ['pelvis', 0.85],
        ['spineLower', 0.15],
      ],
    },
    {
      centerX: 0,
      centerY: py + tl * 0.24,
      rx: spec.waistWidth * 0.5,
      rz: spec.waistDepth * 0.5,
      weights: [
        ['pelvis', 0.3],
        ['spineLower', 0.55],
        ['spineMid', 0.15],
      ],
    },
    {
      centerX: 0,
      centerY: py + tl * 0.52,
      rx: (spec.waistWidth * 0.35 + spec.chestWidth * 0.65) * 0.5,
      rz: (spec.waistDepth * 0.35 + spec.chestDepth * 0.65) * 0.5,
      weights: [
        ['spineLower', 0.2],
        ['spineMid', 0.6],
        ['chest', 0.2],
      ],
    },
    {
      centerX: 0,
      centerY: py + tl * 0.82,
      rx: spec.chestWidth * 0.51,
      rz: spec.chestDepth * 0.5,
      weights: [
        ['spineMid', 0.2],
        ['chest', 0.8],
      ],
    },
    {
      centerX: 0,
      centerY: py + tl * 0.96,
      rx: spec.chestWidth * 0.36,
      rz: spec.chestDepth * 0.36,
      weights: [
        ['chest', 0.72],
        ['neck', 0.28],
      ],
    },
  ];
  appendSkinnedLoft(pos, norm, uv, skinIdx, skinWt, indices, torsoRings, 14, boneIndexMap);
  const torsoCount = indices.length - torsoStart;

  // Group 1: Neck loft (ascending +Y, skin-colored)
  const neckStart = indices.length;
  const neckRings: TubeRingSpec[] = [
    {
      centerX: 0,
      centerY: py + tl * 0.94,
      rx: spec.neckRadius * 1.18,
      rz: spec.neckRadius * 1.12,
      weights: [
        ['chest', 0.55],
        ['neck', 0.45],
      ],
    },
    {
      centerX: 0,
      centerY: py + tl + spec.neckLength * 0.5,
      rx: spec.neckRadius,
      rz: spec.neckRadius * 0.95,
      weights: [
        ['chest', 0.12],
        ['neck', 0.88],
      ],
    },
    {
      centerX: 0,
      centerY: py + tl + spec.neckLength * 0.95,
      rx: spec.neckRadius * 0.92,
      rz: spec.neckRadius * 0.9,
      weights: [
        ['neck', 0.65],
        ['head', 0.35],
      ],
    },
  ];
  appendSkinnedLoft(pos, norm, uv, skinIdx, skinWt, indices, neckRings, 12, boneIndexMap);
  const neckCount = indices.length - neckStart;

  // Group 2: Smooth Left & Right Legs (descending -Y, blended across pelvis -> thigh -> knee -> shin -> ankle)
  const legsStart = indices.length;
  for (const side of [-1, 1] as const) {
    const thighBone: HumanoidBoneId = side < 0 ? 'thighL' : 'thighR';
    const shinBone: HumanoidBoneId = side < 0 ? 'shinL' : 'shinR';
    const ankleBone: HumanoidBoneId = side < 0 ? 'ankleL' : 'ankleR';
    const hx = side * spec.hipOffsetX;
    const kneeY = py - spec.thighLength;
    const ankleY = spec.ankleHeight;

    const legRings: TubeRingSpec[] = [
      {
        centerX: hx,
        centerY: py + 0.02,
        rx: spec.thighRadius * 1.04,
        rz: spec.thighRadius * 1.08,
        weights: [
          ['pelvis', 0.35],
          [thighBone, 0.65],
        ],
      },
      {
        centerX: hx,
        centerY: py - spec.thighLength * 0.45,
        rx: spec.thighRadius * 0.95,
        rz: spec.thighRadius,
        weights: [[thighBone, 1.0]],
      },
      {
        centerX: hx,
        centerY: kneeY + 0.035,
        rx: spec.kneeRadius * 1.02,
        rz: spec.kneeRadius * 1.06,
        weights: [
          [thighBone, 0.72],
          [shinBone, 0.28],
        ],
      },
      {
        centerX: hx,
        centerY: kneeY - 0.03,
        rx: spec.kneeRadius * 0.98,
        rz: spec.kneeRadius,
        weights: [
          [thighBone, 0.28],
          [shinBone, 0.72],
        ],
      },
      {
        centerX: hx,
        centerY: kneeY - spec.calfLength * 0.35,
        rx: spec.calfRadius * 1.06,
        rz: spec.calfRadius * 1.12,
        weights: [[shinBone, 1.0]],
      },
      {
        centerX: hx,
        centerY: ankleY + 0.03,
        rx: spec.calfRadius * 0.68,
        rz: spec.calfRadius * 0.72,
        weights: [
          [shinBone, 0.75],
          [ankleBone, 0.25],
        ],
      },
      {
        centerX: hx,
        centerY: ankleY,
        rx: spec.calfRadius * 0.64,
        rz: spec.calfRadius * 0.68,
        weights: [[ankleBone, 1.0]],
      },
    ];
    appendSkinnedLoft(pos, norm, uv, skinIdx, skinWt, indices, legRings, 12, boneIndexMap);
  }
  const legsCount = indices.length - legsStart;

  // Group 3: Smooth Left & Right Arms (descending -Y, clavicle -> upperArm -> elbow -> forearm -> wrist)
  const armsStart = indices.length;
  const shoulderY = py + tl * 0.96 - 0.02;
  for (const side of [-1, 1] as const) {
    const clavBone: HumanoidBoneId = side < 0 ? 'clavicleL' : 'clavicleR';
    const upperBone: HumanoidBoneId = side < 0 ? 'upperArmL' : 'upperArmR';
    const foreBone: HumanoidBoneId = side < 0 ? 'forearmL' : 'forearmR';
    const wristBone: HumanoidBoneId = side < 0 ? 'wristL' : 'wristR';
    const sx = side * spec.shoulderWidth * 0.5;
    const elbowY = shoulderY - spec.upperArmLength;
    const wristY = elbowY - spec.forearmLength;

    const armRings: TubeRingSpec[] = [
      {
        centerX: sx,
        centerY: shoulderY + 0.015,
        rx: spec.upperArmRadius * 1.08,
        rz: spec.upperArmRadius * 1.1,
        weights: [
          [clavBone, 0.45],
          [upperBone, 0.55],
        ],
      },
      {
        centerX: sx,
        centerY: shoulderY - spec.upperArmLength * 0.48,
        rx: spec.upperArmRadius * 0.96,
        rz: spec.upperArmRadius,
        weights: [[upperBone, 1.0]],
      },
      {
        centerX: sx,
        centerY: elbowY + 0.025,
        rx: spec.forearmRadius * 1.05,
        rz: spec.forearmRadius * 1.05,
        weights: [
          [upperBone, 0.68],
          [foreBone, 0.32],
        ],
      },
      {
        centerX: sx,
        centerY: elbowY - 0.025,
        rx: spec.forearmRadius * 1.02,
        rz: spec.forearmRadius * 1.02,
        weights: [
          [upperBone, 0.25],
          [foreBone, 0.75],
        ],
      },
      {
        centerX: sx,
        centerY: elbowY - spec.forearmLength * 0.45,
        rx: spec.forearmRadius * 0.92,
        rz: spec.forearmRadius * 0.96,
        weights: [[foreBone, 1.0]],
      },
      {
        centerX: sx,
        centerY: wristY,
        rx: spec.forearmRadius * 0.72,
        rz: spec.forearmRadius * 0.62,
        weights: [
          [foreBone, 0.35],
          [wristBone, 0.65],
        ],
      },
    ];
    appendSkinnedLoft(pos, norm, uv, skinIdx, skinWt, indices, armRings, 10, boneIndexMap);
  }
  const armsCount = indices.length - armsStart;

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIdx, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWt, 4));
  geo.setIndex(indices);
  geo.addGroup(torsoStart, torsoCount, 0);
  geo.addGroup(neckStart, neckCount, 1);
  geo.addGroup(legsStart, legsCount, 2);
  geo.addGroup(armsStart, armsCount, 3);
  geo.computeVertexNormals();
  return geo;
}

export interface SkinnedHumanoidBundle {
  built: BuiltHumanoidSkeleton;
  geometry: THREE.BufferGeometry;
  skinnedMesh: THREE.SkinnedMesh;
  outlineMesh?: THREE.SkinnedMesh;
  dispose: () => void;
}

/**
 * Creates a ready-to-render deterministic `THREE.SkinnedMesh` humanoid bound to its 29-bone skeleton.
 * Accepts either a single `THREE.Material` or 4 material groups `[torso, neck, legs, arms]`,
 * plus an optional thin distance-attenuated Sable `outlineMaterial`.
 */
export function createSkinnedHumanoid(
  spec: BodyProportionSpec,
  materials: THREE.Material | THREE.Material[],
  outlineMaterial?: THREE.Material
): SkinnedHumanoidBundle {
  const built = buildHumanoidSkeleton(spec);
  const geometry = createSkinnedBodyGeometry(spec, built.boneIndexMap);
  const skinnedMesh = new THREE.SkinnedMesh(geometry, materials);
  skinnedMesh.castShadow = true;
  skinnedMesh.receiveShadow = true;
  skinnedMesh.add(built.rootBone);
  skinnedMesh.bind(built.skeleton);
  skinnedMesh.frustumCulled = false;

  let outlineMesh: THREE.SkinnedMesh | undefined;
  if (outlineMaterial) {
    outlineMesh = new THREE.SkinnedMesh(geometry, outlineMaterial);
    outlineMesh.bind(built.skeleton);
    outlineMesh.frustumCulled = false;
  }

  return {
    built,
    geometry,
    skinnedMesh,
    outlineMesh,
    dispose: () => {
      geometry.dispose();
      built.skeleton.dispose();
    },
  };
}

/**
 * Synchronously applies deterministic quaternion rotations and root position to a skeleton
 * and forces `skeleton.update()` so Remotion single-frame captures have zero frame lag.
 */
export function applyBonePoseToSkeleton(
  built: BuiltHumanoidSkeleton,
  rotations: Partial<Record<HumanoidBoneId, THREE.Quaternion>>,
  pelvisPosition?: [number, number, number]
): void {
  if (pelvisPosition) {
    built.bones.pelvis.position.set(pelvisPosition[0], pelvisPosition[1], pelvisPosition[2]);
  }
  for (const [id, q] of Object.entries(rotations) as Array<[HumanoidBoneId, THREE.Quaternion]>) {
    if (q && built.bones[id]) {
      built.bones[id].quaternion.copy(q).normalize();
    }
  }
  built.rootBone.updateMatrixWorld(true);
  built.skeleton.update();
}

export type HandGripPose = 'relaxed' | 'open' | 'pinch' | 'power' | 'point' | 'palm-push';

/**
 * Articulated hand mesh (palm + thumb + 4 finger groups) for realistic V5 characters.
 * Replaces toy sphere mittens when `isMitten` is false.
 */
export const ArticulatedHandMesh: React.FC<{
  side: 'left' | 'right';
  color: string;
  spec: BodyProportionSpec;
  grip?: HandGripPose;
  outlineThickness?: number;
}> = ({ side, color, spec, grip = 'relaxed', outlineThickness = 0.0022 }) => {
  const s = side === 'left' ? 1 : -1;
  const hw = spec.handWidth;
  const hl = spec.handLength;
  const palmH = hl * 0.52;
  const fingerL = spec.fingerLength;

  const curlFor = (index: number): number => {
    switch (grip) {
      case 'open':
      case 'palm-push':
        return 0.06;
      case 'point':
        return index === 0 ? 0.08 : 1.15;
      case 'power':
        return 1.25;
      case 'pinch':
        return index === 0 ? 0.65 : 0.92;
      default:
        return 0.28 + index * 0.08;
    }
  };

  const thumbCurl = grip === 'power' ? 0.72 : grip === 'pinch' ? 0.6 : grip === 'open' ? 0.1 : 0.3;

  return (
    <group>
      {/* Palm */}
      <OutlinedRoundedBox
        args={[hw, palmH, hw * 0.36]}
        radius={hw * 0.12}
        color={color}
        position={[0, -palmH * 0.5, 0]}
        outlineThickness={outlineThickness}
      />
      {/* 4 articulated fingers */}
      {[-0.36, -0.12, 0.12, 0.36].map((frac, idx) => {
        const lengthFactor = idx === 1 ? 1.06 : idx === 2 ? 1.0 : idx === 0 ? 0.92 : 0.78;
        const fl = fingerL * lengthFactor;
        const fr = hw * (idx === 3 ? 0.095 : 0.11);
        const curl = curlFor(idx);
        return (
          <group key={idx} position={[frac * hw, -palmH, 0]} rotation={[curl, 0, 0]}>
            <OutlinedCapsule
              args={[fr, Math.max(0.015, fl * 0.48), 4, 6]}
              color={color}
              position={[0, -fl * 0.28, 0]}
              outlineThickness={outlineThickness * 0.85}
            />
            <group position={[0, -fl * 0.56, 0]} rotation={[curl * 0.75, 0, 0]}>
              <OutlinedCapsule
                args={[fr * 0.86, Math.max(0.012, fl * 0.36), 4, 6]}
                color={color}
                position={[0, -fl * 0.22, 0]}
                outlineThickness={outlineThickness * 0.8}
              />
            </group>
          </group>
        );
      })}
      {/* Opposable thumb */}
      <group
        position={[s * hw * 0.5, -palmH * 0.42, hw * 0.12]}
        rotation={[thumbCurl, 0, -s * 0.55]}
      >
        <OutlinedCapsule
          args={[hw * 0.135, Math.max(0.018, fingerL * 0.55), 4, 6]}
          color={color}
          position={[0, -fingerL * 0.34, 0]}
          outlineThickness={outlineThickness * 0.85}
        />
      </group>
    </group>
  );
};
