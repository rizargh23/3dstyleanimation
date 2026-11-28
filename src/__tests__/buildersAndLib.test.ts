import { describe, expect, it } from 'vitest';
import * as EngineLib from '../lib';
import {
  createCamera,
  createCutawayScene,
  createEndCardScene,
  createScene,
} from '../schema/builders';
import type { EpisodeStoryboard3D } from '../schema/storyboard';
import { computeEpisodeDurationInFrames, validateStoryboard } from '../schema/validate';

describe('v3.1 local package exports & token-efficient storyboard builders', () => {
  it('exports the core library surface cleanly from src/lib.ts', () => {
    expect(typeof EngineLib.StoryboardRunner).toBe('function');
    expect(typeof EngineLib.validateStoryboard).toBe('function');
    expect(typeof EngineLib.createScene).toBe('function');
    expect(typeof EngineLib.createCamera).toBe('function');
    expect(typeof EngineLib.createCutawayScene).toBe('function');
    expect(typeof EngineLib.createEndCardScene).toBe('function');
    expect(typeof EngineLib.OutlinedRoundedBox).toBe('function');
    expect(typeof EngineLib.CharacterRig).toBe('function');
    expect(EngineLib.THEME_PRESETS['golden-hour']).toBeDefined();
  });

  it('applies portrait-safe v3 camera defaults in createCamera()', () => {
    const cam = createCamera({
      startPosition: [0, 1.8, 4.5],
      endPosition: [0, 1.8, 3.6],
      startLookAt: [0, 1.4, 0],
      endLookAt: [0, 1.4, 0],
    });
    expect(cam.autoAspectCompensate).toBe(true);
    expect(cam.occlusionGuard).toBe(true);
    expect(cam.dampedLookAt).toBe(0.35);
    expect(cam.framingOffset).toEqual([0, -0.18]);
    expect(cam.shotType).toBe('medium');
  });

  it('builds a valid multi-scene EpisodeStoryboard3D with customData and zero validation issues', () => {
    const episode: EpisodeStoryboard3D = {
      episodeId: 'TEST-V31',
      title: 'Test Local Package Episode',
      seriesTitle: 'BEFORE THE DAWN',
      theme: 'warm-documentary',
      pillar: 'cross-civilization',
      format: 'standalone',
      fps: 30,
      width: 1080,
      height: 1920,
      closingVariant: 'standalone',
      closingHeadline: 'TEST · 1293',
      closingSubline: 'Follow for more.',
      characters: {
        HERO: {
          characterId: 'HERO',
          name: 'Historical Envoy',
          periodAndAge: '13th c.',
          historicalRole: 'Envoy',
          headMode: 'facial',
          visualReferences: ['Archival relief'],
          facialSpec: { eyebrowColor: '#221814', eyeColor: '#221814', expression: 'focused' },
          headgear: 'javanese-udheng-13c',
          headgearColor: '#742C22',
          skinTone: 'medium-tan',
          skinColor: '#C29166',
          tunicColor: '#7C2E24',
          sashColor: '#C99B4A',
          trouserColor: '#2D251F',
          bootColor: '#3A271B',
          defaultRightProp: 'keris-early',
          consistencyNotes: 'Test character consistency notes.',
        },
      },
      scenes: [
        createScene({
          sceneId: 'S01',
          durationSeconds: 3.5,
          theme: 'moody-crisis',
          narration: 'Opening hook.',
          isHook0to3s: true,
          camera: {
            shotType: 'tracking',
            startPosition: [-2, 1.8, 4.5],
            endPosition: [0, 1.8, 3.8],
            startLookAt: [0, 1.4, 0],
            endLookAt: [0, 1.4, 0],
          },
          stage: { terrain: { kind: 'none' } },
          customData: { terrainVariant: 'jungle-camp' },
          placements: [
            { characterId: 'HERO', startPosition: [0, 0, 0], rotationY: 0, action: 'lookAt' },
          ],
          subtitleChunks: [{ text: 'OPENING HOOK', startSec: 0, endSec: 3.0 }],
        }),
        createCutawayScene({
          sceneId: 'S02',
          durationSeconds: 2.5,
          theme: 'historical-archive',
          narration: 'Map cutaway.',
          cutaway2D: {
            type: 'tactical-map',
            eraLabel: '1293',
            title: 'Maritime Route',
            subtitle: 'Test route',
            footnote: 'Source note',
          },
          subtitleChunks: [{ text: 'MAP CUTAWAY', startSec: 0, endSec: 2.2 }],
        }),
        createEndCardScene({
          sceneId: 'S03',
          durationSeconds: 6.0,
          theme: 'golden-hour',
          narration: 'Closing.',
          camera: {
            startPosition: [0, 2.2, 4.5],
            endPosition: [1, 2.3, 4.8],
            startLookAt: [0, 1.8, 0],
            endLookAt: [0, 1.8, 0],
          },
          stage: { terrain: { kind: 'none' } },
        }),
      ],
    };

    const res = validateStoryboard(episode);
    expect(res.valid).toBe(true);
    expect(res.issues).toHaveLength(0);
    expect(episode.scenes[0].characterIds).toEqual(['HERO']);
    expect(episode.scenes[0].customData).toEqual({ terrainVariant: 'jungle-camp' });
    expect(computeEpisodeDurationInFrames(episode)).toBe(360);
  });
});
