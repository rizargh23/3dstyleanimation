import type { EpisodeStoryboard3D } from '../schema/storyboard';
import { SHOWCASE_CHARACTER_MAP } from './character-archetypes';

/**
 * Pure Data-Driven Storyboard for the 12-second 9:16 Showcase Reel.
 * Demonstrates adding/editing complete multi-scene 3D videos without touching engine code.
 */
export const CHARACTER_SHOWCASE_916: EpisodeStoryboard3D = {
  episodeId: 'showcase-character-reel-9x16',
  title: '3D Stylized Cel-Shaded Diorama Engine Showcase',
  seriesTitle: '3D STYLE ANIMATION',
  tagline: 'Modular Cel-Shaded 3D Diorama Engine',
  pillar: 'world-history',
  format: 'standalone',
  fps: 30,
  width: 1080,
  height: 1920,
  closingVariant: 'standalone',
  closingHeadline: '3D DIORAMA ENGINE',
  closingSubline: 'Deterministic Remotion + Three.js storytelling for 9:16 and 16:9.',
  characters: SHOWCASE_CHARACTER_MAP,
  scenes: [
    // Segment 1 (0–3s): Close-up Facial Expressions (Commander Stern + Scientist Focused)
    {
      sceneId: 'SEG-01-FACIAL',
      narration: 'Close-up facial expressions with lit 512x512 planar decals and speaking cadence.',
      sceneObjective: 'Demonstrate Mode B facial expressions, blinking, speaking, and weapon clearance.',
      locationAndTime: 'Dusk Diorama Stage',
      lightingPreset: 'dusk-battlefield',
      charactersPresent: ['Commander', 'Scientist'],
      characterIds: ['DEMO-01', 'DEMO-02'],
      primaryAction: 'Commander speaks sternly while Scientist gestures with scroll.',
      characterInteraction: 'Two-way gaze via lookAtTarget.',
      environmentActivity: 'Drifting dusk dust motes & warm Fresnel rim lighting.',
      propsUsed: ['Curved sword', 'Scroll'],
      cameraDirection: {
        shotType: 'medium',
        startPosition: [-0.8, 1.75, 3.7],
        endPosition: [0.8, 1.72, 3.5],
        startLookAt: [0, 1.42, 0],
        endLookAt: [0, 1.42, 0],
        fov: 46,
        easing: 'ease-in-out',
        handheldIntensity: 0.025,
      },
      characterAnimations: ['twoWayTalk', 'gesture'],
      durationSeconds: 3.0,
      historicalAccuracyNote: 'Generic showcase archetypes.',
      transitionToNext: 'quick-dip',
      isHook0to3s: true,
      cutRhythmSeconds: 3.0,
      subtitleBadge: 'FACIAL MODE • EXPRESSIONS',
      subtitleChunks: [
        { text: 'WAJAH & EKSPRESI', highlightWord: 'EKSPRESI', startSec: 0, endSec: 3.0 },
      ],
      stage: {
        terrain: { kind: 'desert-camp', groundColor: '#866243', ridgeColor: '#523828' },
        particles: { mode: 'dust', count: 76, seed: 3210 },
      },
      placements: [
        {
          characterId: 'DEMO-01',
          startPosition: [-0.78, 0, 0],
          rotationY: 0.22,
          action: 'twoWayTalk',
          speakingOverride: true,
          lookAtTarget: [0.6, 1.55, 1.55],
        },
        {
          characterId: 'DEMO-02',
          startPosition: [0.78, 0, 0],
          rotationY: -0.22,
          action: 'gesture',
          phaseOffset: 0.8,
          lookAtTarget: [-0.6, 1.55, 1.55],
        },
      ],
    },

    // Segment 2 (3–6s): Scholar & Diplomat Speaking with Beards & Glasses (Torchlight)
    {
      sceneId: 'SEG-02-TORCHLIGHT',
      narration: 'Two-way interaction under animated torchlight with 3D beard and glasses.',
      sceneObjective: 'Demonstrate torchlight preset, multi-layer flame glow, and speaking decals.',
      locationAndTime: 'Night Camp Stage',
      lightingPreset: 'torchlight-campfire',
      charactersPresent: ['Scholar', 'Diplomat'],
      characterIds: ['DEMO-03', 'DEMO-04'],
      primaryAction: 'Scholar and Diplomat converse beside a standing brazier torch.',
      characterInteraction: 'Mutual lookAtTarget framing.',
      environmentActivity: 'Warm flickering torch flame and rising embers.',
      propsUsed: ['Standing torch', 'Scroll'],
      cameraDirection: {
        shotType: 'medium',
        startPosition: [1.4, 1.85, 3.85],
        endPosition: [-0.6, 1.78, 3.55],
        startLookAt: [0, 1.4, 0],
        endLookAt: [0, 1.4, 0],
        fov: 46,
        easing: 'ease-in-out',
        handheldIntensity: 0.03,
      },
      characterAnimations: ['twoWayTalk'],
      durationSeconds: 3.0,
      historicalAccuracyNote: 'Generic showcase archetypes.',
      transitionToNext: 'quick-dip',
      isHook0to3s: false,
      cutRhythmSeconds: 3.0,
      subtitleBadge: 'BLINK • SPEAKING • 3D BEARD',
      subtitleChunks: [
        { text: 'INTERAKSI DUA ARAH', highlightWord: 'INTERAKSI', startSec: 0, endSec: 3.0 },
      ],
      stage: {
        terrain: { kind: 'desert-camp', groundColor: '#866243', ridgeColor: '#523828' },
        props: [{ kind: 'standing-torch', position: [0, 0, -1.6] }],
        particles: { mode: 'embers', count: 76, seed: 3210 },
      },
      placements: [
        {
          characterId: 'DEMO-03',
          startPosition: [-0.74, 0, 0],
          rotationY: 0.28,
          action: 'twoWayTalk',
          lookAtTarget: [0.5, 1.55, 1.45],
        },
        {
          characterId: 'DEMO-04',
          startPosition: [0.74, 0, 0],
          rotationY: -0.28,
          action: 'twoWayTalk',
          phaseOffset: 1.1,
          lookAtTarget: [-0.5, 1.55, 1.45],
        },
      ],
    },

    // Segment 3 (6–9s): Dual-Policy Comparison — Faceless vs Facial side-by-side
    {
      sceneId: 'SEG-03-DUALPOLICY',
      narration: 'Unified visual style supporting both respectful faceless and facial modes.',
      sceneObjective: 'Show side-by-side Dual-Policy comparison under night moonlight.',
      locationAndTime: 'Moonlit Ridge Stage',
      lightingPreset: 'night-moonlight',
      charactersPresent: ['Faceless Historical Figure', 'Field Messenger'],
      characterIds: ['DEMO-06', 'DEMO-05'],
      primaryAction: 'Faceless figure inspects spear & shield while Messenger reacts.',
      characterInteraction: 'Messenger glances toward Faceless figure.',
      environmentActivity: 'Cool moonlight Fresnel rim lighting and floating dust.',
      propsUsed: ['Spear', 'Round shield', 'Waterskin'],
      cameraDirection: {
        shotType: 'medium',
        startPosition: [0, 1.85, 4.4],
        endPosition: [0, 1.78, 3.7],
        startLookAt: [0, 1.38, 0],
        endLookAt: [0, 1.38, 0],
        fov: 48,
        easing: 'ease-out',
        handheldIntensity: 0.02,
      },
      characterAnimations: ['inspectProp', 'react'],
      durationSeconds: 3.0,
      historicalAccuracyNote: 'Demonstrates faceless vs facial policy.',
      transitionToNext: 'quick-dip',
      isHook0to3s: false,
      cutRhythmSeconds: 3.0,
      subtitleBadge: 'DUAL-POLICY HEAD SYSTEM',
      subtitleChunks: [
        { text: 'FACELESS ATAU FACIAL', highlightWord: 'FACIAL', startSec: 0, endSec: 3.0 },
      ],
      stage: {
        terrain: { kind: 'desert-camp', groundColor: '#866243', ridgeColor: '#523828' },
        particles: { mode: 'dust', count: 76, seed: 3210 },
      },
      placements: [
        {
          characterId: 'DEMO-06',
          startPosition: [-0.82, 0, 0],
          rotationY: 0.28,
          action: 'inspectProp',
        },
        {
          characterId: 'DEMO-05',
          startPosition: [0.82, 0, 0],
          rotationY: -0.18,
          action: 'react',
          lookAtTarget: [-0.45, 1.55, 1.8],
        },
      ],
    },

    // Segment 4 (9–12s): Mounted Commander Riding Articulated 3D Horse
    {
      sceneId: 'SEG-04-MOUNTED',
      narration: 'Two-joint articulated mounts with mounted rider sockets and linear tracking camera.',
      sceneObjective: 'Demonstrate ArticulatedHorse + mounted rider + daylight sky dome.',
      locationAndTime: 'Sunlit Desert Ridge',
      lightingPreset: 'desert-daylight',
      charactersPresent: ['Commander'],
      characterIds: ['DEMO-01'],
      primaryAction: 'Mounted commander rides across sunlit desert clearing.',
      characterInteraction: 'Rider synchronized with horse trot bob.',
      environmentActivity: 'Daylight gradient sky dome and desert dust.',
      propsUsed: ['Articulated 3D horse', 'Curved sword'],
      cameraDirection: {
        shotType: 'tracking',
        startPosition: [-2.0, 2.0, 6.8],
        endPosition: [2.2, 2.0, 6.2],
        startLookAt: [-1.5, 1.45, 0],
        endLookAt: [1.5, 1.45, 0],
        fov: 50,
        easing: 'linear',
        handheldIntensity: 0.03,
      },
      characterAnimations: ['rideMount'],
      durationSeconds: 3.0,
      historicalAccuracyNote: 'Generic mounted showcase.',
      transitionToNext: 'hard-cut',
      isHook0to3s: false,
      cutRhythmSeconds: 3.0,
      subtitleBadge: 'ARTICULATED 3D MOUNTS',
      subtitleChunks: [
        { text: 'AKSI & KAMERA 3D', highlightWord: '3D', startSec: 0, endSec: 3.0 },
      ],
      stage: {
        terrain: { kind: 'desert-camp', groundColor: '#866243', ridgeColor: '#523828' },
        mounts: [
          {
            mountId: 'showcase-horse',
            kind: 'horse',
            startPosition: [-2.2, 0, 0],
            endPosition: [2.2, 0, 0],
            moveEasing: 'linear',
            rotationY: Math.PI * 0.5,
            isMoving: true,
            coatColor: '#EAE4D8',
            saddleColor: '#1E2F4D',
          },
        ],
        particles: { mode: 'dust', count: 76, seed: 3210 },
      },
      placements: [
        {
          characterId: 'DEMO-01',
          startPosition: [0, 0, 0],
          rotationY: 0,
          action: 'rideMount',
          rightProp: 'sword-curved',
          mountedOnId: 'showcase-horse',
        },
      ],
    },
  ],
};

/**
 * Widescreen 16:9 (1920x1080) variant reusing the exact same scenes & StoryboardRunner,
 * demonstrating true multi-aspect SafeArea, Subtitles, and 3D framing with zero engine edits.
 */
export const CHARACTER_SHOWCASE_16X9: EpisodeStoryboard3D = {
  ...CHARACTER_SHOWCASE_916,
  episodeId: 'showcase-character-reel-16x9',
  width: 1920,
  height: 1080,
  scenes: CHARACTER_SHOWCASE_916.scenes.map((scene) => ({
    ...scene,
    cameraDirection: {
      ...scene.cameraDirection,
      fov: Math.max(34, (scene.cameraDirection.fov ?? 48) - 10),
    },
  })),
};
