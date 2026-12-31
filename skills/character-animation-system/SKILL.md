---
name: character-animation-system
description: Animate stylized characters with smooth organic limbs, 11 era-accurate outfits, 31 actions, actionTrack blending, expressions, visemes, and Dual-Policy head modes.
---

# Character Animation System

## Purpose
Deliver expressive, period-authentic 3D documentary characters obeying Before the Dawn's global head proportions (`HEAD_FACE_PRESET` v3.3) and Dual-Policy rules.

## Key APIs & File Paths
- `src/engine/character/CharacterRig.tsx`: `CharacterRig`
- `src/engine/character/WardrobeMeshes.tsx`: outfit & back accessory geometry builders
- `src/engine/character/characterTemplates.ts`: `CHARACTER_TEMPLATES`, `createCharacterFromTemplate`
- `src/engine/character/rigConfig.ts`: `HEAD_FACE_PRESET`, `HEAD_PROPORTION_SCALE`, `RIG_DIMENSIONS`, `LIMB_DIMENSIONS`
- `src/engine/core/animations.ts`: `computeCharacterPose`, `blendPoses`, `layerPoses`, `evaluateActionTrack`, `computeLookAtAngles`, `microVibration`
- `src/schema/rig.ts`: `OutfitStyleId`, `BackAccessoryType`, `CharacterActionType`, `ActionTrackClip`, `VisemeCue`, `ExpressionCue`, `CharacterHeadMode`

## Minimal Usage
```ts
const scholar = createCharacterFromTemplate('medieval-scholar', {
  characterId: 'ibn-sina',
  outfitStyle: 'historical-tunic',
  backAccessory: 'cloak-draped',
  headMode: 'facial',
});
```

## Configuration Options
- 11 `outfitStyle` silhouettes: `historical-tunic`, `alpine-parka`, `modern-suit`, `military-uniform`, `industrial-coverall`, `lab-scientist`, `royal-gown`, `maritime-naval`, `casual-civilian`, `desert-robe`, `southeast-asian-court`.
- 7 `backAccessory` options: `none`, `expedition-pack`, `oxygen-tank`, `backpack`, `cloak-draped`, `quiver`, `radio-pack`.
- 31 actions: core (`idle`, `walk`, `run`, `turn`, `lookAt`, `gesture`, `point`, `react`, `inspectProp`, `assistCarry`, `twoWayTalk`, `rideMount`, `formationMarch`, `operateValve`, `inspectPanel`), documentary (`sitIdle`, `sitWrite`, `readDocument`, `handOverProp`, `somberPause`), expedition/military (`climbSlope`, `braceWind`, `radioCall`, `salute`, `briefingGesture`, `huddleCold`), v4.0 (`standUp`, `sitDown`, `enterVehicle`, `exitVehicle`, `groupInteract`).
- Sequencing: `actionTrack` (`ActionTrackClip[]`), `expressionCues`, `visemeCues`, `speakingWindows`.
- Dual-Policy: `faceless` (mandatory for Islamic History; never depict Prophets), `facial` (World History), `restricted`.

## Determinism Rule
Every pose, blink, saccade, viseme, foot sync, and `actionTrack` blend evaluates from `timeSec` / `useCurrentFrame()`. Zero `useFrame()`, zero `Math.random()`.

## Performance Notes
- Always declare an era-accurate `outfitStyle`; never attach medieval baldric/capes to modern, alpine, industrial, lab, civilian, or maritime characters (enforced by `validateStoryboard()`).
- Reuse `CHARACTER_TEMPLATES` to keep cross-scene silhouettes consistent.

