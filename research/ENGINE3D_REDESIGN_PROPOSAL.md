# Engine3D V6 — Redesign Proposal & Stage 1+ Architecture Blueprint

> **Package:** `3dstyleanimation` (`6.0.0`, MIT) · Mirror: `engine-3d/` (`@before-the-dawn/engine-3d` `6.0.0`, consumed by 13 active BeforeTheDawn episodes via `file:../../engine-3d`).  
> **Core Mission:** Transform Engine3D from a BTD-specific stylized toon diorama engine into a **universal, style-profile-driven, deterministic WebGL2 cinematic 3D animation engine** defaulting to **Expressive Cinematic Realism (ECR)**.  
> **Hard Stack Constraints:** `three ^0.174.0` (WebGL2), `@react-three/fiber ^9.1.2`, `@remotion/three` + `remotion ^4.0.286`, React 19, TS `^5.7.3`, Vitest `^3.0.9`, Biome `^1.9.4`. Zero `useFrame()`, zero `Math.random()`, zero cross-frame temporal accumulation, **zero new runtime npm dependencies** (`three/examples/jsm` allowed).

---

## 1. Current Engine Limitations

Already-audited V5 limitations (corroborated directly by `docs/assets/previews/` and `research/VISUAL_QUALITY_GAP_ANALYSIS.md`):

- **Shading ceiling:** `getStylizedToonMaterial()` forces 3-band `NearestFilter` cel shading and uniform `BackSide` inverted-hull black outlines across characters, animals, props, and scatter. `organicMaterials.ts` defines 12 `MeshPhysicalMaterial` profiles whose skin "SSS" is merely a constant emissive tint (`#D86A50`, `0.053`) and is bypassed by `CharacterRig`.
- **Lighting & color science:** `LightingRig.tsx` uses hemisphere + 3 directionals, a single `1024/2048` `±12` ortho shadow map, and static `fogExp2`—with **no PMREM/IBL**, **no AO**, and **no projected contact shadows**. `CinematicGradingLayer.tsx` applies display-referred 2D CSS `backdropFilter` grading and radial fake DoF/bloom, while `webglPostPass.ts` sits unwired.
- **Character & facial anatomy:** `anatomy.ts` drifts `+4.05 cm` on realistic adult male (`1.8005 m` vs `1.76 m`). `skinning.tsx` lofts 6–7 elliptical rings (10–14 radial segs) with duplicated UV-seam normals and zero morph targets on a 29-bone skeleton (no scapulae, twist bones, phalanges, jaw, or eyes). `HeadAndFace.tsx` uses a flattened `SphereGeometry(24×20)` + 512 px 2D Canvas decal (`FacialDecal.ts`, quantized to 21 steps) + rounded-box nose/ears. `WardrobeMeshes.tsx` (1525 lines) and `Headgear.tsx` are boxy primitives scaled over thin tubes.
- **Creatures, worlds & camera:** `ArticulatedAnimal.tsx` builds capsule/cylinder animals despite strong `SPECIES_BIOMECHANICS` data; `ProceduralTerrain.tsx` uses one texture per terrain; `InstancedScatter.tsx` uses uniform rejection sampling; `HistoricalArchitecture.tsx` uses non-beveled extrusions; `CameraDirector.tsx` hardcodes 24 mm sensor height and sine shake; `vehicleDynamics.ts` samples terrain along constant yaw with a 30 s cap.
- **Animation gaps:** Strong deterministic foundations (`ikSolvers.ts`, `deterministicKernel.ts`, `animalBiomechanics.ts`, `cameraPhysics.ts`) are undermined by pelvis-local foot sliding, 2× dual-eval cross-fades, 2-DOF scalar springs, and world-axis hand offsets.
- **Single-client lock-in:** BTD brand tokens, `'fajr-dawn'`, `Poppins`, Indonesian strings, `9:16` defaults, and Islamic/era validator rules leak across 26–28 files inside core.
- **QA & perf blind spots:** `generate-previews.mjs` writes lossy JPEG-86 with hardcoded `--gl=angle` and no `gl.info` / VRAM metrics; no Benchmark A–F golden-PNG suite or disposal audit exists.

---

## 2. New Visual Direction

**Default Art Direction — Expressive Cinematic Realism (ECR):**  
A physically grounded, film-lit 3D world with **emotionally readable, slightly idealized human appeal**—combining believable linear-HDR PBR lighting, IBL reflections, rich skin/eye/cloth/hair response, and grounded biomechanical motion with **subtle cinematic restraint** (calibrated key:fill contrast, warm/cool depth separation, clean figure-ground silhouettes, and gentle artistic exaggeration `artisticOverrideWeight ≈ 0.15`). ECR sits conceptually between *live-action cinematography* (Deakins / Framestore) and *elevated stylized realism* (*Arcane* / Pixar appeal), without forcing every client into realism—all 10 style profiles run over the same rendering core.

**ECR Avoid List (Hard Rejections):**
- **NO** uniform thick black inverted-hull outlines on `Photorealistic`, `Cinematic Realism`, `ECR`, or `Stylized Realism` (`outline.mode = 'none'` default; optional light-faded hairline post-edge only when opted in, `DL-04`).
- **NO** 3-band `NearestFilter` toon ramps on organic skin, cloth, or environments in realistic profiles.
- **NO** flat 2D sticker/decal faces, painted static catchlights, or rounded-box noses/ears/hair blocks on `hybrid-3d` characters.
- **NO** razor-flat rectangular box torsos, thin tube limbs, or uniform plastic roughness across materials.
- **NO** emissive-tint fake skin SSS, CSS `backdropFilter` grading, fake radial-gradient bloom, or fake radial-blur DoF.
- **NO** harsh crushed `#000` unlit shadows (PMREM sky/ground bounce always active) or unmotivated rim/fill floods.
- **NO** floating feet, disc-only shadow blobs on slopes, or primitive capsule animals beside realistic humans.
- **NO** cross-frame temporal accumulation (`TAA`/temporal denoise) or non-deterministic randomness.

---

## 3. New Architecture

Six clean architectural domains separate the universal engine from client projects (`DL-14`):

```text
src/
├── Engine3D/
│   ├── Core/          # math/prng, config (ProjectConfig), camera, optics, physics (dt=1/60), ik, locomotion, animation, interactions, tokens, utils
│   ├── Characters/    # CharacterSpec, anatomy (ANSUR II), skeletonV6, swingTwist, dqs, psdRbf, baseMeshLoader, proceduralFallback, garmentLayers, facial (FACS/JALI/eyes/wrinkles)
│   ├── Assets/        # AssetTemplates, GlbAssetLoader, animals (SkinnedCreatureRig), vehicles, mounts, architecture (modular kits), props, hardSurface, tech, environment (terrain/wind/scatter), vfx
│   ├── ArtDirection/  # styleProfiles (10), lightingProfiles (10), iblEnvironment, renderPipeline (HDR composer + passes), shadowSystem (CSM/PCSS), materials (MaterialProfile + StyleAdapter + skin/hair/triplanar + texturePipeline)
│   └── Production/    # schema (extensible), builders (createProjectStoryboard), validation (coreValidate + determinismAudit), overlays (brand-neutral Context), runner (StoryboardRunner), templates, benchmarks (A-F)
├── Projects/
│   └── BeforeTheDawn/ # btdTokens, btdThemes ('fajr-dawn'), btdValidators (faceless/adab/era), btdTemplates, characters, storyboards, showcases, locale/id.ts
└── compat/
    └── v5.ts          # @deprecated root re-export shim preserving 13 BTD episode imports verbatim through v6.x
```

### 3.1 Move / Rename Summary Table

| Current V5 Path (`src/...`) | Target V6 Path (`src/...`) | Disposition |
|---|---|---|
| `engine/core/{prng,cameraPhysics,CameraDirector,CinematicShotSequencer,animations}.*` | `Engine3D/Core/{math,camera,animation}/` | Keep & extend |
| `engine/{physics,rigging,locomotion,interactions}/*` | `Engine3D/Core/{physics,ik,locomotion,interactions}/` | Keep & extend (replace `motionBlender`, `secondaryMotion`) |
| `engine/core/{qualityProfiles,PlanarReflectionFloor,VolumetricGodRays,webglPostPass,LightingRig}.*` | `Engine3D/ArtDirection/{pipeline,lighting,post}/` | Refactor / replace composer |
| `engine/core/{materials,organicMaterials,pbrMaterials,textures,themes}.*` | `Engine3D/ArtDirection/{materials,themes}/` | Replace w/ unified `MaterialProfile`; strip `'fajr-dawn'` |
| `engine/core/brandTokens.ts` | `Projects/BeforeTheDawn/brand/btdTokens.ts` | Move; core keeps neutral `BrandTokenConfig` |
| `engine/character/*` | `Engine3D/Characters/` (+ BTD presets → `Projects/BeforeTheDawn/characters/`) | Replace hero path; keep `plain`/`faceless` capability & v3/v5 legacy |
| `engine/{animals,vehicles,mounts,architecture,props,hard-surface,tech,environment,vfx}/*` | `Engine3D/Assets/*` | Upgrade creatures/terrain/vehicles; strip Indonesian fallback literals |
| `engine/validation/*` | `Engine3D/Production/validation/` | Extend w/ determinism, disposal & budget gates |
| `schema/{storyboard,rig,animals,historical,quality,tech,theme}.ts` | `Engine3D/Production/schema/` | Widen client unions with `\| (string & {})` |
| `schema/builders.ts` | `Engine3D/Production/builders/` | Generic `createProjectStoryboard()`; BTD `createEpisodeStoryboard()` in compat |
| `schema/validate.ts` | Split: `Engine3D/Production/validation/coreValidate.ts` + `Projects/BeforeTheDawn/policies/btdValidators.ts` | Pluggable `EditorialPolicyValidator[]` |
| `scenes/StoryboardRunner.tsx` | `Engine3D/Production/runner/StoryboardRunner.tsx` | Mount `RenderPipeline`, accept `projectConfig?` |
| `overlays/{Subtitles,EndCard,cutaway,layout,tech}/*` | `Engine3D/Production/overlays/` | Read `OverlayBrandTokens` from Context/props |
| `templates/sceneTemplates.ts` | Split: `Engine3D/Production/templates/` + `Projects/BeforeTheDawn/templates/` | Strip `'fajr-dawn'` default |
| `storyboards/*`, `scenes/*Showcases*.tsx` | `Projects/BeforeTheDawn/{storyboards,showcases}/` (universal demos stay in `Engine3D/Production/benchmarks/`) | Decouple client demos |
| `lib.ts` | `lib.ts` → re-export `compat/v5.ts` | Thin zero-breakage compat barrel |

### 3.2 Compatibility Layer & SemVer Policy

- **`package.json#exports`:** Expose `.` (`compat/v5`), `./core`, `./characters`, `./assets`, `./art-direction`, `./production`, `./projects/before-the-dawn`, and `./compat/v5`. Because `3dstyleanimation-public/tsconfig.json` uses `"moduleResolution": "bundler"`, audit all 5 episodes declaring `engine-3d` (`ep-wh-07, 09, 12, 13, 16`) and the remaining 8/9 folders for `"moduleResolution": "node"` compatibility—shipping a `typesVersions` fallback in `package.json` if any consumer requires legacy resolution.
- **13 BTD Episode Protection (Full `src/lib.ts` Parity):** Importing from the root package (`3dstyleanimation` or `@before-the-dawn/engine-3d`) resolves to `compat/v5.ts`, which commits to preserving **every export currently in `src/lib.ts`** (`export * from './engine'`, `./overlays`, `./schema`, `./templates`, `StoryboardRunner`, `SceneExtraRenderContext`, `StoryboardRunnerProps`), binding `BTD_PROJECT_CONFIG` inside `@deprecated` wrappers (`createEpisodeStoryboard`, `validateStoryboard`, **`validateProductionConsistency`** [verified at `src/schema/validate.ts:592`], `BTD_*` tokens, `normalizeBrandTag`, `HEAD_FACE_PRESET`, `headMode: 'faceless'`). Existing episodes compile untouched through all `6.x` releases.
- **Note on `validateStoryboard()` dual semantics:** Root `compat/v5` attaches `btdEditorialValidators` automatically; `./production`'s `validateStoryboard(sb, { validators })` is strictly neutral unless validators are passed.
- **Mirror parity:** `3dstyleanimation-public` (`3dstyleanimation`) and `engine-3d/` (`@before-the-dawn/engine-3d`) share identical source trees, exports, and version numbers; only `package.json` `name`/`repository` differ.
- **SemVer 2.0.0 track:** `6.0.0-alpha.1` (architecture split + HDR composer + compat barrel) → `6.0.0-rc.1` (Benchmark A–F pass + BTD episode `tsc`/visual smoke) → `6.0.0` (mirror sync & release). Removal of `compat/v5` deferred no earlier than **`7.0.0`** (pending Open Question #7 episode audit).

---

## 4. Proposed Rendering Techniques

**Single WebGL2 Pipeline — Zero New Runtime Deps (`three/examples/jsm` only):**

```text
Scene (MeshPhysicalMaterial via ShaderPatchPipeline + PMREM IBL + CSM/PCSS + Sky/HeightFog)
  │
  ▼
Dedicated MSAA Scene RenderTarget (HalfFloatType, samples=4 on high/ultra; probe maxSamples)
  │   └── Explicit single-sample resolve blit (WebGL2 blitFramebuffer) into non-MSAA RT ──┐
  │       (Prevents EffectComposer.js L37/L185 from cloning samples:4 to ping-pong!)    │
  ▼                                                                                      ▼
EffectComposer (NON-MSAA HalfFloatType RGBA ping-pong buffers — safe for sampler2D reads)
  ├── 1. RenderPass / CopyBlit   (linear scene-referred HDR; WebGL skips tone map to offscreen RT)
  ├── 2. DeterministicGTAOPass   (seeded pdNoiseTexture, transparent-mesh filter, internal G-buffer, OUTPUT.Off ambient/depth-masked composite; high 0.5x / ultra 1.0x)
  ├── 3. UnrealBloomPass         (HDR threshold >= 1.0, mip-pyramid soft halation; medium+)
  ├── 4. PhysicalDoFPass         (thin-lens CoC from focalLengthMm, fStop, sensorWidthMm, focusDist, dofOverride; medium+; Stage 7)
  ├── 5. VelocityMotionBlur      (McGuire TileMax/NeighborMax; dual eval t vs t-shutter/fps + velocity MRT; final/ultra opt-in)
  ├── 6. NPRStylePass            (Sobel dynamic inklines / halftone / Kuwahara brushstroke; style-gated)
  ├── 7. LinearGradePass         (exposureStops → kelvinTemp WB → tintMagentaGreen → ASC-CDL LGG → contrast/sat → vignetteStrength → grainIntensity [spatial-XY hash ONLY, never time-random] + shot transitionBlendSec)
  ├── 8. OutputPass              (reads renderer.toneMapping per §8.2 precedence + sRGB transfer ONCE — DL-02! Outputs bounded LDR [0..1] RT)
  └── 9. AntialiasPass (LDR!)    (SMAAPass on medium/ultra; ShaderPass(FXAAShader) on low — MUST run AFTER OutputPass on [0..1] LDR! DL-01, DL-21)
```

- **Key Technical Decisions & Verified r174 Fixes:**
  - **R3F / Remotion Frame-Sync Contract:** `EffectComposer.render()` is invoked deterministically inside **`useLayoutEffect` keyed strictly to `useCurrentFrame()`**—zero `useFrame()` render loop, explicit R3F render-priority / `autoClear` control so R3F does **not** perform a redundant default `gl.render()`, and Remotion `delayRender()` / `continueRender()` gating for any async GLB/KTX2 load before the first composer render.
  - **Dedicated MSAA Scene Target + Resolve Blit (`DL-20`):** Verified `three@0.174.0/examples/jsm/postprocessing/EffectComposer.js` (`L37, L185`) executes `this.renderTarget2 = renderTarget.clone()`, propagating `samples: 4` onto **both** ping-pong buffers. On WebGL2 (especially ANGLE/SwANGLE), fullscreen passes cannot reliably sample multisampled buffers as `sampler2D`. Therefore, `RenderPass` renders into a dedicated `samples: 4` `HalfFloatType` target (when `maxSamples >= 4`) and resolves into **non-MSAA** `HalfFloatType` `EffectComposer` ping-pong targets prior to Pass 2.
  - **Post-Tonemap LDR Anti-Aliasing (`DL-21`, `DL-01`):** Verified `three@0.174.0/examples/jsm/shaders/FXAAShader.js` (`L54: dot(rgb, vec3(0.3, 0.59, 0.11))`) and `SMAAPass` expect bounded perceptual/LDR `[0..1]` color; running them on unbounded linear HDR `> 1.0` breaks edge-contrast thresholds and causes highlight halos. `AntialiasPass` (`SMAAPass` / `ShaderPass(FXAAShader)`) **runs as Pass 9 AFTER `OutputPass`** (`OutputPass.renderToScreen = false` when AA is active, writing to an LDR `UnsignedByteType` target; AA pass renders to screen). `FXAAPass.js` does not exist in r174.
  - **`DeterministicGTAOPass` Wrapper/Subclass (`DL-09`):** Verified 4 defects in stock `three@0.174.0/examples/jsm/postprocessing/GTAOPass.js`:
    1. `generateNoise()` (`L540`) instantiates `new SimplexNoise()` with **no seed**, defaulting to `Math.random()` (256 random calls per worker instance → breaks parallel Remotion determinism & golden-PNG parity!). **Fix:** override `generateNoise()` with deterministic seeded PRNG (`src/Engine3D/Core/math/prng.ts`).
    2. Passing an external `depthTexture` via `setGBuffer()` leaves `this.normalRenderTarget` `undefined`, throwing `TypeError` at `L154` (`dispose`), `L208` (`setGBuffer`), and `L495` (`setSize`). **Fix:** let `DeterministicGTAOPass` own its internal normal/depth RT (or override `setGBuffer`/`dispose`/`setSize` with null guards).
    3. `overrideVisibility()` (`L516`) only hides `object.isPoints || object.isLine`; transparent `VolumetricGodRays`, water, hair cards, and sky dome pollute depth/normals. **Fix:** hide `material.transparent`, `userData.excludeFromAO`, and sky domes during the AO pre-pass.
    4. `OUTPUT.Default` (`L106/L122`: `blendSrc: DstColorFactor`) multiplies AO across **full already-lit HDR radiance**, crushing direct sunlight, specular highlights, sky, and emissives. **Fix:** use **`GTAOPass.OUTPUT.Off`** and composite AO purely against ambient/indirect diffuse energy (depth-masked, preserving emissives/speculars/direct key light).
  - **No `NoToneMapping` bug (`DL-02`):** Keep `gl.toneMapping` set to the resolved `ToneMappingMode` (see §8.2 precedence!) so `OutputPass` (`L48–67`) compiles the matching `AGX`/`ACES_FILMIC`/`NEUTRAL` define. `RenderPass` skips tone-mapping into offscreen targets; `OutputPass` applies tone mapping + sRGB conversion **exactly once**.
  - **Composable `ShaderPatchPipeline` & `CSM` Disposal Guard (`DL-22`):** Verified `three@0.174.0/examples/jsm/csm/CSM.js` (`L269, L364`) directly **overwrites** `material.onBeforeCompile` and `delete`s it on `dispose()`. Because V6 stacks `StyleAdapter`, `DQS`, `WrinkleNormalBlending`, `BiplanarTerrain/textureNoTile`, `VegetationWind`, `ORM+Height`, `PCSS`, and `CSM` on the same materials, **all** shader patches MUST register through a central ordered `ShaderPatchPipeline` hook-chaining + `customProgramCacheKey` composer (`Core/contracts/`), wrapping `CSM.setupMaterial` so it never clobbers or deletes sibling hooks.
  - **Procedural HDR IBL:** `IBLFactory` bakes `Sky` (Preetham/Hosek-Wilkie) or `StylizedSkyDome` + optional `RoomEnvironment` fill panels via `PMREMGenerator.fromScene()`, cached by deterministic hash, zero `.hdr` files.
  - **Shadows & Reflections:** `CSM` (3 cascades `high`/`ultra` outdoor, 2 `medium`, tight single frustum indoors) + deterministic rotated-Poisson PCSS (`gl_FragCoord.xy` seed). `PlanarReflectionFloor.tsx` adds a custom separable blur/mip shader (2–3 levels) with `toneMapped: false` HDR output. `VolumetricGodRays.tsx` adds depth-buffer `smoothstep` soft clipping + height-exponential Mie aerial perspective.

---

## 5. Proposed Character Architecture

- **Hybrid Base-Mesh Strategy (`DL-05`):**
  - **Primary Hero (`LOD0–LOD1`, `meshSource: 'auto' | 'glb'`):** Authored **CC0 1.0** base mesh derived from MakeHuman `hm08` / Naver **Anny** topology (13,380 body verts, clean concentric loops at joints/eyes/mouth), compressed with `EXT_meshopt_compression` and loaded via bundled `GLTFLoader` + `meshopt_decoder.module.js` (`delayRender()`/`staticFile()`).
  - **Procedural Fallback (`LOD2–LOD3`, tests & zero-asset mode, `meshSource: 'procedural'`):** Rewritten landmark-driven super-ellipse/Fourier `SkinnedMesh` builder featuring sagittal S-curve spine, clavicle slope, deltoid/calf asymmetry, side-weighted rings, and welded UV-seam normals (`dot > 0.999`).
- **Exact Allometric Proportions (`anatomy.ts`):**
  - ANSUR II means (male `1.756 m`, female `1.628 m`, F/M `0.927`, **7.5H** realistic canon; optional **8H** heroic; infant `≤3.5H`, child `~5H`, adolescent `~6.5H`, elder kyphosis bias). Guaranteed `|sumParts - totalHeight| ≤ 1e-4 m`, soles at `y = 0`.
  - Continuous `CharacterSpec` identity params: `ageYears`, `sexPresentation`, `heightMeters`, `weight`, `muscle`, `waistToHipRatio`, `ethnicBlend` simplex (`african/asian/caucasian`), `faceStructure` offsets, and deterministic hash-seeded `asymmetryStrength` (`0.35` default ECR).
- **Canonical `'humanoid-v6'` Skeleton (73 bones LOD0, `DL-07`):**
  - **25 retained core V5 bones** (V5's 29 minus aggregate `fingersL/R` & `thumbL/R`, verified in `src/engine/rigging/skeleton.ts`) **+ 2 scapulae** (`scapulaL/R`) **+ 8 twist bones** (`upperArm/forearm/thigh/shin` L/R via pure `decomposeSwingTwist()`) **+ 30 finger phalanges** (15/hand replacing `ArticulatedHandMesh`) **+ 8 facial bones** (`jaw`, `eyeL/R`, `lidUpperL/R`, `lidLowerL/R`, `tongueRoot`) = **73 bones**. LOD1 prunes to ~39 bones; LOD2 & legacy map directly to `'humanoid-v5'` 29 bones.
- **Layered Deformation:** Default **LBS** (`low`/`medium`) + optional **Dual Quaternion Skinning (DQS)** (`high`/`ultra`, registered via `ShaderPatchPipeline` + `customDepthMaterial` parity) + **≤24 sparse CPU RBF Pose-Space Correctives** (`solveRbfCorrectives()` pure TS).
- **Conformed Garment Layering:** Replace boxed `WardrobeMeshes.tsx` with `garmentLayers[]` (`base | mid | outer | footwear | headgear | accessory`), morph-synced conformed GLB shells/procedural drapes, and `bodyMaskRegions` bitmask hiding occluded skin beneath clothes.
- **3-Tier Deterministic LOD:** Camera-distance selected per frame (zero hysteresis state): `LOD0` (13–22k tris), `LOD1` (4.5–8k), `LOD2` (1.2–2.5k), `LOD3` (≤600 crowd proxy).
- **Skin, Hair & Cloth Materials (`Engine3D/ArtDirection/materials/`):** Single `MaterialProfile` schema across 17 categories (`skin..scales`), **128×128 Penner pre-integrated `(N·L, curvature)` SSS LUT** (`DL-08`, using **precomputed vertex curvature attributes** to avoid `dFdx/dFdy` faceting) + regional chromophores + 512² pore micro-normals, **Charlie sheen** + weave normals on cloth, **dual-lobe Marschner/Kajiya-Kay hair cards** with fixed inside-out opaque-core sort, and **ORM+Height** curvature/AO weathering + object-space RNM triplanar. Procedural zero-CDN fallback + optional self-hosted `.ktx2` (`UASTC` normal, `ETC1S` albedo/ORM, `DL-15`).

---

## 6. Facial & Emotional Performance Architecture

- **Hybrid 3D Face Rig (replaces 2D Canvas sticker for `hybrid-3d` profiles):** Sculpted head with orbital sockets, zygomatic arches, brow ridge, nose, philtrum, lips, oral cavity, teeth, and tongue—driven by facial bones (`jaw`, `eyeL/R`, `lidUpper/Lower L/R`, `tongueRoot`), **ARKit-52–compatible FACS morph targets** (exact Apple naming for interop), and sparse combo/RBF correctives.
- **Full Float-Precision `FACSSolver`:** Removes V5's 21-step `Math.round(v*20)` quantization. Encodes **17 canonical emotion recipes** (`neutral`, `happy`, `sad`, `angry`, `fearful`, `surprised`, `disgusted`, `curious`, `confused`, `suspicious`, `proud`, `embarrassed`, `relieved`, `frustrated`, `determined`, `exhausted`, `shocked`) plus legacy V5 aliases, onset/hold/offset envelopes, hemiface asymmetry (`leftLagSec`), and `40–200 ms` micro-expressions.
- **JALI Dual-Channel Lip-Sync (`DL-19`):** Splits speech into independent **Jaw (JA)** and **Lip (LI)** envelopes with phoneme-class anticipation/carryover (`bilabial-close` guarantees lip seal; `lip-heavy` anticipates onset). Layers additively over emotion with dynamic jaw damping so smiling/anger persists during speech. Language-neutral **IPA core** with pluggable `en-ARPAbet` & `id-ID` dictionaries.
- **Physically Based Eyes & Eyelid Coupling:** Cornea dome (`IOR 1.376`, `clearcoat: 1.0`, `roughness: 0.02–0.05`) with Snell view-ray parallax iris refraction, dynamic pupil dilation (`0.25..0.85`), dark limbal ring, vascular sclera tint, wet tearline/meniscus ribbon, and automatic lid-to-eye pitch tracking (`upper ≈ 0.55`, `lower ≈ 0.72`).
- **Biologically Grounded Gaze & Blinks:** Pre-seeded deterministic **Doughty (2001)** context-modulated blink schedule (`reading`, `primary-gaze`, `conversation`, `alert`, `exhausted`; asymmetric 80–110 ms close / 190–260 ms open; double-blinks) + **Bahill et al. (1975)** main-sequence ballistic saccades (`20 + 2.2 × ampDeg` ms) + **100–200 ms eye-leads-head** anticipation + VOR counter-rotation.
- **Region-Masked Wrinkle Normals:** AU weights drive 6 facial tension regions (`forehead`, `glabella`, `crowsFeetL/R`, `nasolabialL/R`, `noseBridge`, `chin`) in `MeshPhysicalMaterial.onBeforeCompile` (skipped on `LOD2+` / `Graphic` / `Minimalist`).
- **`EmotionalPerformance` Layer & Unified `HeadFaceMode` Contract (`DL-16`, `DL-23`):** Coordinates `{ face, gaze, headTilt, breathRate, shoulderLift, gestureEnergy, postureLean, blinkMode }` from dramatic beats. Core uses **one unified enum** across `StyleProfile.faceRenderMode`, `CharacterSpec.face.mode`, and rendering: **`HeadFaceMode = 'hybrid-3d' | 'stylized-3d' | 'decal-2d' | 'plain' | 'masked'`** (legacy aliases: `'faceless' → 'plain'`, `'restricted' → 'masked'`, `'facial' | 'full-3d' → 'hybrid-3d'`, `'decal-legacy' → 'decal-2d'`). `'plain'` and `'masked'` are purely generic rendering capabilities—zero religious/editorial rules inside `Engine3D/`.

---

## 7. Proposed Animation Architecture

Keep and extend V5's strong deterministic core (`ikSolvers.ts`, `deterministicKernel.ts`, `balanceSolver.ts`, `animalBiomechanics.ts`, `vehicleDynamics.ts`, `cameraPhysics.ts`) under one composable **`AnimationStack`**:

- **Biomechanical Gait & Zero-Slide Foot Locking:** Upgrade `humanLocomotion.ts` with Winter (2009) double-support (`8–12% × 2`), `3.5–5.5 cm` vertical CoM double-bump, M-curve vertical GRF (`1.1–1.25 BW`), `3–5°` pelvic obliquity, `6–10°` pelvic yaw, and `12–22°` walk / `35–45°` run stance knee flexion. Integrate root path via fixed `dt=1/60s` arc-length (`distanceTraveled`) and pin stance feet in world XZ via `footLock.ts` (`heel → sole → toe → unlock`, slide `< 2 mm`).
- **Seamless Transitions:** Replace `motionBlender.ts` dual-eval cross-fade with **Bollo (2018) quintic inertialization** (single target eval, C² continuity, overshoot clamp, `v0` from `t_switch - 1/60s`) preceded by **8-candidate phase-indexed procedural pose matching**.
- **Secondary Motion & Bounded Cloth (`DL-13`):** Replace 2-DOF scalar springs with **`VRMC_springBone-1.0` Verlet chains** + sphere/capsule colliders (sliding pre-warm window `[max(0, t-3s), t]`) and bounded **XPBD cloth** (`≤12×12` grid, `2–4` substeps, `0.5 s` pre-roll or optional shot-baked `Float32Array` so 120 s episodes seek in `< 2 ms/frame`).
- **Art-Directable Performance Layer:** `AnimationLayer` blends via `physicsWeight` (`0..1`), `artisticOverrideWeight` (`0..1`), `BoneMask` SLERP, **Disney 12-principle overrides** (anticipation, volume-preserving squash/stretch `sx=sz=1/√sy`, Bezier arcs, follow-through), **object-local `GripSocketSpec` IK**, and **stepped variable cadence** (`ones | twos | threes`, camera stays smooth on `1s`).
- **Creatures, Worlds & Vehicles:** Upgrade `ArticulatedAnimal.tsx` to `SkinnedCreatureRig` (quadruped floating scapula + 3-bone hindlimb + Verlet tail; avian 3-bone arm + shingled feather-card wing fold; fur shells `0..16` LOD-clamped). Upgrade `ProceduralTerrain` (biplanar 4-layer splat + `textureNoTile`), `InstancedScatter` (slope/height/Voronoi rules + `BatchedMesh` + 2-tier vertex wind), `HistoricalArchitecture` (modular grid + trim sheets + world-Y grime), and `vehicleDynamics.ts` (curved-heading arc integration, Ackermann steering, lift 30 s cap).
- **Camera & Framing:** Sensor-format optics (`full-frame`, `super35`, `aps-c`, `anamorphic-2x`), thin-lens CoC + Hermite rack focus, 10 `SHOT_PRESETS`, 3-band `1/f` pink-noise handheld spectra scaled by `35mm/f`, and aspect-aware NDC composition assist (`9:16` vs `16:9`).

---

## 8. Universal Art Direction System

One parameterized **`StyleProfile` + `LightingProfile` + `MaterialProfile`** system drives **10 independent styles** over the **same** geometry, rigs, shaders, and `EffectComposer`—zero forked renderers.

### 8.1 Matrix: 10 Core Style Profiles × Controlled Parameters

| Style Profile ID (`DL-06`) | Shading Model | Diffuse Quantize | Outline Mode (`DL-04`) | Skin SSS | Micro-Detail / Roughness Floor | Tone Map (`DL-03`) | NPR Pass (`Halftone / Stroke / Spec`) | Default Cadence (`Body / FX`) | `artisticOverride` / `physicsW` | Face Mode |
|---|---|---|---|---|---|---|---|---|---|---|
| `photorealistic` | Full PBR | 0 (continuous) | `none` | Penner LUT (+opt SSSS `U`) | 100% / floor `0.04` | `agx` | Off / Off / Full | `1s / 1s` | `0.00 / 1.00` | `hybrid-3d` |
| `cinematic-realism` | Full PBR | 0 (continuous) | `none` | Penner LUT | 95% / floor `0.06` | `agx` | Off / Off / Full | `1s / 1s` | `0.08 / 0.95` | `hybrid-3d` |
| **`expressive-cinematic-realism` (Default; alias `ecr`)** | **PBR + shadow lift** | **0 (continuous)** | **`none`** *(opt hairline `≤0.3`)* | **Penner LUT + slight warm** | **85% / floor `0.08`** | **`agx`** | **Off / Off / Enhanced rim** | **`1s / 1s`** | **`0.15 / 0.90`** | **`hybrid-3d`** |
| `stylized-realism` | PBR softened | 0 (soft wrap) | `none` | Boosted wrap | 65% / floor `0.18` | `agx` | Off / Subtle / Broad | `1s / 1s` | `0.35 / 0.80` | `hybrid-3d` |
| `feature-animation` | PBR + sheen boost | 0 (soft ramp) | `none` | Warm boosted wrap | 45% / floor `0.22` | `aces-filmic` | Off / Off / Soft glossy | `1s / 1s` | `0.65 / 0.70` | `hybrid-3d` |
| `anime-cinematic` | Cel-PBR hybrid | 2–3 `smoothstep` | `edge-post` (light-fade) | Warm tint step | 20% / sphere normals | `agx` | Off / Off / Stepped spec | `2s / 2s` | `0.70 / 0.65` | `stylized-3d` |
| `painterly` | Painterly-PBR | 0 (soft brush) | `edge-post` (warm thin) | Warm wrap | 35% / brush normal | `agx` | Off / Kuwahara / Soft | `2s / 2s` | `0.50 / 0.75` | `stylized-3d` |
| `graphic-comic` | Cel-PBR graphic | 2–3 crisp | `edge-post` (weighted ink) | Flat tint step | 10% / high contrast | `neutral` | Halftone + chroma / Ink | `2s / 3s` | `0.75 / 0.60` | `decal-2d` |
| `fantasy` | PBR + iridescence | 0 (lifted glow) | `none` | Luminous wrap | 75% / floor `0.10` | `aces-filmic` | Off / Off / Boosted bloom | `1s / 1s` | `0.40 / 0.85` | `hybrid-3d` |
| `minimalist` | Clean matte PBR | 0 (clean) | `none` | Subtle wrap | 0% / floor `0.38` | `neutral` | Off / Off / Low spec | `1s / 1s` | `0.20 / 0.80` | `decal-2d` |

- **Custom Style Profiles:** Clients register custom profiles via `defineStyleProfile({ id, extends: 'expressive-cinematic-realism', ...overrides })` inside `ProjectConfig`—pure immutable merge, zero core edits required.

### 8.2 10 Universal Color & Lighting Profiles (BTD-Independent)

| Profile ID | EV100 | Key CCT (K) | Key:Fill (stops / ratio) | IBL Env | Fog Density | Tone Map | Contrast / Sat |
|---|---:|---:|---|---:|---:|---|---|
| `natural-daylight` | 14.0 | 5600 | 1.5 (~2.8:1) | 0.95 | 0.012 | `agx` | 1.04 / 1.00 |
| `warm-sunset` | 11.0 | 3200 | 2.5 (~5.7:1) | 0.72 | 0.022 | `agx` | 1.10 / 1.12 |
| `cool-moonlight` | 3.5 | 7800 | 3.0 (8:1) | 0.42 | 0.026 | `agx` | 1.14 / 0.84 |
| `golden-hour` | 12.0 | 3800 | 2.0 (4:1) | 0.85 | 0.018 | `agx` | 1.06 / 1.10 |
| `dramatic-interior` | 6.5 | 3000 | 3.0 (8:1) | 0.35 | 0.014 | `agx` | 1.18 / 0.96 |
| `overcast` | 12.5 | 6500 | 0.8 (~1.7:1) | 1.10 | 0.024 | `agx` | 0.96 / 0.90 |
| `high-key-animation` | 13.5 | 5200 | 0.5 (~1.4:1) | 1.15 | 0.008 | `aces-filmic` | 0.98 / 1.14 |
| `low-key-dramatic` | 4.5 | 4400 | 4.0 (16:1) | 0.22 | 0.016 | `agx` | 1.24 / 0.88 |
| `fantasy` | 9.5 | 4800 | 2.2 (~4.6:1) | 0.88 | 0.028 | `aces-filmic` | 1.12 / 1.22 |
| `neutral-photoreal` | 13.0 | 5500 | 1.2 (~2.3:1) | 1.00 | 0.006 | `agx` | 1.00 / 1.00 |

- **Non-Destructive Scene & Shot Grading (Explicit Field-Level `toneMapping` Precedence, `DL-23`):** General precedence follows `Engine Default < ProjectConfig < StyleProfile < LightingProfile < Scene Override < Shot Override` for light/color/grading fields (`exposureStops`, `kelvinTemp`, `tintMagentaGreen`, `lift/gamma/gain`, `contrast`, `saturation`, `vignetteStrength`, `grainIntensity`, `dofOverride`, `transitionBlendSec`). **Exception — `toneMapping` is resolved as:** `ShotOverride.toneMapping ?? StyleProfile.toneMapping ?? LightingProfile.grade.toneMapping ?? 'agx'` (so `LightingProfile.grade.toneMapping` is **optional** and pairing `feature-animation` [`'aces-filmic'`] or `graphic-comic` [`'neutral'`] with `natural-daylight` never silently overrides the style's tone map!). BTD's `'fajr-dawn'` maps cleanly via an adapter in `Projects/BeforeTheDawn/`.

---

## 9. Dependencies to Add or Avoid

| Dependency | Kind | License | Size / Impact | Verdict |
|---|---|---|---|---|
| `three/examples/jsm/*` (`EffectComposer`, `RenderPass`, `OutputPass`, `UnrealBloomPass`, `GTAOPass`, `SMAAPass`, `ShaderPass`, `FXAAShader`, `RoomEnvironment`, `Sky`, `CSM`, `GLTFLoader`, `KTX2Loader`, `DRACOLoader`, `meshopt_decoder.module.js`, `libs/basis/`, `libs/draco/`, `BufferGeometryUtils`) | Bundled in `three ^0.174.0` | **MIT** (Draco/Basis **Apache-2.0**) | **0 new runtime deps** | **USE** (`DL-01`, `DL-18`) |
| `pngjs`, `pixelmatch`, `ssim.js` (optional `odiff-bin` pending audit) | `devDependencies` (QA only) | MIT / ISC *(audit `odiff-bin` binary license & Win/Linux prebuilds before adding — `DL-24`)* | Pure JS/Node (~0.7 MB; `odiff-bin` native binary optional) | **ADD pure-JS now; defer `odiff-bin` until audited** |
| MakeHuman / MPFB2 (`hm08`), Naver **Anny** assets, Blender Studio Base Meshes, Poly Haven, ambientCG, Smithsonian, Quaternius/Kenney | Offline asset sources | **CC0 1.0** (MPFB2 add-on GPLv3, exported mesh CC0; Anny code Apache-2.0) | Binary `.glb`/`.ktx2` (1–2.5 MB base human) | **EVALUATE / OPT-IN** (Q1) |
| Khronos `toktx` / `@gltf-transform/cli` | Offline CLI only | Apache-2.0 / MIT | 0 runtime bytes | **OPTIONAL offline tool** |
| `@pixiv/three-vrm-springbone` | Runtime | MIT | Unneeded; pure TS Verlet chain avoids stateful `update(delta)` | **AVOID** (optional only if VRM import added) |
| `pmndrs/postprocessing` / `@react-three/postprocessing` | Runtime | **zlib** / MIT | Extra wrapper + R3F9 coupling + peer lag across mirrors | **AVOID for V6.0** |
| `rapier3d` / `ammo.js` / `cannon-es` | Runtime | Apache-2.0 / Zlib / MIT | WASM bloat + mutable state breaks arbitrary seeks | **AVOID** |
| `OpenRigLogic` / `MediaPipe` / `ONNX` / `three-gpu-pathtracer` | Runtime | Mixed | WASM/ML bloat, nondeterminism, extreme frame cost | **AVOID** |
| **SMPL / SMPL-X / MANO / FLAME** | Asset/Model | **Non-commercial research** | Legal blocker for MIT commercial repo | **STRICTLY AVOID** |
| **Mixamo rigs / animations** | Asset | **Redistribution banned** | Legal blocker for public MIT repo | **STRICTLY AVOID** |
| **Texturing.xyz / commercial scan packs** | Asset | Proprietary | Cannot redistribute | **STRICTLY AVOID** |

---

## 10. Performance Implications & Quality Tiers (`DL-11`, `DL-12`)

**Canonical V6 Budget Matrix:**

| Parameter | `low` | `medium` | `high` (Default) | `ultra` | `final` vs `preview` Delta |
|---|---|---|---|---|---|
| VRAM Ceiling | `192 MB` | `320 MB` | `512 MB` | `896 MB` | Enforced via `evaluateRenderBudget()` |
| Max Texture Res | `256²` | `512²` | `1024²` | `2048²` (KTX2 rec.) | Same cap; `preview` prefers cached procs |
| Max Draw Calls / Tris | `120 / 250k` | `220 / 600k` | `350 / 1.2M` | `500 / 2.0M` | `BatchedMesh` + `InstancedMesh` + `LOD` |
| Composer HDR RT + MSAA Resolve | Off (direct) | `HalfFloatType` (non-MSAA) | Dedicated `MSAA4` → `HalfFloatType` resolve | Dedicated `MSAA4` → `HalfFloatType` resolve | Account both scene MSAA + ping-pong RTs in VRAM budget (`DL-20`) |
| Anti-Aliasing (post-`OutputPass` LDR) | `ShaderPass(FXAAShader)` | `smaa` | `msaa4` (probe→`smaa`) | `msaa4+smaa` | `final+ultra`: opt-in `ssaa2`; always **after** `OutputPass` (`DL-21`) |
| `PMREMGenerator` IBL | `128` (`room`) | `128` (`sky`) | `256` (`sky`) | `256` (`sky`) | Cached by deterministic hash |
| `DeterministicGTAOPass` (spatial-only) | Off | Off | `0.5x` | `1.0x` | `preview` caps `0.5x`; `OUTPUT.Off` ambient composite (`DL-09`) |
| Shadows | `pcf-soft` `512` | `csm-pcf` `1024` (2c) | `csm-pcss` `2048` (3c) | `csm-pcss` `2048` (3c) | `final+ultra`: opt-in `4096`; `ShaderPatchPipeline` guard |
| Bloom (`UnrealBloom`) | Off | On | On | On | Unchanged |
| Physical CoC DoF | Off | Half-res | Half-res | Full/Half-res | `preview` caps `maxBokehPx <= 8` |
| Velocity Motion Blur | Off | Off | Off | Opt-in (`9` taps) | `preview` always Off (2× eval + MRT) |
| Planar Reflections | Off | Off | `0.5x` (`2` blur) | `0.65x` (`3` blur) | `preview` caps `0.5x` |
| Character LOD / Skinning / Rig | `LOD2–3` / LBS / `29b` | `LOD1–2` / LBS / `39b` | `LOD0–1` / DQS / `73b` | `LOD0` / DQS+RBF / `73b` | `preview` skips SSSS |
| Fur Shells / Cloth | Off / Off | Sheen / Spring | `8` shells / XPBD | `16` shells / XPBD | `preview` caps `8` shells |
| Output Scale (`preview` vs `final`) | `0.5×` | `0.5×–0.75×` | `1.0×` (`0.75×` prev) | `1.0×` (`0.75×` prev) | GIF previews stay `0.35×` (`render-metrics.json`) |
| Steady-State Frame Target* | `< 250 ms` | `≤ 600 ms` | `≤ 2500 ms` | `≤ 4500 ms` | *Excludes ~8 s CLI Chromium boot (`DL-12`) |

- **`adaptive` tier:** Preserves existing complexity mapping (`<18 -> ultra`, `<45 -> high`, `<95 -> medium`, `>=95 -> low`), bounded by `renderMode ('preview' | 'final')`.
- **Long-episode chunking:** Episodes `> 1800` frames (60 s @ 30 fps) use `scripts/render-chunked.mjs --frames=start-end` + FFmpeg stitch to prevent known ANGLE headless memory growth. Backends: `--gl=angle` (Win/Mac), `angle-egl` (Linux GPU), `swangle` (GPU-less CI).

---

## 11. Benchmark Gallery A–F & Visual Regression Design

Six canonical, fixed-frame lossless PNG compositions registered in `src/Root.tsx` (`src/Engine3D/Production/benchmarks/`):

| ID | Resolution | Contents Tested | Primary Regression Target |
|---|---|---|---|
| `BenchmarkA_HeroAnatomy` | `1080×1920` | Full body + closeup hero anatomy, Penner skin SSS, eyes, hands, DQS bend | Silhouette, height math, seam normals, SSS wrap |
| `BenchmarkB_ExpressionsLighting` | `1920×1080` | 6-expression grid + JALI speech + key/fill/rim + PMREM IBL | Eye parallax/catchlights, lid wrap, wrinkles, AgX roll-off |
| `BenchmarkC_WardrobeFabrics` | `1920×1080` | Draped cloth, armor, leather, wood, glass transmission, weathered metal | Charlie sheen, ORM wear, RNM triplanar, zero box shoulders |
| `BenchmarkD_StyleProfiles` | `1920×1080` | Same scene across ECR, Stylized Realism, Anime Cinematic, Painterly, Comic | Single-renderer style switching, dynamic outline hygiene |
| `BenchmarkE_EnvironmentAtmosphere` | `1080×1920` | Biplanar terrain, scatter/`BatchedMesh`, wind, water, god rays, linear HDR | Cliff UVs, anti-tiling, fog depth, bloom threshold, GTAO |
| `BenchmarkF_MotionPhysics` | `1920×1080` | Multi-pose walk/run strip, foot-lock contact, Verlet/XPBD cloth, DoF, creature | Foot slide, twist volume, cloth collision, creature rig, CoC |

- **Regression Pipeline (`scripts/visual-regression.mjs`):**
  1. Captures lossless PNGs (`--image-format=png`, configurable `--gl=<backend>`).
  2. Records **both** `bootMs` and steady-state `frameRenderMs` plus `gl.info` (`drawCalls`, `triangles`, `geometries`, `textures`, `programs`, `estimatedVramMb`, `renderTargets`).
  3. Compares **strictly per GL backend** (`tests/visual-baselines/<gl-backend>/<id>.png` + `manifest.json`) to prevent ANGLE vs SwANGLE false positives.
  4. Computes dual metrics: AA-tolerant pixel diff (pure-JS `pixelmatch`, threshold `0.1`, fail `> 0.5%`; optional `odiff-bin` pending `DL-24` license/binary audit) **AND** `ssim.js` (fail `< 0.992`).
  5. Emits standalone `out/visual-report/index.html` (Baseline | Actual | Diff + telemetry deltas). Intentional look-dev upgrades require explicit human promotion (`--update-baselines=<ids>`).
- **Two-Tier CI:** Fast Node PR Gate (`<30 s`: `tsc`, `biome`, `vitest`, determinism AST check, disposal/budget mocks) + Nightly / `visual-qa`-labeled Chromium lane (`--gl=swangle` or `angle-egl`, `--concurrency=2`).

---

## 12. Prioritized Roadmap (Stages 1–11)

| Stage | Milestone | Primary Owner(s) | Measurable Acceptance Criteria |
|---|---|---|---|
| **1** | **Universal Architecture Split, `Core/contracts` + `ShaderPatchPipeline`, `ProjectConfig`, Compat Barrel & QA Foundation** | Core Arch + QA | Folder split + `package.json#exports` + `compat/v5.ts` (full `src/lib.ts` parity incl. `validateProductionConsistency()`); **`Core/contracts/` & `ShaderPatchPipeline` (incl. `CSM` hook guard) frozen**; 0 BTD refs inside `src/Engine3D/`; `tsc` 0, `biome` clean, Vitest 69/69+ pass; `resourceDisposal.ts` & `determinismAudit.ts` active; Benchmarks A–F stubbed in `Root.tsx`. |
| **2** | **Linear HDR Render Pipeline, MSAA Resolve, `DeterministicGTAOPass`, PMREM IBL, `AgX`, Post-Tonemap AA & `CSM`/PCSS** | Rendering + Cine/Light | Dedicated MSAA scene RT → non-MSAA `HalfFloatType` ping-pong composer (`DL-20`); `OutputPass` (`AgX`/`Neutral`/`ACESFilmic`) **before** LDR `AntialiasPass` (`DL-21`); `DeterministicGTAOPass` (seeded noise, transparent filter, `OUTPUT.Off`, `DL-09`); R3F `useLayoutEffect` sync; CSS grading bypassed; `IBLFactory` cached. **Verified on minimal HDR calibration scene** (neutral spheres, metal/roughness ramp, lamp, flat floor — zero double-tonemap, `DL-25`). |
| **3** | **Unified Material System (`MaterialProfile`, `StyleAdapter`, Penner SSS, ORM+Height)** | Materials/LookDev | 17 categories calibrated; 128² Penner skin LUT replaces emissive hack; Charlie sheen + RNM triplanar + height-lerp weathering; 10-profile `StyleAdapter` compiles zero-error; `vramBudgetMb` telemetry passes. |
| **4** | **Anatomical Character Base, `humanoid-v6`, DQS, RBF Correctives & Conformed Wardrobe** | Character/Rig | `anatomy.ts` exact-sum `±1e-4 m`; procedural landmark loft + GLB loader (`meshopt_decoder`); 73-bone rig + swing-twist; optional DQS + ≤24 RBF correctives; skinned 5-finger hands; conformed garments w/ `bodyMaskRegions`; Benchmark A/C pass silhouette review (zero box torsos). |
| **5** | **Hybrid 3D Facial Rig, ARKit-52, JALI, Refractive Eyes & `EmotionalPerformance`** | Facial/Expression | 17 FACS recipes, unquantized floats; JALI JA/LI IPA + EN/ID dicts; cornea parallax + tearline + lid tracking; Doughty blinks & Bahill saccades/VOR; wrinkle normals; Benchmark B shows catchlights & zero flat stickers; `plain`/`faceless` mode verified. |
| **6** | **Animation Stack, Foot-Locking, Inertialization, Verlet Chains, XPBD Cloth & Stepped Cadence** | Animation/Physics | Winter gait metrics verified in Vitest; foot slide `< 2 mm`; quintic inertialization (1× eval); 8-phase match; VRM Verlet chains w/ colliders; bounded XPBD cloth (`≤12×12`); `GripSocketSpec` `< 5 mm` gap; Disney overrides + `ones/twos/threes`; Benchmark F passes. |
| **7** | **Camera Grammar, Physical CoC DoF, `1/f` Handheld & Aspect-Aware Framing** | Cine/Light | 4 sensor formats (`50 mm FF = 26.99°±0.05°`); **`PhysicalDoFPass` thin-lens CoC (`0` at focus, `dofOverride`) wired into composer** (`DL-25`); rack focus; 10 `SHOT_PRESETS`; 3-band `1/f` noise; 9:16/16:9 safe-core solver; EV continuity audit in `CinematicShotSequencer`. |
| **8** | **Creatures, Biplanar Terrain, Scatter/`BatchedMesh`, Wind, Modular Kits & Vehicles** | Env/Assets | `SkinnedCreatureRig` (quadruped scapula/stifle-hock + avian feather cards + fur shells `0..16`); 4-layer biplanar terrain + `textureNoTile` (hero-capped on `low`/`medium`); Voronoi scatter + `BatchedMesh` (-40%+ draw calls) + 2-tier wind; curved Ackermann vehicles (120 s); offline-safe CC0 GLB loader (`0` CDN calls); **full `Benchmark E` diff accepted** (`DL-25`). |
| **9** | **Universal Art Direction Matrix (10 Style + 10 Lighting Profiles + NPR Passes)** | ArtDir + Rendering + Mat | All 10 style × 10 lighting profiles pass schema & compile; dynamic light-faded edge pass, halftone, Kuwahara brushstroke, spherized anime normals; Benchmark D side-by-side verified. |
| **10** | **Performance Tuning, KTX2/Basis Pipeline, Chunked Render & Visual Regression Promotion** | QA/Perf + Materials | Self-hosted `KTX2Loader` (`UASTC` normals); chunked FFmpeg stitch runner; all tiers within VRAM/draw-call/frame budgets; golden PNG baselines promoted with human sign-off; disposal cycle test `+0` leak. |
| **11** | **Mirror Sync, BTD Episode Verification, Migration Guide & `6.0.0` Release** | Chief TD + Arch | `6.0.0-alpha → rc → 6.0.0`; mirror parity check (`3dstyleanimation-public` ↔ `engine-3d/`); BTD active episodes verified via `tsc` + smoke render; `MIGRATION-V5-TO-V6.md` complete; MIT license audit clean. |

---

## 13. Swarm Execution Plan for Stage 1+

### 13.1 Module Ownership

| Worker / Track | Owned Directories (Exclusive Write) | Key Deliverables |
|---|---|---|
| **TD / Integrator (Agent 0)** | `package.json`, `src/lib.ts`, `src/compat/v5.ts`, `src/Root.tsx`, `src/Engine3D/Production/schema/storyboard.ts`, `src/Engine3D/Production/runner/StoryboardRunner.tsx`, `src/engine/index.ts` | Merge gates, root barrels, schema freeze, Benchmark wiring |
| **Track A — Architecture & Decoupling** | `src/Engine3D/Core/config/`, `src/Engine3D/Production/{builders,validation,overlays,templates}/`, `src/Projects/BeforeTheDawn/` | `ProjectConfig`, neutral tokens, `btdValidators`, `compat` tests |
| **Track B — Rendering & Cinematography** | `src/Engine3D/ArtDirection/{pipeline,lighting,post}/`, `src/Engine3D/Core/camera/` | `RenderPipeline`, `IBLFactory`, `ShadowSystem`, `LinearGradePass`, `PhysicalDoFPass`, `lensOptics`, `compositionAssist`, `1/f` handheld |
| **Track C — Materials & LookDev** | `src/Engine3D/ArtDirection/materials/` | `MaterialProfile`, `StyleAdapter`, Penner LUT, Hair shader, RNM triplanar, `texturePipeline` (ORM+KTX2) |
| **Track D — Character & Rigging** | `src/Engine3D/Characters/` (excl. `facial/`), `src/Engine3D/Core/ik/` | `anatomy.ts`, `skeletonV6`, `swingTwist`, `dualQuatSkinning`, `psdRbf`, `baseMeshLoader`, `proceduralBodyFallback`, `garmentLayers` |
| **Track E — Facial Performance** | `src/Engine3D/Characters/facial/` | `facs.ts`, `jaliLipSync.ts`, `eyeBehavior.ts`, `faceRigSolver.ts`, `eyeShader.ts`, `wrinkleOverlay.ts`, `emotionalPerformance.ts` |
| **Track F — Animation & Physics** | `src/Engine3D/Core/{animation,locomotion,physics,interactions}/` | `animationStack.ts`, `inertialization.ts`, `footLock.ts`, `springBoneSolver.ts`, `xpbdCloth.ts`, `artisticOverrides.ts`, `GripSocketSpec` |
| **Track G — Environment, Creatures & Assets** | `src/Engine3D/Assets/` | `AssetTemplates`, `GlbAssetLoader`, `SkinnedCreatureRig`, `TerrainMaterial`, `VegetationWind`, `ModularKitBuilder`, `VehicleRig` |
| **Track H — Perf, QA & Benchmarks** | `src/Engine3D/Production/benchmarks/`, `scripts/`, `src/__tests__/`, `tests/visual-baselines/` | Benchmarks A–F, `resourceDisposal.ts`, `determinismAudit.ts`, `visual-regression.mjs`, chunked render script |

### 13.2 Shared TypeScript Interface Contracts (Frozen Before Parallel Work)

All cross-track contracts live in `src/Engine3D/Core/contracts/` (read-only during parallel sprints; changes require Agent 0 review). **`ShaderPatchPipeline` MUST be frozen before Tracks B, C, D, E, and G author any `onBeforeCompile` shader hooks (`DL-22`).**

```ts
export type HeadFaceMode = 'hybrid-3d' | 'stylized-3d' | 'decal-2d' | 'plain' | 'masked';
export type CadenceSpec = 'ones' | 'twos' | 'threes' | { holdFrames: number };
export type ToneMappingMode = 'agx' | 'neutral' | 'aces-filmic';
export type SubsurfaceMode = 'penner-lut' | 'wrap' | 'thin-foliage' | 'none';

export interface ShaderPatchHook {
  id: string;                       // e.g. 'csm' | 'dqs' | 'wrinkle' | 'biplanar' | 'wind' | 'style'
  order: number;                    // deterministic ascending execution order
  cacheKey: string;                 // appended into material.customProgramCacheKey()
  apply: (shader: WebGLProgramParametersWithUniforms, renderer: WebGLRenderer) => void;
}
export interface ShaderPatchPipeline {
  register(material: Material, hook: ShaderPatchHook): void;
  unregister(material: Material, hookId: string): void;
  compile(material: Material): void; // installs single chained onBeforeCompile + composed cacheKey
  wrapCSM(csm: { setupMaterial(m: Material): void; dispose(): void }): void; // guards CSM.js L269/L364
}

export type StyleProfileId =
  | 'photorealistic' | 'cinematic-realism' | 'expressive-cinematic-realism'
  | 'stylized-realism' | 'feature-animation' | 'anime-cinematic'
  | 'painterly' | 'graphic-comic' | 'fantasy' | 'minimalist' | (string & {});

export interface StyleProfile {
  id: StyleProfileId;
  shading: 'pbr' | 'hybrid-ecr' | 'cel-stylized' | 'painterly';
  toneMapping: ToneMappingMode;
  diffuseBands: number; // 0 = continuous PBR
  outline: { mode: 'none' | 'edge-post' | 'hull-legacy'; widthPx: number; lightFade: number; color: string };
  skin: { sssMode: Exclude<SubsurfaceMode, 'thin-foliage'>; sssTint: [number, number, number]; poreStrength: number; roughnessFloor: number };
  npr: { halftone: number; brushstroke: number; normalSphereBlend: number; chromaticOffset: number };
  faceRenderMode: HeadFaceMode;
  timing: { bodyCadence: CadenceSpec; fxCadence: CadenceSpec };
  animationDefaults: { physicsWeight: number; artisticOverrideWeight: number };
}

export interface MaterialProfile {
  id: string; seed: number;
  base: {
    category: 'skin' | 'hair' | 'cloth' | 'leather' | 'wood' | 'stone' | 'metal' | 'glass' | 'water' | 'soil' | 'sand' | 'foliage' | 'ceramic' | 'paint' | 'fur' | 'feathers' | 'scales';
    baseColor: string; roughness: number; metalness?: number;
    sheen?: { intensity: number; color: string; roughness: number };
    clearcoat?: { intensity: number; roughness: number };
    anisotropy?: { strength: number; rotation: number; dualLobeShift?: [number, number] };
    subsurface?: { mode: SubsurfaceMode; tint: string; scatterRadius: number };
    transmission?: { factor: number; ior: number; thickness: number; attenuationColor?: string; attenuationDistance?: number; dispersion?: number };
    iridescence?: { intensity: number; ior: number; thicknessNm: [number, number] };
    maps?: { albedoId?: string; normalId?: string; ormHeightId?: string; poreDetailId?: string; repeat?: [number, number]; triplanar?: 'off' | 'object' | 'world' };
  };
  overlay?: MaterialProfile['base'];
  weathering?: { wearAmount: number; dirtAmount: number; wetness: number; heightContrast: number; wearColor?: string; dirtColor?: string };
}

export interface CharacterSpec {
  id: string; styleProfile: StyleProfileId;
  meshSource: 'auto' | 'glb' | 'procedural';
  skinningMode: 'lbs' | 'dqs';
  skeletonProfile: 'humanoid-v6' | 'humanoid-v5';
  lodPolicy: 'auto-distance' | 'lod0' | 'lod1' | 'lod2' | 'lod3';
  body: { canon: 'realistic-7.5h' | 'heroic-8h' | 'stylized' | 'custom'; ageYears: number; sexPresentation: number; heightMeters: number; weight: number; muscle: number; waistToHipRatio?: number; ethnicBlend: { african: number; asian: number; caucasian: number }; posturePitchBiasRad?: number };
  face: { mode: HeadFaceMode; asymmetrySeed: string; asymmetryStrength: number; structure: Record<string, number> }; // legacy aliases mapped at boundary
  garmentLayers: Array<{ id: string; slot: 'base' | 'mid' | 'outer' | 'footwear' | 'headgear' | 'accessory'; assetUri?: string; proceduralArchetype?: string; bodyMaskRegions?: string[]; materialOverrideId?: string }>;
}

export interface FacialPose {
  morphs: Record<string, number>;          // Canonical ARKit-52 keys [0..1]
  correctives: Record<string, number>;
  bones: { jawPitchRad: number; jawSlideX: number; jawProtrudeZ: number; tongueRootPitchRad: number; tongueRootYawRad?: number; eyeLeftYawRad: number; eyeLeftPitchRad: number; eyeRightYawRad: number; eyeRightPitchRad: number; lidUpperLeftRad: number; lidLowerLeftRad: number; lidUpperRightRad: number; lidLowerRightRad: number };
  pupilDilation: number;
  wrinkles: { forehead: number; glabella: number; crowsFeetL: number; crowsFeetR: number; nasolabialL: number; nasolabialR: number; noseBridge: number; chin: number };
}
export interface FaceRig { solve(timeSec: number, state: unknown): FacialPose; apply(pose: FacialPose): void; }

export interface PerformanceLayer {
  id: string; priority: number; weight: number;
  blendMode: 'override' | 'additive' | 'masked';
  mask?: { includeBones: string[]; feather?: number };
  cadence: CadenceSpec;
  blendPolicy: { physicsWeight: number; artisticOverrideWeight: number; arcBoost?: number; followThroughMultiplier?: number };
}

export interface RenderPipelineConfig {
  mode: 'legacy-v5' | 'v6-hdr';
  tier: 'ultra' | 'high' | 'medium' | 'low' | 'adaptive';
  renderMode: 'preview' | 'final';
  outputScale?: number; // preview default 0.5..0.75; final default 1.0 (GIF uses 0.35)
  styleProfile: StyleProfileId;
  hdrBuffer: boolean;
  toneMapping: ToneMappingMode;
  exposure: number;
  ibl: { enabled: boolean; source: 'procedural-sky' | 'room-environment' | 'custom-hdri'; intensity: number; pmremResolution: 128 | 256 };
  antiAliasing: 'none' | 'fxaa' | 'smaa' | 'msaa4' | 'msaa4+smaa' | 'ssaa2'; // MSAA pre-resolve; FXAA/SMAA post-OutputPass LDR
  ao: { enabled: boolean; technique: 'none' | 'deterministic-gtao'; scale: 0.5 | 1.0; intensity: number; radius: number };
  shadows: { technique: 'none' | 'pcf-soft' | 'vsm' | 'pcss' | 'csm-pcf' | 'csm-pcss'; mapSize: 512 | 1024 | 2048 | 4096; cascades: 1 | 2 | 3; maxDistance: number; softness: number };
  bloom: { enabled: boolean; threshold: number; strength: number; radius: number };
  dof: { enabled: boolean; focalLengthMm: number; fStop: number; sensorWidthMm: number; focusDistance: number; halfRes: boolean; maxBokehPx: number };
  motionBlur: { enabled: boolean; shutterAngleDeg: number; maxSamples: 5 | 9 | 15 };
  volumetrics: { enabled: boolean; depthSoftFade: boolean; aerialPerspective: boolean };
  planarReflections: { enabled: boolean; scale: number; blurLevels: 0 | 2 | 3 };
  gradingInCanvas: boolean; ssaaScale: 1 | 1.5 | 2;
}

export interface LightingProfile {
  id: string; label: string; ev100: number;
  keyLight: { kelvinTemp: number; intensity: number; azimuthDeg: number; elevationDeg: number; shadowSoftness: number };
  keyToFillStops: number;
  rimLight: { kelvinTemp: number; intensityRatio: number; azimuthOffsetDeg: number };
  ibl: { skyZenith: string; skyHorizon: string; groundBounce: string; envIntensity: number; studioRoomWeight: number };
  atmosphere: { fogColor: string; fogDensity: number; heightFalloff: number; volumetricStrength: number };
  grade: { exposureStops: number; kelvinTemp: number; tintMagentaGreen: number; lift: [number, number, number]; gamma: [number, number, number]; gain: [number, number, number]; contrast: number; saturation: number; vignetteStrength: number; grainIntensity: number; toneMapping?: ToneMappingMode }; // optional: StyleProfile takes precedence (§8.2)
}

export interface ShotPreset {
  id: string;
  emotionIntent: 'awe' | 'intimacy' | 'isolation' | 'tension' | 'observation' | 'urgency' | 'heroic';
  shotScale: 'establishing' | 'wide' | 'medium-wide' | 'medium' | 'ots' | 'closeup' | 'extreme-closeup';
  lens: { focalLengthMm: number; sensorFormat: 'full-frame' | 'super35' | 'aps-c' | 'anamorphic-2x'; fStop: number; focusMode: 'manual' | 'target' | 'rack'; focusDistanceM?: number; focusTargetId?: string };
  framingRule: 'rule-of-thirds' | 'center-vertical' | 'golden-ratio' | 'ots-stack' | 'symmetrical';
  minHeadroomPct: { portrait916: number; landscape169: number };
  cameraMove: 'locked' | 'push-in' | 'pull-back' | 'crane' | 'arc' | 'whip-pan' | 'handheld';
  handheldIntensity: number; dutchRollDeg?: number;
  transitionBlendSec?: number;
  dofOverride?: Partial<RenderPipelineConfig['dof']>;
  gradeOverride?: Partial<LightingProfile['grade']>;
}

export interface ProjectConfig {
  id: string; locale: string;
  defaultArtDirection: StyleProfileId; defaultThemeId: string; defaultRenderPresetId: string;
  brand: { brandTag: string; seriesTitle: string; tagline: string; fonts: { display: string; subtitle: string; body: string; editorial: string; googleFontsUrl?: string }; colors: Record<string, string>; subtitle: Record<string, number | string>; watermark: Record<string, number> };
  themes: Readonly<Record<string, LightingProfile>>;
  renderPresets: Readonly<Record<string, { id: string; width: number; height: number; fps: number; qualityProfile: string }>>;
  characterTemplates: Readonly<Record<string, unknown>>;
  validators: ReadonlyArray<{ id: string; description: string; validate: (ctx: unknown) => unknown[] }>;
  strings?: Readonly<Record<string, string>>;
}
```

### 13.3 Dependency Contracts & High-Conflict Files

- **Dependency DAG (strict acyclic):** `Core/contracts` ← `Core/*` ← `{Characters, Assets, ArtDirection}` ← `Production` ← `Projects/BeforeTheDawn` ← `compat/v5`. Tracks B–G may depend on `Core/contracts` and `Core/*`, never on each other's internals or `Projects/`.
- **Single-Writer Lock — NEVER edit concurrently:**
  1. `materials.tsx`
  2. `CharacterRig.tsx`
  3. `StoryboardRunner.tsx`
  4. `schema/storyboard.ts`
  5. `lib.ts`
  6. `engine/index.ts`
  7. `Root.tsx`
  8. `package.json`
  *(All edits to these 8 files are serialized exclusively through Agent 0 integration commits.)*

### 13.4 Integration Checkpoints & Branch / Worktree Strategy

- **Branch / Worktree Layout:** One integration branch `v6/integration` (forked from `v5.0.0`); each parallel worker owns an isolated git worktree (`git worktree add ../wt-v6-<track> -b v6/<track> v6/integration`). Never commit directly to `main` or modify `engine-3d/` mirror until Stage 11 parity sync.
- **Checkpoints (Rebase + Verify Gate):**
  - **CP-1 (end Stage 1):** Contracts frozen + Architecture split + compat barrel green (`tsc`, `biome`, `vitest 69/69+`).
  - **CP-2 (end Stage 3):** HDR Composer (MSAA resolve + `DeterministicGTAOPass` + post-`OutputPass` LDR AA) + PMREM IBL + `MaterialProfile` live on **minimal HDR calibration scene** & material ramp (`DL-25`; full `Benchmark E` moves to Stage 8 / CP-4).
  - **CP-3 (end Stage 5):** Character + Face + Eyes + JALI live on Benchmarks A & B.
  - **CP-4 (end Stage 8):** Animation + Worlds + Creatures + Vehicles live on Benchmarks C & F.
  - **CP-5 (end Stage 10):** All 10 Style × 10 Lighting profiles live on Benchmark D; golden baselines promoted; VRAM/budget pass.
  - **CP-6 (Stage 11):** Mirror sync to `engine-3d/`, BTD episode smoke check, tag `v6.0.0`.

---

## 14. Decision Log

| ID | Topic / Contradiction | Conflict Source | Verified Fact / Resolution |
|---|---|---|---|
| **DL-01** | `FXAAPass` path | Finding 02 cited `three/addons/postprocessing/FXAAPass.js` | **Verified absent** in `three@0.174.0`. Use `ShaderPass` + `three/examples/jsm/shaders/FXAAShader.js` (both verified present). |
| **DL-02** | `gl.toneMapping` w/ `OutputPass` | Finding 02 advised `gl.toneMapping = THREE.NoToneMapping` | **Verified bug** by reading `OutputPass.js` L48–67: `OutputPass` reads `renderer.toneMapping` to compile `AGX`/`ACES`/`NEUTRAL` defines! Setting `NoToneMapping` outputs un-tonemapped linear HDR. **Fix:** Keep `gl.toneMapping` set to active `ToneMappingMode`; `RenderPass` skips tone-mapping into offscreen `HalfFloatType` RT, `OutputPass` applies it once. |
| **DL-03** | Default Tone Mapping | Finding 02 (`AgX`+`Neutral`), Finding 08 (`AgX`+`ACES`), Finding 09 (`ACES`) | Default **`AgXToneMapping`** for ECR/Cinematic/Photoreal/Painterly & most lighting profiles; **`NeutralToneMapping`** for `Minimalist`/`Graphic`/`Tech`; **`ACESFilmicToneMapping`** for `high-key-animation`, `fantasy`, and `legacy-v5`. |
| **DL-04** | ECR Outline Default | Finding 01 (`none`) vs Finding 06 (`0.25–0.35×` v4) | Default `expressive-cinematic-realism` to **`outline.mode: 'none'`** (fixes plastic-toy look seen in previews); allow optional light-side-faded hairline `edge-post` (`≤0.3`) when explicitly opted in. Ban `BackSide` inverted hulls on realistic profiles. |
| **DL-05** | Base Human Mesh Strategy | Procedural vs CC0 GLB (Findings 01, 03, 04) | Architect **Hybrid** (`meshSource: 'auto' | 'glb' | 'procedural'`): ship upgraded landmark procedural loft fallback immediately **and** `GLTFLoader`+`MeshoptDecoder` ARKit-52 GLB slot; binary bundling escalated to Q1. |
| **DL-06** | `StyleProfileId` Naming | `'ecr'` (01/02/06) vs `'expressive-cinematic-realism'` (03/10) | Canonical ID: **`'expressive-cinematic-realism'`** (accept `'ecr'` as input alias in `resolveStyleProfile()`). |
| **DL-07** | `humanoid-v6` Bone Count | Finding 03 (~65–72 bones) vs Finding 04 (+lids/tongue) | Verified `src/engine/rigging/skeleton.ts` includes `fingersL/R` & `thumbL/R` inside V5's 29 bones. **Exact math:** **25 retained core** (dropping those 4 aggregate bones) **+ 2 scapulae + 8 twist + 30 phalanges + 8 facial** (`jaw`, `eyeL/R`, `lidUpper/Lower L/R`, `tongueRoot`) = **73 bones** (`LOD1: ~39`, `LOD2/V5: 29`). |
| **DL-08** | Skin SSS Strategy | Wrap-diffuse (01) vs Penner LUT (06) vs SSSS | P0: **128×128 Penner pre-integrated `(N·L, curvature)` LUT** using **precomputed vertex curvature attrs** (not `dFdx/dFdy` screen derivatives, which facet low-poly geometry); P2: optional `ultra` SSSS close-up pass (requires custom skin-mask/stencil pass). |
| **DL-09** | AO Pass Choice (`GTAOPass` Bugs) | Stock `GTAOPass` vs `SSAOPass`/`N8AO` | **Verified 4 defects** in `three@0.174.0/examples/jsm/postprocessing/GTAOPass.js`: unseeded `SimplexNoise` (`L540`, 256 `Math.random()`/worker), external `setGBuffer()` crashes (`L154/L208/L495`), `overrideVisibility()` (`L516`) leaks transparent meshes, and `OUTPUT.Default` (`DstColorFactor`) crushes HDR sunlight/specular/emissives. **Fix:** ship **`DeterministicGTAOPass`** subclass/wrapper (seeded `pdNoiseTexture`, transparent-mesh filter, internal G-buffer or null guards, `OUTPUT.Off` ambient-only depth-masked composite). Reject `SSAOPass`/`SAOPass` & `n8ao`. |
| **DL-10** | AA Strategy | `msaa4` + `smaa` + `fxaa` | `ultra`: `msaa4+smaa`; `high`: `msaa4` (probe `maxSamples`→`smaa`); `medium`: `smaa`; `low`: `ShaderPass(FXAAShader)`. Zero TAA. All fullscreen AA runs **post-`OutputPass` in LDR `[0..1]`** (`DL-21`). |
| **DL-11** | VRAM & Shadow Caps | Findings 02 (`4096`), 06 (`1024 MB`), 09 (`896 MB / 2048`) | Unified table in §10: `low 192 MB/512`, `medium 320 MB/1024(2c)`, `high 512 MB/2048(3c)`, `ultra 896 MB/2048(3c)` (`4096` opt-in `final` only). Include dedicated MSAA RT + ping-pong RTs in VRAM estimates (`DL-20`). |
| **DL-12** | Frame-Time Metrics | Finding 09 (`600/2500 ms`) vs `render-metrics.json` (`8–14 s` stills) | Verified stills include Chromium/bundle boot; amortized 36 f GIFs run `~313–443 ms/f` @ `0.35×`. Split telemetry into `bootMs` vs `frameRenderMs` steady-state. |
| **DL-13** | Long-Shot Sim Replay | Findings 01, 05, 07 flag 7,200 ticks on 120 s shots | Sliding bounded pre-warm (`3–4 s` Verlet, `0.5 s` XPBD) can introduce subtle rest-pose drift across `t=3.0s` vs `t<3.0s` — mitigate with steady-state warm-up or shot-baked `Float32Array` cache in `final`. |
| **DL-14** | Directory Layout & Episode Audit | Finding 10 (`Engine3D/`+`Projects/`) vs incremental `engine/` | Adopt Finding 10's **6-domain layout** incrementally. Verified disk scan: **5 of 14** `episodes/*` declare `engine-3d` in `package.json` (`ep-wh-07, 09, 12, 13, 16`); `3dstyleanimation-public/tsconfig.json` uses `"moduleResolution": "bundler"`, so audit all episodes for `"node"` compat (`typesVersions` fallback if needed) before `7.0.0`. |
| **DL-15** | Texture Pipeline (KTX2 vs Proc) | Finding 06 (`.ktx2`) vs Finding 07 (zero-CDN) | Keep seeded procedural fallback offline + wire bundled `KTX2Loader` pointing to local `public/basis/`; normals always `UASTC`, never `ETC1S`. |
| **DL-16** | `faceless` Capability vs Policy | Finding 04 (remove) vs Finding 10 (keep capability) | Core exposes unified `HeadFaceMode = 'hybrid-3d' | 'stylized-3d' | 'decal-2d' | 'plain' | 'masked'` (`'faceless'`→`'plain'`, `'restricted'`→`'masked'`); religious/editorial rules move exclusively to `Projects/BeforeTheDawn/policies/btdValidators.ts`. |
| **DL-17** | `Root.tsx` Count & Citations | Prompt (`~26`) vs verified `Root.tsx` (**25**) | Verified exact count **25** `<Composition>` entries; unverified deep URLs explicitly tagged rather than guessed. |
| **DL-18** | Zero Runtime Deps Check | Finding 03 (`meshoptimizer` pkg) vs bundled jsm | Verified `meshopt_decoder.module.js`, `draco_decoder.js`, `basis_transcoder.js`, `EffectComposer` passes ALL bundled in `three@0.174.0`. **0 new runtime deps**. |
| **DL-19** | JALI Phoneme Language | Finding 04 open question (EN vs ID) | Core `jaliLipSync.ts` is **IPA-indexed** with pluggable `en-ARPAbet` (core) and `id-ID` (BTD/locale pack). |
| **DL-20** | MSAA `EffectComposer` Ping-Pong | Arch Review (blocking) | Verified `EffectComposer.js` `L37, L185` clones `samples: 4` onto both ping-pong buffers, breaking WebGL2/ANGLE fullscreen `sampler2D` reads. **Fix:** dedicated MSAA scene RT resolved into **non-MSAA `HalfFloatType`** ping-pong buffers before post-passes. |
| **DL-21** | AA Before vs After `OutputPass` | Arch Review (blocking) | Verified `FXAAShader.js` `L54` luminance dot product & `SMAAPass` expect bounded LDR `[0..1]`; running before tone mapping breaks edge detection & creates halos. **Fix:** move `AntialiasPass` to **Pass 9 AFTER `OutputPass`** (writing to LDR `UnsignedByteType` target → screen). |
| **DL-22** | `onBeforeCompile` / `CSM` Overwrite | Arch Review (blocking) | Verified `CSM.js` `L269, L364` directly overwrites/deletes `material.onBeforeCompile`. **Fix:** freeze central `ShaderPatchPipeline` hook-chaining + `customProgramCacheKey` composition contract + `wrapCSM` guard in `Core/contracts/` **before** parallel Tracks B/C/D/E/G edit shaders. |
| **DL-23** | Contract Alignment & `compat/v5` Parity | Arch Review (blocking + minor) | Unified `HeadFaceMode`, added `tongueRootPitchRad`/`tongueRootYawRad` to `FacialPose.bones`, made `LightingProfile.grade.toneMapping` optional with precedence `Shot ?? Style ?? Lighting ?? 'agx'`, aligned `SubsurfaceMode` & `CadenceSpec`, and committed `compat/v5.ts` to preserving **all** `src/lib.ts` exports including `validateProductionConsistency()` (`validate.ts:592`). |
| **DL-24** | `odiff-bin` Native Binary Policy | Arch Review (minor) | Default QA runner to pure-JS MIT/ISC `pngjs` + `pixelmatch` + `ssim.js`; defer optional native `odiff-bin` until license & Win/Linux CI prebuilt portability are verified. |
| **DL-25** | Stage 2 Calibration Scope | Arch Review (minor) | Removed `PhysicalDoFPass` & full `Benchmark E` from Stage 2 acceptance (they land in Stages 7 & 8); Stage 2 verifies HDR/IBL/MSAA/`DeterministicGTAOPass`/LDR-AA on a **minimal HDR calibration scene**. |

---

## 15. Open Questions for the User

Only decisions repository inspection cannot resolve:

1. **Bundled CC0 GLB Human Base Mesh vs Purely Procedural Geometry:** Should Engine3D V6 ship **1–2 compressed CC0 1.0 base human `.glb` files** (`hm08`/Anny topology + ARKit-52 + macro morphs, adding **~1–2.5 MB** to the MIT repo & npm mirror) for hero realism (`LOD0–1`), host them as an optional downloadable asset pack, or stay **100% procedural** (lower ceiling on facial close-ups)?
2. **Target Per-Frame Render-Time Budget & Hardware:** What steady-state frame budget (excluding Chromium boot) should gate `preview` vs `final` on your target workstation/CI (`high` 1080p: e.g., **≤ 2.5 s/frame** = 30–75 min for a 60–120 s episode single-worker, faster with `--concurrency=2..4`)? Is visual CI running on GPU (`angle`/`angle-egl`) or CPU-only (`swangle`)?
3. **Repository Binary Policy for Curated CC0 World Assets & Visual Baselines:** Are Git LFS / external artifact storage acceptable for Benchmark A–F golden PNG baselines (`tests/visual-baselines/<backend>/`, ~5–15 MB) and optional CC0 hero props/vehicles (horses, ships, historical artifacts), or should the public MIT repo stay strictly small with zero binary assets?
4. **Indonesian JALI Dictionary Scope:** Should the Indonesian (`id-ID`) phoneme-to-viseme table live in core `Engine3D/Characters/facial/locales/` (so any Indonesian project benefits) or strictly inside `Projects/BeforeTheDawn/`?
5. **Default `ECR` Hairline Silhouette Preference (9:16 Mobile Readability):** Confirm default `expressive-cinematic-realism` uses **`outline.mode: 'none'`** (pure rim + GTAO + key:fill separation) rather than a subtle 0.5 px warm-dark contour on wide mobile shots.
6. **Showcase Placement in Public MIT Repo:** Should historical/BTD showcase compositions (`CinematicV4Showcases`, `RealismV5Showcases`, `ShowcaseMatrices`) move under `Projects/BeforeTheDawn/showcases/` (keeping the public repo root focused on universal Benchmarks A–F), or remain registered in `src/Root.tsx` for public demo browsing?
7. **Legacy Pre-Package Episode & `moduleResolution` Audit (Gate for `7.0.0`):** Our scan found 5 of 14 `episodes/*` folders declare `engine-3d` in `package.json` (`ep-wh-07, 09, 12, 13, 16`), while `3dstyleanimation-public/tsconfig.json` uses `"moduleResolution": "bundler"`. Confirm whether the remaining 8/9 folders vendor/copy `engine-3d` locally and whether any episode still uses `"moduleResolution": "node"` (requiring `typesVersions` fallback) **before** scheduling `compat/v5` removal in `7.0.0`.
