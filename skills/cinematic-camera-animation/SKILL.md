---
name: cinematic-camera-animation
description: Direct deterministic 3D cameras with 35mm lens FOV conversion, Quaternion SLERP, occlusion guard, room clamping, and 20+ cinematic shot presets.
---

# Cinematic Camera Animation

## Purpose
Replace static tripod views with motivated documentary camera moves (crane, arc, reveal, fly-through, aerial, pull-back, OTS, POV, chase/wingman) synchronized to narrative beats.

## Key APIs & File Paths
- `src/engine/core/CameraDirector.tsx`: `CameraDirector`, `computeCameraTransform`, `focalLengthMmToFov`, `CameraDirectorProps`, `ComputedCameraTransform`, `CameraRoomBounds`, `CameraFollowTarget`, `CameraTransitionImpulse`
- `src/schema/storyboard.ts`: `CameraShotType`, `CameraKeyframe3D`
- `src/schema/builders.ts`: `createCamera`, `createOtsCamera`, `createInsertPovCamera`

## Minimal Usage
```tsx
const fov = focalLengthMmToFov(35); // ~37.8° vertical FOV (24mm sensor height)
<CameraDirector
  keyframe={scene.camera}
  progress={progress}
  timeSec={timeSec}
  characterPositions={charPositions}
  roomBounds={roomBounds}
/>
```

## Configuration Options
- Presets (`CameraShotType`): `high-angle-establishing`, `wide`, `medium-wide`, `medium`, `close-up`, `ots`, `tracking`, `dolly-push-in`, `foreground-framing`, `orbit`, `chase-cam`, `wingman-cam`, `high-speed-flyby`, `macro-orbit`, `blueprint-ortho-transition`, plus v4.0 `crane`, `arc`, `reveal`, `fly-through`, `aerial`, `pull-back`.
- Lens math: `focalLengthMmToFov(focalLengthMm, sensorHeightMm = 24)` clamped to `[12, 78]` degrees.
- Smooth orientation: enable `useQuaternionSlerp` on keyframes to interpolate look-at via unit quaternions without gimbal flip.
- Safety: enable `occlusionGuard: true` with `characterPositions` and `roomBounds` to prevent wall/body blocking.

## Determinism Rule
All interpolation, handheld micro-drift, shake, and transition impulses are pure functions of `progress` (`0..1`) and `timeSec`. Zero `useFrame()`, zero `Math.random()`.

## Performance Notes
- `computeCameraTransform` is pure JS (zero WebGL)—safe for Node/Vitest unit checks and safe-zone audits.
- Keep one active `<CameraDirector />` inside a single persistent `<ThreeCanvas>`.

