import type { ShotPreset } from '../contracts/lighting';

export interface FramingAnchorNdc {
  ndcX: number;
  ndcY: number;
}

/**
 * Resolves the target screen anchor in Normalized Device Coordinates (`[-1..1]`)
 * honoring both the framing rule and portrait (`9:16`) vs widescreen (`16:9`) geometry.
 */
export function resolveFramingAnchorNdc(
  rule: ShotPreset['framingRule'],
  aspect: number,
  subjectSide: 'left' | 'right' = 'left'
): FramingAnchorNdc {
  const isPortrait = aspect < 0.8;
  const sign = subjectSide === 'left' ? -1 : 1;

  switch (rule) {
    case 'center-vertical':
    case 'symmetrical':
      return { ndcX: 0, ndcY: isPortrait ? 0.14 : 0.06 };
    case 'ots-stack':
      return { ndcX: isPortrait ? sign * 0.16 : sign * 0.32, ndcY: isPortrait ? 0.16 : 0.12 };
    case 'golden-ratio': {
      // Golden section from frame center: 2 * 0.618 - 1 ≈ 0.236
      const gx = isPortrait ? 0.12 : 0.236;
      const gy = isPortrait ? 0.22 : 0.236;
      return { ndcX: sign * gx, ndcY: gy };
    }
    default: {
      // Rule of thirds: 1/3 horizontally in widescreen, subtly tighter in portrait
      const tx = isPortrait ? 0.14 : 1 / 3;
      const ty = isPortrait ? 0.2 : 1 / 3 - 0.1;
      return { ndcX: sign * tx, ndcY: ty };
    }
  }
}

export interface AspectAwareFramingParams {
  subjectPos: [number, number, number];
  subjectHeightM: number;
  aspect: number;
  fovDeg: number;
  framingRule: ShotPreset['framingRule'];
  minHeadroomPct?: { portrait916: number; landscape169: number };
  /** Bottom UI / caption safe margin fraction for portrait formats (default `0.26`). */
  subtitleSafeBottomPct?: number;
  subjectSide?: 'left' | 'right';
}

export interface AspectAwareFramingResult {
  cameraDistanceM: number;
  lookAtTarget: [number, number, number];
  headroomPct: number;
  withinSafeCore: boolean;
}

/**
 * Computes aspect-aware camera distance & look-at offset ensuring subjects maintain
 * clean headroom and clear the bottom caption safe zone on `9:16` vertical frames.
 */
export function solveAspectAwareFraming(
  params: AspectAwareFramingParams
): AspectAwareFramingResult {
  const isPortrait = params.aspect < 0.8;
  const headroomPct = isPortrait
    ? (params.minHeadroomPct?.portrait916 ?? 14)
    : (params.minHeadroomPct?.landscape169 ?? 10);
  const bottomSafePct = isPortrait ? (params.subtitleSafeBottomPct ?? 26) : 6;

  // Fraction of vertical frame height available to hold the subject
  const usableFrac = Math.max(0.28, 1 - (headroomPct + bottomSafePct) / 100);
  const halfFovRad = (Math.max(4, Math.min(130, params.fovDeg)) * Math.PI) / 360;
  const frustumHeightAtSubject = params.subjectHeightM / usableFrac;
  const cameraDistanceM = frustumHeightAtSubject / (2 * Math.tan(halfFovRad));

  // Shift look-at downward slightly when bottom safe zone > headroom so subject sits higher
  const verticalBiasPct = (headroomPct - bottomSafePct) * 0.5;
  const lookOffsetY = frustumHeightAtSubject * (verticalBiasPct / 100);

  const anchor = resolveFramingAnchorNdc(params.framingRule, params.aspect, params.subjectSide);
  const withinSafeCore = Math.abs(anchor.ndcX) <= 0.72 && anchor.ndcY >= -0.35 && anchor.ndcY <= 0.65;

  return {
    cameraDistanceM,
    lookAtTarget: [
      params.subjectPos[0],
      params.subjectPos[1] + params.subjectHeightM * 0.5 + lookOffsetY,
      params.subjectPos[2],
    ],
    headroomPct,
    withinSafeCore,
  };
}
