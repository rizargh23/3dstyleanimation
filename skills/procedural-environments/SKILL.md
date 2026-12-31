---
name: procedural-environments
description: Build deterministic terrains, animated wave water surfaces, parallax depth silhouettes, and 4 weather particle modes synced to CPU height samplers.
---

# Procedural Environments

## Purpose
Ground characters, architecture, and vehicles on cohesive procedural landforms, wave-synced water, layered distant horizons, and ambient weather.

## Key APIs & File Paths
- `src/engine/environment/ProceduralTerrain.tsx`: `ProceduralTerrain`, `getTerrainHeight`, `getTerrainNormal`, `disposeProceduralTerrainCache`
- `src/engine/environment/WaterSurface.tsx`: `WaterSurface`, `getWaterWaveHeight`
- `src/engine/environment/AtmosphericParticles.tsx`: `AtmosphericParticles3D`, `AtmosphericParticleMode`
- `src/engine/environment/SetDressing.tsx`: `DepthSilhouetteBackdrop`
- `src/schema/quality.ts`: `ProceduralTerrainSpec`, `WaterBodySpec`

## Minimal Usage
```tsx
const terrain: ProceduralTerrainSpec = {
  kind: 'alpine-valley', width: 96, depth: 96, heightScale: 6.0, flatCenterRadius: 6, seed: 4201,
};
const groundY = getTerrainHeight(x, z, terrain);
<ProceduralTerrain spec={terrain} />
<WaterSurface spec={{ width: 64, depth: 64, waveHeight: 0.18, enablePlanarReflection: quality.planarReflections }} timeSec={timeSec} />
<AtmosphericParticles3D mode="snow" count={160} timeSec={timeSec} windStrength={0.7} />
```

## Configuration Options
- Terrain kinds: `rolling-hills`, `alpine-valley`, `desert-dunes`, `coastal-cliff`, `river-valley`, `flat-courtyard`. Key fields: `width`, `depth`, `segments`, `heightScale`, `seed`, `materialPreset`, `flatCenterRadius`, `yOffset`.
- Water (`WaterBodySpec`): `position`, `width`, `depth`, `color`, `deepColor`, `foamColor`, `waveHeight`, `waveSpeed`, `flowDirection`, `enablePlanarReflection`, `reflectionOpacity`.
- Weather modes (`AtmosphericParticleMode`): `dust`, `embers`, `snow`, `rain`.

## Determinism Rule
`getTerrainHeight`, `getTerrainNormal`, and `getWaterWaveHeight` are pure Node/Vitest-safe samplers matching the GPU vertex displacement 1:1. Weather particles update strictly from `timeSec` with zero `useFrame()` and zero `Math.random()`.

## Performance Notes
- Use `flatCenterRadius` so hero characters and architecture sit flush without manual per-prop Y tuning.
- Scale particle counts with `quality.particleMultiplier` (`ultra: 1.3`, `high: 1.0`, `medium: 0.75`, `low: 0.4`).
- Call `disposeProceduralTerrainCache()` when disposing unused terrain geometries.

