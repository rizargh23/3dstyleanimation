# Engine3D V6 Stage 0 Findings — Rendering & Graphics Architecture

- **Role:** Rendering & Graphics Architect (read-only research)
- **Target:** `3dstyleanimation` v6.0 (universal MIT engine; backward-compat mirror `@before-the-dawn/engine-3d`)
- **Stack baseline:** `three ^0.174` (WebGL2), `@react-three/fiber 9`, `@remotion/three` + `remotion ^4.0.286`, React 19, TS 5.7
- **Requirement prefix:** `R-REN-NN`

---

## 1. Domain Summary

- **Decision — Refactor, do not replace:** Keep `@remotion/three` WebGL2 + `three ^0.174` as the V6 primary backend. Replace the display-referred CSS overlay chain with an in-canvas linear-HDR `EffectComposer` pipeline using `three/examples/jsm` (`three/addons/`) passes — **zero new runtime dependencies**.
- **Deterministic single-frame rule:** Headless Chromium renders each Remotion frame independently (`--gl=angle`, possibly parallel workers). Every pass must be a pure function of `useCurrentFrame()`: no `useFrame()`, no `Math.random()`, no cross-frame TAA/history accumulation, no temporal denoiser.
- **Biggest visual leap per ms:** Adding **procedural HDR IBL via `PMREMGenerator`** + **linear-HDR `HalfFloatType` composer** + **`AgXToneMapping` (with `NeutralToneMapping`/`ACESFilmicToneMapping` selectable)** + **style-driven material switching** (`MeshPhysicalMaterial` for ECR/Realism vs toon shader for Graphic/Anime) eliminates V5's flat plastic look without heavy ray tracing.
- **Anti-aliasing without TAA:** Use WebGL2 hardware MSAA render targets (`samples: 4` on `high`/`ultra`) followed by single-frame `SMAAPass` for specular/shader/alpha edges (and `FXAAPass` only on `low`), with optional `2x` SSAA strictly for `final`/`ultra` still or hero exports.
- **Shadows & depth cues:** Upgrade single `±12` ortho shadow map to `CSM` (3 cascades, `medium+`) or PCSS-style rotated Poisson penumbra shader (`high`/`ultra`), paired with `GTAOPass` (spatial-only denoise, no temporal filter) and analytical ground contact shadows.
- **WebGPU/TSL status:** Defer `WebGPURenderer` + TSL to a **future experimental tier (V6.x+)**. Headless Chromium under Remotion lacks guaranteed hardware WebGPU and falls back to SwiftShader/ANGLE, making WebGL2 the only reliable production path today.

---

## 2. Current V5 Gap (File Evidence)

| Area | File & Lines | Evidence in V5 | Impact |
|---|---|---|---|
| **Lighting & IBL** | `src/engine/core/LightingRig.tsx:255-351` | `hemisphereLight` + 3 directionals, `fogExp2`, `StylizedSkyDome`, `gl.toneMapping = THREE.ACESFilmicToneMapping` (L273). Zero `scene.environment`, zero `PMREMGenerator`, zero AO, zero CSM. | No indirect sky/ground specular reflections; metals/skin/clearcoat look dead and ungrounded. |
| **Sky Dome (LDR)** | `src/engine/core/LightingRig.tsx:104-232` | `SphereGeometry(86, 32, 20)` procedural cel-cloud shader outputs LDR colors only; never baked into an HDR environment map. | Sky gradients do not drive PBR lighting or reflections; atmospheric perspective is static `fogExp2`. |
| **Shadows** | `src/engine/core/LightingRig.tsx:270,311-326` | Single shadow-casting directional (`1024`/`2048`), fixed ortho frustum `±12`, `near=1, far=42`, `shadow-bias=-0.0004`, `shadow-normalBias=0.045`. | Wasted texels on wide shots, blocky shadows on close-ups, uniform blur (no contact-hardening penumbra). |
| **Materials (Toon lock-in)** | `src/engine/core/materials.tsx:92-108,275-326,334-460` | 3-band `NearestFilter` toon `DataTexture` (`[102,184,252]`), `MeshToonMaterial` with stepped Fresnel rim (`smoothstep(0.4, 0.54, btdRimRaw)`), inverted-hull `BackSide` outline, disc `MeshBasicMaterial` contact shadow (L219-235). | Visual ceiling capped at cel-shaded look; outlines & stepped ramps clash with ECR/realism; disc shadows float on uneven terrain. |
| **Unwired Post-Processing** | `src/engine/core/webglPostPass.ts:91-326` | Contains standalone `createSelectiveBloomExtractMaterial`, `createSeparableBlurMaterial`, `createDepthOfFieldMaterial` (9-tap naive `abs(depth - focusDist) / (aperture*2)`), `createCinematicGradeMaterial` (hardcoded `acesFilm`, no sRGB output/dither). Unused in `StoryboardRunner.tsx:1-240`. | Real linear-HDR bloom, CoC DoF, and grading are dead code; `StoryboardRunner` relies on `FinishingLayer` (unverified beyond L240). |
| **Display-Referred Grading** | `src/overlays/layout/CinematicGradingLayer.tsx:222-283` | Uses 2D CSS `<AbsoluteFill>` `backdropFilter` (`brightness`/`contrast`/`saturate`/`sepia`/`hue-rotate`), `mixBlendMode: 'soft-light'|'screen'`, radial CSS blur mask for fake DoF (L259-270), and static radial gradient for fake bloom (L273-281). | Post-tonemap sRGB grading clips highlights, bends hue, ignores scene depth for DoF, and fakes bloom irrespective of pixel luminance. |
| **Quality Profiles** | `src/engine/core/qualityProfiles.ts:4-135` | `QUALITY_PROFILES` only toggles shadow size (`512..2048`), planar reflection scale (`0..0.65`), instancing, LOD, particles, blur taps. No AA mode, tone mapping, AO, HDR buffer, DoF/motion blur quality, or `preview` vs `final` profile split. | Cannot express ECR vs Stylized vs Preview vs Cinema budgets cleanly or measure pass-level regressions. |
| **Planar Reflections** | `src/engine/core/PlanarReflectionFloor.tsx:53-68,181-288` | Good deterministic `useLayoutEffect` mirrored-camera + oblique near-plane clip (Lengyel) in `HalfFloatType` RT, but lacks MSAA `samples`, roughness-mip blur, and composer tone-mapping coordination. | Reflections appear mirror-sharp regardless of wetness/roughness; risk of double tone-mapping if `gl.toneMapping` stays active with `OutputPass`. |
| **Volumetrics & Halos** | `src/engine/core/VolumetricGodRays.tsx:26-213` | 4–7 additive `CylinderGeometry` shafts with Fresnel fade (no depth-buffer soft clipping, no shadow masking) + sprite `EmissiveBloomHalo`. | Hard geometric intersections against walls/floors; glow ignores scene HDR radiance. |

*(Note: `<ThreeCanvas>` constructor flags in `src/scenes/StoryboardRunner.tsx` sit beyond line 240 and were not read — marked `(unverified beyond line 240)`.)*

---

## 3. Technique Evaluation Table

| Technique | Origin (production/paper, year, URL) | Problem solved | Principle | Why it looks better | Category | Practical Three.js r174 approach | Cost | Perf impact | Priority |
|---|---|---|---|---|---|---|---|---|---|
| **Procedural HDR IBL + PMREM** | Karis, *Real Shading in UE4*, SIGGRAPH 2013 (`http://blog.selfshadow.com/publications/s2013-shading-course/karis/s2013_pbs_epic_notes_v2.pdf`) | Dead/flat indirect lighting & specular reflections without external HDRIs | Split-sum approximation: prefilter env cubemap into roughness mips + BRDF LUT | Metals, eyes, skin, wet stone catch sky/horizon color & softbox gradients naturally | Direct | `THREE.PMREMGenerator.fromScene(envScene)` baking procedural sky dome + soft studio panels (`RoomEnvironment` in `three/addons/environments/RoomEnvironment.js` for studio/fallback) cached per theme+preset; zero I/O, deterministic | M | Low (baked once per scene/shot change) | **P0** |
| **Linear HDR Render Pipeline (`EffectComposer` + `OutputPass`)** | Three.js r174 Post-Processing (`https://threejs.org/docs/#examples/en/postprocessing/OutputPass`) | Post-tonemap CSS overlays clip HDR & break color science | Render scene into `HalfFloatType` RGBA RT; run bloom/DoF/grade in linear scene-referred space; apply tone map + sRGB once at end | Preserves HDR emissives/highlights, removes double-tonemapping & banding | Direct | `EffectComposer` with `HalfFloatType` RT + `RenderPass` + effects + `OutputPass`; set `gl.toneMapping = THREE.NoToneMapping` when composer owns output | M | Med (1–2 full-res RT passes) | **P0** |
| **AgX & Khronos PBR Neutral Tone Mapping** | Sobotka `AgX` (`https://github.com/sobotka/AgX`); Khronos `PBR Neutral` 2024 (`https://github.com/KhronosGroup/ToneMapping`) | ACES Filmic skews bright skin/yellows/oranges ("Notorious Six") | Inset/log compression (`AgX`) or linear-to-toe fidelity (`Neutral`) replacing harsh channel clipping | Skin tones, sky highlights, and saturated fire/neon retain natural hue & roll-off | Direct | Built-in `THREE.AgXToneMapping` (default for ECR/Cinematic), `THREE.NeutralToneMapping` (Stylized/Tech/Product), `THREE.ACESFilmicToneMapping` (legacy/compat) via `OutputPass` | S | Negligible | **P0** |
| **In-Canvas Linear Color Grading (CDL + 3D LUT / Look)** | Blender OCIO / AgX Look (`https://github.com/EaryChow/AgX`); upgrade existing `webglPostPass.ts` | CSS `backdropFilter` bends sRGB & ignores HDR luminance | Apply exposure, WB (linear LMS/matrix), ASC-CDL slope/offset/power (Lift/Gamma/Gain), sat, optional vignette + blue-noise dither inside linear/AgX-pre-output shader | Consistent filmic contrast, zero sRGB posterization, deterministic per-frame parity | Direct | Wire upgraded `ColorGradePass` (from `webglPostPass.ts`) before `OutputPass`; remove CSS `backdropFilter` color pass in canvas mode; keep CSS fallback only for `low`/legacy | S | Low (1 fullscreen pass, mergeable with bloom composite) | **P0** |
| **Physically-Based Materials (`MeshPhysicalMaterial`)** | Burley, *Physically Based Shading at Disney*, SIGGRAPH 2012 (`https://threejs.org/docs/#api/en/materials/MeshPhysicalMaterial`) | Uniform toon plastic across skin, wool, silk, glass, hair, metal | Energy-conserving GGX + sheen (velvet/fabric), clearcoat (wet/eyes/lacquer), anisotropy (brushed metal/hair), transmission+IOR+dispersion (glass), iridescence (oil/silk) | Material separation sells realism even under simple lighting | Direct | Style-driven material factory (`styleProfile` selects `MeshPhysicalMaterial` vs `MeshToonMaterial` + outline); guard `transmission` (extra pass) to hero props on `medium+` | M | Med (transmission adds 1 scene pass) | **P0** |
| **MSAA Render Target + Single-Frame SMAA** | Jimenez et al., *SMAA*, 2012 (`https://www.iryoku.com/smaa/` — `(unverified URL path)`) | `EffectComposer` disables canvas AA; TAA prohibited across independent frames | WebGL2 multisampled `HalfFloatType` RT (`samples: 4`) resolves geometry edges; `SMAAPass` cleans specular/alpha/shader aliasing in 1 frame | Clean silhouettes & hair/wire lines with zero temporal ghosting | Direct | `new WebGLRenderTarget(w, h, { type: HalfFloatType, samples: 4 })` + optional `SMAAPass` (`three/addons/postprocessing/SMAAPass.js`); `FXAAPass` on `low`; `2x` SSAA for `ultra`/`final` option | S | Low–Med | **P0** |
| **Dual-Filter Mip-Pyramid Selective Bloom** | Jimenez, *Call of Duty: AW*, SIGGRAPH 2014 (`https://www.iryoku.com/next-generation-post-processing-in-call-of-duty-advanced-warfare/`) | CSS radial gradient bloom is fake; single 9-tap blur aliases | Bright-pass soft-knee threshold → progressive downsample mip chain → tent upsample accumulate | Soft, cinematic wide halation around sunlit rims, fires, and practicals without boxy artifacts | Direct | `UnrealBloomPass` (`three/addons/postprocessing/UnrealBloomPass.js`) tuned with `threshold >= 1.0` in HDR (or custom 5-mip dual-Kawase pass replacing `createSeparableBlurMaterial`) | S | Low–Med (half-res chain) | **P1** |
| **GTAO (Spatial-Only, Deterministic)** | Jimenez et al., *Practical Real-Time Strategies for Accurate Indirect Occlusion*, SIGGRAPH 2016 (`https://www.activision.com/cdn/research/Practical_Real_Time_Strategies_for_Accurate_Indirect_Occlusion_NEW.pdf` — redirect via search) | Flat contact areas between feet/walls/creases/garments | Horizon-based hemisphere AO matching ray-traced reference + multi-bounce albedo approximation + bilateral spatial denoise | Grounds characters, deepens facial folds & architecture recesses | Direct | `GTAOPass` (`three/addons/postprocessing/GTAOPass.js`) at half-res with spatial Poisson denoise ONLY (`pdRadius`, deterministic fixed seed per pixel hash, zero frame jitter) | M | Med–High | **P1** |
| **Cascaded Shadow Maps (CSM)** | Three.js `CSM` addon (`https://threejs.org/docs/#examples/en/csm/CSM`) | Single `±12` ortho shadow map wastes texels on exterior/wide shots | Splits camera frustum into 2–4 cascades; nearest cascade concentrates texels around hero | Crisp facial/cloth self-shadows up close + clean architectural shadows far away | Direct | `CSM` from `three/addons/csm/CSM.js` (3 cascades `high`/`ultra`, 2 cascades `medium`, disabled indoors where tight single frustum wins) | M | Med (2–3x shadow passes) | **P1** |
| **PCSS Contact-Hardening Soft Shadows** | Fernando, *PCSS*, NVIDIA 2005 (`https://developer.download.nvidia.com/shaderlibrary/docs/shadow_PCSS.pdf` — via NVIDIA ref) | `PCFSoftShadowMap` has constant blur regardless of blocker distance | 3-step: blocker search → similar-triangle penumbra width → variable-radius rotated Poisson PCF | Sharp contact shadows at feet/hands, soft sunlit penumbra higher up | Approximation | Custom GLSL patch on shadow chunk via `onBeforeCompile` (deterministic pixel-coordinate Poisson rotation, zero time jitter). Fallback: `PCFSoftShadowMap` / `VSMShadowMap` (`medium`) — note VSM light-bleed risk | M | Med–High | **P1** |
| **Physical CoC Depth of Field** | Thin-lens optics (`CoC = f^2 * |d - d_f| / (N * d * (d_f - f))`); Three.js `BokehPass` | CSS radial blur ignores actual 3D depth; V5 shader omits focal length/sensor | Compute signed physical Circle of Confusion from `focalLengthMm`, `fStop`, `sensorWidthMm`, `focusDist`; scatter/gather bokeh disk with foreground bleed guard | Authentic lens separation matched to `CameraDirector` 35mm focal length | Approximation | Custom 2-pass physical CoC + hexagonal/disk gather shader (half-res CoC + tiled foreground dilation, replacing naive `webglPostPass.ts:156`) | M | Med–High (half-res) | **P1** |
| **Analytical Atmospheric Sky (Preetham/Hosek-Wilkie)** | Three.js `Sky.js` (`https://threejs.org/docs/#examples/en/objects/Sky`) | V5 `StylizedSkyDome` gradient is disconnected from sun elevation & Rayleigh/Mie | Analytical Rayleigh (air) + Mie (aerosol) scattering from sun direction + turbidity; feeds `PMREMGenerator` directly | Realistic golden-hour/dawn/noon skies matching horizon haze automatically | Approximation | `Sky` (`three/addons/objects/Sky.js`) for ECR/Photorealistic/Cinematic; keep enhanced `StylizedSkyDome` for Stylized/Anime/Graphic profiles | S | Low (1 dome + baked IBL) | **P1** |
| **Soft Depth-Aware Volumetrics & Aerial Perspective** | Wronski, *Volumetric Fog*, SIGGRAPH 2014 (`https://bartwronski.com/publications/`) | Hard cone intersections in `VolumetricGodRays.tsx`; flat `fogExp2` | Height-exponential aerial perspective + Mie forward-scattering in shader; depth-softened light shafts (`smoothstep` vs linear scene depth) | Sun shafts fade cleanly into walls/floor; distant ridges desaturate with warm/cool haze | Approximation (no WebGL2 compute froxels) | Patch material fog chunk for height+Mie aerial perspective + add depth-texture soft fade to `VolumetricGodRays`. Full 3D froxel compute grid = WebGPU tier only | M | Low–Med | **P2** |
| **Single-Frame Velocity Motion Blur** | McGuire et al., *Plausible Motion Blur*, I3D 2012 (`https://casual-effects.com/research/McGuire2012Blur/index.html`) | Fast pans/action shots look strobe-sharp at 30fps without temporal smear | Compute deterministic analytic camera + per-object velocity (`frame` vs `frame - 0.5/fps`) into RG16F buffer → TileMax/NeighborMax → Z-aware gather | Subtle 180° shutter cinema blur in a single independent frame (zero history frames) | Approximation | Custom `VelocityPass` + TileMax/NeighborMax (`final`/`ultra` opt-in). Shutter angle `180°` derived strictly from `t` vs `t - dt` pure evaluation | L | High (extra geometry/velocity pass) | **P2** |
| **Roughness-Aware Planar Reflections** | Lengyel oblique clip (already in `PlanarReflectionFloor.tsx`) + dual blur | Mirror-sharp reflections on damp cobblestone look synthetic | Pre-blur planar RT into 2–3 roughness mip levels + sample by puddle/roughness mask; respect composer HDR buffer | Wet floors reflect blurry diffuse skies & crisp highlights inside puddles | Direct | Extend `PlanarReflectionFloor.tsx` with 2-level separable blur + `toneMapped: false` HDR output feeding composer | M | Med | **P2** |
| **Screen-Space Reflections (SSR)** | Three.js `SSRPass` (`three/addons/postprocessing/SSRPass.js`) | Non-planar wet/metallic props miss local inter-reflections | Raymarch screen depth buffer along reflection vector | Adds local bounce on wet armor/floors/water | Approximation | Optional `ultra`/`final` only; prone to disocclusion holes in 9:16 portrait framing — prefer PMREM + planar floor | M | High | **P3** |
| **SSAO / SAO (Legacy)** | Three.js `SSAOPass` / `SAOPass` | Superseded by GTAO | Older heuristic normal/depth occlusion | Halos and dark-banding artifacts worse than GTAO | Poor perf-quality ratio | **Avoid** — use `GTAOPass` instead | S | Med | **P3** |
| **Temporal AA / Temporal Denoise (TAA / SVGF)** | Classic real-time engines | Needs prior frame history buffer + motion reprojection | Accumulates samples across sequential frames | Smooths subpixel shimmer in interactive apps | Infeasible (under parallel Remotion) | **Forbidden** across frames; only intra-frame multi-sample (`samples: 4` / `2x` SSAA) is deterministic | XL | N/A | **P3** |
| **WebGPU + TSL Compute Froxels / Path Tracing** | Three.js `WebGPURenderer` (`https://threejs.org/docs/#api/en/renderers/webgpu/WebGPURenderer`) | Compute shaders & modern node shading | Native WebGPU with WebGL2/TSL fallback | Unlocks real froxel volumetrics & GPU particle sims | Infeasible (for V6.0 headless Remotion prod) | Track as **V6.x+ future experimental backend**; Chrome headless SwiftShader lacks production GPU WebGPU parity today | XL | High CPU fallback risk | **P3** |
| **Offline Path Tracing (Cycles/USD)** | Disney/Pixar/Blender Cycles | True global illumination, caustics, multi-scatter SSS | Monte Carlo path tracing | Gold-standard realism | External tool | Out of scope for pure procedural Remotion pipeline; optional future plate/HDRI bakery only | XL | Offline | **P3** |

---

## 4. Engineering Requirements (`R-REN-NN`)

All requirements must pass deterministically under `remotion still` / parallel Chromium workers with identical pixel hash across repeated renders of frame `N`.

1. **`R-REN-01` — Linear HDR Composer Architecture:** Replace ad-hoc direct canvas rendering with a centralized `RenderPipeline` module wrapping `EffectComposer` (`three/addons/postprocessing/EffectComposer.js`) backed by a `THREE.HalfFloatType` `WebGLRenderTarget` and terminating in `OutputPass`. When composer is active, set `gl.toneMapping = THREE.NoToneMapping` and verify zero double-tone-mapping.
   - *Acceptance:* Unit test verifies `OutputPass` is always last pass, `HalfFloatType` RT is allocated when WebGL2 is present, and re-rendering frame `N` yields byte-identical buffer checksum.
2. **`R-REN-02` — Tone Mapping Profiles:** Expose selectable `toneMapping: 'agx' | 'neutral' | 'aces-filmic'` defaulting to `'agx'` for `ECR`, `Cinematic Realism`, and `Photorealistic`; `'neutral'` for `Stylized Realism` / `Minimalist`; `'aces-filmic'` for V5 backward compatibility.
   - *Acceptance:* Switching profile updates `gl.toneMapping` / `OutputPass` shader defines cleanly; white/yellow saturated emissive (`rgb = [4, 3, 0.2]`) under `agx` compresses without clipping to pure flat yellow or magenta shift.
3. **`R-REN-03` — Procedural HDR IBL Cache (`PMREMGenerator`):** Build `IBLFactory` baking an HDR equirect/scene cubemap via `THREE.PMREMGenerator.fromScene()` from the active sky model (`Sky` or `StylizedSkyDome`) plus optional studio fill cards (`RoomEnvironment` mode). Cache strictly by deterministic key (`theme + preset + skyTurbidity + sunElevation + styleId`). Dispose safely on teardown.
   - *Acceptance:* Every `MeshPhysicalMaterial` receives `scene.environment` without any external `.hdr` network fetch; metallic sphere (`metalness=1, roughness=0.15`) reflects sky horizon gradient in preview sheet.
4. **`R-REN-04` — In-Canvas Linear Color Grading Pass (Retire CSS Grading):** Promote and upgrade `src/engine/core/webglPostPass.ts` into a real composer `ShaderPass` executing Exposure → White Balance → Lift/Gamma/Gain (ASC-CDL) → Contrast → Saturation → Optional 1D/3D LUT + Vignette + Blue-Noise Dither (seeded by pixel XY, never time/random). Remove CSS `backdropFilter` grading/DoF/bloom from `CinematicGradingLayer` whenever in-canvas pipeline is enabled (keep legacy flag for V5 episodes).
   - *Acceptance:* `CinematicGradingLayer` returns `null` when `renderPipeline.gradingInCanvas === true`; grading parity test verifies zero `backdropFilter` DOM elements on V6 ECR compositions.
5. **`R-REN-05` — Deterministic Anti-Aliasing (No Temporal AA):** Support `aaMode: 'none' | 'fxaa' | 'smaa' | 'msaa4' | 'msaa4+smaa' | 'ssaa2'`. WebGL2 MSAA `samples: 4` on `HalfFloatType` target + `SMAAPass` is default for `high`/`ultra`. Strictly prohibit any frame-history buffer or temporal jitter.
   - *Acceptance:* Static test greps pipeline for `prevTexture`/`historyTarget`/`useFrame`/`Math.random` (0 hits); diagonal edge alias inspection in still QA passes cleanly at 1080×1920.
6. **`R-REN-06` — Spatial-Only GTAO:** Wire `GTAOPass` at configurable scale (`0.5` on `high`, `1.0` on `ultra`, disabled on `low`/`medium`). Configure spatial Poisson denoise ONLY with deterministic screen-space hash (zero temporal frame index). Disable on `Graphic/Comic` and `Minimalist` styles.
   - *Acceptance:* A/B still diff confirms contact darkening in floor/wall/garment creases; zero frame-to-frame noise boil on static camera across frames `N` and `N+1`.
7. **`R-REN-07` — Shadow System Upgrade (CSM + PCSS/Soft PCF + Contact Shadows):** Support `shadowMode: 'pcf-soft' | 'vsm' | 'pcss' | 'csm-pcf' | 'csm-pcss'`. Enforce deterministic rotated Poisson kernel keyed to `(gl_FragCoord.xy)`. Upgrade character/prop ground contact shadows to ray/terrain-height-projected decals or AO so they hug uneven slopes instead of floating at fixed `y = 0.018`.
   - *Acceptance:* Exterior shots with `csm-*` show crisp shadows at 1–4m and valid coverage to 40m+; `pcss` exhibits narrower penumbra at foot contact vs head shadow on ground plane.
8. **`R-REN-08` — True HDR Selective Bloom (Mip-Pyramid):** Replace `EmissiveBloomHalo` reliance & fake radial CSS sheen with `UnrealBloomPass` (or custom 5-level dual-Kawase pass) fed strictly by HDR linear values above `threshold >= 1.0`. Preserve `EmissiveBloomHalo` only as an opt-in stylized/low-tier fallback.
   - *Acceptance:* Only pixels with HDR luminance > `threshold` bloom (e.g., practical flame/sun rim), while matte albedo (`< 0.9`) produces zero halo.
9. **`R-REN-09` — Physical Thin-Lens DoF:** Replace `createDepthOfFieldMaterial` formula with thin-lens CoC computed from `focalLengthMm`, `fStop`, `sensorWidthMm` (36mm full-frame default, synced from `CameraDirector`), and `focusDistance`. Use foreground-aware gather disk at half resolution (`high`/`ultra`).
   - *Acceptance:* Unit test verifies CoC equals `0` at `d == focusDistance`, increases with smaller `fStop` and longer `focalLengthMm`, and matches analytical thin-lens formula within 1%.
10. **`R-REN-10` — Style-Profile-Driven Material & Pipeline Switching:** One `RenderPipeline` drives all 10 V6 style profiles (`photorealistic`, `cinematic-realism`, `ecr`, `stylized-realism`, `feature-animation`, `anime-cinematic`, `painterly`, `graphic-comic`, `fantasy`, `minimalist`) via declarative config presets (switching `toneMapping`, `aoStrength`, `bloom`, `outlineMode`, `materialModel: 'physical' | 'toon' | 'painterly'`). Zero duplicate renderers.
    - *Acceptance:* All 10 style preset IDs resolve cleanly to valid `RenderPipelineConfig` objects in unit tests without runtime errors.
11. **`R-REN-11` — Soft Volumetrics & Height-Aware Aerial Perspective:** Extend `VolumetricGodRays` shader with optional linear depth-buffer soft fade (`smoothstep`) to prevent hard mesh clipping, and extend material/sky fog with optional height-exponential decay + Mie sun-angle forward scatter.
    - *Acceptance:* Volumetric shaft intersecting a flat ground plane displays smooth fade instead of a hard straight seam.
12. **`R-REN-12` — Deterministic Single-Frame Motion Blur (Opt-In `final`/`ultra`):** Provide an optional `VelocityMotionBlurPass` (McGuire 2012 TileMax/NeighborMax approximation) evaluating camera/pose at `t` and `t - shutterFrac / fps` strictly deterministically. Default `false` for `preview`, opt-in for `final`.
    - *Acceptance:* Fast camera pan with `shutterAngleDeg: 180` blurs along screen motion vector identically across independent worker renders; static shot (`delta == 0`) outputs exact pass-through.
13. **`R-REN-13` — Backward Compatibility for 13 BTD V5 Episodes:** Preserve `QUALITY_PROFILES` exports, `LightingRig` props, `CinematicGradingLayer` (when `pipelineMode: 'legacy-v5'`), and `PlanarReflectionFloor` standalone behavior. V5 storyboards without V6 `renderPipeline` config default to `legacy-v5` or opted-in `v6-hdr` seamlessly.
    - *Acceptance:* Existing Vitest suite (69/69) remains green; V5 storyboard fixture renders without schema migration errors.
14. **`R-REN-14` — Renderer Telemetry & Budget Guard:** Extend `collectRendererTelemetry()` to report active `aaMode`, `rtFormat`, `shadowMode`, `passCount`, `iblCacheSize`, `estimatedRtMemoryMB`, and `renderMode ('preview' | 'final')`.
    - *Acceptance:* Telemetry object returns finite non-negative numbers for all fields in Node/Vitest mock and browser runtime.

---

## 5. Proposed Modules, Owned Files & TypeScript Interface Sketch

**New / refactored modules owned by Rendering & Graphics:**
- `src/schema/renderPipeline.ts` — Declarative V6 config schemas, tier table, style defaults.
- `src/engine/rendering/RenderPipeline.tsx` — R3F composer mount (`EffectComposer`, `RenderPass`, `GTAOPass`, `UnrealBloomPass`, `DepthOfFieldPass`, `ColorGradePass`, `SMAAPass`/`FXAAPass`, `OutputPass`), safe resize/disposal, deterministic `useLayoutEffect` frame render.
- `src/engine/rendering/IBLFactory.ts` — Cached `PMREMGenerator` baking procedural `Sky` / `StylizedSkyDome` / `RoomEnvironment` into HDR `scene.environment`.
- `src/engine/rendering/ShadowSystem.tsx` — `CSM` wrapper + PCSS/PCF-Soft/VSM material chunk helper.
- `src/engine/rendering/passes/ColorGradePass.ts` — Promoted linear HDR grading + CDL + LUT + vignette + blue-noise dither.
- `src/engine/rendering/passes/PhysicalDoFPass.ts` — Thin-lens CoC (`focalLengthMm`, `fStop`, `sensorWidthMm`, `focusDist`).
- `src/engine/rendering/passes/VelocityMotionBlurPass.ts` — Opt-in McGuire single-frame TileMax/NeighborMax pass.
- `src/engine/rendering/passes/index.ts` — Export barrel.
- **Modified existing files (Stage 1+):** `src/engine/core/LightingRig.tsx` (attach `IBLFactory` + `ShadowSystem`), `src/engine/core/qualityProfiles.ts` (delegate to `resolveRenderPipelineConfig`), `src/engine/core/PlanarReflectionFloor.tsx` (optional blur + HDR `toneMapped: false`), `src/engine/core/VolumetricGodRays.tsx` (depth-soft fade), `src/overlays/layout/CinematicGradingLayer.tsx` (bypass when `gradingInCanvas`), `src/scenes/StoryboardRunner.tsx` (mount `RenderPipeline`).

```ts
export type RenderTierId = 'ultra' | 'high' | 'medium' | 'low' | 'adaptive';
export type RenderMode = 'preview' | 'final';
export type ToneMappingMode = 'agx' | 'neutral' | 'aces-filmic';
export type AntiAliasingMode = 'none' | 'fxaa' | 'smaa' | 'msaa4' | 'msaa4+smaa' | 'ssaa2';
export type ShadowTechnique = 'none' | 'pcf-soft' | 'vsm' | 'pcss' | 'csm-pcf' | 'csm-pcss';
export type StyleProfileId =
  | 'photorealistic' | 'cinematic-realism' | 'ecr' | 'stylized-realism'
  | 'feature-animation' | 'anime-cinematic' | 'painterly' | 'graphic-comic'
  | 'fantasy' | 'minimalist';

export interface PhysicalDofConfig {
  enabled: boolean;
  focalLengthMm: number;   // Synced from CameraDirector
  fStop: number;           // e.g. 2.8, 4.0, 5.6
  sensorWidthMm: number;   // Default 36 (full-frame)
  focusDistance: number;   // Meters (auto-tracked or explicit)
  halfRes: boolean;
  maxBokehPx: number;
}

export interface RenderPipelineConfig {
  mode: 'legacy-v5' | 'v6-hdr';
  tier: RenderTierId;
  renderMode: RenderMode;        // 'preview' trims heavy passes; 'final' enables full tier
  styleProfile: StyleProfileId;
  hdrBuffer: boolean;            // HalfFloatType RGBA composer target
  toneMapping: ToneMappingMode;
  exposure: number;
  ibl: {
    enabled: boolean;
    source: 'procedural-sky' | 'room-environment' | 'custom-hdri';
    intensity: number;
    pmremResolution: 128 | 256;
  };
  antiAliasing: AntiAliasingMode;
  ao: { enabled: boolean; technique: 'none' | 'gtao'; scale: 0.5 | 1.0; intensity: number; radius: number };
  shadows: {
    technique: ShadowTechnique;
    mapSize: 512 | 1024 | 2048 | 4096;
    cascades: 1 | 2 | 3;
    maxDistance: number;
    softness: number;
  };
  bloom: { enabled: boolean; threshold: number; strength: number; radius: number };
  dof: PhysicalDofConfig;
  motionBlur: { enabled: boolean; shutterAngleDeg: number; maxSamples: 5 | 9 | 15 };
  volumetrics: { enabled: boolean; depthSoftFade: boolean; aerialPerspective: boolean };
  planarReflections: { enabled: boolean; scale: number; blurLevels: 0 | 2 | 3 };
  gradingInCanvas: boolean;      // True replaces CSS CinematicGradingLayer
  ssaaScale: 1 | 1.5 | 2;        // Only >1 when renderMode === 'final' && tier === 'ultra'
}
```

### Default Tier Matrix (`preview` vs `final`)

| Setting | `low` | `medium` | `high` (default) | `ultra` | `final` override delta |
|---|---|---|---|---|---|
| `hdrBuffer` | `false` (direct) | `true` | `true` | `true` | Always `true` on `medium+` |
| `antiAliasing` | `fxaa` | `smaa` | `msaa4` | `msaa4+smaa` | `ultra`: optional `ssaa2` |
| `ibl.pmremResolution` | `128` (`room`) | `128` (`sky`) | `256` (`sky`) | `256` (`sky`) | Unchanged |
| `ao` (`gtao`) | Off | Off | On (`0.5x`) | On (`1.0x`) | Keep active; `preview` forces `0.5x` |
| `shadows` | `pcf-soft` `512` | `csm-pcf` `1024` (2c) | `csm-pcss` `2048` (3c) | `csm-pcss` `4096` (3c) | `preview` caps `mapSize <= 2048` |
| `bloom` | Off | On | On | On | Unchanged |
| `dof` (physical CoC) | Off | Half-res | Half-res | Full/Half-res | `preview` caps `maxBokehPx <= 8` |
| `motionBlur` | Off | Off | Off | On (9 taps) | `preview` always Off |
| `planarReflections` | Off | Off | `0.5x` (2 blur) | `0.65x` (3 blur) | `preview` caps `scale <= 0.5` |

*`adaptive` maps `sceneComplexity` (`<18 -> ultra`, `<45 -> high`, `<95 -> medium`, `>=95 -> low`), matching existing `qualityProfiles.ts` semantics.*

---

## 6. Dependencies to Add / Avoid

| Package | Action | License | Size / Impact | `three@0.174` Compat & Rationale |
|---|---|---|---|---|
| `three/examples/jsm/*` (`three/addons/*`) | **Use (bundled)** | **MIT** | 0 B added | Ships with `three ^0.174`: `EffectComposer`, `RenderPass`, `OutputPass`, `UnrealBloomPass`, `GTAOPass`, `SMAAPass`, `FXAAPass`, `RoomEnvironment`, `Sky`, `CSM`. Exact day-one sync, zero peer drift. |
| `pmndrs/postprocessing` | **Avoid (for V6.0)** | **zlib** (permissive, requires marking edits) | ~45–60 kB min+gz (unverified exact 0.174 build size) | Faster pass merging & single-triangle draws, *but* adds non-MIT license notice requirement + peer-version lag risk across 13 mirrored BTD projects. Re-evaluate in V6.x only if profiling shows fill-rate bottleneck on headless Chromium. |
| `@react-three/postprocessing` | **Avoid** | MIT | Extra R3F wrapper | Depends on `pmndrs/postprocessing`; adds R3F 9 + `three@0.174` coupling without determinism benefits over direct `useLayoutEffect` composer control. |
| `three-mesh-bvh` / pathtracer | **Avoid** | MIT | Heavy | Unnecessary for real-time WebGL2 Remotion renders; stochastic convergence conflicts with fast per-frame worker budget. |

**Conclusion:** **Zero new runtime dependencies.** Everything V6 needs ships inside `three ^0.174`.

---

## 7. Risks & Open Questions

1. **Headless Chromium MSAA + `HalfFloatType` quirks under `--gl=angle` / `swangle`:** Some ANGLE/SwiftShader backends restrict `samples > 0` on `HalfFloatType` render targets or silently fall back. *Mitigation:* Runtime capability probe (`gl.capabilities.maxSamples`) with graceful downgrade `msaa4 -> smaa -> fxaa` and telemetry logging.
2. **Driver memory leaks in parallel Remotion renders:** Creating/disposing `EffectComposer`, `PMREMGenerator` targets, and `GTAOPass` FBOs per shot can leak VRAM across 1800–3600 frame renders (see Remotion Chromium guidance). *Mitigation:* Pool composer + RTs at `<ThreeCanvas>` lifetime, resize in place, cache IBL by deterministic key, dispose strictly on unmount.
3. **Remotion `useLayoutEffect` render timing with `EffectComposer`:** `<ThreeCanvas>` expects R3F render orchestration or explicit `gl.render()` suppression (`priority` / manual render). *Mitigation:* Verify in Stage 1 prototype against `@remotion/three` ^4.0.286 (note: lines 241–1228 of `StoryboardRunner.tsx` were unread, so `<ThreeCanvas>` `frameloop` config is `(unverified)`).
4. **Depth-texture conflict with `PlanarReflectionFloor` & `VolumetricGodRays`:** Sharing scene `depthTexture` across `GTAOPass`, `PhysicalDoFPass`, and soft volumetric shafts requires consistent `near/far` and single pre-pass depth extraction (transparent meshes like god rays & hair cards must NOT pollute opaque depth used by DoF/GTAO).
5. **PCSS + CSM seam popping:** Variable-radius penumbra across cascade splits can show a subtle softness jump if filter world-size isn't scaled per cascade frustum. *Mitigation:* Normalize blocker search & PCF radius in world meters using cascade ortho width + overlap blend zone.
6. **Subtitle/UI overlay compositing vs HDR:** Overlays (`Subtitles`, `EndCard`, `Callout3D`) sit outside `<ThreeCanvas>` in DOM sRGB space, so they must stay sharp and unaffected by `OutputPass`/DoF/motion blur — verify `CinematicGradingLayer` stops mutating DOM overlays in V6 mode.
7. **WebGPU/TSL migration horizon:** Need periodic check (every Remotion/Chromium minor bump) on `--enable-unsafe-webgpu` stability in Windows/Linux CI before investing in a dual GLSL/TSL shader backend.
