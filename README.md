# Engine3D — Universal Cinematic 3D Animation Engine (v6.0.0)

[![CI](https://github.com/rizargh23/3dstyleanimation/actions/workflows/ci.yml/badge.svg)](https://github.com/rizargh23/3dstyleanimation/actions/workflows/ci.yml)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue)](https://www.typescriptlang.org/)
[![Remotion](https://img.shields.io/badge/Remotion-4.0-blueviolet)](https://www.remotion.dev/)
[![Three.js](https://img.shields.io/badge/Three.js-0.174-black)](https://threejs.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

**Engine3D** (`3dstyleanimation` **v6.0.0**) is a **universal, project-neutral, style-profile-driven deterministic 3D animation engine** built on **Remotion + Three.js (`@remotion/three`)** for both **9:16 vertical short-form** (`1080×1920`, `30 fps`) and **16:9 widescreen** (`1920×1080`) production.

Its new default artistic direction is **Expressive Cinematic Realism (`expressive-cinematic-realism` / `ecr`)** — continuous linear-HDR PBR lighting with `AgX` tone mapping, Penner pre-integrated skin SSS LUT, Charlie-sheen textiles, conformed garments, sculpted hybrid 3D facial rigs, zero outlines by default, and 100% deterministic frame-indexed motion (**zero `useFrame()`, zero `Math.random()`, zero cross-frame temporal accumulation**).

> **Universal Decoupling:** Client-specific brand identities (such as *BeforeTheDawn*) live cleanly under `src/Projects/*` and are injected via `ProjectConfig` / `ProjectProvider`, while `src/Engine3D/` remains completely project-neutral. Full v5.0.0 root barrel compatibility is preserved through `src/compat/v5.ts`.

---

## V6.0.0 Rendered Benchmark Gallery (`--gl=angle`)

Every preview below is a **real headless Chromium ANGLE render** produced by `scripts/visual-regression.mjs` and verified against promoted golden baselines (`6/6 PASS`, `diff = 0.000%`, `SSIM = 1.0000`).

| Benchmark A · Hero Anatomy (`1080×1920`) | Benchmark E · Environment & Atmosphere (`1080×1920`) |
| :---: | :---: |
| ![Benchmark A Hero Anatomy](docs/assets/previews/v6/benchmark-a-hero-anatomy.jpg) | ![Benchmark E Environment Atmosphere](docs/assets/previews/v6/benchmark-e-environment-atmosphere.jpg) |
| *ANSUR II exact-sum proportions, 73-bone rig, conformed garments, Penner SSS, zero outlines* | *4-layer biplanar terrain, `BatchedMesh` wind scatter, modular arch w/ grime, creatures, Ackermann cart & 35mm f/2.8 CoC DoF* |

### Benchmark B · Expressions & Lighting (`1920×1080`)
![Benchmark B Expressions and Lighting](docs/assets/previews/v6/benchmark-b-expressions-lighting.jpg)
*Hybrid 3D `HeadV6`, hairline-trimmed cranial hair, ARKit-52 FACS recipes, JALI EN+ID lip-sync, corneal parallax eyes, tracking lids & wrinkle normals.*

### Benchmark C · Material Laboratory (`1920×1080`)
![Benchmark C Material Lab](docs/assets/previews/v6/benchmark-c-material-lab.jpg)
*17 calibrated material categories, 128² Penner SSS LUT, Kajiya-Kay dual-lobe hair, Charlie sheen, packed `ORM+Height`, weathering & HDR bloom.*

### Benchmark D · Universal Style Profiles (`1920×1080`)
![Benchmark D Style Profiles](docs/assets/previews/v6/benchmark-d-style-profiles.jpg)
*Single WebGL2 renderer switching side-by-side across ECR, Stylized Realism, Anime Cinematic, Painterly (Kuwahara), and Graphic / Comic (halftone + ink).*

### Benchmark F · Motion & Physics (`1920×1080`)
![Benchmark F Motion and Physics](docs/assets/previews/v6/benchmark-f-motion-physics.jpg)
*Winter (2009) walk/run stride strip, `< 2 mm` stance foot-lock pads, `10×10` XPBD draped cloth, 8-segment Verlet sash & `< 5 mm` `GripSocketSpec` IK.*

---

## Key Capabilities & Honest WebGL2 Architecture

| Domain | Subpath | Implemented Capabilities |
| :--- | :--- | :--- |
| **Rendering & Color** | `3dstyleanimation/art-direction` | Dedicated MSAA `HalfFloatType` RT + WebGL2 resolve, `PMREMGenerator` procedural IBL, `DeterministicGTAOPass` (seeded noise, `OUTPUT.Off` ambient-only composite), `PhysicalDoFPass` (16-tap Vogel thin-lens CoC), `UnrealBloomPass` (HDR threshold `1.35`), `LinearGradePass` (EV, Kelvin WB, ASC-CDL), `OutputPass` (`AgX`/`Neutral`/`ACESFilmic`), optional `nprStylePass`, post-tonemap `SMAA`/`FXAA`. |
| **Art Direction** | `3dstyleanimation/art-direction` | **10 `StyleProfile`s × 10 `LightingProfile`s = 100 verified pairs** (`expressive-cinematic-realism` default), custom inheritance via `defineStyleProfile()`. |
| **Materials** | `3dstyleanimation/art-direction` | 17 calibrated categories (`skin..scales`, zero clearcoat on skin/cloth), 128² Penner pre-integrated SSS LUT (vertex `aCurvature`), Kajiya-Kay hair anisotropy, tileable `ORM+Height` procedural maps, weathering/triplanar hook, offline `ktx2Pipeline`. |
| **Characters** | `3dstyleanimation/characters` | Exact-sum ANSUR II proportions (`±1e-4 m`), **73-bone `humanoid-v6`**, swing-twist decomposition, optional DQS, 12-pose Gaussian RBF PSD, offline `GLTFLoader` + `MeshoptDecoder`, landmark-sculpted body, conformed garments. |
| **Facial & Speech** | `3dstyleanimation/characters` | Sculpted `HeadV6` (generic `'plain'` mode supported), unquantized **ARKit-52 FACS** (17 emotions), **JALI** dual-channel speech (EN ARPAbet + `id-ID`), Doughty (2001) blinks, Bahill (1975) saccades/VOR, uniform-driven wrinkle normals, `evaluateEmotionalPerformance`. |
| **Motion & Physics** | `3dstyleanimation/core` | `AnimationStack`, Winter (2009) walk/run kinematics, `< 2 mm` `solveFootLock`, Bollo (GDC 2018) C2 quintic inertialization + 8-phase matching, bounded Verlet chains, `<= 12×12` XPBD cloth, `GripSocketSpec` IK, `ones/twos/threes`, squash/stretch. |
| **Camera Grammar** | `3dstyleanimation/core` | 4 cinema sensor formats (`50 mm` full-frame = `26.99°`), 10 `CORE_SHOT_PRESETS`, Hermite rack focus, 3-band `1/f` handheld noise, `9:16`/`16:9` safe-core framing, `auditV6ShotContinuity`. |
| **Worlds & Creatures** | `3dstyleanimation/assets` | Offline-only URI guard (`0` CDN calls), `SkinnedCreatureRig` (quadruped hock/scapula/Verlet tail, avian 3-bone wings, fur shells `0..16`), 4-layer biplanar terrain + `textureNoTile`, `BatchedMesh` scatter + 2-tier wind, modular arch kit w/ world-Y grime, 120 s Ackermann vehicles. |
| **QA & Regression** | `3dstyleanimation/production` | `determinismAudit`, `renderBudget`, `disposeAllV6Caches`, pure-Node PNG/YIQ/SSIM `scripts/visual-regression.mjs`, chunked FFmpeg `scripts/render-chunked.mjs`. |

> **Honest Technical Scope:** Real-time browser WebGL2 cannot replicate offline proprietary path-tracing pipelines. V6 uses principled, deterministic approximations (pre-integrated Penner SSS LUT, spatial-only GTAO, thin-lens CoC gather, procedural sculpting with optional offline CC0 GLB hero assets).

---

## Quick Start & Commands

```bash
# Typecheck, Biome lint, and all 21 Vitest suites (130 tests)
npm run verify

# Launch Remotion Studio (Benchmarks A–F, HDRCalibration16x9 & V5 showcases)
npm run studio

# Pure-Node visual regression (YIQ diff <= 0.5%, SSIM >= 0.992, standalone HTML report)
npm run regression:visual -- --gl=angle
npm run regression:visual -- --gl=angle --update-baselines

# Chunked long-episode render plan (> 1800 frames)
npm run render:chunked -- --composition=BenchmarkE-EnvironmentAtmosphere --total-frames=1800 --chunk-size=450 --dry-run
```

For migrating existing V5 productions or adopting subpath imports, see **[MIGRATION-V5-TO-V6.md](MIGRATION-V5-TO-V6.md)**.

---

## Previous V5.0.0 Realism & Physics Showcase (Preserved)

![Before vs After v4 Stylized vs v5 Realistic](docs/assets/previews/comparison/v4-vs-v5-anatomy.jpg)

| Integrated V5 Realism World (16:9) | Animated V5 Realism World (GIF) |
| :---: | :---: |
| ![Integrated V5 Realism Showcase 16x9](docs/assets/previews/cinematic/v5-realism-integrated-16x9.jpg) | ![Integrated V5 GIF](docs/assets/previews/cinematic/v5-realism-integrated.gif) |

| Biomechanical Walk & Run (GIF) | IK Interaction (GIF) | Vehicle & Vessel Physics (GIF) |
| :---: | :---: | :---: |
| ![Walk and Run GIF](docs/assets/previews/characters/v5-walk-run.gif) | ![IK Interaction GIF](docs/assets/previews/characters/v5-ik-interaction.gif) | ![Vehicle Physics GIF](docs/assets/previews/vehicles/v5-vehicle-physics.gif) |

---

## License

MIT — see [LICENSE](LICENSE).
