import type { PhonemeVisemeEntry } from './en';

/**
 * Universal Core Indonesian (`id-ID`) phoneme → IPA class → JALI jaw/lip viseme dictionary (`DL-19`).
 * Lives inside Engine3D core so any Indonesian production benefits without client-specific coupling.
 */
export const ID_PHONEMES: Readonly<Record<string, PhonemeVisemeEntry>> = Object.freeze({
  A: { cls: 'jaw-heavy', jaw: 0.76, lip: 0.2, morphs: { jawOpen: 0.76, mouthLowerDownLeft: 0.32, mouthLowerDownRight: 0.32 } },
  I: { cls: 'lip-heavy', jaw: 0.2, lip: 0.64, morphs: { jawOpen: 0.18, mouthStretchLeft: 0.44, mouthStretchRight: 0.44 } },
  U: { cls: 'lip-heavy', jaw: 0.18, lip: 0.9, morphs: { jawOpen: 0.14, mouthPucker: 0.86, mouthFunnel: 0.52 } },
  E: { cls: 'jaw-heavy', jaw: 0.44, lip: 0.3, morphs: { jawOpen: 0.42, mouthSmileLeft: 0.2, mouthSmileRight: 0.2 } },
  O: { cls: 'lip-heavy', jaw: 0.46, lip: 0.82, morphs: { jawOpen: 0.4, mouthFunnel: 0.78, mouthPucker: 0.45 } },
  M: { cls: 'bilabial-close', jaw: 0.02, lip: 0.95, morphs: { mouthClose: 0.96, mouthPressLeft: 0.52, mouthPressRight: 0.52 } },
  B: { cls: 'bilabial-close', jaw: 0.02, lip: 0.96, morphs: { mouthClose: 0.98, mouthPressLeft: 0.56, mouthPressRight: 0.56 } },
  P: { cls: 'bilabial-close', jaw: 0.0, lip: 0.98, morphs: { mouthClose: 1.0, mouthPressLeft: 0.62, mouthPressRight: 0.62 } },
  F: { cls: 'lip-heavy', jaw: 0.12, lip: 0.82, morphs: { mouthRollLower: 0.7, mouthUpperUpLeft: 0.26, mouthUpperUpRight: 0.26 } },
  V: { cls: 'lip-heavy', jaw: 0.12, lip: 0.8, morphs: { mouthRollLower: 0.66, mouthUpperUpLeft: 0.22, mouthUpperUpRight: 0.22 } },
  S: { cls: 'lip-heavy', jaw: 0.14, lip: 0.56, morphs: { mouthStretchLeft: 0.3, mouthStretchRight: 0.3, jawOpen: 0.1 } },
  Z: { cls: 'lip-heavy', jaw: 0.14, lip: 0.56, morphs: { mouthStretchLeft: 0.28, mouthStretchRight: 0.28, jawOpen: 0.1 } },
  SY: { cls: 'lip-heavy', jaw: 0.2, lip: 0.76, morphs: { mouthFunnel: 0.7, jawOpen: 0.16 } },
  NG: { cls: 'jaw-heavy', jaw: 0.32, lip: 0.16, morphs: { jawOpen: 0.3 } },
  NY: { cls: 'dental', jaw: 0.26, lip: 0.36, morphs: { jawOpen: 0.22, mouthStretchLeft: 0.18, mouthStretchRight: 0.18 } },
  R: { cls: 'dental', jaw: 0.26, lip: 0.24, morphs: { jawOpen: 0.24, tongueOut: 0.16 } },
  L: { cls: 'dental', jaw: 0.28, lip: 0.22, morphs: { jawOpen: 0.26, tongueOut: 0.25 } },
  T: { cls: 'dental', jaw: 0.18, lip: 0.24, morphs: { jawOpen: 0.16 } },
  D: { cls: 'dental', jaw: 0.18, lip: 0.24, morphs: { jawOpen: 0.16 } },
  K: { cls: 'jaw-heavy', jaw: 0.32, lip: 0.18, morphs: { jawOpen: 0.3 } },
  G: { cls: 'jaw-heavy', jaw: 0.32, lip: 0.18, morphs: { jawOpen: 0.3 } },
});
