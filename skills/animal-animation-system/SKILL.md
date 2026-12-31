---
name: animal-animation-system
description: Rig and animate 11 articulated animal species with distinct biomechanical gaits (horse trot vs camel pace, bird flight) and GPU-instanced herds.
---

# Animal Animation System

## Purpose
Populate historical battles, caravans, farms, skies, and rivers with anatomically plausible animals and coordinated flocks or herds.

## Key APIs & File Paths
- `src/engine/animals/animalGaits.ts`: `computeAnimalGaitPose`, `SPECIES_DEFAULT_CATEGORY`, `SPECIES_SURFACE_MAP`, `mapAnimalSurfaceToTexture`, `isBirdSpecies`
- `src/engine/animals/ArticulatedAnimal.tsx`: `ArticulatedAnimal`, `ArticulatedAnimalProps`
- `src/engine/animals/AnimalHerdInstanced.tsx`: `AnimalHerdInstanced`, `generateHerdInstances`
- `src/schema/animals.ts`: `AnimalSpeciesId`, `AnimalGaitType`, `AnimalCategory`, `AnimalSurfaceKind`, `AnimalPlacementSpec`, `AnimalHerdSpec`

## Minimal Usage
```ts
const pose = computeAnimalGaitPose('camel', 'pace', timeSec, 1.0);
// Scene usage:
<ArticulatedAnimal spec={{ animalId: 'camel-1', species: 'camel', gait: 'pace', startPosition: [0, 0, 0], rotationY: 0 }} timeSec={timeSec} />
```

## Configuration Options
- 11 species: `horse`, `camel`, `elephant`, `dog`, `wolf`, `sheep`, `ox`, `eagle`, `dove`, `raven`, `crocodile`.
- Gaits: `idle`, `walk`, `trot`, `gallop`, `pace`, `amble`, `graze`, `fly`, `glide`, `land`, `jump`, `swim`, `turn`.
- Species accuracy: horse uses diagonal `trot`/`gallop`; camel uses lateral `pace` (validator warns on camel `gallop`/`trot`); birds use `fly`/`glide`/`land`.
- Surface kinds: `fur`, `feathers`, `scales`, `skin`, `wool` mapped deterministically to procedural textures.

## Determinism Rule
All leg articulation, wingbeats, spine pitch, and herd avoidance positions compute purely from `timeSec` and seeded PRNG inside `useLayoutEffect`—zero `useFrame()`, zero `Math.random()`.

## Performance Notes
- Use `ArticulatedAnimal` for hero/foreground animals (mounts, drafted pairs, close-ups).
- Switch to `AnimalHerdInstanced` for groups of `6+` animals; `maxInstances` defaults to `256`.

