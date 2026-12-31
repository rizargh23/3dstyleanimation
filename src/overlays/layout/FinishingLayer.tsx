import type React from 'react';
import { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { createRng } from '../../engine/core/prng';
import type { ColorGradingSpec, DepthOfFieldSpec } from '../../schema/quality';
import type { FinishingConfig } from '../../schema/theme';
import { CinematicGradingLayer } from './CinematicGradingLayer';

interface GrainDot {
  x: number;
  y: number;
  size: number;
  light: boolean;
  alpha: number;
}

const GRAIN_TILE_SIZE = 160;

/**
 * 100% Deterministic 2D Cinematic Finishing Layer (v3.0 — Fern/LEMMiNO Documentary Polish).
 * Combines theme-calibrated vignette, subtle color grade wash, soft emissive glow sheen,
 * and zero-CSS-animation deterministic film grain driven strictly by `useCurrentFrame()` + PRNG.
 * Zero heavy WebGL post-processing passes (safe for 10–15 min 16:9 renders).
 */
export const FinishingLayer: React.FC<{
  finishing: FinishingConfig;
  disabled?: boolean;
  colorGrading?: ColorGradingSpec;
  dof?: DepthOfFieldSpec;
  bloomEnabled?: boolean;
  bloomIntensity?: number;
}> = ({
  finishing,
  disabled = false,
  colorGrading,
  dof,
  bloomEnabled = true,
  bloomIntensity,
}) => {
  const frame = useCurrentFrame();

  // Pre-bake a lightweight deterministic 160x160 grain tile once (zero per-frame allocations)
  const grainDots = useMemo<GrainDot[]>(() => {
    const rng = createRng(48271);
    const dots: GrainDot[] = [];
    for (let i = 0; i < 160; i++) {
      dots.push({
        x: Math.floor(rng() * GRAIN_TILE_SIZE),
        y: Math.floor(rng() * GRAIN_TILE_SIZE),
        size: rng() > 0.72 ? 2 : 1,
        light: rng() > 0.5,
        alpha: 0.35 + rng() * 0.55,
      });
    }
    return dots;
  }, []);

  if (disabled) return null;

  // Deterministic frame-locked tile offset (simulates 24/30fps organic film grain without Math.random)
  const frameRng = createRng(frame * 7919 + 104729);
  const offsetX = Math.floor(frameRng() * GRAIN_TILE_SIZE);
  const offsetY = Math.floor(frameRng() * GRAIN_TILE_SIZE);

  const vignetteOp = Math.max(0, Math.min(0.65, finishing.vignetteOpacity));
  const grainOp = Math.max(0, Math.min(0.12, finishing.filmGrainOpacity));
  const gradeOp = Math.max(0, Math.min(0.22, finishing.gradeTintOpacity));
  const glowOp = Math.max(0, Math.min(0.35, finishing.softGlowIntensity));

  const effectiveBloomIntensity = bloomEnabled ? (bloomIntensity ?? 0) : 0;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {/* 0. v4.0 Cinematic Color Grading, Optical DoF Falloff & Selective Bloom */}
      <CinematicGradingLayer
        colorGrading={colorGrading}
        dof={dof}
        bloomIntensity={effectiveBloomIntensity}
      />

      {/* 1. Subtle Theme Color Grade Wash */}
      {gradeOp > 0.002 ? (
        <AbsoluteFill
          style={{
            backgroundColor: finishing.gradeTintColor,
            opacity: gradeOp,
            mixBlendMode: 'soft-light',
          }}
        />
      ) : null}

      {/* 2. Soft Atmospheric Bloom Accent */}
      {glowOp > 0.005 ? (
        <AbsoluteFill
          style={{
            background: `radial-gradient(ellipse at 50% 28%, ${finishing.gradeTintColor} 0%, rgba(0,0,0,0) 64%)`,
            opacity: glowOp * 0.42,
            mixBlendMode: 'screen',
          }}
        />
      ) : null}

      {/* 3. Theme-Adaptive Cinematic Vignette (gentle on daylight, rich on crisis) */}
      {vignetteOp > 0.005 ? (
        <AbsoluteFill
          style={{
            background: `radial-gradient(ellipse at 50% 46%, rgba(0,0,0,0) 50%, rgba(10, 12, 16, ${vignetteOp.toFixed(3)}) 100%)`,
          }}
        />
      ) : null}

      {/* 4. Deterministic Frame-Locked 2D Film Grain Tile */}
      {grainOp > 0.002 ? (
        <svg
          width="100%"
          height="100%"
          style={{
            position: 'absolute',
            inset: 0,
            opacity: grainOp,
            mixBlendMode: 'overlay',
          }}
          aria-hidden="true"
        >
          <defs>
            <pattern
              id="btdFilmGrainPattern"
              width={GRAIN_TILE_SIZE}
              height={GRAIN_TILE_SIZE}
              patternUnits="userSpaceOnUse"
              patternTransform={`translate(${offsetX}, ${offsetY})`}
            >
              {grainDots.map((dot, idx) => (
                <rect
                  key={idx}
                  x={dot.x}
                  y={dot.y}
                  width={dot.size}
                  height={dot.size}
                  fill={dot.light ? '#F5F2EA' : '#121318'}
                  fillOpacity={dot.alpha}
                />
              ))}
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#btdFilmGrainPattern)" />
        </svg>
      ) : null}
    </AbsoluteFill>
  );
};
