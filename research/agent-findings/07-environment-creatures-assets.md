# Stage 0 Research Findings: Environment, Creatures & Universal Assets (Engine3D V6)

**Role:** Environment, Creature & Asset Specialist  
**Prefix:** `R-ENV-NN` | **Target Engine:** `3dstyleanimation` V6 (`three ^0.174`, WebGL2, R3F 9, Remotion `^4.0.286`)

---

## 1. Domain Summary

- **Anatomical Creature Rigs & Secondary Motion:** Replace segmented capsule animals with hierarchical `THREE.SkinnedMesh` rigs (quadruped scapula glide, stifle/hock linkage, avian humerus/ulna/carpometacarpus wing folding) plus deterministic Verlet/spring tail chains.
- **Tactile Surface Detail (Fur & Feathers):** Pair `MeshPhysicalMaterial` sheen/anisotropy with instanced/multi-layer **shells & fins** for short fur, **groomed fur cards** for manes/tails, and **layered feather cards** (primaries, secondaries, coverts) driven by a normalized `wingFold` scalar.
- **Terrain & Procedural World Building:** Upgrade single-texture terrains to **biplanar slope/height/curvature splatting** with stochastic anti-tiling (`textureNoTile`), paired with deterministic rule-graph **procedural placement** (density/slope/biome/Voronoi clumping) and **two-tier GPU vertex-shader wind**.
- **Modular Architecture & Vehicles:** Move from `OutlinedRoundedBox`/`ExtrudeGeometry` kits to **grid-snapped modular kits + trim-sheet UVs + world-space weathering**, and upgrade vehicles with **Ackermann steering**, **4-point terrain suspension**, and **wheel-contact/grounding validation**.
- **Hybrid Procedural + CC0 GLB Asset Pipeline:** Introduce a universal, project-agnostic template registry (`CreatureTemplate`, `VehicleTemplate`, `PropTemplate`, `EnvironmentKit`) supporting **offline-safe CC0 GLB ingestion** (`GLTFLoader` + `MeshoptDecoder` / self-hosted `DRACOLoader`) alongside procedural generators.
- **Per-Frame Remotion Determinism:** Every system computes world state purely as a function `f(timeSec, seed, spec)` from `useCurrentFrame()` (bounded fixed-`dt` simulation or closed-form/analytic vertex shaders), with **zero `useFrame()`**, **zero `Math.random()`**, and **zero inter-frame accumulation**.

---

## 2. Current V5 Gaps (With File Evidence)

- **Primitive Capsule Creatures (`src/engine/animals/ArticulatedAnimal.tsx`, L1–160):** `ArticulatedAnimal` builds horses and 10 other species from `OutlinedCapsule`, `OutlinedSphere`, `OutlinedRoundedBox`, and `OutlinedCylinder` primitives with a rigid 2-joint leg hierarchy (`hip`/`knee`). There is no `SkinnedMesh`, no gliding scapula or stifle/hock distinction, no fur shells/cards, no articulated feather wing folding, and the tail is a single rigid capsule (`L135–137`).
- **Strong Biomechanical Timing Underutilized (`src/engine/animals/animalBiomechanics.ts`, L1–120):** `SPECIES_BIOMECHANICS` already encodes accurate per-species `massKg`, `strideLengthM`, `spineFlexibility`, `quadrupedPhaseOffsets` (e.g., horse diagonal trot `[0, 0.5, 0.5, 0]` vs. camel ipsilateral pace `[0, 0.5, 0, 0.5]`), and `defaultDutyFactor`, plus `DetailedBirdGait` types—providing a strong foundation that V6 can keep and bind to real skeletal rigs.
- **Single-Material Terrain (`src/engine/environment/ProceduralTerrain.tsx`, L1–150):** `getTerrainHeight` is deterministic and Node/Vitest-safe (`L125–150`), but `TERRAIN_PALETTES` (`L35–95`) binds only one `SurfaceTextureKind` and scalar `roughness`/`bumpScale` per preset. There is no slope/height/curvature multi-material blending, no biplanar projection on steep cliffs, and no anti-tiling break-up.
- **Uniform Rejection Scatter & Scalar Wind (`src/engine/environment/InstancedScatter.tsx`, L1–120):** `generateScatterInstances` (`L89–120`) uses `createRng` rejection sampling (`maxAttempts = count * 14`) inside a box with `excludeZones`, rendered via `getStylizedToonMaterial` (`L9`) and a scalar `swayScale` (`L29`). It lacks slope/elevation/moisture suitability masks, Voronoi clumping, LOD switching, and hierarchical trunk→branch→leaf wind weights.
- **Non-Beveled Primitive Architecture (`src/engine/architecture/HistoricalArchitecture.tsx`, L1–120):** Uses `ExtrudeGeometry` (`bevelEnabled: false`, `L64`) and `LatheGeometry` (`L94`) mixed with `OutlinedRoundedBox`/`Cylinder`/`Sphere` toon primitives (`L7–10`). Lacks trim-sheet UV atlasing, standardized grid/socket snapping rules, and world-space dirt/moss/edge wear.
- **Vehicle Contact & Path Limitations (`src/engine/vehicles/historical/vehicleDynamics.ts`, L1–120):** `evaluateWheeledVehicleDynamics` uses `simulateDeterministic` (`L115`) with 4-corner terrain height sampling (`L86–101`) and zero-slip `wheelAngleRad = distanceTraveled / wheelRadius`, which is a solid deterministic start. However, `sampleTerrain` integrates `(cx, cz)` along constant initial `yaw` (`L89–90`) rather than curved heading `heading`, `simulateDeterministic` caps at `30s` (`L116`), and per-wheel Ackermann differential angles, tire squash/camber, and `GLB` chassis/wheel sockets are absent.

---

## 3. Technique Evaluation Table

| Technique | Origin (production/paper, year, URL) | Problem solved | Principle | Why it looks better | Category | Practical Three.js r174 approach | Cost | Perf impact | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Quadruped Scapula & Stifle/Hock Skinned Rig** | Rockstar *RDR2* anatomy workflow / GDC creature rigging (2018, https://gdconf.com/) | Tube legs & pin-jointed shoulders | Floating scapula glides over ribcage; hindlimb stifle (forward) + hock (backward) coupled via analytic IK; 12–18 bone spine/neck/tail | Realistic weight shift, chest volume & stride extension | Approximation | `THREE.SkinnedMesh` + `SPECIES_BIOMECHANICS` phase/duty factors + `ikSolvers.ts` analytic 3-bone hindlimb | L | Low (+15–30 bones/hero) | **P0** |
| **Shells & Fins Short Fur** | Lengyel et al., I3D (2001, https://hhoppe.com/) | Bald plastic surfaces on mammals | Extrude $N$ concentric shells along normals in vertex shader; alpha-taper noise texture per shell index $i/N$; static edge fins at silhouette | Velvety rim fuzz, depth & coat softness without millions of hairs | Direct | `InstancedMesh` (8–16 shells for hero, 0 for distant LOD) + deterministic `onBeforeCompile` / `ShaderMaterial` + procedural fin strip buffer | M | Medium (fill-rate bound; LOD clamp) | **P1** |
| **Groomed Fur & Mane/Tail Cards** | AAA creature groom (*Ghost of Tsushima* / *RDR2* workflows, https://www.gdcvault.com/) | Rigid box manes & tails | Layered alpha-tested curved strip cards with flow-map normals & Kajiya-Kay / `MeshPhysicalMaterial` sheen | Clean backlit silhouette breakup & anisotropic hair sheen | Approximation | Static baked strip `BufferGeometry` + `alphaTest` + deterministic wind/gravity vertex offset via `uTimeSec` | M | Low–Med | **P1** |
| **Articulated Bird Wing & Feather Cards** | Wu & Popović, SIGGRAPH (2003, https://doi.org/10.1145/882262.882359) | Solid plank bird wings | 3-bone arm (humerus/ulna/manus) drives overlapping primary, secondary & covert feather cards via `wingFold` fan curve + aero bend | Feathers spread, twist & shingle naturally during flap/fold | Approximation | Hierarchical `Group`/bone fan math (`index/total` multiplier) + vertex bend from `computeBirdWingCycle(timeSec)` | M | Low | **P0** |
| **Deterministic Verlet Tail / Ear Chain** | Jakobsen / standard Verlet constraint chain (https://thinkinsidethebox.io/) | Stiff capsule tails lacking follow-through | Fixed-`dt` (`1/60s`) Verlet integration + distance relaxation + angle clamp evaluated from `t=0..min(t, maxSimSec)` | Natural whip, lag & settling wave down tail/mane/ears | Direct | Pure TS `simulateDeterministic` chain driving tail bone quaternions (`dt=1/60s`, 4–6 nodes, 3–5 solver iters) | S | Negligible | **P0** |
| **Two-Tier Hierarchical Vegetation Wind** | *Crysis* GPU Gems 3 Ch.16 (2007, https://developer.nvidia.com/) & *SpeedTree* | Robotic uniform tree sway | Vertex colors encode trunk flex (`R`), branch phase (`G`), leaf flutter (`B`); closed-form multi-sine + arc-length preservation evaluated at `uTimeSec` | Organic cascading sway from trunk to fluttering leaves with zero stretching | Direct | `onBeforeCompile` on `MeshStandardMaterial` / `MeshPhysicalMaterial` + `InstancedMesh` world-pos phase shift; zero `useFrame` | M | Very Low (ALU only in VS) | **P0** |
| **Biplanar Terrain Splatting + Anti-Tiling** | Inigo Quilez (2020/2017, https://iquilezles.org/articles/biplanar/, https://iquilezles.org/articles/texturerepetition/) | UV stretching on cliffs & grid tiling | Drop weakest normal axis (2 fetches vs 3) + height/slope/curvature splat masks + `textureNoTile` hash offset blending | Crisp cliff strata, natural grass/rock/snow transitions, zero tiling | Direct | Custom `onBeforeCompile` on `MeshStandardMaterial` (retains Three.js IBL/shadows/fog) with 4-layer splat + Voronoi hash | M | Low–Med (2x vs 3x fetches) | **P0** |
| **Rule-Based Procedural Placement** | Jaap van Muijden, *Horizon Zero Dawn* GDC (2017) & E. Wohllaib, *Ghost of Tsushima* GDC (2021, https://www.gdcvault.com/) | Uniform random scatter | Deterministic spatial grid + jitter + terrain height/slope/moisture rule evaluation + Voronoi clumping + frustum/distance LOD | Natural forest edges, rocky scree, clumped grass tufts | Approximation (CPU TS pre-pass, not GPU compute) | Pure TS deterministic generator (`seed` + terrain sampler) emitting chunked `InstancedMesh` matrices + per-instance tint | M | Low (cached `useMemo` per scene) | **P0** |
| **Modular Grid Kits + Trim Sheets** | Joel Burgess, *Skyrim* GDC (2013, http://blog.joelburgess.com/2013/04/skyrims-modular-level-design-gdc-2013.html) | Repetitive beveled boxes & flat walls | Standardized metric grid + corner pivots + shared trim-sheet PBR atlas + world-space noise grime/moss + seam clutter meshes | Architectural detail, bevel highlights & weathered groundedness | Direct | Procedural/GLB modular kit registry + shared trim-sheet `DataTexture`/CC0 PBR set + world-Y dirt shader hook | L | Low (batched materials) | **P1** |
| **Ackermann Suspension & Wheel Contact** | Marco Monster (2003) + rigid spring-damper | Straight-line yaw & floating/clipping tires | True arc integration `(x,z,heading)` + Ackermann inner/outer steer angles + 4-corner terrain normal & spring compression + radial tire squash | Cars & carts lean into turns, wheels track terrain ruts without slip | Direct | Upgrade `evaluateWheeledVehicleDynamics` with arc RK2/fixed-`dt`, per-wheel steer/compression & contact audit | S | Negligible | **P0** |
| **CC0 GLB + Meshopt/Draco Offline Pipeline** | Three.js `GLTFLoader` + Poly Haven / ambientCG / Smithsonian CC0 (https://threejs.org/docs/) | Low-fidelity procedural hero props & vehicles | Pre-optimize CC0 GLBs (`Meshopt` or `Draco` + `KTX2`), bundle WASM decoders in `public/`, load via `staticFile()` + `delayRender()` | Museum/photoreal silhouettes & PBR detail for hero assets | Direct | `GLTFLoader` + `MeshoptDecoder` (`three/examples/jsm/libs/meshopt_decoder.module.js`) + local `DRACOLoader` singleton | M | Low–Med (asset budget capped) | **P0** |

*Note: GPU compute shaders (HZD / Ghost of Tsushima) are not available in WebGL2 (`three ^0.174`), so procedural placement & Bézier grass blade culling run deterministically once on CPU in `useMemo`, then render via `InstancedMesh` + vertex shaders.*

---

## 4. Engineering Requirements (`R-ENV-01` to `R-ENV-12`)

- **R-ENV-01 (Deterministic Per-Frame Purity):** All creature, vegetation, terrain, vehicle, and asset placement evaluations MUST be pure functions of `(timeSec, seed, spec)` derived from `useCurrentFrame() / fps`. Zero `useFrame()`, zero `Math.random()`, and zero inter-frame state caches. *Acceptance:* Static lint/grep check passes 0 forbidden calls; rendering frame $N$ in isolation matches sequential frame $N$ bit-for-bit in Vitest.
- **R-ENV-02 (Universal Project-Agnostic Asset Registry):** Core engine MUST expose `CreatureTemplate`, `VehicleTemplate`, `PropTemplate`, and `EnvironmentKit` schemas independent of any client project (no hardcoded `btd` tags, pillars, or `fajr-dawn` themes). *Acceptance:* Typecheck passes with `Projects/` removed from import graph.
- **R-ENV-03 (Anatomical Quadruped SkinnedMesh Rig):** Hero quadrupeds (`horse`, `camel`, `ox`, `wolf`, `dog`, `elephant`) MUST support a `SkinnedMesh` skeletal rig with floating scapula translation, 3-segment hindlimb (hip/stifle/hock/fetlock), multi-bone spine/neck, and style-profile material switching (PBR/ECR/Stylized). *Acceptance:* Visual inspection & joint-bound unit test verify zero rigid capsule gaps at max stride extension and zero NaN bone matrices.
- **R-ENV-04 (Articulated Avian Wing & Feather Cards):** Bird species (`eagle`, `dove`, `raven` + extensible templates) MUST rig humerus, ulna, and manus bones driving layered primary, secondary, and covert feather cards parameterized by `wingFold ∈ [0, 1]`. *Acceptance:* At `wingFold = 1` (perched) and `wingFold = 0` (mid-downstroke), feather cards remain shingle-ordered with zero self-intersection artifacts.
- **R-ENV-05 (Deterministic Verlet Secondary Chains):** Tails, manes, ears, banners, and vehicle harness straps MUST evaluate a fixed-`dt = 1/60s` Verlet chain (`simulateDeterministic`) clamped to a bounded window (e.g. `maxLookbackSec = 4.0` using periodic/analytic pre-warm) so long episodes (>30s) remain fast and continuous. *Acceptance:* Evaluating `timeSec = 45.0` completes in `<2ms` and produces smooth wave propagation without popping.
- **R-ENV-06 (Hybrid Fur & Hair Material Pipeline):** Mammals MUST support configurable `FurSpec` (`none` | `physical-sheen` | `shells-and-fins` | `groomed-cards`) scaled by `QualityProfile` (`ultra`/`high` use shells+cards; `medium`/`low` fall back to `MeshPhysicalMaterial` sheen + normal map). *Acceptance:* Frame render time stays within profile budget and silhouette shows continuous fin/card breakup on `high`/`ultra`.
- **R-ENV-07 (Biplanar Multi-Layer Terrain Shader):** `ProceduralTerrain` MUST support up to 4 splat layers blended by world height, surface slope (`normal.y`), and curvature, using biplanar projection and stochastic `textureNoTile` anti-tiling inside `MeshStandardMaterial.onBeforeCompile` (preserving Three.js shadows, fog, and IBL). *Acceptance:* Cliff faces (`slope < 0.55`) show zero UV stretching and flat plains (`48m+`) show zero visible grid repetition.
- **R-ENV-08 (Rule-Driven Deterministic Placement & LOD):** `InstancedScatter` MUST support slope `[min, max]`, altitude `[min, max]`, Voronoi clumping, exclusion zones, distance LOD (`hero`/`mid`/`billboard` or culled), and `maxCountBudget`. *Acceptance:* Vitest verifies 100% deterministic instance transforms for identical seeds and zero instances placed on cliffs exceeding `maxSlope`.
- **R-ENV-09 (Hierarchical Deterministic Vegetation Wind):** Foliage materials MUST consume a shared `WindFieldSpec` (`direction`, `speed`, `gustFreq`, `turbulence`) via vertex attributes (`aTrunkWeight`, `aBranchWeight`, `aLeafPhase`) evaluated analytically from `uTimeSec` with arc-length preservation. *Acceptance:* Adjacent trees sway out-of-phase without branch stretching and match global `WindFieldSpec` direction.
- **R-ENV-10 (Modular Grid Architecture & Trim-Sheet Weathering):** `EnvironmentKit` modular pieces MUST align to a configurable metric grid (`gridUnitM`, corner/bottom pivot), share trim-sheet PBR textures, and support deterministic world-space weathering (ground-contact grime/moss by `worldY` + edge wear). *Acceptance:* Adjacent kit pieces snap with `<1mm` seam tolerance in automated bounding-box assembly tests.
- **R-ENV-11 (Vehicle Arc Kinematics, Ackermann & Contact):** `evaluateWheeledVehicleDynamics` MUST integrate curved paths along live `heading`, compute inner/outer Ackermann front-wheel angles, support unbounded `timeSec` (removing the 30s cap or analytically advancing steady cruise), and report per-wheel ground contact error `< 0.01m`. *Acceptance:* Unit tests confirm zero wheel slip (`|Δθ*r - Δs| < 1e-4`) and exact curved trajectory tracking over 120s.
- **R-ENV-12 (Offline-Safe CC0 GLB Asset Loader):** External `.glb` assets MUST load via a singleton `GLTFLoader` wired with `MeshoptDecoder` and self-hosted `DRACOLoader` (`staticFile('draco/')`), wrapped in Remotion `delayRender()`/`continueRender()` with automatic style-profile material adaptation and bounding-box ground alignment (`minY === 0`). *Acceptance:* Headless Chromium render succeeds with external network disabled (`0` CDN requests).

---

## 5. Proposed Modules, Owned Files & Public TypeScript Interfaces

**Proposed Directory / Owned Files (Engine Core, Project-Agnostic):**
- `src/engine/assets/AssetTemplates.ts` — Universal `CreatureTemplate`, `VehicleTemplate`, `PropTemplate`, `EnvironmentKit` types & registry.
- `src/engine/assets/GlbAssetLoader.tsx` — Offline-safe `GLTFLoader` (`MeshoptDecoder` + local `DRACOLoader` + `delayRender` + material style adapter).
- `src/engine/animals/SkinnedCreatureRig.tsx` — Quadruped & avian `SkinnedMesh` + feather-card + shells/fins renderer.
- `src/engine/environment/TerrainMaterial.ts` — Biplanar + `textureNoTile` + slope/height splat `onBeforeCompile` builder.
- `src/engine/environment/VegetationWind.ts` — Two-tier hierarchical wind vertex shader injection & `WindFieldSpec`.
- `src/engine/architecture/ModularKitBuilder.tsx` — Grid-snapped kit assembly, trim-sheet PBR UV mapper & world-space weathering.
- `src/engine/vehicles/VehicleRig.tsx` — Procedural + GLB wheel/chassis sockets bound to upgraded `vehicleDynamics.ts`.

```ts
export type AssetSourceSpec =
  | { kind: 'procedural'; generatorId: string; params?: Record<string, unknown> }
  | { kind: 'glb'; url: string; compression?: 'none' | 'meshopt' | 'draco'; normalizeHeightM?: number; alignGround?: boolean };

export interface CreatureTemplate {
  id: string;
  archetype: 'quadruped' | 'avian' | 'serpentine' | 'biped-creature';
  anatomy: {
    massKg: number;
    bodyLengthM: number;
    shoulderHeightM: number;
    spineBones: number;
    tailChainNodes: number;
    hasScapulaSlide?: boolean;
    wingFeatherLayers?: { primaries: number; secondaries: number; coverts: number };
  };
  gaitProfileId: string; // references SPECIES_BIOMECHANICS or custom table
  surface: {
    coatType: 'smooth' | 'short-fur' | 'long-fur' | 'feathers' | 'scales';
    furMode: 'none' | 'physical-sheen' | 'shells-and-fins' | 'groomed-cards';
    shellCount?: number;
    shellLengthM?: number;
    defaultColors: { primary: string; secondary: string; accent?: string };
  };
  source: AssetSourceSpec;
  sockets?: Record<'rider' | 'cargo' | 'headgear' | 'harness', [number, number, number]>;
}

export interface VehicleTemplate {
  id: string;
  category: 'wheeled-cart' | 'wheeled-motor' | 'tracked' | 'naval-oar' | 'naval-sail' | 'aircraft';
  dimensions: { wheelbaseM: number; trackWidthM: number; wheelRadiusM: number; lengthM: number };
  suspension: { stiffness: number; damping: number; maxTravelM: number; ackermannSteering: boolean };
  draftSockets?: Array<{ role: 'pull-left' | 'pull-right' | 'center'; offset: [number, number, number] }>;
  source: AssetSourceSpec;
}

export interface PropTemplate {
  id: string;
  category: 'furniture' | 'foliage' | 'rock' | 'tool' | 'machinery' | 'artifact';
  boundingBoxM: [number, number, number];
  pivot: 'bottom-center' | 'center' | 'socket';
  materialPreset: string;
  windSensitivity?: number; // 0..1 for foliage/fabric props
  source: AssetSourceSpec;
}

export interface EnvironmentKit {
  id: string;
  biome: 'temperate' | 'arid' | 'alpine' | 'coastal' | 'urban' | 'interior';
  terrain: {
    layers: Array<{ materialId: string; minSlope: number; maxSlope: number; minHeight: number; maxHeight: number; scale: number }>;
    useBiplanar: boolean;
    antiTiling: boolean;
  };
  wind: { directionRad: number; speedMps: number; gustFreqHz: number; turbulence: number };
  scatterRules: Array<{
    propId: string;
    densityPerSqM: number;
    clumpingVoronoi?: number;
    slopeRange: [number, number];
    heightRange: [number, number];
    lodDistancesM: [number, number, number];
  }>;
  architectureKit?: {
    gridUnitM: number;
    trimSheetPresetId: string;
    weathering: { groundMossHeightM: number; edgeWearStrength: number };
    pieces: Array<{ id: string; footprintCells: [number, number, number]; source: AssetSourceSpec }>;
  };
}
```

---

## 6. Dependencies to Add / Avoid

- **Add (Zero New NPM Packages — Already Bundled in `three ^0.174`):**
  - `three/examples/jsm/loaders/GLTFLoader.js` (MIT) — glTF/GLB parsing.
  - `three/examples/jsm/libs/meshopt_decoder.module.js` (MIT) — Fast geometry decompression, zero external CDN needed.
  - `three/examples/jsm/loaders/DRACOLoader.js` + `three/examples/jsm/libs/draco/` copied to `public/draco/` (Apache-2.0) — Optional fallback for Draco-compressed CC0 GLBs.
  - `three/examples/jsm/utils/BufferGeometryUtils.js` (MIT) — Merging static modular kit pieces & vertex-attribute prep.
- **External CC0 Asset Sources (Build-Time / Curated Registry, MIT-Compatible):**
  - **Poly Haven** (CC0 1.0) — Photorealistic props, foliage, PBR textures, HDRIs.
  - **ambientCG** (CC0 1.0) — Tileable PBR terrain & trim-sheet material maps.
  - **Quaternius / Kenney** (CC0 1.0) — Stylized/modular kits & rigged base creatures.
  - **Smithsonian Open Access** (CC0 1.0) — Museum-grade historical artifacts.
- **Avoid:**
  - **SMPL / SMPL-X / Mixamo redistributed assets** — Non-commercial / redistribution-restricted licenses incompatible with commercial MIT engine.
  - **`@react-three/rapier` / `cannon-es` / `ammo.js`** — Heavy WASM/runtime physics stepping unnecessary when `deterministicKernel.ts` + analytic kinematics already cover suspension, IK, and Verlet chains deterministically.
  - **Runtime CDN fetches (`gstatic.com` Draco, remote HDRIs/GLBs)** — Causes headless Chromium render hangs/flakes.

---

## 7. Risks & Open Questions

1. **WebGL2 Instancing & Fill-Rate Budget for Fur Shells:** Remotion headless Chromium (`--gl=angle`) may suffer slowdowns with >16 shell passes across full-screen creatures; needs empirical benchmark on target GPU/SwiftShader and strict `QualityProfile` capping (`shells = 0` on `low`/`medium`).
2. **Continuous Bounded Verlet Warm-Up (`t > 30s`):** Current `simulateDeterministic` steps from `t=0`; for a 120s episode, stepping 7,200 ticks per frame per tail node wastes CPU. Recommend a sliding pre-warm window `[max(0, t - 3.0), t]` seeded by analytic gait phase at `t - 3.0`, or baking per-shot pose caches in `useMemo`.
3. **Material Style Profile Parity for CC0 GLBs:** Imported CC0 GLBs arrive with photoreal PBR textures (`MeshStandardMaterial`). Converting them cleanly across V6's 10 style profiles (especially Anime/Comic/Painterly vs. ECR/Photorealistic) requires a unified material-remapping hook coordinated with the Shading/Material specialist.
4. **Procedural vs. Authored GLB Decision Boundary:** Should hero creatures (horses, eagles) ship as lightweight procedural `SkinnedMesh` rigs in-repo (zero binary bloat, MIT pure) while complex historical/modern machinery & hero props use optional curated CC0 GLBs? Confirming repo size limits for binary `.glb` assets is open.
