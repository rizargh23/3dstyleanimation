# Engine3D V6 — Technical Feasibility Matrix

> **Runtime Constraint:** `three ^0.174.0` (WebGL2), `@react-three/fiber 9.1.2`, `@remotion/three` / `remotion ^4.0.286`, React 19, TS 5.7, Remotion headless Chromium (`--gl=angle` / `angle-egl` / `swangle`). Every technique must be **100% deterministic from `useCurrentFrame()`** (`0 useFrame()`, `0 Math.random()`, zero cross-frame mutable state or temporal accumulation).  
> **Validation Note:** Bundled `three@0.174.0/examples/jsm` module presence and internals were verified directly on disk (e.g., `GTAOPass`, `UnrealBloomPass`, `OutputPass`, `SMAAPass`, `ShaderPass` + `shaders/FXAAShader.js`, `RoomEnvironment`, `Sky`, `CSM`, `GLTFLoader`, `KTX2Loader`, `DRACOLoader`, `meshopt_decoder.module.js`, `libs/basis/`, `libs/draco/`, `BufferGeometryUtils`). **`postprocessing/FXAAPass.js` does NOT exist in r174** (`DL-01`); stock `GTAOPass.js` contains unseeded `SimplexNoise` / `Math.random()` (`L540`), external `setGBuffer()` crashes (`L154,L208,L495`), transparent-mesh leaks (`L516`), and HDR `DstColorFactor` AO multiply (`DL-09`); `EffectComposer.js` clones `samples` to ping-pong buffers (`L37,L185`, `DL-20`); `FXAAShader.js`/`SMAAPass` require LDR `[0..1]` input after `OutputPass` (`DL-21`); `CSM.js` overwrites/deletes `material.onBeforeCompile` (`L269,L364`, `DL-22`).  
> **Preview vs Final Column Legend:** Tier tags (`U/H/M/L`) represent final ceilings; `preview` mode additionally trims heavy passes (`GTAO` capped `0.5×`, `shadowMapSize ≤ 2048`, `motionBlur` off, `maxBokehPx ≤ 8`, `SSSS` off, `fur shells ≤ 8`) and supports output resolution scaling (`0.5×–0.75×`, alongside existing `0.35×` GIF previews). See Proposal §10.

---

## 1. Master Feasibility Table

| # | Technique | Classification | Req IDs | Cost | Perf Impact | Priority | Determinism Note | Tiers (`ultra / high / medium / low`) |
|---:|---|---|---|---|---|---|---|---|
| 1 | Linear HDR `EffectComposer` (dedicated MSAA scene RT → non-MSAA `HalfFloatType` ping-pong) + `OutputPass` (`AgX`/`Neutral`/`ACESFilmic`) | Directly implementable | `R-REN-01..02` | M | Med (1–2 RT + resolve) | **P0** | Stateless single-frame; resolve `samples:4` before post-passes (`EffectComposer.js` L37/L185, `DL-20`); keep `gl.toneMapping` set (`DL-02`) | `U:On / H:On / M:On / L:Off (direct)` *(prev: 0.5–0.75× scale)* |
| 2 | Procedural HDR IBL (`PMREMGenerator.fromScene` + `RoomEnvironment` / `Sky`) | Directly implementable | `R-REN-03`, `R-CAM-07` | S | Low (baked once/hash) | **P0** | Cached by deterministic profile hash; disposed on unmount | `U:256 / H:256 / M:128 / L:128(room)` |
| 3 | In-Canvas Linear Color Grading Pass (CDL + WB + `tintMagentaGreen` + Exposure + Vignette + Blue-Noise Dither) | Directly implementable | `R-REN-04`, `R-CAM-06` | S | Low (1 fullscreen pass) | **P0** | Spatial-XY pixel hash dither/grain only (never time-random); replaces CSS `backdropFilter` | `U:On / H:On / M:On / L:Basic/CSS` |
| 4 | Post-Tonemap LDR AA (`SMAAPass` / `ShaderPass(FXAAShader)`) + Pre-Pass MSAA Resolve | Directly implementable | `R-REN-05` | S | Low–Med | **P0** | Zero temporal jitter; runs **AFTER `OutputPass`** on bounded `[0..1]` LDR (`FXAAShader.js` L54, `DL-21`); `maxSamples` probe | `U:msaa4+smaa / H:msaa4 / M:smaa / L:fxaa` |
| 5 | `MeshPhysicalMaterial` Unified BRDF (GGX, Charlie sheen, clearcoat, iridescence) | Directly implementable | `R-MAT-01`, `R-MAT-05` | M | Low–Med | **P0** | Pure uniform/map inputs via `ShaderPatchPipeline` (`DL-22`) | `U:Full / H:Full / M:Std / L:Simplified` |
| 6 | Style-Profile Adapter (10 profiles via shared `MaterialProfile` & `ShaderPatchPipeline`) | Directly implementable | `R-MAT-02`, `R-BEN-01` | M | Low (+5–15 ALU) | **P0** | Chained `onBeforeCompile` + composed `customProgramCacheKey`; zero forked renderers | `U:On / H:On / M:On / L:On` |
| 7 | Cascaded Shadow Maps (`CSM`) w/ `ShaderPatchPipeline` Guard | Directly implementable | `R-REN-07` | M | Med (2–3× shadow pass) | **P1** | Deterministic frustum split; wrap `CSM.setupMaterial` so L269/L364 never clobber hooks (`DL-22`) | `U:3c / H:3c / M:2c / L:Off (single)` |
| 8 | Selective HDR Mip-Pyramid Bloom (`UnrealBloomPass`, threshold ≥ 1.0) | Directly implementable | `R-REN-08` | S | Low–Med (half-res) | **P1** | Pure HDR luminance threshold on current frame (non-MSAA resolved input) | `U:On / H:On / M:On / L:Off` |
| 9 | `DeterministicGTAOPass` (wrapper/subclass of `GTAOPass`, spatial-only) | Requires approximation | `R-REN-06` | M | Med–High | **P1** | Stock `GTAOPass.js` L540 calls unseeded `SimplexNoise` (`Math.random()` ×256/worker), crashes on external `setGBuffer()` (L154/L208/L495), leaks transparent meshes (L516), multiplies full HDR (`DstColorFactor`). Wrapper injects seeded `pdNoiseTexture`, filters transparents, avoids external `setGBuffer`, uses `OUTPUT.Off` ambient-only composite (`DL-09`) | `U:1.0x / H:0.5x / M:Off / L:Off` *(prev: cap 0.5×)* |
| 10 | Allometric Canon + ANSUR II Exact-Sum Proportions (`±1e-4 m`) | Directly implementable | `R-CHR-01..02` | S | Negligible (init) | **P0** | Pure arithmetic function of `CharacterSpec` | `U:On / H:On / M:On / L:On` |
| 11 | `humanoid-v6` Skeleton + Swing-Twist Decomposition + Twist Bones | Directly implementable | `R-CHR-07` | S | Negligible (CPU) | **P0** | Pure `decomposeSwingTwist()`; **25 retained core** (replacing V5 `fingersL/R`+`thumbL/R`) + 2 scapulae + 8 twist + 30 phalanges + 8 facial = **73 bones** (`DL-07`) | `U:73b / H:73b / M:39b / L:29b` |
| 12 | Natural Seeded Micro-Asymmetry | Directly implementable | `R-CHR-06` | S | Negligible | **P1** | Hash of `characterId` via `prng.ts`; never `Math.random()` | `U:On / H:On / M:On / L:Optional` |
| 13 | Pure TS FACS Solver (17 emotions, ARKit-52 keys, unquantized floats) | Directly implementable | `R-FAC-02..04` | S | Negligible (<0.05 ms) | **P0** | Pure function of `(cues, timeSec)` | `U:On / H:On / M:On / L:On` |
| 14 | JALI Dual-Channel Lip-Sync (`JA`/`LI` + speech-over-emotion layering) | Directly implementable | `R-FAC-05..06` | M | Negligible (<0.05 ms) | **P0** | Stateless viseme window evaluation; IPA-based (`DL-19`) | `U:On / H:On / M:On / L:On` |
| 15 | Deterministic Stochastic Blinking & Main-Sequence Saccades + VOR | Directly implementable | `R-FAC-09` | S | Negligible | **P0** | Pre-seeded event list from `(seed, sceneId)`; `O(log n)` query | `U:On / H:On / M:On / L:Blink only` |
| 16 | Eyelid–Eyeball Tracking Constraint + Tearline Meniscus Mesh | Directly implementable | `R-FAC-08` | S | Very Low | **P0/P1** | Pure pitch coupling post-gaze | `U:On / H:On / M:Track only / L:Off` |
| 17 | World-Space Foot Locking + Arc-Length Root Motion Integration | Directly implementable | `R-ANI-03..04` | M | Low (<0.1 ms/char) | **P0** | Fixed `dt=1/60s` path integration / closed-form analytic | `U:On / H:On / M:On / L:Simple IK` |
| 18 | Quintic Inertialization Transitions (Bollo 2018) | Directly implementable | `R-ANI-05` | M | Low (saves 50% blend) | **P0** | Closed-form polynomial; `v0` from `t_switch - 1/60s` | `U:On / H:On / M:On / L:On` |
| 19 | VRM-Style Verlet Spring Bones w/ Sphere/Capsule Colliders | Directly implementable | `R-ANI-07`, `R-ENV-05` | M | Low (~0.15 ms/char) | **P0** | Rest-pose sliding pre-warm `[max(0, t-3s), t]` can drift slightly across `t=3.0s` vs `t<3.0s`; use steady-state warm-up or shot-bake in `final` (`DL-13`) | `U:On / H:On / M:Lite / L:Off` |
| 20 | Stepped Variable-Rate Cadence (`ones`/`twos`/`threes`) & Disney Overrides | Directly implementable | `R-ANI-09..10` | S | Zero / Saves eval | **P1** | `floor(frame/hold)*hold` per entity layer; smooth camera | `U:On / H:On / M:On / L:On` |
| 21 | Object-Local Hand Grip Sockets + `solveArmHandIK` | Directly implementable | `R-ANI-11` | M | Low (<0.08 ms/char) | **P0** | World-transformed socket matrix at current `frame` | `U:On / H:On / M:On / L:On` |
| 22 | `1/f` Pink-Noise Handheld Spectra + Sensor/Lens Optics Math | Directly implementable | `R-CAM-01`, `R-CAM-05` | S | Negligible | **P0** | 3-octave `noise1D(timeSec)` + analytic FOV | `U:On / H:On / M:On / L:On` |
| 23 | Motivated Key:Fill Stop Ratios, Practicals & EV Continuity Audit | Directly implementable | `R-CAM-08..11` | S | Negligible | **P0** | Pure ratio math + metadata checks | `U:On / H:On / M:On / L:On` |
| 24 | Biplanar Terrain Splatting + `textureNoTile` Anti-Tiling | Directly implementable | `R-ENV-07` | M | Low–Med (2× biplanar + `textureGrad` cost) | **P0** | Static world-pos/normal hash via `ShaderPatchPipeline`; cap `textureNoTile` `textureGrad` fetches to hero layers on `low`/`medium` | `U:4-layer / H:4-layer / M:2-layer / L:1-layer` |
| 25 | Two-Tier Hierarchical Vegetation Wind (`aTrunk/aBranch/aLeafPhase`) | Directly implementable | `R-ENV-09` | M | Very Low (VS ALU) | **P0** | Closed-form multi-sine from `uTimeSec` | `U:On / H:On / M:On / L:Trunk only` |
| 26 | Rule-Based Deterministic Scatter + `BatchedMesh` + `InstancedMesh`/`LOD` | Directly implementable | `R-ENV-08`, `R-QA-03` | M | Major -40–75% calls | **P0/P1** | Seeded `useMemo` placement; frame-camera distance LOD | `U:1200+ / H:600 / M:300 / L:120` |
| 27 | Ackermann Suspension + Curved Arc Vehicle Dynamics + Grounding | Directly implementable | `R-ENV-11` | S | Negligible | **P0** | Analytic/fixed-`dt` arc integration | `U:On / H:On / M:On / L:On` |
| 28 | `ProjectConfig`, Pluggable Validators, Subpath Exports & Compat Barrel | Directly implementable | `R-ARC-01..15` | M | Zero runtime | **P0** | Pure immutable config merge; zero global mutation | `U:On / H:On / M:On / L:On` |
| 29 | GPU Disposal Audit, VRAM Telemetry & Lossless Dual-Metric Visual QA | Directly implementable | `R-QA-01..11` | M | Dev/CI only | **P0** | Per-backend golden PNGs (`odiff`/`pixelmatch` + `ssim.js`) | `Dev/CI: All tiers` |
| 30 | Roughness-Aware Planar Reflections (blurred Lengyel oblique RT) | Directly implementable | `R-REN-13` | M | Med (+blur pass) | **P2** | `useLayoutEffect` mirrored RT + `toneMapped:false`; requires custom separable blur/mip shader over the oblique RT | `U:0.65x(3) / H:0.5x(2) / M:Off / L:Off` *(prev: cap 0.5×)* |
| 31 | Dielectric `transmission` + `ior` + `thickness` + `attenuation` | Directly implementable | `R-MAT-05` | S | High (+1 scene pass) | **P1** | Gated to hero glass/gems/water only | `U:On+disp / H:On / M:Fresnel / L:Alpha` |
| 32 | Pre-Integrated Skin SSS LUT (`128×128` Penner) + Chromophore Zones + Pore Normals | Requires approximation | `R-MAT-03`, `R-BEN-06` | M | Negligible (+1 fetch) | **P0** | Baked static LUT from Burley diffusion; **requires precomputed vertex curvature attrs** (`dFdx`/`dFdy` screen derivatives facet low-poly geometry) | `U:On / H:On / M:Wrap / L:Off` |
| 33 | Dual-Layer Refractive Eye Shader (Cornea IOR 1.376 + Parallax Iris + Limbus) | Requires approximation | `R-FAC-07`, `R-BEN-05` | M | Low (~0.2 ms) | **P0** | Snell view-ray UV parallax (no raytraced caustics) | `U:On / H:On / M:On / L:Simple spec` |
| 34 | Kajiya-Kay / Marschner Dual-Lobe Hair Cards + Alpha-Core Sort | Requires approximation | `R-MAT-04`, `R-BEN-08` | L | Med (overdraw) | **P1** | Fixed inside-out card order + `alphaTest` core (zero pop) | `U:On / H:On / M:Aniso / L:Clump` |
| 35 | Dual Quaternion Skinning (`DQS`) via `onBeforeCompile` | Requires approximation | `R-CHR-08`, `R-BEN-09` | M | Low (VS math) | **P1** | Per-frame dual-quat uniform array; depth-material parity | `U:On / H:On / M:LBS / L:LBS` |
| 36 | Pose-Space Deformation (`PSD`) via Sparse CPU RBF Correctives (≤24) | Requires approximation | `R-CHR-09`, `R-FAC-01` | M–L | Low–Med | **P1** | Stateless Gaussian RBF from local bone quats | `U:≤24 / H:≤16 / M:Off / L:Off` |
| 37 | Region-Masked Dynamic Wrinkle Normal Blending | Requires approximation | `R-FAC-11`, `R-BEN-06` | M | Low (2–3 fetches) | **P1** | AU-driven `uWrinkleWeights[6]` uniform blend | `U:On / H:On / M:Off / L:Off` |
| 38 | Landmark-Driven Procedural Body Loft (Fallback/Crowd) | Requires approximation | `R-CHR-03..04` | M | Very Low (1.8–3.5k tri) | **P1** | Static geometry with welded UV-seam normals | `U:Fallback / H:Fallback / M:On / L:On` |
| 39 | Quantitative Gait Kinematics + Phase-Indexed Procedural Pose Matching | Requires approximation | `R-ANI-02`, `R-ANI-06` | M | Negligible | **P0/P1** | Analytic Winter curves; 8-phase candidate check at switch | `U:On / H:On / M:On / L:On` |
| 40 | Bounded Deterministic XPBD Cloth (≤12×12 grid, 2–4 substeps) | Requires approximation | `R-ANI-08`, `R-BEN-10` | L | Med (0.4–1.2 ms) | **P1** | Fixed `dt=1/60s` w/ `0.5 s` pre-roll or shot-baked `Float32Array` in `final` to avoid rest-pose drift across `t=3.0s` (`DL-13`) | `U:On / H:On / M:Spring / L:Off` |
| 41 | PCSS Contact-Hardening Soft Shadows (Rotated Poisson) | Requires approximation | `R-REN-07` | M | Med–High | **P1** | Rotated Poisson keyed to `gl_FragCoord.xy` (no time jitter) | `U:On / H:On / M:PCFSoft / L:PCFSoft` |
| 42 | Physical Thin-Lens CoC Bokeh DoF (Half-Res Gather) | Requires approximation | `R-REN-09`, `R-CAM-02` | M | Med–High | **P1** | Analytic CoC from `(f, N, d_f)`; no temporal scatter | `U:Full/Half / H:Half / M:Half / L:Off` |
| 43 | Height-Exponential Aerial Perspective + Depth-Softened God Rays | Requires approximation | `R-REN-11`, `R-CAM-12` | M | Low–Med | **P2** | Shader fog chunk + depth `smoothstep` fade (no froxels) | `U:On / H:On / M:Fog only / L:Exp2` |
| 44 | Dynamic Weight Inklines / Halftone / Brushstroke NPR Post-Pass | Requires approximation | `R-BEN-03`, `R-BEN-11` | M | Low–Med | **P1/P2** | Single-frame Sobel/Kuwahara/Ben-Day; style-gated | `U:On / H:On / M:Simple / L:Off` |
| 45 | Aspect-Aware Composition Assist (Toric-Inspired NDC Solver) | Requires approximation | `R-CAM-03` | M | Negligible (CPU) | **P1** | Analytic NDC projection + safe-core clamp per frame | `U:On / H:On / M:On / L:On` |
| 46 | ORM+Height Curvature/AO Weathering + RNM Triplanar | Requires approximation | `R-MAT-06..07` | M | Low–Med | **P0** | Built-in `aCurvature`/`aVertexAO` or `dFdx(N)/dFdy(N)` | `U:On / H:On / M:On / L:No tri` |
| 47 | Quadruped Scapula/Stifle-Hock Rig & Avian Feather-Card Wings | Requires approximation | `R-ENV-03..04` | L | Low | **P0** | `SkinnedMesh` + analytic 3-bone IK + wingFold fan | `U:On / H:On / M:Lite / L:Rigid` |
| 48 | Shells & Fins Short Fur + Groomed Mane/Tail Cards | Requires approximation | `R-ENV-06`, `R-BEN-06` | M | Med–High (fillrate) | **P1/P2** | 8–16 instanced shells (LOD-clamped); static seed noise | `U:16 / H:8 / M:Sheen / L:Off` |
| 49 | Separable Screen-Space SSS (SSSS) Skin Blur Pass | Requires approximation | `R-MAT-03` | L | Med–High (+2–3 pass) | **P2** | Single-frame depth-aware blur; **requires dedicated skin-mask/stencil pass** not emitted by stock `EffectComposer` | `U:Opt-in / H:Off / M:Off / L:Off` *(prev: Off)* |
| 50 | Single-Frame Velocity Motion Blur (McGuire TileMax/NeighborMax) | Requires approximation | `R-REN-12` | L | High (+MRT + 2× eval) | **P2** | Needs **dual pose/camera eval** (`t` and `t-shutter/fps`) + custom velocity MRT (~2× CPU eval); zero history frames | `U:Final-only / H:Off / M:Off / L:Off` *(prev: Off)* |
| 51 | Foliage Thin-Translucency Approximation (Barré-Brisebois) | Requires approximation | `R-MAT-05` | S | Negligible | **P1** | Backlit scatter term in `onBeforeCompile` | `U:On / H:On / M:On / L:Off` |
| 52 | CC0 Base Human GLB (`hm08`/Anny topology) + ARKit-52 + Macro Morphs | Requires external tools | `R-CHR-03..05`, `R-FAC-01` | M | Low–Med (13–22k tri) | **P0** | Offline Blender bake → `EXT_meshopt_compression` `.glb` | `U:LOD0 / H:LOD0-1 / M:LOD1-2 / L:LOD2-3` |
| 53 | Conformed GLB Garment Layers & Morph Transfer | Requires external tools | `R-CHR-11` | L | Low–Med | **P1** | Offline shape-key transfer + `bodyMaskRegions` cull | `U:On / H:On / M:On / L:Lite` |
| 54 | KTX2 / Basis Universal Texture Packs (`UASTC` Normal, `ETC1S` Albedo/ORM) | Requires external tools | `R-MAT-08..09` | M | Massive VRAM win | **P1** | Offline `toktx` / `@gltf-transform/cli`; self-hosted WASM | `U:2048 / H:1024 / M:512 / L:256` |
| 55 | Curated CC0 Asset GLBs (Poly Haven / ambientCG / Smithsonian / Quaternius) | Requires external tools | `R-ENV-12` | M | Low–Med (budgeted) | **P0** | Self-hosted `GLTFLoader` + `MeshoptDecoder` / local Draco | `U:On / H:On / M:LOD / L:Proxy` |
| 56 | Offline Audio-to-Face / Live Link ARKit-52 JSON Import | Requires external tools | `R-FAC-02` | M | Low (JSON curve) | **P2** | Pre-baked keyframes sampled at `frame/fps` (no runtime ML) | `U:On / H:On / M:On / L:On` |
| 57 | Subdivision Limit Surfaces (Offline Catmull-Clark / OpenSubdiv) | Requires external tools | `R-BEN-04` | M | Low (init only) | **P1** | Run offline in Blender; ship clean subdivided LOD0 | `U:LOD0 / H:LOD0 / M:Off / L:Off` |
| 58 | Temporal AA / Temporal Denoise / SVGF (`TAA`, `DLSS`) | Currently infeasible | — | XL | N/A | **P3** | **Forbidden:** needs prior frame buffer; breaks Remotion | `Off across all tiers` |
| 59 | Full Path Tracing / Spectral Caustics (`three-gpu-pathtracer`) | Currently infeasible | — | XL | Extreme (64–512 spp) | **P3** | Violates 1–3 s/frame headless worker budget | `Off (offline plate only)` |
| 60 | WebGPU + TSL Compute Froxels / GPU Scatter | Currently infeasible | — | XL | CPU fallback risk | **P3** | Headless Chromium CI lacks reliable hardware WebGPU | `Deferred V6.x+` |
| 61 | Coupled Fluid / Hair / Cloth Two-Way Sim & FEM Muscle (Ziva/Wētā) | Currently infeasible | — | XL | Extreme | **P3** | Needs multi-frame history & massive CPU/WASM runtime | `Off` |
| 62 | ML Deformer / Runtime Neural Inference (`MediaPipe`/`ONNX`) | Currently infeasible | — | XL | Very High + nondet | **P3** | Large models + non-deterministic GPU execution | `Off` |
| 63 | Raw Mocap Motion Matching (Clavet 2016 multi-GB corpus) | Currently infeasible | — | XL | High RAM/asset | **P3** | No MIT corpus; Mixamo redistribution banned | `Off (use #39)` |
| 64 | `SSRPass` (Screen-Space Reflections) on 9:16 Scenes | Poor perf-to-quality ratio | — | M | High | **P3** | Frequent disocclusion holes in vertical framing | `U:Opt-in only / H-L:Off` |
| 65 | Legacy `SSAOPass` / `SAOPass` | Poor perf-to-quality ratio | — | S | Med | **P3** | Halo/banding artifacts superseded by `GTAOPass` | `Avoid all tiers` |
| 66 | Direct Delta Mush (`DDM`) Skinning | Poor perf-to-quality ratio | — | XL | High (RAM + ALU) | **P3** | Covariance storage too heavy vs DQS + 16 RBF morphs | `Avoid all tiers` |
| 67 | Pure SDF / Metaball Marching-Cubes Human Body | Poor perf-to-quality ratio | — | L | High CPU + bad topo | **Reject** | Breaks edge loops, UVs, and facial rigging | `Avoid all tiers` |
| 68 | Rigid-Body WASM Physics (`rapier3d` / `ammo.js` / `cannon-es`) | Poor perf-to-quality ratio | — | L | WASM bloat | **Reject** | Mutable world state breaks arbitrary seeks & determinism | `Avoid all tiers` |
| 69 | `pmndrs/postprocessing` + `@react-three/postprocessing` (for V6.0) | Poor perf-to-quality ratio | — | M | Peer-dep risk | **Avoid** | zlib notice + R3F9 coupling vs bundled `three/examples/jsm` | `Re-eval V6.x if fillrate bottleneck` |

---

## 2. Directly Implementable (Zero New Runtime Dependencies)

All 30 items (`#1–#8, #10–#31`) build directly on **`three ^0.174.0`** (including bundled `examples/jsm`), TypeScript, and the existing V5 deterministic kernel (*note: `#9 GTAOPass` moved to §3 due to required deterministic wrapper fixes*):

- **Core Rendering & Optics:** Linear HDR `EffectComposer` (dedicated MSAA scene RT resolving to non-MSAA `HalfFloatType` ping-pong buffers) + `OutputPass` (`AgX`/`Neutral`/`ACESFilmic`), procedural `PMREMGenerator` IBL (`RoomEnvironment`/`Sky`), in-canvas linear CDL/WB/`tintMagentaGreen`/LUT grading, post-tonemap LDR `SMAAPass` / `ShaderPass(FXAAShader)`, `CSM` (via `ShaderPatchPipeline`), `UnrealBloomPass`, roughness-aware planar reflections (with custom separable blur/mip shader), and hero-only `transmission`.
- **Characters, Faces & Animation:** Exact-sum ANSUR II proportions, `humanoid-v6` skeleton + swing-twist bones, seeded asymmetry, pure TS ARKit-52 FACS solver (17 emotions, unquantized), JALI JA/LI lip-sync, deterministic stochastic blinking & main-sequence saccades/VOR, eyelid–eyeball tracking + tearline, world-space foot-lock pinning, arc-length root motion, Bollo quintic inertialization, bounded Verlet spring bones, stepped variable cadence (`ones`/`twos`/`threes`), Disney 12-principle overrides, and object-local hand sockets.
- **Cinematography, Worlds, Architecture & QA:** `1/f` pink-noise handheld spectra, sensor/lens FOV math, Key:Fill stop ratios & EV continuity audit, biplanar terrain splatting + `textureNoTile`, two-tier hierarchical vertex wind, rule-based scatter + `BatchedMesh`/`LOD`, Ackermann curved vehicle kinematics, full `ProjectConfig` decoupling + subpath exports + compat barrel, GPU disposal audit, VRAM telemetry, and lossless dual-metric visual regression (`devDependencies`: `pngjs`, `pixelmatch`, `ssim.js`, optional `odiff-bin`).

---

## 3. Requires Approximation

Items `#9, #32–#51` deliver film-inspired perceptual quality within WebGL2's single-frame deterministic budget by substituting principled approximations for offline algorithms:

- **Skin, Hair, Eyes & Micro-Surface:** Penner pre-integrated `(N·L, curvature)` LUT (precomputed vertex curvature attrs; replaces Monte Carlo BSSRDF), optional single-frame SSSS (`ultra` opt-in; requires custom skin-mask/stencil pass), Snell view-ray parallax cornea/iris shader (replaces raytraced eye refraction/caustics), Kajiya-Kay/Marschner dual-lobe hair cards with opaque `alphaTest` core, AU-driven wrinkle normal blending (replaces mesh skin-tension FEM), Barré-Brisebois backlit foliage translucency, and ORM+Height curvature/AO weathering with RNM triplanar.
- **Deformation & Physics:** DQS via `onBeforeCompile` (`ShaderPatchPipeline`) + depth parity, ≤24 sparse CPU RBF pose-space correctives (replaces neural ML deformers), bounded XPBD cloth (≤12×12 verts, 2–4 substeps, 0.5 s pre-roll or shot-baked in `final`), landmark-driven procedural body loft fallback, phase-indexed procedural pose matching (8 candidates, replaces mocap motion matching), and analytic quadruped scapula/avian wing-fold feather cards.
- **Lighting, Optics, Fur & NPR:** **`DeterministicGTAOPass`** wrapper (`#9`, seeded noise texture replacing `SimplexNoise`/`Math.random()`, transparent-mesh filter, avoids external `setGBuffer` crash, `OUTPUT.Off` ambient-only composite), deterministic rotated-Poisson PCSS shadows, half-res thin-lens CoC bokeh DoF, height-exponential aerial perspective + depth-softened god rays (no compute froxels), single-frame McGuire velocity motion blur (`final`/`ultra` opt-in; requires dual pose/camera eval + velocity MRT), shells & fins short fur (LOD-clamped `0..16`), Toric-inspired NDC composition assist, and single-frame Sobel/Kuwahara/halftone NPR passes.

---

## 4. Requires External Tools (Offline Pipeline Only — Not Runtime)

Items `#52–#57` run offline during authoring/asset-baking; runtime loading remains 100% self-hosted, offline-safe (`delayRender()`/`staticFile()`), and deterministic:

- **CC0 Human Base Mesh (`#52`) & Conformed Garments (`#53`):** Blender + **MPFB2 / MakeHuman** (CC0 1.0 output) or **Naver Anny** (Apache-2.0 code / CC0 assets) to author clean `hm08` quad topology, ARKit-52 facial blendshapes, macro/ethnic morphs, and garment shape-key transfers, exported via `EXT_meshopt_compression`.
- **Offline Texture Compression (`#54`):** Khronos `toktx` / KTX-Software (Apache-2.0) or `@gltf-transform/cli` (MIT) to pack `.ktx2` (`UASTC` mandatory for normals, `ETC1S` for albedo/ORM). Zero-CDN procedural fallback stays active when packs are absent.
- **Curated CC0 World Assets (`#55`):** Poly Haven, ambientCG, Smithsonian Open Access, Quaternius/Kenney (all CC0 1.0) compressed offline and loaded with bundled `MeshoptDecoder` / self-hosted `DRACOLoader`.
- **Optional Audio-to-Face JSON (`#56`) & Offline Subdivision (`#57`):** External facial-capture exports baked to ARKit-52 JSON keyframes; Catmull-Clark subdivision baked in Blender into LOD0 meshes.

---

## 5. Currently Infeasible

Items `#58–#63` violate Engine3D V6's core constraints (WebGL2 headless Chromium, parallel-worker per-frame determinism, zero-bloat MIT commercial license) and **must not** be attempted in V6.0:

- **Temporal AA / Temporal Denoise / SVGF (`#58`):** Requires prior-frame history buffers and breaks independent worker rendering (`remotion still --frame=N`).
- **Real-Time Path Tracing / Spectral Caustics (`#59`):** Too slow in ANGLE/SwiftShader for practical 60–120 s episode renders.
- **WebGPU + TSL Compute Froxels (`#60`):** Track for **V6.x+ experimental** once headless Chromium CI ships stable hardware WebGPU.
- **Two-Way Coupled Fluid/Hair/Cloth & FEM Muscle (`#61`), Runtime ML/Neural Deformers (`#62`), Raw Mocap Motion Matching (`#63`):** Blocked by frame-history coupling, WASM/model bloat, non-determinism, and MIT-incompatible licenses (**SMPL/FLAME**, **Mixamo** redistribution strictly prohibited).

---

## 6. Poor Performance-to-Quality Ratio

Items `#64–#69` are technically possible in JS/WebGL2 but deliver worse quality-per-millisecond or higher maintenance/license cost than preferred alternatives:

- **`SSRPass` (`#64`):** High cost and frequent disocclusion holes in vertical `9:16` framing; prefer PMREM IBL + roughness-aware planar reflections.
- **Legacy `SSAOPass` / `SAOPass` (`#65`):** Haloing and banding superseded by bundled `GTAOPass`.
- **Direct Delta Mush (`#66`):** Covariance matrix RAM/ALU cost outweighs gain versus DQS + 16–24 sparse RBF correctives.
- **Pure SDF Marching-Cubes Humans (`#67`):** CPU overhead plus poor animation edge loops and broken UVs.
- **WASM Rigid-Body Engines (`#68`: `rapier3d`/`ammo.js`/`cannon-es`):** Mutable world state breaks frame seeks and duplicates the pure-TS `deterministicKernel.ts`.
- **`pmndrs/postprocessing` stack (`#69`):** Adds zlib notice & R3F 9 peer-version coupling across mirrored BTD packages while bundled `three/examples/jsm` covers all V6.0 passes. Re-evaluate only if V6.x profiling proves fill-rate bottlenecks on headless Chromium.
