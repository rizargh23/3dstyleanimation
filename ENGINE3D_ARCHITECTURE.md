# Engine3D v5.0.0 — Technical Architecture

> **Source of Truth** for the unified **Engine3D × BeforeTheDawn** procedural cinematic 3D animation ecosystem (`@before-the-dawn/engine-3d` / `3dstyleanimation`).

---

## 1. Core Architectural Invariants

1. **100% Frame-Deterministic Execution:** Every animation, shader uniform (`uTime`), particle, animal gait, vehicle wheel, camera spline, planar reflection pass, and film grain tile is computed strictly from Remotion `useCurrentFrame()` and seeded PRNG (`src/engine/core/prng.ts`). **Zero `useFrame()`, zero `Math.random()`, zero CSS `@keyframes`.**
2. **Single Persistent `<ThreeCanvas>`:** One WebGL context (`gl={{ localClippingEnabled: true }}`) wraps `<Sequence layout="none">` scene boundaries to eliminate WebGL context churn across 60–120s short-form and 10–15 min documentary renders.
3. **Authoritative BeforeTheDawn Visual Standard:**
   - **Shading Strategy:** Default **`hybrid-stylized-pbr`** (3-band chromatic cel-shading + Sable outline weight hierarchy + procedural PBR normal/roughness/AO/aging maps) with opt-in **`cel-shaded`** (lightweight) and **`cinematic-pbr`** (`MeshStandardMaterial` full PBR + triplanar mapping).
   - **Brand Identity:** Fajr Sky Palette (`#131B2E`, `#2E4369`, `#E8A86B`, `#D9856C`, `#F4F6FA`), **Poppins + Inter** loaded via `BrandFontsLoader`, corner tag **`"BTD"`**, and **Option 1 Uniform Single-Color (`#F4F6FA`) Clean No-Box Stroke (`cinematic-stroke`)** subtitles inside `Y = 1240–1420px`.
   - **Character Standard:** `HEAD_FACE_PRESET` v3.3 (`[0.44, 0.52, 0.43]`, decal `[0.40, 0.45]`), Dual-Policy (`faceless` / `facial`), 9 calibrated skin tones, Smooth Organic Rig v3.5+ (`OutlinedCapsule` / `OutlinedSphere` + ankle pitch + counter-twist), and mandatory era-accurate `outfitStyle` (11 silhouettes + 7 back accessories).
4. **Resource Disposal & Caching:** Geometries, procedural textures, PBR map sets, and outline shader materials are pooled in deterministic `Map` caches and released via `disposeEngineCaches()` / `disposePbrMaterialCaches()`. Ephemeral `WebGLRenderTarget`s (planar reflection) dispose on React unmount.

---

## 2. Layered System Map

```mermaid
flowchart TD
  S[Schema Layer<br/>theme · rig · animals · historical · quality · tech · storyboard · validate] --> C[Core Rendering Layer<br/>prng · themes · textures · pbrMaterials · qualityProfiles · materials · LightingRig · PlanarReflectionFloor · VolumetricGodRays · webglPostPass]
  C --> E[Procedural World Layer<br/>ProceduralTerrain · WaterSurface · InstancedScatter · SetDressing · InteriorRoomKit · AtmosphericParticles]
  C --> A[Actors & Assets Layer<br/>CharacterRig + WardrobeMeshes + characterTemplates<br/>ArticulatedAnimal + animalGaits + AnimalHerdInstanced<br/>HistoricalLandVehicle + HistoricalVessel<br/>HistoricalArchitecture + HistoricalObjects<br/>HardSurface / Aviation / Maritime / Ground Tech]
  E --> R[Scene Runner & Choreography<br/>CameraDirector · CinematicShotSequencer · StoryboardRunner · sceneTemplates]
  A --> R
  R --> O[Editorial & Finishing Layer<br/>CinematicGradingLayer · FinishingLayer · SceneTransition · Cutaway2D · Callout3DOverlay · Subtitles · EndCard]
```

---

## 3. Module Contracts

| Domain | Primary Files | Responsibilities |
| :--- | :--- | :--- |
| **Schema & Validation** | `src/schema/{theme,rig,animals,historical,quality,tech,storyboard,builders,validate}.ts` | Declarative storyboard types, builders, Dual-Policy enforcement, attire authenticity guardrails, and `validateProductionConsistency()`. |
| **Rendering & PBR** | `src/engine/core/{textures,materials,pbrMaterials,qualityProfiles,LightingRig,PlanarReflectionFloor,VolumetricGodRays,webglPostPass}.ts(x)` | 16 base + 10 PBR preset texture sets (Albedo/Normal/Roughness/Metallic/AO/Height/Aging), triplanar mapping, 5 quality profiles (`ultra`/`high`/`medium`/`low`/`adaptive`), mirrored-camera planar reflection RT, volumetric god rays, and standalone GLSL post-pass builders. |
| **Procedural World** | `src/engine/environment/{ProceduralTerrain,WaterSurface,InstancedScatter,SetDressing,InteriorRoomKit,DesertTerrain,TechEnvironments,AtmosphericParticles}.tsx` | Deterministic `getTerrainHeight(x,z)` / `getTerrainNormal(x,z)`, wave/foam water bodies, frustum-culled GPU-instanced scatter with exclusion zones & LOD, 4 weather modes (`dust`/`embers`/`snow`/`rain`), Firewatch silhouettes. |
| **Characters** | `src/engine/character/{CharacterRig,WardrobeMeshes,HeadAndFace,Headgear,HandProps,FacialDecal,skinTones,rigConfig,characterTemplates}.ts(x)` + `core/animations.ts` | 9 reusable templates, 11 `outfitStyle`, 7 `backAccessory`, 22 headgear, 22 props, 31 actions, multi-clip `actionTrack` blending, `expressionCues`, `speakingWindows`, and `visemeCues`. |
| **Animals & Herds** | `src/engine/animals/{animalGaits,ArticulatedAnimal,AnimalHerdInstanced}.ts(x)` + `mounts/{ArticulatedHorse,ArticulatedCamel}.tsx` | 11 species across mammals/birds/livestock/wild/working/riding/reptiles with anatomically distinct gaits (horse diagonal trot ≠ camel ipsilateral pace ≠ elephant amble), plus GPU-instanced herds/flocks with spatial avoidance & LOD. |
| **Historical Vehicles** | `src/engine/vehicles/historical/{vehiclePhysics,HistoricalLandVehicle,HistoricalVessel}.ts(x)` | 9 historical vehicles (carts, wagons, carriages, chariots, dhow, caravel, junk, rowing boat, vintage truck) with distance-synced wheel rotation, suspension bounce, slope alignment, animal hitching, passenger sockets, wind-billowed sails & oars. |
| **Architecture & Props** | `src/engine/architecture/HistoricalArchitecture.tsx`, `src/engine/props/HistoricalObjects.tsx` | 10 modular architectural kits + 14 everyday/equipment props with procedural aging/edge wear. |
| **Camera & Sequencer** | `src/engine/core/{CameraDirector.tsx,CinematicShotSequencer.ts}`, `src/templates/sceneTemplates.ts` | 35mm focal-length optics (`focalLengthMmToFov`), Quaternion SLERP orientation, crane/arc/reveal/fly-through/aerial/pull-back + OTS/POV/tech cams, `occlusionGuard` (LOS + `roomBounds`), continuity audit, and 8 reusable scene templates. |
| **Color Grading & Overlays** | `src/overlays/layout/{CinematicGradingLayer,FinishingLayer,SafeArea,BrandFonts}.tsx`, `src/overlays/{Subtitles,EndCard}.tsx` | Lift/Gamma/Gain, Contrast, Saturation, White Balance, 6 LUT presets, optical DoF focus/aperture simulation, selective bloom sheen, deterministic film grain, and multi-aspect safe areas. |

---

## 4. Quality Profiles

| Profile | Shadow Map | Planar RT | PBR Normal/Triplanar | Bloom | DoF | God Rays | Max Instances | Particles |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `ultra` | `2048` | Yes (`0.5×`) | Yes / Yes | Yes | Yes | Yes | `1200` | `1.3×` |
| `high` | `2048` | Yes (`0.4×`) | Yes / No | Yes | Yes | Yes | `600` | `1.0×` |
| `medium` | `1024` | Fallback sheen | Yes / No | Yes | Subtle | Yes | `300` | `0.75×` |
| `low` | `512` | Off | Off / No | Off | Off | Off | `120` | `0.4×` |
| `adaptive` | Dynamic | Dynamic | Dynamic | Dynamic | Dynamic | Dynamic | Scaled | Scaled |

---

## 5. Production & Verification Pipeline

1. Author storyboard using `createEpisodeStoryboard()` and the 8 templates in `src/templates/sceneTemplates.ts`.
2. Validate with `validateStoryboard(ep)` and `validateProductionConsistency(ep)`.
3. Verify code integrity: `npm run verify` (`tsc --noEmit` + `biome lint src` + `vitest run`) and determinism check (`0 useFrame()`, `0 Math.random()`).
4. Generate real stills + animated GIF previews with `npm run previews:generate` → `docs/assets/previews/<category>/`.
5. Keep proprietary episode data strictly outside this public engine repository.

---

## 6. V5.0.0 Realism, Physics & Natural Motion Modules

| Domain | Primary Files | Responsibilities |
| :--- | :--- | :--- |
| **Anatomical Proportions** | `src/engine/character/anatomy.ts`, `HeadAndFace.tsx`, `WardrobeMeshes.tsx` | Default `proportionProfile: 'realistic-v5'` (~7.2–7.5 heads tall; male/female/neutral, youth/adult/elder, 4 builds) + `'stylized-v3'` legacy opt-in; sculpted cranium/jaw head geometry; tailored wardrobe fit scaling across all 11 `outfitStyle`s. |
| **Skeleton, Skinning & IK** | `src/engine/rigging/{skeleton,ikSolvers,skinning}.ts(x)` | 29-bone hierarchical skeleton with joint limits, 4-material-group `THREE.SkinnedMesh` body (torso, neck, legs, arms) with CCW outward winding and normalized skin weights (`sum === 1.0`), thin skinned Sable outline, `ArticulatedHandMesh`, synchronous `computeLocalBoneAnchors`, and analytic quaternion IK (`solveTwoBoneIK`, `solveFootGroundIK`, `solveArmHandIK`, `solveLookAtIK`, `solveFullBodyIK`). |
| **Human Locomotion & Balance** | `src/engine/locomotion/{humanLocomotion,balanceSolver,motionBlender}.ts` | 19 states (`walk`, `fast-walk`, `jog`, `run` w/ flight phase, `turn`, `start-move`, `stop-move`, `backward`, `sidestep`, `climb-stairs`, `walk-slope`, `jump`, `land`, `crouch`, `kneel`, `sit`, `stand-up`); heel-strike → flat-stance → toe-off; CoM balance solver; sequenced eye→head→neck→chest→pelvis turns; minimum-jerk quaternion SLERP blending. |
| **Deterministic Physics Kernel** | `src/engine/physics/{deterministicKernel,collisions,secondaryMotion}.ts` | Zero-dependency fixed-timestep (`dt = 1/60s`) semi-implicit Euler, Verlet, clamped spring-damper (`omega*dt <= 1.2`), frame-indexed `simulateDeterministic()` (`frame(N)` direct === sequential `0..N`), capsule/ground/AABB/proximity/ballistic collision solvers, and 8 secondary-motion presets. |
| **Physical Interactions** | `src/engine/interactions/{objectInteraction,characterInteraction}.ts` | 11 object-interaction modes (`pickup`, `hold`, `place`, `carry`, `push`, `pull`, `open-door`, `close-door`, `lift`, `throw`, `catch`) and 8 multi-character modes (`handshake`, `gesture`, `point`, `touch-shoulder`, `help-stand`, `carry-character`, `pass-object`, `group-interact`). |
| **Animal Biomechanics** | `src/engine/animals/animalBiomechanics.ts` | Species mass, spine/neck/tail flexibility, horse walk/trot/canter/gallop/stop, camel pace, elephant amble, bird walk/takeoff/flight/glide/landing, crocodile lateral S-wave, and 4-point terrain slope alignment for all 11 `AnimalSpeciesId`. |
| **Vehicle Dynamics** | `src/engine/vehicles/historical/vehicleDynamics.ts` | Zero-slip wheel integration (`ΔwheelAngle * r === Δdist`), steering angle curvature, 4-corner terrain suspension, rigid animal-hitch coupling, and wind/wave-coupled sailing vessel heel, sail billow, and buoyancy. |
| **Environmental Physics** | `src/engine/environment/environmentPhysics.ts` | Unified `EnvironmentWindField` driving vegetation sway and 7 particle types (`dust`, `leaves`, `rain`, `snow`, `smoke`, `fire`, `debris`). |
| **Organic Materials & Camera** | `src/engine/core/{organicMaterials,cameraPhysics}.ts` | 12 organic material profiles (skin SSS wrap-light, `clearcoat: 0`), `V5_OUTLINE_CALIBRATION`, damped mass-spring camera inertia + event-driven shake (`cameraPhysics` optional on `CameraKeyframe3D`), and `focus-jump` continuity audit. |
| **Realism Validation** | `src/engine/validation/realismValidator.ts` | `validateHumanAnatomy`, `validateLocomotionMetrics`, `validateSimulationDeterminism`, `validateVehicleRealism`, and `validateCameraRealism`. |
