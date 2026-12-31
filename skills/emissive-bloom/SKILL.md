---
name: emissive-bloom
description: Add lightweight emissive glow halos for lanterns, torches, windows, and engines plus selective bloom extraction and separable blur shaders.
---

# Emissive Bloom

## Purpose
Create warm optical bloom around flames, glowing windows, screens, and jet afterburners without heavy full-frame post-processing bottlenecks.

## Key APIs & File Paths
- `src/engine/core/VolumetricGodRays.tsx`: `EmissiveBloomHalo`
- `src/engine/core/webglPostPass.ts`: `createSelectiveBloomExtractMaterial`, `createSeparableBlurMaterial`
- `src/overlays/layout/FinishingLayer.tsx`: `FinishingLayer` (`bloomEnabled`, `bloomIntensity`)

## Minimal Usage
```tsx
<EmissiveBloomHalo
  position={[2.4, 1.8, -1.2]}
  color="#FFD28A"
  size={1.6}
  intensity={0.65}
  timeSec={timeSec}
/>

// Optional WebGL selective bloom pass materials
const extractMat = createSelectiveBloomExtractMaterial(0.85);
const blurMat = createSeparableBlurMaterial();
```

## Configuration Options
- `EmissiveBloomHalo`: `position`, `color` (default `'#FFD28A'`), `size` (default `1.6`), `intensity` (default `0.65`), `timeSec`.
- `createSelectiveBloomExtractMaterial(threshold)`: extracts pixels brighter than luminance threshold (default `0.85`).
- `createSeparableBlurMaterial()`: single-axis Gaussian blur shader for horizontal/vertical ping-pong passes.
- `FinishingLayer`: `bloomEnabled`, `bloomIntensity` for zero-cost 2D sheen overlay.

## Determinism Rule
Halo flicker pulse is a pure trigonometric function of `timeSec` and world position (`position[0]`, `position[2]`). Zero `useFrame()` and zero `Math.random()`.

## Performance Notes
- Prefer `EmissiveBloomHalo` billboard sprites (1 draw call each, shared `getGlowHaloTexture()`) for lanterns, torches, and engines on CPU/ANGLE Remotion renders.
- Use `createSelectiveBloomExtractMaterial` + `createSeparableBlurMaterial` only on `ultra`/`high` shots or when `quality.bloomEnabled` is `true`.

