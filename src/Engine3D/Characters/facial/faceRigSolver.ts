import type { EmotionId, FacialPose } from '../../Core/contracts/facial';
import {
  type BlinkContextMode,
  evaluateDeterministicBlink,
  evaluateDeterministicGaze,
} from './eyeBehavior';
import {
  EMOTION_AU_RECIPES,
  evaluateFacsMorphs,
  type ExpressionCueV6,
} from './facs';
import {
  evalJaliSpeech,
  type JaliPhonemeEvent,
  layerSpeechOverEmotion,
} from './jaliLipSync';

export interface FaceRigSolveInput {
  seed: string;
  baseEmotion: EmotionId;
  intensity?: number;
  cues?: readonly ExpressionCueV6[];
  phonemes?: readonly JaliPhonemeEvent[];
  locale?: 'en' | 'id-ID';
  blinkMode?: BlinkContextMode;
  blinkEnabled?: boolean;
  saccadesEnabled?: boolean;
  gazeTargetYawRad?: number;
  gazeTargetPitchRad?: number;
  headYawVelRad?: number;
}

/**
 * Pure deterministic unified face-rig solver (`R-FAC-01..11`).
 * Combines ARKit-52 FACS + JALI dual-channel speech layering + Doughty blinks +
 * Bahill saccades + eyelid–eyeball tracking + combo correctives + 6 wrinkle region weights.
 */
export function solveFacialPose(input: FaceRigSolveInput, timeSec: number): FacialPose {
  const recipe = EMOTION_AU_RECIPES[input.baseEmotion] ?? EMOTION_AU_RECIPES.neutral;
  const baseMorphs = evaluateFacsMorphs(
    input.baseEmotion,
    input.intensity ?? 1.0,
    input.cues ?? [],
    timeSec
  );

  // Layer JALI dual-channel speech non-destructively over active emotion
  const speech = evalJaliSpeech(input.phonemes ?? [], timeSec, input.locale ?? 'en');
  const morphs = layerSpeechOverEmotion(baseMorphs, speech);

  // Deterministic stochastic blink
  const blinkAmt =
    input.blinkEnabled === false
      ? 0
      : evaluateDeterministicBlink(input.seed, timeSec, input.blinkMode ?? 'primary-gaze');
  morphs.eyeBlinkLeft = Math.max(morphs.eyeBlinkLeft ?? 0, blinkAmt);
  morphs.eyeBlinkRight = Math.max(morphs.eyeBlinkRight ?? 0, blinkAmt);

  // Deterministic ballistic saccades & VOR stabilization
  const baseYaw = input.gazeTargetYawRad ?? recipe.gazeYawBiasRad;
  const basePitch = input.gazeTargetPitchRad ?? recipe.gazePitchBiasRad;
  const gaze =
    input.saccadesEnabled === false
      ? { eyeYawRad: baseYaw, eyePitchRad: basePitch, isSaccading: false }
      : evaluateDeterministicGaze(input.seed, timeSec, baseYaw, basePitch, input.headYawVelRad ?? 0);

  // Eyelid–eyeball pitch tracking (prevents sclera gaps or cornea clipping)
  const clampedPitch = Math.max(-0.38, Math.min(0.38, gaze.eyePitchRad));
  const lidUpperFollow = Math.max(-0.35, Math.min(0.85, -clampedPitch * 0.55 + morphs.eyeBlinkLeft * 0.92 - morphs.eyeWideLeft * 0.25));
  const lidUpperFollowR = Math.max(-0.35, Math.min(0.85, -clampedPitch * 0.55 + morphs.eyeBlinkRight * 0.92 - morphs.eyeWideRight * 0.25));
  const lidLowerFollow = Math.max(-0.2, Math.min(0.55, clampedPitch * 0.72 + morphs.eyeSquintLeft * 0.28 + morphs.cheekSquintLeft * 0.18));
  const lidLowerFollowR = Math.max(-0.2, Math.min(0.55, clampedPitch * 0.72 + morphs.eyeSquintRight * 0.28 + morphs.cheekSquintRight * 0.18));

  // Sparse combo correctives for extreme overlaps
  const correctives: Record<string, number> = {
    corr_smile_jawOpen: Math.min(1, ((morphs.mouthSmileLeft + morphs.mouthSmileRight) * 0.5) * morphs.jawOpen * 1.4),
    corr_blink_browDown: Math.min(1, blinkAmt * ((morphs.browDownLeft + morphs.browDownRight) * 0.5) * 1.2),
    corr_pucker_jawOpen: Math.min(1, morphs.mouthPucker * morphs.jawOpen * 1.4),
  };

  // 6 region-masked tension wrinkle weights derived strictly from AU activations
  const wrinkles = {
    forehead: Math.min(1, Math.max(morphs.browInnerUp, morphs.browOuterUpLeft, morphs.browOuterUpRight)),
    glabella: Math.min(1, (morphs.browDownLeft + morphs.browDownRight) * 0.5),
    crowsFeetL: Math.min(1, morphs.cheekSquintLeft * 0.75 + morphs.eyeSquintLeft * 0.5),
    crowsFeetR: Math.min(1, morphs.cheekSquintRight * 0.75 + morphs.eyeSquintRight * 0.5),
    nasolabialL: Math.min(1, morphs.mouthSmileLeft * 0.65 + morphs.noseSneerLeft * 0.55),
    nasolabialR: Math.min(1, morphs.mouthSmileRight * 0.65 + morphs.noseSneerRight * 0.55),
    noseBridge: Math.min(1, (morphs.noseSneerLeft + morphs.noseSneerRight) * 0.5),
    chin: Math.min(1, morphs.mouthShrugLower * 0.8 + morphs.mouthPressLeft * 0.3),
  };

  const jawPitchRad = morphs.jawOpen * 0.42;
  const tongueRootPitchRad = (morphs.tongueOut ?? 0) * 0.25 + jawPitchRad * 0.2;

  return {
    morphs,
    correctives,
    bones: {
      jawPitchRad,
      jawSlideX: (morphs.jawRight - morphs.jawLeft) * 0.012,
      jawProtrudeZ: morphs.jawForward * 0.014,
      tongueRootPitchRad,
      tongueRootYawRad: 0,
      eyeLeftYawRad: gaze.eyeYawRad,
      eyeLeftPitchRad: clampedPitch,
      eyeRightYawRad: gaze.eyeYawRad,
      eyeRightPitchRad: clampedPitch,
      lidUpperLeftRad: lidUpperFollow,
      lidLowerLeftRad: lidLowerFollow,
      lidUpperRightRad: lidUpperFollowR,
      lidLowerRightRad: lidLowerFollowR,
    },
    pupilDilation: recipe.pupilDilation,
    wrinkles,
  };
}
