import { describe, expect, it } from 'vitest';
import * as EngineLib from '../lib';
import { isSpeakingAtTime, resolveFacialState } from '../engine/character/FacialDecal';
import { computeCharacterPose } from '../engine/core/animations';
import { BTD_SUBTITLE_DEFAULTS } from '../engine/core/brandTokens';
import { computeCameraTransform } from '../engine/core/CameraDirector';
import { THEME_PRESETS } from '../engine/core/themes';
import { computeDocumentRevealProgress } from '../engine/props/DiegeticDocumentProp';
import { computeActiveWordIndex } from '../overlays/Subtitles';
import {
  createEndCardScene,
  createEpisodeStoryboard,
  createInsertPovCamera,
  createOtsCamera,
  createScene,
} from '../schema/builders';
import { validateStoryboard } from '../schema/validate';

describe('Engine 3D v3.4 upgrade — Option 1 Subtitles + Packet A/B/C', () => {
  it('defaults new episodes to Option 1 cinematic-stroke subtitles and exports all v3.4 symbols', () => {
    expect(BTD_SUBTITLE_DEFAULTS.defaultStyle).toBe('cinematic-stroke');
    expect(typeof EngineLib.createOtsCamera).toBe('function');
    expect(typeof EngineLib.createInsertPovCamera).toBe('function');
    expect(typeof EngineLib.DiegeticDocumentProp).toBe('function');
    expect(typeof EngineLib.InteriorRoomKit).toBe('function');
    expect(typeof EngineLib.computeActiveWordIndex).toBe('function');
    expect(THEME_PRESETS['warm-study-afternoon']).toBeDefined();
    expect(THEME_PRESETS['candlelit-interior-night']).toBeDefined();

    const ep = createEpisodeStoryboard({
      episodeId: 'V34-TEST',
      title: 'Test v3.4 Defaults',
      pillar: 'world-history',
      format: 'standalone',
      closingVariant: 'standalone',
      closingHeadline: 'TEST',
      closingSubline: 'Subline.',
      characters: {},
      scenes: [],
    });
    expect(ep.subtitleStyle).toBe('cinematic-stroke');
    expect(ep.watermarkLabel).toBe('BTD');
  });

  it('computes deterministic active word cadence for Option 1 subtitles', () => {
    expect(computeActiveWordIndex(4, 0, 2.0, 0.0)).toBe(0);
    expect(computeActiveWordIndex(4, 0, 2.0, 0.6)).toBe(1);
    expect(computeActiveWordIndex(4, 0, 2.0, 1.1)).toBe(2);
    expect(computeActiveWordIndex(4, 0, 2.0, 1.9)).toBe(3);
    expect(computeActiveWordIndex(1, 0, 2.0, 1.5)).toBe(0);
  });

  it('Packet A: resolves mid-scene expressionCues, asymmetric brows, and speakingWindows deterministically', () => {
    const spec = {
      eyebrowColor: '#221814',
      eyeColor: '#221814',
      expression: 'calm' as const,
      blinkEnabled: false,
      eyeSaccadeEnabled: false,
    };

    const cues = [
      { atSec: 1.0, expression: 'concerned' as const, transitionSec: 0.4, browAsymmetry: 0.8 },
    ];
    const windows: Array<[number, number]> = [
      [0.2, 0.8],
      [1.4, 2.0],
    ];

    const early = resolveFacialState(spec, 0.5, 0, 0, 0, {
      expressionCues: cues,
      speakingWindows: windows,
    });
    const paused = resolveFacialState(spec, 1.0, 0, 0, 0, {
      expressionCues: cues,
      speakingWindows: windows,
    });
    const shifted = resolveFacialState(spec, 1.6, 0, 0, 0, {
      expressionCues: cues,
      speakingWindows: windows,
    });

    // Mouth opens inside window [0.2, 0.8] and closes during pause at 1.0s
    expect(isSpeakingAtTime(false, windows, 0.5)).toBe(true);
    expect(isSpeakingAtTime(false, windows, 1.0)).toBe(false);
    expect(early.mouthOpen).toBeGreaterThan(0.2);
    expect(paused.mouthOpen).toBe(0);

    // Asymmetric brow lifts right brow higher than left brow after cue completes
    expect(shifted.rightOuterBrowLift).toBeGreaterThan(shifted.leftOuterBrowLift + 0.25);
  });

  it('Packet A: computes seated, writing, reading, handing-over, and somberPause poses cleanly', () => {
    const sit = computeCharacterPose('sitIdle', 1.2);
    const write = computeCharacterPose('sitWrite', 1.2);
    const read = computeCharacterPose('readDocument', 1.2);
    const hand = computeCharacterPose('handOverProp', 0.8);
    const pause = computeCharacterPose('somberPause', 1.0);

    expect(sit.rootOffsetY).toBeLessThan(-0.25);
    expect(sit.leftHip).toBeLessThan(-1.0);
    expect(write.headPitch).toBeGreaterThan(0.25);
    expect(read.headPitch).toBeGreaterThan(0.25);
    expect(hand.rightShoulder[0]).toBeLessThan(-0.7);
    expect(pause.headYaw).toBeGreaterThan(0.3);
  });

  it('Packet B: creates valid OTS and Insert POV cameras and computes document ink-reveal progress', () => {
    const ots = createOtsCamera([0, 0, -1.6], [0, 0, 0.8], { side: 'right' });
    expect(ots.shotType).toBe('ots');
    expect(ots.shotScale).toBe('ots');
    expect(ots.autoAspectCompensate).toBe(true);
    expect(ots.startLookAt[2]).toBeCloseTo(-1.6, 4);
    expect(ots.startPosition[2]).toBeGreaterThan(0.8); // Behind listener

    const pov = createInsertPovCamera([0, 0.85, -0.8], { angle: 'top-down', distance: 1.2 });
    expect(pov.shotType).toBe('close-up');
    expect(pov.startPosition[1]).toBeGreaterThan(1.8);
    expect(pov.endPosition[1]).toBeLessThan(pov.startPosition[1]);

    expect(computeDocumentRevealProgress(0.0, 0.25, 2.25)).toBe(0);
    expect(computeDocumentRevealProgress(1.25, 0.25, 2.25)).toBeCloseTo(0.5, 4);
    expect(computeDocumentRevealProgress(3.0, 0.25, 2.25)).toBe(1);
    expect(computeDocumentRevealProgress(0.0, 0.25, 2.25, 0.75)).toBe(0.75);
  });

  it('Anti-Blocking Camera Guard: sidesteps foreground line-of-sight blockers and clamps inside interior roomBounds', () => {
    const cam = {
      shotType: 'medium' as const,
      startPosition: [0, 1.6, 4.0] as [number, number, number],
      endPosition: [0, 1.6, 4.0] as [number, number, number],
      startLookAt: [0, 1.4, -1.0] as [number, number, number],
      endLookAt: [0, 1.4, -1.0] as [number, number, number],
      occlusionGuard: true,
      autoAspectCompensate: true,
    };

    // Character standing directly on camera -> subject sightline at z=1.5
    const unblocked = computeCameraTransform(cam, 0, 0, 16 / 9, {
      characterPositions: [[0, 0, 1.5]],
    });
    expect(Math.abs(unblocked.position[0])).toBeGreaterThan(0.5);
    expect(unblocked.position[1]).toBeGreaterThan(1.6);

    // 9:16 portrait pullback must stay clamped within interior room walls
    const clamped = computeCameraTransform(cam, 0, 0, 9 / 16, {
      roomBounds: { minX: -3.5, maxX: 3.5, minZ: -3.0, maxZ: 4.5, maxY: 3.5 },
    });
    expect(clamped.position[2]).toBeLessThanOrEqual(4.5);
    expect(clamped.position[0]).toBeGreaterThanOrEqual(-3.5);
    expect(clamped.position[0]).toBeLessThanOrEqual(3.5);
  });

  it('Packet B/C: enables frozen last-scene EndCard backdrop by default and enforces Dual-Policy on expressionCues', () => {
    const endCard = createEndCardScene({
      sceneId: 'END',
      durationSeconds: 6,
      narration: 'Closing.',
    });
    expect(endCard.isEndCard).toBe(true);
    expect(endCard.holdLastSceneBackdrop).toBe(true);

    const invalidFaceless = createEpisodeStoryboard({
      episodeId: 'DUAL-POLICY-CHECK',
      title: 'Dual Policy Guard',
      pillar: 'islamic-history',
      format: 'standalone',
      closingVariant: 'standalone',
      closingHeadline: 'TEST',
      closingSubline: 'Test.',
      characters: {
        COMP: {
          characterId: 'COMP',
          name: 'Historical Figure',
          periodAndAge: '7th c.',
          historicalRole: 'Figure',
          headMode: 'faceless',
          visualReferences: ['Historical record'],
          headgear: 'turban-arabian',
          headgearColor: '#E5DEC9',
          skinColor: '#C29166',
          tunicColor: '#5B4E42',
          sashColor: '#8A5B36',
          trouserColor: '#2D2620',
          bootColor: '#3A281C',
          consistencyNotes: 'Faceless per Islamic History policy.',
        },
      },
      scenes: [
        createScene({
          sceneId: 'S01',
          durationSeconds: 3,
          theme: 'warm-study-afternoon',
          narration: 'Test.',
          camera: createOtsCamera([0, 0, -1], [0, 0, 1]),
          stage: {
            setDressing: { interiorRoom: { timeOfDay: 'afternoon', withDesk: true } },
            props: [{ kind: 'diegetic-document', position: [0, 0.82, -0.8], title: 'ARSIP' }],
          },
          placements: [
            {
              characterId: 'COMP',
              startPosition: [0, 0, -1],
              rotationY: 0,
              action: 'somberPause',
              expressionCues: [{ atSec: 1.0, expression: 'somber' }],
            },
          ],
          subtitleChunks: [
            { text: 'TEST CHUNK', startSec: 0, endSec: 2.5, badgeAccentColor: '#E8A86B' },
          ],
        }),
      ],
    });

    const validation = validateStoryboard(invalidFaceless);
    expect(validation.valid).toBe(false);
    expect(validation.issues.some((i) => i.path.includes('expressionCues'))).toBe(true);
  });
});
