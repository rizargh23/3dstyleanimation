import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { resolveAnatomyV6, selectCharacterLod } from '../Engine3D/Characters/anatomyV6';
import {
  createConformedCoatGeometry,
  resolveBodyMaskRegions,
} from '../Engine3D/Characters/garmentLayers';
import {
  createAnatomicalBodyGeometry,
  createSculptedFootGeometry,
} from '../Engine3D/Characters/proceduralBodySculpt';
import {
  DEFAULT_BODY_RBF_CORRECTIVES,
  solveRbfCorrectives,
} from '../Engine3D/Characters/psdRbf';
import {
  applySwingTwistToSkeletonV6,
  buildHumanoidSkeletonV6,
  HUMANOID_V6_BONE_ORDER,
} from '../Engine3D/Characters/skeletonV6';
import {
  decomposeSwingTwist,
  distributeTwistToHelperBones,
  getTwistAngle,
} from '../Engine3D/Characters/swingTwist';
import { auditSourceDeterminism } from '../Engine3D/Production/validation/determinismAudit';

function collectFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

describe('Engine3D V6 Stage 4 — Anatomical Character, 73-Bone Rig & Conformed Wardrobe', () => {
  it('enforces exact grounded height sum (±1e-4 m) across ages, sexes, and canons', () => {
    const cases = [
      { ageYears: 1, sexPresentation: 0.5, canon: 'realistic-7.5h' as const },
      { ageYears: 7, sexPresentation: 0.2, canon: 'realistic-7.5h' as const },
      { ageYears: 15, sexPresentation: 0.8, canon: 'realistic-7.5h' as const },
      { ageYears: 30, sexPresentation: 1.0, canon: 'realistic-7.5h' as const },
      { ageYears: 30, sexPresentation: 0.0, canon: 'realistic-7.5h' as const },
      { ageYears: 32, sexPresentation: 1.0, canon: 'heroic-8h' as const },
      { ageYears: 76, sexPresentation: 0.5, canon: 'realistic-7.5h' as const },
    ];

    for (const c of cases) {
      const a = resolveAnatomyV6(c, 'seed-test', 0.35);
      const sum = a.pelvisY + a.pelvisHeight * 0.5 + a.torsoLength + a.neckLength + a.headHeight;
      expect(Math.abs(sum - a.totalHeight)).toBeLessThanOrEqual(1e-4);
    }

    const male = resolveAnatomyV6({ sexPresentation: 1, ageYears: 28 });
    const female = resolveAnatomyV6({ sexPresentation: 0, ageYears: 28 });
    expect(male.totalHeight).toBeCloseTo(1.756, 3);
    expect(female.totalHeight).toBeCloseTo(1.628, 3);
    expect(female.totalHeight / male.totalHeight).toBeCloseTo(0.927, 2);

    const infant = resolveAnatomyV6({ ageYears: 1 });
    expect(infant.headToBodyRatio).toBeLessThanOrEqual(3.5);
    const elder = resolveAnatomyV6({ ageYears: 80 });
    expect(elder.posturePitchBiasRad).toBeGreaterThan(0);
  });

  it('produces deterministic seeded asymmetry (zero when strength is 0)', () => {
    const sym = resolveAnatomyV6({}, 'alpha', 0);
    expect(sym.asymmetry.clavicleDropRad).toBe(0);
    expect(sym.asymmetry.browTilt).toBe(0);
    expect(sym.asymmetry.noseOffsetX).toBe(0);

    const a1 = resolveAnatomyV6({}, 'alpha', 0.4);
    const a2 = resolveAnatomyV6({}, 'alpha', 0.4);
    expect(a1.asymmetry).toEqual(a2.asymmetry);
  });

  it('builds exact 73-bone humanoid-v6 skeleton and decomposes swing-twist cleanly', () => {
    expect(HUMANOID_V6_BONE_ORDER).toHaveLength(73);
    const anatomy = resolveAnatomyV6({ sexPresentation: 1 });
    const built = buildHumanoidSkeletonV6(anatomy);
    expect(built.boneList).toHaveLength(73);
    expect(built.skeleton.bones).toHaveLength(73);

    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.4, 1.3, -0.35, 'XYZ')).normalize();
    const yAxis = new THREE.Vector3(0, 1, 0);
    const { swing, twist } = decomposeSwingTwist(q, yAxis);
    const recon = swing.clone().multiply(twist).normalize();
    expect(Math.abs(recon.dot(q))).toBeGreaterThan(0.99999);

    const [halfTwist] = distributeTwistToHelperBones(q, yAxis, [0.5]);
    expect(getTwistAngle(halfTwist, yAxis)).toBeCloseTo(getTwistAngle(twist, yAxis) * 0.5, 4);

    applySwingTwistToSkeletonV6(built, { forearmL: q });
    expect(Math.abs(getTwistAngle(built.bones.forearmTwistL.quaternion, yAxis))).toBeGreaterThan(0.2);
    built.skeleton.dispose();
  });

  it('evaluates stateless Gaussian RBF pose-space correctives (0 at rest, >0.85 at peak)', () => {
    const restWeights = solveRbfCorrectives({
      forearmL: new THREE.Quaternion(),
      upperArmL: new THREE.Quaternion(),
    });
    for (const v of Object.values(restWeights)) {
      expect(v).toBeCloseTo(0, 5);
    }

    const peakElbow = new THREE.Quaternion()
      .setFromEuler(new THREE.Euler(-2.0, 0, 0, 'XYZ'))
      .normalize();
    const active = solveRbfCorrectives({ forearmL: peakElbow }, DEFAULT_BODY_RBF_CORRECTIVES, 24);
    expect(active.elbow_flex_L).toBeGreaterThan(0.85);
  });

  it('builds anatomical sculpted body with welded seam normals, aCurvature, and normalized skin weights', () => {
    const anatomy = resolveAnatomyV6({ sexPresentation: 0.9 });
    const built = buildHumanoidSkeletonV6(anatomy);
    const geo = createAnatomicalBodyGeometry(anatomy, built.boneIndexMap, 'lod0');

    expect(geo.groups).toHaveLength(4);
    expect(geo.attributes.aCurvature).toBeDefined();
    expect(geo.attributes.uv2).toBeDefined();

    const wt = geo.attributes.skinWeight as THREE.BufferAttribute;
    for (let i = 0; i < wt.count; i++) {
      const s = wt.getX(i) + wt.getY(i) + wt.getZ(i) + wt.getW(i);
      expect(s).toBeCloseTo(1.0, 3);
    }

    // First torso ring seam vertices (0 and radialSegs=32) must have welded normals (dot > 0.999)
    const norm = geo.attributes.normal as THREE.BufferAttribute;
    const n0 = new THREE.Vector3().fromBufferAttribute(norm, 0);
    const nEnd = new THREE.Vector3().fromBufferAttribute(norm, 32);
    expect(n0.dot(nEnd)).toBeGreaterThan(0.999);

    const coat = createConformedCoatGeometry(anatomy);
    const foot = createSculptedFootGeometry(anatomy);
    expect(coat.attributes.aCurvature).toBeDefined();
    expect(foot.attributes.position.count).toBeGreaterThan(50);

    const masked = resolveBodyMaskRegions([
      { id: 'c', slot: 'outer', bodyMaskRegions: ['torso-upper', 'pelvis'] },
    ]);
    expect(masked.has('torso-upper')).toBe(true);
    expect(selectCharacterLod(2.5, 'auto-distance')).toBe('lod0');
    expect(selectCharacterLod(7.0, 'auto-distance')).toBe('lod1');
    expect(selectCharacterLod(15.0, 'auto-distance')).toBe('lod2');
    expect(selectCharacterLod(30.0, 'auto-distance')).toBe('lod3');

    geo.dispose();
    coat.dispose();
    foot.dispose();
    built.skeleton.dispose();
  });

  it('keeps src/Engine3D/ 100% deterministic', () => {
    const files = collectFiles(path.resolve(process.cwd(), 'src/Engine3D'));
    const violations = files.flatMap((file) =>
      auditSourceDeterminism(fs.readFileSync(file, 'utf8'), path.relative(process.cwd(), file))
    );
    expect(violations).toEqual([]);
  });
});
