import { CharacterActionType } from '../schema/storyboard';

export interface CharacterPose {
  rootOffsetY: number;
  torsoPitch: number;
  torsoYaw: number;
  headPitch: number;
  headYaw: number;
  headRoll: number;
  leftShoulder: [number, number, number];
  leftElbow: number;
  rightShoulder: [number, number, number];
  rightElbow: number;
  leftHip: number;
  leftKnee: number;
  rightHip: number;
  rightKnee: number;
  cloakSway: number;
}

/**
 * Reusable deterministic Animation Primitives library for Before the Dawn 3D CharacterRig.
 * Strictly driven by elapsed timeSec (from Remotion useCurrentFrame() / fps). Zero side effects.
 */
export function computeCharacterPose(
  action: CharacterActionType,
  timeSec: number,
  phaseOffset = 0
): CharacterPose {
  const t = timeSec + phaseOffset;

  const base: CharacterPose = {
    rootOffsetY: 0,
    torsoPitch: 0,
    torsoYaw: 0,
    headPitch: 0,
    headYaw: 0,
    headRoll: 0,
    leftShoulder: [0, 0, 0.12],
    leftElbow: -0.18,
    rightShoulder: [0, 0, -0.12],
    rightElbow: -0.18,
    leftHip: 0,
    leftKnee: 0,
    rightHip: 0,
    rightKnee: 0,
    cloakSway: Math.sin(t * 2.1) * 0.04,
  };

  switch (action) {
    case 'idle': {
      const breath = Math.sin(t * 2.2);
      return {
        ...base,
        rootOffsetY: breath * 0.014,
        torsoPitch: 0.02 + breath * 0.015,
        headYaw: Math.sin(t * 0.85) * 0.16,
        headPitch: Math.sin(t * 1.1) * 0.04,
        leftShoulder: [0.05 + breath * 0.03, 0, 0.14],
        rightShoulder: [0.05 - breath * 0.03, 0, -0.14],
        leftElbow: -0.22,
        rightElbow: -0.22,
      };
    }

    case 'walk': {
      const freq = 5.4;
      const stride = Math.sin(t * freq);
      const liftL = Math.max(0, Math.cos(t * freq));
      const liftR = Math.max(0, -Math.cos(t * freq));
      return {
        ...base,
        rootOffsetY: Math.abs(Math.sin(t * freq)) * 0.055,
        torsoPitch: 0.08,
        torsoYaw: stride * 0.11,
        headYaw: -stride * 0.05 + Math.sin(t * 1.1) * 0.08,
        headPitch: 0.02,
        leftHip: stride * 0.52,
        leftKnee: liftL * 0.58,
        rightHip: -stride * 0.52,
        rightKnee: liftR * 0.58,
        leftShoulder: [-stride * 0.44, 0, 0.14],
        leftElbow: -0.35 - Math.max(0, stride) * 0.25,
        rightShoulder: [stride * 0.44, 0, -0.14],
        rightElbow: -0.35 - Math.max(0, -stride) * 0.25,
        cloakSway: 0.14 + Math.sin(t * freq * 2) * 0.06,
      };
    }

    case 'run': {
      const freq = 9.2;
      const stride = Math.sin(t * freq);
      const liftL = Math.max(0, Math.cos(t * freq));
      const liftR = Math.max(0, -Math.cos(t * freq));
      return {
        ...base,
        rootOffsetY: Math.abs(Math.sin(t * freq)) * 0.09,
        torsoPitch: 0.24,
        torsoYaw: stride * 0.18,
        headPitch: -0.08,
        leftHip: stride * 0.85,
        leftKnee: liftL * 1.05,
        rightHip: -stride * 0.85,
        rightKnee: liftR * 1.05,
        leftShoulder: [-stride * 0.82, 0, 0.18],
        leftElbow: -1.05,
        rightShoulder: [stride * 0.82, 0, -0.18],
        rightElbow: -1.05,
        cloakSway: 0.34 + Math.sin(t * freq) * 0.12,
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
        torsoPitch: 0.06,
        torsoYaw: stride * 0.06,
        leftHip: stride * 0.44,
        leftKnee: liftL * 0.45,
        rightHip: -stride * 0.44,
        rightKnee: liftR * 0.45,
        // Left holds shield steady forward-left; right holds upright spear
        leftShoulder: [-0.45, 0.22, 0.2],
        leftElbow: -0.65,
        rightShoulder: [-0.55 + stride * 0.08, -0.08, -0.14],
        rightElbow: -0.78,
        cloakSway: 0.16 + Math.sin(t * freq) * 0.05,
      };
    }

    case 'inspectProp': {
      const check = Math.sin(t * 2.3);
      const nod = Math.sin(t * 1.7);
      return {
        ...base,
        rootOffsetY: Math.sin(t * 2.0) * 0.012,
        torsoPitch: 0.12,
        torsoYaw: check * 0.14,
        headPitch: 0.26 + nod * 0.06,
        headYaw: check * 0.18,
        // Both arms raised inspecting spear shaft or shield straps
        leftShoulder: [-0.72 + check * 0.1, 0.32, 0.16],
        leftElbow: -0.92,
        rightShoulder: [-0.88 - check * 0.14, -0.26, -0.12],
        rightElbow: -0.82,
        leftHip: 0.08,
        rightHip: -0.1,
        leftKnee: 0.08,
        rightKnee: 0.1,
      };
    }

    case 'assistCarry': {
      // Cooperative heave/pack motion onto camel saddle
      const cycle = Math.sin(t * 2.6);
      const heave = Math.max(0, cycle);
      return {
        ...base,
        rootOffsetY: -0.05 + heave * 0.07,
        torsoPitch: 0.26 - heave * 0.18,
        torsoYaw: Math.sin(t * 1.3) * 0.12,
        headPitch: 0.12 - heave * 0.2,
        headYaw: Math.sin(t * 1.4) * 0.18,
        leftShoulder: [-0.78 - heave * 0.58, 0.22, 0.18],
        leftElbow: -0.72 + heave * 0.22,
        rightShoulder: [-0.82 - heave * 0.56, -0.22, -0.18],
        rightElbow: -0.72 + heave * 0.22,
        leftHip: -0.22 + heave * 0.16,
        leftKnee: 0.34 - heave * 0.22,
        rightHip: -0.16 + heave * 0.12,
        rightKnee: 0.28 - heave * 0.18,
      };
    }

    case 'twoWayTalk': {
      const cadence = Math.sin(t * 3.1);
      const emphasis = Math.max(0, Math.sin(t * 1.6));
      return {
        ...base,
        rootOffsetY: Math.sin(t * 2.1) * 0.012,
        torsoPitch: 0.04 + emphasis * 0.05,
        torsoYaw: Math.sin(t * 1.2) * 0.12,
        headPitch: Math.sin(t * 2.4) * 0.08,
        headYaw: Math.sin(t * 1.1) * 0.18,
        headRoll: Math.sin(t * 1.5) * 0.05,
        rightShoulder: [-0.55 - emphasis * 0.38, -0.22 + cadence * 0.14, -0.22],
        rightElbow: -0.85 + cadence * 0.22,
        leftShoulder: [-0.28 - emphasis * 0.16, 0.16, 0.18],
        leftElbow: -0.58 + cadence * 0.1,
      };
    }

    case 'gesture': {
      const wave = Math.sin(t * 2.8);
      return {
        ...base,
        torsoPitch: 0.06,
        torsoYaw: -0.12 + wave * 0.08,
        headYaw: 0.1 + wave * 0.1,
        rightShoulder: [-0.85 + wave * 0.22, -0.2, -0.28],
        rightElbow: -0.62 + wave * 0.18,
        leftShoulder: [-0.25, 0.1, 0.16],
        leftElbow: -0.45,
      };
    }

    case 'point': {
      const hold = Math.sin(t * 2.0) * 0.06;
      return {
        ...base,
        torsoPitch: 0.08,
        torsoYaw: -0.18,
        headYaw: -0.12,
        headPitch: -0.05,
        rightShoulder: [-1.32 + hold, -0.14, -0.12],
        rightElbow: -0.12,
        leftShoulder: [-0.22, 0.14, 0.18],
        leftElbow: -0.5,
      };
    }

    case 'turn': {
      const s = Math.sin(t * 1.5);
      return {
        ...base,
        torsoYaw: s * 0.45,
        headYaw: s * 0.65,
        leftShoulder: [0.1, 0, 0.16],
        rightShoulder: [-0.15, 0, -0.16],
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
        leftShoulder: [-0.15, 0, 0.16],
        rightShoulder: [-0.25, 0, -0.16],
        leftElbow: -0.35,
        rightElbow: -0.42,
      };
    }

    case 'react': {
      const alert = Math.min(1, Math.max(0, t * 1.8));
      return {
        ...base,
        rootOffsetY: -alert * 0.03,
        torsoPitch: -0.08 * alert,
        torsoYaw: 0.22 * alert,
        headYaw: 0.42 * alert,
        leftShoulder: [-0.45 * alert, 0.15, 0.25],
        leftElbow: -0.75 * alert,
        rightShoulder: [-0.55 * alert, -0.15, -0.25],
        rightElbow: -0.85 * alert,
      };
    }

    case 'rideMount': {
      // Seated atop trotting horse/camel
      const bounce = Math.sin(t * 6.2);
      return {
        ...base,
        rootOffsetY: bounce * 0.045,
        torsoPitch: 0.12 + bounce * 0.03,
        torsoYaw: Math.sin(t * 1.2) * 0.08,
        headYaw: Math.sin(t * 0.9) * 0.18,
        headPitch: -0.02,
        // Seated legs straddling saddle
        leftHip: -0.95,
        leftKnee: 0.92,
        rightHip: -0.95,
        rightKnee: 0.92,
        // Left hand holds reins, right hand holds spear or gestures
        leftShoulder: [-0.72, 0.22, 0.16],
        leftElbow: -0.68,
        rightShoulder: [-0.62 + bounce * 0.06, -0.16, -0.18],
        rightElbow: -0.75,
        cloakSway: 0.28 + Math.sin(t * 6.2) * 0.1,
      };
    }

    default:
      return base;
  }
}
