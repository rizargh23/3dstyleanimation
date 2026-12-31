---
name: volumetric-lighting
description: Render deterministic Fresnel-faded additive god rays and lightweight volumetric light cones for atmospheric depth, dusk shafts, and spotlight beams.
---

# Volumetric Lighting

## Purpose
Add readable sunbeams, window shafts, campfire haze, and spotlight cones that tie characters and architecture into the scene atmosphere without raymarching.

## Key APIs & File Paths
- `src/engine/core/VolumetricGodRays.tsx`: `VolumetricGodRays`
- `src/engine/environment/VolumetricLightCone.tsx`: `VolumetricLightCone`
- `src/schema/quality.ts`: `GodRaysSpec`

## Minimal Usage
```tsx
<VolumetricGodRays
  spec={{
    position: [12, 16, -14],
    target: [0, 1.2, 0],
    color: '#FFE5B4',
    intensity: 0.42,
    rayCount: 5,
    length: 14,
    spread: 0.55,
  }}
  timeSec={timeSec}
/>
<VolumetricLightCone position={[0, 4.2, -1]} length={4.5} radius={1.2} />
```

## Configuration Options
- `VolumetricGodRays` (`GodRaysSpec`): `position`, `target` (default `[0,0,0]`), `color` (default `'#FFE5B4'`), `intensity` (default `0.42`), `rayCount` (clamped `4..7`), `length` (default `14`), `spread` (default `0.55`).
- `VolumetricLightCone`: `position`, `rotation`, `length` (default `2.6`), `radius` (default `0.65`), `color` (default `'#FFE0A3'`), `opacityMultiplier` (default `1.0`; scales with active theme `mood.volumetricOpacity`).

## Determinism Rule
Shaft fan layout uses seeded PRNG (`createRng` + `hashString`), and shader shimmer (`uTime`) is updated inside `useLayoutEffect` purely from `timeSec`. Zero `useFrame()`, zero `Math.random()`.

## Performance Notes
- `VolumetricLightCone` costs 1 additive draw call with zero raymarching.
- `VolumetricGodRays` renders 4–7 fanned meshes at `renderOrder={4}`; gate behind `quality.godRaysEnabled` (disabled automatically on `low`).
- Keep `intensity` subtle (`0.28..0.5`) so foreground facial/wardrobe contrast and subtitles remain crisp.

