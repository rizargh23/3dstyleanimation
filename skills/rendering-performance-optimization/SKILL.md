---
name: rendering-performance-optimization
description: Tune WebGL shadow, reflection, PBR, instancing, and particle budgets using 5 quality profiles, live renderer telemetry, and safe GPU cache disposal.
---

# Rendering Performance Optimization

## Purpose
Keep Remotion ANGLE and CPU renders fast and leak-free across short 9:16 reels and complex multi-system historical scenes.

## Key APIs & File Paths
- `src/engine/core/qualityProfiles.ts`: `QUALITY_PROFILES`, `resolveQualityProfile`, `collectRendererTelemetry`, `SceneTelemetryStats`
- `src/schema/quality.ts`: `QualityProfileId`, `QualityProfileConfig`
- Cache disposal: `disposePbrMaterialCaches()` (`src/engine/core/pbrMaterials.ts`), `disposeProceduralTerrainCache()` (`src/engine/environment/ProceduralTerrain.tsx`)

## Minimal Usage
```ts
const quality = resolveQualityProfile(scene.qualityProfile ?? 'adaptive', sceneComplexity);
const stats = collectRendererTelemetry(gl, scene);
// stats: { drawCalls, triangles, geometries, textures, meshCount, instancedMeshCount, totalInstances }
```

## Configuration Options
- 5 profiles (`QualityProfileId`):
  - `ultra`: `2048` shadow, planar reflections (`0.65x`), triplanar on, `1200` instances, `1.3x` particles.
  - `high` (default): `2048` shadow, planar reflections (`0.5x`), triplanar off, `600` instances, `1.0x` particles.
  - `medium`: `1024` shadow, planar reflections off, PBR normals on, `300` instances, `0.75x` particles.
  - `low`: `512` shadow, reflections/PBR normals/bloom/DoF/god rays off, `120` instances, `0.4x` particles.
  - `adaptive`: selects `ultra` (`<18`), `high` (`<45`), `medium` (`<95`), or `low` (`>=95`) from scene complexity.

## Determinism Rule
Select the quality profile deterministically per scene before rendering—never throttle dynamically based on frame wall-clock time, and keep zero `useFrame()` / zero `Math.random()`.

## Performance Notes
- Keep one persistent `<ThreeCanvas>` across scene cuts inside `<StoryboardRunner>` to avoid WebGL context loss and shader recompilation stalls.
- Batch trees, rocks, scrub, and herds with `InstancedScatter` and `AnimalHerdInstanced` so `drawCalls` stay low even with hundreds of objects.
- Always dispose manually created `BufferGeometry`, `ShaderMaterial`, and `WebGLRenderTarget` instances in `useEffect` cleanup.

