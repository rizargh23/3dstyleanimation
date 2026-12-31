# 3D Style Animation — Stylized Cel-Shaded Diorama & Tech History Engine (v3.5.0)

A modular, theme-adaptive, **100% deterministic 3D Stylized Cel-Shaded Diorama & Hard-Surface Technology History Engine** built on **Remotion + Three.js / React Three Fiber (`@remotion/three`)**, tailored for both **9:16 vertical short-form** (`1080×1920`, TikTok / Instagram Reels / YouTube Shorts) and **16:9 widescreen documentaries** (`1920×1080`, 10–15 min YouTube essays) from a single data-driven engine.

> **Art Direction:** Combines *Firewatch* atmospheric depth, layered mountain/skyline silhouettes & directed color scripts, *Sable* outline weight hierarchy & crisp cel-shading, *Dredge*/*Tunic* practical lights & dense diorama props, and *Fern*/*LEMMiNO* calm documentary cameras, sharp 2D/3D technical callouts, and deterministic film grain.
>
> **Pure Animation Standard:** Covers both **Character-Driven Historical & Modern Dioramas** (Smooth Organic Articulated Dual-Policy Rigs, 11 Era-Authentic Wardrobes, 9 calibrated skin tones, 26 actions, mounts) and **Hard-Surface, Vehicle & Technology History** (7 parametric aircraft blueprints, GLB Auto-Toon Loader, Exploded Views, Real-Time Cross-Section Cutaways, Stylized Ocean/Naval, Armored Defense, Tech VFX, and 3D-Anchored Callouts) — with zero proprietary scripts or episode ideas.

---

## Visual Preview (v3.5.0 — Theme-Authentic Wardrobe, Smooth Organic Rig & Atmosphere)

### Theme-Authentic Wardrobe, Headgear & Smooth Organic Rig Showcase — 6 Eras (16:9)
![Theme-Authentic Wardrobe, Headgear & Smooth Organic Rig Showcase — 6 Eras](docs/previews/wardrobe-showcase.jpg)

### Alpine Expedition 9:16 — Quilted Down Parka, Oxygen Tank, Ice Axe, Snow Blizzard, Firewatch Peaks & Ice Sheen
| Alpine Expedition 9:16 (v3.5.0) | Warm Documentary (Soft-Oval) | Moody Crisis (Valve & Volumetric) | Daylight Clean (Dual-Policy) | Blueprint 2D Cutaway |
| :---: | :---: | :---: | :---: | :---: |
| ![Alpine Expedition 9:16](docs/previews/showcase-9x16-alpine.jpg) | ![Warm Documentary 9:16](docs/previews/showcase-9x16-warm.jpg) | ![Moody Crisis 9:16](docs/previews/showcase-9x16-crisis.jpg) | ![Daylight Clean Dual-Policy 9:16](docs/previews/showcase-9x16-dualpolicy.jpg) | ![Blueprint Cutaway 9:16](docs/previews/showcase-9x16-cutaway.jpg) |

*(Render the v3.5.0 showcases locally anytime with `npm run still:wardrobe`, `npm run still:alpine`, `npm run render:showcase`, or `npm run render:showcase:16x9`.)*

---

## Visual Preview (Character-Driven Historical Dioramas)

### Character Archetypes & Diverse Skin Tones (16:9 — Warm Documentary Theme)
![Character Archetypes & Diverse Skin Tones](docs/previews/character-lineup.jpg)

### Soft-Oval Head & Rich Documentary Expressions (16:9 — Daylight Clean)
![Soft-Oval Head & Rich Documentary Expressions](docs/previews/expression-sheet.jpg)

### 9 Calibrated Stylized Skin Tones (Toon Highlight Clamp + Warm Shadows)
![9 Calibrated Stylized Skin Tones](docs/previews/skin-tone-sheet.jpg)

### Industrial Documentary Staging, Composite Props & Volumetric Light (16:9 — Moody Crisis)
![Industrial Documentary Staging 16:9](docs/previews/showcase-16x9-crisis.jpg)

---

## Visual Preview (Hard-Surface, Aerospace & Tech History)

### 7 Reference Aircraft Silhouettes (16:9 — Studio Blueprint)
![7 Reference Aircraft Silhouettes](docs/previews/aviation-blueprints-7.jpg)

### Vertical 9:16 Technology History Prototypes (Stealth, Scale, Exploded View, Cutaway & Naval)
| B-2 Stealth Deflection & 3D Callouts | Precision Metric Scale Comparison | Exploded Smartphone & Circuit Pulse | Turbofan Cross-Section Cutaway | Open-Ocean Naval Destroyer |
| :---: | :---: | :---: | :---: | :---: |
| ![B-2 Stealth Deflection 9:16](docs/previews/tech-9x16-b2-stealth.jpg) | ![Scale Comparison 9:16](docs/previews/tech-9x16-scale-compare.jpg) | ![Exploded Smartphone 9:16](docs/previews/tech-9x16-smartphone-exploded.jpg) | ![Turbofan Cutaway 9:16](docs/previews/tech-9x16-turbofan-cutaway.jpg) | ![Naval Destroyer Ocean 9:16](docs/previews/tech-9x16-naval-ocean.jpg) |

*(Render Tech History prototypes locally anytime with `npm run render:proto-aviation`, `npm run render:proto-gadget`, or `npm run still:aviation`.)*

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

Render showcases & QA still frames:

```bash
npm run still:wardrobe
npm run still:alpine
npm run still:lineup
npm run still:expressions
npm run still:skintones
npm run still:themes
npm run still:aviation
npm run render:showcase
npm run render:showcase:16x9
```

*(Note: `--gl=angle` is pre-configured in `remotion.config.ts`. On headless Linux servers without GPU, pass `--gl=swangle`.)*

---

## Key Engine Features (v3.5.0)

> See full release notes in [`CHANGELOG.md`](CHANGELOG.md).

### 1. Smooth Organic Articulated Rig, Era-Authentic Wardrobes & Atmospheric Polish (NEW in v3.5.0)
- **Smooth Organic Articulated Rig (`src/engine/core/materials.tsx`, `src/engine/character/CharacterRig.tsx`, `src/engine/core/animations.ts`):**
  - Replaced rigid blocky limb silhouettes with smooth `OutlinedCapsule` limb segments and `OutlinedSphere` shoulder/elbow/knee joints for organic bends without cracking outlines.
  - Added deterministic ankle pitch (`leftAnkle`, `rightAnkle`), spine counter-twist (`lowerTorsoYaw`) & `shoulderLift`, grounded per-foot `ContactShadowDisc` shadows, `windStrength` (`stage.wind`) environmental sway, and deterministic `microVibration()`.
  - Expanded action library to **26 deterministic actions** (+6 new: `climbSlope`, `braceWind`, `radioCall`, `salute`, `briefingGesture`, `huddleCold`).
- **11 Era-Authentic `OutfitStyleId` Wardrobes, 7 Back Accessories, 22 Headgear & 22 Hand Props (`src/engine/character/WardrobeMeshes.tsx`, `Headgear.tsx`, `HandProps.tsx`):**
  - **11 `OutfitStyleId` silhouettes:** `historical-tunic`, `alpine-parka`, `modern-suit`, `military-uniform`, `industrial-coverall`, `lab-scientist`, `royal-gown`, `maritime-naval`, `casual-civilian`, `desert-robe`, and `southeast-asian-court` — with automatic prevention of legacy medieval capes on modern/alpine outfits.
  - **7 `BackAccessoryType` attachments:** `none`, `expedition-pack`, `oxygen-tank`, `backpack`, `cloak-draped`, `quiver`, `radio-pack`.
  - **22 `HeadgearType` styles (+8 in v3.5):** adds `alpine-beanie`, `alpine-hood-goggles`, `peaked-officer-cap`, `ww2-helmet-brodie`, `mughal-pagri`, `headset-comms`, `fedora-classic`, and `ushanka-winter`.
  - **22 `PropType` hand props (+8 in v3.5):** adds `ice-axe`, `trekking-pole`, `briefcase`, `dossier-folder`, `blueprint-tube`, `welding-torch`, `radio-handset`, and `binoculars`.
  - **Theme/Era Attire Authenticity Guardrails (`src/schema/validate.ts`):** `validateStoryboard()` emits non-breaking warnings whenever modern/alpine/20th-century characters accidentally pair anachronistic ancient headgear, props, or medieval cloaks.
- **Procedural Clouds, Weather Particles, Firewatch Depth Backdrops & Reflective Floors (`LightingRig.tsx`, `AtmosphericParticles.tsx`, `SetDressing.tsx`, `textures.ts`, `materials.tsx`):**
  - Procedural animated cel-shaded sky clouds built directly into `StylizedSkyDome` (100% deterministic via `timeSec`).
  - Added `snow` and `rain` GPU-instanced weather particle modes alongside `dust`, `embers`, and `sandstorm`.
  - Added `DepthSilhouetteBackdrop` (`alpine-peaks`, `mountain-ridges`, `city-skyline`, `distant-dunes`) for layered *Firewatch*-style atmospheric perspective.
  - Added `StylizedReflectiveFloor` (`wet-stone`, `ice-sheen`, `polished-marble`), **16 procedural surface textures** (+`quilted-down`, `snow-ice`, `wet-paving`), and layer-aware Fresnel rim boost for crisp hero separation.

### 2. Expressive Documentary Acting, Clean Stroke Subtitles, Interior Kit & Anti-Blocking Camera (v3.4.0)
- **Option 1 Clean No-Box Stroke & Soft Shadow Subtitles (`src/overlays/Subtitles.tsx`, `src/engine/core/brandTokens.ts`):**
  - Default `subtitleStyle: 'cinematic-stroke'` — zero heavy pill box; **Poppins ExtraBold** rendered in uniform Cloud White `#F4F6FA` with crisp `#0E1525` stroke + soft deep shadow, deterministic active-word cadence, compact speaker badge, and automatic fade-out before `EndCard` inside the `Y = 1240–1420px` safe zone. Also supports `'subdued-karaoke'`, `'editorial-serif'`, `'inline-marker'`, and `'clean-pill'`, plus `speakerCharacterId` auto lip-sync linking.
- **Anti-Blocking Camera Guard & POV Helpers (`CameraDirector.tsx`, `builders.ts`):**
  - `occlusionGuard: true` combines character proximity checks, deterministic line-of-sight ray-to-capsule clearance, and automatic `roomBounds` wall clamping so walls or foreground characters never obstruct the lens during 9:16 pullback.
  - Declarative `createOtsCamera()` and `createInsertPovCamera()` helpers for rapid 2–4s shot-reverse-shot dialogue and artifact close-ups.
- **Mid-Scene Acting, Diegetic Document Reveal, Interior Room Kit & Frozen EndCard (`FacialDecal.ts`, `DiegeticDocumentProp.tsx`, `InteriorRoomKit.tsx`, `EndCard.tsx`):**
  - Mid-scene `expressionCues`, `speakingWindows`, independent asymmetric eyebrows (`browAsymmetry`), and 5 intimate documentary actions (`sitIdle`, `sitWrite`, `readDocument`, `handOverProp`, `somberPause`).
  - `DiegeticDocumentProp` with pooled `CanvasTexture` and deterministic progressive ink reveal; `InteriorRoomKit` (wainscoting walls, time-of-day window + volumetric light shaft, study desk/chair/candle, bookshelf); optional `EdgesGeometry` crease lines on `OutlinedRoundedBox`; and `holdLastSceneBackdrop` frozen blurred `EndCard`.
- **Brand Tokens & Balanced Soft-Oval Proportions (`brandTokens.ts`, `BrandFonts.tsx`, `rigConfig.ts`):**
  - Centralized Fajr Sky Palette (`#131B2E`, `#1B2740`, `#2E4369`, `#E8A86B`, `#D9856C`, `#F4F6FA`, `#9BB0CE`, `#F6F3EE`), `delayRender`-safe `BrandFontsLoader` (**Poppins** + **Inter**), compact `"BTD"` corner tag (`normalizeBrandTag()`), and globally locked `HEAD_FACE_PRESET` v3.3 (`[0.44, 0.52, 0.43]`).

### 3. Hard-Surface, Vehicle & Technology History Module (v3.2.0)
- **Dual-Pipeline Hard-Surface Shading (`src/engine/hard-surface/`):** Procedural parametric geometry (`HardSurfaceMesh` + `EdgesGeometry` crease lines + `panel-lines`/`circuit-pcb` textures) AND Remotion-safe **GLB/GLTF Auto-Toon Material Injector** (`GltfToonAsset` + `injectAutoToonMaterials`) exposing `namedNodes` for deterministic articulation.
- **7 Parametric Aviation Blueprints (`src/engine/vehicles/aviation/`):** `f22` (F-22 Raptor), `f35` (F-35 Lightning II + STOVL lift-fan/swivel nozzle), `j20` (Chengdu J-20 active canards & ventral strakes), `su57` (Sukhoi Su-57 blended body & LEVCON), `b2` (Northrop B-2 Spirit tailless W-sawtooth flying-wing, dorsal intakes, over-wing exhaust troughs, wingtip split drag rudders, dual rotary bomb bays), `b777` (Boeing 777 twin high-bypass turbofans, 6-wheel bogies, raked/folding tips), and `a380` (Airbus A380 full double-deck, 4 engines, wingtip fences).
- **Gadgets, Exploded View & Real-Time Cutaway (`src/engine/tech/`):** `ExplodedViewPart` (`explodeFactor: 0 → 1`), real-time Three.js `CutawayClipGroup` cross-section planes (`gl={{ localClippingEnabled: true }}`), dynamic OLED CanvasTexture screen, PCB circuit pulses, `turbofan-engine`, `microchip-pcb`, `satellite`, `FlightPathController` (auto-banking 3D spline + formation flying), and `ScaleComparisonRig` (exact real-world meter ruler stage).
- **Maritime & Ground Tech (`src/engine/vehicles/{maritime,ground}/`):** Procedural cel-shaded `StylizedOceanSurface` + V-shaped bow wake, `destroyer`, `aircraft-carrier`, `nuclear-submarine`, `mbt-tank` (360° turret + recoil), `sam-launcher`, `radar-station`, and `uav-drone`.
- **Tech VFX, 3D-Anchored Callouts & Tech Camera Modes (`src/engine/vfx/`, `src/overlays/tech/`):** `afterburner`, `contrails`, `mach-cone`, `radar-pulse` / `stealth-deflect`, `airflow` streamlines, `flares`, `muzzle-flash`, `Callout3DOverlay` (millimeter-accurate 3D→2D leader lines docked in the 9:16 Safe Zone), `spec-card` 2D comparison cutaway, and 5 tech camera modes (`chase-cam`, `wingman-cam`, `high-speed-flyby`, `macro-orbit`, `blueprint-ortho-transition`).

### 4. 13 Theme-Adaptive Color Grading & Lighting Presets (`src/engine/core/themes.ts`)
Select a visual tone declaratively via `episode.theme` or per-scene `scene.theme` (default: `fajr-dawn`) across **13 calibrated themes** (1 flagship + 6 historical + 2 interior + 4 tech):

| Category | Theme Presets | Lighting & Cutaway Direction |
| :--- | :--- | :--- |
| **Flagship Default** | `fajr-dawn` | Deep Fajr Indigo → Sunrise Blush horizon, warm Apricot rim, `blueprint` (Fajr Twilight) |
| **Historical & World** | `daylight-clean`, `warm-documentary`, `golden-hour`, `historical-archive`, `editorial-pastel`, `moody-crisis` | Full range from bright editorial daylight to desert parchment & practical-lit crisis scenes |
| **Interior Storytelling** | `warm-study-afternoon`, `candlelit-interior-night` | Window light shafts or warm candle glow tailored for `InteriorRoomKit` dialogue & archive scenes |
| **Tech & Aerospace** | `high-altitude-sky`, `studio-blueprint`, `hangar-tarmac`, `open-ocean` | Layered sky clouds, obsidian-navy metric blueprint grid, runway tarmac, and stylized open ocean |

### 5. Dual-Policy Characters, 9 Calibrated Skin Tones & Performance Budget
- **9 Curated Stylized Skin Tones (`skinTones.ts`):** `porcelain`, `fair-cool`, `fair-warm`, `light-olive`, `medium-tan`, `golden-brown`, `warm-brown`, `deep-brown`, `rich-ebony` (+ `'custom'` hex override), calibrated with GLSL highlight clamping and warm chromatic shadow ramps.
- **Dual-Policy Head Modes:**
  - `headMode: 'faceless'` — 100% blank stylized 3D head for religious/culturally restricted storytelling (validated at runtime by `validateStoryboard()`).
  - `headMode: 'facial'` — Reusable per-character `512×512` lit toon facial decal pool (`FacialDecal.ts`) supporting separate upper/lower eyelids, 2-segment asymmetric brows, eye saccades, 10 expressions (`calm`, `serious`, `focused`, `stern`, `determined`, `concerned`, `somber`, `surprised`, `relieved`, `warm-smile`), 8 smooth mouth shapes, 3D beards, glasses, 22 headgear styles, and 22 hand props.
- **Deterministic Rendering & Performance Budget:** 100% `useCurrentFrame()` deterministic (zero `useFrame()`, zero `Math.random()`), single persistent `<ThreeCanvas>`, `1024px` default shadow budget (`shadowQuality: 'standard' | 'high'`), GPU instanced foliage & weather particles, bounded per-character facial decal pool, FPS-independent documentary transitions (`SceneTransition.tsx`), and deterministic 2D film grain (`FinishingLayer.tsx`).

---

## Using as a Local / Shared Package (v3.1.0+)

Reference `3dstyleanimation` (or your local workspace copy) directly via `src/lib.ts` without duplicating engine source files:

```ts
import {
  StoryboardRunner,
  createEpisodeStoryboard,
  createScene,
  createTechScene,
  createOtsCamera,
  createCutawayScene,
  createEndCardScene,
  OutlinedCapsule,
  type EpisodeStoryboard3D,
} from '3dstyleanimation';
```

- **Zero-Fork Era Extensions:** Pass `renderSceneExtra={(ctx) => ...}` to `<StoryboardRunner>` alongside per-scene `customData` to inject custom terrains, architectures, ships, or props inside the shared `<ThreeCanvas>` + `<LightingRig>` without editing engine source files.
- **Compact Authoring:** `createEpisodeStoryboard()`, `createScene()`, `createTechScene()`, `createCamera()`, `createOtsCamera()`, `createInsertPovCamera()`, `createCutawayScene()`, `createSpecCardCutaway()`, and `createEndCardScene()` auto-populate v3.5 portrait-safe defaults (`fajr-dawn`, `cinematic-stroke` subtitles, `"BTD"` corner tag, `autoAspectCompensate`, `occlusionGuard`, `dampedLookAt`, frozen blurred EndCard).

---

## Adding a New Video Without Touching the Engine

1. Create a new storyboard file in `src/storyboards/my-episode.ts` using `createEpisodeStoryboard()` (see [`src/storyboards/episode-template.ts`](src/storyboards/episode-template.ts) and [`src/storyboards/character-showcase.ts`](src/storyboards/character-showcase.ts)).
2. Pick `theme` (any of the 13 presets), assign character `outfitStyle`, `backAccessory`, `headgear`, and `skinTone` presets, declare `stage` (`terrain`, `setDressing`, `props`, `mounts`, `particles`, `wind`), and enable `autoAspectCompensate: true` for instant `9:16` + `16:9` framing.
3. Validate with `validateStoryboard(MY_EPISODE)` (including Dual-Policy and Era Attire checks) and register a `<Composition>` in `src/Root.tsx` using `<StoryboardRunner episode={MY_EPISODE} />` and `computeEpisodeDurationInFrames(MY_EPISODE)`.

---

## Project Structure

```text
src/
├── index.ts                              # Remotion root entry
├── lib.ts                                # Clean public library entrypoint (shared/local package)
├── Root.tsx                              # Declarative composition registry (9:16, 16:9 & QA matrices)
├── schema/
│   ├── theme.ts                          # 13 ThemePresetIds, SubtitleStyleId, OutlineLayer & FinishingConfig
│   ├── rig.ts                            # Character, 11 OutfitStyleIds, 7 BackAccessories, 22 Headgear/Props, 26 Actions
│   ├── storyboard.ts                     # EpisodeStoryboard3D, SetDressing, Wind, Camera v3.4 & Cutaway types
│   ├── tech.ts                           # Aviation, Maritime, Ground, Gadget, FlightPath & Callout3D types
│   ├── builders.ts                       # createEpisodeStoryboard, createScene, createTechScene, OTS/Insert POV helpers
│   ├── validate.ts                       # Runtime validator (Dual-Policy, Era Attire Guardrails, Tech & Subtitles)
│   └── index.ts
├── engine/
│   ├── core/
│   │   ├── prng.ts                       # Mulberry32 PRNG, fBm noise, analyticSpring & phaseFromId
│   │   ├── brandTokens.ts                # Fajr Sky palette, Poppins/Inter fonts, Option 1 subtitle & "BTD" tag
│   │   ├── themes.ts                     # 13 calibrated ThemePaletteSpecs & legacy preset mapper
│   │   ├── textures.ts                   # 16 procedural CanvasTextures (+ quilted-down, snow-ice, wet-paving)
│   │   ├── materials.tsx                 # Chromatic Toon, OutlinedCapsule/Sphere/Box, crease lines & Fresnel rim boost
│   │   ├── animations.ts                 # 26 actions, ankle pitch, spine counter-twist, wind sway & microVibration
│   │   ├── CameraDirector.tsx            # Auto 9:16 pullback, LOS occlusionGuard, roomBounds clamping & 5 tech cams
│   │   ├── LightingRig.tsx               # 3-point lighting, fogExp2, ACESFilmic & animated cloud StylizedSkyDome
│   │   └── index.ts
│   ├── character/
│   │   ├── skinTones.ts                  # 9 curated stylized skin tone presets + custom resolver
│   │   ├── rigConfig.ts                  # Balanced Soft-Oval HEAD_FACE_PRESET v3.3 & blink/speaking cadence
│   │   ├── FacialDecal.ts                # Reusable 512x512 decal pool, expressionCues, asymmetric brows & 8 mouths
│   │   ├── HeadAndFace.tsx               # Cached soft-oval tapered head + synchronized ears + decal
│   │   ├── WardrobeMeshes.tsx            # 11 era-authentic OutfitStyleId torsos & 7 BackAccessoryType meshes
│   │   ├── Headgear.tsx                  # 22 modular headgear/hairstyles & BeardMesh3D
│   │   ├── HandProps.tsx                 # 22 modular hand props (historical, expedition & modern)
│   │   ├── CharacterRig.tsx              # Smooth organic articulated rig assembler + per-foot shadows
│   │   └── index.ts
│   ├── environment/
│   │   ├── DesertTerrain.tsx             # Displaced dunes, mesas & single-draw-call instanced scrub
│   │   ├── SetDressing.tsx               # FlatFloor, DepthSilhouetteBackdrop, StylizedReflectiveFloor & StageSetDressing
│   │   ├── InteriorRoomKit.tsx           # Wainscoting room, window light shaft, study desk/candle & bookshelf
│   │   ├── TechEnvironments.tsx          # High-altitude sky, studio blueprint, hangar tarmac & open ocean
│   │   ├── VolumetricLightCone.tsx       # Lightweight 1-draw-call Fresnel-faded additive light cone
│   │   ├── FireEffects.tsx               # Cached stylized multi-layer flame & smoke cluster
│   │   ├── AtmosphericParticles.tsx      # GPU InstancedMesh dust, embers, sandstorm, snow & rain particles
│   │   └── index.ts
│   ├── props/
│   │   ├── DocumentaryProps.tsx          # ValveWheelPipe, ControlPanelProp & PracticalLampProp
│   │   ├── DiegeticDocumentProp.tsx      # Pooled CanvasTexture 3D document with progressive ink reveal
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
│   ├── hard-surface/
│   │   ├── HardSurfacePrimitives.tsx     # HardSurfaceMesh, EdgesGeometry creases & clipping plane context
│   │   ├── AutoToonInjector.ts           # Automatic cel-shading + outline injector for external GLB meshes
│   │   ├── GltfToonAsset.tsx             # Remotion delayRender-safe GLB/GLTF loader with namedNodes
│   │   ├── ExplodedView.tsx              # ExplodedViewPart & CutawayClipGroup real-time cross-sections
│   │   └── index.ts
│   ├── vehicles/
│   │   ├── aviation/                     # F-22, F-35, J-20, Su-57, B-2 Spirit, Boeing 777 & Airbus A380
│   │   ├── maritime/                     # StylizedOceanSurface, Destroyer, Aircraft Carrier & Nuclear Submarine
│   │   ├── ground/                       # MBT Tank, SAM Launcher, Radar Station & UAV Drone
│   │   └── index.ts
│   ├── tech/
│   │   ├── FlightPathController.ts       # Auto-banking 3D Catmull-Rom spline & formation flight controller
│   │   ├── GadgetAndMechModels.tsx       # Smartphone exploded view, turbofan cutaway, microchip PCB & satellite
│   │   ├── ScaleComparisonRig.tsx        # Real-world metric scale comparison stage & blueprint rulers
│   │   └── index.ts
│   ├── vfx/
│   │   ├── PropulsionVfx.tsx             # Afterburner, contrails, mach-cone & missile launch
│   │   ├── StealthAndAeroVfx.tsx         # Radar pulse, stealth deflection, airflow streamlines, flares & muzzle flash
│   │   └── index.ts
│   └── index.ts
├── overlays/
│   ├── layout/
│   │   ├── BrandFonts.tsx                # Remotion delayRender-safe Poppins & Inter font loader
│   │   ├── SafeArea.tsx                  # Multi-aspect safe-area calculator (9:16, 16:9, 1:1)
│   │   └── FinishingLayer.tsx            # Deterministic 2D film grain, vignette, tint & bloom sheen
│   ├── transitions/
│   │   ├── SceneTransition.tsx           # 6 documentary transitions + camera whip/zoom impulse
│   │   └── index.ts
│   ├── cutaway/
│   │   ├── cutawayTiming.ts              # FPS-independent cutaway animation timing
│   │   ├── TacticalMapView.tsx
│   │   ├── TimelineView.tsx
│   │   ├── SourceArchiveView.tsx
│   │   ├── Cutaway2D.tsx                 # Theme-adaptive parchment/blueprint/editorial + 3 reveals
│   │   └── index.ts
│   ├── tech/
│   │   ├── Callout3D.tsx                 # 3D-to-2D projected callout leader lines docked in 9:16 Safe Zone
│   │   ├── SpecCardView.tsx              # Technical spec comparison cutaway view
│   │   └── index.ts
│   ├── Subtitles.tsx                     # Option 1 Clean No-Box Stroke subtitles + EndCard auto fade-out
│   ├── EndCard.tsx                       # Multi-aspect EndCard with frozen blurred last-scene backdrop
│   └── index.ts
├── scenes/
│   ├── StoryboardRunner.tsx              # Generic persistent-canvas 3D scene runner (v3.5)
│   ├── ShowcaseMatrices.tsx              # Wardrobe, Alpine, Lineup, Expression, SkinTone & Theme showcases
│   └── TechShowcaseCompositions.tsx      # 7-aircraft blueprint sheet & 9:16 tech prototype compositions
├── storyboards/
│   ├── episode-template.ts               # Zero-setup starter template with v3.5 global defaults
│   ├── character-archetypes.ts           # Diverse-skin-tone demo catalog, expressions & tones
│   ├── character-showcase.ts             # Multi-theme 9:16 & 16:9 showcase storyboards
│   └── tech-prototypes.ts                # Aviation, Gadget/Cutaway & Naval prototype storyboards
└── __tests__/
    ├── prng.test.ts
    ├── animations.test.ts
    ├── storyboard.test.ts
    ├── cutawayTiming.test.ts
    ├── themeAndCamera.test.ts
    ├── buildersAndLib.test.ts
    ├── techEngine.test.ts
    ├── v34Features.test.ts
    └── v35Features.test.ts
```

## License

MIT License — see [`LICENSE`](LICENSE).
