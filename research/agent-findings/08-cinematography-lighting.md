# Engine3D V6 Research — Cinematography & Lighting (Stage 0)

## 1. Domain Summary
- **Linear HDR Lighting & Grading First**: Replace display-referred 2D CSS overlays (`CinematicGradingLayer.tsx`) and unlit toon fills with a linear HDR in-canvas pipeline (`PMREMGenerator` IBL + physical `Key:Fill` stop ratios + `AgXToneMapping` / `ACESFilmicToneMapping` + scene/shot Lift-Gamma-Gain).
- **Motivated Storytelling Lighting (Calahan / Deakins)**: Every light requires a world/practical justification; use key-to-fill ratios in photographic stops (`1:1`–`16:1`), negative fill, warm/cool color contrast, and 3-plane atmospheric depth separation (foreground/midground/background).
- **True Physical Lens & CoC Optics**: Drive FOV from `(focalLengthMm, sensorFormat)` rather than fixed 24mm height, and derive Circle-of-Confusion (CoC) from thin-lens optics `(focalLengthMm, fStop, focusDistance)` with deterministic Hermite/spring rack focus and `focusTargetId` tracking.
- **Aspect-Aware Composition Assist (9:16 vs 16:9)**: Solve screen-space NDC targets (rule-of-thirds power points, headroom, lead-room, inner-60% vertical safe core vs horizontal widescreen blocking) using deterministic geometric offsets and Toric-inspired visibility checks.
- **Emotional Camera Grammar & `1/f` Handheld Spectra**: Map shot moves (`push-in`, `pull-back`, `crane`, `arc`, `whip-pan`, `locked`, `handheld`) to narrative intent, replacing single-octave shake with focal-length-scaled `1/f` fBm spectral noise (`breathing` + `drift` + `micro-tremor`).
- **100% Per-Frame Determinism**: All camera physics (`dt = 1/60s` from `t = 0`), `1/f` handheld noise, rack focus, IBL/lighting keyframes, and single-frame post-passes evaluate purely from `useCurrentFrame()`—zero `useFrame()`, zero `Math.random()`, zero multi-frame temporal buffers.

## 2. Current V5 Gap Analysis
- **`src/engine/core/CameraDirector.tsx` (lines 1–200)**: `focalLengthMmToFov(focalLengthMm, sensorHeightMm = 24)` hardcodes full-frame 24mm height and clamps `[12, 78]` deg; `computeCameraTransform` computes `SHOT_SCALE_MULTIPLIER` and `dampedLookAt` lag, but ignores `sensorFormat`, physical CoC/bokeh, rack focus curves, Dutch roll, and screen-space rule-of-thirds / headroom / lead-room constraints (`9:16` vs `16:9` only scales distance heuristically).
- **`src/engine/core/cameraPhysics.ts` (lines 1–120)**: Provides a strong deterministic `simulateDeterministic` (`FIXED_PHYSICS_DT = 1/60s`) spring-damper integrator (`evaluatePhysicalCamera`), but `evaluateShakeImpulse` uses raw `Math.sin`/`Math.cos` per event and `handheldIntensity` lacks multi-band `1/f` pink-noise spectral separation, Ornstein-Uhlenbeck mean-reversion, and focal-length angular magnification.
- **`src/engine/core/CinematicShotSequencer.ts` (lines 1–150)**: `ShotContinuityIssueCode` defines `'fov-jump' | 'theme-whiplash' | 'axis-flip-180' | 'micro-shot' | 'focus-jump'`, yet `classifyLuminanceBucket` hardcodes BTD `ThemePresetId` / `LightingPresetId` names into 4 coarse buckets instead of physical scene EV / key-to-fill ratios; `buildShotSequence` lacks `fStop`, `sensorFormat`, shot-level grading overrides, and composition framing metadata.
- **`src/engine/core/themes.ts` (lines 1–120)**: `THEME_PRESETS` couples lighting (`hemiSky`, `keyColor`, `keyIntensity`), sky dome, fog, toon rim/outlines, and `BTD_COLORS` UI tokens in one BTD-centric object; lacks physical units (Kelvin CCT, key-to-fill stops, EV exposure), IBL/PMREM environment parameters, practical light specs, and linear HDR color grading.
- **V5 Audited Renderer & Post Stack**: `LightingRig.tsx` uses hemi + 3 directionals + single 1024/2048 ortho ±12 shadow map with **no PMREM/IBL, no AO, no contact shadows**; `CinematicGradingLayer.tsx` applies non-linear 2D CSS filters over the canvas; `webglPostPass.ts` shaders are unwired.

## 3. Technique Evaluation Table
| Technique | Origin (production/paper, year, URL) | Problem solved | Principle | Why it looks better | Category | Practical Three.js r174 approach | Cost | Perf impact | Priority |
|---|---|---|---|---|---|---|---|---|---|
| Procedural IBL via `PMREMGenerator` + `RoomEnvironment` / Sky Dome | Three.js `PMREMGenerator` & `RoomEnvironment` (r174, https://threejs.org/docs/#api/en/extras/PMREMGenerator) | Dead flat shadows & plastic metals without external `.hdr` assets | Render procedural sky/room scene into cubemap, convolve GGX roughness mipmaps via `PMREMGenerator.fromScene` once per profile/change; deterministic from frame params | PBR roughness/metalness reflect coherent sky & bounce light instead of uniform ambient | Direct | Use bundled `PMREMGenerator` + `RoomEnvironment` or custom procedural gradient dome scene cached by profile hash; dispose on swap | S | Low (cached once) | P0 |
| Linear HDR Color Grading + `AgXToneMapping` / `ACESFilmicToneMapping` | Three.js ToneMapping & `OutputPass` (https://threejs.org/docs/#api/en/constants/Renderer) | Washed highlights & hue-skewed saturated lights under CSS 2D grading | Render scene to `HalfFloatType` RT, apply linear Exposure/WB/LGG/Saturation before `AgX` or `ACESFilmic` tone map in `ShaderPass` + `OutputPass`; pure per-frame uniforms | Preserves highlight roll-off, skin tones, and shadow depth without display-referred clipping | Direct | `EffectComposer` with `WebGLRenderTarget(..., { type: THREE.HalfFloatType })`, custom `LinearGradeShaderPass`, `OutputPass` (from `three/examples/jsm`) | M | Low-Med (~0.5ms) | P0 |
| Thin-Lens Physical CoC & Separable Gather Bokeh DoF | Jimenez, *Next Gen Post Processing in CoD: AW*, SIGGRAPH 2014 (https://www.iryoku.com/next-generation-post-processing-in-call-of-duty-advanced-warfare/); `BokehPass` | Artificial uniform blur; missing lens breathing & optical falloff | Compute signed CoC `c = A * (f/(S_o - f)) * ((S_o - Z)/Z)` from `focalLengthMm`, `fStop`, `focusDistance`; downsample half-res + golden-angle disc gather | Matches real 24–135mm cinema glass (`f/1.4` shallow isolation vs `f/8` deep focus); pure depth-buffer per frame | Approximation | Upgrade `webglPostPass.ts` DoF shader with physical thin-lens CoC + golden-angle 16-tap disc + near/far CoC bleed clamp (or `BokehPass` for P0 fallback) | M | Med (~1.5–2.5ms) | P1 |
| Motivated Lighting & Key:Fill Stop Ratios + Negative Fill | Roger Deakins & ASC Lighting Ratios (https://www.studiobinder.com/blog/lighting-ratios-in-film/; https://www.rogerdeakins.com/) | Flat 3-point lighting with arbitrary intensities & unmotivated rim | Parameterize `key:fill` in photographic stops (`2^n`: `2:1`..`16:1`), orient key/practicals to scene openings/lamps, lower fill/IBL for negative fill | Sculpted 3D form, natural falloff, dramatic depth without murky crushed blacks | Direct | Helper computes `fillIntensity = keyIntensity / (2^stops - 1)` balanced against `envMapIntensity`; attach spot/point + `EmissiveBloomHalo` to practicals | S | Negligible | P0 |
| Story Color Script & 3-Plane Atmospheric Depth | Sharon Calahan, *Storytelling Through Lighting*, SIGGRAPH '96 / *Advanced RenderMan* | Disconnected scene palettes; subjects blending into background | Sequence-level color-script transitions; separate FG/MG/BG via luminance contrast, warm/cool split, and height-attenuated exponential haze | Immediately directs viewer eye in <0.5s on mobile 9:16 screens; readable silhouettes | Direct | `LightingProfile` + shot overrides + `onBeforeCompile` height-fog chunk (`exp(-height * falloff)`) + BG desaturation ramp | M | Low | P1 |
| Composition-Aware Framing Assist (Toric / Screen-Space Solver) | Lino & Christie, *Toric Space*, SIGGRAPH 2015 (https://doi.org/10.1145/2766965) | Off-center clipping, bad 9:16 headroom, UI overlap on Shorts/Reels | Project primary/secondary subject anchors through camera frustum into NDC; solve yaw/pitch/dolly offset to hit rule-of-thirds `[±0.33, +0.18..0.35]` & aspect safe core | Eliminates head-chopping in 9:16 and dead margins in 16:9 automatically; pure analytic math per frame | Approximation | Analytic screen-space projection + damped offset solver (`computeCompositionOffset`) in `CameraDirector` + `CinematicShotSequencer` validator | M | Negligible (CPU) | P1 |
| `1/f` Pink-Noise Handheld Spectra + OU Mean-Reversion | Perlin fBm & Ornstein-Uhlenbeck camera rigs (https://www.sidefx.com/docs/houdini/nodes/chop/noise.html) | Robotic sine-wave shake or drift away from framed target | Sum 3 deterministic `noise1D` octaves (`0.35Hz` breath, `1.1Hz` drift, `4.2Hz` micro-tremor) with `1/f` amplitude scaling, scaled by `35mm / focalLengthMm`, damped toward target | Feels like physical shoulder/handheld operator weight without losing composition; deterministic from `timeSec` | Direct | Extend `cameraPhysics.ts` with `evaluateHandheldSpectrum(timeSec, seed, focalLengthMm, rigMass)` using existing `prng.ts` `noise1D` | S | Negligible | P0 |
| Volumetric Shafts & Practical Light Cones | Three.js Fresnel additive cones + `VolumetricGodRays` (existing V4) | Disconnected sky glow with no visible air/dust light response | Analytical shadow-aligned cone meshes with Fresnel edge falloff + depth fade; driven by `keyPosition` & profile `volumetricOpacity` | Adds tangible atmosphere & Deakins-style window/horizon shafts at <0.3ms; deterministic | Approximation | Unify existing `VolumetricGodRays` with `LightingProfile.atmosphere` & practical fixtures; disable on `low` quality tier | S | Low (~0.3ms) | P2 |
| Screen-Space Ambient Occlusion (N8AO / GTAO) | `n8ao` / Three.js `SAOPass` / `GTAOPass` (https://threejs.org/docs/#examples/en/postprocessing/GTAOPass) | Floating props/feet & lack of crevice contact grounding | Single-frame depth+normal hemisphere horizon integral (no temporal accumulation) | Grounds characters, folds, and architecture in crevices; avoids contact-shadow disc artifacts | Direct | Optional `GTAOPass` (bundled in `three/examples/jsm`) at half-res in `ultra`/`high` quality profiles; deterministic sampling pattern per frame | L | High (~3–5ms) | P2 |
| Full Path-Traced GI / Temporal Denoising (`three-gpu-pathtracer`) | `three-gpu-pathtracer` (MIT) | Ground-truth bounce light | Progressive multi-sample Monte Carlo path tracing | True multi-bounce GI | Infeasible (for default) | Requires 64–512 spp per frame in headless ANGLE Chromium; breaks 1–3s/frame Remotion render budget | XL | Extreme | P3 |

## 4. Numbered Engineering Requirements
- **R-CAM-01 (Sensor & Cinema Lens Math)**: `CameraDirector` shall compute vertical FOV from `(focalLengthMm, sensorFormat)` supporting `full-frame` (36×24mm), `super35` (24.89×18.66mm), `aps-c` (23.5×15.6mm), and `anamorphic-2x` (with squeeze metadata), defaulting `focalLengthMm` to `35` on `full-frame`. **Acceptance**: Unit test verifies `50mm` on `full-frame` yields `26.99° ± 0.05°` vertical FOV and `50mm` on `super35` yields `21.14° ± 0.05°`.
- **R-CAM-02 (Physical CoC, Rack Focus & Focus Tracking)**: `CameraDirector` shall compute optical `focusDistance` from `focusTargetId` (world position), `focusPoint`, or `rackFocus` keyframes (Hermite/spring interpolation), and derive normalized thin-lens Circle of Confusion from `(focalLengthMm, fStop, focusDistance)` (`f/1.4` to `f/16`). **Acceptance**: Rack focus test across `t = 0..1` transitions smoothly with zero step discontinuities and `CoC(Z = focusDistance) === 0`.
- **R-CAM-03 (Aspect-Aware Composition Assist 9:16 vs 16:9)**: `computeCompositionFraming()` shall project anchor subjects into screen NDC and adjust camera aim/dolly offsets to honor `FramingRule` (`rule-of-thirds`, `center-vertical`, `golden-ratio`, `ots-stack`), maintaining aspect-specific headroom (`18–28%` top in `9:16` vs `10–16%` in `16:9`), look/lead-room (`>= 12%` toward gaze/velocity vector), and UI safe-zone clearance (`x ∈ [0.18, 0.82]`, `y ∈ [0.14, 0.65]` in `9:16`). **Acceptance**: Automated framing test places hero head within safe core across both `9:16` and `16:9` for `medium`, `closeup`, and `ots` shots.
- **R-CAM-04 (Emotional Camera Grammar Presets)**: Engine shall provide a `SHOT_PRESETS` registry (`establishing-awe`, `intimate-push`, `isolation-pullback`, `heroic-low-arc`, `dialogue-ots`, `documentary-handheld`, `reveal-crane`, `whip-transition`, `macro-detail`, `locked-observational`) encoding lens (`focalLengthMm`, `fStop`), move curve, `handheldProfile`, and composition rule. **Acceptance**: Every preset resolves deterministically via `resolveShotPreset()` and passes `validateShotPreset()`.
- **R-CAM-05 (`1/f` Handheld Spectral Noise & Focal Scaling)**: `cameraPhysics.ts` shall replace single-frequency handheld wobble with a 3-band `1/f` deterministic fBm noise model (`breathing 0.35Hz`, `operatorDrift 1.1Hz`, `microTremor 4.2Hz`) bounded by Ornstein-Uhlenbeck restoring spring and scaled inversely by focal length (`ref35 / focalLengthMm` for angular stability vs telephoto amplification). **Acceptance**: Identical `timeSec` across 2 calls yields bit-identical transforms; PSD energy at `0.35Hz` > `1.1Hz` > `4.2Hz` (`~1/f`).
- **R-CAM-06 (Deterministic Linear HDR Pipeline)**: `LightingRig` + in-canvas post-processing (`PostProcessingPipeline`) shall render to a `THREE.HalfFloatType` target, evaluate linear grading (`exposure`, `kelvinWB`, `lift`, `gamma`, `gain`, `saturation`, `contrast`), apply `THREE.AgXToneMapping` (default for ECR/Photoreal) or `THREE.ACESFilmicToneMapping`, and output sRGB via `OutputPass`. **Acceptance**: Removing CSS filter overlay (`CinematicGradingLayer` deprecated for 3D look) produces identical pixel output across parallel workers (`frame_N` rendered standalone === `frame_N` rendered sequentially).
- **R-CAM-07 (Procedural PMREM Image-Based Lighting)**: `LightingRig` shall generate a prefiltered cubemap environment via `THREE.PMREMGenerator` from the active `LightingProfile` sky/bounce/studio-room dome (cached by profile hash, disposed on unmount) and bind `scene.environment` + `scene.environmentIntensity`. **Acceptance**: Metallic (`metalness: 0.9, roughness: 0.15`) sphere exhibits directional sky/ground reflections without external `.hdr` downloads.
- **R-CAM-08 (Motivated Key:Fill Ratios & Practicals)**: `LightingProfile` shall express directional key/fill balance via `keyToFillStops` (`0.0` for `1:1` high-key up to `4.0` for `16:1` low-key) and support `PracticalLightSpec[]` (candles, oil lamps, screens, windows) combining emissive bloom halo + range-attenuated point/spot light + deterministic flicker. **Acceptance**: Ratio helper verifies `fillLuminance === keyLuminance / (2^keyToFillStops - 1)` within `1e-4`.
- **R-CAM-09 (10 Universal Cinematic Color/Lighting Profiles)**: Engine shall ship 10 BTD-independent profiles (`natural-daylight`, `warm-sunset`, `cool-moonlight`, `golden-hour`, `dramatic-interior`, `overcast`, `high-key-animation`, `low-key-dramatic`, `fantasy`, `neutral-photoreal`) decoupled from `BTD_COLORS` and `ThemePresetId`, with legacy theme adapter mapping. **Acceptance**: All 10 profiles pass schema validation, render with zero BTD token imports, and map cleanly from legacy V5 themes.
- **R-CAM-10 (Scene- & Shot-Level Non-Destructive Grading)**: Scenes inherit episode `LightingProfile`, while individual shots may override `exposureStops`, `kelvinOffset`, `saturation`, `contrast`, `lift/gamma/gain`, `dofOverride`, and `transitionBlendSec` interpolated deterministically at shot boundaries. **Acceptance**: Shot override merges cleanly over scene profile without mutating global profile objects.
- **R-CAM-11 (Physical Continuity Auditing)**: `CinematicShotSequencer.ts` (`auditShotContinuity`) shall compute EV luminance delta (`|EV_a - EV_b| > 2.5` stops without reset transition), `keyToFillStops` whiplash, `180°` axis flips, FOV jumps (`> 18°`), and CoC/focus jumps from physical `LightingProfile` values rather than hardcoded BTD theme names. **Acceptance**: Continuity tests detect artificial luminance whiplash and unmotivated 180° flips across arbitrary custom profiles.
- **R-CAM-12 (3-Plane Atmospheric Depth Layering)**: `LightingRig` shall support height-attenuated horizon fog (`fogBaseHeight`, `fogHeightFalloff`), sky-scattering gradient, and optional `VolumetricGodRays` aligned with the primary motivated key vector, scaled by quality tier (`low` disables rays and reduces shadow map to 1024). **Acceptance**: Distant background contrast compresses monotonically with Z-depth while foreground silhouette remains crisp.

## 5. Proposed Modules, Owned Files & Public TypeScript Interface Sketch
**Owned / Proposed Modules (under `src/engine/`)**:
- `core/lightingProfiles.ts` — 10 universal `LightingProfile` presets (`natural-daylight` .. `neutral-photoreal`) + physical `keyToFillStops` / Kelvin-to-RGB / EV helpers.
- `core/iblEnvironment.ts` — Deterministic procedural sky/studio scene -> `PMREMGenerator` cache & disposal.
- `core/postPipeline.ts` — In-canvas `EffectComposer` (`HalfFloatType` RT, optional `GTAOPass`, `UnrealBloomPass`, thin-lens CoC `BokehDoFPass`, `LinearGradePass`, `OutputPass` with `AgXToneMapping`/`ACESFilmicToneMapping`).
- `core/lensOptics.ts` — Sensor format table, `focalLengthToFov`, thin-lens `computeCircleOfConfusion`, `evaluateRackFocus`.
- `core/compositionAssist.ts` — Aspect-aware (`9:16` / `16:9`) NDC framing solver, headroom/lead-room validator, safe-zone clamping, `SHOT_PRESETS`.
- Updates to `core/LightingRig.tsx`, `core/CameraDirector.tsx`, `core/cameraPhysics.ts`, `core/CinematicShotSequencer.ts`; legacy `core/themes.ts` becomes a thin adapter in `projects/btd/` or compatibility shim.

```ts
export type LightingProfileId =
  | 'natural-daylight' | 'warm-sunset' | 'cool-moonlight' | 'golden-hour'
  | 'dramatic-interior' | 'overcast' | 'high-key-animation' | 'low-key-dramatic'
  | 'fantasy' | 'neutral-photoreal';

export type SensorFormat = 'full-frame' | 'super35' | 'aps-c' | 'anamorphic-2x';
export type ToneMappingMode = 'agx' | 'aces-filmic' | 'neutral';
export type FramingRule = 'rule-of-thirds' | 'center-vertical' | 'golden-ratio' | 'ots-stack' | 'symmetrical';

export interface LinearColorGrade {
  exposureStops: number;         // EV offset (-3..+3)
  kelvinTemp: number;            // White balance reference (2200..10000 K)
  tintMagentaGreen: number;      // -1..+1
  lift: [number, number, number];   // Shadow RGB offset
  gamma: [number, number, number];  // Midtone RGB power
  gain: [number, number, number];   // Highlight RGB multiplier
  contrast: number;              // Pivot at 0.18 mid-grey (0.5..1.6)
  saturation: number;            // 0..1.6
  vignetteStrength: number;      // 0..0.6
  grainIntensity: number;        // Deterministic per-frame spatial hash (0..0.08)
  toneMapping: ToneMappingMode;
}

export interface PracticalLightSpec {
  id: string;
  kind: 'candle' | 'oil-lamp' | 'window-portal' | 'screen' | 'overhead-fixture';
  position: [number, number, number];
  kelvinTemp: number;
  lumens: number;
  radius: number;
  castShadow?: boolean;
  flickerAmplitude?: number;     // Driven deterministically by noise1D(timeSec)
}

export interface LightingProfile {
  id: LightingProfileId;
  label: string;
  ev100: number;                 // Scene base exposure value (e.g. 14 daylight, 3 moonlit)
  keyLight: {
    kelvinTemp: number;
    intensity: number;
    azimuthDeg: number;
    elevationDeg: number;
    shadowSoftness: number;      // PCF/PCSS radius
  };
  keyToFillStops: number;        // 0 = 1:1, 1 = 2:1, 2 = 4:1, 3 = 8:1, 4 = 16:1
  rimLight: { kelvinTemp: number; intensityRatio: number; azimuthOffsetDeg: number };
  ibl: { skyZenith: string; skyHorizon: string; groundBounce: string; envIntensity: number; studioRoomWeight: number };
  atmosphere: { fogColor: string; fogDensity: number; heightFalloff: number; volumetricStrength: number };
  grade: LinearColorGrade;
}

export interface ShotLensSpec {
  focalLengthMm: number;         // 18..135mm
  sensorFormat: SensorFormat;
  fStop: number;                 // 1.4..16 (controls physical CoC/bokeh)
  focusMode: 'manual' | 'target' | 'rack';
  focusDistanceM?: number;
  focusTargetId?: string;
  rackToTargetId?: string;
  rackWindowProgress?: [number, number];
}

export interface ShotPreset {
  id: string;
  emotionIntent: 'awe' | 'intimacy' | 'isolation' | 'tension' | 'observation' | 'urgency' | 'heroic';
  shotScale: 'establishing' | 'wide' | 'medium-wide' | 'medium' | 'ots' | 'closeup' | 'extreme-closeup';
  lens: ShotLensSpec;
  framingRule: FramingRule;
  targetNdcOffset?: [number, number]; // e.g. [-0.33, 0.18] for rule-of-thirds
  minHeadroomPct: { portrait916: number; landscape169: number };
  cameraMove: 'locked' | 'push-in' | 'pull-back' | 'crane' | 'arc' | 'whip-pan' | 'handheld';
  handheldIntensity: number;     // 0..1 drives 1/f spectral noise
  dutchRollDeg?: number;
  gradeOverride?: Partial<LinearColorGrade>;
}
```

### Calibrated 10 Universal Lighting & Grading Profiles
| Profile ID | EV100 | Key CCT (K) | Key:Fill (stops / ratio) | IBL Env Intensity | Fog Density | Tone Map | Contrast / Sat | Mood & Motivated Source |
|---|---:|---:|---|---:|---:|---|---|---|
| `natural-daylight` | 14.0 | 5600 | 1.5 stops (~2.8:1) | 0.95 | 0.012 | `agx` | 1.04 / 1.00 | Crisp midday sky dome + neutral ground bounce |
| `warm-sunset` | 11.0 | 3200 | 2.5 stops (~5.7:1) | 0.72 | 0.022 | `agx` | 1.10 / 1.12 | Low-elevation warm sun + cool dusk sky fill |
| `cool-moonlight` | 3.5 | 7800 | 3.0 stops (8:1) | 0.42 | 0.026 | `agx` | 1.14 / 0.84 | Motivated lunar rim + warm 2400K practicals |
| `golden-hour` | 12.0 | 3800 | 2.0 stops (4:1) | 0.85 | 0.018 | `agx` | 1.06 / 1.10 | Raking 15° sun + amber atmospheric shafts |
| `dramatic-interior` | 6.5 | 3000 | 3.0 stops (8:1) | 0.35 | 0.014 | `agx` | 1.18 / 0.96 | Window portal key + negative fill + practicals |
| `overcast` | 12.5 | 6500 | 0.8 stops (~1.7:1) | 1.10 | 0.024 | `agx` | 0.96 / 0.90 | Broad soft sky dome + soft shadow penumbra |
| `high-key-animation` | 13.5 | 5200 | 0.5 stops (~1.4:1) | 1.15 | 0.008 | `aces-filmic` | 0.98 / 1.14 | Pixar/Feature style lifted shadows + crisp rim |
| `low-key-dramatic` | 4.5 | 4400 | 4.0 stops (16:1) | 0.22 | 0.016 | `agx` | 1.24 / 0.88 | Deakins-style deep negative fill & single key |
| `fantasy` | 9.5 | 4800 | 2.2 stops (~4.6:1) | 0.88 | 0.028 | `aces-filmic` | 1.12 / 1.22 | Stylized dual-hue sky + elevated god-ray haze |
| `neutral-photoreal` | 13.0 | 5500 | 1.2 stops (~2.3:1) | 1.00 | 0.006 | `agx` | 1.00 / 1.00 | Reference neutral look-dev & asset calibration |

### Calibrated Sensor & Lens Framing Defaults
| `SensorFormat` | Width × Height (mm) | 24mm vFOV | 35mm vFOV | 50mm vFOV | 85mm vFOV | Primary Use |
|---|---:|---:|---:|---:|---:|---|
| `full-frame` | 36.00 × 24.00 | 53.13° | 37.85° | 26.99° | 16.07° | Default universal cinema lens baseline |
| `super35` | 24.89 × 18.66 | 42.49° | 29.85° | 21.14° | 12.53° | Classic feature-film compression & DoF |
| `aps-c` | 23.50 × 15.60 | 36.01° | 25.13° | 17.73° | 12.00°* | Tighter documentary/telephoto look (*clamped min 12°) |
| `anamorphic-2x` | 36.00 × 18.00 | 41.11° | 28.84° | 20.41° | 12.09° | Widescreen `16:9` epic framing + oval bokeh scale |

## 6. Dependencies to Add / Avoid
- **Add (Zero new npm packages!)**: Use `three` (`^0.174`) bundled `three/examples/jsm` modules (MIT): `PMREMGenerator` (core), `RoomEnvironment` (`environments/RoomEnvironment.js`), `EffectComposer`, `RenderPass`, `ShaderPass`, `UnrealBloomPass`, `GTAOPass`, `OutputPass` (`postprocessing/*`). Compatible with `@react-three/fiber` 9 and headless ANGLE Chromium; zero bundle bloat or license drift.
- **Evaluate Later (Optional P2)**: `postprocessing` (pmndrs, MIT, ~45kB min+gz) if multi-pass merge optimization becomes necessary—only if custom `EffectComposer` + `HalfFloatType` exceeds per-frame render budget.
- **Avoid**: Any temporal-reprojection / TAA / DLSS / WebGPU-only pass (`RenderPipeline` / `TSL` requires `WebGPURenderer`, unsafe under `--gl=angle` WebGL2); external `.hdr`/`.exr` binary packs (unnecessary network/repo bloat when procedural `PMREMGenerator` suffices); `three-gpu-pathtracer` for default pipeline (per-frame sample cost incompatible with Remotion worker budgets).

## 7. Risks & Open Questions
- **ANGLE Headless Float-Buffer Support**: Verify `HalfFloatType` render targets + `EffectComposer` MSAA (`samples: 4` on WebGL2 `WebGLRenderTarget`) render cleanly in Remotion headless Chromium (`--gl=angle`) without black frames or driver fallbacks.
- **Style Profile Coupling**: `LightingProfile` must drive both `MeshPhysicalMaterial` (ECR/Photoreal) and `MeshToonMaterial` / NPR shading profiles via a shared light/IBL contract without forcing NPR profiles into flat ungraded output.
- **9:16 Subtitle Safe-Zone Coordination**: Composition assist (`y ∈ [0.14, 0.65]` safe core) needs a configurable safe-zone rectangle passed from the project/overlay layer (`Projects/btd`) so universal `16:9` or subtitle-free shots are not needlessly shifted upward.
- **BTD Backward Compatibility**: Existing 13 BTD episodes import `THEME_PRESETS` and `CameraDirector`; V6 must retain a thin `ThemePresetId -> LightingProfile` bridge so legacy compositions pass `tsc` and render identically until migrated.
