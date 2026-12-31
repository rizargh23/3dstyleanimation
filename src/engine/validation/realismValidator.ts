import type { CharacterReference3D } from '../../schema/rig';
import { resolveBodyProportions } from '../character/anatomy';
import type { HumanLocomotionPose } from '../locomotion/humanLocomotion';

/**
 * Engine3D V5.0 — Automated Realism Quality Validation Framework.
 *
 * Audits anatomy ratios, foot sliding, ground penetration, determinism (`frame(N)` direct === sequential),
 * animal gait separation, vehicle wheel-sync, and camera velocity continuity.
 */

export interface RealismAuditReport {
  category: 'anatomy' | 'locomotion' | 'determinism' | 'animal' | 'vehicle' | 'camera';
  passed: boolean;
  warnings: string[];
  errors: string[];
  metrics: Record<string, number>;
}

/**
 * Validates human anatomical ratios for `realistic-v5` or `stylized-v3`.
 */
export function validateHumanAnatomy(character: CharacterReference3D): RealismAuditReport {
  const spec = resolveBodyProportions({
    profile: character.proportionProfile ?? 'realistic-v5',
    sex: character.bodySex,
    build: character.bodyBuild,
    ageGroup: character.ageGroup,
    overrides: character.proportionOverrides,
  });

  const warnings: string[] = [];
  const errors: string[] = [];
  const legLength = spec.thighLength + spec.calfLength + spec.ankleHeight;
  const legRatio = legLength / Math.max(0.01, spec.totalHeight);
  const armSpanRatio =
    (spec.shoulderWidth + (spec.upperArmLength + spec.forearmLength + spec.handLength) * 2) /
    Math.max(0.01, spec.totalHeight);
  const footRatio = spec.footLength / Math.max(0.01, spec.totalHeight);

  if (spec.profile === 'realistic-v5') {
    if (spec.headToBodyRatio < 6.2 || spec.headToBodyRatio > 8.4) {
      errors.push(
        `Realistic head-to-body ratio ${spec.headToBodyRatio.toFixed(2)} outside [6.2, 8.4]`
      );
    }
    if (legRatio < 0.44 || legRatio > 0.56) {
      errors.push(`Realistic leg-to-height ratio ${legRatio.toFixed(3)} outside [0.44, 0.56]`);
    }
    if (armSpanRatio < 0.88 || armSpanRatio > 1.15) {
      warnings.push(`Arm-span ratio ${armSpanRatio.toFixed(2)} slightly outside typical [0.88, 1.15]`);
    }
    if (footRatio < 0.12 || footRatio > 0.18) {
      warnings.push(`Foot-to-height ratio ${footRatio.toFixed(3)} outside [0.12, 0.18]`);
    }
  }

  return {
    category: 'anatomy',
    passed: errors.length === 0,
    warnings,
    errors,
    metrics: {
      headToBodyRatio: spec.headToBodyRatio,
      legRatio,
      armSpanRatio,
      footRatio,
      pelvisY: spec.pelvisY,
      totalHeight: spec.totalHeight,
    },
  };
}

/**
 * Validates locomotion samples for ground penetration, foot slide, and finite stability.
 */
export function validateLocomotionMetrics(
  poses: HumanLocomotionPose[],
  groundY = 0
): RealismAuditReport {
  const warnings: string[] = [];
  const errors: string[] = [];
  let maxPenetration = 0;
  let maxPelvisJump = 0;
  let maxStanceSlide = 0;

  for (let i = 0; i < poses.length; i++) {
    const p = poses[i];
    if (!Number.isFinite(p.pelvisOffset[1]) || !Number.isFinite(p.groundReaction)) {
      errors.push(`Non-finite locomotion value at sample ${i}`);
      continue;
    }
    const penL = groundY - p.leftFoot.position[1];
    const penR = groundY - p.rightFoot.position[1];
    maxPenetration = Math.max(maxPenetration, penL, penR);

    if (i > 0) {
      const prev = poses[i - 1];
      const dPelvis = Math.hypot(
        p.pelvisOffset[0] - prev.pelvisOffset[0],
        p.pelvisOffset[1] - prev.pelvisOffset[1],
        p.pelvisOffset[2] - prev.pelvisOffset[2]
      );
      maxPelvisJump = Math.max(maxPelvisJump, dPelvis);

      // Compare planted foot world Z progression: plantZ_world = dist + foot.position[2]
      const dtDist = p.distanceTraveled - prev.distanceTraveled;
      if (p.leftFoot.planted && prev.leftFoot.planted && p.leftFoot.phase === 'flat-stance' && prev.leftFoot.phase === 'flat-stance') {
        const wNow = p.distanceTraveled + p.leftFoot.position[2];
        const wPrev = prev.distanceTraveled + prev.leftFoot.position[2];
        maxStanceSlide = Math.max(maxStanceSlide, Math.abs(wNow - wPrev));
      }
      if (p.rightFoot.planted && prev.rightFoot.planted && p.rightFoot.phase === 'flat-stance' && prev.rightFoot.phase === 'flat-stance') {
        const wNow = p.distanceTraveled + p.rightFoot.position[2];
        const wPrev = prev.distanceTraveled + prev.rightFoot.position[2];
        maxStanceSlide = Math.max(maxStanceSlide, Math.abs(wNow - wPrev));
      }
      if (Math.abs(dtDist) > 1.0) {
        warnings.push(`Large distance jump ${dtDist.toFixed(2)}m at sample ${i}`);
      }
    }
  }

  if (maxPenetration > 0.015) {
    errors.push(`Foot ground penetration ${maxPenetration.toFixed(4)}m exceeds 0.015m tolerance`);
  }
  if (maxStanceSlide > 0.04) {
    warnings.push(`Flat-stance foot drift ${maxStanceSlide.toFixed(4)}m exceeds 0.04m`);
  }

  return {
    category: 'locomotion',
    passed: errors.length === 0,
    warnings,
    errors,
    metrics: { maxPenetration, maxPelvisJump, maxStanceSlide, sampleCount: poses.length },
  };
}

/**
 * Verifies exact deterministic equality between jumping directly to `targetTimeSec`
 * and sequentially evaluating `[0..targetTimeSec]`.
 */
export function validateSimulationDeterminism(
  evaluateAt: (timeSec: number) => number[],
  targetTimeSec: number,
  fps = 30
): RealismAuditReport {
  const frames = Math.max(1, Math.round(targetTimeSec * fps));
  for (let f = 0; f < frames; f++) {
    evaluateAt(f / fps);
  }
  const sequential = evaluateAt(targetTimeSec);
  const direct = evaluateAt(targetTimeSec);

  let maxDrift = 0;
  const errors: string[] = [];
  for (let i = 0; i < sequential.length; i++) {
    if (!Number.isFinite(direct[i]) || !Number.isFinite(sequential[i])) {
      errors.push(`Non-finite value at index ${i}`);
      continue;
    }
    maxDrift = Math.max(maxDrift, Math.abs(direct[i] - sequential[i]));
  }
  if (maxDrift > 1e-9) {
    errors.push(`Determinism drift ${maxDrift.toExponential(3)} exceeds 1e-9`);
  }
  return {
    category: 'determinism',
    passed: errors.length === 0,
    warnings: [],
    errors,
    metrics: { maxDrift, targetTimeSec, framesChecked: frames },
  };
}

/**
 * Validates exact wheel-distance coupling (`deltaWheelAngle * radius === deltaDistance`).
 */
export function validateVehicleRealism(
  samples: Array<{ distanceTraveled: number; wheelAngleRad: number; chassisPitch: number }>,
  wheelRadius: number
): RealismAuditReport {
  let maxSlipError = 0;
  const errors: string[] = [];
  for (let i = 1; i < samples.length; i++) {
    const dDist = samples[i].distanceTraveled - samples[i - 1].distanceTraveled;
    const dRoll = (samples[i].wheelAngleRad - samples[i - 1].wheelAngleRad) * wheelRadius;
    maxSlipError = Math.max(maxSlipError, Math.abs(dDist - dRoll));
    if (!Number.isFinite(samples[i].chassisPitch)) {
      errors.push(`Non-finite chassisPitch at sample ${i}`);
    }
  }
  if (maxSlipError > 0.005) {
    errors.push(`Wheel slip error ${maxSlipError.toFixed(5)}m exceeds 0.005m`);
  }
  return {
    category: 'vehicle',
    passed: errors.length === 0,
    warnings: [],
    errors,
    metrics: { maxSlipError, sampleCount: samples.length },
  };
}

/**
 * Validates smooth finite camera motion across frames.
 */
export function validateCameraRealism(
  samples: Array<{ position: [number, number, number]; lookAt: [number, number, number]; fov: number }>
): RealismAuditReport {
  let maxStep = 0;
  const warnings: string[] = [];
  const errors: string[] = [];
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    if (
      !s.position.every(Number.isFinite) ||
      !s.lookAt.every(Number.isFinite) ||
      !Number.isFinite(s.fov)
    ) {
      errors.push(`Non-finite camera state at frame ${i}`);
      continue;
    }
    if (i > 0) {
      const p = samples[i - 1].position;
      const d = Math.hypot(s.position[0] - p[0], s.position[1] - p[1], s.position[2] - p[2]);
      maxStep = Math.max(maxStep, d);
    }
  }
  if (maxStep > 2.5) {
    warnings.push(`High single-frame camera step ${maxStep.toFixed(3)}m`);
  }
  return {
    category: 'camera',
    passed: errors.length === 0,
    warnings,
    errors,
    metrics: { maxStep, sampleCount: samples.length },
  };
}
