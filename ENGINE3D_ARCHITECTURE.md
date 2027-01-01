# Engine3D v6.0.0 — Technical Architecture

> **Source of Truth** for the universal, style-profile-driven **Engine3D** deterministic WebGL2 cinematic 3D animation engine (`3dstyleanimation` / `@before-the-dawn/engine-3d`).

---

## 1. Core Architectural Invariants

1. **Universal, Project-Neutral Core (`src/Engine3D/`):** Zero client brand names, fonts, color tokens, or editorial validators live inside `src/Engine3D/`. Projects inject identity via `ProjectConfig` / `ProjectProvider` (e.g. `src/Projects/BeforeTheDawn/`). Full v5 compatibility is preserved via `src/compat/v5.ts` and `src/lib.ts`.
2. **100% Frame-Deterministic Execution:** Every animation, shader uniform, physics substep, blink/saccade event, terrain scatter placement, and post-pass is derived strictly from Remotion `useCurrentFrame()` and seeded PRNG (`src/engine/core/prng.ts`). **Zero `useFrame()`, zero `Math.random()`, zero `Date.now()` / `performance.now()`.**
3. **Composable `ShaderPatchPipeline`:** Every custom `onBeforeCompile` hook (`Penner SSS`, `Hair`, `Weathering/Triplanar`, `DQS`, `Wrinkles`, `Biplanar Terrain`, `Two-Tier Wind`, `World-Y Grime`, `Fur Shells`, `StyleAdapter`, and `CSM`) chains deterministically in ascending `order` with composed `customProgramCacheKey` via a central `WeakMap` pipeline (`src/Engine3D/Core/shader/shaderPatchPipeline.ts`).
4. **Honest WebGL2 Scope:** Real-time substitutes are implemented as deterministic approximations — 128×128 Penner pre-integrated SSS LUT (not offline path-traced SSS), spatial-only `DeterministicGTAOPass` (not ray-traced GI), 16-tap Vogel thin-lens CoC DoF, and procedural landmark sculpting with offline CC0 GLB support.

---

## 2. V6 Layered System Map

```mermaid
flowchart TD
  C["Core/contracts (frozen)<br/>StyleProfile · MaterialProfile · CharacterSpec · FacialPose · LightingProfile · ProjectConfig"] --> K["Core<br/>ShaderPatchPipeline · AnimationStack · Camera Grammar · Config"]
  K --> AD["ArtDirection<br/>10 Style × 10 Lighting Profiles · Materials · IBL · Shadows · RenderPipeline · NPR"]
  K --> CH["Characters<br/>ANSUR II Anatomy · 73-Bone Rig · Swing-Twist · DQS/RBF · HeadV6 · ARKit-52 · JALI"]
  K --> AS["Assets/v6<br/>Offline GLB · SkinnedCreatureRig · Biplanar Terrain · BatchedMesh Scatter · Ackermann"]
  AD --> PR["Production<br/>createProjectStoryboard · Validation · Disposal · Budgets · Benchmarks A–F"]
  CH --> PR
  AS --> PR
  PR --> PJ["Projects/* & compat/v5<br/>BeforeTheDawn · Custom Projects · Legacy Root Barrel"]
```

---

## 3. Linear HDR `EffectComposer` Post-Pass Chain

Executed inside `useEffect` strictly **after** `@remotion/three`'s `ManualFrameRenderer` (`useEffect`) so Remotion captures the final composited frame:

```
Dedicated MSAA HalfFloatType Scene RT
  → WebGL2 blitFramebuffer resolve → non-MSAA EffectComposer ping-pong RTs
  → DeterministicGTAOPass (seeded noise, sky/transparent excluded, OUTPUT.Off ambient composite)
  → PhysicalDoFPass (non-MSAA DepthTexture override + 16-tap Vogel thin-lens CoC bokeh)
  → UnrealBloomPass (HDR threshold 1.35)
  → LinearGradePass (EV exposure, Kelvin WB, linear ASC-CDL lift/gamma/gain, 0.18 contrast, Rec.709 sat, spatial grain)
  → OutputPass (AgX / Neutral / ACESFilmic applied ONCE)
  → nprStylePass (optional: light-faded Sobel ink, 4-quadrant Kuwahara, 45° halftone, chromatic offset — OFF on PBR/ECR)
  → LDR Antialiasing (SMAAPass / ShaderPass(FXAAShader))
```

---

## 4. V6 Domain Module Matrix

| Subpath | Primary Modules | Key Capabilities |
| :--- | :--- | :--- |
| `./core` | `Core/{contracts,config,shader,animation,camera}` | Frozen contracts, `ShaderPatchPipeline`, Winter gait, `<2 mm` `solveFootLock`, Bollo C2 quintic inertialization, Verlet chains, `<=12×12` XPBD cloth, `GripSocketSpec` IK, `ones/twos/threes`, 4 sensor formats, 10 `CORE_SHOT_PRESETS`, `1/f` handheld, `auditV6ShotContinuity`. |
| `./characters` | `Characters/{anatomyV6,skeletonV6,swingTwist,dualQuatSkinning,psdRbf,baseMeshLoader,proceduralBodySculpt,garmentLayers,CharacterV6}` + `facial/*` | ANSUR II exact-sum proportions (`±1e-4 m`), 73-bone `humanoid-v6`, swing-twist, optional DQS, 12-pose RBF PSD, conformed garments, `HeadV6`, ARKit-52 FACS (17 emotions), JALI (EN + `id-ID`), Doughty blinks, Bahill saccades, refractive eyes, wrinkle normals. |
| `./assets` | `Assets/v6/{glbAssetLoader,skinnedCreatureRig,biplanarTerrain,scatterAndWind,modularKitAndVehicles}` | Offline-only GLB URI guard (`0` CDN calls), quadruped/avian rigs + fur shells `0..16`, 4-layer biplanar terrain + `textureNoTile`, `BatchedMesh` scatter + 2-tier wind, modular arch kit w/ world-Y grime, 120 s Ackermann vehicles. |
| `./art-direction` | `ArtDirection/{styleProfiles,lightingProfiles,styleLightingMatrix,lighting,materials,pipeline,post}` | 10 `StyleProfile`s (`expressive-cinematic-realism` default, `outline.mode: 'none'`), 10 `LightingProfile`s, 17 `MaterialCategory` calibrations, 128² Penner SSS LUT, Kajiya-Kay hair, ORM+Height textures, offline `ktx2Pipeline`, `V6LightingRig`, `PhysicalDoFPass`, `nprStylePass`. |
| `./production` | `Production/{builders,validation,benchmarks}` | `createProjectStoryboard`, `determinismAudit`, `renderBudget`, `disposeAllV6Caches`, Benchmarks A–F + `HDRCalibration16x9`. |
| `./projects/before-the-dawn` | `Projects/BeforeTheDawn/*` | Isolated brand tokens, `id` locale strings, themes, and editorial validators. |
| `./compat/v5` | `compat/v5.ts` | Full v5.0.0 parity re-exports for zero-breakage upgrades. |

---

## 5. Quality Tiers (`V6_QUALITY_BUDGETS`)

| Tier | VRAM Cap | Max Texture | Max Draw Calls / Tris | Shadow Map | GTAO | Fur Shells | Post AA |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `ultra` | `896 MB` | `2048²` | `500 / 2.0M` | `2048` (3c PCSS) | `1.0×` | `<=16` (`final`) | `msaa4+smaa` |
| `high` *(default)* | `512 MB` | `1024²` | `350 / 1.2M` | `2048` (3c PCSS) | `0.5×` | `<=8` | `msaa4` |
| `medium` | `320 MB` | `512²` | `220 / 600k` | `1024` (2c PCF) | Off | `<=4` | `smaa` |
| `low` | `192 MB` | `256²` | `120 / 250k` | `512` (1c PCF) | Off | `0` | `fxaa` |
| `adaptive` | Dynamic | Dynamic | Dynamic | Dynamic | Dynamic | Dynamic | Dynamic |
