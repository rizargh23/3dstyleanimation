# Stage 0 Research Findings — Performance, QA & Integration (V6)

## 1. Domain Summary

- **Determinism baseline verified clean:** PowerShell `Select-String` across `src/` for `useFrame(` and `Math.random(` returned 12 matches, all inside comments, docstrings, or UI strings (`src/engine/core/prng.ts:3`, `src/engine/physics/deterministicKernel.ts:8`, `src/engine/core/PlanarReflectionFloor.tsx:30`, etc.) — **0 runtime violations**.
- **Remotion WebGL scaling & stability:** Remotion v4 (`--gl=angle` on Windows/macOS, `angle-egl` on Linux GPU, `swangle` on GPU-less CI/cloud) suffers known ANGLE memory accumulation on long monolithic WebGL renders and multiplies VRAM/RAM per `--concurrency` worker; V6 requires chunked render policies, explicit VRAM budgets, and backend-aware CI.
- **V5 telemetry & quality gaps:** `QUALITY_PROFILES` (`src/engine/core/qualityProfiles.ts`) tracks shadow/instance caps but omits VRAM MB ceilings, draw-call/triangle limits, HDR/PMREM/post-pass scaling, and disposal verification; `collectRendererTelemetry` omits shader program counts and estimated VRAM bytes.
- **Visual QA & regression:** `scripts/generate-previews.mjs` writes lossy JPEG-86 stills with `--gl=angle` hardcoded and logs only `elapsedMs`/`sizeKb`; V6 needs lossless PNG Benchmark A–F captures, dual-metric diffing (`odiff-bin` + `ssim.js` or `pixelmatch`), an HTML side-by-side triage report, and human promotion gates for intentional look-dev upgrades.
- **Draw-call & geometry efficiency:** Three.js `0.174.0` supports `THREE.BatchedMesh` (per-object frustum culling + heterogeneous geometry batching) alongside `InstancedMesh` and `LOD`, enabling V6 ECR detail (richer props, foliage, hair cards, decals) within strict preview/final frame budgets.
- **Dependency hygiene:** Keep runtime dependencies at zero additions (`three/examples/jsm` only); add only permissive MIT/ISC `devDependencies` (`pngjs`, `pixelmatch` or `odiff-bin`, `ssim.js`) gated by a formal compatibility audit.

## 2. Current V5 Gap in Performance, QA & Integration

- **`package.json` (`verify` script):** Runs `tsc --noEmit && biome lint src && vitest run` (69/69 baseline). No automated determinism static guard (`useFrame`/`Math.random`), no GPU disposal/memory ceiling check, and no visual regression hook.
- **`vitest.config.ts`:** Configured solely for `environment: 'node'` (`src/__tests__/**/*.test.ts`). No GPU/VRAM budget assertions, no headless WebGL smoke harness, and no benchmark diff command.
- **`scripts/generate-previews.mjs`:**
  - Hardcodes `--gl=angle` on every `remotion still` / `remotion render` call (breaks on GPU-less Linux CI runners that require `--gl=swangle`).
  - Outputs `--image-format=jpeg --jpeg-quality=86` (lossy compression artifacts corrupt sub-pixel diffing).
  - Records only `{ kind, id, out, elapsedMs, sizeKb }` into `docs/assets/previews/render-metrics.json`; captures zero `gl.info` draw-call, triangle, geometry, texture, or program metrics.
  - Sequential execution with no `--concurrency` cap guidelines, no render chunking for long 60–120s episodes, and no HTML comparison report.
- **`src/engine/core/qualityProfiles.ts`:**
  - `QUALITY_PROFILES` (`ultra`, `high`, `medium`, `low`) defines `shadowMapSize`, `planarReflectionScale`, `maxInstancedCount`, and `reflectionBlurTaps`, but lacks `maxDrawCalls`, `maxTriangles`, `vramBudgetMb`, `postPassScale`, `pmremSize`, and `preview` vs `final` target budgets.
  - `collectRendererTelemetry(gl, scene)` reads `gl.info.render.{calls,triangles}` and `gl.info.memory.{geometries,textures}`, omitting `gl.info.programs?.length`, `WebGLRenderTarget` byte estimates, and budget pass/fail evaluation.
- **`src/engine/validation/realismValidator.ts` (lines 1–120):** `RealismAuditReport` covers `anatomy | locomotion | determinism | animal | vehicle | camera`, with zero `performance`, `gpu-budget`, or `disposal` categories.
- **`src/Root.tsx`:** Registers 25 `<Composition>` entries (v4 showcases, 7 `RealismV5Showcases`, tech prototypes, `EpisodeTemplate916`), with no standardized **Benchmark A–F** fixed-frame compositions for V6 regression testing.

## 3. Technique Table

| Technique | Origin (production/paper, year, URL) | Problem solved | Principle | Why it looks better | Category | Practical Three.js r174 approach | Cost | Perf impact | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Deterministic GPU Resource Disposal & VRAM Accounting | Three.js Manual "How to dispose of objects" (https://threejs.org/docs/#manual/en/introduction/How-to-dispose-of-objects) | ANGLE/WebGL VRAM leaks across multi-shot scenes & worker chunks | Traverse removed subgraphs & `WebGLRenderTarget` (`texture`, `textures[]`, `depthTexture`, `PMREMGenerator`) on unmount; track `gl.info.memory` + byte estimates | Prevents `CONTEXT_LOST_WEBGL` and corrupted frames in long 60–120s renders; zero visual change, 100% deterministic | Direct | `disposeHierarchy()` + `disposeRenderTarget()` in `useLayoutEffect` cleanup; cache immutable LUTs/PMREMs by hash | S | High VRAM reduction | P0 |
| `THREE.BatchedMesh` Heterogeneous Batching | Three.js r170–r174 `BatchedMesh` (https://threejs.org/docs/#api/en/objects/BatchedMesh) | High draw calls from diverse V6 props, architectural trim, and foliage | Pack distinct geometries sharing a shader/atlas into unified GPU buffers with `perObjectFrustumCulled = true` and `setVisibleAt()` | Frees draw-call budget for higher-detail V6 props, decals, and shadows without frame timeouts; deterministic via `useCurrentFrame()` camera frustum | Direct | Group static/prop kit pieces per scene into `BatchedMesh`; update instance matrices deterministically from frame state | M | -40% to -75% draw calls | P1 |
| `InstancedMesh` + Distance `LOD` Culling | Three.js `InstancedMesh` & `LOD` (https://threejs.org/docs/#api/en/objects/InstancedMesh, https://threejs.org/docs/#api/en/objects/LOD) | Crowd/vegetation/debris overdraw & poly bloat in 9:16/16:9 shots | Swap hero/mid/proxy meshes via `LOD.addLevel(..., hysteresis)` and clamp `instancedMesh.count` from deterministic camera distance | Enables dense V6 environments while preserving hero character poly/shader budget; 100% deterministic when driven by frame camera | Direct | Drive `LOD.update(camera)` & `InstancedMesh.count` inside `useLayoutEffect` keyed to `useCurrentFrame()` | S | -30% to -60% triangles | P0 |
| Remotion Backend-Adaptive & Chunked Rendering | Remotion GL Options & GPU Docs (https://www.remotion.dev/docs/gl-options, https://www.remotion.dev/docs/gpu) | ANGLE memory crashes on long renders & GPU-less CI failures | Select `--gl=angle` (Win/Mac), `angle-egl` (Linux GPU), `swangle` (CI CPU); cap `--concurrency` to VRAM; split long renders into frame chunks | Eliminates OOM crashes and missing-frame artifacts; frame-identical across chunks because all state derives from `useCurrentFrame()` | Direct | Export render profile presets (`local-gpu`, `ci-cpu`, `final-chunked`) + `npx remotion gpu` preflight check | S | Eliminates OOMs; predictable RAM | P0 |
| Dual-Metric Visual Regression (YIQ Pixel Diff + SSIM) | Wang et al., IEEE TIP 2004 (SSIM); `odiff` (https://github.com/dmtrKovalenko/odiff); `pixelmatch` (https://github.com/mapbox/pixelmatch) | JPEG lossy checks & brittle RGB diffs causing false positives on AA/subpixel jitter | Capture lossless PNG stills per Benchmark A–F; compute fast YIQ/AA-aware pixel diff (`odiff`/`pixelmatch`) + windowed structural similarity (`ssim.js`) | Catches true regressions (broken normals, blown HDR exposure, clipped limbs) while tolerating minor driver AA variance; 100% deterministic per fixed frame | Direct | Dev-only Node runner comparing PNGs per `--gl` backend; emit side-by-side HTML + JSON metrics | M | Dev/CI only (0 runtime cost) | P0 |
| Render-Budget Enforcement & Preview/Final Tiering | Real-Time Rendering / Game Engine Telemetry (gl.info + `qualityProfiles.ts`) | Unbounded V6 HDR/IBL/post-pass/skin-shader cost blowing preview & render budgets | Define hard per-tier caps (VRAM MB, draw calls, triangles, RT scale) for `preview` (`low`/`medium`) vs `final` (`high`/`ultra`) | Guarantees fast 30fps interactive studio scrubbing while preserving full HDR/PMREM/SSS fidelity in final renders; deterministic | Approximation | Extend `QualityProfileConfig` + `evaluateSceneBudget(stats, profile)` warning/error gate in validator & dev HUD | S | Caps worst-case frame time | P0 |

## 4. Numbered Engineering Requirements

### Determinism & Static Integrity
- **R-QA-01 (Zero Non-Deterministic Runtime APIs):** `src/` MUST contain 0 runtime calls to `useFrame(`, `Math.random(`, `Date.now(`, or `performance.now(` inside render/scene evaluation paths (telemetry timing excluded). *Acceptance:* Automated Vitest AST/regex check in `npm run verify` passes with 0 violations.
- **R-QA-02 (Frame-Independence Equivalence):** Rendering frame `N` directly (`remotion still --frame=N`) MUST produce identical scene transforms, camera matrices, and shader uniforms to sequential evaluation `0..N` within `1e-5` float tolerance. *Acceptance:* `realismValidator` determinism test passes on Benchmarks A–F across random frames `[0, 17, 45, 89]`.

### GPU Memory, Disposal & Render Budgets
- **R-QA-03 (Explicit VRAM & Resource Disposal):** Every scene transition, dynamic `WebGLRenderTarget`, `PMREMGenerator` output, procedural `DataTexture`, and `BatchedMesh`/`InstancedMesh` MUST invoke `.dispose()` (including `.texture`, `.textures[]`, `.depthTexture`) on unmount/resize. *Acceptance:* Repeated mount/unmount test across 10 scene cycles leaves `gl.info.memory.geometries` and `gl.info.memory.textures` within `+0` delta of baseline.
- **R-QA-04 (Per-Tier VRAM & Draw-Call Budgets):** `QUALITY_PROFILES` MUST enforce explicit ceilings:
  - `preview-low` (`low`): VRAM ≤ 192 MB, draw calls ≤ 120, triangles ≤ 250k, shadow ≤ 512, post-pass scale `0.5`, planar reflections off.
  - `preview-medium` (`medium`): VRAM ≤ 320 MB, draw calls ≤ 220, triangles ≤ 600k, shadow ≤ 1024, post-pass scale `0.75`.
  - `final-high` (`high`): VRAM ≤ 512 MB, draw calls ≤ 350, triangles ≤ 1.2M, shadow ≤ 2048, post-pass scale `1.0`, half-float HDR RT enabled.
  - `final-ultra` (`ultra`): VRAM ≤ 896 MB, draw calls ≤ 500, triangles ≤ 2.0M, shadow ≤ 2048 (or dual-cascade), post-pass scale `1.0`.
  *Acceptance:* `collectRendererTelemetry` computes `estimatedVramMb` and `programsCount`; `evaluateRenderBudget()` flags over-budget scenes in `realismValidator` and CI reports.
- **R-QA-05 (Preview vs Final Frame-Time Targets):** Preview stills/GIFs (`--scale=0.35` or `medium`) MUST target `≤ 600 ms/frame` on desktop `--gl=angle`; Final 1080×1920 / 1920×1080 (`high`) MUST target `≤ 2500 ms/frame` on `--gl=angle`. *Acceptance:* `render-metrics.json` records `elapsedMs`, `drawCalls`, `triangles`, and `vramMb` per benchmark and fails CI perf-gate on `> 25%` regression.

### Remotion WebGL Execution & Chunking
- **R-QA-06 (Backend-Portable CLI & Chunked Final Renders):** Render scripts MUST parameterize `--gl` (`angle` default Win/Mac, `angle-egl` Linux GPU, `swangle` GPU-less CI), expose `--concurrency` guidance (`<= 50%` cores or VRAM-bounded `<= 4` workers for `high`/`ultra` HDR), and support `--frames=start-end` chunking for episodes `> 1800` frames (60s @ 30fps) to mitigate ANGLE headless memory leaks. *Acceptance:* `scripts/render-chunked.mjs` (or preview runner flag `--gl=`) runs cleanly under both `--gl=angle` and `--gl=swangle`.

### Visual Regression Pipeline (Benchmarks A–F)
- **R-QA-07 (Canonical Benchmark Suite A–F):** `src/Root.tsx` MUST register 6 deterministic fixed-resolution benchmark compositions:
  - `BenchmarkA_HeroAnatomy` (1080×1920, human proportions/skin SSS/eyes/hands closeup + full body),
  - `BenchmarkB_ExpressionsLighting` (1920×1080, 6-expression grid + key/fill/rim + PMREM IBL),
  - `BenchmarkC_WardrobeFabrics` (1920×1080, draped cloth/armor/leather/metal PBR vs style profiles),
  - `BenchmarkD_StyleProfiles` (1920×1080, ECR vs Stylized Realism vs Anime Cinematic vs Painterly),
  - `BenchmarkE_EnvironmentAtmosphere` (1080×1920, terrain, water, instanced/batched flora, volumetric rays, linear HDR + ACES),
  - `BenchmarkF_MotionPhysics` (1920×1080, multi-frame strip or key pose: locomotion contact, secondary cloth/hair spring, camera DoF).
  *Acceptance:* All 6 render deterministically at fixed `frame` in lossless PNG (`--image-format=png`).
- **R-QA-08 (Baseline Storage & Backend Isolation):** Golden PNG baselines MUST be stored per GL backend (`tests/visual-baselines/<gl-backend>/<benchmark-id>.png` + `manifest.json` with git SHA, profile, and metrics) to avoid cross-driver false positives (ANGLE D3D11 vs Metal vs SwANGLE). Large binaries MUST avoid git history bloat (Git LFS or external artifact cache with manifest checksums in git). *Acceptance:* Runner refuses comparing an `angle` capture against a `swangle` baseline without `--allow-cross-backend`.
- **R-QA-09 (Dual-Metric Image Comparison & Thresholds):** Visual regression runner MUST compute both **pixel delta** (`odiff-bin` or `pixelmatch`, AA-tolerant `threshold: 0.1`) and **structural similarity** (`ssim.js`, Wang et al. 2004). Default pass criteria: `SSIM >= 0.992` AND `diffPixelRatio <= 0.005` (`0.5%`), configurable per benchmark. *Acceptance:* Synthetic 2px shift / color-tint test triggers exact failure metrics in Vitest unit tests.
- **R-QA-10 (Side-by-Side HTML Report & Human Promotion Gate):** Every visual run MUST emit `out/visual-report/index.html` showing Baseline | Actual | Pixel Diff side-by-side, `SSIM`, `diffPercent`, `elapsedMs` delta, and `vramMb` delta. Intentional look-dev upgrades (e.g., V5→V6 ECR) MUST NOT auto-overwrite baselines; promotion requires explicit CLI `--update-baselines=<ids>` after human visual sign-off recorded in `manifest.json`. *Acceptance:* Report opens standalone with zero network calls and clearly flags `PASS`, `FAIL (REGRESSION)`, or `CHANGED (NEEDS REVIEW)`.

### Testing, CI & Dependency Audit
- **R-QA-11 (Two-Tier CI & Dependency Compatibility Audit):**
  - *Fast PR Gate (`< 30s`, Node only):* `tsc --noEmit`, `biome lint src`, `vitest run` (including determinism AST check, disposal/budget unit tests, schema/BTD backward-compat tests).
  - *Visual CI Gate (PR label `visual-qa` / nightly):* Pinned Chromium container with `--gl=swangle` (or GPU runner `--gl=angle-egl`), `--concurrency=2`, Benchmark A–F PNG capture + HTML report uploaded as CI artifact.
  - *Dependency Upgrade Audit:* Any upgrade to `three`, `@react-three/fiber`, `@remotion/three`, `remotion`, or `react` MUST pass: (1) license check (MIT/ISC/BSD/Apache-2.0 only), (2) peer-dep lock verification, (3) `npm run verify` 0 errors, (4) full Benchmark A–F visual + perf diff check.
  *Acceptance:* Documented checklist in `CONTRIBUTING` / `scripts/audit-deps.mjs` passing before merge.

## 5. Proposed Modules, Owned Files & Public TypeScript Interface Sketch

- **Owned / New Files:**
  - `src/engine/core/qualityProfiles.ts` (extend with VRAM/draw-call/post-pass budgets + `evaluateRenderBudget`)
  - `src/engine/core/resourceDisposal.ts` (new: `disposeHierarchy`, `disposeRenderTarget`, `estimateTextureBytes`)
  - `src/engine/validation/determinismAudit.ts` (new: pure AST/source check + runtime frame-equivalence helper)
  - `src/benchmarks/BenchmarkCompositions.tsx` (new: Benchmarks A–F registered in `src/Root.tsx`)
  - `scripts/visual-regression.mjs` (new: PNG capture, `odiff`/`pixelmatch` + `ssim.js` comparison, HTML report, `--update-baselines`)
  - `src/__tests__/determinismAndBudget.test.ts` (new: Vitest fast-lane tests)

```ts
// src/engine/core/qualityProfiles.ts & src/engine/core/resourceDisposal.ts
export type RenderMode = 'preview' | 'final';

export interface QualityBudgetLimits {
  vramBudgetMb: number;
  maxDrawCalls: number;
  maxTriangles: number;
  maxActiveRenderTargets: number;
  postPassScale: number; // 0.5..1.0
  pmremSize: 128 | 256 | 512;
}

export interface ExtendedTelemetryStats extends SceneTelemetryStats {
  programs: number;
  estimatedVramMb: number;
  renderTargets: number;
}

export interface BudgetAuditResult {
  passed: boolean;
  warnings: string[];
  errors: string[];
  stats: ExtendedTelemetryStats;
  limits: QualityBudgetLimits;
}

export function evaluateRenderBudget(
  stats: ExtendedTelemetryStats,
  profile: QualityProfileConfig,
  mode?: RenderMode
): BudgetAuditResult;

export function disposeRenderTarget(target: THREE.WebGLRenderTarget | null | undefined): void;
export function disposeHierarchy(root: THREE.Object3D | null | undefined): void;

// scripts/visual-regression.mjs (JSON report contract)
export interface BenchmarkComparisonEntry {
  id: string;
  backend: 'angle' | 'angle-egl' | 'swangle';
  ssim: number;
  diffPixels: number;
  diffRatio: number;
  elapsedMs: number;
  telemetry?: ExtendedTelemetryStats;
  status: 'pass' | 'fail' | 'missing-baseline';
}
```

## 6. Dependencies to Add / Avoid

| Package | Role | License | Unpacked Size | `three 0.174` / Node Compat | Decision |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `three/examples/jsm/*` | `BatchedMesh` helpers, `BufferGeometryUtils`, `PMREMGenerator` | MIT (bundled) | 0 extra | Native `three@0.174.0` | **USE** (0 new runtime deps) |
| `pngjs` | Lossless PNG decode/encode for Node diffing | MIT | ~650 kB | Pure Node (`devDependency`) | **ADD (`devDependencies`)** |
| `pixelmatch` | Fallback/cross-check AA-aware pixel diff | ISC | ~16 kB | Pure JS (`devDependency`) | **ADD (`devDependencies`)** |
| `ssim.js` | Structural Similarity Index (Wang et al. 2004) | MIT | Lightweight pure JS | Pure JS (`devDependency`) | **ADD (`devDependencies`)** |
| `odiff-bin` | Fast Zig/SIMD YIQ pixel diff CLI for 1080×1920 PNGs | MIT | Multi-MB native binary | Optional CI accelerator | **OPTIONAL (`devDependencies`)** |
| `puppeteer` / `playwright` | Redundant browser automation | Apache-2.0 | Very heavy | Remotion already bundles Chromium | **AVOID** (use `remotion still`) |
| `sharp` / `canvas` | Native C++/prebuilt bindings | Apache-2.0 / MIT | Heavy native build | Windows/CI rebuild friction | **AVOID** unless perf requires |

## 7. Risks & Open Questions

1. **ANGLE vs. SwANGLE Pixel Drift:** Hardware ANGLE (D3D11/Metal) and CPU `swangle` differ slightly in MSAA edges, derivative mip selection (`dFdx`/`dFdy`), and float16 precision. Cross-backend diffs must never share one golden PNG; either maintain per-backend baselines or run visual CI exclusively on a pinned Linux `--gl=swangle` container.
2. **ANGLE Memory Leak in Long Episodes:** Remotion documents memory growth under `--gl=angle` during prolonged WebGL sequences (https://www.remotion.dev/docs/gl-options). Until verified on V6 HDR/PMREM scenes, episodes `> 1800` frames should default to chunked `--frames` segments stitched via FFmpeg.
3. **13 BTD Episode Backward Compatibility:** `engine-3d/` is mirrored for 13 BTD projects (`@before-the-dawn/engine-3d`). Extending `QualityProfileConfig` must keep all new V6 budget fields optional or defaulted inside `resolveQualityProfile()` so legacy V5 storyboards compile with 0 breaking changes.
4. **Headless WebGL Unit Testing in Vitest:** `vitest.config.ts` uses `environment: 'node'`. GPU disposal and `gl.info` tests either require a lightweight WebGL mock/spied `dispose()` suite in Node (fast lane) plus real Chromium verification via `remotion still` (visual lane) — need to confirm whether `gl` headless Node bindings are worth avoiding to keep `npm install` friction zero on Windows.
5. **Linear HDR / `WebGLRenderTarget` Memory Multiplier:** Adding half-float `RGBA16F` composer targets + mipmapped PMREM + shadow maps + planar reflection RTs can exceed 512 MB rapidly at `--concurrency > 4`. Exact `vramBudgetMb` caps per tier should be calibrated once Stage 1 HDR composer passes are prototyped.
