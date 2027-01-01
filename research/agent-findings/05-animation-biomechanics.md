# Engine3D V6 Stage 0 — Animation & Biomechanics Findings

## 1. Domain Summary
- **Deterministic Stateless Core:** Every locomotion, IK, inertialization, spring-bone, and cloth evaluation MUST derive bit-identically from `useCurrentFrame()` (`timeSec = frame / fps`) across parallel Chromium workers (`--gl=angle`), with zero `useFrame()`, zero `Math.random()`, and zero unkeyed cross-frame mutable state.
- **Biomechanical Gait Upgrade:** Replace pelvis-relative linear foot sweeps with world-space foot-lock pinning, double-support CoM "double-bump" excursion (4–5 cm), M-shaped dual-peak vertical GRF timing, pelvic obliquity (~4°), pelvic axial rotation (~8°), and stance loading-response knee flexion.
- **Transition & Matching Strategy:** Replace simultaneous dual-pose cross-fades in `motionBlender.ts` with Bollo (2018) quintic polynomial inertialization; mark mocap-driven Motion Matching (Clavet 2016) **Infeasible** (no mocap corpus / Mixamo license conflict) and adopt **phase-indexed procedural pose matching** over arc-length root motion.
- **Secondary Motion & Cloth:** Upgrade 2-DOF scalar springs in `secondaryMotion.ts` to VRM-style (`VRMC_springBone-1.0`) multi-joint Verlet chains with sphere/capsule body colliders, plus bounded fixed-step (`dt = 1/60s`) XPBD cloth simulation deterministically stepped from shot start or pre-baked per shot.
- **Layered Art-Directable Performance:** Introduce a composable `AnimationLayer` / `PerformanceClip` pipeline supporting `physicsWeight` vs `artisticOverrideWeight` blending, Disney 12-principle procedural overrides (anticipation, volume-preserving squash/stretch, arcs, follow-through), object-local hand sockets, and Spider-Verse stepped cadence (`on 1s/2s/3s`) decoupled from smooth camera motion.

## 2. Current V5 Gap Analysis (File Evidence)
- **Foot Sliding & Simplified Gait (`src/engine/locomotion/humanLocomotion.ts`, L140–200):**
  - `evaluateFootGait` sweeps stance feet in pelvis-local Z (`relZ = halfSpan * (1 - 2 * s)`) at fixed `xBase = side * halfWidth`. On curved paths, accelerations, or clip transitions, planted feet slide across terrain.
  - Missing biomechanical signatures: double-support timing (~10% × 2 per walk cycle), 4–5 cm vertical CoM double-bump, M-shaped vertical GRF curve (`1.1–1.2 BW` peaks, `0.8–0.9 BW` trough), ~4° frontal pelvic obliquity, ~8° transverse pelvic rotation, and stance loading-response knee flexion (12–22° walk / 35–45° run).
- **Dual-Evaluation Cross-Fade (`src/engine/locomotion/motionBlender.ts`, L1–77):**
  - `blendLocomotionPoses` evaluates `from` and `to` simultaneously via `minimumJerkWeight` + `slerp` and linearly `lerpVec3`s `leftFoot.position` / `rightFoot.position`, causing mid-blend foot skate, phase mismatch, and 2× pose evaluation cost.
- **Static CoM & Missing Pelvis Mechanics (`src/engine/locomotion/balanceSolver.ts`, L1–112):**
  - `solveWeightAndBalance` only blends `pelvisOffset[0]` (`0.65/0.35`) toward `supportX` and adds static pitch/roll tilt (`atan(a/g)`), without dynamic CoM vaulting or IK pelvis-drop reconciliation. `computeSequencedBodyTurn` (L88–111) provides clean eye→head→neck→chest→pelvis lag and should be kept.
- **IK Without Pinning or Torso Assist (`src/engine/rigging/ikSolvers.ts`, L1–200):**
  - Analytic `solveTwoBoneIK`, `solveFootGroundIK`, and `solveArmHandIK` are deterministic and gimbal-safe, but lack world-space foot-lock state (heel-pivot → flat → toe-pivot → unlock hysteresis) and clavicle/spine reach assist for constrained hand-object contacts.
- **2-DOF Scalar Secondary Springs (`src/engine/physics/secondaryMotion.ts`, L1–160; `src/engine/physics/deterministicKernel.ts`, L1–150):**
  - `evaluateSecondarySpringMotion` simulates only scalar `(pitch, lowerPitch, roll)` capped at `Math.min(12, timeSec)` with no hierarchical bone chains, no sphere/capsule collision, and no cloth topology.
  - `deterministicKernel.ts` provides `FIXED_PHYSICS_DT = 1/60`, `stepVerletNode`, and `stepClampedSpringDamper`, but `SIM_CACHE` keys only by raw string `cacheKey` (no parameter hash guard) and lacks XPBD compliance (`alpha / dt^2`) and collider push-out primitives.
- **World-Axis Hand Contacts (`src/engine/interactions/objectInteraction.ts`, L1–150):**
  - `evaluateObjectInteraction` computes hand targets via world-axis offsets (`center[0] ± sideSpread`), ignoring rotated object grip sockets, wrist orientation, and character root motion during carries.
- **Disconnected Legacy Pose Generator (`src/engine/core/animations.ts`, L1–150):**
  - `computeCharacterPose` drives 31 `CharacterActionType` presets using raw `Math.sin`/`noise1D` Eulers without layer masking, Disney procedural overrides, or stepped-cadence quantization.

## 3. Technique Evaluation Table
| Technique | Origin (production/paper, year, URL) | Problem solved | Principle | Why it looks better | Category | Practical Three.js r174 approach | Cost | Perf impact | Priority |
|---|---|---|---|---|---|---|---|---|---|
| Quantitative Gait Kinematics & GRF | Winter (2009) *Biomechanics and Motor Control of Human Movement*, https://onlinelibrary.wiley.com/doi/book/10.1002/9780470549148 | Weightless sine-wave walks and stiff knees | Double-support (~10%×2), 4–5 cm CoM double-bump, M-curve GRF (1.15 BW), 4° pelvic obliquity, 8° pelvic yaw, stance knee cushioning | Adds palpable body weight, impact absorption, and hip-shoulder counter-torsion | Approximation | Pure analytic curves driven by `cyclePos` & `speedMps` in `humanLocomotion.ts`; deterministic from `timeSec` | M | Negligible (<0.05 ms/char) | P0 |
| World-Space Foot Locking & Heel-Toe Roll | Clavet / Ubisoft (GDC 2016) & standard IK foot locking, https://www.gdcvault.com/play/1023280/Motion-Matching-and-The-Road | Foot skating on turns, speed changes, and slopes | Integrate root path from `t=0`, sample plant event timestamps (`heel-strike`→`toe-off`), lock world XZ+Y pin via `solveFootGroundIK` + pivot roll | Zero ground sliding; crisp heel-strike and toe push-off contact | Direct | Deterministic plant-event sampler from path history + `solveFootGroundIK` + ankle roll pivot | M | Low (<0.1 ms/char) | P0 |
| Arc-Length Root Motion Integration | Perry/Winter kinematic path integration (2009), https://onlinelibrary.wiley.com/doi/book/10.1002/9780470549148 | Desync between clip stride speed and character root translation | Integrate `velocity(t)` in fixed `dt=1/60s` from `t=0` to obtain exact `distanceTraveled(t)` & heading for gait phase | Stride length always matches ground displacement regardless of acceleration | Direct | Pure fixed-step integration of `RootMotionTrack` keyed by clip/shot ID; cached or analytic closed-form for piecewise accel | S | Negligible | P0 |
| Quintic Inertialization | Bollo, *GDC 2018* (Gears of War), https://www.gdcvault.com/ (exact talk slug unverified) | 2× blend eval cost, mid-blend foot float, and abrupt pops on clip cuts | Jump directly to target pose; decay `(x0, v0)` discontinuity via 5th-order zero-overshoot polynomial (`a0 = (-8*v0*t1 - 20*x0)/t1^2`) | Smooth C² velocity/accel continuity on cuts without ghosting or dual-clip averaging | Direct | Closed-form per-joint scalar/quat-angle offset evaluator computed purely from transition timestamp `t_switch` and `t` | M | Low (<0.08 ms/char, saves 50% blend eval) | P0 |
| Raw Mocap Motion Matching | Clavet, *GDC 2016* (Ubisoft), https://www.gdcvault.com/play/1023280/Motion-Matching-and-The-Road | Manual state-machine graph explosion | Nearest-neighbor k-d search over multi-GB mocap frames by trajectory + pose features | Fluid naturalistic transitions | Infeasible | No MIT mocap corpus available; violates zero-asset procedural mandate & Mixamo license rules | XL | High RAM/asset | P3 |
| Phase-Indexed Procedural Pose Matching | Approximation of Clavet (GDC 2016) + Bollo (GDC 2018), https://www.gdcvault.com/play/1023280/Motion-Matching-and-The-Road | Transitions between walk/jog/run/turn without foot-phase pop | Select incoming clip start phase that minimizes foot-height/velocity distance to outgoing stance leg, then inertialize residual | Eliminates cross-legged or double-swing transitions on state changes | Approximation | Evaluate 8 candidate phases at `t_switch` using foot-state cost, pick min cost, feed into inertializer | S | Negligible | P1 |
| VRM-Style Verlet Spring Bones | VRM Consortium `VRMC_springBone-1.0` (2022), https://github.com/vrm-c/vrm-specification/tree/master/specification/VRMC_springBone-1.0 | Stiff 2-DOF capes/hair clipping through shoulders/head | Root-to-tip Verlet tail positions with stiffness, drag, gravity, `center` space, rigid bone-length constraint, and sphere/capsule colliders | Natural multi-segment whip, inertia lag, and zero torso/head clipping | Direct | Zero-dep TS Verlet solver stepped at `FIXED_PHYSICS_DT` from `t=0` (or shot bake) driving `THREE.Bone` chains | M | Low (~0.15 ms per 20-joint char) | P0 |
| Deterministic XPBD Cloth | Macklin et al., *MIG 2016*, https://dl.acm.org/doi/10.1145/2994258.2994265 | Rigid-looking robes/cloaks and iteration-dependent PBD stretch | Distance + isometric bending constraints with physical compliance `alpha/dt^2` & Lagrange multipliers; fixed `dt=1/60s` from `t=0` | Realistic fabric drape, folds, and wind ripple independent of mesh density | Approximation | Bounded grid (≤12×12 verts/garment, 2–4 substeps) via deterministic `simulateDeterministic` or pre-baked `Float32Array` per shot | L | Medium (0.4–1.2 ms/garment) | P1 |
| Disney 12-Principles Overrides | Thomas & Johnston (1981) *The Illusion of Life* (procedural game/3D adaptation; print book, no URL) | Robotic physics-only motion lacking expressive weight | Layerable anticipation wind-up, volume-preserving squash/stretch (`sx=sz=1/sqrt(sy)`), quadratic Bezier limb/prop arcs, follow-through | Adds cinematic readability and style-profile range (ECR to Stylized/Anime) | Direct | Post-physics `ArtisticOverrideLayer` operating on root scale, limb arc offsets, and timing curves per style profile | M | Negligible | P1 |
| Stepped Variable-Rate Cadence | Óskarsson & Chazot, *SIGGRAPH 2023* (Spider-Verse), https://dl.acm.org/doi/10.1145/3587421.3595413 | Smooth 30fps CG looks overly floaty for Anime/Graphic/Comic styles | Quantize character pose `sampleTime = floor(t * rateHz) / rateHz` (on 2s=15Hz, 3s=10Hz) while camera/particles remain smooth (1s) | Authentic hand-animated / comic punch without juddering camera pans | Direct | Per-layer `cadenceMode` (`ones|twos|threes|adaptive`) quantizing evaluation time before pose/IK solve | S | Zero (reduces eval work on held frames) | P1 |
| Hand-Object Contact & Socket IK | Standard dual-space IK + `objectInteraction.ts` extension | Floating/clipped props when character turns or walks while carrying | Transform object-local grip sockets into world space; lock wrist quat + `solveArmHandIK`; drive carry bounce from pelvis accel | Solid non-slipping grip during walks, door swings, and two-handed lifts | Direct | `GripSocketSpec` in object local space → `solveArmHandIK` + `resolveHandObjectSurfaceContact` + spring carry lag | M | Low (<0.08 ms/char) | P0 |

## 4. Engineering Requirements
- **R-ANI-01 (Frame-Independent Determinism):**
  - *Spec:* Every animation, IK, inertialization, spring-bone, and cloth function MUST accept `timeSec` / `frame` derived from `useCurrentFrame()` and emit zero `useFrame()` or `Math.random()` calls.
  - *Acceptance:* Unit test evaluating frame `N` directly vs stepping `0..N` matches within `1e-6` across all bone quaternions, root positions, and cloth vertices.
- **R-ANI-02 (Biomechanical Gait Fidelity):**
  - *Spec:* `humanLocomotion.ts` MUST model double-support timing, CoM vertical/lateral oscillation, M-shaped vertical GRF, pelvic obliquity/rotation, and stance knee flexion.
  - *Acceptance:* Walk (`1.38 m/s`) exhibits `8–12%` × 2 double-support, `0.035–0.055 m` vertical CoM range, `1.1–1.25 BW` GRF peaks with `0.8–0.9 BW` trough, `3–5°` pelvic obliquity, `6–10°` pelvic yaw, and `12–22°` stance knee flexion; Run (`4.35 m/s`) exhibits `dutyFactor < 0.42` and `2.0–3.0 BW` peak GRF.
- **R-ANI-03 (Zero-Slide Foot Locking):**
  - *Spec:* `footLock.ts` MUST pin stance feet in world coordinates derived from integrated root path history and pivot across `heel-strike` → `flat-stance` → `toe-off` via `solveFootGroundIK`.
  - *Acceptance:* Across straight, curved (`yawRate <= 2 rad/s`), and sloped (`<= 25°`) walks, planted foot world XZ displacement during `planted === true` stays `< 0.002 m`.
- **R-ANI-04 (Arc-Length Root Motion Sync):**
  - *Spec:* Root displacement and heading MUST integrate deterministically at `dt = 1/60s` from `t = 0`, driving gait cycle phase from cumulative `distanceTraveled`.
  - *Acceptance:* Instantaneous root ground speed and gait stride rate agree within `0.01 m/s` across variable-speed ramps (`start-move`, `walk → run`, `stop-move`).
- **R-ANI-05 (Quintic Inertialization Transitions):**
  - *Spec:* `inertialization.ts` MUST replace dual-pose cross-fades with Bollo's quintic polynomial decaying `(x0, v0)` sampled analytically at `t_switch` (`v0` via `dt = 1/60s` backward finite difference) with overshoot clamp (`t1 <= -5*x0/v0` when `x0 * v0 < 0`).
  - *Acceptance:* Clip transitions evaluate only the target clip (`1×` clip eval), reach exact target pose at `t_switch + durationSec`, and show zero overshoot past `[source, target]` bounds.
- **R-ANI-06 (Phase-Matched Locomotion Cuts):**
  - *Spec:* Cyclic locomotion switches MUST score `8` candidate phase offsets on the target clip against current stance-foot world position and velocity before initializing inertialization.
  - *Acceptance:* Switching `walk → run` at any phase produces `< 0.12 m` initial foot-offset jump and zero cross-leg intersection.
- **R-ANI-07 (VRM-Style Verlet Spring Bones):**
  - *Spec:* `springBoneSolver.ts` MUST implement `VRMC_springBone-1.0` root-to-tip Verlet chains (`stiffness`, `dragForce`, `gravityPower`, `gravityDir`, `hitRadius`, `center` frame), bone-length projection, and sphere/capsule collider push-out at `dt = 1/60s`.
  - *Acceptance:* 20-joint hair/cape chains converge deterministically without NaN/explosions (`<= 0.2 ms/char` amortized/baked) and never penetrate head/torso colliders (`penetration === 0`).
- **R-ANI-08 (Bounded Deterministic XPBD Cloth):**
  - *Spec:* `xpbdCloth.ts` MUST solve distance and bending constraints via XPBD compliance (`alpha / dt^2`) and Lagrange multiplier updates at `dt = 1/60s` from shot start (0.5s deterministic pre-roll) or pre-baked `Float32Array`.
  - *Acceptance:* Grids `<= 12×12` vertices with `<= 4` substeps/iterations show `< 3%` edge stretch under sprint wind and seek within `< 2.0 ms/frame` when shot-cached.
- **R-ANI-09 (Disney 12-Principles Override Layer):**
  - *Spec:* `artisticOverrides.ts` MUST apply configurable post-physics anticipation wind-up, volume-preserving squash/stretch (`scaleXZ = 1 / sqrt(scaleY)` clamped `[0.78, 1.28]`), Bezier arc boost, and follow-through scaling driven by active style profile.
  - *Acceptance:* `Photorealistic` defaults `artisticOverrideWeight = 0.0`, `ECR` defaults `0.15`, `Feature Animation`/`Anime Cinematic` allow `0.5–1.0` with exact volume preservation (`sx*sy*sz === 1 ± 0.02`).
- **R-ANI-10 (Stepped Variable-Rate Cadence):**
  - *Spec:* `animationStack.ts` MUST support `cadence: 'ones' | 'twos' | 'threes' | { holdFrames }` by quantizing clip evaluation time (`floor(frame / holdFrames) * holdFrames`) independently of camera, lighting, and particles.
  - *Acceptance:* On `twos` at 30 fps, character bone transforms remain bit-identical across pairs `(0,1), (2,3), ...` while camera transforms advance smoothly every frame.
- **R-ANI-11 (Hand-Object Socket Constraints):**
  - *Spec:* `objectInteraction.ts` MUST support local-space `GripSocketSpec` transforms (position, palm normal, grip pose, dual-hand flag) mapped through object world matrix into `solveArmHandIK`, plus pelvis-acceleration carry bounce.
  - *Acceptance:* Hand-to-socket world gap stays `< 0.005 m` throughout `carry`, `open-door`, and `throw` wind-up while walking or turning.
- **R-ANI-12 (Physics vs Artistic Blend & Legacy Compat):**
  - *Spec:* `AnimationStack` MUST blend layers via `physicsWeight` (`0..1`), `artisticOverrideWeight` (`0..1`), and `BoneMask` SLERP, while keeping `computeCharacterPose()` and `createEpisodeStoryboard()` backward-compatible for all 13 BTD projects.
  - *Acceptance:* Existing Vitest suite (`69/69`) passes untouched and new `AnimationStack` tests verify masked upper-body overlays over lower-body locomotion.

## 5. Proposed Architecture, Keep/Extend/Replace & TypeScript Interfaces
| Status | Existing Module | V6 Action |
|---|---|---|
| **Keep** | `ikSolvers.ts`, `deterministicKernel.ts` (core), `balanceSolver.ts` (`computeSequencedBodyTurn`) | Preserve analytic IK & fixed `1/60s` integrators; extend kernel with parameter-hashed cache & XPBD primitives. |
| **Extend** | `humanLocomotion.ts`, `balanceSolver.ts`, `objectInteraction.ts`, `animations.ts` | Add Winter/Perry gait fidelity, CoM spring reconciliation, object-local `GripSocketSpec`, and wrap legacy actions as `PerformanceClip`s. |
| **Replace** | `motionBlender.ts`, `secondaryMotion.ts` | Replace dual-eval blender with `inertialization.ts` + phase matcher; replace 2-DOF scalar springs with `springBoneSolver.ts` + `xpbdCloth.ts` (keep legacy exports as adapters). |

- **New Owned Files:** `src/engine/animation/{types.ts,animationStack.ts,inertialization.ts,artisticOverrides.ts}`, `src/engine/locomotion/footLock.ts`, `src/engine/physics/{springBoneSolver.ts,xpbdCloth.ts}`.

```ts
export type CadenceMode = 'ones' | 'twos' | 'threes' | { holdFrames: number };
export type LayerBlendMode = 'override' | 'additive' | 'masked';

export interface PhysicsArtisticBlend {
  physicsWeight: number;              // 0 = pure kinematic clip, 1 = full physics (CoM, foot IK, spring/XPBD)
  artisticOverrideWeight: number;     // 0 = neutral realism, 1 = Disney overrides (squash/stretch, anticipation, arcs)
  squashStretchLimit?: [number, number];
  anticipationSec?: number;
  arcBoost?: number;                  // 0..1 Bezier arc exaggeration
  followThroughMultiplier?: number;   // scales secondary spring/cloth lag
}

export interface PerformanceClip {
  id: string;
  source: 'locomotion' | 'action-primitive' | 'ik-interaction' | 'facial-viseme' | 'keyframe-track';
  startSec: number;
  endSec: number;
  loop?: boolean;
  cadence?: CadenceMode;
  inertializeInSec?: number;          // Bollo quintic transition duration (default 0.22s)
  phaseMatchLocomotion?: boolean;
  evaluate: (localTimeSec: number, ctx: ClipEvalContext) => Partial<SkeletonPose>;
}

export interface AnimationLayer {
  id: string;
  priority: number;
  weight: number;                     // 0..1
  blendMode: LayerBlendMode;
  mask?: { includeBones: string[]; feather?: number };
  blendPolicy: PhysicsArtisticBlend;
  clips: PerformanceClip[];
}

export interface FootLockPin {
  side: 'left' | 'right';
  worldPinPos: [number, number, number];
  pivotMode: 'heel' | 'sole' | 'toe' | 'unlocked';
  lockWeight: number;                 // 0..1 smooth unlock ramp
}

export interface SpringBoneChainSpec {
  id: string;
  jointBones: string[];
  centerBone?: string;                // VRMC_springBone-1.0 center space to damp root translation whip
  stiffness: number;
  dragForce: number;
  gravityPower: number;
  gravityDir: [number, number, number];
  hitRadius: number;
  colliderGroupIds: string[];
}

export interface XPBDClothSpec {
  id: string;
  gridCols: number;                   // max 12 (<=144 verts)
  gridRows: number;
  stretchCompliance: number;          // alpha for distance constraints (0 = inextensible)
  bendCompliance: number;             // alpha for isometric bending
  substepsPerFrame: number;           // 2..4 at 60Hz base
  colliderGroupIds: string[];
}

export interface GripSocketSpec {
  hand: 'left' | 'right';
  localOffset: [number, number, number];
  localPalmNormal: [number, number, number];
  gripPose: 'open' | 'power' | 'pinch' | 'point';
}
```

## 6. Dependencies (Add / Avoid)
- **Preferred — Zero New Runtime Dependencies:** Implement `inertialization.ts`, `footLock.ts`, `springBoneSolver.ts`, `xpbdCloth.ts`, `artisticOverrides.ts`, and `animationStack.ts` directly in TypeScript on `three ^0.174` (`Vector3`, `Quaternion`, `Matrix4`) and `deterministicKernel.ts`. Minimizes bundle footprint (~15–25 KB TS), guarantees MIT ownership, and preserves `useCurrentFrame()` determinism.
- **Optional Candidate (Only If External VRM Import Is Added):** `@pixiv/three-vrm-springbone` (**MIT**, compatible with Three.js `r174`); requires wrapping/resetting per frame because its default `update(delta)` mutates scene-graph state in-place.
- **Strictly Avoid:** `rapier3d` / `ammo.js` / `cannon-es` (WASM/mutable world state breaks arbitrary frame seeks and parallel worker determinism), `SMPL` / `SMPL-X` (non-commercial research license incompatible with MIT engine), `Mixamo` asset packs (redistribution prohibited by Adobe Terms).

## 7. Risks & Open Questions
- **Long-Shot XPBD Replay Cost:** Replaying XPBD from `t = 0` on 60s shots (3,600 60Hz steps) per parallel worker frame could cost 50–150 ms on cache miss. Mitigation: reset cloth per shot with a 0.5s deterministic pre-roll, enforce `<= 144` vertices, and provide an optional pre-bake pass to `Float32Array` before `remotion render`.
- **Inertialization Velocity Sampling at Arbitrary Frame Seek:** Stateless frame `N` rendering cannot read cached velocity from frame `N-1`; `inertialization.ts` must evaluate `sourceClip(t_switch)` and `sourceClip(t_switch - 1/60)` on demand, requiring unit tests proving `O(1)` cost without recursive chains on rapid `< 0.25s` cuts.
- **Stepped Cadence vs Temporal Shaders / Motion Blur:** Holding character poses `on 2s/3s` while moving the camera `on 1s` requires zeroing per-object velocity vectors on held frames if V6 adds shader motion blur or TAA, preventing ghosting across held silhouettes.
- **BTD Dual-Policy Head/Face Masking:** Coordinate with Rigging & Facial teams so `AnimationLayer` masks isolate `head/neck/facial` expressions (`faceless` BTD mode vs `facial` V6 ECR mode) without disturbing `expressionCues`/`visemeCues` timing.
