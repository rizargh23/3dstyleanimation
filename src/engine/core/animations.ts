import type { ActionTrackClip, CharacterActionType } from '../../schema/rig';
import { analyticSpring, clamp, lerp, noise1D, smoothstep } from './prng';

export interface CharacterPose {
  rootOffsetY: number;
  /** Lateral weight shift on pelvis/hips during walking & valve/prop effort */
  hipShiftX: number;
  /** Subtle pelvis roll for organic weight transfer */
  hipRoll: number;
  /** v3.5 Independent lower-torso / pelvis yaw for natural spine counter-rotation */
  lowerTorsoYaw: number;
  /** v3.5 Subtle chest/shoulder elevation for breathing, cold hunch, or exertion */
  shoulderLift: number;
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
  /** v3.5 Left ankle pitch (negative = dorsiflexion/heel-strike, positive = plantarflexion/toe-off) */
  leftAnkle: number;
  rightHip: number;
  rightHipZ: number;
  rightKnee: number;
  /** v3.5 Right ankle pitch (negative = dorsiflexion/heel-strike, positive = plantarflexion/toe-off) */
  rightAnkle: number;
  cloakSway: number;
  cloakLowerSway: number;
}

/**
 * Deterministic multi-harmonic micro-tremor / cold shiver / wind buffet oscillation.
 * 100% pure from `timeSec` — fully deterministic across parallel frame renders.
 */
export function microVibration(timeSec: number, freq = 18, amp = 0.015): number {
  const wave =
    Math.sin(timeSec * freq) * 0.58 +
    Math.sin(timeSec * freq * 1.73 + 1.1) * 0.27 +
    noise1D(timeSec * (freq * 0.35), 7919) * 0.15;
  return wave * amp;
}

/**
 * Reusable deterministic Animation Primitives library v3.5:
 * - Overlapping action chain: eyes (+0.14s lead) -> head (t) -> torso (-0.08s) -> arms (-0.14s) -> cloak (-0.24s)
 * - Organic joint articulation: ankle heel-strike/toe-off, pelvis-to-chest counter-twist (`lowerTorsoYaw` vs `torsoYaw`),
 *   chest breathing (`shoulderLift`), and optional environmental `windStrength` response
 * - 31 documentary, expedition, military, vehicle & historical action primitives
 */
export function computeCharacterPose(
  action: CharacterActionType,
  timeSec: number,
  phaseOffset = 0,
  windStrength = 0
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
    lowerTorsoYaw: 0,
    shoulderLift: 0,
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
    leftAnkle: 0,
    rightHip: 0,
    rightHipZ: 0,
    rightKnee: 0,
    rightAnkle: 0,
    cloakSway: Math.sin(tCloak * 2.1) * 0.04,
    cloakLowerSway: Math.sin(tCloak * 2.1 - 0.65) * 0.06,
  };

  let pose: CharacterPose = base;

  switch (action) {
    case 'idle': {
      const breath = Math.sin(t * 2.05);
      const weightWave = Math.sin(t * 0.65);
      const headScan = Math.sin(t * 0.82) * 0.14;
      const eyeScan = Math.sin(tEye * 0.82) * 0.14;
      pose = {
        ...base,
        rootOffsetY: breath * 0.012,
        hipShiftX: weightWave * 0.015,
        hipRoll: weightWave * 0.022,
        lowerTorsoYaw: weightWave * 0.024,
        shoulderLift: breath * 0.011,
        torsoPitch: 0.02 + Math.sin(tTorso * 2.05) * 0.014,
        torsoYaw: -weightWave * 0.018,
        headYaw: headScan,
        headPitch: Math.sin(t * 1.05) * 0.036,
        eyeLeadYaw: (eyeScan - headScan) * 2.8,
        leftShoulder: [0.04 + Math.sin(tArm * 2.05) * 0.028, 0, 0.15 + breath * 0.01],
        rightShoulder: [0.04 - Math.sin(tArm * 2.05) * 0.028, 0, -0.15 - breath * 0.01],
        leftElbow: -0.22 - breath * 0.02,
        rightElbow: -0.22 - breath * 0.02,
        leftAnkle: -weightWave * 0.015,
        rightAnkle: weightWave * 0.015,
      };
      break;
    }

    case 'walk': {
      const freq = 5.4;
      const phase = t * freq;
      const stride = Math.sin(phase);
      const torsoStride = Math.sin(tTorso * freq);
      const armStride = Math.sin(tArm * freq);
      // Smooth swing-phase knee flexion + slight cushioned stance bend
      const swingL = Math.max(0, Math.cos(phase - 0.28));
      const swingR = Math.max(0, -Math.cos(phase - 0.28));
      const kneeL = swingL * swingL * 0.72 + Math.max(0, -Math.cos(phase)) * 0.09;
      const kneeR = swingR * swingR * 0.72 + Math.max(0, Math.cos(phase)) * 0.09;
      // Natural heel-strike dorsiflexion (negative) when forward & toe-off plantarflexion (positive) when trailing
      const ankleL = -stride * 0.22 + Math.max(0, -stride) * 0.08 - swingL * 0.09;
      const ankleR = stride * 0.22 + Math.max(0, stride) * 0.08 - swingR * 0.09;
      const bob = Math.abs(Math.sin(phase));
      pose = {
        ...base,
        rootOffsetY: bob * 0.048 - 0.012,
        hipShiftX: Math.cos(phase) * 0.03,
        hipRoll: -stride * 0.046,
        lowerTorsoYaw: stride * 0.1,
        shoulderLift: bob * 0.011,
        torsoPitch: 0.08 + Math.sin(tTorso * freq * 2) * 0.012,
        torsoYaw: -torsoStride * 0.13,
        headYaw: torsoStride * 0.045 + Math.sin(t * 1.1) * 0.055,
        headPitch: 0.02,
        eyeLeadYaw: (Math.sin(tEye * 1.1) - Math.sin(t * 1.1)) * 0.2,
        leftHip: -stride * 0.5,
        leftKnee: kneeL,
        leftAnkle: ankleL,
        rightHip: stride * 0.5,
        rightKnee: kneeR,
        rightAnkle: ankleR,
        leftShoulder: [armStride * 0.44, 0, 0.15],
        leftElbow: -0.32 - Math.max(0, -armStride) * 0.3,
        rightShoulder: [-armStride * 0.44, 0, -0.15],
        rightElbow: -0.32 - Math.max(0, armStride) * 0.3,
        cloakSway: 0.14 + Math.sin(tCloak * freq * 2) * 0.055,
        cloakLowerSway: 0.18 + Math.sin(tCloak * freq * 2 - 0.7) * 0.085,
      };
      break;
    }

    case 'run': {
      const freq = 9.2;
      const phase = t * freq;
      const stride = Math.sin(phase);
      const torsoStride = Math.sin(tTorso * freq);
      const armStride = Math.sin(tArm * freq);
      const swingL = Math.max(0, Math.cos(phase - 0.32));
      const swingR = Math.max(0, -Math.cos(phase - 0.32));
      const bob = Math.abs(Math.sin(phase));
      pose = {
        ...base,
        rootOffsetY: bob * 0.085 - 0.02,
        hipShiftX: Math.cos(phase) * 0.038,
        hipRoll: -stride * 0.062,
        lowerTorsoYaw: stride * 0.15,
        shoulderLift: bob * 0.018,
        torsoPitch: 0.24 + Math.sin(tTorso * freq * 2) * 0.02,
        torsoYaw: -torsoStride * 0.2,
        headPitch: -0.07,
        headYaw: torsoStride * 0.06,
        leftHip: -stride * 0.84,
        leftKnee: swingL * 1.12 + 0.12,
        leftAnkle: -stride * 0.24 + Math.max(0, -stride) * 0.18,
        rightHip: stride * 0.84,
        rightKnee: swingR * 1.12 + 0.12,
        rightAnkle: stride * 0.24 + Math.max(0, stride) * 0.18,
        leftShoulder: [armStride * 0.82, 0, 0.2],
        leftElbow: -1.08 - Math.max(0, -armStride) * 0.18,
        rightShoulder: [-armStride * 0.82, 0, -0.2],
        rightElbow: -1.08 - Math.max(0, armStride) * 0.18,
        cloakSway: 0.32 + Math.sin(tCloak * freq) * 0.12,
        cloakLowerSway: 0.36 + Math.sin(tCloak * freq - 0.8) * 0.14,
      };
      break;
    }

    case 'formationMarch': {
      const freq = 4.8;
      const phase = t * freq;
      const stride = Math.sin(phase);
      const torsoStride = Math.sin(tTorso * freq);
      const swingL = Math.max(0, Math.cos(phase - 0.24));
      const swingR = Math.max(0, -Math.cos(phase - 0.24));
      pose = {
        ...base,
        rootOffsetY: Math.abs(Math.sin(phase)) * 0.042 - 0.008,
        hipShiftX: Math.cos(phase) * 0.022,
        hipRoll: -stride * 0.032,
        lowerTorsoYaw: stride * 0.065,
        shoulderLift: Math.abs(Math.sin(phase)) * 0.008,
        torsoPitch: 0.055,
        torsoYaw: -torsoStride * 0.055,
        leftHip: -stride * 0.44,
        leftKnee: swingL * 0.52,
        leftAnkle: -stride * 0.18 + Math.max(0, -stride) * 0.06,
        rightHip: stride * 0.44,
        rightKnee: swingR * 0.52,
        rightAnkle: stride * 0.18 + Math.max(0, stride) * 0.06,
        leftShoulder: [-0.45, 0.22, 0.22],
        leftElbow: -0.65,
        rightShoulder: [-0.52 + Math.sin(tArm * freq) * 0.08, -0.06, -0.2],
        rightElbow: -0.74,
        cloakSway: 0.16 + Math.sin(tCloak * freq) * 0.05,
        cloakLowerSway: 0.2 + Math.sin(tCloak * freq - 0.6) * 0.08,
      };
      break;
    }

    case 'inspectProp': {
      const check = Math.sin(t * 2.2);
      const nod = Math.sin(t * 1.65);
      pose = {
        ...base,
        rootOffsetY: Math.sin(t * 2.0) * 0.012,
        hipShiftX: check * 0.015,
        lowerTorsoYaw: check * 0.04,
        shoulderLift: Math.sin(t * 2.0) * 0.008,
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
        leftAnkle: -0.04,
        rightAnkle: 0.04,
      };
      break;
    }

    case 'operateValve': {
      // Two-handed documentary industrial valve wheel turn with torso torque & hip weight-shift
      const crank = Math.sin(t * 2.8);
      const effort = Math.cos(t * 2.8);
      const crankTorso = Math.sin(tTorso * 2.8);
      pose = {
        ...base,
        rootOffsetY: -0.045 + Math.abs(effort) * 0.024,
        hipShiftX: crank * 0.046,
        hipRoll: crank * 0.055,
        lowerTorsoYaw: crank * 0.09,
        shoulderLift: 0.022 + Math.max(0, effort) * 0.018,
        torsoPitch: 0.21 + effort * 0.042,
        torsoYaw: crankTorso * 0.22,
        headPitch: 0.14,
        headYaw: crank * 0.08,
        eyeLeadPitch: 0.18,
        leftShoulder: [-0.95 - crank * 0.26, 0.24, 0.22 + effort * 0.14],
        leftElbow: -0.55 - effort * 0.2,
        rightShoulder: [-0.95 + crank * 0.26, -0.24, -0.22 + effort * 0.14],
        rightElbow: -0.55 + effort * 0.2,
        leftHip: -0.18,
        leftKnee: 0.26,
        leftAnkle: -0.12,
        rightHip: 0.15,
        rightKnee: 0.19,
        rightAnkle: 0.1,
      };
      break;
    }

    case 'inspectPanel': {
      // Checking a control panel or clipboard with left hand holding & right hand adjusting/pointing
      const scan = Math.sin(t * 1.9);
      const reach = Math.sin(tArm * 2.4);
      pose = {
        ...base,
        rootOffsetY: microBreath,
        hipShiftX: scan * 0.018,
        lowerTorsoYaw: scan * 0.035,
        shoulderLift: Math.sin(t * 1.95) * 0.008,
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
      break;
    }

    case 'assistCarry': {
      const cycle = Math.sin(t * 2.6);
      const heave = Math.max(0, cycle);
      const heaveArm = Math.max(0, Math.sin(tArm * 2.6));
      pose = {
        ...base,
        rootOffsetY: -0.05 + heave * 0.07,
        hipShiftX: Math.sin(t * 1.3) * 0.025,
        lowerTorsoYaw: Math.sin(t * 1.3) * 0.05,
        shoulderLift: 0.018 + heave * 0.02,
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
        leftAnkle: -0.1 + heave * 0.06,
        rightHip: -0.16 + heave * 0.12,
        rightKnee: 0.28 - heave * 0.18,
        rightAnkle: -0.08 + heave * 0.05,
      };
      break;
    }

    case 'twoWayTalk': {
      const cadence = Math.sin(tArm * 2.9);
      const counterCadence = Math.sin(tArm * 2.9 + 1.35);
      const emphasis = Math.max(0, Math.sin(tArm * 1.55));
      const headMove = Math.sin(t * 1.1) * 0.13;
      const eyeMove = Math.sin(tEye * 1.1) * 0.13;
      const breath = Math.sin(t * 2.1);
      pose = {
        ...base,
        rootOffsetY: breath * 0.011,
        hipShiftX: Math.sin(t * 0.9) * 0.018,
        hipRoll: Math.sin(t * 0.9) * 0.02,
        lowerTorsoYaw: Math.sin(t * 0.9) * 0.035,
        shoulderLift: breath * 0.01 + emphasis * 0.008,
        torsoPitch: 0.04 + Math.max(0, Math.sin(tTorso * 1.55)) * 0.045,
        torsoYaw: Math.sin(tTorso * 1.2) * 0.11,
        headPitch: Math.sin(t * 2.2) * 0.07,
        headYaw: headMove,
        headRoll: Math.sin(t * 1.45) * 0.05,
        eyeLeadYaw: (eyeMove - headMove) * 2.6,
        rightShoulder: [-0.46 - emphasis * 0.28, 0.12 + cadence * 0.12, -0.32],
        rightElbow: -0.68 + cadence * 0.2,
        leftShoulder: [-0.3 - emphasis * 0.15 + counterCadence * 0.08, 0.16, 0.2],
        leftElbow: -0.58 + counterCadence * 0.14,
      };
      break;
    }

    case 'gesture': {
      const wave = Math.sin(tArm * 2.7);
      pose = {
        ...base,
        hipShiftX: Math.sin(t * 1.2) * 0.015,
        lowerTorsoYaw: -0.04 + Math.sin(t * 1.2) * 0.03,
        shoulderLift: Math.sin(t * 2.0) * 0.009,
        torsoPitch: 0.06,
        torsoYaw: -0.12 + Math.sin(tTorso * 2.7) * 0.08,
        headYaw: 0.1 + Math.sin(t * 2.7) * 0.09,
        rightShoulder: [-0.78 + wave * 0.2, 0.14, -0.34],
        rightElbow: -0.58 + wave * 0.18,
        leftShoulder: [-0.25, 0.1, 0.18],
        leftElbow: -0.45,
      };
      break;
    }

    case 'point': {
      const hold = Math.sin(tArm * 2.0) * 0.06;
      pose = {
        ...base,
        lowerTorsoYaw: -0.06,
        torsoPitch: 0.08,
        torsoYaw: -0.18,
        headYaw: -0.12,
        headPitch: -0.05,
        rightShoulder: [-1.18 + hold, 0.16, -0.32],
        rightElbow: -0.14,
        leftShoulder: [-0.22, 0.14, 0.2],
        leftElbow: -0.5,
      };
      break;
    }

    case 'turn': {
      const s = Math.sin(t * 1.45);
      const sEye = Math.sin(tEye * 1.45);
      const sTorso = Math.sin(tTorso * 1.45);
      pose = {
        ...base,
        lowerTorsoYaw: sTorso * 0.18,
        torsoYaw: sTorso * 0.44,
        headYaw: s * 0.64,
        eyeLeadYaw: (sEye - s) * 2.8,
        leftShoulder: [0.1, 0, 0.18],
        rightShoulder: [-0.15, 0, -0.18],
        leftElbow: -0.3,
        rightElbow: -0.35,
      };
      break;
    }

    case 'lookAt': {
      pose = {
        ...base,
        lowerTorsoYaw: 0.06,
        torsoYaw: 0.18,
        headYaw: 0.35 + Math.sin(t * 1.4) * 0.08,
        headPitch: -0.04,
        leftShoulder: [-0.15, 0, 0.18],
        rightShoulder: [-0.25, 0, -0.18],
        leftElbow: -0.35,
        rightElbow: -0.42,
      };
      break;
    }

    case 'react': {
      // Smooth analytic spring reaction (overlapping: eye -> head -> torso -> arms)
      const alertEye = analyticSpring(clamp(timeSec / 0.32, 0, 1));
      const alertHead = analyticSpring(clamp((timeSec - 0.06) / 0.42, 0, 1));
      const alertBody = analyticSpring(clamp((timeSec - 0.12) / 0.5, 0, 1));
      pose = {
        ...base,
        rootOffsetY: -alertBody * 0.035,
        hipShiftX: -alertBody * 0.025,
        lowerTorsoYaw: 0.08 * alertBody,
        shoulderLift: 0.028 * alertBody,
        torsoPitch: -0.08 * alertBody,
        torsoYaw: 0.22 * alertBody,
        headYaw: 0.42 * alertHead,
        eyeLeadYaw: (alertEye - alertHead) * 0.8,
        leftShoulder: [-0.45 * alertBody, 0.15, 0.26],
        leftElbow: -0.75 * alertBody,
        rightShoulder: [-0.52 * alertBody, 0.1, -0.3],
        rightElbow: -0.78 * alertBody,
      };
      break;
    }

    case 'rideMount': {
      const bounce = Math.sin(t * 6.2);
      pose = {
        ...base,
        rootOffsetY: bounce * 0.035,
        shoulderLift: bounce * 0.012,
        torsoPitch: 0.1 + bounce * 0.025,
        torsoYaw: Math.sin(tTorso * 1.2) * 0.07,
        headYaw: Math.sin(t * 0.9) * 0.15,
        headPitch: -0.02,
        leftHip: -0.78,
        leftHipZ: -0.44,
        leftKnee: 0.72,
        leftAnkle: -0.14,
        rightHip: -0.78,
        rightHipZ: 0.44,
        rightKnee: 0.72,
        rightAnkle: -0.14,
        leftShoulder: [-0.68, 0.18, 0.22],
        leftElbow: -0.62,
        rightShoulder: [-0.56 + bounce * 0.05, 0.12, -0.3],
        rightElbow: -0.68,
        cloakSway: 0.16 + Math.sin(tCloak * 6.2) * 0.06,
        cloakLowerSway: 0.12 + Math.sin(tCloak * 6.2 - 0.75) * 0.08,
      };
      break;
    }

    // === v3.4 Intimate Documentary & Storytelling Actions ===
    case 'sitIdle': {
      const breath = Math.sin(t * 1.85);
      const listenYaw = Math.sin(t * 0.72) * 0.12;
      const eyeYaw = Math.sin(tEye * 0.72) * 0.12;
      pose = {
        ...base,
        rootOffsetY: -0.34 + breath * 0.008,
        shoulderLift: breath * 0.009,
        torsoPitch: 0.05 + breath * 0.012,
        torsoYaw: Math.sin(tTorso * 0.72) * 0.05,
        headPitch: 0.04 + Math.sin(t * 1.1) * 0.03,
        headYaw: listenYaw,
        eyeLeadYaw: (eyeYaw - listenYaw) * 2.4,
        leftHip: -1.42,
        leftHipZ: -0.08,
        leftKnee: 1.44,
        leftAnkle: -0.02,
        rightHip: -1.42,
        rightHipZ: 0.08,
        rightKnee: 1.44,
        rightAnkle: -0.02,
        leftShoulder: [-0.36, 0.14, 0.16],
        leftElbow: -0.72,
        rightShoulder: [-0.36, -0.14, -0.16],
        rightElbow: -0.72,
        cloakSway: 0.04,
        cloakLowerSway: 0.08,
      };
      break;
    }

    case 'sitWrite': {
      // Seated at desk/table writing a letter, manuscript, or treaty with smooth pen cadence
      const stroke = Math.sin(tArm * 5.6);
      const strokeSub = Math.cos(tArm * 2.8);
      const lineSweep = Math.sin(t * 1.35);
      const lineSweepEye = Math.sin(tEye * 1.35);
      pose = {
        ...base,
        rootOffsetY: -0.34 + microBreath * 0.6,
        shoulderLift: Math.sin(t * 1.9) * 0.008,
        torsoPitch: 0.22 + Math.sin(tTorso * 1.35) * 0.02,
        torsoYaw: -0.06 + lineSweep * 0.045,
        headPitch: 0.34 + Math.sin(t * 1.8) * 0.024,
        headYaw: -0.04 + lineSweep * 0.11,
        eyeLeadYaw: (lineSweepEye - lineSweep) * 2.2,
        eyeLeadPitch: 0.22,
        leftHip: -1.42,
        leftHipZ: -0.08,
        leftKnee: 1.44,
        leftAnkle: -0.02,
        rightHip: -1.42,
        rightHipZ: 0.08,
        rightKnee: 1.44,
        rightAnkle: -0.02,
        // Left hand steadying paper on desk
        leftShoulder: [-0.74, 0.24, 0.16],
        leftElbow: -0.78,
        // Right hand writing fluidly across the page
        rightShoulder: [-0.78 + stroke * 0.042 + strokeSub * 0.018, -0.18 + lineSweep * 0.12, -0.16],
        rightElbow: -0.86 + stroke * 0.075,
        cloakSway: 0.06,
        cloakLowerSway: 0.1,
      };
      break;
    }

    case 'readDocument': {
      // Holding and reading a scroll, letter, or archival sheet with eye scan across lines
      const lineScan = Math.sin(t * 1.65);
      const lineScanEye = Math.sin(tEye * 1.65);
      pose = {
        ...base,
        rootOffsetY: microBreath,
        shoulderLift: Math.sin(t * 1.8) * 0.007,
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
      break;
    }

    case 'handOverProp': {
      // Smooth deterministic offer/receive gesture reaching forward toward another character
      const offer = analyticSpring(clamp(timeSec / 0.65, 0, 1));
      const settle = Math.sin(t * 1.9) * 0.025;
      pose = {
        ...base,
        rootOffsetY: microBreath - offer * 0.015,
        lowerTorsoYaw: -offer * 0.03,
        torsoPitch: 0.05 + offer * 0.12,
        torsoYaw: -offer * 0.06,
        headPitch: 0.04 + offer * 0.06,
        headYaw: offer * 0.05,
        leftShoulder: [-0.25 - offer * 0.56, 0.2 * offer, 0.18],
        leftElbow: -0.35 - offer * 0.26,
        rightShoulder: [-0.3 - offer * 0.64 + settle, -0.16 * offer, -0.18],
        rightElbow: -0.35 - offer * 0.22,
      };
      break;
    }

    case 'somberPause': {
      // Restrained emotional beat: slow look-away & downward settle (effective for both faceless & facial)
      const turnProgress = smoothstep(clamp(timeSec / 0.85, 0, 1));
      const eyeProgress = smoothstep(clamp((timeSec + 0.14) / 0.85, 0, 1));
      const breath = Math.sin(t * 1.45);
      pose = {
        ...base,
        rootOffsetY: breath * 0.008 - turnProgress * 0.012,
        shoulderLift: breath * 0.008 - turnProgress * 0.006,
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
      break;
    }

    // === v3.5 Expedition, Military & Documentary Storytelling Actions ===
    case 'climbSlope': {
      // Steep alpine / terrain ascent: leaning uphill, alternating trekking pole / ice-axe plants & high knee drive
      const freq = 3.8;
      const phase = t * freq;
      const stride = Math.sin(phase);
      const torsoStride = Math.sin(tTorso * freq);
      const armStride = Math.sin(tArm * freq);
      const liftL = Math.max(0, Math.cos(phase - 0.18));
      const liftR = Math.max(0, -Math.cos(phase - 0.18));
      const exertion = Math.abs(Math.sin(phase));
      pose = {
        ...base,
        rootOffsetY: -0.055 + exertion * 0.065,
        hipShiftX: Math.cos(phase) * 0.042,
        hipRoll: -stride * 0.068,
        lowerTorsoYaw: stride * 0.13,
        shoulderLift: 0.016 + exertion * 0.022,
        torsoPitch: 0.34 + Math.sin(tTorso * freq * 2) * 0.03,
        torsoYaw: -torsoStride * 0.16,
        headPitch: -0.14 + Math.sin(t * freq * 2) * 0.025,
        headYaw: torsoStride * 0.06,
        eyeLeadPitch: -0.08,
        // High alternating uphill steps
        leftHip: -0.34 - stride * 0.44,
        leftKnee: 0.24 + liftL * 0.72,
        leftAnkle: -0.16 - stride * 0.12 + Math.max(0, -stride) * 0.26,
        rightHip: -0.34 + stride * 0.44,
        rightKnee: 0.24 + liftR * 0.72,
        rightAnkle: -0.16 + stride * 0.12 + Math.max(0, stride) * 0.26,
        // Alternating pole/ice-axe forward reach and push-down
        leftShoulder: [-0.62 + armStride * 0.48, 0.12, 0.22],
        leftElbow: -0.58 - Math.max(0, -armStride) * 0.34,
        rightShoulder: [-0.62 - armStride * 0.48, -0.12, -0.22],
        rightElbow: -0.58 - Math.max(0, armStride) * 0.34,
        cloakSway: 0.18 + Math.sin(tCloak * freq) * 0.08,
        cloakLowerSway: 0.24 + Math.sin(tCloak * freq - 0.6) * 0.1,
      };
      break;
    }

    case 'braceWind': {
      // Leaning firmly into gale/blizzard, right arm raised shielding eyes, cold shiver micro-tremor
      const gust = Math.sin(t * 2.4) * 0.5 + 0.5;
      const shiver = microVibration(t, 20, 0.018);
      pose = {
        ...base,
        rootOffsetY: -0.055 + gust * 0.015,
        hipShiftX: -0.025 + shiver * 0.4,
        hipRoll: 0.035,
        lowerTorsoYaw: -0.14,
        shoulderLift: 0.046 + gust * 0.014,
        torsoPitch: 0.31 + gust * 0.05 + shiver * 0.5,
        torsoYaw: -0.18 + shiver * 0.6,
        headPitch: 0.14 + gust * 0.04,
        headYaw: 0.16 + shiver,
        headRoll: -0.1 + shiver * 0.8,
        eyeLeadYaw: -0.12,
        leftHip: -0.26,
        leftHipZ: -0.06,
        leftKnee: 0.3,
        leftAnkle: -0.14,
        rightHip: 0.24,
        rightHipZ: 0.06,
        rightKnee: 0.2,
        rightAnkle: 0.12,
        // Left arm braced low across chest/pole for stability
        leftShoulder: [-0.52 + shiver, 0.28, 0.24],
        leftElbow: -0.92,
        // Right forearm raised diagonally to shield face from wind/snow
        rightShoulder: [-1.26 + gust * 0.08 + shiver, 0.36, -0.32],
        rightElbow: -1.42,
        cloakSway: 0.44 + gust * 0.18 + shiver * 2.2,
        cloakLowerSway: 0.56 + gust * 0.24 + shiver * 3.0,
      };
      break;
    }

    case 'radioCall': {
      // Holding field radio handset near chin/ear, attentive head tilt & subtle listening scan
      const listenScan = Math.sin(t * 1.15) * 0.11;
      const eyeScan = Math.sin(tEye * 1.15) * 0.11;
      const breath = Math.sin(t * 2.0);
      pose = {
        ...base,
        rootOffsetY: breath * 0.01,
        hipShiftX: Math.sin(t * 0.8) * 0.012,
        lowerTorsoYaw: 0.04,
        shoulderLift: 0.014 + breath * 0.008,
        torsoPitch: 0.06,
        torsoYaw: 0.08 + Math.sin(tTorso * 1.15) * 0.04,
        headPitch: 0.08 + Math.sin(t * 1.9) * 0.025,
        headYaw: -0.08 + listenScan,
        headRoll: -0.13,
        eyeLeadYaw: (eyeScan - listenScan) * 2.4,
        leftHip: -0.06,
        leftKnee: 0.06,
        rightHip: 0.06,
        rightKnee: 0.04,
        // Left arm steadying belt/harness or resting ready
        leftShoulder: [-0.28, 0.16, 0.18],
        leftElbow: -0.68,
        // Right hand holding radio handset up by jawline
        rightShoulder: [-1.14 + breath * 0.02, 0.26, -0.22],
        rightElbow: -1.56,
      };
      break;
    }

    case 'salute': {
      // Crisp military salute with analytic spring snap to attention
      const snap = analyticSpring(clamp(timeSec / 0.36, 0, 1), 7.2, 5.0);
      const breath = Math.sin(t * 1.8) * 0.005;
      pose = {
        ...base,
        rootOffsetY: breath,
        hipShiftX: 0,
        hipRoll: 0,
        lowerTorsoYaw: 0,
        shoulderLift: 0.012 * snap + breath,
        torsoPitch: -0.02 * snap,
        torsoYaw: 0,
        headPitch: -0.02 * snap,
        headYaw: 0,
        headRoll: 0,
        leftHip: 0,
        leftHipZ: 0.03 * snap,
        leftKnee: 0,
        leftAnkle: 0,
        rightHip: 0,
        rightHipZ: -0.03 * snap,
        rightKnee: 0,
        rightAnkle: 0,
        // Left arm crisp at side
        leftShoulder: [0.02, 0, 0.09],
        leftElbow: -0.1,
        // Right arm crisp salute to right temple/brow
        rightShoulder: [-1.46 * snap, -0.14 * snap, -0.14 - 0.42 * snap],
        rightElbow: -0.18 - 1.48 * snap,
      };
      break;
    }

    case 'briefingGesture': {
      // Calm, composed two-hand documentary briefing / presentation posture
      const primary = Math.sin(tArm * 2.15);
      const secondary = Math.cos(tArm * 1.45);
      const headTurn = Math.sin(t * 0.95) * 0.16;
      const eyeTurn = Math.sin(tEye * 0.95) * 0.16;
      const breath = Math.sin(t * 1.9);
      pose = {
        ...base,
        rootOffsetY: breath * 0.01,
        hipShiftX: Math.sin(t * 0.75) * 0.016,
        hipRoll: Math.sin(t * 0.75) * 0.018,
        lowerTorsoYaw: Math.sin(t * 0.75) * 0.04,
        shoulderLift: breath * 0.01,
        torsoPitch: 0.035 + Math.max(0, secondary) * 0.025,
        torsoYaw: Math.sin(tTorso * 0.95) * 0.1,
        headPitch: 0.02 + Math.sin(t * 1.8) * 0.045,
        headYaw: headTurn,
        headRoll: Math.sin(t * 1.1) * 0.035,
        eyeLeadYaw: (eyeTurn - headTurn) * 2.6,
        // Both hands open & balanced in calm documentary cadence
        leftShoulder: [-0.46 + primary * 0.14, 0.18 + secondary * 0.1, 0.24],
        leftElbow: -0.78 + primary * 0.16,
        rightShoulder: [-0.52 - primary * 0.16, -0.18 + secondary * 0.1, -0.26],
        rightElbow: -0.74 - primary * 0.18,
      };
      break;
    }

    case 'huddleCold': {
      // Shoulders hunched high, arms tucked close across torso, subtle cold shiver
      const shiver = microVibration(t, 22, 0.022);
      const breath = Math.sin(t * 2.6);
      pose = {
        ...base,
        rootOffsetY: -0.04 + breath * 0.009,
        hipShiftX: shiver * 0.35,
        hipRoll: shiver * 0.5,
        lowerTorsoYaw: 0,
        shoulderLift: 0.062 + breath * 0.01,
        torsoPitch: 0.21 + shiver * 0.4,
        torsoYaw: shiver * 0.65,
        headPitch: 0.24 + breath * 0.02,
        headYaw: Math.sin(t * 0.7) * 0.06 + shiver * 0.9,
        headRoll: 0.05 + shiver * 0.7,
        leftHip: -0.12,
        leftHipZ: 0.05,
        leftKnee: 0.18,
        leftAnkle: -0.05,
        rightHip: -0.1,
        rightHipZ: -0.05,
        rightKnee: 0.16,
        rightAnkle: -0.04,
        // Arms pulled tightly inward for warmth
        leftShoulder: [-0.72 + shiver, 0.48, 0.16],
        leftElbow: -1.42,
        rightShoulder: [-0.74 - shiver, -0.48, -0.16],
        rightElbow: -1.42,
        cloakSway: 0.08 + Math.abs(shiver) * 2.0,
        cloakLowerSway: 0.12 + Math.abs(shiver) * 2.4,
      };
      break;
    }

    // === v4.0 Vehicle, Transition & Group Interaction Actions ===
    case 'standUp': {
      // Smooth analytical rise from seated crouch (rootOffsetY -0.34 -> 0, forward lean anticipation)
      const u = clamp(timeSec / 0.72, 0, 1);
      const rise = smoothstep(u);
      const leanArc = Math.sin(u * Math.PI);
      const breath = Math.sin(t * 1.95);
      pose = {
        ...base,
        rootOffsetY: lerp(-0.34, breath * 0.011, rise) - leanArc * 0.035,
        hipShiftX: leanArc * 0.014,
        hipRoll: 0,
        lowerTorsoYaw: 0,
        shoulderLift: leanArc * 0.018 + breath * 0.008 * rise,
        torsoPitch: lerp(0.06, 0.02, rise) + leanArc * 0.34,
        torsoYaw: 0,
        headPitch: lerp(0.06, 0, rise) - leanArc * 0.1,
        headYaw: Math.sin(t * 0.9) * 0.05 * rise,
        leftHip: lerp(-1.42, 0, rise),
        leftHipZ: lerp(-0.08, 0, rise),
        leftKnee: lerp(1.44, 0, rise),
        leftAnkle: lerp(-0.02, 0, rise) - leanArc * 0.12,
        rightHip: lerp(-1.42, 0, rise),
        rightHipZ: lerp(0.08, 0, rise),
        rightKnee: lerp(1.44, 0, rise),
        rightAnkle: lerp(-0.02, 0, rise) - leanArc * 0.12,
        leftShoulder: [
          lerp(-0.36, 0.04, rise) + leanArc * 0.28,
          lerp(0.14, 0, rise),
          lerp(0.16, 0.15, rise),
        ],
        leftElbow: lerp(-0.72, -0.22, rise) - leanArc * 0.16,
        rightShoulder: [
          lerp(-0.36, 0.04, rise) + leanArc * 0.28,
          lerp(-0.14, 0, rise),
          lerp(-0.16, -0.15, rise),
        ],
        rightElbow: lerp(-0.72, -0.22, rise) - leanArc * 0.16,
        cloakSway: lerp(0.04, 0.08, rise) + leanArc * 0.1,
        cloakLowerSway: lerp(0.08, 0.1, rise) + leanArc * 0.14,
      };
      break;
    }

    case 'sitDown': {
      // Inverse smooth transition standing -> seated with forward counterbalance lean
      const u = clamp(timeSec / 0.75, 0, 1);
      const sit = smoothstep(u);
      const leanArc = Math.sin(u * Math.PI);
      const breath = Math.sin(t * 1.85);
      pose = {
        ...base,
        rootOffsetY: lerp(breath * 0.011, -0.34 + breath * 0.008, sit) - leanArc * 0.028,
        hipShiftX: -leanArc * 0.012,
        shoulderLift: leanArc * 0.012 + breath * 0.009 * sit,
        torsoPitch: lerp(0.02, 0.05 + breath * 0.012, sit) + leanArc * 0.3,
        headPitch: lerp(0, 0.04, sit) + leanArc * 0.08,
        headYaw: Math.sin(t * 0.75) * 0.06,
        leftHip: lerp(0, -1.42, sit),
        leftHipZ: lerp(0, -0.08, sit),
        leftKnee: lerp(0, 1.44, sit),
        leftAnkle: lerp(0, -0.02, sit) - leanArc * 0.08,
        rightHip: lerp(0, -1.42, sit),
        rightHipZ: lerp(0, 0.08, sit),
        rightKnee: lerp(0, 1.44, sit),
        rightAnkle: lerp(0, -0.02, sit) - leanArc * 0.08,
        leftShoulder: [
          lerp(0.04, -0.36, sit) - leanArc * 0.24,
          lerp(0, 0.14, sit),
          lerp(0.15, 0.16, sit),
        ],
        leftElbow: lerp(-0.22, -0.72, sit) - leanArc * 0.12,
        rightShoulder: [
          lerp(0.04, -0.36, sit) - leanArc * 0.24,
          lerp(0, -0.14, sit),
          lerp(-0.15, -0.16, sit),
        ],
        rightElbow: lerp(-0.22, -0.72, sit) - leanArc * 0.12,
        cloakSway: lerp(0.06, 0.04, sit) + leanArc * 0.06,
        cloakLowerSway: lerp(0.09, 0.08, sit) + leanArc * 0.09,
      };
      break;
    }

    case 'enterVehicle': {
      // Step-up & reach-in boarding arc (reach door -> high step-up -> duck inward -> settle)
      const u = clamp(timeSec / 0.9, 0, 1);
      const stepPhase = smoothstep(clamp(u / 0.52, 0, 1));
      const settlePhase = smoothstep(clamp((u - 0.52) / 0.48, 0, 1));
      const stepArc = Math.sin(clamp(u / 0.65, 0, 1) * Math.PI);
      const duckArc = Math.sin(clamp((u - 0.25) / 0.6, 0, 1) * Math.PI);
      pose = {
        ...base,
        rootOffsetY: lerp(stepArc * 0.14, -0.24, settlePhase) - duckArc * 0.04,
        hipShiftX: stepArc * 0.06,
        hipRoll: -stepArc * 0.06,
        lowerTorsoYaw: lerp(0.18 * stepPhase, 0.05, settlePhase),
        shoulderLift: duckArc * 0.02,
        torsoPitch: 0.06 + duckArc * 0.36 + settlePhase * 0.04,
        torsoYaw: lerp(0.24 * stepPhase, 0, settlePhase),
        headPitch: duckArc * 0.28,
        headYaw: lerp(0.16 * stepPhase, 0, settlePhase),
        // Right leg lifts high over sill first, then both settle seated
        leftHip: lerp(-0.18 * stepPhase, -1.28, settlePhase),
        leftHipZ: lerp(-0.04, -0.08, settlePhase),
        leftKnee: lerp(0.24 * stepPhase, 1.32, settlePhase),
        leftAnkle: lerp(-0.06, -0.02, settlePhase),
        rightHip: lerp(-0.78 * stepArc, -1.28, settlePhase),
        rightHipZ: lerp(0.12 * stepArc, 0.08, settlePhase),
        rightKnee: lerp(1.02 * stepArc, 1.32, settlePhase),
        rightAnkle: lerp(-0.16 * stepArc, -0.02, settlePhase),
        // Right hand reaches forward for grab-handle/frame; left steadies frame
        leftShoulder: [
          lerp(-0.42 * stepArc, -0.42, settlePhase),
          0.16 * stepPhase,
          0.18,
        ],
        leftElbow: lerp(-0.62, -0.78, settlePhase),
        rightShoulder: [
          lerp(-0.98 * stepArc, -0.42, settlePhase),
          -0.14 * stepPhase,
          -0.22,
        ],
        rightElbow: lerp(-0.55 - 0.2 * stepArc, -0.78, settlePhase),
        cloakSway: 0.1 + stepArc * 0.14,
        cloakLowerSway: 0.14 + stepArc * 0.18,
      };
      break;
    }

    case 'exitVehicle': {
      // Step-down dismount with duck clearance and soft knee-absorb landing
      const u = clamp(timeSec / 0.9, 0, 1);
      const duckArc = Math.sin(clamp(u / 0.58, 0, 1) * Math.PI);
      const standPhase = smoothstep(clamp((u - 0.3) / 0.55, 0, 1));
      const absorb = Math.sin(clamp((u - 0.56) / 0.44, 0, 1) * Math.PI);
      const swingOut = Math.sin(clamp((u - 0.12) / 0.48, 0, 1) * Math.PI);
      pose = {
        ...base,
        rootOffsetY: lerp(-0.26, 0, standPhase) - absorb * 0.085,
        hipShiftX: swingOut * 0.055,
        hipRoll: swingOut * 0.05,
        lowerTorsoYaw: lerp(0.14 * duckArc, 0, standPhase),
        shoulderLift: duckArc * 0.015,
        torsoPitch: lerp(0.12, 0.02, standPhase) + duckArc * 0.28 + absorb * 0.12,
        torsoYaw: lerp(0.2 * duckArc, 0, standPhase),
        headPitch: duckArc * 0.22 - absorb * 0.05,
        headYaw: lerp(-0.14 * duckArc, 0, standPhase),
        leftHip: lerp(-1.26, 0, standPhase) - absorb * 0.22,
        leftHipZ: lerp(-0.08, 0, standPhase),
        leftKnee: lerp(1.3, 0, standPhase) + absorb * 0.42,
        leftAnkle: lerp(-0.02, 0, standPhase) - absorb * 0.14,
        rightHip: lerp(-1.26, 0, standPhase) - swingOut * 0.24 - absorb * 0.22,
        rightHipZ: lerp(0.08, 0, standPhase) + swingOut * 0.16,
        rightKnee: lerp(1.3, 0, standPhase) + absorb * 0.42,
        rightAnkle: lerp(-0.02, 0, standPhase) - absorb * 0.14,
        leftShoulder: [
          lerp(-0.46, 0.04, standPhase) - absorb * 0.12,
          lerp(0.14, 0, standPhase),
          0.2 + absorb * 0.08,
        ],
        leftElbow: lerp(-0.78, -0.22, standPhase) - absorb * 0.15,
        rightShoulder: [
          lerp(-0.84 * duckArc, 0.04, standPhase) - absorb * 0.12,
          lerp(-0.12, 0, standPhase),
          -0.2 - absorb * 0.08,
        ],
        rightElbow: lerp(-0.68, -0.22, standPhase) - absorb * 0.15,
        cloakSway: 0.08 + absorb * 0.16,
        cloakLowerSway: 0.1 + absorb * 0.22,
      };
      break;
    }

    case 'groupInteract': {
      // Natural subtle listening, nodding, responsive lean & calm hand gestures
      const breath = Math.sin(t * 1.9);
      const nod = Math.sin(t * 2.35) * 0.5 + 0.5;
      const nodWindow = smoothstep(clamp(Math.sin(t * 0.65) * 1.8, 0, 1));
      const listenYaw = Math.sin(t * 0.78) * 0.18 + Math.sin(t * 1.62) * 0.05;
      const eyeSweep = Math.sin(tEye * 0.78) * 0.18 + Math.sin(tEye * 1.62) * 0.05;
      const lean = Math.sin(tTorso * 0.72) * 0.04;
      const gestureBeat = Math.max(0, Math.sin(tArm * 1.35));
      const counterBeat = Math.max(0, Math.sin(tArm * 1.35 + 2.1));
      pose = {
        ...base,
        rootOffsetY: breath * 0.011,
        hipShiftX: Math.sin(t * 0.58) * 0.02,
        hipRoll: Math.sin(t * 0.58) * 0.022,
        lowerTorsoYaw: Math.sin(t * 0.58) * 0.04,
        shoulderLift: breath * 0.01 + gestureBeat * 0.006,
        torsoPitch: 0.035 + lean,
        torsoYaw: Math.sin(tTorso * 0.78) * 0.12,
        headPitch: 0.02 + nod * 0.09 * nodWindow,
        headYaw: listenYaw,
        headRoll: Math.sin(t * 1.05) * 0.048,
        eyeLeadYaw: (eyeSweep - listenYaw) * 2.5,
        leftShoulder: [
          -0.22 - counterBeat * 0.22 + Math.sin(tArm * 2.1) * 0.06,
          0.12 + counterBeat * 0.08,
          0.18,
        ],
        leftElbow: -0.44 - counterBeat * 0.28,
        rightShoulder: [
          -0.26 - gestureBeat * 0.28 + Math.cos(tArm * 2.1) * 0.06,
          -0.12 - gestureBeat * 0.08,
          -0.18,
        ],
        rightElbow: -0.46 - gestureBeat * 0.3,
        leftAnkle: -Math.sin(t * 0.58) * 0.015,
        rightAnkle: Math.sin(t * 0.58) * 0.015,
      };
      break;
    }

    default:
      pose = base;
      break;
  }

  // Optional environmental wind response (reactive cloak, slight body lean & flutter)
  const w = clamp(windStrength, 0, 2);
  if (w > 0.001) {
    const windGust =
      w * (0.55 + 0.3 * Math.sin(t * 4.3 + 0.7) + 0.15 * noise1D(t * 2.8, 3109));
    const windFlutter = microVibration(t, 14, 0.042 * w);
    return {
      ...pose,
      torsoPitch: pose.torsoPitch + windGust * 0.042,
      headRoll: pose.headRoll + windFlutter * 0.22,
      cloakSway: pose.cloakSway + windGust * 0.28 + windFlutter * 0.9,
      cloakLowerSway: pose.cloakLowerSway + windGust * 0.38 + windFlutter * 1.35,
    };
  }

  return pose;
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
    lowerTorsoYaw: lerp(poseA.lowerTorsoYaw, poseB.lowerTorsoYaw, w),
    shoulderLift: lerp(poseA.shoulderLift, poseB.shoulderLift, w),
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
    leftAnkle: lerp(poseA.leftAnkle, poseB.leftAnkle, w),
    rightHip: lerp(poseA.rightHip, poseB.rightHip, w),
    rightHipZ: lerp(poseA.rightHipZ, poseB.rightHipZ, w),
    rightKnee: lerp(poseA.rightKnee, poseB.rightKnee, w),
    rightAnkle: lerp(poseA.rightAnkle, poseB.rightAnkle, w),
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
    shoulderLift: upperBody.shoulderLift,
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
  if (action === 'climbSlope') {
    return (distanceTraveled / 0.95) * ((Math.PI * 2) / 3.8);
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

/**
 * Evaluates a timeline of ActionTrackClips deterministically at `timeSec` (v4.0):
 * - Selects the active clip covering `timeSec` (falling back to `fallbackAction`)
 * - Smoothly cross-fades from the previous clip (or fallback) over `blendInSec` (default 0.28s)
 * - Layers optional `upperBodyAction` cleanly on top of the active/previous pose
 */
export function evaluateActionTrack(
  clips: ActionTrackClip[] | undefined,
  fallbackAction: CharacterActionType,
  timeSec: number,
  phaseOffset = 0,
  windStrength = 0
): CharacterPose {
  if (!clips || clips.length === 0) {
    return computeCharacterPose(fallbackAction, timeSec, phaseOffset, windStrength);
  }

  const sorted = [...clips].sort((a, b) => a.startSec - b.startSec);
  let activeIdx = -1;
  for (let i = 0; i < sorted.length; i++) {
    const clip = sorted[i];
    if (timeSec >= clip.startSec && timeSec < clip.endSec) {
      activeIdx = i;
      break;
    }
  }

  if (activeIdx === -1) {
    return computeCharacterPose(fallbackAction, timeSec, phaseOffset, windStrength);
  }

  const active = sorted[activeIdx];
  const localT = Math.max(0, timeSec - active.startSec);
  let activePose = computeCharacterPose(active.action, localT, phaseOffset, windStrength);
  if (active.upperBodyAction) {
    const upper = computeCharacterPose(active.upperBodyAction, localT, phaseOffset, windStrength);
    activePose = layerPoses(activePose, upper);
  }

  const blendIn = active.blendInSec ?? 0.28;
  if (blendIn > 0.001 && localT < blendIn) {
    const prevClip = activeIdx > 0 ? sorted[activeIdx - 1] : undefined;
    const prevAction = prevClip ? prevClip.action : fallbackAction;
    const prevLocalT = prevClip ? Math.max(0, timeSec - prevClip.startSec) : timeSec;
    let prevPose = computeCharacterPose(prevAction, prevLocalT, phaseOffset, windStrength);
    if (prevClip?.upperBodyAction) {
      const prevUpper = computeCharacterPose(
        prevClip.upperBodyAction,
        prevLocalT,
        phaseOffset,
        windStrength
      );
      prevPose = layerPoses(prevPose, prevUpper);
    }
    return blendPoses(prevPose, activePose, localT / blendIn);
  }

  return activePose;
}
