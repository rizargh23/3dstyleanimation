---
name: cinematic-color-grading
description: Apply deterministic cinematic color grading with 6 LUT presets, Lift/Gamma/Gain, white balance, exposure, depth-of-field blur, and film grain.
---

# Cinematic Color Grading

## Purpose
Unify every 3D shot into a cohesive documentary look using reusable LUT presets, ASC-CDL-style Lift/Gamma/Gain controls, subtle optical DoF falloff, and calibrated grain.

## Key APIs & File Paths
- `src/overlays/layout/CinematicGradingLayer.tsx`: `CinematicGradingLayer`, `COLOR_LUT_PRESETS`, `computeGradingFilterParams`, `ColorLutPresetParams`
- `src/overlays/layout/FinishingLayer.tsx`: `FinishingLayer`
- `src/engine/core/webglPostPass.ts`: `createCinematicGradeMaterial`, `createDepthOfFieldMaterial`
- `src/schema/quality.ts`: `ColorGradingSpec`, `ColorLutPresetId`, `DepthOfFieldSpec`

## Minimal Usage
```tsx
<FinishingLayer
  finishing={theme.finishing}
  colorGrading={{
    lutPreset: 'fajr-cinematic',
    lutIntensity: 0.65,
    exposure: 1.02,
    contrast: 1.06,
    whiteBalance: 0.12,
  }}
  dof={{ focusDistance: 7.5, aperture: 2.8, maxBlurPx: 4 }}
  bloomEnabled={quality.bloomEnabled}
/>
```

## Configuration Options
- 6 LUT presets: `none`, `fajr-cinematic`, `warm-parchment`, `alpine-cold`, `nocturne-teal`, `archival-sepia`.
- Grading (`ColorGradingSpec`): `exposure`, `contrast` (`0.6..1.5`), `saturation` (`0..1.8`), `whiteBalance` (`-1..+1`), `lift`, `gamma`, `gain`, `lutPreset`, `lutIntensity` (`0..1`, default `0.65`).
- DoF (`DepthOfFieldSpec`): `enabled`, `focusDistance` (meters), `aperture` (f-stop `1.8..16`), `maxBlurPx` (default `5`).
- WebGL alternative: `createCinematicGradeMaterial(grading)` and `createDepthOfFieldMaterial()` for GPU shader passes.

## Determinism Rule
Film grain uses a deterministic PRNG tile (`160×160`) shifted by `useCurrentFrame()`; LUT math and CSS/shader parameters contain zero CSS animations, zero `useFrame()`, and zero `Math.random()`.

## Performance Notes
- Default `FinishingLayer` runs as a lightweight 2D overlay—safe for multi-minute 1080p renders with zero extra WebGL passes.
- Keep `dof.maxBlurPx <= 5` so cel outlines and subtitles remain crisp.

