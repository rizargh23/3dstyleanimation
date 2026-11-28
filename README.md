# 3D Style Animation — Stylized Cel-Shaded Blocky Diorama Engine

A modular, 100% deterministic **3D Stylized Cel-Shaded Blocky Diorama Animation Engine** built on **Remotion + Three.js / React Three Fiber (`@remotion/three`)**, tailored for **9:16 vertical short-form** (`1080×1920`, TikTok / Instagram Reels / YouTube Shorts) and **16:9 widescreen documentaries** (`1920×1080`, YouTube) from a single data-driven engine.

> **Pure Animation Standard:** This repository contains only the reusable 3D animation engine, shaders, character rig system, animation primitives, lighting presets, 3D camera director, multi-aspect overlays, generic `StoryboardRunner`, and character/expression showcases — with zero proprietary scripts or episode ideas.

---

## Visual Preview — Characters, Expressions & Multi-Aspect Modes

### Character Archetypes & Expression Matrix (16:9)
![Character Archetypes & Expression Matrix](docs/previews/character-lineup.jpg)

### 8 Documentary Facial Expressions (Planar Front Face Decal)
![8 Documentary Facial Expressions](docs/previews/expression-sheet.jpg)

### Vertical 9:16 Scene & Lighting Previews
| Facial Mode & Expressions | Torchlight Interaction (Beards & Glasses) | Dual-Policy (`faceless` vs `facial`) | Articulated 3D Mounts & Camera |
| :---: | :---: | :---: | :---: |
| ![Facial Expressions 9:16](docs/previews/showcase-9x16-facial.jpg) | ![Torchlight Interaction 9:16](docs/previews/showcase-9x16-torchlight.jpg) | ![Dual-Policy 9:16](docs/previews/showcase-9x16-dualpolicy.jpg) | ![Mounted 3D Horse 9:16](docs/previews/showcase-9x16-mounted.jpg) |

### Widescreen 16:9 (`StoryboardRunner` + `SafeArea`)
![Widescreen 16:9 Showcase](docs/previews/showcase-16x9-facial.jpg)

*(Render the animated 12-second showcase locally anytime with `npm run render:showcase` or `npm run render:showcase:16x9`.)*

---

## Quick Start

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

Render showcases & still frames:

```bash
npm run still:lineup
npm run still:expressions
npm run render:showcase
npm run render:showcase:16x9
```

*(Note: `--gl=angle` is pre-configured in `remotion.config.ts`. On headless Linux servers without GPU, pass `--gl=swangle`.)*

---

## Key Engine Features (v2.1.0)

> See full release notes in [`CHANGELOG.md`](CHANGELOG.md).

### 1. Data-Driven Production (`StoryboardRunner.tsx` + `src/storyboards/`)
- Author new **9:16** or **16:9** episodes purely as TypeScript/JSON storyboard data (`EpisodeStoryboard3D`) — declaring characters, terrain, props, mounts, particles, cameras, transitions, cutaways, and subtitles **without editing engine code**.
- Built-in runtime schema validator (`validateStoryboard()`) catches broken character/mount IDs, invalid durations, overlapping subtitles, and Dual-Policy violations before rendering.
- Uses a **single persistent `<ThreeCanvas>`** with `<Sequence layout="none">` to eliminate per-cut WebGL context churn.

### 2. Chromatic Cel-Shading, Fresnel Rim & Distance-Compensated Outlines (`src/engine/core/`)
- Low-to-mid poly beveled geometry (`RoundedBoxGeometry`) with **global geometry & material caching**, **chromatic 3-band `MeshToonMaterial`** (mood-aware shadow tinting + banded **Fresnel rim lighting**), and **distance-compensated normal-extruded dark outlines** (`#16110E`) with atmospheric fog integration.
- Built-in deterministic **Procedural Surface Texture Library** (`sand`, `fabric`, `wood`, `stone`, `leather`, `metal`) + grounded `ContactShadowDisc` ambient occlusion.
- `2048×2048` directional shadow maps (`shadow-normalBias`), Procedural Gradient **Sky Dome** (with clean GPU `.dispose()`), and 5 documentary lighting presets (`desert-daylight`, `night-moonlight`, `torchlight-campfire`, `flashback-glow`, `dusk-battlefield`).

### 3. Modular Dual-Policy 3D Character Rig (`src/engine/character/`)
- **`headMode: 'faceless'`** — Clean 3D head mesh with zero facial features (ideal for religious/culturally restricted storytelling).
- **`headMode: 'facial'`** — High-DPI **`512×512` lit toon facial decal** (`FacialDecal.ts`) supporting 8 expressions (`calm`, `serious`, `focused`, `stern`, `determined`, `concerned`, `somber`, `surprised`), deterministic eye blink, speaking cadence, 3D beards, glasses, 10 headgear/hairstyles (`Headgear.tsx`), two-segment flowing cloaks, and 8 hand props (`HandProps.tsx`).

### 4. Deterministic Animation Engine & Two-Joint Mounts (`src/engine/core/animations.ts`, `src/engine/mounts/`)
- 100% driven by Remotion's `useCurrentFrame()` (zero `useFrame()`, zero `Math.random()`).
- 13 base actions + `blendPoses()`, `layerPoses()`, foot-synced stride locking, and automatic world-space `lookAtTarget` tracking.
- `ArticulatedHorse` (diagonal trot) & `ArticulatedCamel` (lateral pacing) with true **2-joint articulated legs** and aligned mounted rider sockets.

### 5. Aspect-Ratio Agnostic Overlays (`src/overlays/`)
- `SafeArea.tsx` computes responsive safe zones and typographic scale directly from `useVideoConfig()` for `9:16`, `16:9`, and `1:1`.
- `Subtitles.tsx`, `EndCard.tsx`, and modular `cutaway/Cutaway2D.tsx` (`tactical-map`, `timeline`, `source-archive`) use FPS-independent timing across 24/30/60 fps.

---

## Adding a New Video Without Touching the Engine

1. Create a new storyboard data file in `src/storyboards/my-episode.ts` implementing `EpisodeStoryboard3D` (see [`src/storyboards/character-showcase.ts`](src/storyboards/character-showcase.ts) as a template).
2. Validate it with `validateStoryboard(MY_EPISODE)` (or add a unit test in `src/__tests__/`).
3. Register one `<Composition>` in `src/Root.tsx` using `<StoryboardRunner episode={MY_EPISODE} />` and `computeEpisodeDurationInFrames(MY_EPISODE)`.

---

## Project Structure

```text
src/
├── index.ts                              # Remotion root entry
├── Root.tsx                              # Declarative composition registry (9:16 & 16:9)
├── schema/
│   ├── rig.ts                            # Character, expression, headgear, prop & mount types
│   ├── storyboard.ts                     # EpisodeStoryboard3D, Stage/Props/Mounts, Camera & Cutaway types
│   ├── validate.ts                       # Runtime storyboard validator & frame duration scheduler
│   └── index.ts
├── engine/
│   ├── core/
│   │   ├── prng.ts                       # Deterministic Mulberry32 PRNG, 1D/2D/fBm noise & easings
│   │   ├── textures.ts                   # Procedural CanvasTexture library
│   │   ├── materials.tsx                 # Chromatic Toon + Fresnel Rim, distance outlines, caches, ContactShadowDisc
│   │   ├── animations.ts                 # Poses, blendPoses, layerPoses, foot-sync & lookAt math
│   │   ├── CameraDirector.tsx            # Spline/orbit 3D camera + handheld micro-drift & shake
│   │   ├── LightingRig.tsx               # 5 presets, 2048 shadows, Sky Dome (with dispose) & mood context
│   │   └── index.ts
│   ├── character/
│   │   ├── rigConfig.ts                  # Proportions, socket constants & blink/speaking cadence
│   │   ├── FacialDecal.ts                # 512x512 CanvasTexture generator + fast string-key cache
│   │   ├── Headgear.tsx                  # 10 modular 3D headgear/hairstyles + BeardMesh3D
│   │   ├── HandProps.tsx                 # 8 modular 3D hand props
│   │   ├── CharacterRig.tsx              # Thin hierarchical rig assembler
│   │   └── index.ts
│   ├── environment/
│   │   ├── DesertTerrain.tsx             # Displaced dunes, multi-tiered sandstone mesas & scrub
│   │   ├── FireEffects.tsx               # Cached stylized multi-layer flame & smoke cluster
│   │   ├── AtmosphericParticles.tsx      # Single-draw-call GPU InstancedMesh particles
│   │   └── index.ts
│   ├── props/
│   │   ├── ArabianTent.tsx
│   │   ├── CampfireProp.tsx
│   │   ├── StandingTorch.tsx
│   │   ├── WeaponAndSupplyCluster.tsx
│   │   ├── StagePedestal.tsx
│   │   └── index.ts
│   ├── mounts/
│   │   ├── types.ts
│   │   ├── ArticulatedCamel.tsx
│   │   ├── ArticulatedHorse.tsx
│   │   └── index.ts
│   └── index.ts
├── overlays/
│   ├── layout/
│   │   └── SafeArea.tsx                  # Multi-aspect safe-area calculator (9:16, 16:9, 1:1)
│   ├── cutaway/
│   │   ├── cutawayTiming.ts              # FPS-independent cutaway animation timing
│   │   ├── TacticalMapView.tsx
│   │   ├── TimelineView.tsx
│   │   ├── SourceArchiveView.tsx
│   │   ├── Cutaway2D.tsx
│   │   └── index.ts
│   ├── Subtitles.tsx                     # Multi-aspect dynamic subtitles + entity badge
│   ├── EndCard.tsx                       # Multi-aspect generic end card
│   └── index.ts
├── scenes/
│   ├── StoryboardRunner.tsx              # Generic persistent-canvas 3D scene runner
│   └── ShowcaseMatrices.tsx              # 16:9 Character Lineup & 8-Expression Sheet QA matrices
├── storyboards/
│   ├── character-archetypes.ts           # Generic 6-character demo catalog & 8 expressions
│   └── character-showcase.ts             # Data-driven 9:16 & 16:9 showcase storyboards
└── __tests__/
    ├── prng.test.ts
    ├── animations.test.ts
    ├── storyboard.test.ts
    └── cutawayTiming.test.ts
```

## License

MIT License — see [`LICENSE`](LICENSE).
