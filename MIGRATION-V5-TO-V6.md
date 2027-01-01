# Migration Guide — Engine3D v5.0.0 to v6.0.0

Engine3D **v6.0.0** evolves `3dstyleanimation` from a single-client stylized diorama engine into a **universal, style-profile-driven deterministic WebGL2 cinematic 3D animation engine** defaulting to **Expressive Cinematic Realism (`expressive-cinematic-realism` / `ecr`)**.

Full **v5.0.0 root barrel compatibility** is preserved through `src/compat/v5.ts` and `src/lib.ts` so existing episodes continue compiling and rendering without breaking changes.

---

## 1. Package Subpath Exports

```ts
// Legacy full-parity root (v5 + v6):
import { createEpisodeStoryboard, StoryboardRunner, validateProductionConsistency } from '3dstyleanimation';
// Explicit v5 compatibility barrel:
import * as EngineV5 from '3dstyleanimation/compat/v5';

// Universal V6 domain imports (zero client-specific coupling):
import { CORE_SHOT_PRESETS, evaluateWinterGait, solveXpbdCloth, solveGripSocketIK } from '3dstyleanimation/core';
import { CharacterV6, HeadV6, solveFacialPose, evalJaliSpeech } from '3dstyleanimation/characters';
import { SkinnedCreatureRig, createBiplanarTerrainMaterial, buildBatchedScatterMesh } from '3dstyleanimation/assets';
import { resolveStyleProfile, resolveLightingProfile, V6LightingRig, evaluateStyleLightingMatrix } from '3dstyleanimation/art-direction';
import { createProjectStoryboard, disposeAllV6Caches } from '3dstyleanimation/production';

// Optional client brand adapter:
import { BTD_PROJECT_CONFIG } from '3dstyleanimation/projects/before-the-dawn';
```

---

## 2. Project Decoupling (`ProjectConfig` & `ProjectProvider`)

- **v5:** Client brand colors, fonts, subtitle styling, themes, and editorial validators lived inside core engine modules.
- **v6:** Core (`src/Engine3D/`) is **100% project-neutral** (verified in `src/__tests__/v6Stage1Architecture.test.ts`). Pass any custom `ProjectConfig` via:
  - `<StoryboardRunner episode={ep} projectConfig={MY_PROJECT_CONFIG} />`, or
  - `<ProjectProvider config={MY_PROJECT_CONFIG}>...</ProjectProvider>`.
- Existing `StoryboardRunner` episodes without `projectConfig` automatically receive the neutral core defaults (or client-configured adapters via `Projects/BeforeTheDawn/`).

---

## 3. Art Direction, Tone Mapping & Style × Lighting Precedence

- **Default style:** `expressive-cinematic-realism` (alias `ecr`) — continuous PBR + shadow lift, `outline.mode: 'none'`, `AgX` tone mapping, `penner-lut` skin SSS, zero plastic clearcoat on skin/cloth.
- **10 Style Profiles × 10 Lighting Profiles = 100 validated pairs** over a single WebGL2 `<ThreeCanvas>` renderer.
- **Tone-mapping precedence:**
  `ShotOverride.toneMapping ?? StyleProfile.toneMapping ?? LightingProfile.grade.toneMapping ?? 'agx'`
  So `feature-animation` (`aces-filmic`) and `graphic-comic` / `minimalist` (`neutral`) preserve their artistic tone map across all 10 lighting rigs.
- **Custom profiles:** Use `defineStyleProfile({ id: 'my-style', extends: 'expressive-cinematic-realism', ... })` without editing core files.

---

## 4. Linear HDR Pipeline & Post-Processing Order

`V6LightingRig` runs a deterministic `EffectComposer` pipeline synced strictly after `@remotion/three`'s `ManualFrameRenderer` (`useEffect`):

1. Dedicated `MSAA` `HalfFloatType` scene target → WebGL2 `blitFramebuffer` resolve into non-MSAA composer buffers.
2. `DeterministicGTAOPass` (seeded noise, transparent/sky exclusion, `OUTPUT.Off` ambient-only HDR composite).
3. `PhysicalDoFPass` (non-MSAA `DepthTexture` override pass + 16-tap Vogel golden-angle thin-lens CoC bokeh).
4. `UnrealBloomPass` (HDR threshold `1.35`).
5. `LinearGradePass` (exposure EV, Kelvin WB, linear ASC-CDL lift/gamma/gain, 0.18 mid-gray contrast, Rec.709 saturation, vignette, spatial-XY grain).
6. `OutputPass` (`AgX` / `Neutral` / `ACESFilmic` applied once).
7. Optional `nprStylePass` (light-faded Sobel edge ink, 4-quadrant Kuwahara brushstrokes, 45° halftone, radial chromatic offset — **skipped** on PBR/ECR profiles).
8. Post-tonemap LDR anti-aliasing (`SMAAPass` or `ShaderPass(FXAAShader)`).

---

## 5. Character, Facial & Animation Upgrades

| Area | v5.0.0 | v6.0.0 (Opt-in alongside v5) |
| :--- | :--- | :--- |
| Proportions | `realistic-v5` (~7.3H), 29 bones | `CharacterV6` ANSUR II exact-sum (`±1e-4 m`), **73-bone `humanoid-v6`** (`swingTwist`, optional DQS, Gaussian RBF PSD, conformed garments) |
| Face & Speech | 2D decal + quantized cues | `HeadV6` hybrid 3D sculpted head, unquantized **ARKit-52 FACS** (17 emotions), **JALI** EN + `id-ID` lip-sync, corneal parallax eyes, Doughty blinks, Bahill saccades, wrinkle normals |
| Motion & Physics | `humanLocomotion` + scalar springs | `AnimationStack` (Winter gait, `<2 mm` `solveFootLock`, Bollo C2 quintic inertialization, 8-phase matching, VRM Verlet chains, bounded `<= 12×12` XPBD cloth, `GripSocketSpec` IK, `ones/twos/threes`) |
| Camera | `CameraDirector` | 4 cinema sensor formats (`computeSensorFovDeg`), 10 `CORE_SHOT_PRESETS`, `PhysicalDoFPass`, 3-band `1/f` handheld, aspect-aware framing, `auditV6ShotContinuity` |
| Worlds & Assets | `ProceduralTerrain`, `InstancedScatter` | `SkinnedCreatureRig` (quadruped/avian/fur shells `0..16`), 4-layer biplanar terrain + `textureNoTile`, `BatchedMesh` scatter + 2-tier wind, modular kits w/ world-Y grime, 120 s Ackermann vehicles, offline-only GLB/KTX2 loaders |

---

## 6. Visual Regression & Long-Episode Rendering

```bash
# Promote or verify all 6 golden benchmark PNG baselines (pure Node, zero extra npm deps)
npm run regression:visual -- --gl=angle --update-baselines
npm run regression:visual -- --gl=angle

# Chunked FFmpeg render plan for long episodes (> 1800 frames)
npm run render:chunked -- --composition=<id> --total-frames=2400 --chunk-size=450 --dry-run
```
