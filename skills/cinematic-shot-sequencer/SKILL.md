---
name: cinematic-shot-sequencer
description: Sequence multi-shot episodes and audit continuity rules for FOV jumps, theme luminance whiplash, 180-degree axis flips, and micro-shots.
---

# Cinematic Shot Sequencer

## Purpose
Assemble beat-level shot timelines programmatically and catch jarring editorial cuts before spending time rendering.

## Key APIs & File Paths
- `src/engine/core/CinematicShotSequencer.ts`: `buildShotSequence`, `sampleShotSequence`, `auditShotContinuity`, `BuiltCinematicShotSequence`, `SampledShotState`, `ShotContinuityIssue`, `ShotContinuityIssueCode`
- `src/schema/storyboard.ts`: `CinematicShotSequence`, `CinematicShotSpec`, `StoryboardScene3D`

## Minimal Usage
```ts
const seq = buildShotSequence(shots);
const sampled = sampleShotSequence(seq, sceneTimeSec);
const issues = auditShotContinuity(storyboard.scenes);
if (issues.length > 0) console.warn('Continuity warnings:', issues);
```

## Configuration Options
- `buildShotSequence(shots)`: normalizes sequential shot timings and computes `totalDurationSec`.
- `sampleShotSequence(seq, timeSec)`: returns active `{ shot, localTimeSec, progress, shotIndex }` clamped cleanly to sequence bounds.
- `auditShotContinuity(scenes)` issue codes:
  - `fov-jump`: abrupt focal length/FOV discontinuity across direct cuts.
  - `theme-whiplash`: jarring luminance shift (`dark` ↔ `bright`) without a reset transition (`dip-to-black`, `quick-dip`, `cross-dissolve`, `cutaway-2d`, `end-card`).
  - `axis-flip-180`: camera crossing the 180° staging axis between consecutive scenes.
  - `micro-shot`: shot too short to read cleanly.

## Determinism Rule
Pure TypeScript math with zero WebGL, zero side effects, zero `useFrame()`, and zero `Math.random()`.

## Performance Notes
- Run `auditShotContinuity(scenes)` inside unit tests or pre-render validation scripts—executes in under 1 ms per episode.

