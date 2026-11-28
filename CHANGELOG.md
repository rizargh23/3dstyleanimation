# Changelog

All notable changes to the **3D Stylized Cel-Shaded Blocky Diorama Animation Engine** (`3dstyleanimation` / `engine-3d`) are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [2.1.0] — 2026-11-28

Modular Architecture, Multi-Aspect Support (`9:16` & `16:9`), Data-Driven `StoryboardRunner`, GPU Leak Fixes, and Automated Quality Guardrails (Phases 1–3).

### Added
- **Data-Driven `StoryboardRunner` (`src/scenes/StoryboardRunner.tsx`):**
  - Generic, single-persistent-`<ThreeCanvas>` scene runner supporting declarative `stage` definitions (`terrain`, `props`, `mounts`, `particles`), `Cutaway2D`, `Subtitles`, `EndCard`, and FPS-independent transitions (`quick-dip`, `match-cut`). Authoring a new 9:16 or 16:9 video now requires only a storyboard file in `src/storyboards/` with zero engine edits.
  - Added `CharacterShowcase16x9` widescreen (`1920×1080`) composition in `src/Root.tsx` powered by the exact same storyboard scenes.
- **Aspect-Ratio Agnostic Layout System (`src/overlays/layout/SafeArea.tsx`):**
  - Pure `computeSafeArea(width, height)` calculator + `useSafeArea()` hook automatically adapting margins, typography, and safe zones for `9:16` portrait (TikTok/Reels/Shorts), `16:9` landscape (YouTube), and `1:1` square across 720p–4K.
- **Runtime Storyboard Validator (`src/schema/validate.ts`):**
  - Added `validateStoryboard()` and `computeEpisodeDurationInFrames()` to catch orphan `characterId`/`mountId` references, duplicate `sceneId`, invalid durations, overlapping subtitle chunks, and Dual-Policy `faceless` violations before rendering.
- **Automated Quality Guardrails (`src/__tests__/`, `vitest.config.ts`, `biome.json`, `package-lock.json`):**
  - Added 18 unit tests across 4 Vitest suites: `prng.test.ts`, `animations.test.ts`, `storyboard.test.ts`, and `cutawayTiming.test.ts`.
  - Configured Biome linter/formatter and added `npm run lint`, `npm run format`, `npm test`, and `npm run verify` (`typecheck + lint + test`), plus reproducible `package-lock.json`.

### Refactored
- **Schema Split (`src/schema/`):**
  - Split `src/schema/storyboard.ts` into `rig.ts` (character/rig/prop/mount types), `storyboard.ts` (timeline + declarative `SceneStage3D`), `validate.ts`, and `index.ts`.
- **Engine Core (`src/engine/core/`):**
  - Grouped deterministic core modules into `src/engine/core/{prng.ts, textures.ts, materials.tsx, animations.ts, CameraDirector.tsx, LightingRig.tsx, index.ts}`.
- **Modular Character Rig (`src/engine/character/`):**
  - Decomposed 777-line `CharacterRig.tsx` into `rigConfig.ts`, `FacialDecal.ts` (fast template-string cache key + shared decal plane geometry), `Headgear.tsx` (10 headgear styles + `BeardMesh3D`), `HandProps.tsx` (8 period hand props), `CharacterRig.tsx` (thin assembler), and `index.ts`.
- **Environment, Props & Mounts (`src/engine/environment/`, `props/`, `mounts/`):**
  - Split 639-line `DioramaKit.tsx` into `environment/{DesertTerrain.tsx, FireEffects.tsx, AtmosphericParticles.tsx}` and `props/{ArabianTent.tsx, CampfireProp.tsx, StandingTorch.tsx, WeaponAndSupplyCluster.tsx, StagePedestal.tsx}`.
  - Split 330-line `Mounts.tsx` into `mounts/{types.ts, ArticulatedCamel.tsx, ArticulatedHorse.tsx, index.ts}`.
- **Modular Overlays (`src/overlays/`):**
  - Replaced `VerticalSubtitles.tsx` → `Subtitles.tsx` and `VerticalEndCard.tsx` → `EndCard.tsx` (aspect-ratio agnostic, FPS-independent, removed hardcoded brand tagline in favor of optional `tagline?: string` prop).
  - Split 426-line `Cutaway2D.tsx` into `cutaway/{cutawayTiming.ts, TacticalMapView.tsx, TimelineView.tsx, SourceArchiveView.tsx, Cutaway2D.tsx, index.ts}`.
- **Extracted Storyboard Data (`src/storyboards/` & `src/scenes/`):**
  - Decomposed 801-line `CharacterShowcase.tsx` into `storyboards/character-archetypes.ts`, `storyboards/character-showcase.ts`, `scenes/StoryboardRunner.tsx`, and `scenes/ShowcaseMatrices.tsx`.

### Fixed
- **WebGL `ShaderMaterial` Memory Leak (`src/engine/core/LightingRig.tsx`):** Added `useEffect` cleanup calling `material.dispose()` on `StylizedSkyDome` when presets change or unmount, plus singleton `SphereGeometry`.
- **Per-Frame `CatmullRomCurve3` Re-allocation (`src/engine/core/CameraDirector.tsx`):** Memoized spline construction strictly on a primitive-serialized `waypointsKey` to eliminate per-frame allocations when callers pass inline arrays.
- **Un-cached Geometry/Material Allocations (`src/engine/core/materials.tsx`, `src/engine/environment/FireEffects.tsx`):** Shared singleton geometries and materials across `ContactShadowDisc` and `StylizedFlameCluster`, and replaced inline default array props with stable module-level constants.
- **Exact Endpoint Interpolation (`src/engine/core/prng.ts`):** Guarded `lerp(a, b, 0)` / `lerp(a, b, 1)` to eliminate IEEE-754 boundary rounding drift (`-0.049999999999999996`) in `blendPoses()`.
- **Hardcoded Magic Frames:** Replaced fixed 30fps frame counts in `Cutaway2D`, `EndCard`, and scene transitions with FPS-scaled timings (`seconds * fps`).

### Changed & Removed (Repo Hygiene — Breaking Paths Noted)
- **Breaking Import Paths (Internal Modules):** Direct deep imports from legacy flat paths (`src/engine/CharacterRig`, `src/engine/DioramaKit`, `src/engine/Mounts`, `src/overlays/VerticalSubtitles`, `src/overlays/VerticalEndCard`, `src/scenes/CharacterShowcase`) were replaced by modular paths and barrel exports (`src/engine`, `src/schema`, `src/overlays`).
- **Binary Asset Reduction (94.8% smaller `docs/previews/`):** Removed `docs/previews/character-showcase-9x16.mp4` (`12.85 MB`) from Git tracking (added `docs/previews/*.mp4` to `.gitignore`) and converted heavy preview PNGs (`8.67 MB`) into lightweight high-quality JPEGs (`~1.12 MB` total).

### Verification
- `npm run verify` (`tsc --noEmit` + `biome lint src` + `vitest run`): **0 TS errors, 0 lint errors across 52 files, 18/18 unit tests passing**.
- Visual regression QA stills verified across `9:16` (`CharacterShowcase916`, `BadarCampPrototype916`, `Cutaway2D`, `EndCard`) and `16:9` (`CharacterShowcase16x9`, `CharacterLineup16x9`, `ExpressionSheet16x9`) with **zero visual regression**.

---

## [2.0.0] — 2026-11-28

Major **Tier 1 (Architecture, Stability & Rig Fixes)** + **Tier 2 (Visual Leap & Cinematic Direction)** engine release, inspired by official Remotion 3D best practices (`@remotion/three`) and stylized NPR documentary diorama workflows.

### Added
- **Procedural Surface Texture Library (`src/engine/textures.ts`):** 100% deterministic cached `CanvasTexture` generators for `sand`, `fabric`, `wood`, `stone`, `leather`, and `metal`, plus shared radial `ground-ao` contact shadow and warm `glow-halo` textures.
- **Custom Chromatic Toon Shader & Fresnel Rim Lighting (`src/engine/materials.tsx`):** Enhanced 3-band `MeshToonMaterial` via `onBeforeCompile` with chromatic shadow tinting, banded Fresnel rim lighting, `LightingMoodContext`, and `ContactShadowDisc`.
- **Distance-Compensated Normal-Extruded Outlines (`src/engine/materials.tsx`):** Cached `ShaderMaterial` extruding vertices along normals with distance scaling and atmospheric fog integration.
- **Procedural Stylized Sky Dome (`src/engine/LightingRig.tsx`):** Custom 3-stop vertical atmospheric gradient sky dome with directional horizon glow and deterministic night starfield.
- **Displaced Undulating Desert Terrain & Stylized Fire (`src/engine/DioramaKit.tsx`):** Deterministically displaced sand-dune terrain (`fbm2D`), multi-tiered sandstone mesas, desert scrub tufts, and multi-layered stylized flames with additive halo & rising smoke puffs.
- **Animation Engine v2 (`src/engine/animations.ts`):** `blendPoses()`, `layerPoses()`, `computeFootSyncedTime()`, `computeLookAtAngles()`, and two-segment articulated cloak sway.
- **CameraDirector v2 (`src/engine/CameraDirector.tsx` & `src/engine/prng.ts`):** Per-shot easing, `CatmullRomCurve3` spline paths, horizontal `orbitAngle`, dynamic `endFov`, deterministic `handheldIntensity`, and `shakeIntensity`.
- **Generic Multi-Mode 2D Cutaway (`src/overlays/Cutaway2D.tsx`):** Data-driven `tactical-map`, `timeline`, and `source-archive` modes.

### Changed & Fixed
- Refactored compositions to a **single persistent `<ThreeCanvas>`** with `<Sequence layout="none">`, global geometry/material caches, GPU `<instancedMesh>` particles, `2048×2048` shadows, and `512×512` lit toon facial decals.
- Fixed 2-joint leg articulation on `ArticulatedHorse` & `ArticulatedCamel`, mounted rider saddle leg clipping (`leftHipZ`/`rightHipZ`), curved-sword face clipping, and camera-near particle bounds.

---

## [1.0.0] — 2026-04-12

### Added
- Initial release of the 3D Stylized Cel-Shaded Blocky Diorama Animation Engine (`@remotion/three` + Three.js + React Three Fiber).
- Dual-Policy 3D Character Rig (`faceless` & `facial` modes with 8 documentary facial expressions, deterministic eye blink, speaking mouth cadence, 3D beards, glasses, 10 headgear styles, and hand prop sockets).
- 13 deterministic animation primitives, 5 documentary lighting presets, `ArticulatedCamel` & `ArticulatedHorse`, modular `DioramaKit`, `CameraDirector`, `Cutaway2D`, `VerticalSubtitles`, and `VerticalEndCard`.
