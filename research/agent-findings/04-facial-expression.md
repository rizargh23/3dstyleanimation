# 04 — Facial Animation & Expression Research (Engine3D V6 Stage 0)

> **Role:** Facial Animation & Expression Specialist · **Scope:** Read-only research · **Target:** `3dstyleanimation` V6 (`three ^0.174`, Remotion headless Chromium `--gl=angle`, 100% deterministic `useCurrentFrame()`).  
> **Note:** Engine3D runs in WebGL2 / Three.js r174 without offline path tracing or proprietary C++ runtime plugins. All film/AAA studio techniques listed below are **real-time approximations** unless marked **Direct**.

---

## 1. Domain Summary

- **Move from 2D sticker to hybrid 3D face rig:** Replace the flat 512px `PlaneGeometry` decal as the default with a sculpted, topology-aware head mesh driven by **ARKit-52–compatible FACS morph targets + jaw/eye/eyelid bones + procedural constraints + RBF/combo corrective shapes** (with the 2D decal retained strictly as a stylized-profile fallback).
- **Separate facial expression from speech using JALI principles:** Split lip-sync into independent **Jaw (JA)** and **Lip (LI)** channels with asymmetric anticipation/carryover coarticulation curves for lip-heavy vs. jaw-heavy phonemes, then layer speech *additively with dynamic jaw damping* beneath active emotional AUs so smiling/anger persists while talking.
- **Physically convincing eyes break the uncanny valley:** Dual-layer or parallax-refracted **cornea (IOR ≈ 1.376, F0 ≈ 2.5%)** over concave iris + pupil dilation + soft **limbal ring** + wet **tearline/meniscus** + **eyelid–eyeball sliding** driven directly by gaze pitch/yaw eliminate the "painted dead stare" seen in V5 previews.
- **Biologically grounded motion beats sine waves:** Replace V5's continuous `sin()` pupil drift and symmetric 0.16s blink loop with **deterministic seeded stochastic blinking** (context-modulated by reading / primary gaze / conversation, Doughty 2001) and **ballistic main-sequence saccades + fixations** (Bahill, Clark & Stark 1975) coupled with eye-leads-head anticipation.
- **Micro-expressions, asymmetry & tension wrinkles drive readability:** Authentic emotions distinguish **deliberate (left-biased, asymmetric)** vs. **spontaneous (nearly symmetric, Duchenne AU6+AU12)** expressions, subtle timing envelopes (onset/apex/offset, 40–200ms micro-expressions), and **region-masked wrinkle normal blending** (Oat 2007 / Jimenez 2010) instead of hardcoded canvas lines.
- **Core universality & policy decoupling:** All 17 core emotions are encoded as FACS AU recipes feeding an **`EmotionalPerformance` layer** (coordinating face, eyes, head, posture, gesture, and timing). BTD's `'faceless'` / Dual-Policy mode moves out of core schemas (`src/schema/rig.ts`) and core renderers (`HeadAndFace.tsx`, `FacialDecal.ts`) into a **project-level policy hook** (`Projects/BeforeTheDawn/`).

---

## 2. Current V5 Gaps (File Evidence)

| Area | V5 Implementation & File Evidence | Impact / Visual Deficit |
|---|---|---|
| **Face geometry & decal** | `HeadAndFace.tsx:33-73,79-133,250-262` uses `RoundedBoxGeometry` or `SphereGeometry(0.5,24,20)` with a flattened front plane (`frontFlat * 0.32`) and a flat `PlaneGeometry` (`polygonOffsetFactor={-2}`, `meshToonMaterial`). Ears and nose ridge (`HeadAndFace.tsx:224-267`) are `OutlinedRoundedBox` primitives. | Flat "sticker" breaks at 3/4 and profile angles; zero orbital sockets, cheek volume, jaw hinge, mouth cavity, teeth, or tongue; toon material ignores PBR skin lighting. |
| **State & quantization** | `FacialDecal.ts:13-31` exposes only 14 scalar fields (`upperEyelid`, `lowerEyelid`, 6 brow lifts, `gazeX/Y`, 4 mouth scalars). `FacialDecal.ts:341-361` quantizes every field by `Math.round(v * 20)` (21 discrete steps). | Cannot represent cheeks, sneer, dimple, lip funnel/pucker/roll/press, jaw shift, or tongue; quantization causes visible stepping/popping on slow blinks and micro-expressions. |
| **Expression coverage** | `src/schema/rig.ts:163-173` & `FacialDecal.ts:72-94` define 10 presets (`calm`, `serious`, `focused`, `stern`, `concerned`, `surprised`, `determined`, `somber`, `relieved`, `warm-smile`). `ExpressionCue` (`rig.ts:190-200`) has no intensity, asymmetric envelope, hold, or micro-expression flag. | Missing core Ekman & narrative emotions (`happy`, `sad`, `angry`, `fearful`, `disgusted`, `curious`, `confused`, `suspicious`, `proud`, `embarrassed`, `frustrated`, `exhausted`, `shocked`, `neutral`). |
| **Lip-sync & mouth** | `rig.ts:108-112,175-183` defines 8 `MouthShape` values; `FacialDecal.ts:248-263` falls back to a fixed 5.2 Hz loop (`parted → talk-a → talk-e → talk-o`). `drawMouth` (`FacialDecal.ts:515-533`) paints either an ellipse or one quadratic curve. | Missing bilabials (M/B/P), labiodentals (F/V), sibilants (S/Z), jaw/lip separation, and coarticulation; mouth overwrites emotional expression instead of layering cleanly. |
| **Eye anatomy & motion** | `FacialDecal.ts:391-458` clips a flat painted sclera/iris ellipse with a `ctx.rect` and a static dot catchlight. Blink (`FacialDecal.ts:193-202`) uses fixed `blinkCycleSec` and symmetric `sin(u * π)`. Gaze (`FacialDecal.ts:204-212`) is `sin((t + phase) * 1.45) * 0.16`. | Dead, toy-like eyes (no cornea refraction, limbal ring, pupil dilation, wet tearline, or eyelid–eyeball tracking); robotic metronomic blinking and drifting sine-wave pupils. |
| **Wrinkles & micro-detail** | `FacialDecal.ts:487-512` draws static 2D line segments (`ctx.lineTo`) for age/glabella furrows. | Harsh inked lines pop abruptly at threshold (`innerBrowLift < -0.42`) instead of compressing naturally across skin normals. |
| **BTD policy coupling** | `rig.ts:16,241,243` puts `headMode: 'faceless' \| 'facial' \| 'restricted'` in core `CharacterReference3D`; `HeadAndFace.tsx:181-184` and `FacialDecal.ts:323-324` hardcode `'faceless'` guards inside core rendering. | Prevents Engine3D from being a clean universal engine; client cultural policy is entangled with core rig types and render logic. |

---

## 3. Technique Table

| Technique | Origin (production/paper, year, URL) | Problem solved | Principle | Why it looks better | Category | Practical Three.js r174 approach | Cost | Perf impact | Priority |
|---|---|---|---|---|---|---|---|---|---|
| **FACS Action Unit (AU) Decomposition** | Ekman & Friesen, *FACS* (1978, rev. 2002); https://www.paulekman.com | Arbitrary, inconsistent expression authoring | Decompose expressions into anatomical muscle actions (AU1–AU46) with bilateral/unilateral weights & intensity | Every expression is anatomically composable, culturally calibrated, and blendable without conflict | Direct | Pure TS `FACSSolver` mapping 17+ emotion recipes & micro-cues to canonical AU weights `[0..1]` | S | Negligible (CPU <0.05ms) | **P0** |
| **ARKit-52 Blendshape Standard** | Apple ARKit `ARFaceAnchor.BlendShapeLocation`; https://developer.apple.com/documentation/arkit/arfaceanchor/blendshapelocation (deep link unverified) | Non-standard morph naming; no mocap/interop path | Standardized 52 FACS-derived morph target coefficients (`[0..1]`) across eyes, jaw, mouth, brows, cheeks, nose, tongue | Direct interop with Live Link / glTF avatars; covers asymmetries, sneer, pucker, funnel, dimple, squint, roll | Direct | Use exact ARKit-52 names as canonical `morphTargetDictionary` keys on sculpted head `BufferGeometry` (WebGL2 texture-backed morphs) | M | Low–Med (52 targets packed in WebGL2 texture array; watch `MAX_TEXTURE_SIZE`) | **P0** |
| **Hybrid Rig (Bones + Morphs + Correctives)** | MetaHuman RigLogic / OpenRigLogic (MIT code), 3Lateral/Epic; https://github.com/EpicGames/RigLogic (exact path unverified) | Linear blendshape collapse on arc rotations (jaw, eyelids, eyeball gaze) | Combine **bone transforms** (jaw pivot, L/R eye pitch/yaw, upper/lower lids) with **morph targets** (soft tissue) + **combo/RBF correctives** | Preserves chin arc, skull volume, lid-to-globe curvature, and eliminates pinching on combined extremes (e.g., wide smile + jaw open) | Approximation | 6–8 dedicated facial bones in skeleton (`jaw`, `eyeL/R`, `lidUpperL/R`, `lidLowerL/R`, `tongueRoot`) + ARKit-52 morphs + deterministic combo-shape / Gaussian-RBF TS evaluator (zero C++ DNA dep) | L | Low (CPU matrix eval <0.1ms; 6–12 sparse corrective deltas) | **P0** |
| **JALI Jaw/Lip Speech & Coarticulation** | Edwards, Landreth, Fiume & Singh, *SIGGRAPH 2016*; https://www.dgp.toronto.edu/~elf/JALISIG16.pdf | Robotic single-channel lip-sync & lost emotion during speech | Split articulation into **JA** (jaw vertical/energy) and **LI** (lip muscle shaping) with extended anticipation/hysteresis dominance curves for lip-heavy phonemes (`/UW/`, `/OW/`, `/S/`, `/F/`) | Produces crisp bilabial closures, natural anticipation before sound onset, and expressive emotion persistence while speaking | Direct | Pure TS `evalJaliSpeech(visemeEvents, t, mood)` outputting `(ja, li)` envelopes + ARKit lip/jaw deltas + dynamic jaw-damping against active expression AUs | M | Negligible (CPU <0.05ms) | **P0** |
| **Refractive Eye Shader (Cornea IOR 1.376, Limbal Ring, Parallax)** | Jimenez et al., *SIGGRAPH 2012 / GDC 2013* (https://www.iryoku.com, deep link unverified); Epic Digital Humans Eye Shader (dev.epicgames.com, unverified) | Flat painted eyes with fake static catchlights | Concave iris/pupil layer refracted by a dome cornea (`IOR ≈ 1.376`, `F0 ≈ 2.5%`), soft dark **limbal ring**, sclera vein/tint gradient, dynamic pupil dilation | Real depth parallax & view-dependent corneal specular glint lock eyes into scene HDR/IBL lighting instantly | Approximation | Single-mesh GLSL `onBeforeCompile` or custom `ShaderMaterial` / `MeshPhysicalMaterial` (clearcoat=1, roughness=0.03) with Snell view-ray parallax UV offset for iris + sclera/limbus procedural texture | M | Low (2 small meshes/character, ~0.2ms fragment) | **P0** |
| **Tearline / Tear Meniscus & Wet Margin** | Jimenez et al., Activision *SIGGRAPH 2012* (https://www.iryoku.com, unverified); Epic Digital Humans tearline | Dry CG seam between eyelids and eyeball | Thin glossy meniscus geometry hugging upper/lower lid margins (`roughness ≈ 0.02–0.05`, crisp specular reflection) | Catches continuous bright specular edge along lower lid, immediately reading as moist, living anatomy | Direct | Procedural thin ribbon mesh parented to lid bones/morph follow curves using `MeshPhysicalMaterial` (`transparent`, `roughness: 0.03`, `ior: 1.336`, `depthWrite: false`) | S | Very low | **P1** |
| **Eyelid–Eyeball Tracking Constraint** | Classic rigging / Digital Humans pipeline (Itti et al. 2003 context) | Static lids exposing sclera gap or clipping iris on up/down gaze | Couple upper/lower lid rotation/morphs to eye pitch (`lidFollowUp ≈ 0.55`, `lidFollowDown ≈ 0.72` of eye pitch) + slight blink anticipation | Natural "heavy-lidded" downward look and wide upward gaze with zero eyeball interpenetration | Direct | Pure TS constraint in `FaceRigSolver` executed *after* gaze IK/saccade and *before* corrective evaluation | S | Negligible | **P0** |
| **Context-Modulated Stochastic Blinking** | Doughty, *Optometry & Vision Science* 2001 (PMID via nih.gov, unverified deep URL): primary gaze 8–21/min, reading 1.4–14.4/min, conversation 10.5–32.5/min; typical blink ~300–400ms (fast close ~75–100ms, slower open ~200–250ms) | Metronomic, symmetric sine-wave blinks | Deterministic PRNG inter-blink intervals from log-normal/gamma distribution modulated by cognitive mode + emotional arousal, asymmetric close/open curve, occasional double-blink & gaze-shift-linked blink | Eliminates robotic regularity; downward close is crisper than elastic open | Direct | Stateless **pre-seeded timeline schedule** generated deterministically from `(characterSeed, sceneId, cueEvents)` so any frame `f` queries exact blink state in O(log n) with zero state carryover | S | Negligible | **P0** |
| **Main-Sequence Saccades & Eye-Leads-Head** | Bahill, Clark & Stark, *Math. Biosci.* 24(3–4), 1975, DOI `10.1016/0025-5564(75)90075-9`; Itti, Dhavale & Pighin 2003 (unverified URL) | Floating sine-wave pupils | Ballistic jumps (`dur ≈ 20 + 2.2 × ampDeg` ms, saturating peak velocity) between discrete fixations + micro-saccades (`0.2°–0.8°`); eyes lead head turn by ~100–200ms and vestibulo-ocular reflex (VOR) counter-rotates during head turn | Reads as active visual thought and attention rather than wandering eyes | Direct | Deterministic event list from `(seed, attentionTargets, headTrajectory)` evaluated at `tSec` (plus `tSec + 0.14s` lookahead for eye lead); pure function of frame time | M | Negligible | **P0** |
| **Deliberate vs. Spontaneous Asymmetry & Micro-Expressions** | Ekman, Hager & Friesen 1981 (https://www.paulekman.com); Sackheim, Gur & Saucy 1978 (left bias for posed expressions); micro-expressions 40–200ms | Symmetrical "CG mannequin" faces | Model optional L/R hemiface lag (20–60ms) & amplitude bias (deliberate/posed: slight left bias; contempt: unilateral AU12/14; spontaneous: near-symmetric). Support 40–200ms leakage micro-expressions | Subtle asymmetry & fleeting emotional leakage immediately elevate dramatic storytelling | Direct | Per-AU `{left, right, onsetLagSec}` multipliers + `MicroExpressionCue` layer blended via smoothstep/ease envelope at full float precision (no 21-step quantization!) | S | Negligible | **P1** |
| **Region-Masked Wrinkle Normal Blending** | Oat, *SIGGRAPH 2007 Animated Wrinkle Maps* (realtimerendering.com, unverified deep link); Jimenez et al. 2010 tension maps | Flat rubbery skin during frowns/smiles; V5 hardcoded 2D ink lines | Blend 2–3 facial wrinkle normal maps (compression + stretch) across masked regions (forehead, glabella, crow's feet, nasolabial, nose bridge) driven directly by AU weights / mesh tension | Captures dynamic skin folds under raking key light without extra mesh tessellation | Approximation | Inject 1–2 packed RGB region-mask textures + 1 compressed/stretched wrinkle normal atlas into skin `MeshPhysicalMaterial.onBeforeCompile` driven by uniform array `uWrinkleWeights[6]` | M | Low (2–3 texture samples in close-up LOD0; skip at LOD2+) | **P1** |
| **Procedural Stylized 2D Decal Fallback** | Existing V5 `FacialDecal.ts` (upgraded) | Non-realist style profiles (`Graphic/Comic`, `Minimalist`, some `Anime Cinematic`) | Drive the upgraded 512/1024px Canvas decal (float-unquantized, richer AU mouth/brow shapes) from the **same** `FacialPose` output | Preserves graphic readability in stylized profiles without maintaining a separate animation API | Direct | Gate via `styleProfile.faceRenderMode: 'hybrid-3d' \| 'decal-2d' \| 'stylized-3d'`; remove hard quantization | S | Very low | **P1** |
| **Neural Audio-to-Face / Live Capture Import** | Audio2Face / Live Link Face JSON | High-volume dialog authoring | Import pre-baked ARKit-52 JSON keyframes sampled deterministically at `frame / fps` | Optional workflow accelerator for hero close-ups | External tool | Pure JSON curve loader producing `FacialPose` (never runs ML inference in headless Chromium) | M | Low | **P2** |
| **Live In-Renderer Raytraced Eye Caustics / Subsurface Scattering** | Offline film (Arnold/RenderMan/Manuka) | Physically exact iris caustics & tear refraction | Full spectral path tracing | Marginal gain at 1080p vertical/16:9 shot distance | Infeasible | **Do not implement.** Use baked radial iris caustic lobe + clearcoat cornea specular approximation instead | XL | Prohibitive (WebGL2 Chromium) | **P3 (skip)** |
| **Per-Frame Mesh Simulation / Tension Solver on CPU for Full High-Poly Face** | Offline VFX muscle sims | Physical skin sliding | Iterative FEM/XPBD skin solve across 10k+ face verts | Too slow & memory-heavy for parallel headless workers | Poor perf-quality ratio | **Do not implement.** Replace with AU-driven wrinkle normal weights + corrective morphs | XL | High | **P3 (skip)** |

> **Determinism guarantee (all adopted techniques):** Every solver (`FACSSolver`, `JaliLipSync`, blink scheduler, saccade generator, eyelid follower, RBF corrective evaluator, wrinkle weight packer) is a **pure function** of `(config, seed, sceneTimeSec)` where `sceneTimeSec = useCurrentFrame() / fps`. Zero `useFrame()`, zero `Math.random()`, zero mutable frame-to-frame state, zero cross-frame temporal accumulation. Pre-scheduled blink/saccade event lists are deterministically derived from `(characterId, sceneId, cueHash)` via the existing seeded PRNG.

---

## 4. Numbered Engineering Requirements (`R-FAC-NN`)

- **R-FAC-01 — Canonical Hybrid Face Rig Architecture (P0):** Replace `HeadAndFace.tsx`'s flat decal-only head for `hybrid-3d` profiles with a sculpted anatomical head geometry (eye sockets, zygomatic arches, brow ridge, nose, philtrum, lips, chin, inner mouth cavity, upper/lower teeth, tongue) paired with facial bones (`jaw`, `eyeL`, `eyeR`, `lidUpperL/R`, `lidLowerL/R`, `tongueRoot`) and ARKit-52–named morph targets. *Acceptance:* Mesh loads cleanly in WebGL2 (`renderer.capabilities.maxTextureSize` check passes, 0 morph truncation); rotating camera ±90° shows full 3D nose/brow/lip silhouette with zero decal Z-fighting or flatness.
- **R-FAC-02 — ARKit-52 Complete Blendshape Contract (P0):** Support all 52 official `ARFaceAnchor.BlendShapeLocation` keys (7 eye L, 7 eye R, 4 jaw, 23 mouth, 5 brow, 5 cheek/nose, 1 tongue), each clamped `[0..1]`, plus optional sparse corrective targets (e.g., `corr_smile_jawOpen`, `corr_blink_browDown`, `corr_pucker_jawOpen`). *Acceptance:* Unit test verifies 52/52 canonical keys exist in `ARKIT_52_NAMES` and every FACS AU recipe maps strictly to valid keys; `morphTargetInfluences` stays finite and in `[0..1]` for all extreme combined poses.
- **R-FAC-03 — Pure Deterministic FACS Solver & Float Precision (P0):** Provide `solveFacialPose(input, timeSec)` returning continuous floating-point weights (removing V5's `Math.round(v * 20)` quantization in `FacialDecal.ts:341-361`). *Acceptance:* Calling `solveFacialPose` twice at identical `t` or out-of-order (`t=4.2`, `t=0.1`, `t=4.2`) returns bit-identical output; slow 2s fade shows monotonic smooth per-frame delta (`>0` non-staircased) at 30 fps.
- **R-FAC-04 — All 17 Required Emotion AU Recipes (P0):** Define parameterized FACS AU recipes (intensity `[0..1]`, optional left/right asymmetry, recommended eye aperture & head pitch bias) for all 17 emotions below. *Acceptance:* Automated sheet generator renders all 17 emotions side-by-side at close-up 3/4 & front; each recipe activates the exact AU set listed in Table 4.1 with zero conflicting jaw/lid inversions.
- **R-FAC-05 — JALI Dual-Channel Lip-Sync & Coarticulation (P0):** Implement `evalJaliSpeech()` separating **Jaw (JA)** and **Lip (LI)** channels with phoneme dominance classes (`lip-heavy`: `/UW, OW, OY, W, S, Z, SH, CH, F, V/`, `jaw-heavy`: `/AA, AE, AO, EH/`, `bilabial-close`: `/M, B, P/`) featuring anticipation (`leadSec`) and carryover (`trailSec`) envelopes. *Acceptance:* Bilabial `/M,B,P/` cues guarantee full lip seal (`mouthClose ≥ 0.85` or lip gap `< 0.5mm`); lip-heavy `/UW/` before `/AA/` shows measurable early `mouthFunnel`/`mouthPucker` onset 40–100ms prior to cue start.
- **R-FAC-06 — Speech-to-Expression Layering (P0):** Layer speech on top of active emotional pose via (a) non-destructive additive merge for upper face (brows, eyes, nose sneer, cheek squint), (b) **jaw-budget damping** (`jawFinal = min(1, exprJaw * (1 - 0.65 * speechWeight) + speechJaw)`), and (c) **lip-emotion preservation** (retaining 35–65% of `mouthSmile`/`mouthFrown` corners during vowels while clamping during bilabial closures). *Acceptance:* Speaking `"angry"` retains AU4/AU7/AU9 at ≥90% intensity while articulating syllables; speaking `"happy"` keeps AU6+AU12 visibly legible on vowels and closes cleanly on `/M,B,P/`.
- **R-FAC-07 — Physically Based Eye Anatomy & Cornea Shader (P0):** Render each eyeball with sclera + procedural radial iris + pupil (dynamic dilation `[0.25..0.85]`) + soft dark limbal ring + outer cornea dome (`IOR 1.376`, `clearcoat: 1.0`, `roughness: 0.02–0.05`) using view-ray parallax refraction on UV sampling. *Acceptance:* At 45° oblique close-up, iris exhibits visible inward depth parallax beneath cornea specular highlight and reflects scene HDR/IBL lights dynamically (no hardcoded painted catchlight dot).
- **R-FAC-08 — Tearline / Meniscus & Eyelid–Eyeball Coupling (P1):** Add wet tear-meniscus strips along upper/lower lid margins (`roughness ≤ 0.05`) and couple upper/lower eyelid bones/morphs to eyeball pitch (`upperFollow ≈ 0.55`, `lowerFollow ≈ 0.72` clamped) so lids never reveal floating gaps or clip through the iris/cornea. *Acceptance:* Across full gaze sweep (`yaw ±30°, pitch ±22°`) + blink `0→1`, zero interpenetration pixels appear between cornea and eyelid mesh.
- **R-FAC-09 — Deterministic Stochastic Blinking & Main-Sequence Saccades (P0):** Replace `FacialDecal.ts:193-212` sine loops with (a) pre-seeded blink schedule modulated by cognitive context (`reading`: 1.4–14.4/min, `primary-gaze`: 8–21/min, `conversation`: 10.5–32.5/min; asymmetric close 80–110ms / open 190–260ms; occasional double-blink; gaze-shift-triggered blinks) and (b) ballistic saccades following main-sequence duration (`20 + 2.2 * ampDeg` ms) with fixation holds and 100–200ms **eye-leads-head** anticipation plus VOR stabilization. *Acceptance:* Over 30s simulation, blink rate falls within target band for each mode, no two characters share identical timestamps, and saccade velocity rises sharply then holds steady (zero continuous sine drift).
- **R-FAC-10 — Asymmetry, Micro-Expressions & Timing Envelopes (P1):** Upgrade `ExpressionCue` with `intensity`, `onsetSec`, `holdSec`, `offsetSec`, `asymmetry` (bilateral delta + optional hemiface `leftLagSec`), and `microExpression` flag (40–200ms duration). Default subtle organic asymmetry (`0.04–0.10`) for posed/deliberate states vs. near-symmetric (`≤0.03`) for spontaneous felt emotions. *Acceptance:* A 120ms `microExpression` of `fearful` during `calm` resolves cleanly to apex and returns to `calm` with zero stepping; `suspicious` exhibits asymmetric brow/lid/lip tension.
- **R-FAC-11 — Region-Masked Wrinkle Normal Blending (P1):** Drive 6 facial region weights (`forehead`, `glabella`, `crowsFeetL/R`, `nasolabialL/R`, `noseBridge`, `chin`) from AU activations into a skin shader normal-blend pass (skipped cleanly at LOD2+ or graphic/minimalist style profiles). *Acceptance:* Under raking key light at `AU4 = 1.0`, vertical glabellar creases appear via normal perturbation without altering vertex count; at `AU = 0.0`, skin matches neutral albedo/normal.
- **R-FAC-12 — EmotionalPerformance Coordination Layer (P1):** Introduce a pure deterministic `EmotionalPerformance` evaluator that outputs synchronized `{ face, gaze, headTilt, breathRate, shoulderTension, gestureEnergy, postureBias, blinkMode }` from high-level dramatic beats & cues (with staggered anticipation: eyes → face → head → shoulders). *Acceptance:* Switching from `proud` to `exhausted` triggers coherent chest/shoulder drop, slight downward gaze, heavier lids (`upperEyelid +0.28`), slower saccades, and deeper breathing cadence across the unified rig.
- **R-FAC-13 — Style-Profile Switch & 2D Decal Fallback (P1):** Drive face rendering through `styleProfile.faceRenderMode` (`'hybrid-3d' | 'stylized-3d' | 'decal-2d'`), allowing `ECR`, `Photorealistic`, and `Cinematic Realism` to use full hybrid 3D + wrinkle normals + tearline, while `Graphic/Comic` or `Minimalist` can select the upgraded float-precision 2D decal driven by the *exact same* `FacialPose`. *Acceptance:* Toggling style profile changes rendering fidelity without modifying episode cues or timeline data.
- **R-FAC-14 — Decouple `'faceless'` Policy from Core Engine (P0):** Remove `headMode: 'faceless' | 'restricted'` editorial semantics from core `FaceRig` logic and make face visibility a generic render/project policy flag (`facePolicy?: FacePolicyProvider` or `showFacialFeatures: boolean` injected by the `Projects/` layer, with legacy adapter shim mapping BTD's `headMode === 'faceless'` for all 13 existing episodes). *Acceptance:* Core engine tests run without any BTD/Islamic-history enum references; existing 13 BTD episode files continue to render faceless characters identically via the backward-compat shim.

### Table 4.1 — Canonical AU Recipes for the 17 Required Expressions

*(Values indicate peak normalized AU weights `[0..1]` at `intensity = 1.0`; `L/R` denotes deliberate asymmetry bias.)*

| # | Expression | Primary FACS AUs & Target Weights | Eyes / Gaze / Head Bias | Key ARKit-52 Mapping Hints |
|---|---|---|---|---|
| 1 | `neutral` | Baseline relaxed (`AU0`) | Open, balanced lid follow, neutral gaze | All `0.0`; subtle idle breath/saccade |
| 2 | `happy` | AU6 `0.75` + AU12 `0.85` + AU25 `0.25` (Duchenne) | Slight lower-lid crinkle, bright eye contact, slight head lift | `cheekSquintL/R`, `eyeSquintL/R`, `mouthSmileL/R`, `jawOpen:0.12` |
| 3 | `sad` | AU1 `0.75` + AU4 `0.45` + AU15 `0.70` + AU17 `0.35` | Heavy upper lid (`+0.25`), downward gaze, slight pitch down | `browInnerUp`, `browDownL/R`, `mouthFrownL/R`, `mouthShrugLower` |
| 4 | `angry` | AU4 `0.90` + AU5 `0.35` + AU7 `0.75` + AU23/24 `0.70` | Locked stare, reduced blink, slight chin tuck / forward lean | `browDownL/R`, `eyeWideL/R:0.25`, `eyeSquintL/R`, `mouthPressL/R`, `jawForward:0.2` |
| 5 | `fearful` | AU1 `0.80` + AU2 `0.65` + AU4 `0.55` + AU5 `0.85` + AU20 `0.75` + AU26 `0.40` | Wide sclera show, pupil dilate, rapid micro-saccades, head retract | `browInnerUp`, `browOuterUpL/R`, `eyeWideL/R`, `mouthStretchL/R`, `jawOpen:0.35` |
| 6 | `surprised` | AU1 `0.85` + AU2 `0.85` + AU5 `0.90` + AU26 `0.70` | Wide open eyes, frozen brief fixation, rapid brow spike (onset ~80ms) | `browInnerUp`, `browOuterUpL/R`, `eyeWideL/R`, `jawOpen:0.65` |
| 7 | `disgusted` | AU9 `0.85` + AU10 `0.75` + AU15 `0.35` + AU17 `0.45` + AU7 `0.30` | Narrowed eyes, head pulls back & tilts slightly away | `noseSneerL/R`, `mouthUpperUpL/R`, `mouthFrownL/R`, `eyeSquintL/R` |
| 8 | `curious` | AU1 `0.35` + AU2 `0.55(R)/0.20(L)` + AU25 `0.15` | Alert open eyes, focused gaze lock, slight head tilt (±8°) | `browInnerUp`, asymmetric `browOuterUp`, slight `mouthPucker:0.12` |
| 9 | `confused` | AU4 `0.55` + AU1 `0.40(L)` + AU2 `0.45(R)` + AU7 `0.35` + AU15 `0.20` | Asymmetric brow knit, slight gaze dart, tilted head | Asymmetric `browDown` + `browOuterUp`, `eyeSquintL/R`, `mouthLeft:0.2` |
| 10 | `suspicious` | AU4 `0.45` + AU7 `0.75` + AU14 `0.45(R)` + AU24 `0.30` | Narrowed side-eye gaze (`yaw ±12°`), chin tucked, held still | `eyeSquintL/R`, `browDownL/R`, unilateral `mouthDimpleR`, `mouthPressL/R` |
| 11 | `proud` | AU12 `0.45` + AU17 `0.30` + AU24 `0.20` + soft AU6 `0.20` | Calm steady gaze, slight upward head pitch (+6°), chest lift | Subtle `mouthSmileL/R`, `mouthShrugLower`, relaxed lids |
| 12 | `embarrassed` | AU12 `0.35` (nervous) + AU15 `0.20` + AU24 `0.35` + AU64 `0.60` | Gaze aversion down-side, elevated blink rate, head pitch/yaw turn | Soft `mouthSmile` + `mouthPress`, `eyeLookDown`+`In/Out`, `eyeBlink:0.25` |
| 13 | `relieved` | AU1 `0.35` + AU12 `0.50` + AU25 `0.30` + AU43 `0.40` (soft exhale) | Slow heavy blink/exhale close, tension release, shoulders drop | `browInnerUp:0.25`, `eyeBlink:0.35`, soft `mouthSmile`, `mouthFunnel:0.15` |
| 14 | `frustrated` | AU4 `0.75` + AU7 `0.55` + AU10 `0.30` + AU17 `0.50` + AU24 `0.55` | Brief eye roll/aversion, tight jaw clench, tense sigh | `browDownL/R`, `eyeSquintL/R`, `mouthUpperUp`, `mouthPress`, `mouthShrugLower` |
| 15 | `determined` | AU4 `0.65` + AU7 `0.45` + AU17 `0.45` + AU23/24 `0.60` | Unflinching gaze lock, lower blink rate, chin slightly down & forward | `browDownL/R`, `eyeSquintL/R`, `mouthPressL/R`, `mouthRollLower:0.15` |
| 16 | `exhausted` | AU43 `0.55` (ptotic lid) + AU1 `0.25` + AU15 `0.30` + AU26 `0.30` | Half-closed heavy lids, slow saccades, sluggish long blinks, head sag | `eyeBlinkL/R:0.45`, `jawOpen:0.25`, `mouthFrownL/R`, `browInnerUp:0.2` |
| 17 | `shocked` | AU1 `1.0` + AU2 `1.0` + AU5 `1.0` + AU27 `0.85` (mouth stretch) | Max sclera show above/below iris, dilated pupil, zero blink freeze | `browInnerUp:1`, `browOuterUpL/R:1`, `eyeWideL/R:1`, `jawOpen:0.85`, `mouthStretch:0.3` |

*(Legacy V5 alias mapping: `calm→neutral(0.3)/relieved(0.2)`, `serious→determined(0.35)`, `focused→determined(0.55)`, `stern→angry(0.5)`, `concerned→sad(0.45)+fearful(0.2)`, `somber→sad(0.7)+exhausted(0.2)`, `warm-smile→happy(0.75)`.)*

---

## 5. Proposed Modules, Owned Files & TypeScript Interface Sketch

| Proposed Module / File | Responsibility | Ownership |
|---|---|---|
| `src/engine/facial/facs.ts` | Canonical ARKit-52 list, AU types, 17 emotion recipes + V5 legacy aliases, asymmetry & micro-expression solver | Facial domain |
| `src/engine/facial/jaliLipSync.ts` | JALI JA/LI dual-channel viseme-to-blendshape evaluator, phoneme dominance & coarticulation envelopes, speech-to-expression layering | Facial domain |
| `src/engine/facial/eyeBehavior.ts` | Deterministic context-modulated blink scheduler (Doughty 2001) + main-sequence ballistic saccade & VOR/eye-leads-head generator | Facial domain |
| `src/engine/facial/faceRigSolver.ts` | Unified pure solver combining FACS, JALI, blinks, saccades, eyelid-eyeball tracking, bone outputs, RBF/combo correctives & wrinkle weights | Facial domain |
| `src/engine/facial/eyeShader.ts` | Three.js r174 cornea refraction/parallax shader, iris/limbal/sclera generator, tearline meniscus material | Facial / Shading |
| `src/engine/facial/wrinkleOverlay.ts` | Region-masked wrinkle normal map blending helper injected into skin `MeshPhysicalMaterial` | Facial / Materials |
| `src/engine/facial/emotionalPerformance.ts` | High-level dramatic coordinator mapping beats to `{ face, gaze, head, posture, gesture, breath, blinkMode }` | Facial + Animation |
| `src/engine/character/HeadAndFace.tsx` (update) | Hosts hybrid 3D face mesh + bones + eyes + tearline + style-profile switch to `FacialDecal.ts` | Character |
| `src/engine/character/FacialDecal.ts` (update) | Upgraded unquantized stylized 2D decal renderer consuming `FacialPose` directly | Character (fallback) |
| `src/schema/facial.ts` (new) + `src/schema/rig.ts` (compat shim) | Core universal facial types; moves BTD `'faceless'` policy semantics out to `Projects/BeforeTheDawn/policy.ts` | Schema |

```ts
export type CoreEmotion =
  | 'neutral' | 'happy' | 'sad' | 'angry' | 'fearful' | 'surprised' | 'disgusted'
  | 'curious' | 'confused' | 'suspicious' | 'proud' | 'embarrassed' | 'relieved'
  | 'frustrated' | 'determined' | 'exhausted' | 'shocked';

export type ArkitBlendShapeName =
  | 'eyeBlinkLeft' | 'eyeLookDownLeft' | 'eyeLookInLeft' | 'eyeLookOutLeft' | 'eyeLookUpLeft'
  | 'eyeSquintLeft' | 'eyeWideLeft' | 'eyeBlinkRight' | 'eyeLookDownRight' | 'eyeLookInRight'
  | 'eyeLookOutRight' | 'eyeLookUpRight' | 'eyeSquintRight' | 'eyeWideRight' | 'jawForward'
  | 'jawLeft' | 'jawRight' | 'jawOpen' | 'mouthClose' | 'mouthFunnel' | 'mouthPucker'
  | 'mouthLeft' | 'mouthRight' | 'mouthSmileLeft' | 'mouthSmileRight' | 'mouthFrownLeft'
  | 'mouthFrownRight' | 'mouthDimpleLeft' | 'mouthDimpleRight' | 'mouthStretchLeft'
  | 'mouthStretchRight' | 'mouthRollLower' | 'mouthRollUpper' | 'mouthShrugLower'
  | 'mouthShrugUpper' | 'mouthPressLeft' | 'mouthPressRight' | 'mouthLowerDownLeft'
  | 'mouthLowerDownRight' | 'mouthUpperUpLeft' | 'mouthUpperUpRight' | 'browDownLeft'
  | 'browDownRight' | 'browInnerUp' | 'browOuterUpLeft' | 'browOuterUpRight'
  | 'cheekPuff' | 'cheekSquintLeft' | 'cheekSquintRight' | 'noseSneerLeft' | 'noseSneerRight'
  | 'tongueOut';

export type FaceRenderMode = 'hybrid-3d' | 'stylized-3d' | 'decal-2d';
export type BlinkContextMode = 'primary-gaze' | 'reading' | 'conversation' | 'alert' | 'exhausted';

export interface ExpressionCueV6 {
  atSec: number;
  emotion: CoreEmotion;
  intensity?: number;      // 0..1 (default 1.0)
  onsetSec?: number;       // asymmetric attack
  holdSec?: number;        // sustained apex
  offsetSec?: number;      // release back to base
  asymmetry?: number;      // -1..1 (deliberate left/right hemiface bias)
  leftLagSec?: number;     // 0.02..0.06s organic onset lag
  microExpression?: boolean; // clamps total duration to 0.04..0.20s
}

export interface JaliPhonemeEvent {
  phoneme: string;         // ARPAbet / IPA class
  startSec: number;
  endSec: number;
  jawScale?: number;       // JA override (0..1.5)
  lipScale?: number;       // LI override (0..1.5)
}

export interface FacialPose {
  morphs: Record<ArkitBlendShapeName, number>;
  correctives: Record<string, number>;
  bones: {
    jawPitchRad: number; jawSlideX: number; jawProtrudeZ: number;
    eyeLeftYawRad: number; eyeLeftPitchRad: number;
    eyeRightYawRad: number; eyeRightPitchRad: number;
    lidUpperLeftRad: number; lidLowerLeftRad: number;
    lidUpperRightRad: number; lidLowerRightRad: number;
  };
  pupilDilation: number; // 0.25..0.85
  wrinkles: {
    forehead: number; glabella: number; crowsFeetL: number; crowsFeetR: number;
    nasolabialL: number; nasolabialR: number; noseBridge: number; chin: number;
  };
  styleMeta: { activeEmotion: CoreEmotion; valence: number; arousal: number };
}

export interface EmotionalPerformanceOutput {
  face: FacialPose;
  headOffsetEuler: [number, number, number];
  shoulderLift: number;     // -1 (slump) .. +1 (tense/proud)
  breathRateHz: number;
  gestureEnergy: number;    // 0..1 scalar for upper-body animation layer
  postureLeanRad: number;
}

export interface FacePolicyProvider {
  shouldRenderFacialFeatures(characterId: string, context: unknown): boolean;
}
```

---

## 6. Dependencies to Add / Avoid

| Dependency | Decision | License | Size / Impact | Three r174 / Remotion Compat |
|---|---|---|---|---|
| **Built-in Three.js WebGL2 Morph Targets + `MeshPhysicalMaterial`** | **Use (zero new deps)** | MIT | 0 KB added | Native in `three ^0.174`; supports 52+ morphs via texture arrays |
| **Pure TS FACS / JALI / Blink / Saccade / RBF Solvers** | **Build in-repo** | MIT | ~15–25 KB TS | 100% deterministic, zero native/WASM overhead, Vitest-friendly |
| **`three/examples/jsm` (e.g., `GLTFLoader`)** | **Use as needed** | MIT | Bundled | Official Three.js r174 addon |
| **Epic `OpenRigLogic` (C++/WASM)** | **Avoid at runtime** | MIT (code only; MetaHuman DNA/assets carry UE/Fab EULA) | Heavy WASM + binary DNA build chain | Poor fit for zero-dep Remotion parallel Chromium workers |
| **MediaPipe / TensorFlow.js / ONNX Runtime** | **Avoid in engine** | Apache-2.0 | 5–40 MB models + nondeterministic GPU timing | Breaks headless determinism & fast parallel boot; import offline JSON only |
| **SMPL / FLAME parametric face models** | **Avoid** | Non-commercial research license | Legal blocker | Incompatible with commercial MIT engine |
| **Mixamo rigs / facial packs** | **Avoid** | Proprietary redistribution restriction | Legal blocker | Incompatible with MIT repo distribution |

---

## 7. Risks & Open Questions

1. **Procedural vs. artist-authored sculpted head + ARKit-52 deltas:** Generating 52 high-quality organic blendshapes *purely procedurally* in TypeScript is hard to get out of the uncanny valley for `Photorealistic` and `ECR`. *Question for Stage 1:* Should Stage 1 author a single clean, MIT-licensed CC0/original base head + ARKit-52 `.glb` template (retargetable via skeleton/morph offsets) and fall back to procedural vertex deltas only for stylized modes?
2. **WebGL2 `MAX_TEXTURE_SIZE` & Chromium SwiftShader/ANGLE perf:** Packing 52 morph positions + 52 morph normals for a dense head (>8k verts) multiplies VRAM and vertex fetch cost in headless Chromium parallel workers. *Mitigation:* Cap LOD0 face mesh at ~3.5k–6k quads, consider **position-only morphs** with normal recomputation or sparse delta packing, and measure render time in `generate-previews.mjs`.
3. **Eyelid mesh sliding vs. clipping across diverse head proportions:** Eye-socket curvature differs by sex/age/stylization profile; linear morph blink can pierce the cornea at mid-blink (`0.5`). *Mitigation:* Drive primary close via rotational eyelid bones centered on the eyeball pivot, using morphs only for brow/flesh fold compression.
4. **Indonesian / multilingual JALI phoneme coverage:** JALI's original phoneme table (Edwards et al. 2016) targets English ARPAbet. BTD narrates in Indonesian (strong vowel cadence, rolled `/r/`, prenasalized `/ng, ny/`). *Open question:* Should `jaliLipSync.ts` define a language-agnostic IPA viseme map with preset dictionaries for both EN and ID?
5. **Backward compatibility with 13 BTD episodes:** Legacy episodes pass `headMode: 'faceless'`, 10 `FacialExpression` strings, and 8 `MouthShape` strings (`rig.ts`). The shim layer must preserve identical faceless output while keeping `'faceless'` policy isolated in `Projects/BeforeTheDawn/`.
6. **Eye-shader vs. lighting/IBL dependency:** Realistic cornea specular glints depend directly on Stage 1's **PMREM / HDR IBL environment map** work (currently absent in V5 `LightingRig.tsx`). Until IBL lands, cornea reflections will read flat unless fed a minimal procedural studio softbox `DataTexture` env map.
