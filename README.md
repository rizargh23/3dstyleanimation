# 3D Style Animation — Stylized Cel-Shaded Blocky Diorama Engine

A modular, 100% deterministic **3D Stylized Cel-Shaded Blocky Diorama Animation Engine** built on **Remotion + Three.js / React Three Fiber (`@remotion/three`)**, tailored for **9:16 vertical short-form documentaries** (`1080×1920`, `30 fps`, TikTok / Instagram Reels / YouTube Shorts) and 16:9 widescreen previews.

> **Pure Animation Standard:** This repository contains only the reusable 3D animation engine, shaders, character rig system, animation primitives, lighting presets, 3D camera director, 2D cutaway/subtitle overlays, and generic character/expression showcases — with zero proprietary scripts or episode ideas.

---

## Visual Preview — Characters, Expressions & Dual-Policy Modes

### Character Archetypes & Expression Matrix (16:9)
![Character Archetypes & Expression Matrix](docs/previews/character-lineup.png)

### 8 Documentary Facial Expressions (Planar Front Face Decal)
![8 Documentary Facial Expressions](docs/previews/expression-sheet.png)

### Vertical 9:16 Scene & Lighting Previews
| Facial Mode & Expressions | Torchlight Interaction (Beards & Glasses) | Dual-Policy (`faceless` vs `facial`) | Articulated 3D Mounts & Camera |
| :---: | :---: | :---: | :---: |
| ![Facial Expressions 9:16](docs/previews/showcase-9x16-facial.png) | ![Torchlight Interaction 9:16](docs/previews/showcase-9x16-torchlight.png) | ![Dual-Policy 9:16](docs/previews/showcase-9x16-dualpolicy.png) | ![Mounted 3D Horse 9:16](docs/previews/showcase-9x16-mounted.png) |

Animated 12-second 9:16 showcase reel: [`docs/previews/character-showcase-9x16.mp4`](docs/previews/character-showcase-9x16.mp4)

---

## Quick Start (3 Commands)

```bash
git clone https://github.com/rizargh23/3dstyleanimation.git
cd 3dstyleanimation
npm install
```

Open interactive Remotion Studio:

```bash
npm run studio
```

Typecheck & render the included showcases:

```bash
npm run typecheck
npm run still:lineup
npm run still:expressions
npm run render:showcase
```

*(Note: `--gl=angle` is pre-configured in `remotion.config.ts`. On headless Linux servers without GPU, pass `--gl=swangle`.)*

---

## Key Engine Features (v2.0.0)

> See full release notes in [`CHANGELOG.md`](CHANGELOG.md).

### 1. Chromatic Cel-Shading, Fresnel Rim & Distance-Compensated Outlines (`src/engine/materials.tsx`, `textures.ts`)
- Low-to-mid poly beveled geometry (`RoundedBoxGeometry`) with **global geometry & material caching**, **chromatic 3-band `MeshToonMaterial`** (mood-aware shadow tinting + banded **Fresnel rim lighting**), and **distance-compensated normal-extruded dark outlines** (`#16110E`) with atmospheric fog integration.
- Built-in deterministic **Procedural Surface Texture Library** (`sand`, `fabric`, `wood`, `stone`, `leather`, `metal`) + grounded `ContactShadowDisc` ambient occlusion under characters, mounts, and props.
- Upgraded `2048×2048` directional shadow maps with `shadow-normalBias` to eliminate shadow acne on flat/beveled faces.

### 2. Dual-Policy 3D Character Rig (`src/engine/CharacterRig.tsx`)
Uses a **planar front face** blocky head architecture supporting two modes in one unified visual system:
- **`headMode: 'faceless'`** — Clean 3D head mesh with zero facial features (ideal for religious/culturally restricted historical storytelling; distinguished by headgear, clothing, silhouette, posture, and props).
- **`headMode: 'facial'`** — High-DPI **`512×512` lit toon facial decal** mapped onto the planar front face (reacting authentically to campfire, moonlight, and dusk lighting) supporting:
  - **8 expressions:** `calm`, `serious`, `focused`, `stern`, `determined`, `concerned`, `somber`, `surprised`
  - **Deterministic eye blink** (`blinkEnabled: true`) & **speaking mouth cadence** (`speaking: true`)
  - **Modular 3D accessories:** 3D beards (`short`, `trimmed`, `full`), mustaches (`short`, `full`, `handlebar`), glasses (`round-wire`, `rectangular`), 10 modular 3D headgear/hairstyles, two-segment flowing cloaks, and right/left hand prop sockets.

### 3. Deterministic Animation Engine v2 (`src/engine/animations.ts`)
100% driven by Remotion's `useCurrentFrame()` (zero `useFrame()`, zero `Math.random()`):
- 13 base actions (`idle`, `walk`, `run`, `turn`, `lookAt`, `gesture`, `point`, `react`, `inspectProp`, `assistCarry`, `twoWayTalk`, `rideMount`, `formationMarch`).
- **`blendPoses()`** (smooth pose-to-pose transitions), **`layerPoses()`** (upper/lower body action layering), **foot-synced stride locking** (anti-sliding), and automatic world-space **`lookAtTarget`** head/torso tracking.

### 4. Two-Joint Articulated Mounts & Displaced Diorama Kit (`src/engine/Mounts.tsx`, `DioramaKit.tsx`)
- `ArticulatedHorse` (diagonal trot) & `ArticulatedCamel` (lateral pacing) with true **2-joint articulated legs** (shoulder/hip + bending knee/hock), saddle/cargo packs, and a cleanly aligned **mounted rider socket** (`<ArticulatedHorse><CharacterRig ... /></ArticulatedHorse>`).
- Deterministically displaced undulating sand-dune terrain (`fbm2D`), multi-tiered sandstone mesas, woven wool tents, multi-layer stylized campfire/torch flames with glow halo & rising smoke, and **GPU `InstancedMesh`** atmospheric particles (1 draw call).

### 5. 5 Documentary Lighting Presets + Procedural Sky Dome (`src/engine/LightingRig.tsx`)
- `desert-daylight`, `night-moonlight`, `torchlight-campfire`, `flashback-glow`, `dusk-battlefield` — each driving a custom vertical gradient **Stylized Sky Dome** (horizon glow + night starfield) and `LightingMoodContext`.

### 6. Real 3D Camera Director v2, Persistent Canvas & 9:16 Overlays
- **Single Persistent `<ThreeCanvas>`** with `<Sequence layout="none">` eliminates per-cut WebGL context churn and enables clean documentary transitions (`quick-dip`, `match-cut`).
- `src/engine/CameraDirector.tsx` — Per-shot easing (`linear`, `ease-in-out`, `ease-out`, `ease-out-expo`), `CatmullRomCurve3` spline `waypoints`, `orbitAngle`, dynamic `endFov`, deterministic `handheldIntensity` micro-drift, and `shakeIntensity`.
- `src/overlays/Cutaway2D.tsx` — Generic 1–3 second 2D cutaway insert supporting `tactical-map` (data-driven coastlines & routes via `@remotion/paths`), `timeline`, and `source-archive`.
- `src/overlays/VerticalSubtitles.tsx` & `VerticalEndCard.tsx` — Safe-zone 2–4 word vertical subtitles with entity badges + minimalist darkened/blurred end card.

---

## Example Character Configuration

```ts
import { CharacterReference3D } from './src/schema/storyboard';

const scholar: CharacterReference3D = {
  characterId: 'CHR-01',
  name: 'Classical Scholar',
  periodAndAge: 'Classical Era',
  historicalRole: 'Historian',
  headMode: 'facial', // switch to 'faceless' for faceless policy
  visualReferences: ['Archival portrait'],
  facialSpec: {
    eyebrowColor: '#382B22',
    eyeColor: '#1E1814',
    mustache: 'short',
    beard: 'full',
    beardColor: '#4A3C31',
    glasses: 'round-wire',
    expression: 'focused', // calm | serious | focused | stern | determined | concerned | somber | surprised
    speaking: true,
    blinkEnabled: true,
  },
  headgear: 'scholar-cap',
  headgearColor: '#5E2B24',
  headgearAccentColor: '#C89B4C',
  skinColor: '#C79670',
  tunicColor: '#3E4B3C',
  cloakColor: '#2B332A',
  sashColor: '#C49648',
  trouserColor: '#2F2924',
  bootColor: '#221812',
  defaultRightProp: 'scroll',
  consistencyNotes: 'Consistent 3D beard, scholar cap, and robe palette across all scenes.',
};
```

---

## Project Structure

```text
src/
├── index.ts                  # Remotion root entry
├── Root.tsx                  # Showcase compositions (9:16 & 16:9)
├── schema/
│   └── storyboard.ts         # 15-attribute Scene-Based Storyboard & Character Reference Schema
├── engine/
│   ├── prng.ts               # Deterministic Mulberry32 PRNG, 1D/2D/fBm noise & easings
│   ├── textures.ts           # Procedural CanvasTexture library (sand, fabric, wood, stone, leather, metal)
│   ├── materials.tsx         # Chromatic 3-band Toon + Fresnel Rim, distance outlines, geometry cache & ContactShadowDisc
│   ├── animations.ts         # Deterministic poses, pose blending, layering, foot-sync & lookAt math
│   ├── CharacterRig.tsx      # Dual-Policy 3D character builder (faceless & 512x512 lit facial + 8 expressions)
│   ├── Mounts.tsx            # Two-joint articulated 3D Horse & Camel with rider socket
│   ├── DioramaKit.tsx        # Displaced terrain, mesas, tents, stylized fire/smoke & InstancedMesh particles
│   ├── LightingRig.tsx       # 5 documentary presets, 2048 shadows, Sky Dome & LightingMoodContext
│   └── CameraDirector.tsx    # Spline/orbit 3D camera controller + handheld micro-drift & shake
├── overlays/
│   ├── Cutaway2D.tsx         # 1-3s 2D map/timeline cutaway insert
│   ├── VerticalSubtitles.tsx # 9:16 safe-zone dynamic subtitles + speaker/entity badge
│   └── VerticalEndCard.tsx   # Minimalist darkened/blurred 9:16 end card
└── scenes/
    └── CharacterShowcase.tsx # Character Lineup, 8-Expression Sheet, and 9:16 Showcase Reel
```

## License

MIT License — see [`LICENSE`](LICENSE).
