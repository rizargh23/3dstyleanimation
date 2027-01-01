# 03 — Character Modeling, Anatomy & Deformation (Engine3D V6 Stage 0)

**Role:** Character Modeling & Anatomy Specialist  
**Scope:** Anatomical canons, deformation topology, shape language, asymmetry, base-mesh strategy (procedural vs CC0 GLB vs hybrid), skinning/correctives, `CharacterSpec`, LOD pipeline  
**Baseline:** `three ^0.174` (WebGL2), Remotion headless Chromium (`--gl=angle`), 100% deterministic via `useCurrentFrame()`

---

## 1. Domain Summary

- **Adopt a Hybrid Base-Mesh Strategy:** Authored CC0 GLB base mesh derived from MakeHuman `hm08` / Naver **Anny** topology (13,380 body verts, clean animation edge loops, morph targets for lifespan/sex/build/ethnic morphology/FACS) as the V6 primary hero path (LOD0–LOD1), paired with an upgraded landmark-driven procedural `SkinnedMesh` fallback (LOD2–LOD3 crowds, zero-asset tests, legacy `stylized-v3`). Pure procedural SDF/marching-cubes is rejected for hero characters due to bad joint topology and UV seams.
- **Unify Proportions via Classical Canons + ANSUR II:** Replace v5's unverified height math with a continuous allometric canon spanning infant (1.5–4H) → child (5–6H) → adult (7.5H Richer/Bammes realistic default; 8H Loomis heroic; ANSUR II 2012 male/female dimorphism) → elder (subtle kyphosis/volume shifts), modulated by style profile (e.g., 7.3–7.5H ECR, 6.0–6.8H Feature Animation, 3.6H legacy `stylized-v3`).
- **Replace Primitive Torso/Head/Hand Assemblies:** Stop scaling `WardrobeMeshes.tsx` rounded-box torsos over thin tubes and stop using `SphereGeometry` + flat 2D Canvas decals + `OutlinedRoundedBox` noses/ears. Use unified clothed/body topology with real eye sockets, eyeballs, eyelids, lips, nasal alae, ears, sculpted feet, and skinned 5-finger hands.
- **Upgrade the Rig from 29 to ~65–72 Bones (Profile-Tiered):** Add `scapulaL/R`, dual-axis/segment **twist bones** (`upperArmTwist`, `forearmTwist`, `thighTwist`, `shinTwist`) driven by deterministic swing-twist quaternion decomposition, individual finger phalanges (15 per hand on LOD0), jaw, and eye bones — replacing Euler XYZ clamping with anatomical swing-twist cone limits on shoulders/hips.
- **Fix Deformation Volume Loss with Layered Correctives:** Keep Three.js WebGL2 LBS as baseline where fast, add **optional Dual Quaternion Skinning (DQS)** via shader chunk patching (`onBeforeCompile`) for twist/bend volume preservation, and drive glTF morph-target **Pose-Space Deformation (PSD)** via a lightweight deterministic CPU **RBF solver** using WebGL2 texture-backed morph targets.
- **Stay 100% License-Clean & Deterministic:** Use only CC0 1.0 assets (MakeHuman/MPFB2, Anny CC0 subset, Blender Studio Human Base Meshes) and MIT tools (`meshoptimizer`). Strictly reject **SMPL** (non-commercial, no redistribution) and **Mixamo** raw assets (redistribution prohibited). Every deformation, RBF lookup, morph weight, and asymmetry offset is a pure function of `(CharacterSpec, pose, frame)`.

---

## 2. Current V5 Gap Analysis (File Evidence)

| Area | File & Evidence | Observed Defect |
|---|---|---|
| **Proportions & Height Math** | `src/engine/character/anatomy.ts` (`resolveBodyProportions`, `AGE_MOD`, `BUILD_WIDTH_MOD`) | Adult male sums `pelvisY(0.91) + pelvisH*0.5(0.0825) + torso(0.475) + neck(0.095) + head(0.238) = 1.8005 m`, drifting **+4.05 cm** from `rawTotal = 1.76 m` despite comment claiming exact sum. `AGE_MOD` has only 3 buckets (`youth` = uniform `0.85×` height / `0.94×` head ≈ 6.7H; no infant/child/teen allometry). `BUILD_WIDTH_MOD` scales uniformly with no WHR, muscle/fat split, or ethnic morphology vectors. |
| **Tube Body Lofting & UV Seam** | `src/engine/rigging/skinning.tsx` (`appendSkinnedLoft`, `createSkinnedBodyGeometry`) | Purely elliptical cross-sections centered on `x=0`/`hx`/`sx`, `z=0`: torso 6 rings×14 segs (~90 verts), legs 7×12, arms 6×10, neck 3×12. Zero S-curve spine, clavicle, scapula, deltoid, pecs, glutes, Q-angle, gastrocnemius, or tibial crest. Weights are uniform per ring (no inner-vs-outer crease bias). Duplicated UV-seam verts (`s=0`/`s=radialSegs`) followed by `computeVertexNormals()` cause visible shading seams. Zero `morphAttributes`. |
| **Detached Primitive Hands & Feet** | `src/engine/rigging/skinning.tsx` (`ArticulatedHandMesh`); `src/engine/character/rigConfig.ts` (`LIMB_DIMENSIONS`) | Hands are `OutlinedRoundedBox` palms with 2-segment `OutlinedCapsule` fingers mounted *outside* the `SkinnedMesh` (no metacarpal arch, no palm creases, no skinning). Feet remain scaled boot boxes. |
| **Skeleton Limits & Missing Bones** | `src/engine/rigging/skeleton.ts` (`HUMANOID_BONE_ORDER`, `BONE_JOINT_LIMITS`) | 29 bones total: **no twist bones**, **no `scapulaL/R`**, **no jaw/eye/eyelid bones**, only aggregate `fingersL/R` and `thumbL/R` (no phalanges). `clampJointEuler`/`clampJointQuaternion` clamps XYZ Euler angles, introducing gimbal coupling on shoulder/hip balls. |
| **Sphere Head & Flat Decal Face** | `src/engine/character/HeadAndFace.tsx` (`getRealisticHeadGeometry`, `HeadAndFace`) | `SphereGeometry(0.5, 24, 20)` tweaked by 4 `if` statements and front-flattened (`lerp` to `d*0.495`) to stick a flat `polygonOffset` 512px Canvas decal. Nose ridge and ears are `OutlinedRoundedBox`. No eye sockets, eyeballs, eyelids, lips, nasal alae, or ear concha. |
| **Box Torso Wardrobe** | `src/engine/character/WardrobeMeshes.tsx` (`TorsoOutfitMeshInner`, read window lines 1–250); `anatomy.ts` (`computeWardrobeFitScale`) | Garments are stacked `OutlinedRoundedBox`/`OutlinedCylinder` blocks scaled from `LEGACY_TORSO_REFERENCE` by `[tx*0.98, ty*0.78, tz*0.94]`. |
| **Legacy BTD Coupling** | `src/engine/character/rigConfig.ts` (`HEAD_FACE_PRESET`) | `btd-balanced-v3.3` head ratio (`[0.44, 0.52, 0.43]`) and 256→512px decal coordinates live in core rig config instead of a style/project preset. |
| **Visual Preview Evidence** | `docs/assets/previews/comparison/v4-vs-v5-anatomy.jpg` | v5 male & female show **razor-flat horizontal rectangular box torsos** projecting past skinny tube arms, toy-like box nose/ears/beard/hat, and flat painted decal faces; v5 faceless turnaround keeps a blocky torso band over a featureless tube. |

---

## 3. Technique Evaluation Table

| Technique | Origin (production/paper, year, URL) | Problem solved | Principle | Why it looks better | Category | Practical Three.js r174 approach | Cost | Perf impact | Priority |
|---|---|---|---|---|---|---|---|---|---|
| **Authored CC0 Base Mesh (`hm08` / Anny topology)** | MakeHuman/MPFB2 CC0 ([github.com/makehumancommunity/mpfb2](https://github.com/makehumancommunity/mpfb2)); Naver **Anny** (2025, Apache-2.0 code + CC0 assets, [github.com/naver/anny](https://github.com/naver/anny)) | Tube limbs, flat box torsos, missing bony landmarks | 13,380-vert quad-derived base mesh (with clean face/joint loops) exported offline as GLB | Instant clavicle, sternum, ribcage, deltoid, scapula, knee, ankle, ear & facial silhouette quality | External tool + Direct | Bake base mesh + morph deltas offline in Blender to `.glb` (`EXT_meshopt_compression`); load via `GLTFLoader` + `MeshoptDecoder`. Deterministic static asset load. | M | Low–Med (~13k–26k tris LOD0) | **P0** |
| **Parametric Macro/Ethnic Morph Targets** | MakeHuman macrodetails CC0 ([makehumancommunity.org](https://www.makehumancommunity.org/)); Anny WHO-calibrated lifespan space ([arxiv.org/abs/2511.03589](https://arxiv.org/abs/2511.03589) *(unverified ID — see [github.com/naver/anny](https://github.com/naver/anny))*) | Rigid male/female/adult-only shapes; no ethnic or child morphology | Linear blendshape basis `V = V0 + Σ βk Bk` spanning sex, infant→elder age, weight, muscle, height, and normalized ethnic simplex (African/Asian/Caucasian) | True skeletal/cranial & limb-ratio diversity instead of uniform box scaling | Direct | Store delta buffers as glTF morph targets; WebGL2 `WebGLMorphtargets` packs deltas into GPU float textures. Pure function of `CharacterSpec` evaluated once per mount. | M | Low (baked at setup; 0 per-frame cost if frozen) | **P0** |
| **Allometric Proportion Canon + ANSUR II Calibration** | Loomis (*Figure Drawing*, [archive.org](https://archive.org/details/andrew-loomis-figure-drawing-for-all-its-worth) *(unverified mirror)*); Bammes (*Artist's Guide to Human Anatomy*); Richer; **ANSUR II** (2012, public domain, [openlab.psu.edu/ansur2](https://www.openlab.psu.edu/ansur2/)) | `+4.05 cm` height drift; unnatural child/adult ratios | Exact segment sum grounded at `y=0`; 7.5H realistic default (male 1.756 m, female 1.628 m, F/M=0.927), 8H heroic, 1.5–6.5H allometric child curves | Credible silhouettes & relative character heights across ages/builds | Direct | Rewrite `resolveBodyProportions()` using ANSUR II percentile tables & canon multipliers; unit-test `abs(sumParts - totalHeight) < 1e-4`. | S | Negligible (CPU init) | **P0** |
| **Joint & Facial Edge-Loop Topology (3-Curve / Hippydrome)** | B. Tindall, *The Art of Moving Points* ([hippydrome.com](https://www.hippydrome.com/)); Blender Studio Human Base Meshes CC0 ([blender.org/download/demo-files](https://www.blender.org/download/demo-files/)) | Creasing/pinching across elbows, knees, shoulders, eyes, mouth | Concentric loops around orbicularis oculi/oris, nasolabial fold, 3-loop bending hinge spans, quad density concentrated at high-strain zones | Smooth eyelids, smiling cheeks, clean elbow/knee bends without polygon buckling | External tool | Verify/retain concentric loops inside the chosen CC0 GLB (MPFB2/Anny & Blender Studio head reference); author LOD1/LOD2 edge-collapse preserving loops. | M | Neutral | **P0** |
| **Swing-Twist Decomposition & Twist Bones** | M.-L. Allen Chou (*Swing-Twist Interpolation*, [allenchou.net](https://allenchou.net/2013/05/game-math-swing-twist-interpolation-sterp/)); P. Dobrowolski (*Swing-twist decomposition in Clifford algebra*, [arxiv.org](https://arxiv.org/) *(unverified exact ID)*) | "Candy-wrapper" twist collapse on wrist/shoulder/thigh; Euler gimbal lock | Decompose `q = q_swing * q_twist` around bone length axis; distribute `q_twist` fractions (e.g., 0.33/0.66) across helper twist bones | Preserves forearm/bicep/thigh girth during 90–180° pronation & humeral rotation | Direct | Pure deterministic TS helper `decomposeSwingTwist(q, axis)` executed right after pose evaluation / IK before `skeleton.update()`. Zero shader change. | S | Negligible (CPU, 8–12 bones) | **P0** |
| **Primary / Secondary / Tertiary Shape Hierarchy & Natural Asymmetry** | N. Blevins ([artofsoulburn.com](https://www.artofsoulburn.com/articles/primarysecondarytertiary.htm) *(unverified path)*); classical sculpture canons | Toy-like sterile mirrored silhouettes | 70/30 hierarchy: bold silhouette/gestural rhythm (1°), major muscle/garment masses (2°), micro details/scars/folds (3°); seeded left-right micro-offsets (shoulder drop, brow, ear, nose, garment drape) | Breaks uncanny CG symmetry; characters read clearly at 9:16 mobile distance | Direct | Add deterministic seeded PRNG (`hash(characterId)`) micro-asymmetry offsets applied to clavicle rest bias, morph targets, and texture decals; no `Math.random()`. | S | Negligible | **P1** |
| **Dual Quaternion Skinning (DQS)** | Kavan et al., I3D 2007 ([doi:10.1145/1230100.1230107](https://doi.org/10.1145/1230100.1230107)); TOG 2008 ([doi:10.1145/1409625.1409627](https://doi.org/10.1145/1409625.1409627)) | LBS volume collapse under sharp twist/bend | Blend normalized dual quaternions `(q_r, q_d)` instead of 4×4 matrices; antipodal hemisphere flip ensures shortest path | Keeps elbows, wrists, and shoulders plump with minimal extra bones | Approximation | Patch `MeshPhysicalMaterial` / toon material `#include <skinning_vertex>` via `onBeforeCompile` + upload bone dual-quats uniform array (`2×vec4`/bone). Deterministic per-frame from current bone transforms. Note: minor "joint bulging" vs PSD. | M | Low (vertex shader math + 1 CPU pass) | **P1** |
| **Pose-Space Deformation (PSD) + RBF Corrective Morphs** | Lewis et al., SIGGRAPH 2000 ([toronto.edu/~dgp](https://www.dgp.toronto.edu/~dgp/) *(unverified exact PDF URL)*); Epic MetaHuman / RigLogic & ML Deformer ([dev.epicgames.com](https://dev.epicgames.com/documentation/en-us/unreal-engine/ml-deformer-in-unreal-engine)) | Deltoid/pectoral flattening, armpit collapse, knee/hip crease folding | Measure current joint quaternions against K key poses in pose space; Gaussian/multiquadric RBF kernel outputs weights driving corrective morph targets | Approximates sculpted anatomy & sliding muscles (bicep bulge, scapular glide, glute crease) | Approximation (film/UE uses dense RBF or neural nets) | Lightweight pure-TS `solveRbfCorrectives(poseQuats, poseDefs)` returning `morphTargetInfluences[]` for ~12–24 key correctives (shoulder/elbow/hip/knee/wrist). Fully stateless & deterministic per frame. | M–L | Low–Med (12–24 sparse morphs on LOD0 only) | **P1** |
| **Upgraded Landmark-Driven Procedural Lofting (Fallback/Crowd)** | Parametric cross-section spline lofting (internal upgrade of `skinning.tsx`) | Existing tube fallback looks robotic in crowds, tests & zero-asset mode | Super-ellipse / Fourier cross-sections per anatomical station with sagittal S-curve spine, clavicle slope, deltoid flare, calf asymmetry, angular side-weighted joint rings, welded normals | Huge jump over v5 tubes with zero external asset dependency | Direct | Rewrite `createSkinnedBodyGeometry()` for procedural/crowd mode (`lod >= 2` or `meshSource: 'procedural'`), welding seam normals across `u=0/1`. | M | Very Low (~1.8k–3.5k tris) | **P1** |
| **3-Tier Conformed Garment Layering** | Production layered-character workflow (body mask + shell offset + fitted GLB) | `WardrobeMeshes.tsx` flat boxes clipping through body & shoulders | Hide occluded body faces via alpha/vertex mask; conform garment shell along body normals + morph transfer; reserve rigid overlays for buckles/armor/packs | Eliminates rectangular box shoulders and skin poke-through | Approximation (no live cloth sim in base) | Add `garmentLayers[]` referencing skeleton-bound GLB garments or conformed parametric shells with `bodyMaskRegions` bitmask. Keep deterministic secondary drape via existing `secondaryMotion` springs. | L | Low–Med (reduces hidden overdraw) | **P1** |
| **Direct Delta Mush (DDM) Skinning** | Mancewicz et al. 2014 (Rhythm & Hues); Le & Lewis, SIGGRAPH 2019 ([binh.graphics](https://binh.graphics/)) | Automatic artifact smoothing without weight painting | Closed-form precomputed smoothing covariance matrices blended directly at runtime | Very smooth organic creases without manual corrective sculpting | Approximation | Heavy per-vertex covariance storage & custom matrix shader; **poor fit** for WebGL2 payload vs DQS + 12–24 authored RBF correctives. | XL | High (RAM + ALU) | **P3** (Defer) |
| **Pure SDF / Metaball Marching-Cubes Body** | Implicit surface modeling (Lorensen & Cline 1987) | Seamless organic blending of limbs | Evaluate SDF on 3D grid → extract triangles at runtime | Soft organic silhouettes | Poor perf-quality ratio | Slow CPU extraction, irregular triangles, poor animation edge loops, broken UVs. Use *only* optionally for stylized props/blobs, never human characters. | L | High (CPU build + bad topo) | **Reject** |
| **ML Deformer / Real-Time Tetrahedral Muscle Sim** | Epic Games ML Deformer / Ziva VFX | Film-grade sliding fat, fascia & muscle dynamics | Neural inference or FEM tet solve over thousands of frames | Highest anatomical realism | Infeasible (for zero-dep headless WebGL2 MIT engine) | Heavy runtime ML/physics deps, training pipeline & frame-history state break lightweight MIT/Remotion constraints. Approximate via RBF correctives + normal maps. | XL | Very High | **Reject** |

---

## 4. Engineering Requirements (`R-CHR-NN`)

All requirements are **100% deterministic**: given identical `(CharacterSpec, PoseState, frameIndex)`, vertex positions, normals, morph weights, and bone matrices must be bit-identical across parallel Remotion worker frames (zero `useFrame()`, zero `Math.random()`, zero cross-frame accumulation).

- **R-CHR-01 (Exact Grounded Allometric Proportions):** `resolveBodyProportions(spec)` shall satisfy `|pelvisY + pelvisHeight * 0.5 + torsoLength + neckLength + headHeight - totalHeight| <= 1e-4` (fixing v5's +4.05 cm drift) and ground soles at `y = 0 ± 1e-4` across all `ageGroup` (`infant`, `toddler`, `child`, `adolescent`, `adult`, `elder`), `sex`, `build`, and `styleProfile` combinations. *Acceptance:* Vitest sweep over all preset permutations passes exact-sum and foot-grounding assertions.
- **R-CHR-02 (Classical Canon & ANSUR II Baseline):** Adult realistic defaults shall follow ANSUR II means (male `1.756 m`, female `1.628 m`, F/M ratio `0.927 ± 0.01`, ~7.5H Richer/Bammes canon; optional `8.0H` heroic canon); child tiers shall scale cranium-to-body ratio allometrically (`infant ≤ 3.5H`, `child ≈ 5.0H`, `adolescent ≈ 6.5H`). *Acceptance:* Automated canon ratio tests verify head-to-body ratio bounds for each age tier.
- **R-CHR-03 (Hybrid Base-Mesh Loader & Fallback):** Engine3D shall load an authored CC0 GLB base mesh (`hm08`/Anny-derived, ≤15k verts LOD0, `EXT_meshopt_compression`) when `meshSource !== 'procedural'`, and seamlessly fall back to an upgraded landmark-driven procedural `SkinnedMesh` when `meshSource === 'procedural'` or in headless unit tests without GLB I/O. *Acceptance:* Same `CharacterSpec` renders valid non-empty `SkinnedMesh` bounds and finite normals in both modes; preview sheet confirms absence of flat-box torso shoulders.
- **R-CHR-04 (Clean Deformation Topology & Welded Seam Normals):** Hero GLB (`LOD0`) shall preserve concentric edge loops around eyes, mouth, nasolabial fold, shoulder, elbow, wrist, hip, knee, and ankle, and include separate eyeball/eyelid/teeth/tongue sub-meshes when `headMode === 'facial'`. Procedural fallback shall weld normals across the UV wrap seam (`dot(n_0, n_last) > 0.999`). *Acceptance:* Automated geometry audit validates zero NaN normals, manifold joint loops, and seamless normal continuity at UV wrap.
- **R-CHR-05 (Parametric Identity & Ethnic Morphology):** `CharacterSpec` shall expose continuous normalized parameters for `height`, `weight`, `muscle`, `ageYears` (0.5–95), `sexPresentation` (0–1), `ethnicBlend` (`african`, `asian`, `caucasian` simplex summing to `1.0 ± 1e-4`), and independent `faceStructure` offsets (jaw width, brow ridge, nose bridge/width, cheekbone height, eye spacing/tilt, lip fullness). *Acceptance:* Changing each parameter monotonically shifts corresponding bounding/landmark vertices in Vitest snapshot checks without producing inverted faces or NaN values.
- **R-CHR-06 (Natural Seeded Asymmetry):** Characters shall support `asymmetryStrength` (`0.0–1.0`, default `0.35` for ECR/Realistic) driving deterministic hash-seeded (`seed = hash(characterId)`) micro-offsets (clavicle drop `±1.5°`, brow height, ear yaw, nostril/mouth tilt, garment drape bias). Calling twice with identical `characterId` returns identical transforms; `0.0` produces exact bilateral symmetry. *Acceptance:* Determinism + bilateral delta unit test.
- **R-CHR-07 (Skeleton V6 + Swing-Twist Decomposition):** Extend humanoid skeleton profile `'humanoid-v6'` to include `scapulaL/R`, `upperArmTwistL/R`, `forearmTwistL/R`, `thighTwistL/R`, `shinTwistL/R`, `jaw`, `eyeL/R`, and 3-phalanx finger chains (keeping `'humanoid-v5'` 29-bone adapter for legacy episodes). Implement pure `decomposeSwingTwist(q, axis)` distributing twist fractions (`0.33/0.66`) to twist bones and applying swing-twist cone limits on shoulders/hips. *Acceptance:* Rotating forearm `120°` distributes twist smoothly with `< 25%` cross-section radius loss (vs LBS collapse) and zero quaternion NaNs.
- **R-CHR-08 (Optional Dual Quaternion Skinning Mode):** Provide `skinningMode: 'lbs' | 'dqs'` (default `'dqs'` for `qualityProfile >= 'high'` / hero LOD0, `'lbs'` for crowds/low) implemented via `onBeforeCompile` shader chunk hook compatible with `three ^0.174` WebGL2 and shadow depth pass (`customDepthMaterial`). *Acceptance:* Extreme `160°` forearm twist test renders without candy-wrapper pinching and matching shadow silhouette; `tsc` + WebGL shader compile clean.
- **R-CHR-09 (Deterministic RBF Pose-Space Correctives):** Support `correctiveMorphs` driven by stateless pure-TS `solveRbfCorrectives(boneLocalQuats, rbfConfig)` mapping shoulder/elbow/hip/knee/wrist poses to glTF morph-target weights (`0..1`), capped at `≤24` simultaneous body correctives on LOD0 (`0` on LOD2+). *Acceptance:* Calling `solveRbfCorrectives` with rest pose yields all zeros; full elbow flexion/shoulder abduction yields expected peak weights (`>0.85`); independent random frame order yields bit-identical output.
- **R-CHR-10 (Skinned Articulated Hands & Anatomical Feet):** Replace detached `ArticulatedHandMesh` primitives on LOD0/LOD1 with unified skinned 5-finger hands (15 phalanx bones + opposable thumb saddle joint + palm arch) and anatomical feet (heel, arch, ball/toe pivot, malleolus taper). Retain `ArticulatedHandMesh` only for legacy `stylized-v3`. *Acceptance:* Hand curl poses (`relaxed`, `open`, `pinch`, `power`, `point`) produce continuous crease-free surfaces with zero gaps at knuckles.
- **R-CHR-11 (Conformed Layered Garments & Body Occlusion Mask):** Replace flat-box `TorsoOutfitMeshInner` on V6 hero characters with `garmentLayers[]` (base/mid/outer/accessory) supporting conformed GLB shells bound to the shared skeleton and a `bodyMaskRegions` mask hiding occluded skin beneath clothes. *Acceptance:* No flat horizontal box-top shoulder silhouette in front/side/3-4 turnaround previews; zero skin poke-through on walk/reach/sit stress poses.
- **R-CHR-12 (3-Tier Character LOD & Budget):** Support automatic camera-distance/screen-coverage LOD selection (`lod0`: 13k–22k tris + full face/finger bones + DQS + RBF correctives; `lod1`: 4.5k–8k tris + core twist bones + LBS; `lod2`: 1.2k–2.5k tris + 29-bone procedural/decimated mesh; `lod3`: ≤600 tris silhouette/billboard crowd proxy). Selection must be deterministic from current-frame camera distance (no hysteresis state across frames). *Acceptance:* Render metrics log triangle counts strictly inside tier budgets; identical frame rendered solo or in batch chooses the identical LOD.
- **R-CHR-13 (Backward Compatibility with 13 BTD Episodes):** Legacy `stylized-v3` and `realistic-v5` specs, `HEAD_FACE_PRESET`, `headMode: 'faceless'`, and 29-bone action tracks must continue to map cleanly via an adapter without breaking any of the 13 existing `file:../../engine-3d` episode projects or Vitest 69/69 baseline. *Acceptance:* Legacy adapter unit tests pass; `headMode: 'faceless'` still suppresses all facial features, eyeballs, and sockets cleanly.

---

## 5. Proposed Modules, Owned Files & Public TypeScript Sketch

**New / Upgraded Modules (under `src/engine/character/` & `src/engine/rigging/`):**
- `src/engine/character/characterSpec.ts` — Universal `CharacterSpec` schema, defaults, style-profile overrides, and legacy v3/v5 adapter (`fromLegacyCharacterRef()`).
- `src/engine/character/anatomy.ts` — Rewritten exact-sum allometric canons (Loomis/Bammes/Richer + ANSUR II tables) with `infant..elder` age curves.
- `src/engine/character/baseMeshLoader.ts` — CC0 GLB loader (`GLTFLoader` + `MeshoptDecoder`), morph-target binder, LOD selector, and deterministic cache disposal.
- `src/engine/character/proceduralBodyFallback.ts` — Upgraded landmark-driven super-ellipse loft generator (S-curve spine, clavicle, deltoid, calf, welded seam normals) for crowds/LOD2+/zero-asset mode.
- `src/engine/character/garmentLayers.ts` — Layered conformed garment binding + `bodyMaskRegions` visibility culling.
- `src/engine/rigging/skeletonV6.ts` — Extended ~65–72 bone humanoid rig (`scapula`, twist bones, phalanges, jaw, eyes) + `'humanoid-v5'` 29-bone compat mapper.
- `src/engine/rigging/swingTwist.ts` — Pure quaternion `decomposeSwingTwist()`, cone limits, and deterministic twist-bone distribution.
- `src/engine/rigging/dualQuatSkinning.ts` — Opt-in DQS `onBeforeCompile` patch + depth-material parity helper.
- `src/engine/rigging/psdRbf.ts` — Stateless pure-TS RBF pose-space solver driving corrective morph-target influences.
- `assets/characters/base/` — Versioned CC0 `human-base-v6-lod0.glb` / `lod1.glb` + license manifest (`CC0-1.0.txt`). *(BTD-specific presets, `faceless` policy, `HEAD_FACE_PRESET` move to `Projects/BeforeTheDawn/` or compat shim.)*

```ts
export type CharacterStyleProfile =
  | 'photorealistic' | 'cinematic-realism' | 'expressive-cinematic-realism'
  | 'stylized-realism' | 'feature-animation' | 'anime-cinematic'
  | 'painterly' | 'graphic-comic' | 'fantasy' | 'minimalist' | 'stylized-v3';

export type MeshSourceMode = 'auto' | 'glb' | 'procedural';
export type SkinningMode = 'lbs' | 'dqs';
export type CharacterLodTier = 'lod0' | 'lod1' | 'lod2' | 'lod3';

export interface BodyProportionsSpec {
  canon: 'realistic-7.5h' | 'heroic-8h' | 'stylized' | 'custom';
  ageYears: number;                 // 0.5 .. 95 (drives allometric head/limb curve)
  sexPresentation: number;          // 0 = feminine, 0.5 = neutral, 1 = masculine
  heightMeters: number;             // exact grounded height (ANSUR II default)
  weight: number;                   // 0 .. 1 (body fat distribution)
  muscle: number;                   // 0 .. 1 (hypertrophy, shoulder/calf/arm girth)
  waistToHipRatio?: number;         // optional override
  ethnicBlend: { african: number; asian: number; caucasian: number }; // sum = 1.0
  posturePitchBiasRad?: number;     // e.g., elder thoracic kyphosis
}

export interface FaceStructureSpec {
  mode: 'full-3d' | 'decal-legacy' | 'blank'; // 'blank' supports external faceless policies
  faceWidth: number;      // -1 .. 1
  jawWidth: number;       // -1 .. 1
  chinProjection: number; // -1 .. 1
  browRidge: number;      // -1 .. 1
  cheekboneHeight: number;// -1 .. 1
  eyeSpacing: number;     // -1 .. 1
  eyeTilt: number;        // -1 .. 1
  noseLength: number;     // -1 .. 1
  noseBridge: number;     // -1 .. 1
  noseWidth: number;      // -1 .. 1
  lipFullness: number;    // -1 .. 1
  earSize: number;        // -1 .. 1
  asymmetrySeed: string;  // deterministic hash seed (no Math.random)
  asymmetryStrength: number; // 0 .. 1 (default 0.35 ECR)
}

export type BodyMaskRegion =
  | 'torso-upper' | 'torso-lower' | 'pelvis' | 'upper-arm' | 'forearm' | 'thigh' | 'calf' | 'foot';

export interface GarmentLayerSpec {
  id: string;
  slot: 'base' | 'mid' | 'outer' | 'footwear' | 'headgear' | 'accessory';
  assetUri?: string;               // skeleton-bound GLB (conformed to shared morphs)
  proceduralArchetype?: string;    // fallback conformed shell archetype
  bodyMaskRegions?: BodyMaskRegion[];
  secondaryMotion?: { stiffness: number; damping: number }; // stateless spring profile
  materialOverrideId?: string;     // links to V6 material profile system
}

export interface CharacterSpec {
  id: string;
  styleProfile: CharacterStyleProfile;
  meshSource: MeshSourceMode;
  skinningMode: SkinningMode;
  skeletonProfile: 'humanoid-v6' | 'humanoid-v5';
  lodPolicy: 'auto-distance' | CharacterLodTier;
  body: BodyProportionsSpec;
  face: FaceStructureSpec;
  garmentLayers: GarmentLayerSpec[];
  rigConfig?: { enableTwistBones: boolean; enableRbfCorrectives: boolean; maxCorrectives: number };
}
```

**Recommended LOD Mesh Pipeline (Offline Authoring → Deterministic Runtime):**
1. **Source & Prep (Offline Blender + MPFB2/Anny):** Start from CC0 `hm08`/Anny topology (13,380 verts), clean eye sockets/oral cavity/hands/feet, bind `humanoid-v6` skeleton, author macro + ethnic + facial FACS + 12–24 RBF corrective shape keys, bake `lod0` (~13–22k tris w/ hair/eyes/garments), `lod1` (~4.5–8k tris), `lod2` (~1.2–2.5k tris).
2. **Optimize & Ship:** Quantize + compress via `EXT_meshopt_compression` (target ~0.8–2.5 MB per shared base GLB with all morphs).
3. **Runtime Evaluation (Remotion Per-Frame Pure Pass):** Select LOD from current camera distance → apply static `CharacterSpec` identity morphs + seeded asymmetry once → pose `humanoid-v6` skeleton (IK/locomotion) → `decomposeSwingTwist` to twist bones → `solveRbfCorrectives` + facial/viseme morphs → `skeleton.update()` → render via LBS or DQS shader hook.

---

## 6. Dependencies to Add / Avoid

| Dependency | Status | License | Size / Impact | Three.js r174 Compatibility |
|---|---|---|---|---|
| **MakeHuman / MPFB2 core assets** (`hm08` base mesh, macro/ethnic targets, Face Units) | **Add (as exported GLB data, not runtime pkg)** | **CC0 1.0** (add-on code is GPLv3, but exported output is CC0 — [mpfb2 LICENSE](https://github.com/makehumancommunity/mpfb2)) | ~1–2.5 MB compressed GLB (0 JS bundle cost) | High (`GLTFLoader` native morph targets) |
| **Naver Anny** parametric model (optional offline target/calibration reference) | **Offline Tool Only** | **Apache-2.0** code + **CC0** assets ([github.com/naver/anny](https://github.com/naver/anny)) | 0 runtime JS cost (Python/PyTorch offline only) | High (exports same 13,380-vert topology) |
| **Blender Studio Human Base Meshes** (topology/sculpt reference) | **Offline Reference Only** | **CC0 1.0** ([blender.org/download/demo-files](https://www.blender.org/download/demo-files/)) | 0 runtime cost | High |
| **`meshoptimizer` (`MeshoptDecoder`)** | **Optional Add (if GLB compressed)** | **MIT** ([meshoptimizer.org](https://meshoptimizer.org/)) | `< 30 KB` WASM/JS (~10–15 KB gzip) | Native via `GLTFLoader.setMeshoptDecoder()` |
| **`three/examples/jsm/loaders/GLTFLoader.js`** | **Already bundled** | MIT (Three.js) | 0 new deps | Native r174 |
| **SMPL / SMPL-X / MANO / FLAME** | **AVOID / REJECT** | Non-commercial research; redistribution banned ([smpl.is.tue.mpg.de](https://smpl.is.tue.mpg.de/)) | — | Incompatible with MIT commercial engine |
| **Mixamo characters/animations** | **AVOID / REJECT** | Free compiled use only; **raw redistribution in repos/templates banned** ([helpx.adobe.com](https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html)) | — | Incompatible with open-source template engine |
| **`@gltf-transform/cli`** | **Offline Dev Tool Only (optional)** | MIT | 0 runtime cost | Standard glTF 2.0 optimization pipeline |

---

## 7. Risks & Open Questions

1. **DQS + Shadow Map / Custom Shader Maintenance:** Patching `MeshPhysicalMaterial` with `onBeforeCompile` for Dual Quaternion Skinning must stay synchronized with `customDepthMaterial` (shadows), inverted-hull outline shaders (for anime/comic profiles), and Three.js minor upgrades (`^0.174`). *Mitigation:* Gate behind `skinningMode: 'dqs'` with automated visual regression test on a 160° twist pose; fallback to `'lbs'` + extra twist bone if shader compilation fails in SwiftShader/ANGLE.
2. **Remotion Asset Bundling & Worker Startup:** Large GLBs with 50+ morph targets trigger `WebGLMorphtargets` float-texture packing on first frame per Chromium worker, causing cold-start latency. *Mitigation:* Keep morph sets pruned (separate body macro morphs baked at init vs ~52 facial + ~16 corrective active morphs), compress with `EXT_meshopt_compression`, and preload via Remotion `staticFile()` + `delayRender()` so frames never render uninitialized.
3. **Conformed Garment-to-Morph Parity:** When `CharacterSpec` shifts ethnic/weight/muscle/age morphs on the base body, every garment GLB must carry matching deltas or be vertex-transferred from the body mesh; otherwise poke-through occurs. *Mitigation:* Author a single offline Blender MPFB2/Anny wrap script that auto-transfers shape keys to garments, plus `bodyMaskRegions` culling under covered areas.
4. **Ethnic Morphology Respect & Accuracy:** MakeHuman's 3-axis `african`/`asian`/`caucasian` simplex is a coarse statistical starting point and does not capture regional diversity (e.g., Southeast Asian, Arab/Levantine, South Asian, Indigenous populations) cleanly. *Open question:* Curate additional CC0 regional presets mapped to explicit `faceStructure` + macro offsets, reviewed against anthropometric references rather than stereotypes.
5. **BTD Mirror Compatibility (`@before-the-dawn/engine-3d`):** Splitting `HEAD_FACE_PRESET`, `faceless` policy, and BTD-specific `outfitStyle` guardrails out of core requires a clean compatibility re-export package so all 13 existing episode projects keep building without edits. *Open question:* Confirm whether V6 keeps GLB assets inside the npm package (adding ~2–5 MB) or downloads/hosts them via an optional asset pack.
6. **WebGL2 Float Texture Morph Limits on ANGLE/Software Renderers:** Desktop WebGL2 supports large morph textures, but headless SwiftShader/ANGLE driver limits (`MAX_TEXTURE_SIZE`, `EXT_color_buffer_float`) must be benchmarked empirically with 100+ morph targets during Stage 1 prototyping *(unverified on current CI runner)*.
