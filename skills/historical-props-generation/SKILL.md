---
name: historical-props-generation
description: Compose era-authentic streets, fortifications, courtyards, interiors, and diegetic manuscripts with 10 architecture kits, 14 props, aging, and Sable outlines.
---

# Historical Props Generation

## Purpose
Dress scenes with recognizable historical silhouettes—adobe towns, palace arches, watch towers, markets, lanterns, astrolabes, and scrolls—without cluttering hero reads.

## Key APIs & File Paths
- `src/engine/architecture/HistoricalArchitecture.tsx`: `HistoricalArchitecture`, `HistoricalArchitectureProps`
- `src/engine/props/HistoricalObjects.tsx`: `HistoricalObject`, `HistoricalObjectProps`
- `src/engine/props/DiegeticDocumentProp.tsx`: `DiegeticDocumentProp`
- `src/schema/historical.ts`: `ArchitectureKind`, `ArchitecturePlacementSpec`, `HistoricalPropKind`, `HistoricalPropSpec`

## Minimal Usage
```tsx
<HistoricalArchitecture
  spec={{
    id: 'gate-1', kind: 'palace-arch', position: [0, 0, -9],
    materialPreset: 'sandstone', agingLevel: 0.4, warmWindows: true,
  }}
/>
<HistoricalObject
  spec={{ kind: 'astrolabe-stand', position: [1.5, 0, -2], agingLevel: 0.3 }}
  timeSec={timeSec}
/>
```

## Configuration Options
- 10 architecture kits: `adobe-house`, `stone-house`, `timber-house`, `palace-arch`, `dome-pavilion`, `fortification-wall`, `watch-tower`, `stone-bridge`, `cobble-road`, `market-stall`.
- 14 historical props: `wooden-table`, `wooden-chair`, `wooden-bench`, `woven-rug`, `treasure-chest`, `amphora-cluster`, `woven-baskets`, `wooden-barrel`, `oil-lantern`, `astrolabe-stand`, `bookshelf-scrolls`, `market-crates`, `anvil-forge`, `wooden-plow`.
- Shared styling: `position`, `rotationY`, `scale`, `primaryColor`, `secondaryColor`, `agingLevel` (`0..1`), `materialPreset`, `warmWindows`, `segments`.

## Determinism Rule
All geometry, window glow pulses, and lantern emissives derive from deterministic props and `timeSec`. Zero `useFrame()`, zero `Math.random()`.

## Performance Notes
- Reserve crisp Sable outlines for hero props and near-ground architecture; keep background walls low-segment using `segments`.
- Use `agingLevel: 0.25..0.55` and `warmWindows: true` on twilight/night shots for immediate depth separation.

