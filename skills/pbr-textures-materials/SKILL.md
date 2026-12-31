---
name: pbr-textures-materials
description: Generate procedural PBR texture sets (Sobel normal, roughness, metalness, AO, bump) with aging wear, triplanar scaling, and 3 material modes.
---

# PBR Textures & Materials

## Purpose
Upgrade stone, wood, metal, cloth, cobble, leather, and snow surfaces from flat cel tones to rich procedural PBR or hybrid stylized-PBR without external bitmap downloads.

## Key APIs & File Paths
- `src/engine/core/pbrMaterials.ts`: `getProceduralPbrSet`, `getHybridPbrMaterial`, `disposePbrMaterialCaches`, `ProceduralPbrTextureSet`, `HybridPbrMaterialOptions`
- `src/schema/quality.ts`: `MaterialMode`, `PbrMaterialPresetId`
- `src/engine/core/materials.tsx`: `LightingMoodParams`, `getToonGradientMap`, `useLightingMood`

## Minimal Usage
```tsx
const material = useMemo(
  () =>
    getHybridPbrMaterial({
      preset: 'aged-stone',
      mode: 'hybrid-stylized-pbr',
      repeat: [2, 2],
      aging: 0.45,
      triplanar: quality.triplanarMapping,
      mood,
    }),
  [mood, quality.triplanarMapping]
);
```

## Configuration Options
- 10 presets: `aged-stone`, `weathered-wood`, `bronze-patina`, `forged-iron`, `woven-linen`, `wet-cobble`, `sandstone`, `polished-marble`, `leather-worn`, `packed-snow`.
- 3 `MaterialMode`s: `cel-shaded` (default BTD look), `hybrid-stylized-pbr` (cel lighting warmth + subtle PBR relief), `cinematic-pbr` (full normal/roughness/AO response).
- Surface tuning: `color`, `repeat`, `aging` (`0..1`), `roughness`, `metalness`, `emissive`, `emissiveIntensity`, `opacity`, `doubleSided`, `triplanar`, `triplanarScale`.

## Determinism Rule
All procedural albedo, Sobel normal, roughness, metalness, AO, and bump `DataTexture` maps are generated from deterministic `fbm2D` noise and preset seeds—zero `Math.random()`, zero `useFrame()`.

## Performance Notes
- Reuse cached materials via `getHybridPbrMaterial` / `getProceduralPbrSet` instead of instantiating per-mesh textures.
- Disable `pbrNormalMaps` on `low` profile and restrict `triplanar` to `ultra` profile.
- Call `disposePbrMaterialCaches()` on test teardown or long-running studio cleanup to release GPU textures.

