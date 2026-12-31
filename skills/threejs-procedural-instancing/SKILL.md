---
name: threejs-procedural-instancing
description: Render large deterministic foliage, boulder, scrub, and animal herds with GPU InstancedMesh, spatial chunking, exclusion zones, and distance LOD.
---

# Three.js Procedural Instancing

## Purpose
Populate forests, olive groves, rocky slopes, deserts, and moving herds using a handful of draw calls instead of individual meshes.

## Key APIs & File Paths
- `src/engine/environment/InstancedScatter.tsx`: `InstancedScatter`, `generateScatterInstances`, `ScatterInstance`, `InstancedScatterProps`
- `src/engine/animals/AnimalHerdInstanced.tsx`: `AnimalHerdInstanced`, `generateHerdInstances`, `HerdInstanceRecord`, `AnimalHerdInstancedProps`
- `src/schema/quality.ts`: `InstancedScatterKind`, `InstancedScatterSpec`
- `src/schema/animals.ts`: `AnimalHerdSpec`

## Minimal Usage
```tsx
<InstancedScatter
  spec={{
    kind: 'olive-trees',
    count: 140,
    seed: 101,
    areaWidth: 48,
    areaDepth: 48,
    excludeZones: [[0, 0, 6]],
    alignToTerrain: true,
    lodNear: 18,
    lodFar: 55,
  }}
  terrain={scene.stage.terrain}
  maxInstances={quality.maxInstancedCount}
  timeSec={timeSec}
  windStrength={0.6}
/>
```

## Configuration Options
- Scatter kinds: `pine-trees`, `olive-trees`, `palm-trees`, `boulders`, `grass-tufts`, `desert-scrub`.
- Spatial layout: `areaWidth`, `areaDepth`, `center`, `minRadius`, `scaleRange`, `excludeZones` (`[x, z, radius]`), `alignToTerrain`.
- Chunking & culling: scatter records store `chunkKey` (`8×8m` grid cells); herds relax spacing in 2 deterministic passes and slice to `maxInstances` (default `256` for herds).
- LOD: `lodNear`, `lodFar`, and `cameraPos` (for herd distance culling).

## Determinism Rule
Drive wind sway and herd motion solely from `timeSec` (derived from `useCurrentFrame() / fps`) and seeded PRNG (`seed`). Update `InstancedMesh` matrices and colors in `useLayoutEffect` with zero `useFrame()` and zero `Math.random()`.

## Performance Notes
- Cap counts via `quality.maxInstancedCount` (`ultra: 1200`, `high: 600`, `medium: 300`, `low: 120`).
- Keep `excludeZones` tight around roads, buildings, and hero staging so hero silhouettes stay clean without wasting instances.

