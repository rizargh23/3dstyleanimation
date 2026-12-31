---
name: human-locomotion-biomechanics
description: Drive anatomically realistic ~7.3-head human proportions, 29-bone SkinnedMesh deformation, 19-state biomechanical locomotion, CoM balance, sequenced body turns, and quaternion SLERP blending.
---

# Human Locomotion & Biomechanics (Engine3D v5.0)

Use this skill for realistic human anatomy, rigging, walking/running biomechanics, and motion blending while preserving backward compatibility with `stylized-v3`.

## Core Modules
- `src/engine/character/anatomy.ts` — `DEFAULT_PROPORTION_PROFILE = 'realistic-v5'` (`~7.3–7.4` heads tall), `resolveBodyProportions({ profile, sex, build, ageGroup, overrides })`, `computeHeadScaleForAnatomy`, `computeWardrobeFitScale`.
- `src/engine/rigging/skeleton.ts` — `HUMANOID_BONE_ORDER` (29 bones), `BONE_JOINT_LIMITS`, `clampJointEuler`, `buildHumanoidSkeleton`, `computeLocalBoneAnchors`.
- `src/engine/rigging/skinning.tsx` — `createSkinnedBodyGeometry` (4 material groups: torso, neck, legs, arms with CCW outward winding and normalized skin weights summing to `1.0`), `createSkinnedHumanoid`, `applyBonePoseToSkeleton`, `ArticulatedHandMesh`.
- `src/engine/locomotion/humanLocomotion.ts` — 19 states (`standing | idle | walk | fast-walk | jog | run | turn | start-move | stop-move | backward | sidestep | climb-stairs | walk-slope | jump | land | crouch | kneel | sit | stand-up`), symmetric stance sweep, heel-strike → flat-stance → toe-off, running airborne flight phase.
- `src/engine/locomotion/balanceSolver.ts` — `solveWeightAndBalance` (inertial/centrifugal lean, support polygon shift) and `computeSequencedBodyTurn` (eyes → head → neck → chest → pelvis lag).
- `src/engine/locomotion/motionBlender.ts` — `blendLocomotionPoses` (minimum-jerk quaternion SLERP).

## Best Practices
- Call `applyBonePoseToSkeleton` and `computeLocalBoneAnchors` **synchronously inside `useMemo`** (plus `skeleton.update()` in `useLayoutEffect`) so headless Remotion stills never lag by 1 frame.
- Use `proportionProfile: 'stylized-v3'` only when rendering legacy v3.3–v4.0 episodes that require the miniature ~3.6-head look.
