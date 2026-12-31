---
name: deterministic-physics-ik
description: Build zero-dependency deterministic fixed-timestep physics (dt=1/60s), clamped damped springs, secondary motion chains, collisions, and analytic 2-bone/foot/hand/look-at IK solvers compatible with Remotion parallel rendering.
---

# Deterministic Physics & Analytic IK (Engine3D v5.0)

Use this skill for physically believable motion, collisions, object interaction, and skeletal IK in Remotion `@remotion/three` without external WASM physics bundles.

## Core Modules
- `src/engine/physics/deterministicKernel.ts` — `FIXED_PHYSICS_DT = 1/60`, `GRAVITY_MPS2 = 9.81`, `stepSemiImplicitEuler`, `stepVerletNode`, `stepClampedSpringDamper` (`omega * dt <= 1.2`, `dampingRatio >= 0.4`), `normalizeQuatSafe`, `simulateDeterministic`.
- `src/engine/physics/collisions.ts` — `resolvePointGroundCollision`, `resolveCapsuleAABBCollision`, `resolveCharacterProximity`, `resolveHandObjectSurfaceContact`, `resolveBallisticTrajectoryWithBounce`.
- `src/engine/physics/secondaryMotion.ts` — `evaluateSecondarySpringMotion` (8 presets: `hair | cape | cloth-hem | sleeve | belt | strap | bag | hanging-equipment`).
- `src/engine/rigging/ikSolvers.ts` — `solveTwoBoneIK`, `solveFootGroundIK`, `solveArmHandIK` (with forearm twist distribution), `solveLookAtIK`, `solveFullBodyIK`.
- `src/engine/interactions/` — `evaluateObjectInteraction` (11 modes: `pickup | hold | place | carry | push | pull | open-door | close-door | lift | throw | catch`) and `evaluateCharacterInteraction` (8 modes: `handshake | gesture | point | touch-shoulder | help-stand | carry-character | pass-object | group-interact`).

## Non-Negotiable Rules
1. Never use `useFrame()`, wall-clock delta accumulation, or `Math.random()`.
2. Jumping directly to frame `N` must produce the exact same state as stepping sequentially `0..N` (`validateSimulationDeterminism` drift `<= 1e-9`).
3. Transform world-space IK/gaze targets into character-local space (`inverse position, scale, rotationY`) before calling `solveFullBodyIK`.
4. Always keep eye-level `lookAtTarget` heights (`~1.48m` standing) so heads never pitch sharply downward toward `y = 0`.
