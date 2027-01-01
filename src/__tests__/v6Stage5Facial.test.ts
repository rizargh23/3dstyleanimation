import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolveAnatomyV6 } from '../Engine3D/Characters/anatomyV6';
import { evaluateEmotionalPerformance } from '../Engine3D/Characters/facial/emotionalPerformance';
import {
  buildDeterministicBlinkSchedule,
  computeMainSequenceSaccadeSec,
  evaluateDeterministicBlink,
  evaluateDeterministicGaze,
} from '../Engine3D/Characters/facial/eyeBehavior';
import { solveFacialPose } from '../Engine3D/Characters/facial/faceRigSolver';
import {
  ARKIT_52_NAMES,
  EMOTION_AU_RECIPES,
  evaluateFacsMorphs,
  mapLegacyExpressionToEmotion,
} from '../Engine3D/Characters/facial/facs';
import {
  evalJaliSpeech,
  layerSpeechOverEmotion,
  resolvePhonemeEntry,
} from '../Engine3D/Characters/facial/jaliLipSync';
import { createSculptedHeadGeometry } from '../Engine3D/Characters/facial/sculptedHeadMesh';
import type { EmotionId } from '../Engine3D/Core/contracts/facial';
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

const ALL_17_EMOTIONS: EmotionId[] = [
  'neutral',
  'happy',
  'sad',
  'angry',
  'fearful',
  'surprised',
  'disgusted',
  'curious',
  'confused',
  'suspicious',
  'proud',
  'embarrassed',
  'relieved',
  'frustrated',
  'determined',
  'exhausted',
  'shocked',
];

describe('Engine3D V6 Stage 5 — Facial Expression, JALI Lip-Sync, Eyes & Wrinkles', () => {
  it('defines exact ARKit-52 dictionary and valid keys across all 17 emotions', () => {
    expect(ARKIT_52_NAMES).toHaveLength(52);
    expect(new Set(ARKIT_52_NAMES).size).toBe(52);
    const valid = new Set<string>(ARKIT_52_NAMES);

    for (const emotion of ALL_17_EMOTIONS) {
      const recipe = EMOTION_AU_RECIPES[emotion];
      expect(recipe).toBeDefined();
      for (const key of Object.keys(recipe.morphs)) {
        expect(valid.has(key)).toBe(true);
      }
    }

    expect(mapLegacyExpressionToEmotion('calm')).toBe('neutral');
    expect(mapLegacyExpressionToEmotion('warm-smile')).toBe('happy');
    expect(mapLegacyExpressionToEmotion('stern')).toBe('angry');
    expect(mapLegacyExpressionToEmotion('somber')).toBe('sad');
  });

  it('preserves full float precision and out-of-order determinism on FACS cues', () => {
    const cues = [{ atSec: 1.0, emotion: 'happy' as const, onsetSec: 0.4, holdSec: 1.0, offsetSec: 0.4 }];
    // Sample tightly inside the onset fade; unquantized smoothstep must increase strictly monotonically
    const v0 = evaluateFacsMorphs('neutral', 1.0, cues, 1.08).mouthSmileLeft;
    const v1 = evaluateFacsMorphs('neutral', 1.0, cues, 1.09).mouthSmileLeft;
    const v2 = evaluateFacsMorphs('neutral', 1.0, cues, 1.1).mouthSmileLeft;
    expect(v1).toBeGreaterThan(v0);
    expect(v2).toBeGreaterThan(v1);

    // Out-of-order determinism check: t = 4.2, 0.1, 4.2
    const pA = solveFacialPose({ seed: 'det', baseEmotion: 'sad', cues }, 4.2);
    const pMid = solveFacialPose({ seed: 'det', baseEmotion: 'sad', cues }, 0.1);
    const pB = solveFacialPose({ seed: 'det', baseEmotion: 'sad', cues }, 4.2);
    expect(pB).toEqual(pA);
    expect(pMid).not.toEqual(pA);
  });

  it('enforces JALI bilabial seal, lip-heavy anticipation, id-ID phonemes & speech-over-emotion', () => {
    // Bilabial closure seals tightly on M/B/P
    for (const ph of ['M', 'B', 'P']) {
      const s = evalJaliSpeech([{ phoneme: ph, startSec: 1.0, endSec: 1.15 }], 1.07, 'en');
      expect(s.bilabialActive).toBe(true);
      expect(s.morphs.mouthClose).toBeGreaterThanOrEqual(0.85);
      expect(s.morphs.jawOpen ?? 0).toBeLessThanOrEqual(0.08);
    }

    // Lip-heavy phoneme anticipates onset 45–85 ms prior to startSec
    const antic = evalJaliSpeech([{ phoneme: 'UW', startSec: 1.0, endSec: 1.2 }], 0.95, 'en');
    expect(antic.morphs.mouthPucker ?? 0).toBeGreaterThan(0);

    // Indonesian locale dictionary resolution
    const sy = resolvePhonemeEntry('SY', 'id-ID');
    expect(sy.cls).toBe('lip-heavy');
    const ng = resolvePhonemeEntry('NG', 'id-ID');
    expect(ng.cls).toBe('jaw-heavy');

    // Speech-over-emotion preserves >= 90% upper-face emotion while damping jaw
    const angryMorphs = evaluateFacsMorphs('angry', 1.0, [], 0);
    const speechVowel = evalJaliSpeech([{ phoneme: 'AA', startSec: 0, endSec: 0.3 }], 0.12, 'en');
    const layered = layerSpeechOverEmotion(angryMorphs, speechVowel);
    expect(layered.browDownLeft).toBeGreaterThanOrEqual(angryMorphs.browDownLeft * 0.9);
    expect(layered.eyeSquintRight).toBeGreaterThanOrEqual(angryMorphs.eyeSquintRight * 0.9);
    expect(layered.jawOpen).toBeGreaterThan(angryMorphs.jawOpen);
  });

  it('models physiological Doughty blinks and Bahill main-sequence saccades', () => {
    const reading = buildDeterministicBlinkSchedule('subject-1', 120, 'reading');
    const primary = buildDeterministicBlinkSchedule('subject-1', 120, 'primary-gaze');
    const conv = buildDeterministicBlinkSchedule('subject-1', 120, 'conversation');
    expect(reading.length).toBeLessThan(primary.length);
    expect(primary.length).toBeLessThan(conv.length);

    // Asymmetric close faster than open
    expect(primary[0].closeDurSec).toBeLessThan(primary[0].openDurSec);
    // Out-of-order blink determinism
    expect(evaluateDeterministicBlink('subject-1', 5.2, 'conversation')).toBe(
      evaluateDeterministicBlink('subject-1', 5.2, 'conversation')
    );

    // Bahill (1975) main-sequence duration: 20 + 2.2 * ampDeg ms
    expect(computeMainSequenceSaccadeSec(10)).toBeCloseTo(0.042, 4);
    expect(computeMainSequenceSaccadeSec(20)).toBeCloseTo(0.064, 4);

    const g1 = evaluateDeterministicGaze('g-seed', 2.4, 0, 0, 0.2);
    const g2 = evaluateDeterministicGaze('g-seed', 2.4, 0, 0, 0.2);
    expect(g1).toEqual(g2);
  });

  it('tracks eyelids with eyeball pitch, generates coherent performance, and supports plain mode', () => {
    const lookDown = solveFacialPose(
      { seed: 'e', baseEmotion: 'neutral', blinkEnabled: false, saccadesEnabled: false, gazeTargetPitchRad: -0.3 },
      0
    );
    const lookUp = solveFacialPose(
      { seed: 'e', baseEmotion: 'neutral', blinkEnabled: false, saccadesEnabled: false, gazeTargetPitchRad: 0.3 },
      0
    );
    expect(lookDown.bones.lidUpperLeftRad).toBeGreaterThan(lookUp.bones.lidUpperLeftRad);
    expect(lookUp.bones.lidLowerLeftRad).toBeGreaterThan(lookDown.bones.lidLowerLeftRad);

    // Whole-body emotional performance coherence
    const sadPerf = evaluateEmotionalPerformance('sad', 1.0, 1.0, 'p1');
    const proudPerf = evaluateEmotionalPerformance('proud', 1.0, 1.0, 'p1');
    expect(sadPerf.posturePitchRad).toBeGreaterThan(proudPerf.posturePitchRad);
    expect(sadPerf.breathRateHz).toBeLessThan(
      evaluateEmotionalPerformance('fearful', 1.0, 1.0, 'p1').breathRateHz
    );

    // Plain mode suppresses sculpted facial socket/nose/lip reliefs while preserving cranium
    const anatomy = resolveAnatomyV6({ sexPresentation: 0.8 });
    const plainHead = createSculptedHeadGeometry(anatomy, true);
    const faceHead = createSculptedHeadGeometry(anatomy, false);
    const pPos = plainHead.attributes.position;
    const fPos = faceHead.attributes.position;
    let maxFrontDiff = 0;
    for (let i = 0; i < pPos.count; i++) {
      if (pPos.getZ(i) > anatomy.headDepth * 0.15) {
        maxFrontDiff = Math.max(maxFrontDiff, Math.abs(pPos.getZ(i) - fPos.getZ(i)));
      }
    }
    expect(maxFrontDiff).toBeGreaterThan(0.01);
    plainHead.dispose();
    faceHead.dispose();
  });

  it('keeps src/Engine3D/ 100% deterministic', () => {
    const files = collectFiles(path.resolve(process.cwd(), 'src/Engine3D'));
    const violations = files.flatMap((file) =>
      auditSourceDeterminism(fs.readFileSync(file, 'utf8'), path.relative(process.cwd(), file))
    );
    expect(violations).toEqual([]);
  });
});
