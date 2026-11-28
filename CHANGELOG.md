# Changelog

All notable changes to the **3D Stylized Cel-Shaded Blocky Diorama Animation Engine** (`engine-3d` / `3dstyleanimation`) are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [2.0.0] — 2026-11-28

Major **Tier 1 (Architecture, Stability & Rig Fixes)** + **Tier 2 (Visual Leap & Cinematic Direction)** engine release, inspired by official Remotion 3D best practices (`@remotion/three`) and stylized NPR documentary diorama workflows.

### Added
- **Procedural Surface Texture Library (`src/engine/textures.ts`):**
  - 100% deterministic cached `CanvasTexture` generators for `sand`, `fabric`, `wood`, `stone`, `leather`, and `metal`, plus shared radial `ground-ao` contact shadow and warm `glow-halo` textures.
- **Custom Chromatic Toon Shader & Fresnel Rim Lighting (`src/engine/materials.tsx`):**
  - Enhanced 3-band `MeshToonMaterial` via `onBeforeCompile` with mood-driven **chromatic shadow tinting** (preserving saturation in deep shadows) and **banded Fresnel rim lighting** for ultra-crisp silhouette separation on `9:16` mobile screens.
  - Added `LightingMoodContext` so every mesh automatically harmonizes shadow tint, rim highlight, and outline fog with the active lighting preset.
  - Added `ContactShadowDisc` grounded ambient-occlusion helper under characters, mounts, tents, and props.
- **Distance-Compensated Normal-Extruded Outlines (`src/engine/materials.tsx`):**
  - Replaced dimension-scaled box outlines with a cached `ShaderMaterial` that extrudes vertices along normals with clamped distance scaling and atmospheric fog blending.
- **Procedural Stylized Sky Dome (`src/engine/LightingRig.tsx`):**
  - Custom 3-stop atmospheric vertical gradient sky dome (`zenith` → `mid` → `horizon`) with directional sun/moon horizon glow and deterministic starfield for night/torchlight/dusk moods.
- **Displaced Undulating Desert Terrain & Stylized Fire (`src/engine/DioramaKit.tsx`):**
  - Deterministically displaced sand-dune terrain (`fbm2D` noise outside a level central staging clearing so characters never clip into hills), multi-tiered sandstone mesas, and perimeter desert scrub tufts.
  - Multi-layered stylized flame clusters (outer/mid/core flame tongues + additive radial halo + rising deterministic smoke puffs) replacing flat white-clipped cones.
- **Animation Engine v2 (`src/engine/animations.ts`):**
  - Added `blendPoses()` for smooth pose-to-pose transitions, `layerPoses()` for upper/lower body action layering (e.g., walking while pointing or talking), `computeFootSyncedTime()` for distance-locked strides (anti-foot-sliding), and `computeLookAtAngles()` for automatic world-space `lookAtTarget` head/torso tracking.
  - Added two-segment articulated cloak (`cloakSway` + delayed `cloakLowerSway`) for natural secondary motion.
- **CameraDirector v2 (`src/engine/CameraDirector.tsx` & `src/engine/prng.ts`):**
  - Added per-shot configurable easing (`linear`, `ease-in-out`, `ease-out`, `ease-out-expo`, `ease-in`), multi-point `CatmullRomCurve3` spline paths (`waypoints`), horizontal `orbitAngle`, dynamic FOV (`fov` → `endFov`), deterministic documentary `handheldIntensity` micro-drift (`noise1D`), and deterministic `shakeIntensity`.
- **Generic Multi-Mode 2D Cutaway (`src/overlays/Cutaway2D.tsx`):**
  - Decoupled from hardcoded geography; now supports data-driven `tactical-map` (customizable coastline, water label, terrain relief marks, compass rose), `timeline` (animated chronological milestone cards), and `source-archive` (archival primary-source quotation cards).

### Changed
- **Single Persistent `<ThreeCanvas>` Architecture (`src/scenes/CharacterShowcase.tsx`, `src/scenes/BadarCampPrototype.tsx`):**
  - Refactored multi-scene 9:16 compositions to mount **one persistent `<ThreeCanvas>`** at the root and switch 3D scenes via `<Sequence layout="none">`, eliminating per-cut WebGL context teardown/recreation.
  - Wired `transitionToNext` (`quick-dip` & `match-cut`) documentary transition overlays across scene cuts.
- **GPU Performance & Caching (`src/engine/materials.tsx`, `src/engine/DioramaKit.tsx`):**
  - Added global quantized geometry caches (`roundedBoxCache`, `cylinderCache`) and shader/material caches to eliminate duplicate GPU buffer allocations.
  - Upgraded `AtmosphericParticles3D` from dozens of individual `<mesh>` draw calls to a single GPU `<instancedMesh>` supporting 75–100+ deterministic particles in 1 draw call.
- **Shadow Quality (`src/engine/LightingRig.tsx`, `src/engine/DioramaKit.tsx`):**
  - Upgraded main directional shadow map from `1024×1024` to `2048×2048` with tightened frustum and tuned `shadow-normalBias={0.045}`; upgraded campfire point light shadow map to `1024×1024`.
- **High-DPI Lit Facial Decals (`src/engine/CharacterRig.tsx`):**
  - Upgraded Mode B (`facial`) planar decal `CanvasTexture` from `256×256` to **`512×512`** and switched from unlit `meshBasicMaterial` to lit `meshToonMaterial` (`polygonOffset`) so facial features react authentically to campfire, moonlight, and dusk lighting.

### Fixed
- **Articulated 2-Joint Mount Legs (`src/engine/Mounts.tsx`):** Fixed straight-leg mount animation by separating upper legs and lower knee/hock groups on both `ArticulatedHorse` (diagonal trot gait) and `ArticulatedCamel` (lateral pacing gait).
- **Mounted Rider Saddle Clipping (`src/engine/animations.ts`, `src/engine/Mounts.tsx`):** Added hip abduction (`leftHipZ` / `rightHipZ`) in `rideMount` and raised rider saddle sockets so legs straddle mounts cleanly without clipping into the barrel.
- **Weapon & Face Clipping (`src/engine/CharacterRig.tsx`, `src/engine/animations.ts`):** Adjusted right-arm shoulder roll in `point`/`twoWayTalk` and outward orientation of `sword-curved` so blades never intersect the character's head or bicorne hat.
- **Camera-Near Particle Photobombing (`src/engine/DioramaKit.tsx`):** Bounded particle spawn depth & scale so dust/embers never spawn directly against the close-up camera lens.

---

## [1.0.0] — 2026-04-12

### Added
- Initial release of the 3D Stylized Cel-Shaded Blocky Diorama Animation Engine (`@remotion/three` + Three.js + React Three Fiber).
- Dual-Policy 3D Character Rig (`faceless` & `facial` modes with 8 documentary facial expressions, deterministic eye blink, speaking mouth cadence, 3D beards, glasses, 10 headgear styles, and hand prop sockets).
- 13 deterministic animation primitives, 5 documentary lighting presets, `ArticulatedCamel` & `ArticulatedHorse`, modular `DioramaKit`, `CameraDirector`, `Cutaway2D`, `VerticalSubtitles`, and `VerticalEndCard`.
- 16:9 Character Lineup, 8-Expression Sheet, and 9:16 Showcase Reel compositions.
