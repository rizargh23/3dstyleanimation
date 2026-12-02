# 3D Style Animation — Stylized Cel-Shaded Diorama & Tech History Engine (v3.3)

A modular, theme-adaptive, **100% deterministic 3D Stylized Cel-Shaded Diorama & Hard-Surface Technology History Engine** built on **Remotion + Three.js / React Three Fiber (`@remotion/three`)**, tailored for both **9:16 vertical short-form** (`1080×1920`, TikTok / Instagram Reels / YouTube Shorts) and **16:9 widescreen documentaries** (`1920×1080`, 10–15 min YouTube essays) from a single data-driven engine.

> **Art Direction:** Combines *Firewatch* atmospheric depth & directed color scripts, *Sable* outline weight hierarchy & crisp cel-shading, *Dredge*/*Tunic* practical lights & dense diorama props, and *Fern*/*LEMMiNO* calm documentary cameras, sharp 2D/3D technical callouts, and deterministic film grain.
>
> **Pure Animation Standard:** Covers both **Character-Driven Historical Dioramas** (Soft-Oval Dual-Policy Rigs, 9 skin tones, mounts) and **Hard-Surface, Vehicle & Technology History** (7 parametric aircraft blueprints, GLB Auto-Toon Loader, Exploded Views, Real-Time Cross-Section Cutaways, Stylized Ocean/Naval, Armored Defense, Tech VFX, and 3D-Anchored Callouts) — with zero proprietary scripts or episode ideas.

---

## Visual Preview (v3.2 — Hard-Surface, Aerospace & Tech History)

### 7 Reference Aircraft Silhouettes (16:9 — Studio Blueprint)
![7 Reference Aircraft Silhouettes](docs/previews/aviation-blueprints-7.jpg)

### Vertical 9:16 Technology History Prototypes (Stealth, Scale, Exploded View, Cutaway & Naval)
| B-2 Stealth Deflection & 3D Callouts | Precision Metric Scale Comparison | Exploded Smartphone & Circuit Pulse | Turbofan Cross-Section Cutaway | Open-Ocean Naval Destroyer |
| :---: | :---: | :---: | :---: | :---: |
| ![B-2 Stealth Deflection 9:16](docs/previews/tech-9x16-b2-stealth.jpg) | ![Scale Comparison 9:16](docs/previews/tech-9x16-scale-compare.jpg) | ![Exploded Smartphone 9:16](docs/previews/tech-9x16-smartphone-exploded.jpg) | ![Turbofan Cutaway 9:16](docs/previews/tech-9x16-turbofan-cutaway.jpg) | ![Naval Destroyer Ocean 9:16](docs/previews/tech-9x16-naval-ocean.jpg) |

*(Render Prototypes locally anytime with `npm run render:proto-aviation`, `npm run render:proto-gadget`, or `npm run still:aviation`.)*

---

## Visual Preview (Character-Driven Historical Dioramas)

### Character Archetypes & Diverse Skin Tones (16:9 — Warm Documentary Theme)
![Character Archetypes & Diverse Skin Tones](docs/previews/character-lineup.jpg)

### Soft-Oval Head & 8 Rich Documentary Expressions (16:9 — Daylight Clean)
![Soft-Oval Head & Rich Documentary Expressions](docs/previews/expression-sheet.jpg)

### 9 Calibrated Stylized Skin Tones (Toon Highlight Clamp + Warm Shadows)
![9 Calibrated Stylized Skin Tones](docs/previews/skin-tone-sheet.jpg)

### Industrial Documentary Staging, Composite Props & Volumetric Light (16:9 — Moody Crisis)
![Industrial Documentary Staging 16:9](docs/previews/showcase-16x9-crisis.jpg)

### Multi-Theme Vertical 9:16 Showcase (`autoAspectCompensate` + Theme-Adaptive Cutaways)
| Warm Documentary (Soft-Oval) | Moody Crisis (Valve & Volumetric) | Daylight Clean (Dual-Policy) | Blueprint 2D Cutaway |
| :---: | :---: | :---: | :---: |
| ![Warm Documentary 9:16](docs/previews/showcase-9x16-warm.jpg) | ![Moody Crisis 9:16](docs/previews/showcase-9x16-crisis.jpg) | ![Daylight Clean Dual-Policy 9:16](docs/previews/showcase-9x16-dualpolicy.jpg) | ![Blueprint Cutaway 9:16](docs/previews/showcase-9x16-cutaway.jpg) |

*(Render the animated 17-second showcase locally anytime with `npm run render:showcase` or `npm run render:showcase:16x9`.)*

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
npm run still:lineup
npm run still:expressions
npm run still:skintones
npm run still:themes
npm run render:showcase
npm run render:showcase:16x9
```

*(Note: `--gl=angle` is pre-configured in `remotion.config.ts`. On headless Linux servers without GPU, pass `--gl=swangle`.)*

---

## Key Engine Features (v3.3.0)

> See full release notes in [`CHANGELOG.md`](CHANGELOG.md).

### Brand Defaults, Balanced Head-Face Proportions & Next-Project Standard (NEW in v3.3.0)
- **Balanced Soft-Oval Head & Expressive Face Preset (`HEAD_FACE_PRESET` in `src/engine/character/rigConfig.ts`):** Locked globally across all characters (`headSize: [0.44, 0.52, 0.43]`, ratio `1 : 1.182`, proportional ears, `HEAD_PROPORTION_SCALE` auto-fitting all 14 headgear styles & 3D beards with zero clipping, and enlarged well-spaced facial layout on `[0.40, 0.45]` decal: inter-eye `104px`, eyes `17.5×19.0`, wider 2-segment brows, expressive mouth/lip-sync).
- **Centralized Brand Design Tokens (`src/engine/core/brandTokens.ts`):** Derived from the official brand guideline (`design/BeforeTheDawn-Brand-Identity.figcraft`):
  - **Fajr Sky Palette (WCAG AA/AAA verified):** Deep Fajr Indigo `#131B2E`, Twilight Slate `#1B2740`, Fajr Horizon Blue `#2E4369`, Fajr Apricot `#E8A86B`, Sunrise Blush `#D9856C`, Warm Terracotta `#A85B2A`, Morning Mist `#F6F3EE`, Cloud White `#F4F6FA`, Misty Sky Slate `#9BB0CE`, Twilight Ink `#1A2338`.
  - **Flagship Default Theme (`fajr-dawn`):** 11 total calibrated themes (`fajr-dawn` + 6 historical + 4 tech) all synchronized to Fajr Sky UI/subtitle/cutaway tokens.
  - **Guaranteed Typography (`BrandFontsLoader`):** Remotion `delayRender`-safe loader for **Poppins** (Display / Logo / Subtitles) and **Inter** (Body / Citations) with zero silent fallback to Arial/Segoe UI.
  - **Clean Dark Pill 9:16 Subtitles (`Subtitles.tsx`):** Poppins Bold `54px @ 1080w`, `#0E1525` @ 88% backdrop, `16px` radius, `#F4F6FA` text + `#E8A86B` active keyword highlight inside `Y = 1240–1420px` safe zone.
  - **Compact UI Brand Tag (`"BTD"`):** Locked as default corner watermark (`X = 48px, Y = 240px @ 9:16`) via `BTD_BRAND_TAG` and `normalizeBrandTag()` (automatically normalizing legacy `"BeforeTheDawn"` / `"@BeforeTheDawn"` UI tags to `"BTD"`).
  - **Zero-Setup New Project Defaults (`createEpisodeStoryboard()` & `src/storyboards/episode-template.ts`):** Every new project automatically inherits `fajr-dawn`, `"BTD"` watermark, Poppins/Inter auto-loading, and balanced v3.3 character proportions.

### 0. Hard-Surface, Vehicle & Technology History Module (v3.2.0)
- **Dual-Pipeline Hard-Surface Shading (`src/engine/hard-surface/`):** Procedural parametric geometry (`HardSurfaceMesh` + `EdgesGeometry` crease lines + `panel-lines`/`circuit-pcb` textures) AND Remotion-safe **GLB/GLTF Auto-Toon Material Injector** (`GltfToonAsset` + `injectAutoToonMaterials`) that auto-converts external `.glb` models into unified cel-shading + outlines while exposing `namedNodes` for animation.
- **7 Parametric Aviation Blueprints (`src/engine/vehicles/aviation/`):** `f22` (F-22 Raptor), `f35` (F-35 Lightning II + STOVL lift-fan/swivel nozzle), `j20` (Chengdu J-20 active canards & ventral strakes), `su57` (Sukhoi Su-57 blended body & LEVCON), `b2` (Northrop B-2 Spirit tailless W-sawtooth flying-wing, dorsal intakes, over-wing exhaust troughs, wingtip split drag rudders, dual rotary bomb bays), `b777` (Boeing 777 twin massive turbofans, 6-wheel bogies, raked/folding tips), and `a380` (Airbus A380 full double-deck, 4 engines, wingtip fences).
- **Gadgets, Exploded View & Real-Time Cutaway (`src/engine/tech/`):** `ExplodedViewPart` (`explodeFactor: 0 → 1`), real-time Three.js `CutawayClipGroup` cross-section planes (`gl={{ localClippingEnabled: true }}`), dynamic OLED CanvasTexture screen, PCB circuit pulses, `turbofan-engine`, `microchip-pcb`, `satellite`, `FlightPathController` (auto-banking 3D spline + formation flying), and `ScaleComparisonRig` (exact real-world meter ruler stage).
- **Maritime & Ground Tech (`src/engine/vehicles/{maritime,ground}/`):** Procedural cel-shaded `StylizedOceanSurface` + V-shaped bow wake, `destroyer`, `aircraft-carrier`, `nuclear-submarine`, `mbt-tank` (360° turret + recoil), `sam-launcher`, `radar-station`, and `uav-drone`.
- **Tech VFX, 3D-Anchored Callouts & Tech Camera Modes (`src/engine/vfx/`, `src/overlays/tech/`):** `afterburner`, `contrails`, `mach-cone`, `radar-pulse` / `stealth-deflect`, `airflow` streamlines, `flares`, `muzzle-flash`, `Callout3DOverlay` (millimeter-accurate 3D→2D leader lines docked cleanly in 9:16 Safe Zone), `spec-card` 2D comparison cutaway, 4 new tech environments (`high-altitude-sky`, `studio-blueprint`, `hangar-tarmac`, `open-ocean`), and 5 new camera modes (`chase-cam`, `wingman-cam`, `high-speed-flyby`, `macro-orbit`, `blueprint-ortho-transition`).

### 1. 11 Theme-Adaptive Color Grading & Lighting Presets (`src/engine/core/themes.ts`)
Select a visual tone declaratively via `episode.theme` or per-scene `scene.theme` (default: `fajr-dawn`) — never locked to dark/night moods:

| Theme Preset | Atmosphere & Sky | Lighting & Shadow Ramp | Cutaway Style |
| :--- | :--- | :--- | :--- |
| `fajr-dawn` *(Default)* | Deep Fajr Indigo `#131B2E` → Sunrise Blush horizon | Warm Fajr Apricot rim + Twilight shadows | `blueprint` (Fajr Twilight) |
| `daylight-clean` | Crisp sky blue + bright horizon | Clean neutral daylight + cool slate shadow | `clean-editorial` |
| `warm-documentary` | Warm desert-cream gradient | Golden-cream key + soft umber shadow | `parchment` |
| `golden-hour` | Deep twilight zenith + amber horizon | Low warm sun + plum-slate shadow | `parchment` |
| `historical-archive` | Muted sepia horizon + denser grain | Archival parchment light + deep bronze shadow | `parchment` |
| `editorial-pastel` | Soft airy daylight studio | High-key soft fill + muted lavender-slate shadow | `clean-editorial` |
| `moody-crisis` | Night teal-slate + warm amber rim | Practical volumetric cones + deep teal shadow | `blueprint` |

### 2. Balanced Soft-Oval Head, 9 Calibrated Skin Tones & Dual-Policy Rig (`src/engine/character/`)
- **Balanced Soft-Oval Head-Face Preset v3.3 (`rigConfig.ts`, `HeadAndFace.tsx`):** Compact tapered head (`0.44 × 0.52 × 0.43`, ratio `1 : 1.182`), proportional ears synchronized to skin tone, `HEAD_PROPORTION_SCALE` auto-scaling all headgear & 3D beards cleanly, and averaged vertex normals for unbroken cel outlines.
- **9 Curated Stylized Skin Tones (`skinTones.ts`):** `porcelain`, `fair-cool`, `fair-warm`, `light-olive`, `medium-tan`, `golden-brown`, `warm-brown`, `deep-brown`, `rich-ebony` (+ `'custom'` hex override), calibrated with GLSL highlight clamping (zero washed-out white faces) and warm chromatic shadow ramps.
- **Dual-Policy Head Modes:**
  - `headMode: 'faceless'` — 100% blank stylized 3D head for religious/culturally restricted storytelling (validated at runtime by `validateStoryboard()`).
  - `headMode: 'facial'` — Reusable per-character `512×512` lit toon facial decal pool (`FacialDecal.ts`) supporting separate upper/lower eyelids, 2-segment brows, eye saccades, 10 expressions (`calm`, `serious`, `focused`, `stern`, `determined`, `concerned`, `somber`, `surprised`, `relieved`, `warm-smile`), 8 smooth mouth shapes, 3D beards, glasses, 11 headgear styles (`hard-hat` included), and 10 hand props (`flashlight`, `clipboard` included).

### 3. Sharp Composite Documentary Props & 3-Layer Set Dressing (`src/engine/props/`, `src/engine/environment/`)
- **Documentary Props:** `ValveWheelPipe` (flanged pipes, bolts, analog pressure gauge, 32-seg smooth red `TorusGeometry` valve wheel), `ControlPanelProp` (slanted steel console, backlit waveform readout, LEDs, toggles, lever), and `PracticalLampProp` (with 1-draw-call Fresnel-faded `VolumetricLightCone`).
- **3-Layer Set Dressing (`SetDressing.tsx`):** Modular concrete `wallBackdrop` (precast seams, dado band, pilasters, conduits, louvered vents, fusebox), `floorGrating`, semi-transparent `waterSurface` with deterministic ripples, and `foregroundPipes`, plus `concrete`, `rust-metal`, and `grating` procedural textures.
- **Performance Budget:** Single persistent `<ThreeCanvas>`, `1024px` default shadow budget (`shadowQuality: 'standard' | 'high'`), instanced desert scrub & rounded dust particles, bounded per-character facial decal pool, and zero heavy WebGL post-processing passes.

### 4. CameraDirector v3, Deterministic Transitions & Cinematic Finishing (`src/engine/core/CameraDirector.tsx`, `src/overlays/`)
- **POV & Framing (`CameraDirector.tsx`):** `autoAspectCompensate` automatically pulls back ~35–54% on `9:16` portrait so hats and silhouettes stay framed cleanly; supports `shotScale` (`establishing`..`closeup`), `distanceMultiplier`, `framingOffset`, `dampedLookAt`, `CatmullRomCurve3` splines, `orbitAngle`, handheld drift, shake, and deterministic `occlusionGuard`.
- **Documentary Transitions (`SceneTransition.tsx`):** FPS-independent `hard-cut`, `dip-to-black`, `cross-dissolve`, `whip-pan`, `zoom-match`, and `cutaway-reveal` that never shift VO/audio timestamps.
- **Finishing Layer (`FinishingLayer.tsx`):** Theme-adaptive vignette, soft color grade wash, subtle bloom glow sheen, and frame-locked deterministic 2D film grain (`useCurrentFrame()` + PRNG, zero CSS `@keyframes`).
- **Aspect-Ratio Agnostic Overlays (`SafeArea.tsx`, `Subtitles.tsx`, `EndCard.tsx`, `Cutaway2D.tsx`):** Theme-adaptive subtitles with legibility gradient band + automatic fade-out before `EndCard`, and `Cutaway2D` supporting `parchment`, `blueprint`, and `clean-editorial` palettes with `blueprint-wipe`, `panel-slide`, and `3d-dim-backdrop` reveals.

---

## Using as a Local / Shared Package (v3.1.0+)

Instead of copying engine files into every episode project, reference `3dstyleanimation` (or your local workspace copy) directly via `src/lib.ts`:

```ts
import {
  StoryboardRunner,
  createScene,
  createCutawayScene,
  createEndCardScene,
  OutlinedRoundedBox,
  type EpisodeStoryboard3D,
} from '3dstyleanimation';
```

- **Zero-Fork Era Extensions:** Pass `renderSceneExtra={(ctx) => ...}` to `<StoryboardRunner>` alongside per-scene `customData` to inject era-specific terrains, architectures, ships, or props inside the shared `<ThreeCanvas>` + `<LightingRig>` without editing engine source files.
- **Compact Authoring:** `createScene()`, `createCamera()`, `createCutawayScene()`, and `createEndCardScene()` auto-populate v3 portrait-safe defaults (`autoAspectCompensate`, `occlusionGuard`, `dampedLookAt`, `framingOffset`) and reduce storyboard boilerplate by ~40%.

---

## Adding a New Video Without Touching the Engine

1. Create a new storyboard file in `src/storyboards/my-episode.ts` implementing `EpisodeStoryboard3D` (see [`src/storyboards/character-showcase.ts`](src/storyboards/character-showcase.ts)).
2. Pick `theme` (e.g. `'warm-documentary'` or `'moody-crisis'`), assign character `skinTone` presets, declare `stage` (`terrain`, `setDressing`, `props`, `mounts`), and enable `autoAspectCompensate: true` for instant `9:16` + `16:9` framing.
3. Validate with `validateStoryboard(MY_EPISODE)` and register a `<Composition>` in `src/Root.tsx` using `<StoryboardRunner episode={MY_EPISODE} />` and `computeEpisodeDurationInFrames(MY_EPISODE)`.

---

## Project Structure

```text
src/
├── index.ts                              # Remotion root entry
├── Root.tsx                              # Declarative composition registry (9:16, 16:9 & QA matrices)
├── schema/
│   ├── theme.ts                          # 6 ThemePresetIds, OutlineLayer & FinishingConfig types
│   ├── rig.ts                            # Character, SkinToneId, rich FacialSpec, headgear & prop types
│   ├── storyboard.ts                     # EpisodeStoryboard3D, SetDressing, Camera v3 & Cutaway types
│   ├── validate.ts                       # Runtime storyboard validator (themes, skinTones, Dual-Policy)
│   └── index.ts
├── engine/
│   ├── core/
│   │   ├── prng.ts                       # Mulberry32 PRNG, fBm noise, analyticSpring & phaseFromId
│   │   ├── themes.ts                     # 6 calibrated ThemePaletteSpecs & legacy preset mapper
│   │   ├── textures.ts                   # 9 procedural CanvasTextures (+ concrete, rust-metal, grating)
│   │   ├── materials.tsx                 # Chromatic Toon + highlightClamp + Sable outline hierarchy
│   │   ├── animations.ts                 # 15 actions, overlapping motion chain, foot-sync & lookAt
│   │   ├── CameraDirector.tsx            # Auto 9:16 pullback, shotScale, dampedLookAt & occlusionGuard
│   │   ├── LightingRig.tsx               # 3-point lighting, fogExp2, ACESFilmic, Sky Dome & shadowQuality
│   │   └── index.ts
│   ├── character/
│   │   ├── skinTones.ts                  # 9 curated stylized skin tone presets + custom resolver
│   │   ├── rigConfig.ts                  # Soft-oval head proportions & blink/speaking cadence
│   │   ├── FacialDecal.ts                # Reusable 512x512 decal pool, eyelids, 2-seg brows & 8 mouths
│   │   ├── HeadAndFace.tsx               # Cached soft-oval tapered head + synchronized ears + decal
│   │   ├── Headgear.tsx                  # 11 modular headgear/hairstyles (+ hard-hat) & BeardMesh3D
│   │   ├── HandProps.tsx                 # 10 modular hand props (+ flashlight, clipboard)
│   │   ├── CharacterRig.tsx              # Thin hierarchical rig assembler
│   │   └── index.ts
│   ├── environment/
│   │   ├── DesertTerrain.tsx             # Displaced dunes, mesas & single-draw-call instanced scrub
│   │   ├── SetDressing.tsx               # StylizedFlatFloor & 3-layer StageSetDressing (walls/water)
│   │   ├── VolumetricLightCone.tsx       # Lightweight 1-draw-call Fresnel-faded additive light cone
│   │   ├── FireEffects.tsx               # Cached stylized multi-layer flame & smoke cluster
│   │   ├── AtmosphericParticles.tsx      # Rounded GPU InstancedMesh dust & ember particles
│   │   └── index.ts
│   ├── props/
│   │   ├── DocumentaryProps.tsx          # ValveWheelPipe, ControlPanelProp & PracticalLampProp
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
│   ├── Subtitles.tsx                     # Theme-adaptive subtitles + automatic EndCard fade-out
│   ├── EndCard.tsx                       # Multi-aspect theme-adaptive end card
│   └── index.ts
├── scenes/
│   ├── StoryboardRunner.tsx              # Generic persistent-canvas 3D scene runner (v3.0)
│   └── ShowcaseMatrices.tsx              # Lineup, ExpressionSheet, SkinToneSheet & ThemeComparison
├── storyboards/
│   ├── character-archetypes.ts           # Diverse-skin-tone demo catalog, 8 expressions & 9 tones
│   └── character-showcase.ts             # Multi-theme 9:16 & 16:9 showcase storyboards
└── __tests__/
    ├── prng.test.ts
    ├── animations.test.ts
    ├── storyboard.test.ts
    ├── cutawayTiming.test.ts
    └── themeAndCamera.test.ts
```

## License

MIT License — see [`LICENSE`](LICENSE).
