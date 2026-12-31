import { describe, expect, it } from 'vitest';
import { computeAnimalGaitPose, isBirdSpecies } from '../engine/animals/animalGaits';
import { generateHerdInstances } from '../engine/animals/AnimalHerdInstanced';
import { resolveFacialState } from '../engine/character/FacialDecal';
import { createCharacterFromTemplate } from '../engine/character/characterTemplates';
import { evaluateActionTrack } from '../engine/core/animations';
import { computeCameraTransform, focalLengthMmToFov } from '../engine/core/CameraDirector';
import {
  auditShotContinuity,
  buildShotSequence,
  sampleShotSequence,
} from '../engine/core/CinematicShotSequencer';
import { disposeEngineCaches } from '../engine/core/materials';
import { disposePbrMaterialCaches, getProceduralPbrSet } from '../engine/core/pbrMaterials';
import { QUALITY_PROFILES, resolveQualityProfile } from '../engine/core/qualityProfiles';
import {
  createCinematicGradeMaterial,
  createDepthOfFieldMaterial,
  createSelectiveBloomExtractMaterial,
} from '../engine/core/webglPostPass';
import { generateScatterInstances } from '../engine/environment/InstancedScatter';
import { getTerrainHeight, getTerrainNormal } from '../engine/environment/ProceduralTerrain';
import { getWaterWaveHeight } from '../engine/environment/WaterSurface';
import {
  computeOarStroke,
  computeSailBillow,
  computeSuspensionBounce,
  computeWheelRotation,
} from '../engine/vehicles/historical/vehiclePhysics';
import * as EngineLib from '../lib';
import { computeGradingFilterParams } from '../overlays/layout/CinematicGradingLayer';
import { createEpisodeStoryboard } from '../schema/builders';
import { validateProductionConsistency, validateStoryboard } from '../schema/validate';
import {
  createAnimalHerdScene,
  createAtmosphericCinematicScene,
  createCharacterDialogueScene,
  createCharacterInteractionScene,
  createEnvironmentalStorytellingScene,
  createHistoricalEstablishingScene,
  createHistoricalReconstructionScene,
  createTransportationConvoyScene,
} from '../templates/sceneTemplates';

describe('Engine3D v4.0.0 — Unified Cinematic Animation Ecosystem', () => {
  it('exports all v4.0 systems cleanly from lib.ts', () => {
    expect(typeof EngineLib.QUALITY_PROFILES).toBe('object');
    expect(typeof EngineLib.getProceduralPbrSet).toBe('function');
    expect(typeof EngineLib.PlanarReflectionFloor).toBe('function');
    expect(typeof EngineLib.VolumetricGodRays).toBe('function');
    expect(typeof EngineLib.ProceduralTerrain).toBe('function');
    expect(typeof EngineLib.WaterSurface).toBe('function');
    expect(typeof EngineLib.InstancedScatter).toBe('function');
    expect(typeof EngineLib.ArticulatedAnimal).toBe('function');
    expect(typeof EngineLib.AnimalHerdInstanced).toBe('function');
    expect(typeof EngineLib.HistoricalLandVehicle).toBe('function');
    expect(typeof EngineLib.HistoricalVessel).toBe('function');
    expect(typeof EngineLib.HistoricalArchitecture).toBe('function');
    expect(typeof EngineLib.HistoricalObject).toBe('function');
    expect(typeof EngineLib.createCharacterFromTemplate).toBe('function');
    expect(typeof EngineLib.buildShotSequence).toBe('function');
    expect(typeof EngineLib.validateProductionConsistency).toBe('function');
  });

  it('resolves all 5 quality profiles and handles adaptive complexity scaling', () => {
    expect(QUALITY_PROFILES.ultra.shadowMapSize).toBe(2048);
    expect(QUALITY_PROFILES.ultra.planarReflections).toBe(true);
    expect(QUALITY_PROFILES.low.planarReflections).toBe(false);
    expect(resolveQualityProfile('adaptive', 10).id).toBe('ultra');
    expect(resolveQualityProfile('adaptive', 30).id).toBe('high');
    expect(resolveQualityProfile('adaptive', 70).id).toBe('medium');
    expect(resolveQualityProfile('adaptive', 120).id).toBe('low');
  });

  it('builds procedural PBR fallback maps safely in Node and GLSL post-pass materials', () => {
    const pbr = getProceduralPbrSet('aged-stone', [2, 2], 0.4);
    expect(pbr).toBeDefined();
    expect(typeof disposePbrMaterialCaches).toBe('function');

    const gradeMat = createCinematicGradeMaterial({ lutPreset: 'fajr-cinematic' });
    const bloomMat = createSelectiveBloomExtractMaterial(1.1);
    const dofMat = createDepthOfFieldMaterial(6, 2.8, 8);
    expect(gradeMat.fragmentShader).toContain('gl_FragColor');
    expect(bloomMat.fragmentShader).toContain('gl_FragColor');
    expect(dofMat.fragmentShader).toContain('gl_FragColor');
    gradeMat.dispose();
    bloomMat.dispose();
    dofMat.dispose();

    const filterParams = computeGradingFilterParams({ lutPreset: 'warm-parchment', contrast: 1.1 });
    expect(filterParams.contrast).toBeGreaterThan(1);
  });

  it('computes deterministic terrain heights, flat staging center, normals, water waves & scatter', () => {
    const terrain = { kind: 'alpine-valley' as const, heightScale: 6, flatCenterRadius: 5 };
    expect(getTerrainHeight(0, 0, terrain)).toBeCloseTo(getTerrainHeight(0, 0, terrain), 6);
    expect(Math.abs(getTerrainHeight(0, 0, terrain))).toBeLessThan(0.05);
    expect(Math.abs(getTerrainHeight(22, 18, terrain))).toBeGreaterThan(0.2);

    const n = getTerrainNormal(5, 5, terrain);
    const len = Math.hypot(n[0], n[1], n[2]);
    expect(len).toBeCloseTo(1, 3);

    const w1 = getWaterWaveHeight(1, 2, 1.5);
    const w2 = getWaterWaveHeight(1, 2, 1.5);
    expect(w1).toBe(w2);

    const scatter = generateScatterInstances(
      { kind: 'pine-trees', count: 50, excludeZones: [[0, 0, 6]], alignToTerrain: true, seed: 42 },
      terrain,
      20
    );
    expect(scatter.length).toBeLessThanOrEqual(20);
    for (const s of scatter) {
      expect(Math.hypot(s.x, s.z)).toBeGreaterThanOrEqual(6);
    }
  });

  it('gives distinct anatomical gaits to horse (diagonal trot) vs camel (ipsilateral pace), elephant & birds', () => {
    const horseTrot = computeAnimalGaitPose('horse', 'trot', 0.25, 0, 1.0);
    const camelPace = computeAnimalGaitPose('camel', 'pace', 0.25, 0, 1.0);
    // Horse FL (0) & FR (1) opposite; FL (0) & HL (2) opposite
    expect(Math.sign(horseTrot.legs[0].hip)).not.toBe(Math.sign(horseTrot.legs[2].hip));
    // Camel FL (0) & HL (2) move TOGETHER (ipsilateral pace)
    expect(Math.sign(camelPace.legs[0].hip)).toBe(Math.sign(camelPace.legs[2].hip));

    const ele = computeAnimalGaitPose('elephant', 'amble', 1.2);
    expect(Math.abs(ele.trunkSwing) + Math.abs(ele.earFlap)).toBeGreaterThan(0);

    expect(isBirdSpecies('eagle')).toBe(true);
    expect(isBirdSpecies('horse')).toBe(false);
    const eagle = computeAnimalGaitPose('eagle', 'fly', 0.4);
    expect(Math.abs(eagle.wingFlapL)).toBeGreaterThan(0);

    const herd = generateHerdInstances({
      herdId: 'h1',
      species: 'sheep',
      gait: 'graze',
      count: 12,
      center: [0, 0, 0],
      avoidanceRadius: 1.0,
      seed: 9,
    });
    expect(herd.length).toBe(12);
  });

  it('supports character templates and multi-clip actionTrack blending', () => {
    const companion = createCharacterFromTemplate('desert-companion-faceless', 'COMP-1');
    expect(companion.headMode).toBe('faceless');
    expect(companion.facialSpec).toBeUndefined();

    const mountaineer = createCharacterFromTemplate('expedition-mountaineer', 'MNT-1');
    expect(mountaineer.outfitStyle).toBe('alpine-parka');

    const track = [
      { action: 'sitIdle' as const, startSec: 0, endSec: 2 },
      { action: 'standUp' as const, startSec: 2, endSec: 4, blendInSec: 0.4 },
    ];
    const pSit = evaluateActionTrack(track, 'idle', 0.5);
    const pStand = evaluateActionTrack(track, 'idle', 3.9);
    expect(pSit.rootOffsetY).toBeLessThan(pStand.rootOffsetY);
  });

  it('computes deterministic vehicle wheel rotation, suspension, sail billow & oar stroke', () => {
    expect(computeWheelRotation(Math.PI * 1.0, 0.5)).toBeCloseTo(Math.PI * 2, 4);
    expect(computeSuspensionBounce(1.2, 0).bounceY).toBe(0);
    expect(Math.abs(computeSuspensionBounce(1.2, 1.5).bounceY)).toBeGreaterThan(0);
    expect(computeSailBillow(1.0, 0.8).scaleZ).toBeGreaterThan(1.0);
    expect(Math.abs(computeOarStroke(0.5, 1.2).sweepY)).toBeGreaterThan(0);
  });

  it('handles focalLengthMm, Quaternion SLERP cameras, ShotSequencer & all 8 scene templates', () => {
    const fov50 = focalLengthMmToFov(50);
    const fov24 = focalLengthMmToFov(24);
    expect(fov24).toBeGreaterThan(fov50);

    const cam = computeCameraTransform(
      {
        shotType: 'crane',
        focalLengthMm: 35,
        useQuaternionSlerp: true,
        startPosition: [-2, 1.5, 6],
        endPosition: [2, 4.5, 4],
        startLookAt: [0, 1, 0],
        endLookAt: [0, 1.2, 0],
      },
      0.5,
      1.0,
      16 / 9
    );
    expect(cam.quaternion).toBeDefined();
    expect(cam.focusDistance).toBeGreaterThan(0);

    const seq = buildShotSequence([
      {
        shotId: 'S1',
        startSec: 0,
        endSec: 2,
        camera: {
          shotType: 'wide',
          startPosition: [0, 2, 8],
          endPosition: [0, 2, 7],
          startLookAt: [0, 1, 0],
          endLookAt: [0, 1, 0],
        },
      },
      {
        shotId: 'S2',
        startSec: 2,
        endSec: 5,
        camera: {
          shotType: 'medium',
          startPosition: [1, 1.8, 4],
          endPosition: [0, 1.8, 3.8],
          startLookAt: [0, 1.3, 0],
          endLookAt: [0, 1.3, 0],
        },
      },
    ]);
    expect(sampleShotSequence(seq, 2.5)?.shot.shotId).toBe('S2');

    const c1 = createCharacterFromTemplate('medieval-scholar', 'A');
    const c2 = createCharacterFromTemplate('historical-commander', 'B');
    const scenes = [
      createHistoricalEstablishingScene({ sceneId: 'T1', durationSeconds: 3, narration: 'a', subtitleChunks: [] }),
      createCharacterDialogueScene({ sceneId: 'T2', durationSeconds: 3, narration: 'b', speakerId: 'A', listenerId: 'B', subtitleChunks: [] }),
      createCharacterInteractionScene({
        sceneId: 'T3',
        durationSeconds: 3,
        narration: 'c',
        primaryCharacterId: 'A',
        secondaryCharacterId: 'B',
        subtitleChunks: [],
      }),
      createAnimalHerdScene({ sceneId: 'T4', durationSeconds: 3, narration: 'd', subtitleChunks: [] }),
      createTransportationConvoyScene({ sceneId: 'T5', durationSeconds: 3, narration: 'e', subtitleChunks: [] }),
      createEnvironmentalStorytellingScene({ sceneId: 'T6', durationSeconds: 3, narration: 'f', subtitleChunks: [] }),
      createHistoricalReconstructionScene({ sceneId: 'T7', durationSeconds: 3, narration: 'g', subtitleChunks: [] }),
      createAtmosphericCinematicScene({ sceneId: 'T8', durationSeconds: 3, narration: 'h', subtitleChunks: [] }),
    ];

    const ep = createEpisodeStoryboard({
      episodeId: 'V4-TEMPLATE-TEST',
      title: 'Silk Road 1320',
      eraYear: 1320,
      pillar: 'world-history',
      format: 'standalone',
      closingVariant: 'standalone',
      closingHeadline: 'END',
      closingSubline: 'Sub.',
      characters: { A: c1, B: c2 },
      scenes,
    });
    expect(validateStoryboard(ep).valid).toBe(true);
    expect(Array.isArray(auditShotContinuity(scenes))).toBe(true);

    // Anachronism check: vintage-truck in 1320 + camel galloping
    const badEp = {
      ...ep,
      scenes: [
        {
          ...scenes[0],
          stage: {
            ...scenes[0].stage,
            historicalVehicles: [
              { vehicleId: 'tr', kind: 'vintage-truck' as const, startPosition: [0, 0, 0] as [number, number, number], rotationY: 0 },
            ],
            animals: [
              { animalId: 'cm', species: 'camel' as const, gait: 'gallop' as const, startPosition: [2, 0, 0] as [number, number, number], rotationY: 0 },
            ],
          },
        },
      ],
    };
    const report = validateProductionConsistency(badEp);
    expect(report.issues.some((i) => i.message.toLowerCase().includes('vintage-truck'))).toBe(true);
    expect(report.issues.some((i) => i.message.toLowerCase().includes('camel'))).toBe(true);
  });

  it('covers cache disposal, visemeCues, all 11 animal gaits, continuity audits & 9:16 safe-zone checks', () => {
    expect(() => disposePbrMaterialCaches()).not.toThrow();
    expect(() => disposeEngineCaches()).not.toThrow();

    // visemeCues locks exact mouth shape with open envelope
    const faceSpec = {
      eyebrowColor: '#241B16',
      eyeColor: '#20262E',
      expression: 'calm' as const,
      blinkEnabled: false,
      eyeSaccadeEnabled: false,
    };
    const visemeState = resolveFacialState(faceSpec, 1.2, 0, 0, 0, {
      visemeCues: [{ atSec: 1.0, endSec: 1.5, viseme: 'talk-o' }],
    });
    expect(visemeState.mouthOpen).toBeGreaterThan(0.5);
    expect(visemeState.mouthHeight).toBeGreaterThan(0.4);

    // All 11 species return finite poses
    const allSpecies = [
      'horse',
      'camel',
      'elephant',
      'dog',
      'wolf',
      'sheep',
      'ox',
      'eagle',
      'dove',
      'raven',
      'crocodile',
    ] as const;
    for (const sp of allSpecies) {
      const gait = isBirdSpecies(sp) ? 'fly' : sp === 'camel' ? 'pace' : 'walk';
      const pose = computeAnimalGaitPose(sp, gait, 0.75, 0.1, 1.0);
      expect(Number.isFinite(pose.bodyBob)).toBe(true);
      expect(Array.isArray(pose.legs)).toBe(true);
    }

    // auditShotContinuity catches fov-jump and micro-shot
    const sA = createHistoricalEstablishingScene({
      sceneId: 'SHORT',
      durationSeconds: 0.4,
      narration: 'tiny',
      subtitleChunks: [],
    });
    sA.cameraDirection.focalLengthMm = undefined;
    sA.cameraDirection.fov = 20;
    sA.transitionToNext = 'hard-cut';
    const sB = createEnvironmentalStorytellingScene({
      sceneId: 'JUMP',
      durationSeconds: 3,
      narration: 'wide jump',
      subtitleChunks: [],
    });
    sB.cameraDirection.focalLengthMm = undefined;
    sB.cameraDirection.fov = 74;
    const issues = auditShotContinuity([sA, sB]);
    expect(issues.some((i) => i.code === 'micro-shot')).toBe(true);
    expect(issues.some((i) => i.code === 'fov-jump')).toBe(true);

    // validateProductionConsistency checks 9:16 portrait safe zone without throwing
    const portraitEp = createEpisodeStoryboard({
      episodeId: 'PORTRAIT-SAFE-TEST',
      title: 'Portrait Check',
      pillar: 'world-history',
      format: 'standalone',
      width: 1080,
      height: 1920,
      closingVariant: 'standalone',
      closingHeadline: 'END',
      closingSubline: 'Sub.',
      characters: { A: createCharacterFromTemplate('medieval-scholar', 'A') },
      scenes: [
        {
          ...createHistoricalEstablishingScene({
            sceneId: 'P1',
            durationSeconds: 3,
            narration: 'portrait',
            subtitleChunks: [],
          }),
          placements: [
            {
              characterId: 'A',
              startPosition: [0, 0, 0],
              rotationY: 0,
              action: 'idle',
            },
          ],
          cameraDirection: {
            shotType: 'close-up',
            startPosition: [0, 0.2, 2.2],
            endPosition: [0, 0.2, 2.2],
            startLookAt: [0, 0.0, 0],
            endLookAt: [0, 0.0, 0],
            fov: 45,
          },
        },
      ],
    });
    const portraitCheck = validateProductionConsistency(portraitEp);
    expect(Array.isArray(portraitCheck.issues)).toBe(true);
  });
});
