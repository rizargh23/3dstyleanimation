# Changelog

All notable changes to the **3D Stylized Cel-Shaded Blocky Diorama Animation Engine** (`3dstyleanimation` / `engine-3d`) are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [4.0.0] — 2026-12-31

**Engine3D × BeforeTheDawn — Unified Procedural Cinematic Animation Ecosystem** — introduces Hybrid Stylized-PBR shading (+ opt-in `cinematic-pbr`), 5 quality profiles, mirrored-camera planar reflections, volumetric god rays, optical DoF & LUT color grading, procedural terrain/water/instancing, a first-class 11-species animal & herd system, 9 historical vehicles/vessels, 10 modular architecture kits, 14 historical objects, 35mm focal-length & Quaternion SLERP cinematography, `CinematicShotSequencer`, 8 reusable scene templates, `validateProductionConsistency()`, an automated preview pipeline, 16 modular engine skills, and GitHub CI.

### Added
- **Unified v4.0 Schema (`src/schema/{quality,animals,historical,rig,storyboard,validate}.ts`):** Quality profiles, material modes, color grading, DoF, god rays, terrain/water/scatter, 11 animal species + herds, 9 historical vehicles, 10 architecture kits, 14 historical objects, `actionTrack`, `visemeCues`, `CharacterTemplateId`, and `CinematicShotSequence`.
- **Rendering Foundation (`src/engine/core/` & `src/overlays/layout/`):** `qualityProfiles.ts` (`ultra | high | medium | low | adaptive` + `collectRendererTelemetry`), `pbrMaterials.ts` (10 presets with Sobel normal, roughness, metallic, AO, bump, aging & triplanar mapping), `PlanarReflectionFloor.tsx` (mirrored camera + oblique clip RT in `useLayoutEffect`), `VolumetricGodRays.tsx` + `EmissiveBloomHalo`, `webglPostPass.ts`, and `CinematicGradingLayer.tsx` (6 LUT presets, Lift/Gamma/Gain, WB, Contrast, Saturation, optical DoF).
- **Procedural World (`src/engine/environment/`):** `ProceduralTerrain.tsx` (`getTerrainHeight`/`getTerrainNormal`, 6 presets, vertex color stratification), `WaterSurface.tsx` (`getWaterWaveHeight` + GLSL waves/foam/Fresnel), and `InstancedScatter.tsx` (6 kinds, exclusion zones, LOD, budget).
- **Characters & Animals (`src/engine/character/`, `src/engine/animals/`, `src/engine/mounts/`):** 9 `characterTemplates`, 31 actions (+5: `standUp`, `sitDown`, `enterVehicle`, `exitVehicle`, `groupInteract`), multi-clip `evaluateActionTrack()`, `visemeCues` lip-sync, 11 articulated animal species with distinct anatomical gaits (`horse` diagonal trot ≠ `camel` ipsilateral pace ≠ `elephant` amble, plus birds/crocodile), `AnimalHerdInstanced`, and upgraded smooth `ArticulatedHorse`/`ArticulatedCamel`.
- **Historical Vehicles, Architecture & Props (`src/engine/vehicles/historical/`, `src/engine/architecture/`, `src/engine/props/`):** `vehiclePhysics.ts`, `HistoricalLandVehicle.tsx` (5 land classes w/ spoked wheels, suspension, animal hitching), `HistoricalVessel.tsx` (4 vessel classes w/ sails & oars), `HistoricalArchitecture.tsx` (10 building kits), and `HistoricalObjects.tsx` (14 everyday/equipment props).
- **Camera, Sequencer, Templates & Consistency Validator:** `focalLengthMmToFov()`, Quaternion SLERP, 6 camera modes (`crane`, `arc`, `reveal`, `fly-through`, `aerial`, `pull-back`), `CinematicShotSequencer.ts` (`auditShotContinuity`), 8 `sceneTemplates.ts`, and `validateProductionConsistency()`.
- **Showcases, Automated Previews, Skills & CI:** `CinematicV4Showcases.tsx` (Integrated Demo 16:9/9:16 + category showcases), `scripts/generate-previews.mjs` (`docs/assets/previews/<category>/` stills + animated GIFs + `render-metrics.json`), 16 modular skills in `skills/`, `ENGINE3D_ARCHITECTURE.md`, `ENGINE3D_PROGRESS.md`, and `.github/workflows/ci.yml`.

### Verification
- `npm run verify` (`tsc --noEmit` + `biome lint src` + `vitest run`): **0 TS errors, 0 Biome errors across 135 files, 58/58 unit tests passing (10 suites)**.

---

## [3.5.0] — 2026-12-31

**Smooth Organic Articulated Rig, 11 Era-Authentic Wardrobes & Attire Guardrails, Procedural Animated Sky Clouds, Weather Particles, Firewatch Depth Backdrops & Reflective Floors** — delivers a major leap in character silhouette organic smoothness, cross-era historical/modern wardrobe authenticity, and atmospheric scene depth while preserving 100% deterministic `useCurrentFrame()` execution and full backward compatibility.

### Added & Changed
- **Smooth Organic Articulated Character Rig (`src/engine/core/materials.tsx`, `src/engine/character/CharacterRig.tsx`, `src/engine/core/animations.ts`):**
  - Added cached `OutlinedCapsule` and `OutlinedSphere` primitives with layer-aware Fresnel rim boost, replacing rigid blocky limbs/joints with organic rounded limbs and seamless shoulder/elbow/knee articulation.
  - Added deterministic ankle pitch (`leftAnkle`, `rightAnkle`), spine counter-twist (`lowerTorsoYaw`), `shoulderLift`, grounded per-foot `ContactShadowDisc` shadows, `windStrength` (`stage.wind`) sway propagation, and deterministic `microVibration()`.
  - Added 6 new expedition, military & documentary actions (**26 actions total**): `climbSlope`, `braceWind`, `radioCall`, `salute`, `briefingGesture`, and `huddleCold`.
- **11 Era-Authentic Wardrobes, 7 Back Accessories, 22 Headgear, 22 Hand Props & Attire Guardrails (`src/engine/character/WardrobeMeshes.tsx`, `Headgear.tsx`, `HandProps.tsx`, `src/schema/rig.ts`, `src/schema/validate.ts`):**
  - Added `WardrobeMeshes.tsx` (`TorsoOutfitMesh`, `resolveOutfitStyle()`, `resolveBackAccessory()`) supporting **11 `OutfitStyleId` silhouettes**: `historical-tunic`, `alpine-parka`, `modern-suit`, `military-uniform`, `industrial-coverall`, `lab-scientist`, `royal-gown`, `maritime-naval`, `casual-civilian`, `desert-robe`, and `southeast-asian-court` — automatically preventing legacy `cloakColor` from spawning medieval capes on modern/alpine characters.
  - Added **7 `BackAccessoryType` attachments**: `none`, `expedition-pack`, `oxygen-tank`, `backpack`, `cloak-draped`, `quiver`, and `radio-pack`.
  - Added **8 new `HeadgearType` styles (22 total)**: `alpine-beanie`, `alpine-hood-goggles`, `peaked-officer-cap`, `ww2-helmet-brodie`, `mughal-pagri`, `headset-comms`, `fedora-classic`, and `ushanka-winter`.
  - Added **8 new `PropType` hand props (22 total)**: `ice-axe`, `trekking-pole`, `briefcase`, `dossier-folder`, `blueprint-tube`, `welding-torch`, `radio-handset`, and `binoculars`.
  - Added **Theme/Era Attire Authenticity Guardrails** to `validateStoryboard()`, emitting non-breaking warnings when modern/alpine/20th-century characters accidentally use anachronistic ancient headgear, props, or cloaks.
- **Procedural Sky Clouds, Snow/Rain Weather, Firewatch Depth Backdrops & Reflective Floors (`LightingRig.tsx`, `AtmosphericParticles.tsx`, `SetDressing.tsx`, `textures.ts`):**
  - Upgraded `StylizedSkyDome` with deterministic time-animated procedural cel-shaded sky clouds (`timeSec`).
  - Added `snow` and `rain` GPU-instanced weather particle modes to `AtmosphericParticles.tsx`.
  - Added `DepthSilhouetteBackdrop` (`alpine-peaks`, `mountain-ridges`, `city-skyline`, `distant-dunes`) and `StylizedReflectiveFloor` (`wet-stone`, `ice-sheen`, `polished-marble`) to `SetDressing.tsx`.
  - Added 3 new procedural surface textures (**16 total**): `quilted-down`, `snow-ice`, and `wet-paving`.
- **New v3.5 Showcases, Preview Gallery & Unit Tests (`src/scenes/ShowcaseMatrices.tsx`, `src/Root.tsx`, `package.json`, `src/__tests__/v35Features.test.ts`):**
  - Added `WardrobeShowcase16x9` (`npm run still:wardrobe`) and `AlpineShowcase916` (`npm run still:alpine`) compositions plus refreshed all **16 compressed preview JPEGs** in `docs/previews/` (`wardrobe-showcase.jpg`, `showcase-9x16-alpine.jpg`, plus updated character diorama and hard-surface tech previews).
  - Added `src/__tests__/v35Features.test.ts` covering library exports, all 11 outfit styles & cape suppression, 6 new actions + ankle/spine/wind channels, `microVibration()`, and era attire validation guardrails.

### Verification
- `npm run verify` (`tsc --noEmit` + `biome lint src` + `vitest run`): **0 TS errors, 0 Biome errors across 106 files, 49/49 unit tests passing**.

---

## [3.4.0] — 2026-12-23

**Option 1 Clean No-Box Subtitles, Mid-Scene Facial Cues & 20 Actions, Diegetic 3D Document Reveal, OTS/Insert POV Cameras, Crease Lines, Interior Room Kit & Frozen Blurred EndCard** — expands expressive documentary storytelling and short-form vertical pacing with 100% deterministic `useCurrentFrame()` execution and full backward compatibility.

### Added & Changed
- **Option 1 Uniform Single-Color Clean No-Box Stroke & Soft Shadow Subtitles (`src/overlays/Subtitles.tsx`, `src/engine/core/brandTokens.ts`, `src/schema/theme.ts`):**
  - Made `'cinematic-stroke'` the new default `subtitleStyle` (zero heavy pill box; Poppins ExtraBold rendered in **one uniform `#F4F6FA` color** with crisp `#0E1525` stroke + soft deep shadow, no per-word color switching, deterministic active-word cadence via `computeActiveWordIndex()`, and compact BTD speaker badge).
  - Added selectable `SubtitleStyleId` presets (`'cinematic-stroke'`, `'subdued-karaoke'`, `'editorial-serif'`, `'inline-marker'`, `'clean-pill'`) and `speakerCharacterId` auto lip-sync linking on `SubtitleChunkSpec`.
- **Anti-Blocking Camera Director Guard (`src/engine/core/CameraDirector.tsx`, `src/scenes/StoryboardRunner.tsx`):**
  - Upgraded `occlusionGuard` with deterministic line-of-sight ray-to-capsule clearance (automatically sidesteps foreground blockers on non-OTS shots) and automatic `roomBounds` wall clamping for `InteriorRoomKit` scenes so walls or characters never block the lens on 9:16 pullback.
- **Packet A — Mid-Scene Acting, Asymmetric Brows & 5 New Documentary Actions (`FacialDecal.ts`, `CharacterRig.tsx`, `animations.ts`, `rig.ts`):**
  - Added `expressionCues` (smooth deterministic mid-scene facial transitions, strictly `facial` headMode only — validated in `validateStoryboard()`), `speakingWindows` (`isSpeakingAtTime()`), and independent asymmetric eyebrows (`browAsymmetry` + left/right overrides).
  - Added 5 new deterministic action primitives (20 total): `sitIdle`, `sitWrite`, `readDocument`, `handOverProp`, and `somberPause`.
- **Packet B — OTS/Insert POV Camera Builders, Diegetic Document Reveal & Frozen EndCard Backdrop (`builders.ts`, `DiegeticDocumentProp.tsx`, `StoryboardRunner.tsx`, `EndCard.tsx`):**
  - Added declarative `createOtsCamera()` and `createInsertPovCamera()` helpers for rapid 2–4s shot-reverse-shot dialogue and artifact close-ups.
  - Added `DiegeticDocumentProp` (`kind: 'diegetic-document'`) with pooled `CanvasTexture` and deterministic progressive ink-reveal (`computeDocumentRevealProgress()`).
  - Added `holdLastSceneBackdrop` (enabled by default in `createEndCardScene()` when no custom stage is supplied) so `EndCard` blurs the frozen final frame of the preceding 3D scene.
- **Packet C — Optional Crease Lines, Interior Room Kit & 2 Interior Themes (`materials.tsx`, `InteriorRoomKit.tsx`, `SetDressing.tsx`, `themes.ts`):**
  - Added cached `EdgesGeometry` crease line props (`creaseThresholdDeg`, `creaseOpacity`, `creaseColor`) to `OutlinedRoundedBox`.
  - Added `InteriorRoomKit` (`stage.setDressing.interiorRoom`: wainscoting walls, time-of-day window + `VolumetricLightCone` light shaft, study desk/chair/candle, archive bookshelf) and 2 new interior themes (`'warm-study-afternoon'`, `'candlelit-interior-night'`, 13 themes total).

### Verification
- `npm run verify` (`tsc --noEmit` + `biome lint src` + `vitest run`): **0 TS errors, 0 Biome errors across 104 files, 45/45 unit tests passing**.

---

## [3.3.0] — 2026-12-02

**Balanced Head-Face Proportions, Official BTD Fajr Sky Brand System, Poppins/Inter Auto-Loader & Global Project Defaults** — locks the official visual brand guideline (`design/BeforeTheDawn-Brand-Identity.figcraft`), balanced character head-to-face proportions, and compact `"BTD"` UI tag as global engine defaults for all current and future projects.

### Changed & Added
- **Balanced Soft-Oval Head & Expressive Face Preset (`src/engine/character/rigConfig.ts`, `HeadAndFace.tsx`, `FacialDecal.ts`, `Headgear.tsx`):**
  - Exported global `HEAD_FACE_PRESET` (`btd-balanced-v3.3`) and `HEAD_PROPORTION_SCALE` (`[0.88, 0.8667, 0.8958]`).
  - Reduced head geometry from `[0.50, 0.60, 0.48]` (bevel `0.145`) to `[0.44, 0.52, 0.43]` (bevel `0.11`, `headOffsetY: 0.33`, proportional ears `[0.068, 0.128, 0.076]`) so head height sits cleanly below torso height (`0.58`).
  - Enlarged & widened facial feature layout on `[0.40, 0.45]` planar front decal: inter-eye spacing `80px -> 104px`, eye radii `12.5×13.5 -> 17.5×19.0`, iris `7.6×8.8 -> 10.8×12.2`, wider 2-segment brows (`browBaseY: 89 -> 78`), fuller nose bridge, enlarged mouth/lip-sync shapes (`mouthY: 186 -> 196`, neutral half-width `19 -> 26`, `talk-a` `18×12.5 -> 25×16.5`), and re-aligned mustaches, glasses, and 3D beards with zero clipping across close-up, medium, and wide shots.
- **Centralized Brand Design Tokens & Guaranteed Font Loading (`src/engine/core/brandTokens.ts`, `src/overlays/layout/BrandFonts.tsx`):**
  - Centralized `BTD_COLORS` (Fajr Sky Palette: `#131B2E`, `#1B2740`, `#2E4369`, `#0E1525`, `#E8A86B`, `#D9856C`, `#A85B2A`, `#F6F3EE`, `#F4F6FA`, `#9BB0CE`, `#1A2338`, `#4A5A78`), `BTD_FONTS` (**Poppins** + **Inter**), `BTD_SUBTITLE_DEFAULTS`, `BTD_WATERMARK_DEFAULTS`, and `normalizeBrandTag()`.
  - Added Remotion `delayRender`-safe `BrandFontsLoader` / `useBrandFonts()` so **Poppins** and **Inter** load deterministically before frame 0 renders (eliminating fallback to Arial/Segoe UI).
- **Flagship `fajr-dawn` Theme & Harmonized Overlays (`themes.ts`, `Subtitles.tsx`, `EndCard.tsx`, `Cutaway2D.tsx`, `SafeArea.tsx`, `Callout3D.tsx`, `SpecCardView.tsx`, `StoryboardRunner.tsx`):**
  - Added `'fajr-dawn'` as `DEFAULT_THEME_ID` and synchronized all 11 theme presets to Fajr Sky subtitle, accent, and cutaway tokens.
  - Upgraded `Subtitles.tsx` to the official Clean Dark Pill style (`Poppins Bold 54px @ 1080w`, `#0E1525` @ 88%, `16px` radius, `#F4F6FA` text + `#E8A86B` highlight, `Y = 1240–1420px` safe zone).
  - Upgraded `EndCard.tsx` to the Option D Split-Horizon lockup + Fajr Sky palette + `BTD` badge, and upgraded all 2D cutaways (`TacticalMapView`, `TimelineView`, `SourceArchiveView`, `SpecCardView`, `Callout3D`) to Morning Mist / Fajr Twilight + Poppins/Inter.
  - Standardized UI corner watermark to `"BTD"` (`X = 48px, Y = 240px @ 9:16`), automatically normalizing legacy `"BeforeTheDawn"` / `"@BeforeTheDawn"` labels to `"BTD"`.
- **Next-Project Defaults & Starter Template (`src/schema/builders.ts`, `src/storyboards/episode-template.ts`):**
  - Added `createEpisodeStoryboard()` builder and canonical `BTD_EPISODE_TEMPLATE_916` starter so every new episode automatically inherits `fajr-dawn`, `"BTD"` watermark, Poppins/Inter fonts, and balanced v3.3 character proportions.

### Verification
- `npm run verify` (`tsc --noEmit` + `biome lint src` + `vitest run`): **0 TS errors, 0 Biome errors across 101 files, 38/38 unit tests passing**.

---

## [3.2.0] — 2026-12-01

**Hard-Surface, Vehicle & Technology History Module** — expands the engine beyond character-driven historical dioramas into **Aviation & Aerospace**, **Gadgets/Computing/Micro-Tech**, **Maritime & Naval Tech**, and **Military & Industrial Tech**, unified under the exact same chromatic cel-shaded + crisp outline visual DNA with 100% backward compatibility.

### Added
- **Dual-Pipeline Hard-Surface Core (`src/engine/hard-surface/`, `src/engine/core/materials.tsx`, `textures.ts`):**
  - `HardSurfaceMesh` combining 3-band chromatic `MeshToonMaterial`, *Sable* silhouette outlines, `EdgesGeometry` mechanical crease lines, and real-time Three.js `ClippingPlaneContext` support (`<ThreeCanvas gl={{ localClippingEnabled: true }}>`).
  - `AutoToonInjector.ts` + Remotion-safe `GltfToonAsset.tsx` (`GLTFLoader` + `delayRender()`/`continueRender()`): auto-converts external `.glb` assets into unified engine cel-shading + silhouette/crease outlines while exposing `namedNodes` for deterministic articulation.
  - `ExplodedViewPart` (`computeExplodedOffset()` with `analyticSpring` stagger) and `CutawayClipGroup` (real-time animated cross-section clipping planes).
  - 4 new procedural surface textures: `panel-lines`, `circuit-pcb`, `tarmac-asphalt`, and `ocean-foam`.
- **Aviation & Aerospace Module — 7 Reference Blueprints (`src/engine/vehicles/aviation/`):**
  - Accurate parametric silhouettes with articulated sub-parts (`landingGear`, `weaponsBay`, `bombBay`, `splitDragRudders`, `canards`, `nozzleVector`, `stovlHover`, `foldingWingtips`, `canopyOpen`, `fanSpeed`):
    1. **F-22 Raptor** (diamond clipped delta wings, caret intakes, canted twin tails, 2D rectangular TVC nozzles, ventral weapons bay)
    2. **F-35 Lightning II** (single-engine DSI, chin EOTS prism, optional F-35B STOVL dorsal lift-fan door + 90° swivel nozzle)
    3. **Chengdu J-20** (stretched fuselage, active close-coupled canards, DSI, twin outward-canted tails, ventral strakes)
    4. **Sukhoi Su-57** (wide blended wing-body, active LEVCON, widely spaced twin 3D circular TVC nozzles, tandem bays)
    5. **Northrop B-2 Spirit** (tailless flying-wing, W-sawtooth trailing edge, 4-panel curved cockpit, serrated dorsal intakes, recessed over-wing IR-shielded exhaust troughs, articulated wingtip split drag rudders, dual internal rotary bomb bays)
    6. **Boeing 777** (long cylindrical widebody, massive high-bypass turbofans with spinning blades, raked/777X folding wingtips, 6-wheel main bogies, blade tail cone)
    7. **Airbus A380** (full-length double-deck fuselage with two window rows, 4 wing-mounted engines, swept wings with wingtip fences, giant vertical tail)
- **Gadget, Micro-Tech, Maritime & Ground Tech Modules (`src/engine/tech/`, `src/engine/vehicles/{maritime,ground}/`):**
  - `GadgetAndMechModels.tsx`: Exploded `smartphone` (dynamic OLED CanvasTexture screen, PCB + SoC + animated circuit pulses, battery, triple-lens array), `turbofan-engine` (real-time cutaway revealing compressor/combustor/turbine), `microchip-pcb`, and `satellite`.
  - `StylizedOcean.tsx` + `NavalVessel.tsx`: procedural cel-shaded wave surface + V-shaped bow wake & foam ribbon, plus `destroyer`, `aircraft-carrier`, and `nuclear-submarine`.
  - `ArmoredDefenseKit.tsx`: `mbt-tank` (360° turret, elevation + recoil, spinning roadwheels), `sam-launcher`, `radar-station`, and `uav-drone`.
  - `FlightPathController.ts` (3D Catmull-Rom spline with auto-banking roll, formation offsets, and maneuver profiles) and `ScaleComparisonRig.tsx` (exact real-world meter proportional sizing + glowing blueprint rulers).
- **Stylized Tech VFX, 3D-Anchored Callouts & Spec Card Cutaway (`src/engine/vfx/`, `src/overlays/tech/`):**
  - `PropulsionVfx.tsx` (`afterburner`, `contrails`, `mach-cone`, `missile-launch`) and `StealthAndAeroVfx.tsx` (`radar-pulse`, `stealth-deflect` vs conventional bounce-back, `airflow` streamlines, `flares`, `muzzle-flash`).
  - `Callout3D.tsx`: deterministic 3D-to-2D camera projection (`projectWorldToScreen()`) with SVG leader lines and non-overlapping 9:16 Safe-Zone editorial label docks.
  - `SpecCardView.tsx`: `type: 'spec-card'` comparison cutaway integrated into `Cutaway2D` + `createSpecCardCutaway()` & `createTechScene()` builders.
- **4 New Tech Environment & Lighting Presets + 5 Camera Modes (`src/engine/core/themes.ts`, `TechEnvironments.tsx`, `CameraDirector.tsx`):**
  - Themes & stages: `high-altitude-sky` (scrolling layered cel clouds), `studio-blueprint` (obsidian-navy metric grid), `hangar-tarmac` (runway/carrier deck + edge lights), and `open-ocean`.
  - Camera modes: `chase-cam`, `wingman-cam`, `high-speed-flyby`, `macro-orbit`, and `blueprint-ortho-transition`.
- **Validation Prototypes, QA Sheet & Unit Tests (`src/storyboards/tech-prototypes.ts`, `src/scenes/TechShowcaseCompositions.tsx`, `src/__tests__/techEngine.test.ts`):**
  - Added `PrototypeAviationTech916` (16s 9:16), `PrototypeGadgetMech916` (15s 9:16), `AviationBlueprintSheet16x9` (7-aircraft silhouette QA), 8 new unit tests (**37/37 passing** across 7 suites), and 6 compressed JPEG preview images (`125–219 KB`).

### Verification
- `npm run verify` (`tsc --noEmit` + `biome lint src` + `vitest run`): **0 TS errors, 0 Biome errors across 98 files, 37/37 unit tests passing, 0 `useFrame()` / `Math.random()` occurrences**.
- Visual QA stills rendered and inspected across `AviationBlueprintSheet16x9`, `PrototypeAviationTech916` (all 5 scenes), and `PrototypeGadgetMech916` (all 3 scenes).

---

## [3.1.0] — 2026-11-28

**Local Package Architecture, Token-Efficient Storyboard Builders & Plugin Extensibility** — enables consuming episodes to import the engine cleanly as a local/shared package without duplicating engine source files across projects.

### Added
- **Library Entrypoint & Package Exports (`src/lib.ts`, `package.json`):**
  - Exported the full reusable engine surface (`schema`, `engine`, `overlays`, `StoryboardRunner`, `StoryboardRunnerProps`, `SceneExtraRenderContext`) via `src/lib.ts` (`main`, `types`, `exports`), keeping `src/index.ts` clean for Remotion Studio.
- **Token-Efficient Storyboard Builders (`src/schema/builders.ts`):**
  - Added `createCamera()`, `createScene()`, `createCutawayScene()`, and `createEndCardScene()` helpers that automatically apply v3 portrait-safe defaults (`autoAspectCompensate: true`, `occlusionGuard: true`, `dampedLookAt: 0.35`, `framingOffset: [0, -0.18]`) and derive `characterIds`, `characterAnimations`, and `propsUsed` automatically (~40% smaller storyboard files).
- **Zero-Fork Plugin Hook on `StoryboardRunner` (`src/scenes/StoryboardRunner.tsx`, `src/schema/storyboard.ts`):**
  - Added `renderSceneExtra?: (ctx: SceneExtraRenderContext) => React.ReactNode` to `StoryboardRunnerProps` and optional `customData?: Record<string, unknown>` on `StoryboardScene3D` so episodes can render custom era terrains, architectures, ships, or props directly inside `<LightingRig>` without copying or editing the engine.
- **13th-Century Southeast & East Asian Headgear and Hand Props (`src/engine/character/Headgear.tsx`, `HandProps.tsx`, `src/schema/rig.ts`):**
  - Added `javanese-udheng-13c`, `javanese-crown-13c`, and `yuan-helmet-13c` headgear styles plus `keris-early`, `composite-bow`, and `banner-pole` hand props.
- **Unit Tests (`src/__tests__/buildersAndLib.test.ts`):**
  - Added 3 unit test suites verifying `src/lib.ts` barrel exports, `createCamera()` defaults, `createScene()`/`createCutawayScene()`/`createEndCardScene()`, and `customData` validation.

---

## [3.0.0] — 2026-11-28

Major **Visual Leap & Theme-Adaptive Documentary Engine** release inspired by *Firewatch* (fog depth & directed palettes), *Sable* (outline weight hierarchy & crisp cel-shading), *Dredge*/*Tunic* (practical lights & dense diorama staging), and *Fern*/*LEMMiNO* (calm documentary camera, crisp 2D cutaways, and deterministic film grain). Fully deterministic via Remotion `useCurrentFrame()` for both `9:16` vertical short-form and `16:9` long-form (10–15 min) documentaries.

### Added
- **6 Theme-Adaptive Color Grading & Lighting Presets (`src/schema/theme.ts`, `src/engine/core/themes.ts`):**
  - Declarative `theme` selection at episode or per-scene level: `daylight-clean`, `warm-documentary`, `golden-hour`, `historical-archive`, `editorial-pastel`, and `moody-crisis`.
  - Upgraded `LightingRig.tsx` with 3-point lighting (Key + Fill + Rim + Hemisphere), exponential atmospheric depth (`<fogExp2>`), `THREE.ACESFilmicToneMapping` + per-theme exposure, and configurable `shadowQuality: 'standard' | 'high'` (`1024px` default for 10–15 min renders, `2048px` for close-up hero showcases).
  - Preserves 100% backward compatibility with legacy v1/v2 `LightingPresetId` via `resolveThemeSpec()`.
- **Soft-Oval Tapered Head & 9 Calibrated Stylized Skin Tones (`src/engine/character/HeadAndFace.tsx`, `src/engine/character/skinTones.ts`):**
  - Replaced rigid box head with cached `getSoftOvalHeadGeometry()` (1 : 1.20 tapered chin, rounded crown, quasi-planar front decal zone, smoothed vertex normals for unbroken outlines) plus minimalist ears synchronized to skin tone.
  - Added 9 curated stylized skin tones (`porcelain`, `fair-cool`, `fair-warm`, `light-olive`, `medium-tan`, `golden-brown`, `warm-brown`, `deep-brown`, `rich-ebony`) + `'custom'` hex override, each with calibrated highlight clamping (eliminating washed-out `#FFFFFF` faces in bright daylight) and warm chromatic shadow ramps (preserving crisp facial readability on deep skin tones in dark scenes).
- **Rich Documentary Facial Expressions & Overlapping Smooth Motion (`src/engine/character/FacialDecal.ts`, `src/engine/core/animations.ts`, `src/engine/core/prng.ts`):**
  - Separate `upperEyelid` & `lowerEyelid` control (smooth bell blink + squint/weary states), 2-segment eyebrows (`innerBrowLift` & `outerBrowLift`), deterministic eye saccades (`gazeX`, `gazeY`), 8 interpolated mouth shapes (`neutral`, `tense`, `parted`, `worried`, `soft-smile`, `talk-a`, `talk-o`, `talk-e`), and 2 new expressions (`relieved`, `warm-smile`).
  - Added `hipShiftX`, `hipRoll`, `eyeLeadYaw`/`eyeLeadPitch`, overlapping action timing chain (`eye -> head -> torso -> arms -> cloak`), `analyticSpring()`, `hashString()`, `phaseFromId()`, and 2 new documentary actions (`operateValve`, `inspectPanel`).
- **Sharp Composite Documentary Props, 3-Layer Set Dressing & Volumetric Light Cones (`src/engine/props/DocumentaryProps.tsx`, `src/engine/environment/SetDressing.tsx`, `src/engine/environment/VolumetricLightCone.tsx`, `src/engine/core/textures.ts`):**
  - Added `ValveWheelPipe` (flanged pipes, bolts, animated analog pressure gauge, 32-seg smooth red `TorusGeometry` valve wheel), `ControlPanelProp` (slanted console, backlit waveform readout, LEDs, switches, lever), `PracticalLampProp` (with 1-draw-call Fresnel-faded additive `VolumetricLightCone`), `hard-hat` headgear, `flashlight`, and `clipboard` hand props.
  - Added 3 procedural surface textures (`concrete`, `rust-metal`, `grating`) and declarative 3-layer `StageSetDressing` (`wallBackdrop` with precast seams/vents/fusebox, `floorGrating`, semi-transparent `waterSurface` with concentric deterministic ripples, `foregroundPipes`) plus `StylizedFlatFloor` (`industrial-floor`, `clean-studio`).
- **CameraDirector v3, Deterministic Transitions & Cinematic Finishing Layer (`src/engine/core/CameraDirector.tsx`, `src/overlays/transitions/SceneTransition.tsx`, `src/overlays/layout/FinishingLayer.tsx`):**
  - Added pure testable `computeCameraTransform()` featuring `autoAspectCompensate` (spacious automatic 9:16 portrait pullback), `shotScale` (`establishing`, `wide`, `medium-wide`, `medium`, `ots`, `closeup`), `distanceMultiplier`, `framingOffset`, `dampedLookAt`, and deterministic `occlusionGuard`.
  - Added `SceneTransition` (`hard-cut`, `dip-to-black`, `cross-dissolve`, `whip-pan`, `zoom-match`, `cutaway-reveal`) with synced camera impulse (`computeTransitionCameraImpulse()`) without altering timeline or audio duration.
  - Added `FinishingLayer` providing theme-adaptive vignette, subtle color grade tint, soft bloom glow sheen, and 100% deterministic frame-locked 2D film grain (zero CSS `@keyframes`, zero heavy WebGL post-processing).
- **Theme-Adaptive Overlays & New QA Compositions (`src/overlays/`, `src/scenes/ShowcaseMatrices.tsx`, `src/Root.tsx`):**
  - Upgraded `Cutaway2D` (`parchment`, `blueprint`, `clean-editorial` palettes + `blueprint-wipe`, `panel-slide`, `3d-dim-backdrop` reveals), `Subtitles` (theme-adaptive gradient legibility band + smooth automatic fade-out before `EndCard`), and `EndCard`.
  - Added `SkinToneSheet16x9` (all 9 skin tones across `daylight-clean` & `moody-crisis`) and `ThemeComparison16x9` (all 6 themes) compositions plus `src/__tests__/themeAndCamera.test.ts` (26 total passing tests).

### Changed & Performance
- **Sable Outline Weight Hierarchy (`src/engine/core/materials.tsx`):** Applied `outlineLayer` weight scaling (`hero: 1.0`, `prop: 0.68`, `environment: 0.34`, `none: 0.0`) + GLSL soft `highlightClamp` and `disposeEngineCaches()`.
- **Draw-Call & Memory Budget Optimization (`src/engine/environment/DesertTerrain.tsx`, `src/engine/character/FacialDecal.ts`, `src/engine/props/CampfireProp.tsx`, `src/engine/environment/AtmosphericParticles.tsx`):**
  - Batched 14 desert scrub clusters (56 draw calls) into a single `<instancedMesh>` draw call.
  - Replaced unbounded per-state `CanvasTexture` map with a bounded per-character reusable `512×512` `CanvasTexture` pool (`characterFacePool`) to prevent memory growth across 10–15 min long-form renders.
  - Defaulted `CampfireProp` dynamic point-light shadows to `castShadow = false` (configurable) and replaced boxy octahedron dust particles with smooth rounded spheres inside 1 `InstancedMesh`.
- **Upgraded Showcase Storyboards & Preview Gallery:** Updated `CHARACTER_SHOWCASE_916` / `CHARACTER_SHOWCASE_16X9` (17s / 510 frames) to showcase 4 themes, industrial documentary set dressing, blueprint 2D cutaway, and clean EndCard fade-out; regenerated 8 optimized JPEG preview images (`133–241 KB` each) in `docs/previews/`.

### Fixed
- **Headgear & Beard Fit on Soft-Oval Head (`src/engine/character/Headgear.tsx`):** Refitted all 11 headgear styles and 3D beards cleanly to the tapered oval crown and chin without floating or clipping.
- **Subtitle–EndCard Overlap (`src/overlays/Subtitles.tsx`, `src/scenes/StoryboardRunner.tsx`):** Added automatic 0.28s subtitle fade-out whenever the next scene is an `EndCard`.
- **9:16 Portrait Edge Clipping (`src/engine/core/CameraDirector.tsx`):** Eliminated cramped vertical framing via `autoAspectCompensate` radial pullback.

### Removed
- Removed superseded v2.1 preview images (`showcase-9x16-facial.jpg`, `showcase-9x16-torchlight.jpg`, `showcase-9x16-mounted.jpg`, `showcase-16x9-facial.jpg`) in favor of the v3.0 multi-theme gallery.

### Verification
- `npm run verify` (`tsc --noEmit` + `biome lint src` + `vitest run`): **0 TS errors, 0 Biome errors across 63 files, 26/26 unit tests passing**, **0 `useFrame()` / `Math.random()` occurrences**.
- Visual QA stills rendered and inspected across `CharacterLineup16x9`, `ExpressionSheet16x9`, `SkinToneSheet16x9` (daylight & crisis), `CharacterShowcase916` (warm, crisis, dual-policy, blueprint cutaway, golden-hour mounted), and `CharacterShowcase16x9`.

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
