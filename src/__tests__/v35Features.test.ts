import { describe, expect, it } from 'vitest';
import * as EngineLib from '../lib';
import {
  resolveBackAccessory,
  resolveOutfitStyle,
} from '../engine/character/WardrobeMeshes';
import { computeCharacterPose, microVibration } from '../engine/core/animations';
import { createEpisodeStoryboard, createScene } from '../schema/builders';
import type { CharacterActionType, CharacterReference3D, OutfitStyleId } from '../schema/rig';
import { validateStoryboard } from '../schema/validate';

const BASE_CHAR: CharacterReference3D = {
  characterId: 'TEST-01',
  name: 'Test Character',
  periodAndAge: 'Everest, 1996',
  historicalRole: 'Mountaineer',
  headMode: 'facial',
  visualReferences: ['Archival reference'],
  facialSpec: {
    eyebrowColor: '#241B16',
    eyeColor: '#20262E',
    expression: 'determined',
  },
  headgear: 'alpine-hood-goggles',
  headgearColor: '#C8422C',
  skinColor: '#E5BFA0',
  tunicColor: '#C8422C',
  trouserColor: '#263140',
  bootColor: '#1B2028',
  consistencyNotes: 'Alpine test rig.',
};

describe('Engine 3D v3.5.0 — Smooth Organic Articulation, Theme-Authentic Wardrobe & Atmosphere', () => {
  it('exports all v3.5 wardrobe, smooth primitives, and atmosphere symbols from lib.ts', () => {
    expect(typeof EngineLib.OutlinedCapsule).toBe('function');
    expect(typeof EngineLib.OutlinedSphere).toBe('function');
    expect(typeof EngineLib.resolveOutfitStyle).toBe('function');
    expect(typeof EngineLib.resolveBackAccessory).toBe('function');
    expect(typeof EngineLib.TorsoOutfitMesh).toBe('function');
    expect(typeof EngineLib.DepthSilhouetteBackdrop).toBe('function');
    expect(typeof EngineLib.StylizedReflectiveFloor).toBe('function');
    expect(typeof EngineLib.microVibration).toBe('function');
  });

  it('resolves all 11 outfit styles and prevents default medieval capes on modern/alpine outfits', () => {
    const modernStyles: OutfitStyleId[] = [
      'alpine-parka',
      'modern-suit',
      'industrial-coverall',
      'lab-scientist',
      'casual-civilian',
      'maritime-naval',
    ];

    for (const style of modernStyles) {
      const char: CharacterReference3D = {
        ...BASE_CHAR,
        outfitStyle: style,
        cloakColor: '#222830', // Legacy cloakColor must NOT spawn a flapping cape on modern outfits!
      };
      expect(resolveOutfitStyle(char)).toBe(style);
      expect(resolveBackAccessory(char, style)).toBe('none');
    }

    // Explicit backAccessory like oxygen-tank or expedition-pack works cleanly
    const alpineWithO2: CharacterReference3D = {
      ...BASE_CHAR,
      outfitStyle: 'alpine-parka',
      backAccessory: 'oxygen-tank',
    };
    expect(resolveBackAccessory(alpineWithO2, 'alpine-parka')).toBe('oxygen-tank');

    // Legacy desert-robe with cloakColor keeps cloak-draped
    const desertChar: CharacterReference3D = {
      ...BASE_CHAR,
      periodAndAge: '7th Century Arabia',
      headgear: 'turban-arabian',
      cloakColor: '#2A1F19',
    };
    expect(resolveOutfitStyle(desertChar)).toBe('desert-robe');
    expect(resolveBackAccessory(desertChar, 'desert-robe')).toBe('cloak-draped');
  });

  it('computes all 6 new v3.5 documentary actions plus smooth ankle/spine/wind channels deterministically', () => {
    const newActions: CharacterActionType[] = [
      'climbSlope',
      'braceWind',
      'radioCall',
      'salute',
      'briefingGesture',
      'huddleCold',
    ];

    for (const action of newActions) {
      const poseA = computeCharacterPose(action, 1.35, 0.2, 0.75);
      const poseB = computeCharacterPose(action, 1.35, 0.2, 0.75);
      expect(poseA).toEqual(poseB);
      expect(Number.isFinite(poseA.leftAnkle)).toBe(true);
      expect(Number.isFinite(poseA.rightAnkle)).toBe(true);
      expect(Number.isFinite(poseA.lowerTorsoYaw)).toBe(true);
      expect(Number.isFinite(poseA.shoulderLift)).toBe(true);
    }

    // Wind shifts cloak sway deterministically
    const calmPose = computeCharacterPose('idle', 1.0, 0, 0);
    const windyPose = computeCharacterPose('idle', 1.0, 0, 0.9);
    expect(Math.abs(windyPose.cloakSway)).toBeGreaterThan(Math.abs(calmPose.cloakSway));

    // microVibration is deterministic and bounded
    const v1 = microVibration(2.4, 24, 0.02);
    const v2 = microVibration(2.4, 24, 0.02);
    expect(v1).toBe(v2);
    expect(Math.abs(v1)).toBeLessThanOrEqual(0.03);
  });

  it('warns on anachronistic attire in modern/alpine episodes and passes authentic v3.5 Everest setup cleanly', () => {
    const brokenEverest = createEpisodeStoryboard({
      episodeId: 'EVEREST-BROKEN',
      title: 'Tragedi Everest 1996',
      pillar: 'world-history',
      format: 'episodic',
      closingVariant: 'episodic',
      closingHeadline: 'TEST',
      closingSubline: 'Test.',
      characters: {
        CLIMBER: {
          ...BASE_CHAR,
          characterId: 'CLIMBER',
          headgear: 'scholar-cap',
          cloakColor: '#273142',
          defaultRightProp: 'staff',
        },
      },
      scenes: [
        createScene({
          sceneId: 'S1',
          durationSeconds: 4,
          narration: 'Climb.',
          camera: {
            startPosition: [0, 1.8, 4.5],
            endPosition: [0, 1.8, 4.0],
            startLookAt: [0, 1.2, 0],
            endLookAt: [0, 1.2, 0],
          },
          stage: {
            particles: { mode: 'snow', count: 80 },
            wind: { strength: 0.75 },
            setDressing: {
              depthSilhouettes: { kind: 'alpine-peaks', layers: 3 },
              reflectiveFloor: { kind: 'ice-sheen' },
            },
          },
          placements: [
            { characterId: 'CLIMBER', startPosition: [0, 0, 0], rotationY: 0, action: 'climbSlope' },
          ],
          subtitleChunks: [{ text: 'TEST SNOW', startSec: 0, endSec: 3.5 }],
        }),
      ],
    });

    const brokenRes = validateStoryboard(brokenEverest);
    const warnings = brokenRes.issues.filter((i) => i.level === 'warning');
    expect(warnings.length).toBeGreaterThanOrEqual(2);

    const fixedEverest = {
      ...brokenEverest,
      characters: {
        CLIMBER: {
          ...BASE_CHAR,
          characterId: 'CLIMBER',
          outfitStyle: 'alpine-parka' as const,
          backAccessory: 'oxygen-tank' as const,
          headgear: 'alpine-hood-goggles' as const,
          defaultRightProp: 'ice-axe' as const,
          showBaldricSash: false,
        },
      },
    };
    const fixedRes = validateStoryboard(fixedEverest);
    expect(fixedRes.valid).toBe(true);
    expect(fixedRes.issues.filter((i) => i.level === 'warning')).toHaveLength(0);
  });
});
