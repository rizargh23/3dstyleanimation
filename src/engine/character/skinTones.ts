import type { SkinToneId } from '../../schema/rig';

export interface SkinToneSpec {
  id: SkinToneId;
  label: string;
  baseHex: string;
  /** Warm/saturated toon shadow ramp tint (avoids flat gray/black mud on skin) */
  shadowTint: string;
  shadowStrength: number;
  /** Prevents light skin tones from blowing out to flat white under bright themes */
  highlightClamp: number;
  /** Calibrated facial feature contrast colors */
  eyeSocketShade: string;
  noseLineColor: string;
  ageLineColor: string;
  lipStrokeColor: string;
  lipFillColor: string;
  scleraColor: string;
}

/**
 * Curated Stylized Skin Tone Palette (9 calibrated tones + custom hex fallback).
 * Each tone includes calibrated toon shadow ramps, highlight clamping, and facial line contrast
 * so every character remains crisp and expressive in both bright daylight and moody lighting.
 */
export const SKIN_TONE_PALETTE: Record<Exclude<SkinToneId, 'custom'>, SkinToneSpec> = {
  porcelain: {
    id: 'porcelain',
    label: 'Porcelain',
    baseHex: '#ECD3C1',
    shadowTint: '#B98774',
    shadowStrength: 0.35,
    highlightClamp: 0.8,
    eyeSocketShade: 'rgba(130, 82, 68, 0.14)',
    noseLineColor: 'rgba(116, 72, 58, 0.42)',
    ageLineColor: 'rgba(116, 76, 62, 0.34)',
    lipStrokeColor: '#7C4B42',
    lipFillColor: '#562925',
    scleraColor: 'rgba(255, 253, 248, 0.92)',
  },
  'fair-cool': {
    id: 'fair-cool',
    label: 'Fair Cool',
    baseHex: '#E6CCBC',
    shadowTint: '#A97A6D',
    shadowStrength: 0.33,
    highlightClamp: 0.89,
    eyeSocketShade: 'rgba(115, 70, 58, 0.14)',
    noseLineColor: 'rgba(98, 60, 48, 0.42)',
    ageLineColor: 'rgba(98, 64, 52, 0.34)',
    lipStrokeColor: '#6D3E36',
    lipFillColor: '#4D2420',
    scleraColor: 'rgba(255, 252, 245, 0.92)',
  },
  'fair-warm': {
    id: 'fair-warm',
    label: 'Fair Warm',
    baseHex: '#E2BA99',
    shadowTint: '#A8704F',
    shadowStrength: 0.32,
    highlightClamp: 0.9,
    eyeSocketShade: 'rgba(96, 56, 36, 0.13)',
    noseLineColor: 'rgba(84, 48, 30, 0.42)',
    ageLineColor: 'rgba(84, 50, 32, 0.32)',
    lipStrokeColor: '#5C3326',
    lipFillColor: '#46211A',
    scleraColor: 'rgba(255, 252, 244, 0.92)',
  },
  'light-olive': {
    id: 'light-olive',
    label: 'Light Olive',
    baseHex: '#D5AE84',
    shadowTint: '#946542',
    shadowStrength: 0.32,
    highlightClamp: 0.91,
    eyeSocketShade: 'rgba(82, 48, 28, 0.14)',
    noseLineColor: 'rgba(72, 42, 24, 0.44)',
    ageLineColor: 'rgba(74, 46, 28, 0.32)',
    lipStrokeColor: '#522E21',
    lipFillColor: '#3E1D17',
    scleraColor: 'rgba(255, 252, 244, 0.93)',
  },
  'medium-tan': {
    id: 'medium-tan',
    label: 'Medium Tan',
    baseHex: '#C29166',
    shadowTint: '#804B30',
    shadowStrength: 0.34,
    highlightClamp: 0.92,
    eyeSocketShade: 'rgba(66, 34, 18, 0.16)',
    noseLineColor: 'rgba(58, 30, 16, 0.45)',
    ageLineColor: 'rgba(60, 34, 20, 0.34)',
    lipStrokeColor: '#47251A',
    lipFillColor: '#381913',
    scleraColor: 'rgba(255, 252, 245, 0.94)',
  },
  'golden-brown': {
    id: 'golden-brown',
    label: 'Golden Brown',
    baseHex: '#AE764A',
    shadowTint: '#6E3B25',
    shadowStrength: 0.36,
    highlightClamp: 0.93,
    eyeSocketShade: 'rgba(52, 24, 14, 0.18)',
    noseLineColor: 'rgba(46, 22, 12, 0.48)',
    ageLineColor: 'rgba(48, 26, 16, 0.35)',
    lipStrokeColor: '#3D1E16',
    lipFillColor: '#2E1410',
    scleraColor: 'rgba(255, 252, 245, 0.95)',
  },
  'warm-brown': {
    id: 'warm-brown',
    label: 'Warm Brown',
    baseHex: '#8C5839',
    shadowTint: '#592B20',
    shadowStrength: 0.38,
    highlightClamp: 0.94,
    eyeSocketShade: 'rgba(38, 16, 10, 0.22)',
    noseLineColor: 'rgba(34, 16, 10, 0.52)',
    ageLineColor: 'rgba(182, 128, 96, 0.28)',
    lipStrokeColor: '#321712',
    lipFillColor: '#24100D',
    scleraColor: 'rgba(255, 252, 245, 0.96)',
  },
  'deep-brown': {
    id: 'deep-brown',
    label: 'Deep Brown',
    baseHex: '#734832',
    shadowTint: '#4A241E',
    shadowStrength: 0.4,
    highlightClamp: 0.95,
    eyeSocketShade: 'rgba(26, 12, 10, 0.24)',
    noseLineColor: 'rgba(166, 114, 86, 0.42)',
    ageLineColor: 'rgba(172, 120, 92, 0.32)',
    lipStrokeColor: '#26120F',
    lipFillColor: '#1E0D0B',
    scleraColor: 'rgba(255, 253, 247, 0.97)',
  },
  'rich-ebony': {
    id: 'rich-ebony',
    label: 'Rich Ebony',
    baseHex: '#543528',
    shadowTint: '#361B1B',
    shadowStrength: 0.42,
    highlightClamp: 0.95,
    eyeSocketShade: 'rgba(18, 8, 8, 0.26)',
    noseLineColor: 'rgba(154, 110, 88, 0.48)',
    ageLineColor: 'rgba(160, 116, 94, 0.36)',
    lipStrokeColor: '#1E0E0D',
    lipFillColor: '#170A09',
    scleraColor: 'rgba(255, 253, 248, 0.98)',
  },
};

export const ALL_SKIN_TONE_IDS: Array<Exclude<SkinToneId, 'custom'>> = [
  'porcelain',
  'fair-cool',
  'fair-warm',
  'light-olive',
  'medium-tan',
  'golden-brown',
  'warm-brown',
  'deep-brown',
  'rich-ebony',
];

function hexLuma(hex: string): number {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return 0.55;
  const r = Number.parseInt(clean.slice(0, 2), 16) / 255;
  const g = Number.parseInt(clean.slice(2, 4), 16) / 255;
  const b = Number.parseInt(clean.slice(4, 6), 16) / 255;
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

/**
 * Resolves a character's calibrated SkinToneSpec.
 * - If `skinTone` is one of the 9 curated presets, returns its full calibrated ramp.
 * - Otherwise derives a calibrated custom ramp from `fallbackHex` based on luminance.
 */
export function resolveSkinTone(
  skinTone: SkinToneId | undefined,
  fallbackHex: string
): SkinToneSpec {
  if (skinTone && skinTone !== 'custom' && SKIN_TONE_PALETTE[skinTone]) {
    return SKIN_TONE_PALETTE[skinTone];
  }
  const luma = hexLuma(fallbackHex);
  const nearest =
    luma > 0.78
      ? SKIN_TONE_PALETTE['fair-cool']
      : luma > 0.64
        ? SKIN_TONE_PALETTE['fair-warm']
        : luma > 0.5
          ? SKIN_TONE_PALETTE['medium-tan']
          : luma > 0.34
            ? SKIN_TONE_PALETTE['warm-brown']
            : SKIN_TONE_PALETTE['deep-brown'];

  return {
    ...nearest,
    id: 'custom',
    label: 'Custom',
    baseHex: fallbackHex,
  };
}
