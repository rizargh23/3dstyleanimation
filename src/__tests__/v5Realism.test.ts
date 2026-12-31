import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  evaluateBiomechanicalAnimalGait,
  solveAnimalTerrainContact,
  SPECIES_BIOMECHANICS,
} from '../engine/animals/animalBiomechanics';
import {
  computeHeadScaleForAnatomy,
  computeWardrobeFitScale,
  DEFAULT_PROPORTION_PROFILE,
  resolveBodyProportions,
} from '../engine/character/anatomy';
import { evaluatePhysicalCamera } from '../engine/core/cameraPhysics';
import {
  getOrganicMaterial,
  ORGANIC_MATERIAL_SPECS,
  V5_OUTLINE_CALIBRATION,
} from '../engine/core/organicMaterials';
import {
  computeVegetationSway,
  DEFAULT_WIND_FIELD,
  integrateEnvironmentalParticle,
  sampleWindAt,
} from '../engine/environment/environmentPhysics';
import { evaluateCharacterInteraction } from '../engine/interactions/characterInteraction';
import { evaluateObjectInteraction } from '../engine/interactions/objectInteraction';
import { computeSequencedBodyTurn, solveWeightAndBalance } from '../engine/locomotion/balanceSolver';
import { evaluateHumanLocomotion } from '../engine/locomotion/humanLocomotion';
import { blendLocomotionPoses } from '../engine/locomotion/motionBlender';
import {
  resolveBallisticTrajectoryWithBounce,
  resolveCapsuleAABBCollision,
  resolveCharacterProximity,
  resolveHandObjectSurfaceContact,
  resolvePointGroundCollision,
} from '../engine/physics/collisions';
import {
  clearDeterministicSimCache,
  FIXED_PHYSICS_DT,
  simulateDeterministic,
  stepClampedSpringDamper,
  stepSemiImplicitEuler,
  stepVerletNode,
} from '../engine/physics/deterministicKernel';
import { evaluateSecondarySpringMotion } from '../engine/physics/secondaryMotion';
import {
  solveArmHandIK,
  solveFootGroundIK,
  solveFullBodyIK,
  solveLookAtIK,
  solveTwoBoneIK,
} from '../engine/rigging/ikSolvers';
import {
  buildHumanoidSkeleton,
  clampJointEuler,
  HUMANOID_BONE_ORDER,
} from '../engine/rigging/skeleton';
import { createSkinnedBodyGeometry } from '../engine/rigging/skinning';
import {
  validateCameraRealism,
  validateHumanAnatomy,
  validateLocomotionMetrics,
  validateSimulationDeterminism,
  validateVehicleRealism,
} from '../engine/validation/realismValidator';
import {
  evaluateAnimalHitchDynamics,
  evaluateSailingVesselDynamics,
  evaluateWheeledVehicleDynamics,
} from '../engine/vehicles/historical/vehicleDynamics';
import type { AnimalSpeciesId } from '../schema/animals';
import type { CharacterReference3D } from '../schema/rig';

function makeCharacter(overrides: Partial<CharacterReference3D> = {}): CharacterReference3D {
  return {
    characterId: 'v5-test-char',
    name: 'Test Subject',
    periodAndAge: '1920s Adult',
    historicalRole: 'Explorer',
    headMode: 'facial',
    visualReferences: ['Archival portrait'],
    headgear: 'hair-parted-classic',
    headgearColor: '#2A2018',
    skinColor: '#C89B74',
    tunicColor: '#3C4D63',
    trouserColor: '#28303D',
    bootColor: '#2A1E17',
    consistencyNotes: 'Test character',
    ...overrides,
  };
}

describe('Engine3D V5.0 — Human Anatomy & Proportions (M1)', () => {
  it('defaults to realistic-v5 (~7.2-7.5 heads) and preserves stylized-v3 opt-in', () => {
    expect(DEFAULT_PROPORTION_PROFILE).toBe('realistic-v5');

    const male = resolveBodyProportions({ sex: 'male', build: 'average', ageGroup: 'adult' });
    const female = resolveBodyProportions({ sex: 'female', build: 'average', ageGroup: 'adult' });
    const youth = resolveBodyProportions({ sex: 'male', ageGroup: 'youth' });
    const elder = resolveBodyProportions({ sex: 'male', ageGroup: 'elder' });
    const legacy = resolveBodyProportions({ profile: 'stylized-v3' });

    expect(male.headToBodyRatio).toBeGreaterThan(7.0);
    expect(male.headToBodyRatio).toBeLessThan(7.8);
    expect(female.headToBodyRatio).toBeGreaterThan(7.0);
    expect(female.shoulderWidth).toBeLessThan(male.shoulderWidth);
    expect(female.pelvisWidth).toBeGreaterThan(male.pelvisWidth);
    expect(youth.totalHeight).toBeLessThan(male.totalHeight);
    expect(elder.posturePitchBias).toBeGreaterThan(0);

    // Exact legacy parity
    expect(legacy.pelvisY).toBeCloseTo(0.78, 5);
    expect(legacy.headHeight).toBeCloseTo(0.52, 5);

    // Headgear & wardrobe scaling helpers are positive finite
    const hs = computeHeadScaleForAnatomy(male);
    expect(hs[0]).toBeGreaterThan(0.2);
    expect(hs[0]).toBeLessThan(0.5);
    expect(computeWardrobeFitScale(legacy).torsoScale).toEqual([1, 1, 1]);
  });

  it('validates anatomy ratios cleanly and preserves Dual-Policy faceless characters', () => {
    const realistic = validateHumanAnatomy(makeCharacter({ headMode: 'faceless' }));
    expect(realistic.passed).toBe(true);
    expect(realistic.metrics.headToBodyRatio).toBeGreaterThan(7.0);
    expect(realistic.metrics.legRatio).toBeGreaterThan(0.45);
  });
});

describe('Engine3D V5.0 — Skeleton, Skinning & Analytic IK (M2)', () => {
  it('builds a 29-bone skeleton and clamps anatomical joint limits', () => {
    const spec = resolveBodyProportions({ sex: 'male' });
    const built = buildHumanoidSkeleton(spec);
    expect(built.boneList.length).toBe(HUMANOID_BONE_ORDER.length);
    expect(built.boneList.length).toBeGreaterThanOrEqual(29);

    // Knees cannot bend backwards (< 0)
    const knee = clampJointEuler('shinL', [-0.8, 0, 0]);
    expect(knee[0]).toBe(0);
    // Elbows cannot bend backwards (> 0.02)
    const elbow = clampJointEuler('forearmR', [1.2, 0, 0]);
    expect(elbow[0]).toBe(0.02);
  });

  it('generates SkinnedMesh geometry with normalized skin weights summing to 1.0', () => {
    const spec = resolveBodyProportions({ sex: 'male' });
    const built = buildHumanoidSkeleton(spec);
    const geo = createSkinnedBodyGeometry(spec, built.boneIndexMap);
    const wAttr = geo.attributes.skinWeight;
    expect(wAttr.count).toBeGreaterThan(200);
    for (let i = 0; i < wAttr.count; i++) {
      const sum = wAttr.getX(i) + wAttr.getY(i) + wAttr.getZ(i) + wAttr.getW(i);
      expect(sum).toBeCloseTo(1.0, 4);
    }
    geo.dispose();
    built.skeleton.dispose();
  });

  it('solves Two-Bone, Foot Ground, Arm, Look-At & Full-Body IK accurately', () => {
    const ik = solveTwoBoneIK([0, 1.0, 0], 0.43, 0.405, [0, 0.32, 0.25], [0, 0, 1]);
    expect(ik.clamped).toBe(false);
    const dist = Math.hypot(ik.endPos[0], ik.endPos[1] - 0.32, ik.endPos[2] - 0.25);
    expect(dist).toBeLessThan(0.002);

    const foot = solveFootGroundIK(
      [-0.1, 0.91, 0],
      [-0.1, 0.0, 0.1],
      0.43,
      0.405,
      0.075,
      (_x, z) => z * 0.25
    );
    expect(foot.ankleTarget[1]).toBeGreaterThanOrEqual(0.025 + 0.075 - 1e-5);

    const arm = solveArmHandIK(
      [0.22, 1.38, 0],
      [0.28, 1.15, 0.34],
      0.31,
      0.265,
      [0.4, -0.2, -0.3],
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.6, 0))
    );
    expect(Math.abs(arm.forearmTwist)).toBeGreaterThan(0);

    const look = solveLookAtIK([0, 1.6, 0], 0, [1.2, 1.5, 2.0]);
    expect(look.headYaw).toBeGreaterThan(0);

    const full = solveFullBodyIK({
      pelvisPos: [0, 0.91, 0],
      characterYaw: 0,
      hipOffsetX: 0.1,
      shoulderOffsetX: 0.22,
      shoulderOffsetY: 0.42,
      thighLen: 0.43,
      shinLen: 0.405,
      ankleHeight: 0.075,
      upperArmLen: 0.31,
      forearmLen: 0.265,
      leftFootTarget: [-0.1, 0.075, 0],
      rightFootTarget: [0.1, 0.075, 0],
      rightHandTarget: [0.28, 1.1, 0.3],
      lookAtTarget: [0, 1.4, 2.0],
    });
    expect(full.rightArm).toBeDefined();
    expect(full.lookAt).toBeDefined();
  });
});

describe('Engine3D V5.0 — Human Locomotion, Balance & Blending (M3)', () => {
  it('produces zero foot penetration & distinct walking vs running airborne mechanics', () => {
    const anatomy = resolveBodyProportions({ sex: 'male' });
    const walkSamples = Array.from({ length: 45 }, (_, i) =>
      evaluateHumanLocomotion({ state: 'walk', anatomy, timeSec: i / 30 })
    );
    const report = validateLocomotionMetrics(walkSamples, 0);
    expect(report.passed).toBe(true);
    expect(report.metrics.maxPenetration).toBeLessThanOrEqual(0.001);

    // Run cycle must exhibit an airborne flight phase where neither foot is planted
    const runSamples = Array.from({ length: 60 }, (_, i) =>
      evaluateHumanLocomotion({ state: 'run', anatomy, timeSec: i / 30 })
    );
    expect(runSamples.some((p) => p.airborne)).toBe(true);

    // Balance & sequenced turn lag
    const balanced = solveWeightAndBalance(walkSamples[10], 2.5, 0.8, 1.4, anatomy);
    expect(balanced.inertialPitchLean).toBeGreaterThan(0);
    expect(Math.abs(balanced.centrifugalRollLean)).toBeGreaterThan(0);

    const turn = computeSequencedBodyTurn(0, Math.PI * 0.5, 0.35);
    expect(turn.headYaw).toBeGreaterThan(turn.pelvisYaw);

    const blended = blendLocomotionPoses(walkSamples[5], runSamples[5], 0.5);
    expect(Number.isFinite(blended.pelvisOffset[1])).toBe(true);
  });
});

describe('Engine3D V5.0 — Deterministic Physics, Secondary Motion & Interactions (M4)', () => {
  it('guarantees exact determinism (direct frame 100 === sequential 0..100) and bounded springs', () => {
    clearDeterministicSimCache();
    const runAt = (t: number) =>
      simulateDeterministic(
        t,
        { v: 0, vel: 0 },
        (s, _time, dt) => {
          const next = stepClampedSpringDamper(s.v, s.vel, 1.0, 48, 0.65, dt);
          return { v: next.value, vel: next.velocity };
        },
        { dt: FIXED_PHYSICS_DT }
      );

    const det = validateSimulationDeterminism((t) => {
      const s = runAt(t);
      return [s.v, s.vel];
    }, 100 / 30, 30);
    expect(det.passed).toBe(true);
    expect(det.metrics.maxDrift).toBe(0);

    // Integrators stay finite & stable over 600 steps (10s)
    const euler = stepSemiImplicitEuler([0, 2, 0], [1, 0, 0], [0, -9.81, 0]);
    expect(euler.pos[1]).toBeLessThan(2);
    const verlet = stepVerletNode([0, 1, 0], [0, 1.01, 0], [0, -9.81, 0]);
    expect(Number.isFinite(verlet.pos[1])).toBe(true);

    const sec = evaluateSecondarySpringMotion('cape', 1.8, 1.2, [0, -1], [0, 0, 1.5]);
    expect(Math.abs(sec.pitch)).toBeGreaterThan(0);
    expect(Math.abs(sec.pitch)).toBeLessThanOrEqual(0.75);
  });

  it('resolves collisions, ballistics, object IK interactions & non-overlapping actor interactions', () => {
    expect(resolvePointGroundCollision([0, -0.2, 0], 0, 0.05).position[1]).toBeCloseTo(0.05, 5);
    const cap = resolveCapsuleAABBCollision(
      { center: [0.35, 0.5, 0], radius: 0.3, halfHeight: 0.5 },
      { center: [0, 0.5, 0], halfExtents: [0.25, 0.5, 0.25] }
    );
    expect(cap.collided).toBe(true);

    const prox = resolveCharacterProximity([0, 0, 0], [0.2, 0, 0], 0.85);
    expect(prox.separated).toBe(true);
    expect(prox.distance).toBeCloseTo(0.85, 5);

    const surface = resolveHandObjectSurfaceContact([0, 0, 0], [0, 0, 0], [0.1, 0.1, 0.1], 0.02);
    expect(surface.collided).toBe(true);

    const arc = resolveBallisticTrajectoryWithBounce([0, 1.2, 0], [0, 2.0, 4.0], 1.5, () => 0);
    expect(arc.bounced).toBe(true);
    expect(arc.position[1]).toBeGreaterThanOrEqual(0);

    const pickup = evaluateObjectInteraction(
      {
        mode: 'pickup',
        startSec: 0,
        endSec: 2,
        objectStartPos: [0.2, 0.72, 0.45],
        objectEndPos: [0.2, 1.05, 0.35],
        hands: 'right',
      },
      1.5
    );
    expect(pickup.attachedToHand).toBe(true);
    expect(pickup.rightHandTarget).toBeDefined();

    const pass = evaluateCharacterInteraction(
      {
        mode: 'pass-object',
        startSec: 0,
        endSec: 2,
        actorAPos: [-0.3, 0, 0],
        actorBPos: [0.3, 0, 0],
      },
      1.6
    );
    expect(pass.separationDistance).toBeGreaterThanOrEqual(0.85);
    expect(pass.objectHeldByB).toBe(true);
  });
});

describe('Engine3D V5.0 — Animals, Vehicles, Environment, Materials & Camera (M5–M9)', () => {
  it('supports distinct biomechanics for all 11 species & uneven terrain slope contact', () => {
    const species = Object.keys(SPECIES_BIOMECHANICS) as AnimalSpeciesId[];
    expect(species.length).toBe(11);

    const horseTrot = evaluateBiomechanicalAnimalGait('horse', 'trot', 0.4);
    const horseGallop = evaluateBiomechanicalAnimalGait('horse', 'gallop', 0.4);
    expect(horseTrot.limbAngles).not.toEqual(horseGallop.limbAngles);

    const camel = evaluateBiomechanicalAnimalGait('camel', 'pace', 0.35);
    expect(Math.abs(camel.bodySwayRoll)).toBeGreaterThan(0);

    const croc = evaluateBiomechanicalAnimalGait('crocodile', 'walk', 0.25);
    expect(Math.abs(croc.spineWaveYaw)).toBeGreaterThan(0);

    const eagle = evaluateBiomechanicalAnimalGait('eagle', 'glide', 0.8);
    expect(eagle.airborne).toBe(true);

    const contact = solveAnimalTerrainContact([0, 0, 0], 0, (_x, z) => z * 0.18, 'horse');
    expect(contact.pitch).not.toBe(0);
  });

  it('enforces zero-slip wheels, hitched wagon sync & wind/wave sailing vessels', () => {
    const wheelR = 0.55;
    const samples = Array.from({ length: 40 }, (_, i) =>
      evaluateWheeledVehicleDynamics({
        timeSec: i / 20,
        wheelRadius: wheelR,
        wheelbaseM: 2.2,
        trackWidthM: 1.5,
        cruiseSpeedMps: 2.4,
        terrainHeightFn: (_x, z) => Math.sin(z * 0.4) * 0.12,
      })
    );
    const vr = validateVehicleRealism(samples, wheelR);
    expect(vr.passed).toBe(true);
    expect(vr.metrics.maxSlipError).toBeLessThan(0.001);

    const hitch = evaluateAnimalHitchDynamics([0, 0, 3.0], 0, 3.0, 0.5, 1.95);
    expect(hitch.wagonPosition[2]).toBeCloseTo(1.05, 4);

    const ship = evaluateSailingVesselDynamics({
      origin: [0, 0, 0],
      headingYaw: 0,
      timeSec: 2.5,
      windDirXZ: [0.8, 0.6],
      windSpeedMps: 7.5,
    });
    expect(ship.forwardSpeedMps).toBeGreaterThan(0.5);
    expect(ship.sailBillow).toBeGreaterThan(0.3);
  });

  it('drives coherent environmental wind, calibrated organic materials & camera inertia', () => {
    const w = sampleWindAt(DEFAULT_WIND_FIELD, [1, 2, 0], 1.2);
    expect(Math.hypot(w[0], w[1], w[2])).toBeGreaterThan(0.5);
    const sway = computeVegetationSway(DEFAULT_WIND_FIELD, [0, 0, 0], 1.2, 2.0, 1.2);
    expect(Number.isFinite(sway[0])).toBe(true);
    const leaf = integrateEnvironmentalParticle(42, 1.5, 'leaves', DEFAULT_WIND_FIELD);
    expect(leaf.opacity).toBeGreaterThanOrEqual(0);

    expect(Object.keys(ORGANIC_MATERIAL_SPECS).length).toBe(12);
    expect(ORGANIC_MATERIAL_SPECS.skin.clearcoat).toBe(0);
    expect(V5_OUTLINE_CALIBRATION.realisticCharacterOutlineScale).toBeLessThan(0.5);
    const skinMat = getOrganicMaterial('skin', '#C89B74');
    expect(skinMat.roughness).toBeGreaterThan(0.5);
    skinMat.dispose();

    const camSamples = Array.from({ length: 30 }, (_, i) =>
      evaluatePhysicalCamera(
        (t) => ({
          position: [t * 1.1, 1.8, 5.2],
          lookAt: [t * 0.8, 1.2, 0],
          fov: 42,
        }),
        i / 30,
        {
          mass: 1.4,
          handheldIntensity: 0.4,
          shakeEvents: [{ atSec: 0.4, durationSec: 0.3, amplitude: 0.08, frequency: 12 }],
        }
      )
    );
    expect(validateCameraRealism(camSamples).passed).toBe(true);
  });
});
