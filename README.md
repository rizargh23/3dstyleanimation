# Engine3D × BeforeTheDawn — Procedural Cinematic 3D Animation Engine (v5.0.0)

[![CI](https://github.com/rizargh23/3dstyleanimation/actions/workflows/ci.yml/badge.svg)](https://github.com/rizargh23/3dstyleanimation/actions/workflows/ci.yml)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue)](https://www.typescriptlang.org/)
[![Remotion](https://img.shields.io/badge/Remotion-4.0-blueviolet)](https://www.remotion.dev/)
[![Three.js](https://img.shields.io/badge/Three.js-0.174-black)](https://threejs.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

---

## A. Project Overview

**Engine3D** (`3dstyleanimation` / `@before-the-dawn/engine-3d` **v5.0.0**) is a **100% deterministic, modular procedural 3D cinematic animation engine** built on **Remotion + Three.js / React Three Fiber (`@remotion/three`)** for historically inspired documentaries and technology-history storytelling in both **9:16 vertical short-form** (`1080×1920`, `30 fps`) and **16:9 widescreen** (`1920×1080`).

Every frame, shader uniform, planar reflection pass, particle, animal gait, vehicle wheel rotation, physics step, IK solve, camera spline, and film grain tile is computed deterministically via `useCurrentFrame()` and seeded PRNG (**zero `useFrame()`, zero `Math.random()`, zero CSS `@keyframes`**).

Its default rendering pipeline is **Hybrid Stylized-PBR** — preserving *BeforeTheDawn*'s approved **Sable outline hierarchy + Dual-Policy (`faceless` / `facial`) + Fajr Sky Brand Identity** (`"BTD"` corner tag, Poppins/Inter, Option 1 `#F4F6FA` Clean No-Box Stroke subtitles) — while upgrading human characters to **anatomically realistic ~7.2–7.5 head proportions (`realistic-v5` default, `stylized-v3` opt-in legacy)** with a **29-bone hierarchical skeleton + 4-material-group smooth `THREE.SkinnedMesh`**, **analytic quaternion IK**, **19-state biomechanical locomotion**, and a **zero-dependency deterministic fixed-timestep physics kernel (`dt = 1/60s`)**.

---

## V5.0.0 Realism, Physics & Natural Motion Showcase

### Before vs After: Human Anatomy & Dual-Policy Rig
![Before vs After v4 Stylized vs v5 Realistic](docs/assets/previews/comparison/v4-vs-v5-anatomy.jpg)

| 360° Faceless Turnaround (`Dual-Policy`) | Biomechanical Walk & Run (GIF) |
| :---: | :---: |
| ![Anatomy Turnaround](docs/assets/previews/characters/v5-anatomy-turnaround.jpg) | ![Walk and Run GIF](docs/assets/previews/characters/v5-walk-run.gif) |

| Walk & Run Still (`1.38 m/s` vs `4.20 m/s`) | Deterministic IK Object & Character Interaction |
| :---: | :---: |
| ![Walk and Run Still](docs/assets/previews/characters/v5-walk-run.jpg) | ![IK Interaction Still](docs/assets/previews/characters/v5-ik-interaction.jpg) |

| Animated IK Pass-Object & Pickup (GIF) | Species-Specific Animal Biomechanics (GIF) |
| :---: | :---: |
| ![IK Interaction GIF](docs/assets/previews/characters/v5-ik-interaction.gif) | ![Animal Biomechanics GIF](docs/assets/previews/animals/v5-animal-biomechanics.gif) |

| Zero-Slip Wagon Suspension & Sailing Dhow (Still) | Vehicle & Vessel Physics (GIF) |
| :---: | :---: |
| ![Vehicle Physics Still](docs/assets/previews/vehicles/v5-vehicle-physics.jpg) | ![Vehicle Physics GIF](docs/assets/previews/vehicles/v5-vehicle-physics.gif) |

### Integrated V5.0.0 Realism World (16:9, 9:16 & GIF)
![Integrated V5 Realism Showcase 16:9](docs/assets/previews/cinematic/v5-realism-integrated-16x9.jpg)

| Animated V5 Realism World (GIF) | Vertical 9:16 V5 Realism World |
| :---: | :---: |
| ![Integrated V5 GIF](docs/assets/previews/cinematic/v5-realism-integrated.gif) | ![Integrated V5 9:16](docs/assets/previews/cinematic/v5-realism-integrated-9x16.jpg) |

### Previous V4.0.0 Integrated Demo Preview (Preserved)

![Integrated Engine3D v4.0.0 Demo](docs/assets/previews/cinematic/integrated-demo-16x9.jpg)

| Animated Integrated Sequence (GIF) | Vertical 9:16 Integrated Demo |
| :---: | :---: |
| ![Integrated Demo Preview GIF](docs/assets/previews/cinematic/integrated-demo-preview.gif) | ![Integrated Demo 9:16](docs/assets/previews/cinematic/integrated-demo-9x16.jpg) |

---

## B. Feature Showcase

| Subsystem | Key Capabilities (v5.0.0) |
| :--- | :--- |
| **V5 Human Anatomy & Rigging** | Default `proportionProfile: 'realistic-v5'` (`~7.2–7.5` heads; male/female/neutral, youth/adult/elder, 4 builds) + `'stylized-v3'` legacy opt-in; **29-bone hierarchical skeleton** with joint limits; **4-material-group smooth `THREE.SkinnedMesh`** (torso, neck, legs, arms) + thin skinned Sable outline; `ArticulatedHandMesh`; synchronous `computeLocalBoneAnchors`. |
| **V5 Locomotion, Balance & IK** | **19 locomotion states** (`walk`, `fast-walk`, `jog`, `run` w/ flight phase, `turn`, `start-move`, `stop-move`, `backward`, `sidestep`, `climb-stairs`, `walk-slope`, `jump`, `land`, `crouch`, `kneel`, `sit`, `stand-up`), heel-strike → flat-stance → toe-off, CoM balance solver, sequenced eye→head→neck→chest→pelvis turns, minimum-jerk quaternion SLERP blending, analytic `solveTwoBoneIK` / `solveFootGroundIK` / `solveArmHandIK` / `solveLookAtIK` / `solveFullBodyIK`. |
| **V5 Deterministic Physics & Interactions** | Zero-dependency fixed-timestep (`dt = 1/60s`) semi-implicit Euler, Verlet, clamped spring-damper (`omega*dt <= 1.2`), frame-indexed `simulateDeterministic()` (`frame(N)` direct === sequential `0..N`); ground/capsule/AABB/proximity/ballistic collisions; 8 secondary-motion presets; **11 object-interaction modes** + **8 multi-character interaction modes**. |
| **V5 Animal & Vehicle Physics** | Species mass, spine/neck/tail flexibility, horse walk/trot/canter/gallop/stop, camel pace, elephant amble, bird walk/takeoff/flight/glide/landing, crocodile S-wave, 4-point slope contact; zero-slip wheel integration (`ΔwheelAngle * r === Δdist`), 4-corner terrain suspension, rigid animal-hitch coupling, wind/wave sailing vessel dynamics. |
| **V5 Organic Materials, Wind & Camera** | 12 organic material profiles (`skin` SSS wrap-light w/ `clearcoat: 0`, `hair`, `fabric`, `leather`, `wood`, `stone`, `metal`, `water`, `soil`, `fur`, `feathers`, `scales`), `V5_OUTLINE_CALIBRATION`, coherent `EnvironmentWindField` (7 particle modes), spring-damped `cameraPhysics` inertia + event shake, and `focus-jump` continuity audit. |
| **Hybrid Stylized-PBR & Shading** | 3 `MaterialMode`s (`cel-shaded`, **`hybrid-stylized-pbr`** default, `cinematic-pbr` w/ triplanar), 10 PBR presets (Albedo, Sobel Normal, Roughness, Metallic, AO, Height, Aging/Edge-Wear), 16 base procedural textures, Sable outline hierarchy. |
| **Characters & Wardrobe** | Smooth Organic Rig (`OutlinedCapsule`/`OutlinedSphere` + ankle pitch + counter-twist), `HEAD_FACE_PRESET` v3.3, Dual-Policy (`faceless`/`facial`), 9 `characterTemplates`, 9 skin tones, 11 `outfitStyle`, 7 `backAccessory`, 22 headgear, 22 props, **31 actions**, `actionTrack`, `expressionCues`, `visemeCues`. |
| **Animals & Herds** | **11 species** across mammals/birds/livestock/wild/working/riding/reptiles with distinct anatomical gaits (horse diagonal trot ≠ camel ipsilateral pace ≠ elephant amble), plus GPU-instanced `AnimalHerdInstanced` with avoidance & LOD. |
| **Historical Vehicles & Vessels** | **9 classes** (`horse-cart`, `supply-wagon`, `royal-carriage`, `war-chariot`, `sailing-dhow`, `sailing-caravel`, `sailing-junk`, `rowing-boat`, `vintage-truck`) with distance-synced wheels, suspension, animal hitching, billowing sails & animated oars. |
| **Architecture & Props** | **10 modular building kits** + **14 everyday objects** with procedural surface aging, warm emissive windows/lanterns, and `DiegeticDocumentProp` ink-reveal. |
| **Procedural Environments** | `ProceduralTerrain` (`getTerrainHeight`/`getTerrainNormal`, 6 presets), `WaterSurface` (`getWaterWaveHeight` + GLSL waves/foam), `InstancedScatter` (6 kinds, exclusion zones, LOD, budget), `DepthSilhouetteBackdrop`, `InteriorRoomKit`, 4 weather modes (`dust`/`embers`/`snow`/`rain`). |
| **Cinematic Rendering** | `PlanarReflectionFloor` (mirrored camera + oblique clip RT in `useLayoutEffect`), `VolumetricGodRays`, `EmissiveBloomHalo`, `webglPostPass.ts`, `CinematicGradingLayer` (6 LUTs, Lift/Gamma/Gain, WB, Contrast, Saturation, optical DoF). |
| **Camera, Sequencer & QA** | `focalLengthMmToFov()`, Quaternion SLERP, 6 new film camera modes (`crane`, `arc`, `reveal`, `fly-through`, `aerial`, `pull-back`), `CinematicShotSequencer` (`auditShotContinuity`), 8 `sceneTemplates`, `validateProductionConsistency()`, 5 quality profiles (`ultra`/`high`/`medium`/`low`/`adaptive`). |
| **Hard-Surface & Tech History** | 7 parametric aircraft blueprints (`f22`, `f35`, `j20`, `su57`, `b2`, `b777`, `a380`), GLB Auto-Toon Loader, Exploded Views, Cross-Section Cutaways, Ocean/Naval, Armored Defense, Tech VFX, 3D-anchored callouts. |
| **Engine Skill Library** | **18 concise modular skills** versioned in `skills/` (mirrored for Antigravity, including `deterministic-physics-ik` and `human-locomotion-biomechanics`). |

---

## C. Character Showcase

Consistent proportions (`HEAD_FACE_PRESET` v3.3: `0.44 × 0.52 × 0.43`), Smooth Organic Rig joints, Dual-Policy head modes, and **11 era-authentic `outfitStyle` silhouettes** prevent medieval sashes/capes from leaking into modern, alpine, naval, or industrial stories.

### Theme-Authentic Wardrobe, Headgear & Back Gear (16:9 — Fajr Dawn)
![Theme-Authentic Wardrobe Showcase](docs/assets/previews/characters/wardrobe-showcase.jpg)

| Character Archetypes & Dual-Policy | 8 Documentary Facial Expressions | 9 Calibrated Skin Tones |
| :---: | :---: | :---: |
| ![Character Lineup](docs/assets/previews/characters/character-lineup.jpg) | ![Expression Sheet](docs/assets/previews/characters/expression-sheet.jpg) | ![Skin Tone Sheet](docs/assets/previews/characters/skin-tone-sheet.jpg) |

---

## D. Animal Showcase

11 articulated species (`horse`, `camel`, `elephant`, `dog`, `wolf`, `sheep`, `ox`, `eagle`, `dove`, `raven`, `crocodile`) with **species-authentic kinematic gaits** and GPU-instanced bird flocks & herds (`AnimalHerdInstanced`).

![Animal Showcase](docs/assets/previews/animals/animal-showcase.jpg)

![Animal Gaits Animated Preview](docs/assets/previews/animals/animal-gaits.gif)

---

## E. Vehicle Showcase

### Historical Land Vehicles & Sailing Vessels (16:9)
Distance-synced spoked wheel rotation, suspension bounce, harnessed animal hitching, wind-billowing lateen/battened sails, and animated oar strokes.

![Historical Vehicles Showcase](docs/assets/previews/vehicles/historical-vehicles.jpg)

![Wagon and Vessel Motion GIF](docs/assets/previews/vehicles/wagon-motion.gif)

### 7 Parametric Aviation Blueprints (Tech History Module — 16:9)
![Aviation Blueprints](docs/assets/previews/vehicles/aviation-blueprints-7.jpg)

---

## F. Props & Object Showcase

10 modular architectural kits (`adobe-house`, `stone-house`, `timber-house`, `palace-arch`, `dome-pavilion`, `fortification-wall`, `watch-tower`, `stone-bridge`, `cobble-road`, `market-stall`) paired with 14 aged everyday objects (`wooden-table`, `astrolabe-stand`, `treasure-chest`, `amphora-cluster`, `wooden-barrel`, `oil-lantern`, `woven-rug`, `bookshelf-scrolls`, `anvil-forge`, `woven-baskets`, etc.).

![Historical Props and Architecture](docs/assets/previews/props/historical-props-architecture.jpg)

---

## G. Cinematic Rendering

Demonstrates **real mirrored-camera `PlanarReflectionFloor`** (`useLayoutEffect` oblique near-plane clip RT), **`VolumetricGodRays`**, **`EmissiveBloomHalo`**, **ACES Filmic tone mapping**, **optical Depth of Field**, and **LUT color grading (`nocturne-teal`)** — with zero WebGL context churn.

![Cinematic Rendering Showcase](docs/assets/previews/cinematic/cinematic-rendering.jpg)

| Alpine Expedition 9:16 (Quilted Down + Snow + Firewatch Peaks) | Industrial Set Dressing 16:9 (Volumetric Lamp + Grating) |
| :---: | :---: |
| ![Alpine Expedition 9:16](docs/assets/previews/environments/alpine-expedition-9x16.jpg) | ![Industrial Set Dressing](docs/assets/previews/environments/industrial-set-dressing.jpg) |

---

## H. Cinematic Camera

Supports **35mm focal-length optics** (`focalLengthMmToFov()`), **Quaternion SLERP orientation** (no gimbal flips on steep crane/aerial moves), **damped lookAt**, **auto 9:16 aspect pullback**, **anti-blocking `occlusionGuard`** (proximity + line-of-sight ray clearance + `roomBounds` clamping), `CinematicShotSequencer` continuity audits, and 20+ camera modes (`crane`, `arc`, `reveal`, `fly-through`, `aerial`, `pull-back`, `ots`, `close-up`, `tracking`, `orbit`, `chase-cam`, `wingman-cam`, `high-speed-flyby`, `macro-orbit`, `blueprint-ortho-transition`).

![Cinematic Camera Motion Preview](docs/assets/previews/cinematic/cinematic-camera.gif)

---

## I. Technical Architecture

See [`ENGINE3D_ARCHITECTURE.md`](ENGINE3D_ARCHITECTURE.md) for full module contracts and invariants, and [`ENGINE3D_PROGRESS.md`](ENGINE3D_PROGRESS.md) for milestone tracking.

```mermaid
flowchart TD
  S["Schema Layer<br/>theme · rig · animals · historical · quality · tech · storyboard · validate"] --> C["Core Rendering Layer<br/>prng · themes · textures · pbrMaterials · qualityProfiles<br/>materials · LightingRig · PlanarReflectionFloor · VolumetricGodRays · webglPostPass"]
  C --> E["Procedural World Layer<br/>ProceduralTerrain · WaterSurface · InstancedScatter<br/>SetDressing · InteriorRoomKit · AtmosphericParticles"]
  C --> A["Actors & Assets Layer<br/>CharacterRig + WardrobeMeshes + Templates<br/>ArticulatedAnimal + animalGaits + AnimalHerdInstanced<br/>HistoricalLandVehicle + HistoricalVessel<br/>HistoricalArchitecture + HistoricalObjects + HardSurface/Tech"]
  E --> R["Choreography & Runner<br/>CameraDirector · CinematicShotSequencer · StoryboardRunner · sceneTemplates"]
  A --> R
  R --> O["Editorial & Finishing Layer<br/>CinematicGradingLayer · FinishingLayer · SceneTransition<br/>Cutaway2D · Callout3DOverlay · Subtitles · EndCard"]
```

### Reusable Engine Skill Library (`skills/`)
18 concise modular skills: `deterministic-physics-ik`, `human-locomotion-biomechanics`, `threejs-procedural-instancing`, `pbr-textures-materials`, `planar-reflections`, `emissive-bloom`, `volumetric-lighting`, `cinematic-camera-animation`, `cinematic-color-grading`, `procedural-environments`, `character-animation-system`, `animal-animation-system`, `vehicle-animation-system`, `historical-props-generation`, `cinematic-shot-sequencer`, `beforethedawn-production-pipeline`, `animation-preview-generation`, `rendering-performance-optimization`.

### Backward Compatibility / Migration (`v4 → v5`)
- **Human Proportions:** New episodes default to `proportionProfile: 'realistic-v5'` (`~7.3` heads). Existing v3.3–v4.0 episodes that require the stylized miniature look (`~3.6` heads, `HEAD_FACE_PRESET` v3.3) simply pass `proportionProfile: 'stylized-v3'` on `CharacterReference3D` (or `proportionProfileOverride="stylized-v3"` on `<CharacterRig>`).
- **Camera Physics:** Opt-in per shot via `cameraPhysics?: CameraPhysicsConfig` on `CameraKeyframe3D`; existing easing paths work identically.

---

## J. Performance

### Quality Profiles (`src/engine/core/qualityProfiles.ts`)

| Profile | Shadow Map | Planar RT | PBR Normal / Triplanar | Bloom | DoF | God Rays | Max Instances | Particles |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `ultra` | `2048` | Yes (`0.5×`) | Yes / Yes | Yes | Yes | Yes | `1200` | `1.3×` |
| `high` | `2048` | Yes (`0.4×`) | Yes / No | Yes | Yes | Yes | `600` | `1.0×` |
| `medium` | `1024` | Sheen fallback | Yes / No | Yes | Yes | Yes | `300` | `0.75×` |
| `low` | `512` | Off | Off / No | Off | Off | Off | `120` | `0.4×` |
| `adaptive` | Dynamic | Dynamic | Dynamic | Dynamic | Dynamic | Dynamic | Scaled | Scaled |

### Measured Preview Render Timings (Remotion Chromium `--gl=angle`)
Recorded directly by `scripts/generate-previews.mjs` into [`docs/assets/previews/render-metrics.json`](docs/assets/previews/render-metrics.json):

| Composition | Output | Type | Render Time | Size |
| :--- | :--- | :---: | ---: | ---: |
| `WardrobeShowcase16x9` | `characters/wardrobe-showcase.jpg` | 1080p still | 10.5 s | 204 KB |
| `CharacterLineup16x9` | `characters/character-lineup.jpg` | 1080p still | 8.9 s | 253 KB |
| `ExpressionSheet16x9` | `characters/expression-sheet.jpg` | 1080p still | 8.1 s | 195 KB |
| `AnimalShowcase16x9` | `animals/animal-showcase.jpg` | 1080p still | 9.0 s | 212 KB |
| `HistoricalVehicleShowcase16x9` | `vehicles/historical-vehicles.jpg` | 1080p still | 9.2 s | 237 KB |
| `HistoricalPropsShowcase16x9` | `props/historical-props-architecture.jpg` | 1080p still | 9.4 s | 228 KB |
| `CinematicRenderingShowcase16x9` | `cinematic/cinematic-rendering.jpg` | 1080p still | 10.0 s | 131 KB |
| `IntegratedCinematicDemo916` | `cinematic/integrated-demo-9x16.jpg` | 1080×1920 still | 10.1 s | 172 KB |
| `AnimalShowcase16x9` (0–35f, 0.35×) | `animals/animal-gaits.gif` | GIF | 16.5 s | 1.8 MB |
| `HistoricalVehicleShowcase16x9` (0–35f, 0.35×) | `vehicles/wagon-motion.gif` | GIF | 12.2 s | 2.0 MB |
| `CinematicRenderingShowcase16x9` (0–35f, 0.35×) | `cinematic/cinematic-camera.gif` | GIF | 13.8 s | 2.1 MB |
| `IntegratedCinematicDemo16x9` (0–44f, 0.35×) | `cinematic/integrated-demo-preview.gif` | GIF | 19.9 s | 3.4 MB |
| `RealismAnatomyComparison16x9` | `comparison/v4-vs-v5-anatomy.jpg` | 1080p still | 9.6 s | 137 KB |
| `RealismAnatomyComparison16x9` | `characters/v5-anatomy-turnaround.jpg` | 1080p still | 9.1 s | 140 KB |
| `RealismWalkRun16x9` | `characters/v5-walk-run.jpg` | 1080p still | 9.0 s | 121 KB |
| `RealismInteraction16x9` | `characters/v5-ik-interaction.jpg` | 1080p still | 9.3 s | 128 KB |
| `RealismAnimalBiomechanics16x9` | `animals/v5-animal-biomechanics.jpg` | 1080p still | 8.3 s | 197 KB |
| `RealismVehiclePhysics16x9` | `vehicles/v5-vehicle-physics.jpg` | 1080p still | 8.6 s | 159 KB |
| `RealismIntegratedShowcase16x9` | `cinematic/v5-realism-integrated-16x9.jpg` | 1080p still | 9.6 s | 219 KB |
| `RealismIntegratedShowcase916` | `cinematic/v5-realism-integrated-9x16.jpg` | 1080×1920 still | 9.5 s | 190 KB |
| `RealismWalkRun16x9` (0–35f, 0.35×) | `characters/v5-walk-run.gif` | GIF | 11.3 s | 862 KB |
| `RealismInteraction16x9` (0–40f, 0.35×) | `characters/v5-ik-interaction.gif` | GIF | 11.8 s | 1.1 MB |
| `RealismAnimalBiomechanics16x9` (0–35f, 0.35×) | `animals/v5-animal-biomechanics.gif` | GIF | 11.5 s | 1.7 MB |
| `RealismVehiclePhysics16x9` (0–35f, 0.35×) | `vehicles/v5-vehicle-physics.gif` | GIF | 11.5 s | 1.2 MB |
| `RealismIntegratedShowcase16x9` (0–44f, 0.35×) | `cinematic/v5-realism-integrated.gif` | GIF | 13.7 s | 2.8 MB |

*(Times include Remotion bundle + headless browser launch per command; sustained multi-frame video renders amortize startup overhead.)*

---

## K. Installation & Usage

```bash
git clone https://github.com/rizargh23/3dstyleanimation.git
cd 3dstyleanimation
npm install
```

Open interactive Remotion Studio:

```bash
npm run studio
```

Run full verification (TypeScript + Biome lint + Vitest unit tests):

```bash
npm run verify
```

Generate all organized stills & animated GIF previews into `docs/assets/previews/`:

```bash
npm run previews:generate
```

*(Note: `--gl=angle` is pre-configured in `remotion.config.ts`. On headless Linux servers without GPU, pass `--gl=swangle`.)*

### Quick Composition Example (Local Package API)

```ts
import {
  StoryboardRunner,
  createEpisodeStoryboard,
  createCharacterFromTemplate,
  createHistoricalEstablishingScene,
  createTransportationConvoyScene,
  validateStoryboard,
  validateProductionConsistency,
} from '3dstyleanimation';

const guide = createCharacterFromTemplate('desert-companion-faceless', 'GUIDE');
const episode = createEpisodeStoryboard({
  episodeId: 'DEMO-01',
  title: 'Caravan Gate',
  eraYear: 1324,
  pillar: 'world-history',
  format: 'standalone',
  qualityProfile: 'high',
  materialMode: 'hybrid-stylized-pbr',
  colorGrading: { lutPreset: 'fajr-cinematic', contrast: 1.05 },
  closingVariant: 'standalone',
  closingHeadline: 'BEFORE THE DAWN',
  closingSubline: 'Procedural 3D cinematic storytelling.',
  characters: { GUIDE: guide },
  scenes: [
    createHistoricalEstablishingScene({
      sceneId: 'S01',
      durationSeconds: 4,
      narration: 'Establishing caravan gate at dawn.',
      subtitleChunks: [{ text: 'DAWN OVER THE GATE', startSec: 0, endSec: 3.5 }],
    }),
    createTransportationConvoyScene({
      sceneId: 'S02',
      durationSeconds: 4,
      narration: 'A supply wagon rolls toward the courtyard.',
      subtitleChunks: [{ text: 'SUPPLY WAGON ARRIVES', startSec: 0, endSec: 3.5 }],
    }),
  ],
});

validateStoryboard(episode);
validateProductionConsistency(episode);
```

---

## License

MIT License — see [`LICENSE`](LICENSE).
