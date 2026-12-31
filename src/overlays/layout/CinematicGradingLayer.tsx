import type React from 'react';
import { AbsoluteFill } from 'remotion';
import { clamp } from '../../engine/core/prng';
import type {
  ColorGradingSpec,
  ColorLutPresetId,
  DepthOfFieldSpec,
} from '../../schema/quality';

export interface ColorLutPresetParams {
  contrast: number;
  saturation: number;
  whiteBalance: number;
  tintColor: string;
  tintOpacity: number;
  lift: [number, number, number];
  gamma: [number, number, number];
  gain: [number, number, number];
}

export const COLOR_LUT_PRESETS: Record<ColorLutPresetId, ColorLutPresetParams> = {
  none: {
    contrast: 1.0,
    saturation: 1.0,
    whiteBalance: 0.0,
    tintColor: '#FFFFFF',
    tintOpacity: 0.0,
    lift: [0.0, 0.0, 0.0],
    gamma: [1.0, 1.0, 1.0],
    gain: [1.0, 1.0, 1.0],
  },
  'fajr-cinematic': {
    contrast: 1.08,
    saturation: 1.04,
    whiteBalance: 0.14,
    tintColor: '#E8A86B',
    tintOpacity: 0.11,
    lift: [-0.015, -0.005, 0.025],
    gamma: [1.02, 1.0, 0.98],
    gain: [1.06, 1.01, 0.94],
  },
  'warm-parchment': {
    contrast: 1.05,
    saturation: 0.92,
    whiteBalance: 0.28,
    tintColor: '#D9BC8C',
    tintOpacity: 0.14,
    lift: [0.02, 0.01, -0.015],
    gamma: [1.04, 1.01, 0.94],
    gain: [1.05, 0.99, 0.88],
  },
  'alpine-cold': {
    contrast: 1.1,
    saturation: 0.9,
    whiteBalance: -0.28,
    tintColor: '#9AC7F2',
    tintOpacity: 0.12,
    lift: [-0.02, 0.0, 0.035],
    gamma: [0.96, 1.0, 1.05],
    gain: [0.92, 0.98, 1.08],
  },
  'nocturne-teal': {
    contrast: 1.14,
    saturation: 0.95,
    whiteBalance: -0.18,
    tintColor: '#3A8B9C',
    tintOpacity: 0.15,
    lift: [-0.025, 0.005, 0.02],
    gamma: [0.94, 1.02, 1.03],
    gain: [0.95, 1.01, 1.06],
  },
  'archival-sepia': {
    contrast: 1.06,
    saturation: 0.58,
    whiteBalance: 0.35,
    tintColor: '#B89166',
    tintOpacity: 0.2,
    lift: [0.025, 0.015, 0.0],
    gamma: [1.03, 0.99, 0.91],
    gain: [1.06, 0.97, 0.84],
  },
};

export interface ComputedGradingFilterParams {
  brightness: number;
  contrast: number;
  saturation: number;
  sepia: number;
  hueRotateDeg: number;
  whiteBalance: number;
  tintColor: string;
  tintOpacity: number;
  lift: [number, number, number];
  gamma: [number, number, number];
  gain: [number, number, number];
  cssFilter: string;
  isIdentity: boolean;
}

/**
 * Pure unit-testable helper translating `ColorGradingSpec` + LUT presets
 * into deterministic CSS filter parameters and lift/gamma/gain triples.
 */
export function computeGradingFilterParams(
  grading?: ColorGradingSpec
): ComputedGradingFilterParams {
  const lutId: ColorLutPresetId = grading?.lutPreset ?? 'none';
  const lutIntensity = clamp(grading?.lutIntensity ?? 0.65, 0, 1);
  const lut = COLOR_LUT_PRESETS[lutId];

  const exposure = clamp(grading?.exposure ?? 1.0, 0.4, 2.2);
  const contrast = clamp(
    (grading?.contrast ?? 1.0) * (1 + (lut.contrast - 1) * lutIntensity),
    0.5,
    1.6
  );
  const saturation = clamp(
    (grading?.saturation ?? 1.0) * (1 + (lut.saturation - 1) * lutIntensity),
    0.0,
    1.8
  );
  const whiteBalance = clamp(
    (grading?.whiteBalance ?? 0.0) + lut.whiteBalance * lutIntensity,
    -1.0,
    1.0
  );

  const userLift = grading?.lift ?? [0, 0, 0];
  const userGamma = grading?.gamma ?? [1, 1, 1];
  const userGain = grading?.gain ?? [1, 1, 1];

  const lift: [number, number, number] = [
    userLift[0] + lut.lift[0] * lutIntensity,
    userLift[1] + lut.lift[1] * lutIntensity,
    userLift[2] + lut.lift[2] * lutIntensity,
  ];
  const gamma: [number, number, number] = [
    clamp(userGamma[0] + (lut.gamma[0] - 1) * lutIntensity, 0.5, 1.8),
    clamp(userGamma[1] + (lut.gamma[1] - 1) * lutIntensity, 0.5, 1.8),
    clamp(userGamma[2] + (lut.gamma[2] - 1) * lutIntensity, 0.5, 1.8),
  ];
  const gain: [number, number, number] = [
    clamp(userGain[0] + (lut.gain[0] - 1) * lutIntensity, 0.5, 1.8),
    clamp(userGain[1] + (lut.gain[1] - 1) * lutIntensity, 0.5, 1.8),
    clamp(userGain[2] + (lut.gain[2] - 1) * lutIntensity, 0.5, 1.8),
  ];

  // Approximate linear gamma/gain/lift average as CSS brightness factor
  const avgLift = (lift[0] + lift[1] + lift[2]) / 3;
  const avgGain = (gain[0] + gain[1] + gain[2]) / 3;
  const avgGamma = (gamma[0] + gamma[1] + gamma[2]) / 3;
  const brightness = clamp(exposure * avgGain * (1 + avgLift * 0.65) * avgGamma ** 0.25, 0.5, 1.8);

  const sepia = clamp(Math.max(0, whiteBalance) * 0.28, 0, 0.45);
  const hueRotateDeg = clamp(whiteBalance < 0 ? whiteBalance * 10 : 0, -14, 0);
  const tintOpacity = clamp(lut.tintOpacity * lutIntensity, 0, 0.35);

  const parts: string[] = [];
  if (Math.abs(brightness - 1) > 0.005) parts.push(`brightness(${brightness.toFixed(3)})`);
  if (Math.abs(contrast - 1) > 0.005) parts.push(`contrast(${contrast.toFixed(3)})`);
  if (Math.abs(saturation - 1) > 0.005) parts.push(`saturate(${saturation.toFixed(3)})`);
  if (sepia > 0.005) parts.push(`sepia(${sepia.toFixed(3)})`);
  if (Math.abs(hueRotateDeg) > 0.1) parts.push(`hue-rotate(${hueRotateDeg.toFixed(1)}deg)`);

  const cssFilter = parts.join(' ');
  const isIdentity = cssFilter.length === 0 && tintOpacity <= 0.003;

  return {
    brightness,
    contrast,
    saturation,
    sepia,
    hueRotateDeg,
    whiteBalance,
    tintColor: lut.tintColor,
    tintOpacity,
    lift,
    gamma,
    gain,
    cssFilter,
    isIdentity,
  };
}

export interface CinematicGradingLayerProps {
  colorGrading?: ColorGradingSpec;
  dof?: DepthOfFieldSpec;
  bloomIntensity?: number;
}

/**
 * Deterministic 2D Cinematic Grading, Optical DoF Falloff, and Selective Bloom Sheen Layer.
 * Zero CSS `@keyframes`, zero `Math.random()`, zero heavy WebGL post-processing passes.
 */
export const CinematicGradingLayer: React.FC<CinematicGradingLayerProps> = ({
  colorGrading,
  dof,
  bloomIntensity = 0,
}) => {
  const grade = computeGradingFilterParams(colorGrading);
  const clampedBloom = clamp(bloomIntensity, 0, 0.8);

  const dofEnabled = Boolean(dof && dof.enabled !== false && dof.aperture > 0);
  const dofBlurPx = dofEnabled
    ? clamp(
        ((dof?.maxBlurPx ?? 5) * (4.0 / Math.max(1.2, dof?.aperture ?? 4.0))),
        0,
        dof?.maxBlurPx ?? 5
      )
    : 0;

  // Inner sharp circle shrinks gently when aperture is wide open (smaller f-stop)
  const dofSharpRadiusPct = dofEnabled
    ? Math.round(clamp(44 + ((dof?.aperture ?? 4) - 1.8) * 3.8, 42, 72))
    : 100;

  const hasTint = grade.tintOpacity > 0.003;
  const hasFilter = grade.cssFilter.length > 0;
  const hasDof = dofBlurPx > 0.35;
  const hasBloom = clampedBloom > 0.005;

  if (!hasTint && !hasFilter && !hasDof && !hasBloom) {
    return null;
  }

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {/* 1. Deterministic Color Grading Filter Pass */}
      {hasFilter ? (
        <AbsoluteFill
          style={{
            backdropFilter: grade.cssFilter,
            WebkitBackdropFilter: grade.cssFilter,
          }}
        />
      ) : null}

      {/* 2. Named LUT / White-Balance Tint Wash */}
      {hasTint ? (
        <AbsoluteFill
          style={{
            backgroundColor: grade.tintColor,
            opacity: grade.tintOpacity,
            mixBlendMode: 'soft-light',
          }}
        />
      ) : null}

      {/* 3. Subtle Cool-Blue Counter-Wash for Negative White Balance */}
      {grade.whiteBalance < -0.05 ? (
        <AbsoluteFill
          style={{
            backgroundColor: '#7FA8D9',
            opacity: clamp(Math.abs(grade.whiteBalance) * 0.14, 0, 0.14),
            mixBlendMode: 'color',
          }}
        />
      ) : null}

      {/* 4. Radial Optical Depth-of-Field Edge Falloff */}
      {hasDof ? (
        <AbsoluteFill
          style={{
            backdropFilter: `blur(${dofBlurPx.toFixed(2)}px)`,
            WebkitBackdropFilter: `blur(${dofBlurPx.toFixed(2)}px)`,
            maskImage: `radial-gradient(ellipse at 50% 44%, transparent ${dofSharpRadiusPct}%, rgba(0,0,0,0.88) 100%)`,
            WebkitMaskImage: `radial-gradient(ellipse at 50% 44%, transparent ${dofSharpRadiusPct}%, rgba(0,0,0,0.88) 100%)`,
          }}
        />
      ) : null}

      {/* 5. Selective Screen-Blend Bloom Sheen */}
      {hasBloom ? (
        <AbsoluteFill
          style={{
            background:
              'radial-gradient(ellipse at 50% 24%, rgba(255, 232, 196, 0.85) 0%, rgba(255, 210, 150, 0.24) 40%, rgba(0, 0, 0, 0) 72%)',
            opacity: clampedBloom * 0.42,
            mixBlendMode: 'screen',
          }}
        />
      ) : null}
    </AbsoluteFill>
  );
};
