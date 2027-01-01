# Engine3D V6 — Visual Quality Gap Analysis

> **Scope:** Audited state of `3dstyleanimation` v5.0.0 (`E:\Project\Video Project\BeforeTheDawn\3dstyleanimation-public`) and mirror `engine-3d/` (`@before-the-dawn/engine-3d`), validated directly against rendered preview images in `docs/assets/previews/`, `render-metrics.json`, and inspected source files.  
> **Note on Determinism:** Baseline static scan confirms **0 runtime calls** to `useFrame(` or `Math.random(` in `src/` (matches exist only inside comments/UI labels), `tsc` 0 errors, `biome` clean, `vitest` 69/69.

---

## 1. Current State Evidence (Previews, Metrics & Source Files)

### 1.1 Directly Inspected Preview Evidence

| Preview Image (repo-relative path) | Observed Visual Defects | Primary Cause in Source |
|---|---|---|
| `docs/assets/previews/comparison/v4-vs-v5-anatomy.jpg` | `v5 Realistic Male` (~7.4H) & `Female` (~7.3H) display **razor-flat horizontal rectangular box torsos** overhanging thin tube arms; no clavicle/trapezius/deltoid slope, ribcage taper, or calf/knee landmarks; thick uniform black outlines make figures read like plastic toys; flat featureless dark ground with harsh black directional shadows and faint floating square sky particles; tiny flat painted decal faces; blocky rectangular beards/hats. | `src/engine/rigging/skinning.tsx` (6–7 elliptical loft rings, 10–14 radial segs); `src/engine/character/WardrobeMeshes.tsx` (rounded-box torso shells scaled from `LEGACY_TORSO_REFERENCE`); `src/engine/core/materials.tsx` (toon + inverted hull); `src/engine/core/LightingRig.tsx` (no IBL/AO). |
| `docs/assets/previews/characters/expression-sheet.jpg` | All 8 expressions (`CALM`, `FOCUSED`, `STERN`, `DETERMINED`, `CONCERNED`, `SURPRISED`, `RELIEVED`, `WARM SMILE`) share identical rigid torso/arm/sword poses, spherical shoulder puffs, boxy flat-top hair/shako hats, and tiny 2D black polyline brows, ellipse eyes, and single-curve mouths—zero eye depth/catchlight, zero eyelid wrap, zero cheek/lip-corner displacement, zero head tilt. | `src/engine/character/HeadAndFace.tsx` (flattened `SphereGeometry(24×20)` + `PlaneGeometry` decal); `src/engine/character/FacialDecal.ts` (14 scalars quantized `Math.round(v*20)`, 512 px Canvas 2D strokes). |
| `docs/assets/previews/characters/wardrobe-showcase.jpg` | All 6 outfits (`ALPINE PARKA`, `MARITIME NAVAL`, `MODERN SUIT`, `INDUSTRIAL TECH`, `ROYAL GOWN`, `SEA COURT`) look like **blocky toy figurines** with hard box shoulders, thick black toon borders, rigid cylinder limbs, spherical shoulder puffs, primitive box props, and flat unlit decal faces. No cloth sheen, fabric weave, leather patina, or metallic reflections. | `src/engine/character/WardrobeMeshes.tsx` (1525 lines of `OutlinedRoundedBox`/`Cylinder`); `src/engine/core/materials.tsx` (3-band `NearestFilter` toon ramp); `src/engine/core/organicMaterials.ts` bypassed. |
| `docs/assets/previews/cinematic/v5-realism-integrated-16x9.jpg` | Horse is blatantly assembled from **segmented primitive capsules/cylinders** with harsh black contour seams; covered wagon reads as flat untextured planks; pottery/barrel props carry heavy black toon outlines; desert ground displays repeating blurry blotch spots with zero contact AO or normal depth; glowing horizon does **not** cast coherent IBL reflections or realistic sky/ground fill onto characters or wagon; flat bright band behind arch suggests harsh specular/water clipping. | `src/engine/animals/ArticulatedAnimal.tsx` (primitive capsules); `src/engine/environment/ProceduralTerrain.tsx` (single texture, no biplanar/anti-tiling); `src/engine/core/pbrMaterials.ts` (256 px CPU FBM); `src/engine/core/LightingRig.tsx` (no PMREM IBL, single shadow map); `src/overlays/layout/CinematicGradingLayer.tsx` (CSS filter overlay). |

### 1.2 Baseline Render & Repository Metrics (`docs/assets/previews/render-metrics.json`)

- **CLI Still Wall-Clock (`remotion still --gl=angle`, includes bundle + browser boot per call):** `8,144 ms` (`expression-sheet.jpg`) to `14,358 ms` (`integrated-demo-16x9.jpg`); median `~9.3 s/still`.
- **Amortized GIF Frame Time (`scale: 0.35`, 36–45 frames):** `11,270 ms` / 36 f (`~313 ms/f`) to `19,930 ms` / 45 f (`~443 ms/f`), proving cold-start boot dominates short stills while actual per-frame render is far cheaper.
- **Registered Compositions:** `src/Root.tsx` contains **25** `<Composition>` entries (verified exact count).
- **Episode Consumer Audit:** `episodes/` has **14** directories (5 currently list `engine-3d` in `package.json`: `ep-wh-07`, `09`, `12`, `13`, `16`; remaining folders are legacy/vendored/archived — compat layer preserves all 13 active episodes per brief).

---

## 2. Gaps Mapped to V6 Acceptance Criteria

Severity scale: **Critical** (blocks ECR/universal mission), **High** (major visual or correctness defect), **Medium** (noticeable polish/scale gap), **Low** (incremental enhancement).

### 2.1 Character Quality (Anatomy, Face, Eyes, Hair, Wardrobe)

| Gap | Severity | Evidence | Root Cause | Impact vs V6 Goal |
|---|---|---|---|---|
| Box torsos & tube limbs with zero anatomical landmarks | **Critical** | `v4-vs-v5-anatomy.jpg`; `skinning.tsx`; `WardrobeMeshes.tsx` | 6–7 elliptical loft rings (10–14 radial segs) + box torso overlays scaled from `LEGACY_TORSO_REFERENCE`; UV seam normals duplicated | Fails ECR & realistic human silhouette at every shot distance |
| Exact height math drift (`+4.05 cm`) & coarse age buckets | **High** | `anatomy.ts:168-236` (male sums `1.8005 m` vs `rawTotal = 1.76 m`) | Non-summed offsets (`headOffsetY` overlap) & only 3 age buckets (`youth` uniform scale) | Breaks grounding/scale consistency across diverse casts |
| 29-bone rig lacks scapulae, twist bones, phalanges, jaw, eyes | **High** | `rigging/skeleton.ts`; `ArticulatedHandMesh` | Minimal capsule-era skeleton; Euler XYZ clamps cause gimbal coupling; detached box/capsule hands & boot boxes | Wrist/shoulder pinch, stiff hands, no articulated fingers/jaw |
| Zero DQS / PSD corrective morphs | **Medium** | `rigging/skinning.tsx` (zero `morphAttributes`) | Standard LBS only, no RBF pose-space shapes | Joint collapse on extreme bends/reaches |
| 2D Canvas decal face, flattened sphere head, box nose/ears | **Critical** | `expression-sheet.jpg`; `HeadAndFace.tsx`; `FacialDecal.ts` | `SphereGeometry(24×20)` flattened front + 512 px 2D decal + `OutlinedRoundedBox` nose/ears | Breaks at 3/4 & profile; impossible to hit expressive cinema close-ups |
| Dead painted eyes, quantized expressions (21 steps), only 10 presets | **Critical** | `expression-sheet.jpg`; `FacialDecal.ts:341-361`; `rig.ts:163-183` | `Math.round(v*20)` stepping; sine blink/gaze; no cornea/iris parallax, tearline, lids, bilabials, or JALI | Robotic stare, staircased blinks, lost emotion during speech |
| Primitive boxy hair & headgear; toy-box garments | **Critical** | `wardrobe-showcase.jpg`; `Headgear.tsx`; `WardrobeMeshes.tsx` | Stacked primitives with toon outlines, no conformed shells, no cloth sheen/weave, no body occlusion mask | Blocks ECR, Stylized Realism, and Feature Animation look |

### 2.2 Animation Quality (Locomotion, Transitions, Physics, Creatures, Vehicles)

| Gap | Severity | Evidence | Root Cause | Impact vs V6 Goal |
|---|---|---|---|---|
| Foot sliding on curves/turns & missing gait biomechanics | **High** | `locomotion/humanLocomotion.ts:140-200` | Stance sweeps in pelvis-local Z; missing double-support, CoM double-bump, M-curve GRF, pelvic obliquity/yaw, stance knee cushion | Weightless skating feel during camera close-ups on feet |
| Dual-eval cross-fade blend pops / mid-blend float | **High** | `locomotion/motionBlender.ts:1-77` | `lerpVec3` foot blend + simultaneous 2× pose eval without phase match or inertialization | Foot float on clip transitions; wasted CPU eval |
| 2-DOF scalar secondary springs; no cloth or collider chains | **High** | `physics/secondaryMotion.ts`; `deterministicKernel.ts` | Scalar `(pitch, lowerPitch, roll)` capped at `12 s`; no multi-bone chains, colliders, or XPBD; raw cache key without param hash | Stiff capes/hair clipping through shoulders/torsos |
| World-axis hand targets ignore rotated grip sockets | **Medium** | `interactions/objectInteraction.ts` | Offsets in world X/Z rather than object-local `GripSocketSpec` | Prop slip/floating during carries & turns |
| Capsule animals with rigid tails & solid wings | **Critical** | `v5-realism-integrated-16x9.jpg`; `ArticulatedAnimal.tsx` | Primitives despite strong `SPECIES_BIOMECHANICS` timing; no `SkinnedMesh`, scapula, fur shells, or feather cards | Creatures break realism instantly beside humans |
| Vehicle straight-line yaw & 30 s cap | **Medium** | `vehicles/historical/vehicleDynamics.ts:86-116` | Terrain sampled along constant initial `yaw`; no Ackermann steer angles; `simulateDeterministic` capped at 30 s | Drift on curved turns and long episodes |
| No animation layering, Disney overrides, or stepped cadence | **Medium** | `core/animations.ts` | Raw sine Eulers without `physicsWeight`/`artisticOverrideWeight`, squash/stretch, or `ones/twos/threes` | Hard to span Photorealistic through Anime/Comic from one rig |

### 2.3 Visual Quality (Shading, Materials, Lighting, Grading, Environments)

| Gap | Severity | Evidence | Root Cause | Impact vs V6 Goal |
|---|---|---|---|---|
| Toon lock-in & thick black inverted-hull outlines everywhere | **Critical** | All 4 previews; `materials.tsx:92-460` | `getStylizedToonMaterial()` forces 3-band `NearestFilter` toon + `BackSide` hull on characters, props, animals, scatter | Caps engine ceiling at cel-shaded toy diorama |
| Fake skin SSS & disconnected `organicMaterials.ts` | **Critical** | `organicMaterials.ts:56-243` | Skin "SSS" is constant emissive tint (`#D86A50`, `0.053`); `CharacterRig` ignores physical materials; no normal/roughness/AO maps | Wax/plastic glow with zero light-direction or curvature scatter |
| Zero HDR IBL / PMREM, zero AO, single `±12` shadow map | **Critical** | `v4-vs-v5-anatomy.jpg`; `LightingRig.tsx:255-351` | No `scene.environment`, no `PMREMGenerator`, no `GTAOPass`, fixed ortho frustum, disc contact shadows | Dead metals/eyes, harsh black shadows, floating feet |
| Display-referred 2D CSS grading; unwired HDR post-passes | **Critical** | `CinematicGradingLayer.tsx:222-283`; `webglPostPass.ts:91-326`; `StoryboardRunner.tsx:1007-1052` | CSS `backdropFilter` + radial fake DoF/bloom over sRGB canvas; `webglPostPass` never mounted; no `AgXToneMapping` | Clipped highlights, hue skew, fake bloom/DoF ignoring scene depth |
| 256 px CPU FBM textures, no ORM packing, no weathering | **High** | `v5-realism-integrated-16x9.jpg`; `pbrMaterials.ts`; `textures.ts` | 6 separate uncompressed 256² `DataTexture`s per preset regenerated per worker; no curvature/AO/height-lerp or RNM triplanar | Muddy repeating surfaces, slow worker startup |
| Single-material terrain, uniform scatter, primitive buildings | **High** | `ProceduralTerrain.tsx`; `InstancedScatter.tsx`; `HistoricalArchitecture.tsx` | 1 texture/terrain; simple rejection sampling; `ExtrudeGeometry(bevelEnabled:false)`; no trim sheets or hierarchical wind | Flat backdrops & stretched cliff UVs |
| Uncalibrated camera optics, handheld wobble, framing assist | **Medium** | `CameraDirector.tsx`; `cameraPhysics.ts`; `CinematicShotSequencer.ts` | Hardcoded 24 mm sensor height; sine-wave shake; no thin-lens CoC/rack focus; no aspect-aware NDC framing; hardcoded BTD theme luminance buckets | Less cinematic lens depth & manual 9:16 vs 16:9 framing fixes |

### 2.4 Universal Architecture (Decoupling from BeforeTheDawn)

| Gap | Severity | Evidence | Root Cause | Impact vs V6 Goal |
|---|---|---|---|---|
| Deep BTD brand/token leakage across 26–28 files | **Critical** | `brandTokens.ts`; `Subtitles.tsx:484`; `themes.ts`; `builders.ts:261-274` | `BTD_*` colors/fonts/tagline/`'BTD'` tag, `'fajr-dawn'`, `Poppins`, Indonesian strings baked into core builders/overlays | Prevents universal non-BTD reuse & multi-brand projects |
| Islamic/era editorial rules embedded in core validator | **Critical** | `schema/validate.ts:166-244,329-377`; `schema/rig.ts:16-31`; `schema/storyboard.ts:47-53` | Closed unions (`ContentPillar`, `CharacterHeadMode`, `ThemePresetId`) + hardcoded `faceless`/Middle East regex/modern cloak checks | Blocks general fantasy, sci-fi, or documentary clients |
| Flat root barrel with zero subpath exports | **High** | `lib.ts:1-13`; `engine/index.ts`; `package.json` | Single `.` export dumps internal brand/client types unconditionally | No boundary between Engine Core and Client Projects |
| Hardcoded 9:16 `1080×1920` default & Indonesian copy in core | **Medium** | `builders.ts:261-274`; `DiegeticDocumentProp.tsx` | Builder defaults portrait BTD canvas & Indonesian fallbacks | Biases engine toward one vertical client |

### 2.5 Technical Quality (Performance, Disposal, QA, CI)

| Gap | Severity | Evidence | Root Cause | Impact vs V6 Goal |
|---|---|---|---|---|
| Lossy JPEG previews & zero `gl.info` telemetry in QA | **High** | `scripts/generate-previews.mjs`; `render-metrics.json` | Hardcoded `--gl=angle` + `--image-format=jpeg --jpeg-quality=86`; logs only `elapsedMs`/`sizeKb` | Corrupts pixel diffs; fails on GPU-less Linux `--gl=swangle` CI |
| No VRAM/draw-call/triangle caps or disposal audit | **High** | `qualityProfiles.ts`; `realismValidator.ts` | Missing `programs`, `estimatedVramMb`, `renderTargets`, `BatchedMesh`, and automated `.dispose()` cycle tests | Risk of ANGLE VRAM leaks / OOM crashes in 60–120 s HDR renders |
| No Benchmark A–F visual regression suite or HTML report | **High** | `Root.tsx` (25 showcases, no canonical benchmarks); `package.json` | No dual-metric (`odiff`/`pixelmatch` + `ssim.js`) golden-PNG gate or per-backend isolation | Cannot verify V6 upgrades or catch shader regressions safely |
| No chunked render workflow for long episodes | **Medium** | `package.json` render scripts | Monolithic `remotion render` on 1,800–3,600 frame episodes | Known Remotion ANGLE headless memory accumulation |

---

## 3. Keep / Refactor / Replace Verdict per Subsystem

| Subsystem / File Area | Verdict | Rationale & V6 Target |
|---|---|---|
| `core/prng.ts` & determinism discipline | **KEEP** | Clean zero-`Math.random()` / zero-`useFrame()` foundation. |
| `rigging/ikSolvers.ts` | **KEEP & EXTEND** | Analytic 2-bone, foot-ground, arm-hand, look-at IK are solid; add foot-lock pins & torso reach assist. |
| `physics/deterministicKernel.ts` | **KEEP & EXTEND** | Clean `dt=1/60s` kernel; add parameter-hashed cache keys, XPBD compliance, capsule colliders, bounded pre-warm. |
| `locomotion/balanceSolver.ts` (`computeSequencedBodyTurn`) | **KEEP & EXTEND** | Good eye→head→neck→chest→pelvis lag; add CoM vaulting & IK pelvis-drop. |
| `animals/animalBiomechanics.ts` | **KEEP** | Accurate gait phases/duty factors (`horse` trot vs `camel` pace, bird flap); drive new `SkinnedMesh` rigs. |
| `core/CameraDirector.tsx` & `cameraPhysics.ts` | **REFACTOR** | Strong SLERP/occlusionGuard/spring foundation; add sensor formats, thin-lens CoC, `1/f` handheld noise, composition assist. |
| `core/CinematicShotSequencer.ts` | **REFACTOR** | Replace hardcoded BTD luminance buckets with physical EV / key:fill stop auditing + shot grade overrides. |
| `core/PlanarReflectionFloor.tsx` & `VolumetricGodRays.tsx` | **REFACTOR** | Keep deterministic Lengyel oblique RT; add roughness blur mips + `toneMapped:false` HDR + depth-softened volumetric fade. |
| `core/qualityProfiles.ts` | **REFACTOR** | Preserve legacy exports; add VRAM MB, draw-call, triangle, AA, HDR, AO, CSM, and `preview`/`final` budgets. |
| `locomotion/humanLocomotion.ts` | **REFACTOR** | Add Winter double-support, CoM double-bump, GRF, pelvic obliquity/yaw, stance knee flexion, world-space foot-lock. |
| `interactions/objectInteraction.ts` | **REFACTOR** | Upgrade world-axis offsets to object-local `GripSocketSpec` transforms + carry bounce. |
| `vehicles/historical/vehicleDynamics.ts` | **REFACTOR** | Keep zero-slip formula; fix curved-heading arc integration, add Ackermann steer, lift 30 s cap. |
| `environment/ProceduralTerrain.tsx` & `InstancedScatter.tsx` | **REFACTOR** | Keep deterministic `getTerrainHeight`; add biplanar 4-layer splatting, `textureNoTile`, rule scatter, `BatchedMesh`, 2-tier wind. |
| `architecture/HistoricalArchitecture.tsx` & `props/` | **REFACTOR** | Upgrade to modular grid kits, trim sheets, world-space weathering, CC0 GLB loader (`GLTFLoader` + `MeshoptDecoder`). |
| `overlays/{Subtitles,EndCard,cutaway,layout,tech}` | **REFACTOR** | Strip `BTD_*` imports; consume `OverlayBrandTokens` via Context/props. |
| `schema/{storyboard,rig,theme,builders,validate}.ts` | **REFACTOR / SPLIT** | Widen unions, move BTD tokens/validators/Indonesian copy to `Projects/BeforeTheDawn/`, keep `compat/v5.ts` preserving all `src/lib.ts` exports (incl. `validateProductionConsistency()`). |
| `core/materials.tsx` + `organicMaterials.ts` + `pbrMaterials.ts` | **REPLACE (with compat shim)** | Replace toon lock-in & fake emissive skin SSS with unified OpenPBR-inspired `MaterialProfile` + `StyleAdapter`, Penner LUT, ORM+Height, KTX2/procedural cache. |
| `core/LightingRig.tsx` | **REPLACE (with compat shim)** | Replace un-IBL'd 3-point rig with procedural `PMREMGenerator` IBL, `Sky`, `CSM`/PCSS (via `ShaderPatchPipeline`), Key:Fill ratios, practicals, height fog. |
| `overlays/layout/CinematicGradingLayer.tsx` & `core/webglPostPass.ts` | **REPLACE** | Retire CSS `backdropFilter` grading/DoF/bloom; mount linear HDR `EffectComposer` (dedicated MSAA RT → resolve → `DeterministicGTAOPass`, `UnrealBloom`, CoC DoF, `LinearGradePass`, `OutputPass`, post-tonemap LDR AA). |
| `character/{CharacterRig,HeadAndFace,FacialDecal,WardrobeMeshes,Headgear}` + `rigging/skinning.tsx` | **REPLACE (keep v3/v5 legacy opt-in)** | Replace tube lofts, flattened sphere head, 2D sticker face, box wardrobe/hair with CC0-hybrid `SkinnedMesh` + landmark fallback, `humanoid-v6`, DQS/PSD, ARKit-52 + JALI + refractive eyes, conformed garments. |
| `locomotion/motionBlender.ts` & `physics/secondaryMotion.ts` | **REPLACE (keep adapters)** | Replace dual-eval cross-fade with Bollo quintic inertialization + phase matching; replace 2-DOF springs with VRM Verlet chains + bounded XPBD cloth. |
| `animals/ArticulatedAnimal.tsx` | **REPLACE** | Replace capsule animals with anatomical `SkinnedMesh` quadruped/avian rigs + fur shells/cards + feather cards. |
| `core/brandTokens.ts` | **MOVE** | Move to `src/Projects/BeforeTheDawn/brand/btdTokens.ts`; replace core ref with neutral `BrandTokenConfig`. |
| `scripts/generate-previews.mjs` | **REFACTOR / AUGMENT** | Add lossless PNG Benchmark A–F runner (`scripts/visual-regression.mjs`), `--gl` portability, `gl.info` telemetry, chunked render script. |
