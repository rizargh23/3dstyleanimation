import { EN_ARPABET_PHONEMES, type PhonemeVisemeEntry } from './locales/en';
import { ID_PHONEMES } from './locales/id';

export interface JaliPhonemeEvent {
  phoneme: string;
  startSec: number;
  endSec: number;
  jawScale?: number;
  lipScale?: number;
}

export interface JaliSpeechResult {
  /** Independent Jaw (JA) channel weight in [0..1]. */
  ja: number;
  /** Independent Lip (LI) channel weight in [0..1]. */
  li: number;
  /** Overall active speech blend weight in [0..1]. */
  speechWeight: number;
  bilabialActive: boolean;
  morphs: Record<string, number>;
}

const NEUTRAL_ENTRY: PhonemeVisemeEntry = {
  cls: 'neutral',
  jaw: 0.1,
  lip: 0.1,
  morphs: {},
};

function smoothstep01(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

/**
 * Resolves a phoneme token across core English (`en`) or Indonesian (`id-ID`) dictionaries.
 */
export function resolvePhonemeEntry(
  phoneme: string,
  locale: 'en' | 'id-ID' = 'en'
): PhonemeVisemeEntry {
  const key = phoneme.trim().toUpperCase().replace(/\d+$/, '');
  if (locale === 'id-ID' && key in ID_PHONEMES) {
    return ID_PHONEMES[key];
  }
  if (key in EN_ARPABET_PHONEMES) return EN_ARPABET_PHONEMES[key];
  if (key in ID_PHONEMES) return ID_PHONEMES[key];
  return NEUTRAL_ENTRY;
}

/**
 * JALI (Edwards et al., SIGGRAPH 2016) dual-channel speech & coarticulation evaluator (`R-FAC-05`).
 * - Lip-heavy phonemes (`/UW, OW, S, F, U, O/`) anticipate onset `45–85 ms`.
 * - Bilabial closures (`/M, B, P/`) guarantee full lip seal (`mouthClose >= 0.85`).
 */
export function evalJaliSpeech(
  events: readonly JaliPhonemeEvent[],
  timeSec: number,
  locale: 'en' | 'id-ID' = 'en'
): JaliSpeechResult {
  const morphs: Record<string, number> = {};
  let ja = 0;
  let li = 0;
  let speechWeight = 0;
  let bilabialActive = false;

  for (const ev of events) {
    const entry = resolvePhonemeEntry(ev.phoneme, locale);
    const dur = Math.max(0.03, ev.endSec - ev.startSec);
    // Asymmetric anticipation / carryover per phoneme dominance class
    const leadSec = entry.cls === 'lip-heavy' ? 0.08 : entry.cls === 'bilabial-close' ? 0.04 : 0.035;
    const trailSec = entry.cls === 'lip-heavy' ? 0.075 : 0.045;

    const start = ev.startSec - leadSec;
    const end = ev.endSec + trailSec;
    if (timeSec < start || timeSec > end) continue;

    let env = 1;
    if (timeSec < ev.startSec) {
      env = smoothstep01((timeSec - start) / Math.max(0.001, leadSec));
    } else if (timeSec > ev.endSec) {
      env = 1 - smoothstep01((timeSec - ev.endSec) / Math.max(0.001, trailSec));
    }
    if (env <= 0) continue;

    const jawS = ev.jawScale ?? 1;
    const lipS = ev.lipScale ?? 1;
    const wJa = entry.jaw * env * jawS;
    const wLi = entry.lip * env * lipS;

    ja = Math.max(ja, Math.min(1, wJa));
    li = Math.max(li, Math.min(1, wLi));
    speechWeight = Math.max(speechWeight, env);

    // Guarantee crisp lip seal during core bilabial window
    if (entry.cls === 'bilabial-close' && timeSec >= ev.startSec && timeSec <= ev.endSec + dur * 0.05) {
      bilabialActive = true;
      morphs.mouthClose = Math.max(morphs.mouthClose ?? 0, 0.96);
    }

    for (const [k, v] of Object.entries(entry.morphs)) {
      if (v === undefined) continue;
      const channelScale = k === 'jawOpen' ? jawS : lipS;
      morphs[k] = Math.max(morphs[k] ?? 0, Math.min(1, v * env * channelScale));
    }
  }

  if (bilabialActive) {
    ja = Math.min(ja, 0.06);
    morphs.jawOpen = Math.min(morphs.jawOpen ?? 0, 0.06);
  }

  return { ja, li, speechWeight, bilabialActive, morphs };
}

const UPPER_FACE_KEYS = new Set([
  'browDownLeft',
  'browDownRight',
  'browInnerUp',
  'browOuterUpLeft',
  'browOuterUpRight',
  'eyeSquintLeft',
  'eyeSquintRight',
  'eyeWideLeft',
  'eyeWideRight',
  'cheekSquintLeft',
  'cheekSquintRight',
  'noseSneerLeft',
  'noseSneerRight',
]);

/**
 * Non-destructive speech-over-emotion layering (`R-FAC-06`):
 * - Upper face preserved 100% intact.
 * - Dynamic jaw damping keeps emotional mouth readable while speaking.
 * - Smile/frown corners persist (`35–65%`) during vowels and seal cleanly on bilabials.
 */
export function layerSpeechOverEmotion(
  emotionMorphs: Record<string, number>,
  speech: JaliSpeechResult
): Record<string, number> {
  const out: Record<string, number> = { ...emotionMorphs };
  if (speech.speechWeight <= 0.001) return out;

  const exprJaw = out.jawOpen ?? 0;
  const speechJaw = speech.morphs.jawOpen ?? 0;
  out.jawOpen = speech.bilabialActive
    ? 0.02
    : Math.min(1, exprJaw * (1 - 0.65 * speech.speechWeight) + speechJaw);

  for (const [k, sVal] of Object.entries(speech.morphs)) {
    if (UPPER_FACE_KEYS.has(k) || k === 'jawOpen') continue;
    out[k] = Math.max(0, Math.min(1, Math.max(out[k] ?? 0, sVal)));
  }

  // Preserve smile/frown corners during vowels; clamp cleanly during bilabial seal
  for (const corner of ['mouthSmileLeft', 'mouthSmileRight', 'mouthFrownLeft', 'mouthFrownRight']) {
    if (out[corner] !== undefined && out[corner] > 0) {
      out[corner] = speech.bilabialActive
        ? out[corner] * 0.25
        : out[corner] * (1 - 0.42 * speech.speechWeight);
    }
  }

  if (speech.bilabialActive) {
    out.mouthClose = Math.max(out.mouthClose ?? 0, 0.92);
  }

  return out;
}
