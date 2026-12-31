---
name: planar-reflections
description: Add deterministic real-time planar reflections on wet floors, courtyards, and water using a mirrored camera and WebGLRenderTarget in useLayoutEffect.
---

# Planar Reflections

## Purpose
Render crisp mirrored reflections of characters, lanterns, and architecture on wet cobblestone, polished marble, puddles, or calm water surfaces.

## Key APIs & File Paths
- `src/engine/core/PlanarReflectionFloor.tsx`: `PlanarReflectionFloor`, `PlanarReflectionFloorProps`
- `src/engine/environment/WaterSurface.tsx`: `WaterSurface` (optional `enablePlanarReflection` integration)
- `src/engine/core/qualityProfiles.ts`: `planarReflections`, `planarReflectionScale`

## Minimal Usage
```tsx
<PlanarReflectionFloor
  position={[0, 0, 0]}
  width={28}
  depth={28}
  baseColor="#2A3342"
  puddleMask
  reflectionStrength={0.42}
  resolutionScale={quality.planarReflectionScale || 0.5}
  enabled={quality.planarReflections}
  timeSec={timeSec}
/>
```

## Configuration Options
- Geometry & placement: `position`, `width`, `depth`.
- Surface response: `baseColor`, `puddleMask` (breaks reflection across wet/dry patches), `reflectionStrength` (`0..1`, default `0.42`).
- Render target: `resolutionScale` (clamped to `0.25..1.0`, default `0.5`), `enabled` (defaults to `true`).
- Graceful fallback: when `enabled === false`, skips creating the `WebGLRenderTarget` and renders a fast single-pass Fresnel wet-sheen floor.

## Determinism Rule
The mirrored `PerspectiveCamera` projection, oblique clip plane, and `WebGLRenderTarget` render pass run strictly inside `useLayoutEffect` driven by `timeSec` and the current Remotion frame camera—zero `useFrame()`, zero `Math.random()`.

## Performance Notes
- Planar reflection doubles geometry cost for the reflected scene; keep `resolutionScale` at `0.5` (`high`) or `0.65` (`ultra`).
- Automatically disabled on `medium` and `low` profiles via `quality.planarReflections`.
- Avoid stacking multiple active planar reflection floors in the same view.

