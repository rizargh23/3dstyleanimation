import type { CharacterActionType } from '../../schema/rig';
import { analyticSpring, clamp, lerp, smoothstep } from './prng';

export interface CharacterPose {
  rootOffsetY: number;
  /** Lateral weight shift on pelvis/hips during walking & valve/prop effort */
  hipShiftX: number;
  /** Subtle pelvis roll for organic weight transfer */
  hipRoll: number;
  torsoPitch: number;
  torsoYaw: number;
  headPitch: number;
  headYaw: number;
  headRoll: number;
  /** Pupil saccade lead angles (eyes lead head turns by ~4–5 frames) */
  eyeLeadYaw: number;
  eyeLeadPitch: number;
  leftShoulder: [number, number, number];
  leftElbow: number;
  rightShoulder: [number, number, number];
  rightElbow: number;
  leftHip: number;
  leftHipZ: number;
  leftKnee: number;
  rightHip: number;
  rightHipZ: number;
  rightKnee: number;
  cloakSway: number;
  cloakLowerSway: number;
}

/**
 * Reusable deterministic Animation Primitives library v3:
 * - Overlapping action chain: eyes (+0.14s lead) -> head (t) -> torso (-0.08s) -> arms (-0.14s) -> cloak (-0.24s)
 * - Organic weight shift (`hipShiftX`, `hipRoll`), micro-breathing, analytic spring reaction curves
 * - 15 documentary & historical action primitives including `operateValve` and `inspectPanel`
 */
export function computeCharacterPose(
  action: CharacterActionType,
  timeSec: number,
  phaseOffset = 0
): CharacterPose {
  const t = timeSec + phaseOffset;
  const tEye = t + 0.14; // Eyes anticipate head turns
  const tTorso = t - 0.08; // Torso follows head with natural inertia
  const tArm = t - 0.14; // Arms trail torso
  const tCloak = t - 0.24; // Cloak follows body momentum

  const microBreath = Math.sin(t * 1.95) * 0.011;

  const base: CharacterPose = {
    rootOffsetY: microBreath,
    hipShiftX: 0,
    hipRoll: 0,
    torsoPitch: 0.015 + microBreath * 0.8,
    torsoYaw: 0,
    headPitch: 0,
    headYaw: 0,
    headRoll: 0,
    eyeLeadYaw: 0,
    eyeLeadPitch: 0,
    leftShoulder: [0, 0, 0.14],
    leftElbow: -0.18,
    rightShoulder: [0, 0, -0.14],
    rightElbow: -0.18,
    leftHip: 0,
    leftHipZ: 0,
    leftKnee: 0,
    rightHip: 0,
    rightHipZ: 0,
    rightKnee: 0,
    cloakSway: Math.sin(tCloak * 2.1) * 0.04,
    cloakLowerSway: Math.sin(tCloak * 2.1 - 0.65) * 0.06,
  };

  switch (action) {
    case 'idle': {
      const breath = Math.sin(t * 2.05);
      const headScan = Math.sin(t * 0.82) * 0.15;
      const eyeScan = Math.sin(tEye * 0.82) * 0.15;
      return {
        ...base,
        rootOffsetY: breath * 0.014,
        hipShiftX: Math.sin(t * 0.65) * 0.014,
        hipRoll: Math.sin(t * 0.65) * 0.02,
        torsoPitch: 0.02 + Math.sin(tTorso * 2.05) * 0.015,
        headYaw: headScan,
        headPitch: Math.sin(t * 1.05) * 0.038,
        eyeLeadYaw: (eyeScan - headScan) * 2.8,
        leftShoulder: [0.05 + Math.sin(tArm * 2.05) * 0.03, 0, 0.16],
        rightShoulder: [0.05 - Math.sin(tArm * 2.05) * 0.03, 0, -0.16],
        leftElbow: -0.22,
        rightElbow: -0.22,
      };
    }

    case 'walk': {
      const freq = 5.4;
      const stride = Math.sin(t * freq);
      const torsoStride = Math.sin(tTorso * freq);
      const armStride = Math.sin(tArm * freq);
      const liftL = Math.max(0, Math.cos(t * freq));
      const liftR = Math.max(0, -Math.cos(t * freq));
      return {
        ...base,
        rootOffsetY: Math.abs(Math.sin(t * freq)) * 0.052,
        hipShiftX: Math.cos(t * freq) * 0.032,
        hipRoll: stride * 0.048,
        torsoPitch: 0.085,
        torsoYaw: torsoStride * 0.12,
        headYaw: -torsoStride * 0.05 + Math.sin(t * 1.1) * 0.06,
        headPitch: 0.02,
        eyeLeadYaw: (Math.sin(tEye * 1.1) - Math.sin(t * 1.1)) * 0.2,
        leftHip: stride * 0.52,
        leftKnee: liftL * 0.62,
        rightHip: -stride * 0.52,
        rightKnee: liftR * 0.62,
        leftShoulder: [-armStride * 0.46, 0, 0.15],
        leftElbow: -0.35 - Math.max(0, armStride) * 0.28,
        rightShoulder: [armStride * 0.46, 0, -0.15],
        rightElbow: -0.35 - Math.max(0, -armStride) * 0.28,
        cloakSway: 0.14 + Math.sin(tCloak * freq * 2) * 0.06,
        cloakLowerSway: 0.18 + Math.sin(tCloak * freq * 2 - 0.7) * 0.09,
      };
    }

    case 'run': {
      const freq = 9.2;
      const stride = Math.sin(t * freq);
      const armStride = Math.sin(tArm * freq);
      const liftL = Math.max(0, Math.cos(t * freq));
      const liftR = Math.max(0, -Math.cos(t * freq));
      return {
        ...base,
        rootOffsetY: Math.abs(Math.sin(t * freq)) * 0.09,
        hipShiftX: Math.cos(t * freq) * 0.042,
        hipRoll: stride * 0.065,
        torsoPitch: 0.24,
        torsoYaw: Math.sin(tTorso * freq) * 0.18,
        headPitch: -0.08,
        leftHip: stride * 0.85,
        leftKnee: liftL * 1.08,
        rightHip: -stride * 0.85,
        rightKnee: liftR * 1.08,
        leftShoulder: [-armStride * 0.82, 0, 0.2],
        leftElbow: -1.05,
        rightShoulder: [armStride * 0.82, 0, -0.2],
        rightElbow: -1.05,
        cloakSway: 0.32 + Math.sin(tCloak * freq) * 0.12,
        cloakLowerSway: 0.36 + Math.sin(tCloak * freq - 0.8) * 0.14,
      };
    }

    case 'formationMarch': {
      const freq = 4.8;
      const stride = Math.sin(t * freq);
      const liftL = Math.max(0, Math.cos(t * freq));
      const liftR = Math.max(0, -Math.cos(t * freq));
      return {
        ...base,
        rootOffsetY: Math.abs(Math.sin(t * freq)) * 0.045,
        hipShiftX: Math.cos(t * freq) * 0.025,
        hipRoll: stride * 0.036,
        torsoPitch: 0.06,
        torsoYaw: Math.sin(tTorso * freq) * 0.06,
        leftHip: stride * 0.44,
        leftKnee: liftL * 0.48,
        rightHip: -stride * 0.44,
        rightKnee: liftR * 0.48,
        leftShoulder: [-0.45, 0.22, 0.22],
        leftElbow: -0.65,
        rightShoulder: [-0.52 + Math.sin(tArm * freq) * 0.08, -0.06, -0.2],
        rightElbow: -0.74,
        cloakSway: 0.16 + Math.sin(tCloak * freq) * 0.05,
        cloakLowerSway: 0.2 + Math.sin(tCloak * freq - 0.6) * 0.08,
      };
    }

    case 'inspectProp': {
      const check = Math.sin(t * 2.2);
      const nod = Math.sin(t * 1.65);
      return {
        ...base,
        rootOffsetY: Math.sin(t * 2.0) * 0.012,
        hipShiftX: check * 0.015,
        torsoPitch: 0.12,
        torsoYaw: Math.sin(tTorso * 2.2) * 0.14,
        headPitch: 0.24 + nod * 0.06,
        headYaw: check * 0.18,
        eyeLeadYaw: (Math.sin(tEye * 2.2) - check) * 1.6,
        leftShoulder: [-0.72 + Math.sin(tArm * 2.2) * 0.1, 0.32, 0.18],
        leftElbow: -0.92,
        rightShoulder: [-0.84 - Math.sin(tArm * 2.2) * 0.14, -0.18, -0.2],
        rightElbow: -0.78,
        leftHip: 0.08,
        rightHip: -0.1,
        leftKnee: 0.08,
        rightKnee: 0.1,
      };
    }

    case 'operateValve': {
      // Two-handed documentary industrial valve wheel turn with torso torque & hip weight-shift
      const crank = Math.sin(t * 2.8);
      const effort = Math.cos(t * 2.8);
      const crankTorso = Math.sin(tTorso * 2.8);
      return {
        ...base,
        rootOffsetY: -0.04 + Math.abs(effort) * 0.025,
        hipShiftX: crank * 0.045,
        hipRoll: crank * 0.055,
        torsoPitch: 0.2 + effort * 0.04,
        torsoYaw: crankTorso * 0.2,
        headPitch: 0.14,
        headYaw: crank * 0.08,
        eyeLeadPitch: 0.18,
        leftShoulder: [-0.95 - crank * 0.26, 0.24, 0.22 + effort * 0.14],
        leftElbow: -0.55 - effort * 0.2,
        rightShoulder: [-0.95 + crank * 0.26, -0.24, -0.22 + effort * 0.14],
        rightElbow: -0.55 + effort * 0.2,
        leftHip: -0.16,
        leftKnee: 0.24,
        rightHip: 0.14,
        rightKnee: 0.18,
      };
    }

    case 'inspectPanel': {
      // Checking a control panel or clipboard with left hand holding & right hand adjusting/pointing
      const scan = Math.sin(t * 1.9);
      const reach = Math.sin(tArm * 2.4);
      return {
        ...base,
        rootOffsetY: microBreath,
        hipShiftX: scan * 0.018,
        torsoPitch: 0.09,
        torsoYaw: Math.sin(tTorso * 1.9) * 0.1,
        headPitch: 0.18 + Math.sin(t * 1.3) * 0.05,
        headYaw: scan * 0.22,
        eyeLeadYaw: (Math.sin(tEye * 1.9) - scan) * 2.0,
        leftShoulder: [-0.62, 0.24, 0.18],
        leftElbow: -0.92,
        rightShoulder: [-0.78 + reach * 0.14, 0.08, -0.24],
        rightElbow: -0.58 + reach * 0.16,
      };
    }

    case 'assistCarry': {
      const cycle = Math.sin(t * 2.6);
      const heave = Math.max(0, cycle);
      const heaveArm = Math.max(0, Math.sin(tArm * 2.6));
      return {
        ...base,
        rootOffsetY: -0.05 + heave * 0.07,
        hipShiftX: Math.sin(t * 1.3) * 0.025,
        torsoPitch: 0.26 - heave * 0.18,
        torsoYaw: Math.sin(tTorso * 1.3) * 0.12,
        headPitch: 0.12 - heave * 0.2,
        headYaw: Math.sin(t * 1.4) * 0.18,
        leftShoulder: [-0.78 - heaveArm * 0.54, 0.22, 0.2],
        leftElbow: -0.72 + heaveArm * 0.22,
        rightShoulder: [-0.82 - heaveArm * 0.52, -0.22, -0.2],
        rightElbow: -0.72 + heaveArm * 0.22,
        leftHip: -0.22 + heave * 0.16,
        leftKnee: 0.34 - heave * 0.22,
        rightHip: -0.16 + heave * 0.12,
        rightKnee: 0.28 - heave * 0.18,
      };
    }

    case 'twoWayTalk': {
      const cadence = Math.sin(tArm * 3.0);
      const emphasis = Math.max(0, Math.sin(tArm * 1.55));
      const headMove = Math.sin(t * 1.1) * 0.14;
      const eyeMove = Math.sin(tEye * 1.1) * 0.14;
      return {
        ...base,
        rootOffsetY: Math.sin(t * 2.1) * 0.012,
        hipShiftX: Math.sin(t * 0.9) * 0.016,
        torsoPitch: 0.04 + Math.max(0, Math.sin(tTorso * 1.55)) * 0.05,
        torsoYaw: Math.sin(tTorso * 1.2) * 0.11,
        headPitch: Math.sin(t * 2.3) * 0.075,
        headYaw: headMove,
        headRoll: Math.sin(t * 1.45) * 0.05,
        eyeLeadYaw: (eyeMove - headMove) * 2.6,
        rightShoulder: [-0.46 - emphasis * 0.3, 0.12 + cadence * 0.12, -0.34],
        rightElbow: -0.68 + cadence * 0.18,
        leftShoulder: [-0.28 - emphasis * 0.16, 0.16, 0.2],
        leftElbow: -0.58 + cadence * 0.1,
      };
    }

    case 'gesture': {
      const wave = Math.sin(tArm * 2.7);
      return {
        ...base,
        hipShiftX: Math.sin(t * 1.2) * 0.015,
        torsoPitch: 0.06,
        torsoYaw: -0.12 + Math.sin(tTorso * 2.7) * 0.08,
        headYaw: 0.1 + Math.sin(t * 2.7) * 0.09,
        rightShoulder: [-0.78 + wave * 0.2, 0.14, -0.34],
        rightElbow: -0.58 + wave * 0.18,
        leftShoulder: [-0.25, 0.1, 0.18],
        leftElbow: -0.45,
      };
    }

    case 'point': {
      const hold = Math.sin(tArm * 2.0) * 0.06;
      return {
        ...base,
        torsoPitch: 0.08,
        torsoYaw: -0.18,
        headYaw: -0.12,
        headPitch: -0.05,
        rightShoulder: [-1.18 + hold, 0.16, -0.32],
        rightElbow: -0.14,
        leftShoulder: [-0.22, 0.14, 0.2],
        leftElbow: -0.5,
      };
    }

    case 'turn': {
      const s = Math.sin(t * 1.45);
      const sEye = Math.sin(tEye * 1.45);
      const sTorso = Math.sin(tTorso * 1.45);
      return {
        ...base,
        torsoYaw: sTorso * 0.44,
        headYaw: s * 0.64,
        eyeLeadYaw: (sEye - s) * 2.8,
        leftShoulder: [0.1, 0, 0.18],
        rightShoulder: [-0.15, 0, -0.18],
        leftElbow: -0.3,
        rightElbow: -0.35,
      };
    }

    case 'lookAt': {
      return {
        ...base,
        torsoYaw: 0.18,
        headYaw: 0.35 + Math.sin(t * 1.4) * 0.08,
        headPitch: -0.04,
        leftShoulder: [-0.15, 0, 0.18],
        rightShoulder: [-0.25, 0, -0.18],
        leftElbow: -0.35,
        rightElbow: -0.42,
      };
    }

    case 'react': {
      // Smooth analytic spring reaction (overlapping: eye -> head -> torso -> arms)
      const alertEye = analyticSpring(clamp(timeSec / 0.32, 0, 1));
      const alertHead = analyticSpring(clamp((timeSec - 0.06) / 0.42, 0, 1));
      const alertBody = analyticSpring(clamp((timeSec - 0.12) / 0.5, 0, 1));
      return {
        ...base,
        rootOffsetY: -alertBody * 0.035,
        hipShiftX: -alertBody * 0.025,
        torsoPitch: -0.08 * alertBody,
        torsoYaw: 0.22 * alertBody,
        headYaw: 0.42 * alertHead,
        eyeLeadYaw: (alertEye - alertHead) * 0.8,
        leftShoulder: [-0.45 * alertBody, 0.15, 0.26],
        leftElbow: -0.75 * alertBody,
        rightShoulder: [-0.52 * alertBody, 0.1, -0.3],
        rightElbow: -0.78 * alertBody,
      };
    }

    case 'rideMount': {
      const bounce = Math.sin(t * 6.2);
      return {
        ...base,
        rootOffsetY: bounce * 0.035,
        torsoPitch: 0.1 + bounce * 0.025,
        torsoYaw: Math.sin(tTorso * 1.2) * 0.07,
        headYaw: Math.sin(t * 0.9) * 0.15,
        headPitch: -0.02,
        leftHip: -0.78,
        leftHipZ: -0.44,
        leftKnee: 0.72,
        rightHip: -0.78,
        rightHipZ: 0.44,
        rightKnee: 0.72,
        leftShoulder: [-0.68, 0.18, 0.22],
        leftElbow: -0.62,
        rightShoulder: [-0.56 + bounce * 0.05, 0.12, -0.3],
        rightElbow: -0.68,
        cloakSway: 0.16 + Math.sin(tCloak * 6.2) * 0.06,
        cloakLowerSway: 0.12 + Math.sin(tCloak * 6.2 - 0.75) * 0.08,
      };
    }

    // === v3.4 Intimate Documentary & Storytelling Actions ===
    case 'sitIdle': {
      const breath = Math.sin(t * 1.85);
      const listenYaw = Math.sin(t * 0.72) * 0.12;
      const eyeYaw = Math.sin(tEye * 0.72) * 0.12;
      return {
        ...base,
        rootOffsetY: -0.34 + breath * 0.008,
        torsoPitch: 0.05 + breath * 0.012,
        torsoYaw: Math.sin(tTorso * 0.72) * 0.05,
        headPitch: 0.04 + Math.sin(t * 1.1) * 0.03,
        headYaw: listenYaw,
        eyeLeadYaw: (eyeYaw - listenYaw) * 2.4,
        leftHip: -1.42,
        leftHipZ: -0.08,
        leftKnee: 1.44,
        rightHip: -1.42,
        rightHipZ: 0.08,
        rightKnee: 1.44,
        leftShoulder: [-0.36, 0.14, 0.16],
        leftElbow: -0.72,
        rightShoulder: [-0.36, -0.14, -0.16],
        rightElbow: -0.72,
        cloakSway: 0.04,
        cloakLowerSway: 0.08,
      };
    }

    case 'sitWrite': {
      // Seated at desk/table writing a letter, manuscript, or treaty with subtle pen cadence
      const stroke = Math.sin(tArm * 5.6);
      const lineSweep = Math.sin(t * 1.35);
      const lineSweepEye = Math.sin(tEye * 1.35);
      return {
        ...base,
        rootOffsetY: -0.34 + microBreath * 0.6,
        torsoPitch: 0.22 + Math.sin(tTorso * 1.35) * 0.02,
        torsoYaw: -0.06 + lineSweep * 0.04,
        headPitch: 0.34 + Math.sin(t * 1.8) * 0.025,
        headYaw: -0.04 + lineSweep * 0.11,
        eyeLeadYaw: (lineSweepEye - lineSweep) * 2.2,
        eyeLeadPitch: 0.22,
        leftHip: -1.42,
        leftHipZ: -0.08,
        leftKnee: 1.44,
        rightHip: -1.42,
        rightHipZ: 0.08,
        rightKnee: 1.44,
        // Left hand steadying paper on desk
        leftShoulder: [-0.74, 0.24, 0.16],
        leftElbow: -0.78,
        // Right hand writing across the page
        rightShoulder: [-0.78 + stroke * 0.045, -0.18 + lineSweep * 0.12, -0.16],
        rightElbow: -0.86 + stroke * 0.08,
        cloakSway: 0.06,
        cloakLowerSway: 0.1,
      };
    }

    case 'readDocument': {
      // Holding and reading a scroll, letter, or archival sheet with eye scan across lines
      const lineScan = Math.sin(t * 1.65);
      const lineScanEye = Math.sin(tEye * 1.65);
      return {
        ...base,
        rootOffsetY: microBreath,
        torsoPitch: 0.09,
        torsoYaw: Math.sin(tTorso * 0.8) * 0.04,
        headPitch: 0.32 + Math.sin(t * 1.1) * 0.03,
        headYaw: lineScan * 0.13,
        eyeLeadYaw: (lineScanEye - lineScan) * 2.5,
        eyeLeadPitch: 0.24,
        leftShoulder: [-0.72, 0.28, 0.18],
        leftElbow: -0.96,
        rightShoulder: [-0.72, -0.28, -0.18],
        rightElbow: -0.96,
      };
    }

    case 'handOverProp': {
      // Smooth deterministic offer/receive gesture reaching forward toward another character
      const offer = analyticSpring(clamp(timeSec / 0.65, 0, 1));
      const settle = Math.sin(t * 1.9) * 0.025;
      return {
        ...base,
        rootOffsetY: microBreath - offer * 0.015,
        torsoPitch: 0.05 + offer * 0.12,
        torsoYaw: -offer * 0.06,
        headPitch: 0.04 + offer * 0.06,
        headYaw: offer * 0.05,
        leftShoulder: [-0.25 - offer * 0.56, 0.2 * offer, 0.18],
        leftElbow: -0.35 - offer * 0.26,
        rightShoulder: [-0.3 - offer * 0.64 + settle, -0.16 * offer, -0.18],
        rightElbow: -0.35 - offer * 0.22,
      };
    }

    case 'somberPause': {
      // Restrained emotional beat: slow look-away & downward settle (effective for both faceless & facial)
      const turnProgress = smoothstep(clamp(timeSec / 0.85, 0, 1));
      const eyeProgress = smoothstep(clamp((timeSec + 0.14) / 0.85, 0, 1));
      const breath = Math.sin(t * 1.45);
      return {
        ...base,
        rootOffsetY: breath * 0.008 - turnProgress * 0.012,
        torsoPitch: 0.03 + turnProgress * 0.07,
        torsoYaw: turnProgress * 0.12,
        headPitch: 0.05 + turnProgress * 0.2,
        headYaw: turnProgress * 0.44,
        headRoll: turnProgress * 0.06,
        eyeLeadYaw: (eyeProgress - turnProgress) * 1.8 + turnProgress * 0.25,
        eyeLeadPitch: turnProgress * 0.18,
        leftShoulder: [0.04 + turnProgress * 0.06, 0, 0.14],
        leftElbow: -0.24,
        rightShoulder: [0.04 + turnProgress * 0.06, 0, -0.14],
        rightElbow: -0.24,
      };
    }

    default:
      return base;
  }
}

export function blendPoses(
  poseA: CharacterPose,
  poseB: CharacterPose,
  weight: number
): CharacterPose {
  const w = smoothstep(weight);
  if (w <= 0) return poseA;
  if (w >= 1) return poseB;
  return {
    rootOffsetY: lerp(poseA.rootOffsetY, poseB.rootOffsetY, w),
    hipShiftX: lerp(poseA.hipShiftX, poseB.hipShiftX, w),
    hipRoll: lerp(poseA.hipRoll, poseB.hipRoll, w),
    torsoPitch: lerp(poseA.torsoPitch, poseB.torsoPitch, w),
    torsoYaw: lerp(poseA.torsoYaw, poseB.torsoYaw, w),
    headPitch: lerp(poseA.headPitch, poseB.headPitch, w),
    headYaw: lerp(poseA.headYaw, poseB.headYaw, w),
    headRoll: lerp(poseA.headRoll, poseB.headRoll, w),
    eyeLeadYaw: lerp(poseA.eyeLeadYaw, poseB.eyeLeadYaw, w),
    eyeLeadPitch: lerp(poseA.eyeLeadPitch, poseB.eyeLeadPitch, w),
    leftShoulder: [
      lerp(poseA.leftShoulder[0], poseB.leftShoulder[0], w),
      lerp(poseA.leftShoulder[1], poseB.leftShoulder[1], w),
      lerp(poseA.leftShoulder[2], poseB.leftShoulder[2], w),
    ],
    leftElbow: lerp(poseA.leftElbow, poseB.leftElbow, w),
    rightShoulder: [
      lerp(poseA.rightShoulder[0], poseB.rightShoulder[0], w),
      lerp(poseA.rightShoulder[1], poseB.rightShoulder[1], w),
      lerp(poseA.rightShoulder[2], poseB.rightShoulder[2], w),
    ],
    rightElbow: lerp(poseA.rightElbow, poseB.rightElbow, w),
    leftHip: lerp(poseA.leftHip, poseB.leftHip, w),
    leftHipZ: lerp(poseA.leftHipZ, poseB.leftHipZ, w),
    leftKnee: lerp(poseA.leftKnee, poseB.leftKnee, w),
    rightHip: lerp(poseA.rightHip, poseB.rightHip, w),
    rightHipZ: lerp(poseA.rightHipZ, poseB.rightHipZ, w),
    rightKnee: lerp(poseA.rightKnee, poseB.rightKnee, w),
    cloakSway: lerp(poseA.cloakSway, poseB.cloakSway, w),
    cloakLowerSway: lerp(poseA.cloakLowerSway, poseB.cloakLowerSway, w),
  };
}

export function layerPoses(
  lowerBody: CharacterPose,
  upperBody: CharacterPose
): CharacterPose {
  return {
    ...lowerBody,
    torsoPitch: (lowerBody.torsoPitch + upperBody.torsoPitch) * 0.55,
    torsoYaw: lowerBody.torsoYaw * 0.4 + upperBody.torsoYaw * 0.6,
    headPitch: upperBody.headPitch,
    headYaw: upperBody.headYaw,
    headRoll: upperBody.headRoll,
    eyeLeadYaw: upperBody.eyeLeadYaw,
    eyeLeadPitch: upperBody.eyeLeadPitch,
    leftShoulder: upperBody.leftShoulder,
    leftElbow: upperBody.leftElbow,
    rightShoulder: upperBody.rightShoulder,
    rightElbow: upperBody.rightElbow,
  };
}

export function computeFootSyncedTime(
  action: CharacterActionType,
  distanceTraveled: number | undefined,
  fallbackTimeSec: number
): number {
  if (distanceTraveled === undefined || distanceTraveled <= 0.0001) {
    return fallbackTimeSec;
  }
  if (action === 'walk') {
    return (distanceTraveled / 1.35) * ((Math.PI * 2) / 5.4);
  }
  if (action === 'formationMarch') {
    return (distanceTraveled / 1.25) * ((Math.PI * 2) / 4.8);
  }
  if (action === 'run') {
    return (distanceTraveled / 2.2) * ((Math.PI * 2) / 9.2);
  }
  return fallbackTimeSec;
}

export function computeLookAtAngles(
  charPos: [number, number, number],
  charRotY: number,
  targetPos: [number, number, number]
): { headYaw: number; headPitch: number; torsoYaw: number } {
  const dx = targetPos[0] - charPos[0];
  const dy = targetPos[1] - (charPos[1] + 1.58);
  const dz = targetPos[2] - charPos[2];
  const horiz = Math.max(0.001, Math.hypot(dx, dz));

  const worldYaw = Math.atan2(dx, dz);
  let relYaw = worldYaw - charRotY;
  while (relYaw > Math.PI) relYaw -= Math.PI * 2;
  while (relYaw < -Math.PI) relYaw += Math.PI * 2;

  const clampedYaw = clamp(relYaw, -1.05, 1.05);
  const rawPitch = -Math.atan2(dy, horiz);
  const clampedPitch = clamp(rawPitch, -0.45, 0.45);

  return {
    torsoYaw: clampedYaw * 0.28,
    headYaw: clampedYaw * 0.72,
    headPitch: clampedPitch,
  };
}
