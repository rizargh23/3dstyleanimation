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

## Key Engine Features

### 1. Stylized Cel-Shading & Crisp Dark Outlines (`src/engine/materials.tsx`)
- Low-to-mid poly beveled geometry (`RoundedBoxGeometry`) with a **3-band `MeshToonMaterial`** (`NearestFilter` `DataTexture` gradient map) and **inverted-hull dark outlines** (`#16110E`) for crisp readability on mobile screens.
- Shadow maps configured with `shadow-normalBias` to eliminate shadow acne on flat/beveled faces.

### 2. Dual-Policy 3D Character Rig (`src/engine/CharacterRig.tsx`)
Uses a **planar front face** blocky head architecture supporting two modes in one unified visual system:
- **`headMode: 'faceless'`** — Clean 3D head mesh with zero facial features (ideal for religious/culturally restricted historical storytelling; distinguished by headgear, clothing, silhouette, posture, and props).
- **`headMode: 'facial'`** — Crisp 2D facial decal texture mapped onto the planar front face supporting:
  - **8 expressions:** `calm`, `serious`, `focused`, `stern`, `determined`, `concerned`, `somber`, `surprised`
  - **Deterministic eye blink** (`blinkEnabled: true`) & **speaking mouth cadence** (`speaking: true`)
  - **Modular 3D accessories:** 3D beards (`short`, `trimmed`, `full`), mustaches (`short`, `full`, `handlebar`), glasses (`round-wire`, `rectangular`), 10 modular 3D headgear/hairstyles, and right/left hand prop sockets (`spear`, `shield-round`, `sword-curved`, `scroll`, `supply-bundle`, `torch`, `waterskin`, `staff`).

### 3. Reusable Deterministic Animation Primitives (`src/engine/animations.ts`)
100% driven by Remotion's `useCurrentFrame()` (zero `useFrame()`, zero `Math.random()`):
- `idle`, `walk`, `run`, `turn`, `lookAt`, `gesture`, `point`, `react`, `inspectProp`, `assistCarry`, `twoWayTalk`, `rideMount`, `formationMarch`.

### 4. Articulated 3D Mounts & Modular Diorama Kit (`src/engine/Mounts.tsx`, `DioramaKit.tsx`)
- `ArticulatedHorse` & `ArticulatedCamel` with synchronized leg gait, idle head motion, saddle/cargo packs, and a **mounted rider socket** (`<ArticulatedHorse><CharacterRig ... /></ArticulatedHorse>`).
- Modular environment kit: woven travel tents, animated campfires & torches, weapon/supply clusters, sculpted terrain ridges, and deterministic 3D atmospheric particles (dust & embers).

### 5. 5 Documentary Lighting Presets (`src/engine/LightingRig.tsx`)
- `desert-daylight`
- `night-moonlight`
- `torchlight-campfire`
- `flashback-glow`
- `dusk-battlefield`

### 6. Real 3D Camera Director & Short-Form 9:16 Overlays
- `src/engine/CameraDirector.tsx` — `high-angle-establishing`, `wide`, `medium`, `close-up`, `ots`, `tracking`, `dolly-push-in`, `foreground-framing`.
- `src/overlays/Cutaway2D.tsx` — 1–3 second animated 2D map/archive cutaway insert (`@remotion/paths`).
- `src/overlays/VerticalSubtitles.tsx` — Dynamic 2–4 word subtitles locked inside TikTok / Reels / Shorts safe zones with optional speaker/entity badge.
- `src/overlays/VerticalEndCard.tsx` — Minimalist darkened/blurred final-frame vertical end card.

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
│   ├── prng.ts               # Deterministic Mulberry32 PRNG & easing
│   ├── materials.tsx         # 3-band Toon Shader & OutlinedRoundedBox / OutlinedCylinder
│   ├── animations.ts         # Deterministic character pose & motion primitives
│   ├── CharacterRig.tsx      # Dual-Policy 3D character builder (faceless & facial + 8 expressions)
│   ├── Mounts.tsx            # Articulated 3D Horse & Camel with rider socket
│   ├── DioramaKit.tsx        # Modular tents, campfire, torches, props, terrain, 3D particles
│   ├── LightingRig.tsx       # 5 documentary lighting presets
│   └── CameraDirector.tsx    # Deterministic 3D camera controller
├── overlays/
│   ├── Cutaway2D.tsx         # 1-3s 2D map/timeline cutaway insert
│   ├── VerticalSubtitles.tsx # 9:16 safe-zone dynamic subtitles + speaker/entity badge
│   └── VerticalEndCard.tsx   # Minimalist darkened/blurred 9:16 end card
└── scenes/
    └── CharacterShowcase.tsx # Character Lineup, 8-Expression Sheet, and 9:16 Showcase Reel
```

## License

MIT License — see [`LICENSE`](LICENSE).
