# Engine3D V6 — Animation & Rendering Industry Benchmark

> **Status:** Stage 0 Chief Technical Director synthesis (validated from `research/agent-findings/01..10`).  
> **Runtime reality:** Engine3D targets `three ^0.174.0` (WebGL2) inside Remotion headless Chromium (`--gl=angle` / `swangle`), where every frame renders independently and deterministically from `useCurrentFrame()`. Offline film pipelines (path tracing, FEM muscle simulation, multi-GB mocap databases, progressive TAA) **cannot** run directly; every studio technique below is classified honestly as **Direct** or **Approximation** for WebGL2.  
> **Link hygiene:** URLs cited as `(index/redirect; deep path unverified)` reflect validated domain/publication references from Stage 0 research without fabricating unverified deep slugs.

---

## 1. Character Realism

Industry leaders (**Wētā FX**, **ILM**, **Framestore**, **Epic MetaHuman**, **Disney Animation**) agree that convincing digital humans come from **three foundations working together**, never from polygon count alone:

1. **Allometric Anatomical Proportions & Clean Deformation Topology**
   - Classical canons (Richer/Bammes **7.5-head** realistic default, Loomis **8-head** heroic) calibrated with public-domain **ANSUR II** male/female anthropometry (male `1.756 m`, female `1.628 m`, F/M `0.927`) replace uniform scaling.
   - Concentric deformation edge loops (Hippydrome / Tindall *Art of Moving Points*, MakeHuman `hm08` / Naver **Anny** CC0 topology) around eyes, mouth, nasolabial folds, shoulders, elbows, hips, and knees preserve believable silhouettes at all angles—eliminating V5's tube limbs and razor-flat box shoulders.
   - **Shape hierarchy & asymmetry:** 70/30 primary/secondary/tertiary mass distribution plus subtle deterministic bilateral asymmetry (clavicle drop, brow/ear/nose offsets, seeded per `characterId`) immediately breaks the sterile "CG mannequin" look.
2. **Volume-Preserving Deformation Stack**
   - **Swing-twist decomposition + helper twist bones** distribute humeral, forearm, and thigh roll smoothly across segments, fixing LBS "candy-wrapper" collapse.
   - **Dual Quaternion Skinning (DQS)** (Kavan et al., 2007/2008) provides optional vertex-shader volume preservation on twists/bends (`high`/`ultra` hero LOD0).
   - **Pose-Space Deformation (PSD)** via sparse **RBF corrective morphs** (Lewis et al., 2000; MetaHuman RigLogic pattern) restores deltoid/bicep bulge, clean elbow/knee creases, and armpit volume. *Full neural ML deformers and FEM muscle solvers (Ziva/Wētā tissue) are out of scope for zero-dependency WebGL2.*
3. **Physically Motivated Surface Response (Unified BRDF + Real Hair/Cloth)**
   - **Disney Principled BRDF → OpenPBR Surface** (Burley 2012; ASWF 2024) unifies dielectrics, metals, clearcoat, fuzz/sheen, transmission, and emission under one schema driving `MeshPhysicalMaterial`—replacing V5's hard-coded toon ramp.
   - **Skin:** **Penner pre-integrated `(N·L, curvature)` LUT** (Penner & Borshukov, 2011) replaces V5's flat emissive tint hack with curvature-driven red/orange terminator scatter in one texture fetch, paired with regional melanin/hemoglobin tinting and pore micro-normals/roughness breakup (Donner et al., 2008; MetaHuman). *Multi-pass Separable SSS (Jimenez et al., 2015) is reserved as an optional P2 `ultra` close-up pass.*
   - **Cloth & Hair:** **Charlie microfacet sheen** (Estévez & Kulla, SPI 2017) adds velvet/wool/linen grazing lift; **Marschner / Kajiya-Kay dual-lobe anisotropy** on sculpted ribbon/card hair replaces solid primitive hair blocks.

*Mapped requirements:* `R-BEN-01`, `R-BEN-04`, `R-BEN-06`, `R-BEN-07`, `R-BEN-08`, `R-BEN-09`, `R-CHR-01..12`, `R-MAT-01..05`.

---

## 2. Stylized Realism

The strongest contemporary animated features (**Fortiche *Arcane***, **Sony Pictures Imageworks *Spider-Verse***, **DreamWorks *Puss in Boots: The Last Wish***, **Laika**, **Arc System Works *Guilty Gear Xrd***, **MAPPA**) prove that stylization is **not** a low-effort toon ramp over crude boxes—it is **controlled artistic simplification layered over rock-solid 3D fundamentals**:

- **Value Separation & Theatrical Keying (*Arcane* / Fortiche):** Strong silhouette readability, matte skin roughness floors, deliberate warm/cool shadow tinting, and selective glossy eyes/metals let characters pop immediately against atmospheric backgrounds while keeping PBR-grounded form.
- **Outline Discipline (*Spider-Verse* / *Arcane*):** Uniform thick black inverted-hull outlines make realistic proportions read like plastic toys (directly observed in V5 previews). Film NPR uses **distance-, curvature-, and light-side-modulated dynamic contours**—fading out on lit edges and turned **OFF by default** for `photorealistic`, `cinematic-realism`, `expressive-cinematic-realism`, and `stylized-realism`.
- **Custom / Spherized Face Normals (*Guilty Gear Xrd* / ArcSys):** Blending face vertex normals toward an ellipsoid proxy eliminates blotchy polygon shadow patches in `anime-cinematic` and `graphic-comic` profiles at zero runtime shader cost.
- **Brushstroke Clumps & Surface Breakup (*Last Wish* / *Arcane*):** Sculpted tapered hair/fur ribbon clumps + directional painted roughness/normal stamps convey painterly craft while retaining full 3D parallax.
- **Print & Tactile Style Passes (*Spider-Verse* / Laika):** Luminance-driven halftone dots, cross-hatching, subtle RGB misregistration (`graphic-comic`), Kuwahara/anisotropic brushstroke filtering (`painterly`), and subtle stepped frame cadence ("on twos", 12–15 fps characters over smooth 30 fps camera) are cleanly gated behind **one shared `StyleProfile` parameter contract**—never forked renderers.

*Mapped requirements:* `R-BEN-01`, `R-BEN-03`, `R-BEN-11`, `R-MAT-02`, `R-REN-10`, `R-ANI-10`, `R-FAC-13`.

---

## 3. Facial Performance

Across **Pixar**, **MetaHuman**, **Wētā FX**, **Framestore**, and **Laika**, facial believability is governed by five principles absent from V5's 2D Canvas decal:

1. **Hybrid Anatomical Rig (Bones + FACS/ARKit-52 + Correctives):** Rotational bones handle curved arcs (**jaw**, **L/R eyes**, **upper/lower eyelids**, **tongue root**) so lids never clip corneas during blinks/gaze; **ARKit-52–compatible FACS morph targets** (Ekman & Friesen, 1978/2002) drive cheeks, brows, sneer, pucker, funnel, dimple, and lip stretch; **sparse combo/RBF correctives** fix extreme overlaps (e.g., wide smile + jaw open). *Wētā's full Animatomy/APFS contractile muscle-curve solver is infeasible in WebGL2 and approximated via grouped AU constraints.*
2. **Physically Convincing Eyes:** Dual-layer or parallax-refracted **cornea dome** (`IOR ≈ 1.376`, `clearcoat: 1.0`, `roughness: 0.02–0.05`) over a concave iris with dynamic pupil dilation, dark **limbal ring**, vascularized sclera tint, and wet **tearline/meniscus** locks eyes into HDR/IBL scene lighting—instantly eliminating dead sticker stares. **Eyelid–eyeball tracking** couples lid pitch to gaze pitch automatically.
3. **JALI Dual-Channel Lip-Sync & Speech-Over-Emotion:** Edwards et al. (SIGGRAPH 2016) decouple **Jaw (JA)** from **Lip (LI)** articulation with phoneme-class anticipation/carryover envelopes (bilabials `/M,B,P/` enforce full closure; lip-heavy `/UW,OW,S,F/` anticipate onset). Speech layers additively with **dynamic jaw damping** so emotional upper-face/lip-corner poses stay legible while speaking. Core mapping uses language-neutral IPA with pluggable dictionaries (e.g., EN ARPAbet + ID Indonesian).
4. **Biologically Grounded Blink & Gaze Dynamics:** Deterministic pre-seeded schedules replace sine loops:
   - **Context-modulated blinking** (Doughty, 2001): asymmetric close (~80–110 ms) vs open (~190–260 ms), cognitive-mode rates (reading `1.4–14.4/min`, primary gaze `8–21/min`, conversation `10.5–32.5/min`), double-blinks, and gaze-shift-triggered blinks.
   - **Main-sequence saccades & VOR** (Bahill, Clark & Stark, 1975): ballistic jumps (`dur ≈ 20 + 2.2 × ampDeg` ms) between fixations, micro-saccades, and **100–200 ms eye-leads-head anticipation**.
5. **Asymmetry, Micro-Expressions & Tension Wrinkles:** Full float-precision evaluation (removing V5's 21-step `Math.round(v*20)` quantization) enables deliberate vs spontaneous asymmetry, 40–200 ms micro-expression leakage, 17 canonical emotion recipes, and **region-masked wrinkle normal blending** (Oat, 2007; Jimenez et al., 2010) on forehead, glabella, crow's feet, and nasolabial folds.

*Mapped requirements:* `R-BEN-05`, `R-BEN-12`, `R-FAC-01..14`, `R-MAT-03`.

---

## 4. Motion Quality

Strong animation combines **biomechanical truth** with **art-directable timing**:

1. **Quantitative Human Gait & Ground Contact (Winter 2009):** Real walks exhibit ~10% × 2 double-support intervals, 4–5 cm vertical CoM "double-bump", M-shaped dual-peak vertical GRF (`1.1–1.25 BW`), ~4° frontal pelvic obliquity, ~8° transverse pelvic rotation, and 12–22° stance loading-response knee flexion. Pairing **arc-length root-motion integration** with **world-space foot-lock pinning** (`heel-strike → flat → toe-off` via analytic IK) eliminates foot sliding on curves and slopes.
2. **Low-Cost Seamless Transitions:** **Quintic inertialization** (Bollo, GDC 2018) replaces dual-clip cross-fades by snapping to the target clip and decaying `(x0, v0)` discontinuity with a zero-overshoot 5th-order polynomial—saving 50% clip evaluation cost and stopping mid-blend foot float. **Phase-indexed procedural pose matching** picks the optimal incoming cycle phase before inertializing. *(Raw mocap Motion Matching per Clavet GDC 2016 is infeasible without an MIT mocap corpus.)*
3. **Deterministic Secondary Motion & Cloth:** Multi-joint **VRM-style Verlet spring bones** (`VRMC_springBone-1.0`) with sphere/capsule body colliders replace V5's 2-DOF scalar springs for hair, tails, straps, and cloaks. Bounded **XPBD compliant cloth** (Macklin et al., MIG 2016; ≤12×12 grid, fixed `dt = 1/60s` with bounded pre-roll/shot bake) delivers weight-faithful fabric folds.
4. **Creature & Vehicle Mechanics:** Hierarchical `SkinnedMesh` quadrupeds (floating scapula glide + stifle/hock hindlimb linkage) and articulated avian wings (humerus/ulna/manus driving shingled feather cards) harness V5's existing `SPECIES_BIOMECHANICS` timing. Wheeled vehicles add curved arc integration, Ackermann steering, and per-wheel terrain contact checks.
5. **Art-Directable Layering & Disney 12 Principles:** A composable `AnimationStack` exposes `physicsWeight` vs `artisticOverrideWeight`, adding anticipation wind-up, volume-preserving squash/stretch (`sx=sz=1/√sy`), Bezier arcs, follow-through multipliers, **object-local hand grip sockets**, stepped variable-rate cadence (`ones`/`twos`/`threes` decoupled from camera), and brief impact smears (`MAPPA`).

*Mapped requirements:* `R-BEN-10`, `R-BEN-11`, `R-ANI-01..12`, `R-ENV-03..05`, `R-ENV-11`.

---

## 5. Visual Development

Film-grade visual development (**ILM**, **Framestore**, **Pixar / Sharon Calahan**, **Roger Deakins**) treats **light, lens, atmosphere, and color science** as one linear system:

1. **Linear HDR Pipeline & Modern View Transform:** Scene renders into a **`HalfFloatType` RGBA `EffectComposer` buffer**, runs bloom, optical CoC DoF, color grading (Exposure, Kelvin WB, ASC-CDL Lift/Gamma/Gain, Saturation, Vignette, deterministic blue-noise dither), and finishes **once** in `OutputPass` using **`THREE.AgXToneMapping`** (default for ECR/Cinematic/Photoreal) with `Neutral` (`Minimalist`/`Graphic`/`Tech`) and `ACESFilmic` (legacy V5 / select stylized presets)—eliminating V5's clipped display-referred CSS overlays.
2. **Coherent Procedural IBL (`PMREMGenerator`):** Baking the active atmospheric sky model (`Sky` Preetham/Hosek-Wilkie or `StylizedSkyDome` + optional `RoomEnvironment` fill) via `THREE.PMREMGenerator.fromScene()` gives metals, eyes, skin, and wet stone truthful indirect sky/ground reflections with **zero external HDRI files**.
3. **Motivated Cinematography & Key:Fill Ratios:** Every key and practical light requires scene motivation (window portal, sun, lamp, candle) expressed in **Kelvin CCT** and photographic **`key:fill` stop ratios** (`1:1` to `16:1`) with negative fill, **3-plane atmospheric depth** (height-exponential fog + Mie scattering + depth-softened volumetric rays), **Cascaded Shadow Maps (CSM)** + deterministic rotated **PCSS** contact-hardening penumbra, and a **deterministic spatial-only `GTAOPass` wrapper** (seeded noise, transparent filtering, `OUTPUT.Off` ambient compositing) for contact darkening.
4. **Physical Optics & Compositional Framing:** Camera FOV derives from `(focalLengthMm, sensorFormat)` (`full-frame`, `super35`, `aps-c`, `anamorphic-2x`); DoF uses thin-lens signed CoC matched to `fStop` and `focusDistance` with deterministic rack focus; handheld motion uses **3-band `1/f` spectral fBm noise** with OU damping scaled by focal length; **aspect-aware composition assist** adapts headroom, lead-room, and safe cores between `9:16` vertical and `16:9` widescreen.
5. **World Craft & Weathering:** Biplanar multi-layer terrain splatting + `textureNoTile` anti-tiling (Quilez), rule-based Voronoi-clumped procedural scatter (*Horizon Zero Dawn* / *Ghost of Tsushima* CPU analog), two-tier vertex wind (*Crysis* / *SpeedTree*), modular trim-sheet architecture (*Skyrim* GDC 2013), and **ORM+Height curvature/AO weathering** eliminate flat, sterile CG primitives.

*Mapped requirements:* `R-BEN-02`, `R-REN-01..14`, `R-CAM-01..12`, `R-MAT-06..09`, `R-ENV-06..12`.

---

## 6. Studio → Principle → Requirement-ID Mapping Table

| Studio / Reference | Core Principle Adopted | V6 Category | Requirement IDs |
|---|---|---|---|
| **Disney Animation** (Burley 2012; Thomas & Johnston 1981; Chiang 2016) | Principled layered BRDF; 12 Principles (arcs, anticipation, squash/stretch, overlap); anisotropic hair lobes | Direct / Approx | `R-BEN-01`, `R-BEN-08`, `R-BEN-11`, `R-MAT-01`, `R-ANI-09` |
| **ASWF / Adobe / Autodesk** (OpenPBR 2024) | Unified slab-based material schema driving both realism and stylized overrides | Approx (TS schema) | `R-BEN-01`, `R-MAT-01`, `R-MAT-02`, `R-MAT-05` |
| **Pixar** (Calahan *Storytelling Through Lighting* 1996; OpenUSD LIVRPS; OpenSubdiv) | Story color script & 3-plane depth; layered `ProjectConfig` composition arcs; clean limit-surface mentality | Direct / Approx | `R-ARC-02`, `R-CAM-09`, `R-CAM-12`, `R-BEN-04` |
| **Epic MetaHuman / 3Lateral** (RigLogic, Eye/Skin standards) | Hybrid bone+FACS rig, dual-layer wet cornea+parallax iris, pore micro-normals, tension wrinkle blending, RBF correctives | Approx (no C++ DNA) | `R-BEN-05`, `R-BEN-06`, `R-FAC-01`, `R-FAC-07`, `R-FAC-11`, `R-CHR-09` |
| **Wētā FX** (digital human landmarks, fur grooms, Animatomy context) | Sculpted anatomical landmarks; groomed fur shells/cards; muscle-coupled AU constraints (full solver rejected) | Approx (no FEM/fluid) | `R-BEN-04`, `R-CHR-03`, `R-ENV-06`, `R-FAC-03` |
| **ILM** (HDRI/IBL, MaterialX weathering, ACES/AgX) | PMREM IBL; curvature/AO/height-lerp procedural wear; linear HDR view transform | Direct / Approx | `R-BEN-02`, `R-REN-01..03`, `R-MAT-06`, `R-CAM-06..07` |
| **Framestore** (*Gravity* lighting, *Paddington* fur) | Physical key motivation & tight shadow bounds; soft crevice contact AO; shell/fin fur on hero creatures | Approx | `R-BEN-02`, `R-BEN-12`, `R-REN-06..07`, `R-ENV-06` |
| **Sony Pictures Imageworks** (Estévez & Kulla 2017; *Spider-Verse*) | Charlie cloth sheen; dynamic light-faded ink contours; halftone/print pass; stepped "on twos" variable cadence | Direct / Approx | `R-BEN-03`, `R-BEN-07`, `R-BEN-11`, `R-MAT-05`, `R-ANI-10` |
| **Fortiche** (*Arcane*) | Value separation & theatrical keying; warm/cool shadow lift; 12 fps FX over smooth bodies; painted roughness breakup | Approx | `R-BEN-03`, `R-BEN-11`, `R-MAT-02`, `R-ANI-10` |
| **DreamWorks** (*Puss in Boots: The Last Wish*) | Tapered brushstroke clump hair/locks; stamp-map painterly breakup | Approx | `R-BEN-08`, `R-BEN-11`, `R-MAT-02` |
| **Laika** (modular split-face stop-motion) | Decoupled upper/lower facial expression channels; optional matte clay/felt micro-normal + stepped timing | Approx | `R-FAC-04`, `R-FAC-10`, `R-BEN-11` |
| **Arc System Works** (*Guilty Gear Xrd*, Motomura 2015) | Custom / spherized face normals; controlled cel shading bands from shared PBR maps | Direct | `R-BEN-11`, `R-MAT-02` |
| **MAPPA** (*Jujutsu Kaisen* / *Chainsaw Man*) | Dynamic focal-length choreography, whip-pans, impact flash frames & motion smears | Direct | `R-BEN-11`, `R-CAM-04`, `R-CAM-05` |
| **University / Real-Time Graphics Pioneers** (Penner 2011; Jimenez 2012–2016; Kavan 2007; Edwards 2016; Bollo 2018; Macklin 2016; Winter 2009; Doughty 2001; Bahill 1975; Quilez; Lengyel) | Pre-integrated skin SSS; GTAO, mip-bloom, physical CoC, McGuire motion blur; DQS; JALI lip-sync; quintic inertialization; XPBD; quantitative gait; blink/saccade laws; biplanar terrain; fur shells | Direct / Approx | `R-MAT-03`, `R-REN-06..12`, `R-CHR-08`, `R-FAC-05..09`, `R-ANI-02..08`, `R-ENV-06..07` |

---

## 7. Sources

- **BRDF, Sheen, Hair & Color Science:** Burley (2012/2015) *Physically Based Shading at Disney* — https://blog.selfshadow.com/publications/s2012-shading-course/burley/burley2012_notes.pdf ; Estévez & Kulla (2017) *SPI Charlie Sheen* — https://blog.selfshadow.com/publications/s2017-shading-course/imageworks/s2017_pbs_imageworks_sheen.pdf ; ASWF OpenPBR Surface (2024) — https://academysoftwarefoundation.github.io/OpenPBR/ ; Karis (2013) *Real Shading in UE4* — https://blog.selfshadow.com/publications/s2013-shading-course/karis/s2013_pbs_epic_notes_v2.pdf ; Khronos PBR Neutral Tone Mapping (2024) — https://github.com/KhronosGroup/ToneMapping ; Sobotka *AgX* — https://github.com/sobotka/AgX `(redirect/index URL; deep path unverified)` ; Filament Material Guide — https://google.github.io/filament/Filament.html.
- **Skin, Eyes & Scattering:** Donner et al. (SIGGRAPH Asia 2008) *Spectral/Chromophore Skin* — https://cseweb.ucsd.edu/~ravir/skin/skin.pdf ; Penner & Borshukov (2011) *Pre-Integrated Skin Shading* — https://www.researchgate.net/publication/324842186_Pre-Integrated_Skin_Shading ; Jimenez et al. (2015) *Separable SSS* — https://github.com/iryoku/separable-sss ; Marschner et al. (2003) *Light Scattering from Human Hair Fibers* — https://www.cs.cornell.edu/~srm/publications/SRM-03-hair.pdf ; Scheuermann (2004) *Hair Rendering* — https://web.engr.oregonstate.edu/~mjb/cs519/Projects/Papers/HairRendering.pdf.
- **Rendering, Shadows, Post-FX & WebGL2:** Three.js r174 Docs (`MeshPhysicalMaterial`, `PMREMGenerator`, `OutputPass`, `GTAOPass` *(requires deterministic wrapper; stock `SimplexNoise` is unseeded)*, `CSM`, `Sky`, `KTX2Loader`, `BatchedMesh`) — https://threejs.org/docs/ ; Jimenez (SIGGRAPH 2014) *Next-Gen Post Processing (CoD: AW)* — https://www.iryoku.com/next-generation-post-processing-in-call-of-duty-advanced-warfare/ ; McGuire et al. (I3D 2012) *Plausible Motion Blur* — https://casual-effects.com/research/McGuire2012Blur/index.html ; Wronski (SIGGRAPH 2014) *Volumetric Fog* — https://bartwronski.com/publications/ ; Golus (2017) *RNM Triplanar Normal Mapping* — https://github.com/bgolus/Normal-Mapping-for-a-Triplanar-Shader.
- **Character Anatomy, Rigging & CC0 Assets:** MakeHuman / MPFB2 (CC0 output) — https://github.com/makehumancommunity/mpfb2 ; Naver **Anny** (Apache-2.0 / CC0 assets) — https://github.com/naver/anny ; Blender Studio Human Base Meshes (CC0) — https://www.blender.org/download/demo-files/ ; ANSUR II (public domain) — https://www.openlab.psu.edu/ansur2/ ; Hippydrome — https://www.hippydrome.com/ ; Kavan et al. (2007/2008) *DQS* — https://doi.org/10.1145/1230100.1230107 ; Allen Chou *Swing-Twist* — https://allenchou.net/2013/05/game-math-swing-twist-interpolation-sterp/ ; `meshoptimizer` — https://meshoptimizer.org/.
- **Facial Performance:** Ekman & Friesen *FACS* — https://www.paulekman.com ; Edwards et al. (SIGGRAPH 2016) *JALI* — https://www.dgp.toronto.edu/~elf/JALISIG16.pdf ; Bahill, Clark & Stark (1975) *Main Sequence Saccades* — DOI `10.1016/0025-5564(75)90075-9` ; Apple ARKit BlendShapeLocation — https://developer.apple.com/documentation/arkit/arfaceanchor/blendshapelocation `(deep path unverified)` ; Oat (2007) Animated Wrinkle Maps `(index reference; deep link unverified)`.
- **Motion, Physics, Creatures & World Building:** Winter (2009) *Biomechanics and Motor Control of Human Movement* — https://onlinelibrary.wiley.com/doi/book/10.1002/9780470549148 ; Clavet (GDC 2016) *Motion Matching* — https://www.gdcvault.com/play/1023280/Motion-Matching-and-The-Road ; Bollo (GDC 2018) *Inertialization* — https://www.gdcvault.com/ `(deep talk slug unverified)` ; VRM `VRMC_springBone-1.0` — https://github.com/vrm-c/vrm-specification/tree/master/specification/VRMC_springBone-1.0 ; Macklin et al. (MIG 2016) *XPBD* — https://dl.acm.org/doi/10.1145/2994258.2994265 ; Óskarsson & Chazot (SIGGRAPH 2023) *Stepped Cadence* — https://dl.acm.org/doi/10.1145/3587421.3595413 ; Quilez *Biplanar* & *No-Tile* — https://iquilezles.org/articles/biplanar/ , https://iquilezles.org/articles/texturerepetition/ ; Burgess (GDC 2013) *Skyrim Modular Kits* — http://blog.joelburgess.com/2013/04/skyrims-modular-level-design-gdc-2013.html ; Lino & Christie (SIGGRAPH 2015) *Toric Space* — https://doi.org/10.1145/2766965.
- **Standards, Architecture & Remotion QA:** OpenUSD — https://openusd.org/release/glossary.html ; AOUSD — https://aousd.org/ ; W3C Design Tokens — https://tr.designtokens.org/format/ ; SemVer 2.0.0 — https://semver.org/ ; Remotion GL Options — https://www.remotion.dev/docs/gl-options ; Remotion GPU — https://www.remotion.dev/docs/gpu ; `odiff` — https://github.com/dmtrKovalenko/odiff ; `pixelmatch` — https://github.com/mapbox/pixelmatch.
- **Studio References (unverified deep slugs noted in `01-industry-benchmark.md`):** Fortiche, SPI Imageworks, Framestore, Wētā FX, ILM, MAPPA, DreamWorks SIGGRAPH talks, ArcSys GDC 2015, Laika stop-motion interviews — cited conceptually only where no direct PDF URL was resolved.
