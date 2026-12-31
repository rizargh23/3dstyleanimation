---
name: vehicle-animation-system
description: Animate historical land vehicles, hitched draft animals, sailing/rowing vessels, and modern aviation, maritime, and ground tech rigs.
---

# Vehicle Animation System

## Purpose
Move carts, wagons, chariots, dhows, caravels, trucks, aircraft, and naval vessels with physics-inspired secondary motion synced to travel distance, wind, and waves.

## Key APIs & File Paths
- `src/engine/vehicles/historical/vehiclePhysics.ts`: `computeWheelRotation`, `computeSuspensionBounce`, `computeSailBillow`, `computeVesselWaveMotion`, `computeOarStroke`
- `src/engine/vehicles/historical/HistoricalLandVehicle.tsx`: `HistoricalLandVehicle`
- `src/engine/vehicles/historical/HistoricalVessel.tsx`: `HistoricalVessel`
- `src/engine/vehicles/aviation/`: `AircraftFactory`, `StealthFighters`, `B2Spirit`, `CommercialAirliners`
- `src/engine/vehicles/maritime/`: `NavalVessel`, `StylizedOcean`
- `src/engine/vehicles/ground/`: `ArmoredDefenseKit`
- `src/schema/historical.ts`: `HistoricalVehicleKind`, `HistoricalVehicleSpec`

## Minimal Usage
```tsx
const wheelAngle = computeWheelRotation(distanceTraveled, 0.55);
<HistoricalLandVehicle
  spec={{
    vehicleId: 'wagon-1',
    kind: 'supply-wagon',
    startPosition: [-6, 0, 0],
    endPosition: [6, 0, 0],
    rotationY: Math.PI / 2,
    wheelRadius: 0.55,
    suspensionBounce: 0.35,
    hitchedAnimalKind: 'ox',
    hitchedAnimalCount: 2,
  }}
  progress={progress}
  timeSec={timeSec}
/>
```

## Configuration Options
- Land vehicles: `horse-cart`, `supply-wagon`, `royal-carriage`, `war-chariot`, `vintage-truck`. Supports `wheelRadius`, `suspensionBounce`, `hitchedAnimalKind` (`horse|ox|camel`), `hitchedAnimalCount` (`1|2`), `passengerCharacterIds`, `alignToTerrain`.
- Vessels: `sailing-dhow`, `sailing-caravel`, `sailing-junk`, `rowing-boat`. Supports `sailWindScale`, wave pitch/bob via `getWaterWaveHeight`, and synchronized oar strokes.
- Tech history: use `techEntities` with aviation blueprints, `NavalVessel`, or `ArmoredDefenseKit` inside `createTechScene()`.

## Determinism Rule
Wheel rotation derives strictly from arc distance / `wheelRadius`. Suspension, sail billow, oar cycles, and vessel bob compute purely from `progress` and `timeSec`—zero `useFrame()`, zero `Math.random()`.

## Performance Notes
- Keep `eraYear` populated on `HistoricalVehicleSpec` so `validateProductionConsistency()` catches anachronisms.
- Pair `HistoricalVessel` with the same `WaterBodySpec` used by `WaterSurface` so bobbing matches rendered waves 1:1.

