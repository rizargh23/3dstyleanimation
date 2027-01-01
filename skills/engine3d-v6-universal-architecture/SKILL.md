---
name: engine3d-v6-universal-architecture
description: Author and validate universal, style-profile-driven deterministic 3D scenes in Engine3D v6.0.0 (`3dstyleanimation` / `@before-the-dawn/engine-3d`) using Expressive Cinematic Realism, 10×10 Style×Lighting profiles, 73-bone anatomy, ARKit-52 FACS + JALI, AnimationStack, PhysicalDoFPass, BatchedMesh terrain, and zero-dep visual regression.
---

# Engine3D v6.0.0 — Universal Cinematic Architecture

Use this skill when building or extending Engine3D V6 scenes, characters, materials, camera rigs, or benchmarks.

## Core Invariants
1. **100% Frame-Deterministic:** Compute every animation, shader uniform, particle, physics substep, and camera transform purely from `useCurrentFrame()` and seeded PRNG (`src/engine/core/prng.ts`). Zero `useFrame()`, zero `Math.random()`, zero `Date.now()` / `performance.now()`.
2. **Project-Neutral Core:** Keep `src/Engine3D/` strictly free of client brand names, fonts, palettes, or editorial rules. Inject project branding via `ProjectProvider` / `StoryboardRunner` `projectConfig`.
3. **Composable Shader Hooks:** Never overwrite `material.onBeforeCompile` directly. Register every shader extension through `shaderPatchPipeline` (`src/Engine3D/Core/shader/shaderPatchPipeline.ts`).
4. **Remotion Composer Sync:** Always execute `EffectComposer.render(0)` in `useEffect` inside a sibling mounted *after* children so it runs strictly after `@remotion/three`'s `ManualFrameRenderer` (`useEffect`).

## Domain Subpaths
- `3dstyleanimation/core` — Frozen contracts, `ShaderPatchPipeline`, `ProjectConfig`, `AnimationStack` (`evaluateWinterGait`, `solveFootLock`, `computeQuinticInertialOffset`, `solveVerletChain`, `solveXpbdCloth`, `solveGripSocketIK`), camera grammar (`computeSensorFovDeg`, `CORE_SHOT_PRESETS`, `evaluateHandheldNoise`, `solveAspectAwareFraming`, `auditV6ShotContinuity`).
- `3dstyleanimation/characters` — `resolveAnatomyV6`, 73-bone `humanoid-v6`, `decomposeSwingTwist`, `solveRbfCorrectives`, `CharacterV6`, `HeadV6`, ARKit-52 FACS (`evaluateFacsMorphs`), JALI lip-sync (`evalJaliSpeech`, EN + `id-ID`), Doughty blinks, Bahill saccades, `evaluateEmotionalPerformance`.
- `3dstyleanimation/assets` — Offline-only `loadOfflineGlbAsset` (`assertOfflineAssetUri`), `SkinnedCreatureRig` (quadruped, avian, fur shells `0..16`), 4-layer biplanar terrain + `textureNoTile`, `BatchedMesh` Voronoi scatter + 2-tier wind, modular kits w/ world-Y grime, 120 s Ackermann vehicles.
- `3dstyleanimation/art-direction` — 10 `CORE_STYLE_PROFILES` (`expressive-cinematic-realism` default, `outline.mode: 'none'`), 10 `CORE_LIGHTING_PROFILES`, `evaluateStyleLightingMatrix`, `V6LightingRig` (`PMREM` IBL, `DeterministicGTAOPass`, `PhysicalDoFPass`, `UnrealBloomPass`, `LinearGradePass`, `OutputPass`, `nprStylePass`, post-tonemap `SMAA`/`FXAA`), `createV6Material` (17 categories, 128² Penner SSS LUT, Kajiya-Kay hair, ORM+Height, offline `ktx2Pipeline`).
- `3dstyleanimation/production` — `createProjectStoryboard`, `disposeAllV6Caches`, `auditSourceDeterminism`, `evaluateRenderBudget`, Benchmarks A–F.

## Verification & Visual Regression
```bash
npm run verify
npm run regression:visual -- --gl=angle
npm run render:chunked -- --composition=<id> --total-frames=2400 --chunk-size=450 --dry-run
```
Always use hyphenated Remotion composition IDs (`BenchmarkA-HeroAnatomy` … `BenchmarkF-MotionPhysics`) and report WebGL2 approximations honestly (never claim offline path tracing).
