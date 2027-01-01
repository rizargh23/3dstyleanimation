import type { EmotionId } from '../../Core/contracts/facial';

/**
 * Canonical Apple ARKit-52 blendshape dictionary keys (`R-FAC-02`).
 * Exact order and naming preserved for Live Link / glTF interop.
 */
export const ARKIT_52_NAMES = [
  'eyeBlinkLeft',
  'eyeLookDownLeft',
  'eyeLookInLeft',
  'eyeLookOutLeft',
  'eyeLookUpLeft',
  'eyeSquintLeft',
  'eyeWideLeft',
  'eyeBlinkRight',
  'eyeLookDownRight',
  'eyeLookInRight',
  'eyeLookOutRight',
  'eyeLookUpRight',
  'eyeSquintRight',
  'eyeWideRight',
  'jawForward',
  'jawLeft',
  'jawRight',
  'jawOpen',
  'mouthClose',
  'mouthFunnel',
  'mouthPucker',
  'mouthLeft',
  'mouthRight',
  'mouthSmileLeft',
  'mouthSmileRight',
  'mouthFrownLeft',
  'mouthFrownRight',
  'mouthDimpleLeft',
  'mouthDimpleRight',
  'mouthStretchLeft',
  'mouthStretchRight',
  'mouthRollLower',
  'mouthRollUpper',
  'mouthShrugLower',
  'mouthShrugUpper',
  'mouthPressLeft',
  'mouthPressRight',
  'mouthLowerDownLeft',
  'mouthLowerDownRight',
  'mouthUpperUpLeft',
  'mouthUpperUpRight',
  'browDownLeft',
  'browDownRight',
  'browInnerUp',
  'browOuterUpLeft',
  'browOuterUpRight',
  'cheekPuff',
  'cheekSquintLeft',
  'cheekSquintRight',
  'noseSneerLeft',
  'noseSneerRight',
  'tongueOut',
] as const;

export type ArkitBlendShapeName = (typeof ARKIT_52_NAMES)[number];

export interface EmotionRecipe {
  morphs: Partial<Record<ArkitBlendShapeName, number>>;
  headPitchBiasRad: number;
  headTiltBiasRad: number;
  gazePitchBiasRad: number;
  gazeYawBiasRad: number;
  pupilDilation: number;
  defaultAsymmetry: number;
}

/**
 * All 17 canonical FACS-derived emotion recipes (`R-FAC-04`).
 * Every key is strictly validated against `ARKIT_52_NAMES`.
 */
export const EMOTION_AU_RECIPES: Readonly<Record<EmotionId, EmotionRecipe>> = Object.freeze({
  neutral: {
    morphs: {},
    headPitchBiasRad: 0,
    headTiltBiasRad: 0,
    gazePitchBiasRad: 0,
    gazeYawBiasRad: 0,
    pupilDilation: 0.45,
    defaultAsymmetry: 0.02,
  },
  happy: {
    morphs: {
      cheekSquintLeft: 0.72,
      cheekSquintRight: 0.72,
      eyeSquintLeft: 0.42,
      eyeSquintRight: 0.42,
      mouthSmileLeft: 0.85,
      mouthSmileRight: 0.85,
      jawOpen: 0.14,
      mouthUpperUpLeft: 0.2,
      mouthUpperUpRight: 0.2,
    },
    headPitchBiasRad: -0.05,
    headTiltBiasRad: 0.04,
    gazePitchBiasRad: 0.02,
    gazeYawBiasRad: 0,
    pupilDilation: 0.58,
    defaultAsymmetry: 0.03,
  },
  sad: {
    morphs: {
      browInnerUp: 0.78,
      browDownLeft: 0.36,
      browDownRight: 0.36,
      mouthFrownLeft: 0.72,
      mouthFrownRight: 0.72,
      mouthShrugLower: 0.35,
      eyeBlinkLeft: 0.24,
      eyeBlinkRight: 0.24,
    },
    headPitchBiasRad: 0.12,
    headTiltBiasRad: -0.05,
    gazePitchBiasRad: -0.14,
    gazeYawBiasRad: 0,
    pupilDilation: 0.4,
    defaultAsymmetry: 0.03,
  },
  angry: {
    morphs: {
      browDownLeft: 0.92,
      browDownRight: 0.92,
      eyeSquintLeft: 0.65,
      eyeSquintRight: 0.65,
      eyeWideLeft: 0.22,
      eyeWideRight: 0.22,
      noseSneerLeft: 0.42,
      noseSneerRight: 0.42,
      mouthPressLeft: 0.7,
      mouthPressRight: 0.7,
      jawForward: 0.22,
      mouthFrownLeft: 0.38,
      mouthFrownRight: 0.38,
    },
    headPitchBiasRad: 0.08,
    headTiltBiasRad: 0,
    gazePitchBiasRad: 0.04,
    gazeYawBiasRad: 0,
    pupilDilation: 0.35,
    defaultAsymmetry: 0.04,
  },
  fearful: {
    morphs: {
      browInnerUp: 0.82,
      browOuterUpLeft: 0.62,
      browOuterUpRight: 0.62,
      browDownLeft: 0.32,
      browDownRight: 0.32,
      eyeWideLeft: 0.86,
      eyeWideRight: 0.86,
      mouthStretchLeft: 0.74,
      mouthStretchRight: 0.74,
      jawOpen: 0.36,
    },
    headPitchBiasRad: -0.08,
    headTiltBiasRad: -0.03,
    gazePitchBiasRad: 0.04,
    gazeYawBiasRad: 0,
    pupilDilation: 0.78,
    defaultAsymmetry: 0.04,
  },
  surprised: {
    morphs: {
      browInnerUp: 0.88,
      browOuterUpLeft: 0.88,
      browOuterUpRight: 0.88,
      eyeWideLeft: 0.92,
      eyeWideRight: 0.92,
      jawOpen: 0.62,
      mouthFunnel: 0.28,
    },
    headPitchBiasRad: -0.07,
    headTiltBiasRad: 0,
    gazePitchBiasRad: 0.03,
    gazeYawBiasRad: 0,
    pupilDilation: 0.68,
    defaultAsymmetry: 0.02,
  },
  disgusted: {
    morphs: {
      noseSneerLeft: 0.86,
      noseSneerRight: 0.86,
      mouthUpperUpLeft: 0.72,
      mouthUpperUpRight: 0.72,
      mouthFrownLeft: 0.35,
      mouthFrownRight: 0.35,
      mouthShrugLower: 0.44,
      eyeSquintLeft: 0.32,
      eyeSquintRight: 0.32,
    },
    headPitchBiasRad: -0.06,
    headTiltBiasRad: 0.08,
    gazePitchBiasRad: -0.03,
    gazeYawBiasRad: 0.08,
    pupilDilation: 0.36,
    defaultAsymmetry: 0.08,
  },
  curious: {
    morphs: {
      browInnerUp: 0.34,
      browOuterUpRight: 0.58,
      browOuterUpLeft: 0.18,
      mouthPucker: 0.14,
      eyeWideLeft: 0.15,
      eyeWideRight: 0.2,
    },
    headPitchBiasRad: -0.02,
    headTiltBiasRad: 0.14,
    gazePitchBiasRad: 0.02,
    gazeYawBiasRad: 0,
    pupilDilation: 0.56,
    defaultAsymmetry: 0.1,
  },
  confused: {
    morphs: {
      browDownLeft: 0.58,
      browInnerUp: 0.36,
      browOuterUpRight: 0.48,
      eyeSquintLeft: 0.38,
      eyeSquintRight: 0.22,
      mouthFrownLeft: 0.22,
      mouthFrownRight: 0.22,
      mouthLeft: 0.24,
    },
    headPitchBiasRad: 0.02,
    headTiltBiasRad: -0.12,
    gazePitchBiasRad: 0,
    gazeYawBiasRad: -0.06,
    pupilDilation: 0.48,
    defaultAsymmetry: 0.1,
  },
  suspicious: {
    morphs: {
      browDownLeft: 0.48,
      browDownRight: 0.56,
      eyeSquintLeft: 0.72,
      eyeSquintRight: 0.72,
      mouthDimpleRight: 0.44,
      mouthPressLeft: 0.32,
      mouthPressRight: 0.32,
    },
    headPitchBiasRad: 0.06,
    headTiltBiasRad: -0.04,
    gazePitchBiasRad: 0.02,
    gazeYawBiasRad: 0.18,
    pupilDilation: 0.38,
    defaultAsymmetry: 0.09,
  },
  proud: {
    morphs: {
      mouthSmileLeft: 0.44,
      mouthSmileRight: 0.44,
      cheekSquintLeft: 0.22,
      cheekSquintRight: 0.22,
      mouthShrugLower: 0.28,
      mouthPressLeft: 0.18,
      mouthPressRight: 0.18,
    },
    headPitchBiasRad: -0.11,
    headTiltBiasRad: 0,
    gazePitchBiasRad: -0.04,
    gazeYawBiasRad: 0,
    pupilDilation: 0.48,
    defaultAsymmetry: 0.04,
  },
  embarrassed: {
    morphs: {
      mouthSmileLeft: 0.34,
      mouthSmileRight: 0.28,
      mouthPressLeft: 0.34,
      mouthPressRight: 0.34,
      mouthFrownLeft: 0.18,
      mouthFrownRight: 0.18,
      eyeBlinkLeft: 0.26,
      eyeBlinkRight: 0.26,
    },
    headPitchBiasRad: 0.16,
    headTiltBiasRad: 0.09,
    gazePitchBiasRad: -0.18,
    gazeYawBiasRad: 0.2,
    pupilDilation: 0.52,
    defaultAsymmetry: 0.07,
  },
  relieved: {
    morphs: {
      browInnerUp: 0.32,
      mouthSmileLeft: 0.48,
      mouthSmileRight: 0.48,
      eyeBlinkLeft: 0.35,
      eyeBlinkRight: 0.35,
      mouthFunnel: 0.16,
    },
    headPitchBiasRad: -0.04,
    headTiltBiasRad: 0.05,
    gazePitchBiasRad: -0.05,
    gazeYawBiasRad: 0,
    pupilDilation: 0.46,
    defaultAsymmetry: 0.03,
  },
  frustrated: {
    morphs: {
      browDownLeft: 0.78,
      browDownRight: 0.78,
      eyeSquintLeft: 0.55,
      eyeSquintRight: 0.55,
      mouthUpperUpLeft: 0.3,
      mouthUpperUpRight: 0.3,
      mouthPressLeft: 0.58,
      mouthPressRight: 0.58,
      mouthShrugLower: 0.48,
    },
    headPitchBiasRad: 0.05,
    headTiltBiasRad: -0.06,
    gazePitchBiasRad: 0.08,
    gazeYawBiasRad: 0,
    pupilDilation: 0.38,
    defaultAsymmetry: 0.05,
  },
  determined: {
    morphs: {
      browDownLeft: 0.66,
      browDownRight: 0.66,
      eyeSquintLeft: 0.46,
      eyeSquintRight: 0.46,
      mouthPressLeft: 0.6,
      mouthPressRight: 0.6,
      mouthShrugLower: 0.42,
      mouthRollLower: 0.16,
    },
    headPitchBiasRad: 0.06,
    headTiltBiasRad: 0,
    gazePitchBiasRad: 0.02,
    gazeYawBiasRad: 0,
    pupilDilation: 0.42,
    defaultAsymmetry: 0.04,
  },
  exhausted: {
    morphs: {
      eyeBlinkLeft: 0.48,
      eyeBlinkRight: 0.48,
      browInnerUp: 0.28,
      mouthFrownLeft: 0.32,
      mouthFrownRight: 0.32,
      jawOpen: 0.26,
    },
    headPitchBiasRad: 0.18,
    headTiltBiasRad: -0.08,
    gazePitchBiasRad: -0.16,
    gazeYawBiasRad: 0,
    pupilDilation: 0.36,
    defaultAsymmetry: 0.06,
  },
  shocked: {
    morphs: {
      browInnerUp: 1.0,
      browOuterUpLeft: 1.0,
      browOuterUpRight: 1.0,
      eyeWideLeft: 1.0,
      eyeWideRight: 1.0,
      jawOpen: 0.85,
      mouthStretchLeft: 0.32,
      mouthStretchRight: 0.32,
    },
    headPitchBiasRad: -0.1,
    headTiltBiasRad: 0,
    gazePitchBiasRad: 0.02,
    gazeYawBiasRad: 0,
    pupilDilation: 0.85,
    defaultAsymmetry: 0.02,
  },
});

export interface ExpressionCueV6 {
  atSec: number;
  emotion: EmotionId;
  intensity?: number;
  onsetSec?: number;
  holdSec?: number;
  offsetSec?: number;
  asymmetry?: number;
  leftLagSec?: number;
  microExpression?: boolean;
}

export function mapLegacyExpressionToEmotion(legacy: string): EmotionId {
  switch (legacy) {
    case 'calm':
      return 'neutral';
    case 'serious':
    case 'focused':
      return 'determined';
    case 'stern':
      return 'angry';
    case 'concerned':
    case 'somber':
      return 'sad';
    case 'warm-smile':
      return 'happy';
    case 'relieved':
      return 'relieved';
    case 'surprised':
      return 'surprised';
    case 'determined':
      return 'determined';
    default:
      return (legacy in EMOTION_AU_RECIPES ? legacy : 'neutral') as EmotionId;
  }
}

function smoothstep01(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

export function createZeroArkitMorphs(): Record<string, number> {
  const m: Record<string, number> = {};
  for (const name of ARKIT_52_NAMES) {
    m[name] = 0;
  }
  return m;
}

/**
 * Pure full-float-precision FACS morph evaluator (`R-FAC-03`, `R-FAC-10`).
 * Zero quantization (removes V5's 21-step `Math.round(v*20)`), supports asymmetric
 * hemiface onset lag and 40–200 ms micro-expressions.
 */
export function evaluateFacsMorphs(
  baseEmotion: EmotionId,
  baseIntensity: number,
  cues: readonly ExpressionCueV6[],
  timeSec: number
): Record<string, number> {
  const out = createZeroArkitMorphs();
  const baseRecipe = EMOTION_AU_RECIPES[baseEmotion] ?? EMOTION_AU_RECIPES.neutral;
  const clampedBase = Math.max(0, Math.min(1, baseIntensity));

  for (const [key, val] of Object.entries(baseRecipe.morphs)) {
    if (val !== undefined) out[key] = val * clampedBase;
  }

  for (const cue of cues) {
    const recipe = EMOTION_AU_RECIPES[cue.emotion] ?? EMOTION_AU_RECIPES.neutral;
    const isMicro = Boolean(cue.microExpression);
    const onset = Math.max(0.015, isMicro ? Math.min(0.06, cue.onsetSec ?? 0.04) : (cue.onsetSec ?? 0.28));
    const hold = Math.max(0, isMicro ? Math.min(0.09, cue.holdSec ?? 0.06) : (cue.holdSec ?? 1.2));
    const offset = Math.max(0.02, isMicro ? Math.min(0.08, cue.offsetSec ?? 0.05) : (cue.offsetSec ?? 0.35));
    const intensity = Math.max(0, Math.min(1, cue.intensity ?? 1.0));
    const lag = Math.max(0, Math.min(0.08, cue.leftLagSec ?? 0));
    const asym = Math.max(-1, Math.min(1, cue.asymmetry ?? 0));

    const envAt = (t: number): number => {
      if (t < cue.atSec) return 0;
      const dt = t - cue.atSec;
      if (dt < onset) return smoothstep01(dt / onset) * intensity;
      if (dt < onset + hold) return intensity;
      if (dt < onset + hold + offset) return (1 - smoothstep01((dt - onset - hold) / offset)) * intensity;
      return 0;
    };

    const wCenter = envAt(timeSec);
    const wLeft = envAt(timeSec - lag) * Math.max(0, 1 - asym * 0.25);
    const wRight = envAt(timeSec) * Math.max(0, 1 + asym * 0.25);
    if (wCenter <= 0 && wLeft <= 0 && wRight <= 0) continue;

    for (const [key, targetVal] of Object.entries(recipe.morphs)) {
      if (targetVal === undefined) continue;
      const w = key.endsWith('Left') ? wLeft : key.endsWith('Right') ? wRight : wCenter;
      out[key] = Math.max(0, Math.min(1, out[key] * (1 - w) + targetVal * w));
    }
  }

  return out;
}
