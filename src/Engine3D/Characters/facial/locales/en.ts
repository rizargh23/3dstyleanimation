import type { ArkitBlendShapeName } from '../facs';

export type PhonemeClass = 'bilabial-close' | 'lip-heavy' | 'jaw-heavy' | 'dental' | 'neutral';

export interface PhonemeVisemeEntry {
  cls: PhonemeClass;
  jaw: number;
  lip: number;
  morphs: Partial<Record<ArkitBlendShapeName, number>>;
}

/**
 * English ARPAbet → IPA class → JALI jaw/lip viseme mapping (`DL-19`).
 */
export const EN_ARPABET_PHONEMES: Readonly<Record<string, PhonemeVisemeEntry>> = Object.freeze({
  AA: { cls: 'jaw-heavy', jaw: 0.78, lip: 0.2, morphs: { jawOpen: 0.78, mouthLowerDownLeft: 0.35, mouthLowerDownRight: 0.35 } },
  AE: { cls: 'jaw-heavy', jaw: 0.65, lip: 0.32, morphs: { jawOpen: 0.62, mouthStretchLeft: 0.28, mouthStretchRight: 0.28 } },
  AH: { cls: 'jaw-heavy', jaw: 0.48, lip: 0.15, morphs: { jawOpen: 0.45 } },
  AO: { cls: 'lip-heavy', jaw: 0.56, lip: 0.68, morphs: { jawOpen: 0.5, mouthFunnel: 0.62 } },
  EH: { cls: 'jaw-heavy', jaw: 0.46, lip: 0.28, morphs: { jawOpen: 0.44, mouthSmileLeft: 0.18, mouthSmileRight: 0.18 } },
  IY: { cls: 'lip-heavy', jaw: 0.22, lip: 0.62, morphs: { jawOpen: 0.18, mouthStretchLeft: 0.42, mouthStretchRight: 0.42 } },
  OW: { cls: 'lip-heavy', jaw: 0.4, lip: 0.85, morphs: { jawOpen: 0.34, mouthFunnel: 0.78, mouthPucker: 0.48 } },
  UW: { cls: 'lip-heavy', jaw: 0.18, lip: 0.92, morphs: { jawOpen: 0.15, mouthPucker: 0.88, mouthFunnel: 0.55 } },
  M: { cls: 'bilabial-close', jaw: 0.02, lip: 0.95, morphs: { mouthClose: 0.96, mouthPressLeft: 0.5, mouthPressRight: 0.5 } },
  B: { cls: 'bilabial-close', jaw: 0.02, lip: 0.96, morphs: { mouthClose: 0.98, mouthPressLeft: 0.55, mouthPressRight: 0.55 } },
  P: { cls: 'bilabial-close', jaw: 0.0, lip: 0.98, morphs: { mouthClose: 1.0, mouthPressLeft: 0.62, mouthPressRight: 0.62 } },
  F: { cls: 'lip-heavy', jaw: 0.12, lip: 0.82, morphs: { mouthRollLower: 0.72, mouthUpperUpLeft: 0.28, mouthUpperUpRight: 0.28 } },
  V: { cls: 'lip-heavy', jaw: 0.12, lip: 0.8, morphs: { mouthRollLower: 0.68, mouthUpperUpLeft: 0.24, mouthUpperUpRight: 0.24 } },
  S: { cls: 'lip-heavy', jaw: 0.14, lip: 0.58, morphs: { mouthStretchLeft: 0.32, mouthStretchRight: 0.32, jawOpen: 0.1 } },
  Z: { cls: 'lip-heavy', jaw: 0.14, lip: 0.58, morphs: { mouthStretchLeft: 0.3, mouthStretchRight: 0.3, jawOpen: 0.1 } },
  SH: { cls: 'lip-heavy', jaw: 0.22, lip: 0.78, morphs: { mouthFunnel: 0.72, jawOpen: 0.18 } },
  W: { cls: 'lip-heavy', jaw: 0.18, lip: 0.88, morphs: { mouthPucker: 0.84, mouthFunnel: 0.52 } },
  L: { cls: 'dental', jaw: 0.28, lip: 0.22, morphs: { jawOpen: 0.26, tongueOut: 0.25 } },
  T: { cls: 'dental', jaw: 0.2, lip: 0.25, morphs: { jawOpen: 0.18 } },
  D: { cls: 'dental', jaw: 0.2, lip: 0.25, morphs: { jawOpen: 0.18 } },
});
