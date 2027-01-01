import type { EmotionId, FacialPose } from '../../Core/contracts/facial';
import type { BlinkContextMode } from './eyeBehavior';
import { EMOTION_AU_RECIPES } from './facs';
import { solveFacialPose } from './faceRigSolver';

export interface EmotionalPerformanceOutput {
  emotion: EmotionId;
  face: FacialPose;
  headPitchRad: number;
  headTiltRad: number;
  posturePitchRad: number;
  shoulderTension: number;
  breathRateHz: number;
  gestureEnergy: number;
  blinkMode: BlinkContextMode;
}

const EMOTION_BODY_PROFILE: Readonly<
  Record<
    EmotionId,
    { posture: number; shoulder: number; breathHz: number; gesture: number; blink: BlinkContextMode }
  >
> = Object.freeze({
  neutral: { posture: 0, shoulder: 0.2, breathHz: 0.22, gesture: 0.35, blink: 'primary-gaze' },
  happy: { posture: -0.04, shoulder: 0.12, breathHz: 0.26, gesture: 0.72, blink: 'conversation' },
  sad: { posture: 0.12, shoulder: 0.05, breathHz: 0.16, gesture: 0.18, blink: 'primary-gaze' },
  angry: { posture: -0.08, shoulder: 0.88, breathHz: 0.38, gesture: 0.88, blink: 'alert' },
  fearful: { posture: 0.08, shoulder: 0.82, breathHz: 0.45, gesture: 0.55, blink: 'alert' },
  surprised: { posture: -0.06, shoulder: 0.6, breathHz: 0.34, gesture: 0.68, blink: 'alert' },
  disgusted: { posture: 0.05, shoulder: 0.45, breathHz: 0.24, gesture: 0.4, blink: 'primary-gaze' },
  curious: { posture: -0.04, shoulder: 0.25, breathHz: 0.22, gesture: 0.48, blink: 'primary-gaze' },
  confused: { posture: 0.02, shoulder: 0.35, breathHz: 0.22, gesture: 0.52, blink: 'conversation' },
  suspicious: { posture: 0.04, shoulder: 0.52, breathHz: 0.19, gesture: 0.22, blink: 'alert' },
  proud: { posture: -0.1, shoulder: 0.35, breathHz: 0.2, gesture: 0.48, blink: 'primary-gaze' },
  embarrassed: { posture: 0.1, shoulder: 0.58, breathHz: 0.3, gesture: 0.28, blink: 'conversation' },
  relieved: { posture: 0.02, shoulder: 0.08, breathHz: 0.15, gesture: 0.3, blink: 'primary-gaze' },
  frustrated: { posture: 0.06, shoulder: 0.78, breathHz: 0.35, gesture: 0.78, blink: 'conversation' },
  determined: { posture: -0.06, shoulder: 0.68, breathHz: 0.24, gesture: 0.62, blink: 'alert' },
  exhausted: { posture: 0.18, shoulder: 0.02, breathHz: 0.14, gesture: 0.08, blink: 'exhausted' },
  shocked: { posture: -0.09, shoulder: 0.9, breathHz: 0.48, gesture: 0.45, blink: 'alert' },
});

/**
 * Coordinates whole-body emotional performance (`R-FAC-12`):
 * face + gaze + head tilt + posture lean + shoulder tension + breathing rate + blink mode.
 */
export function evaluateEmotionalPerformance(
  emotion: EmotionId,
  intensity = 1.0,
  timeSec = 0,
  seed = 'actor-v6'
): EmotionalPerformanceOutput {
  const recipe = EMOTION_AU_RECIPES[emotion] ?? EMOTION_AU_RECIPES.neutral;
  const body = EMOTION_BODY_PROFILE[emotion] ?? EMOTION_BODY_PROFILE.neutral;
  const k = Math.max(0, Math.min(1, intensity));

  const face = solveFacialPose(
    {
      seed,
      baseEmotion: emotion,
      intensity: k,
      blinkMode: body.blink,
    },
    timeSec
  );

  return {
    emotion,
    face,
    headPitchRad: recipe.headPitchBiasRad * k,
    headTiltRad: recipe.headTiltBiasRad * k,
    posturePitchRad: body.posture * k,
    shoulderTension: body.shoulder * k,
    breathRateHz: body.breathHz,
    gestureEnergy: body.gesture * k,
    blinkMode: body.blink,
  };
}
