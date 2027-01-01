import * as THREE from 'three';
import { computeVertexCurvatureAttribute } from '../ArtDirection/materials/pennerSkinSss';
import type { BodyProportionsV6 } from './anatomyV6';
import type { HumanoidV6BoneId } from './skeletonV6';

interface SculptRing {
  cx: number;
  cy: number;
  cz: number;
  rx: number;
  rz: number;
  /** Optional angular shape modulator (cos/sin harmonics for deltoid, pecs, glutes, calf, tibial crest). */
  modFn?: (theta: number) => { drx: number; drz: number };
  weights: Array<[HumanoidV6BoneId, number]>;
}

/**
 * Welds normals across the UV wrap seam (`s = 0` and `s = radialSegs`) so
 * `computeVertexNormals()` leaves zero visible lighting seam (`R-CHR-04`).
 */
function weldSeamNormals(
  geo: THREE.BufferGeometry,
  seamPairs: ReadonlyArray<[number, number]>
): void {
  geo.computeVertexNormals();
  const norm = geo.attributes.normal as THREE.BufferAttribute;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  for (const [i0, i1] of seamPairs) {
    a.fromBufferAttribute(norm, i0);
    b.fromBufferAttribute(norm, i1);
    a.add(b).normalize();
    norm.setXYZ(i0, a.x, a.y, a.z);
    norm.setXYZ(i1, a.x, a.y, a.z);
  }
  norm.needsUpdate = true;
}

function appendSculptedLoft(
  pos: number[],
  uv: number[],
  skinIdx: number[],
  skinWt: number[],
  indices: number[],
  seamPairs: Array<[number, number]>,
  rings: SculptRing[],
  radialSegs: number,
  boneIndexMap: Record<HumanoidV6BoneId, number>
): void {
  const baseVert = pos.length / 3;
  const stride = radialSegs + 1;

  for (let r = 0; r < rings.length; r++) {
    const ring = rings[r];
    const vCoord = r / Math.max(1, rings.length - 1);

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
      const ct = Math.cos(theta);
      const st = Math.sin(theta);
      const mod = ring.modFn ? ring.modFn(theta) : { drx: 0, drz: 0 };
      const rx = ring.rx + mod.drx;
      const rz = ring.rz + mod.drz;

      pos.push(ring.cx + ct * rx, ring.cy, ring.cz + st * rz);
      uv.push(u, vCoord);
      skinIdx.push(idxs[0], idxs[1], idxs[2], idxs[3]);
      skinWt.push(wts[0], wts[1], wts[2], wts[3]);
    }

    seamPairs.push([baseVert + r * stride, baseVert + r * stride + radialSegs]);
  }

  const ascending = rings[rings.length - 1].cy >= rings[0].cy;
  for (let r = 0; r < rings.length - 1; r++) {
    for (let s = 0; s < radialSegs; s++) {
      const a = baseVert + r * stride + s;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      if (ascending) {
        indices.push(a, c, b, b, c, d);
      } else {
        indices.push(a, b, c, b, d, c);
      }
    }
  }
}

/**
 * Generates an anatomically landmarked `SkinnedMesh` human body geometry (`R-CHR-03..04`):
 * - Sagittal S-curve spine (pelvic tilt, lumbar curve, thoracic ribcage)
 * - Sloped clavicles & trapezius tapering naturally into the neck (NO flat box shoulders!)
 * - Sex-dimorphic pectoral/bust/waist/hip/glute contours
 * - Deltoid, bicep/tricep, brachioradialis, quadriceps, patella, and gastrocnemius calf bellies
 * - Welded UV-seam normals, `uv2` AO coords, and precomputed `aCurvature` for Penner skin SSS.
 *
 * Material groups: `0: torso`, `1: neck`, `2: legs`, `3: arms`.
 */
export function createAnatomicalBodyGeometry(
  spec: BodyProportionsV6,
  boneIndexMap: Record<HumanoidV6BoneId, number>,
  lod: 'lod0' | 'lod1' | 'lod2' | 'lod3' = 'lod0'
): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const skinIdx: number[] = [];
  const skinWt: number[] = [];
  const indices: number[] = [];
  const seamPairs: Array<[number, number]> = [];

  const torsoSegs = lod === 'lod0' ? 32 : lod === 'lod1' ? 22 : 14;
  const limbSegs = lod === 'lod0' ? 20 : lod === 'lod1' ? 14 : 10;

  const py = spec.pelvisY;
  const ph = spec.pelvisHeight;
  const tl = spec.torsoLength;
  const sex = spec.sexPresentation; // 0 = fem, 1 = masc
  const shoulderY = py + ph * 0.5 + tl * 0.9;

  // --- Group 0: Contoured Anatomical Torso (pelvis -> waist -> ribcage -> pecs -> sloped trapezius) ---
  const torsoStart = indices.length;
  const torsoStations = [
    { t: -0.14, rx: spec.pelvisWidth * 0.42, rz: spec.pelvisDepth * 0.4, cz: -0.015, glute: 0.25, pec: 0, w: [['pelvis', 1]] as Array<[HumanoidV6BoneId, number]> },
    { t: 0.0, rx: spec.pelvisWidth * 0.51, rz: spec.pelvisDepth * 0.48, cz: -0.018, glute: 1.0, pec: 0, w: [['pelvis', 0.9], ['spineLower', 0.1]] as Array<[HumanoidV6BoneId, number]> },
    { t: 0.14, rx: spec.pelvisWidth * 0.52, rz: spec.pelvisDepth * 0.49, cz: -0.012, glute: 0.7, pec: 0, w: [['pelvis', 0.65], ['spineLower', 0.35]] as Array<[HumanoidV6BoneId, number]> },
    { t: 0.28, rx: spec.waistWidth * 0.51, rz: spec.waistDepth * 0.49, cz: 0.008, glute: 0, pec: 0, w: [['pelvis', 0.2], ['spineLower', 0.65], ['spineMid', 0.15]] as Array<[HumanoidV6BoneId, number]> },
    { t: 0.44, rx: THREE.MathUtils.lerp(spec.waistWidth, spec.chestWidth, 0.35) * 0.5, rz: THREE.MathUtils.lerp(spec.waistDepth, spec.chestDepth, 0.35) * 0.5, cz: 0.012, glute: 0, pec: 0, w: [['spineLower', 0.25], ['spineMid', 0.6], ['chest', 0.15]] as Array<[HumanoidV6BoneId, number]> },
    { t: 0.62, rx: spec.chestWidth * 0.51, rz: spec.chestDepth * 0.5, cz: 0.004, glute: 0, pec: 0.65, w: [['spineMid', 0.25], ['chest', 0.75]] as Array<[HumanoidV6BoneId, number]> },
    { t: 0.76, rx: spec.chestWidth * 0.54, rz: spec.chestDepth * 0.52, cz: -0.004, glute: 0, pec: 1.0, w: [['chest', 0.9], ['clavicleL', 0.05], ['clavicleR', 0.05]] as Array<[HumanoidV6BoneId, number]> },
    { t: 0.88, rx: spec.shoulderWidth * 0.44, rz: spec.chestDepth * 0.44, cz: -0.008, glute: 0, pec: 0.25, w: [['chest', 0.7], ['clavicleL', 0.15], ['clavicleR', 0.15]] as Array<[HumanoidV6BoneId, number]> },
    { t: 0.96, rx: spec.shoulderWidth * 0.27, rz: spec.neckRadius * 1.48, cz: -0.006, glute: 0, pec: 0, w: [['chest', 0.55], ['neck', 0.45]] as Array<[HumanoidV6BoneId, number]> },
    { t: 1.03, rx: spec.neckRadius * 1.24, rz: spec.neckRadius * 1.18, cz: -0.002, glute: 0, pec: 0, w: [['chest', 0.25], ['neck', 0.75]] as Array<[HumanoidV6BoneId, number]> },
  ];

  const torsoRings: SculptRing[] = torsoStations.map((st) => ({
    cx: 0,
    cy: py + ph * 0.5 + tl * st.t,
    cz: st.cz,
    rx: st.rx,
    rz: st.rz,
    modFn: (theta: number) => {
      const front = Math.max(0, Math.sin(theta));
      const back = Math.max(0, -Math.sin(theta));
      const biLobe = Math.sin(theta * 2) ** 2;
      const pecDepth = st.pec * front * (0.012 + (1 - sex) * 0.028) * (0.4 + 0.6 * biLobe);
      const gluteDepth = st.glute * back * (0.018 + (1 - sex) * 0.012) * (0.4 + 0.6 * biLobe);
      const scapulaFlare = st.t > 0.65 && st.t < 0.9 ? back * 0.012 * Math.abs(Math.cos(theta)) : 0;
      return { drx: scapulaFlare * 0.5, drz: pecDepth + gluteDepth + scapulaFlare * 0.4 };
    },
    weights: st.w,
  }));

  appendSculptedLoft(pos, uv, skinIdx, skinWt, indices, seamPairs, torsoRings, torsoSegs, boneIndexMap);
  const torsoCount = indices.length - torsoStart;

  // --- Group 1: Sculpted Neck (sternocleidomastoid taper into skull base) ---
  const neckStart = indices.length;
  const neckBaseY = py + ph * 0.5 + tl;
  const neckRings: SculptRing[] = [0, 0.22, 0.48, 0.74, 0.96, 1.08].map((t) => {
    const flare = t < 0.25 ? (0.25 - t) * 0.9 : 0;
    return {
      cx: 0,
      cy: neckBaseY + spec.neckLength * t,
      cz: -0.002 + t * 0.012, // subtle natural cervical forward tilt
      rx: spec.neckRadius * (0.94 + flare * 0.8 + (t > 0.7 ? (t - 0.7) * 0.16 : 0)),
      rz: spec.neckRadius * (0.92 + flare * 0.7 + (t > 0.7 ? (t - 0.7) * 0.2 : 0)),
      weights:
        t < 0.3
          ? [
              ['chest', 0.45],
              ['neck', 0.55],
            ]
          : t > 0.78
            ? [
                ['neck', 0.5],
                ['head', 0.5],
              ]
            : [['neck', 1.0]],
    };
  });
  appendSculptedLoft(pos, uv, skinIdx, skinWt, indices, seamPairs, neckRings, limbSegs, boneIndexMap);
  const neckCount = indices.length - neckStart;

  // --- Group 2: Sculpted Legs (Q-angle hip, quad/hamstring, patella knee, asymmetric calf, malleolus) ---
  const legsStart = indices.length;
  for (const side of ['L', 'R'] as const) {
    const s = side === 'L' ? 1 : -1;
    const thighBone: HumanoidV6BoneId = `thigh${side}`;
    const thighTwist: HumanoidV6BoneId = `thighTwist${side}`;
    const shinBone: HumanoidV6BoneId = `shin${side}`;
    const shinTwist: HumanoidV6BoneId = `shinTwist${side}`;
    const ankleBone: HumanoidV6BoneId = `ankle${side}`;

    const hx = s * spec.hipOffsetX;
    const kneeY = py - spec.thighLength;
    const ankleY = spec.ankleHeight;
    const thighR = spec.pelvisWidth * 0.26;
    const kneeR = spec.pelvisWidth * 0.168;
    const calfR = spec.pelvisWidth * 0.175;
    const ankleR = spec.pelvisWidth * 0.105;

    const legStations: Array<{ y: number; cx: number; cz: number; rx: number; rz: number; backCalf: number; w: Array<[HumanoidV6BoneId, number]> }> = [
      { y: py + 0.04, cx: hx * 1.04, cz: -0.008, rx: thighR * 1.06, rz: thighR * 1.12, backCalf: 0, w: [['pelvis', 0.4], [thighBone, 0.6]] },
      { y: py - spec.thighLength * 0.28, cx: hx * 1.02, cz: 0.002, rx: thighR * 1.02, rz: thighR * 1.06, backCalf: 0, w: [[thighBone, 0.75], [thighTwist, 0.25]] },
      { y: py - spec.thighLength * 0.56, cx: hx * 0.96, cz: 0.008, rx: thighR * 0.88, rz: thighR * 0.94, backCalf: 0, w: [[thighTwist, 0.7], [thighBone, 0.3]] },
      { y: py - spec.thighLength * 0.82, cx: hx * 0.9, cz: 0.006, rx: kneeR * 1.08, rz: kneeR * 1.1, backCalf: 0, w: [[thighTwist, 0.6], [shinBone, 0.4]] },
      { y: kneeY, cx: hx * 0.88, cz: 0.01, rx: kneeR, rz: kneeR * 1.06, backCalf: 0, w: [[thighBone, 0.35], [shinBone, 0.65]] },
      { y: kneeY - spec.calfLength * 0.18, cx: hx * 0.87, cz: -0.002, rx: calfR * 0.92, rz: calfR * 0.94, backCalf: 0.5, w: [[shinBone, 0.8], [shinTwist, 0.2]] },
      { y: kneeY - spec.calfLength * 0.34, cx: hx * 0.87, cz: -0.012, rx: calfR * 1.02, rz: calfR * 1.12, backCalf: 1.0, w: [[shinBone, 0.45], [shinTwist, 0.55]] },
      { y: kneeY - spec.calfLength * 0.62, cx: hx * 0.86, cz: -0.008, rx: calfR * 0.74, rz: calfR * 0.8, backCalf: 0.35, w: [[shinTwist, 0.75], [ankleBone, 0.25]] },
      { y: ankleY + 0.025, cx: hx * 0.86, cz: -0.002, rx: ankleR * 1.06, rz: ankleR * 1.12, backCalf: 0, w: [[shinTwist, 0.45], [ankleBone, 0.55]] },
      { y: ankleY, cx: hx * 0.86, cz: 0, rx: ankleR, rz: ankleR * 1.08, backCalf: 0, w: [[ankleBone, 1.0]] },
    ];

    const legRings: SculptRing[] = legStations.map((st) => ({
      cx: st.cx,
      cy: st.y,
      cz: st.cz,
      rx: st.rx,
      rz: st.rz,
      modFn: (theta: number) => ({
        drx: 0,
        drz: Math.max(0, -Math.sin(theta)) * st.backCalf * calfR * 0.14,
      }),
      weights: st.w,
    }));

    appendSculptedLoft(pos, uv, skinIdx, skinWt, indices, seamPairs, legRings, limbSegs, boneIndexMap);
  }
  const legsCount = indices.length - legsStart;

  // --- Group 3: Sculpted Arms (deltoid cap -> bicep/tricep -> elbow -> brachioradialis -> oval wrist) ---
  const armsStart = indices.length;
  for (const side of ['L', 'R'] as const) {
    const s = side === 'L' ? 1 : -1;
    const clavBone: HumanoidV6BoneId = `clavicle${side}`;
    const upperBone: HumanoidV6BoneId = `upperArm${side}`;
    const upperTwist: HumanoidV6BoneId = `upperArmTwist${side}`;
    const foreBone: HumanoidV6BoneId = `forearm${side}`;
    const foreTwist: HumanoidV6BoneId = `forearmTwist${side}`;
    const wristBone: HumanoidV6BoneId = `wrist${side}`;

    const sx = s * spec.shoulderWidth * 0.49;
    const armR = spec.totalHeight * (0.028 + sex * 0.004);
    const elbowY = shoulderY - spec.upperArmLength;
    const wristY = elbowY - spec.forearmLength;

    const armRings: SculptRing[] = [
      { cx: sx * 0.7, cy: shoulderY + 0.012, cz: -0.008, rx: armR * 0.52, rz: armR * 0.58, weights: [[clavBone, 0.85], [upperBone, 0.15]] },
      { cx: sx * 0.89, cy: shoulderY - 0.012, cz: -0.004, rx: armR * 1.04, rz: armR * 1.12, weights: [[clavBone, 0.55], [upperBone, 0.45]] },
      { cx: sx * 0.99, cy: shoulderY - spec.upperArmLength * 0.18, cz: 0, rx: armR * 1.16, rz: armR * 1.2, weights: [[upperBone, 0.8], [clavBone, 0.2]] },
      { cx: sx * 1.03, cy: shoulderY - spec.upperArmLength * 0.48, cz: 0.004, rx: armR * 1.04, rz: armR * 1.1, weights: [[upperBone, 0.45], [upperTwist, 0.55]] },
      { cx: sx * 1.04, cy: shoulderY - spec.upperArmLength * 0.78, cz: 0.002, rx: armR * 0.94, rz: armR * 0.96, weights: [[upperTwist, 0.7], [foreBone, 0.3]] },
      { cx: sx * 1.04, cy: elbowY, cz: -0.006, rx: armR * 0.86, rz: armR * 0.9, weights: [[upperTwist, 0.3], [foreBone, 0.7]] },
      { cx: sx * 1.06, cy: elbowY - spec.forearmLength * 0.28, cz: 0.004, rx: armR * 0.92, rz: armR * 0.9, weights: [[foreBone, 0.7], [foreTwist, 0.3]] },
      { cx: sx * 1.07, cy: elbowY - spec.forearmLength * 0.65, cz: 0.002, rx: armR * 0.72, rz: armR * 0.66, weights: [[foreTwist, 0.75], [wristBone, 0.25]] },
      { cx: sx * 1.07, cy: wristY, cz: 0, rx: armR * 0.62, rz: armR * 0.46, weights: [[wristBone, 1.0]] },
    ];
    appendSculptedLoft(pos, uv, skinIdx, skinWt, indices, seamPairs, armRings, limbSegs, boneIndexMap);
  }
  const armsCount = indices.length - armsStart;

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('uv2', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIdx, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWt, 4));
  geo.setIndex(indices);
  geo.addGroup(torsoStart, torsoCount, 0);
  geo.addGroup(neckStart, neckCount, 1);
  geo.addGroup(legsStart, legsCount, 2);
  geo.addGroup(armsStart, armsCount, 3);

  weldSeamNormals(geo, seamPairs);
  computeVertexCurvatureAttribute(geo, 0.28);
  return geo;
}

/**
 * Generates an organic sculpted anatomical foot geometry (heel, instep arch, toe box)
 * grounded cleanly at `y = 0` (`R-CHR-10`).
 */
export function createSculptedFootGeometry(spec: BodyProportionsV6): THREE.BufferGeometry {
  const w = spec.footWidth;
  const h = spec.footHeight;
  const len = spec.footLength;
  const geo = new THREE.SphereGeometry(0.5, 20, 14);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i) * w;
    let y = pos.getY(i) * h;
    const z = pos.getZ(i) * len;

    // Flatten sole strictly to y = 0
    const ny = pos.getY(i) * 2;
    if (ny < -0.25) {
      y = -h * 0.48;
    } else if (z > 0.08 * len) {
      // Lower instep smoothly toward toe box
      const toeT = Math.min(1, z / (len * 0.5));
      y *= 1 - toeT * 0.42;
      x *= 1 - toeT * 0.14;
    } else if (z < -0.1 * len) {
      // Narrow rounded heel cup
      x *= 0.84;
    }

    // Center shifted forward so ankle attaches over posterior third
    pos.setXYZ(i, x, y + h * 0.48, z + len * 0.22);
  }

  geo.computeVertexNormals();
  geo.setAttribute('uv2', geo.attributes.uv.clone());
  computeVertexCurvatureAttribute(geo, 0.3);
  return geo;
}
