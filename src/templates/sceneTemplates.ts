import type { AnimalHerdSpec, AnimalPlacementSpec } from '../schema/animals';
import { createOtsCamera, createScene } from '../schema/builders';
import type {
  ArchitecturePlacementSpec,
  HistoricalPropSpec,
  HistoricalVehicleSpec,
} from '../schema/historical';
import type {
  ColorGradingSpec,
  DepthOfFieldSpec,
  GodRaysSpec,
  ProceduralTerrainSpec,
  QualityProfileId,
} from '../schema/quality';
import type { CharacterActionType, ExpressionCue, PropType } from '../schema/rig';
import type {
  CharacterPlacement,
  DepthSilhouetteSpec,
  LightingPresetId,
  SceneStage3D,
  SceneTransitionType,
  StageParticlesSpec,
  StagePropSpec,
  StageWindSpec,
  StoryboardScene3D,
  SubtitleChunkSpec,
} from '../schema/storyboard';
import type { ThemePresetId } from '../schema/theme';

interface BaseTemplateInput {
  sceneId: string;
  durationSeconds: number;
  narration: string;
  subtitleChunks: SubtitleChunkSpec[];
  subtitleBadge?: string;
  theme?: ThemePresetId;
  lightingPreset?: LightingPresetId;
  locationAndTime?: string;
  historicalAccuracyNote?: string;
  transitionToNext?: SceneTransitionType;
  isHook0to3s?: boolean;
  eraYear?: number;
  qualityProfile?: QualityProfileId;
  colorGrading?: ColorGradingSpec;
  depthOfField?: DepthOfFieldSpec;
}

/**
 * 1. Historical Establishing Scene
 * Elevated aerial or sweeping crane shot over procedural terrain, modular architecture,
 * layered depth silhouettes, and volumetric god rays.
 */
export interface HistoricalEstablishingSceneInput extends BaseTemplateInput {
  cameraMode?: 'aerial' | 'crane';
  terrain?: ProceduralTerrainSpec;
  architecture?: ArchitecturePlacementSpec[];
  depthSilhouettes?: DepthSilhouetteSpec;
  godRays?: GodRaysSpec;
  particles?: StageParticlesSpec | null;
  placements?: CharacterPlacement[];
}

export function createHistoricalEstablishingScene(
  input: HistoricalEstablishingSceneInput
): StoryboardScene3D {
  const cameraMode = input.cameraMode ?? 'aerial';
  const scene = createScene({
    sceneId: input.sceneId,
    durationSeconds: input.durationSeconds,
    narration: input.narration,
    theme: input.theme ?? 'fajr-dawn',
    lightingPreset: input.lightingPreset,
    locationAndTime: input.locationAndTime,
    historicalAccuracyNote: input.historicalAccuracyNote,
    transitionToNext: input.transitionToNext ?? 'cross-dissolve',
    isHook0to3s: input.isHook0to3s,
    subtitleBadge: input.subtitleBadge,
    subtitleChunks: input.subtitleChunks,
    placements: input.placements ?? [],
    camera: {
      shotType: cameraMode,
      shotScale: 'establishing',
      focalLengthMm: 28,
      useQuaternionSlerp: true,
      autoAspectCompensate: true,
      occlusionGuard: true,
      startPosition: cameraMode === 'aerial' ? [-6.5, 6.2, 13.5] : [-4.8, 3.6, 10.5],
      endPosition: cameraMode === 'aerial' ? [3.2, 5.2, 9.8] : [2.4, 5.8, 7.6],
      startLookAt: [0, 1.2, -1.5],
      endLookAt: [0, 1.0, -2.0],
      easing: 'ease-in-out',
    },
    stage: {
      proceduralTerrain: input.terrain ?? {
        kind: 'rolling-hills',
        width: 56,
        depth: 56,
        heightScale: 2.2,
        flatCenterRadius: 8,
      },
      architecture: input.architecture ?? [
        { id: 'est-arch-1', kind: 'stone-house', position: [-3.8, 0, -4.5], rotationY: 0.2 },
        { id: 'est-arch-2', kind: 'watch-tower', position: [4.2, 0, -6.2], rotationY: -0.3 },
      ],
      godRays: input.godRays ?? {
        position: [10, 14, -12],
        target: [0, 0.5, -1],
        color: '#F3C28A',
        intensity: 0.45,
      },
      setDressing: {
        depthSilhouettes: input.depthSilhouettes ?? {
          kind: 'mountain-ridges',
          layers: 3,
          z: -24,
        },
      },
      particles: input.particles === undefined ? { mode: 'dust', count: 55 } : input.particles,
    },
  });

  return {
    ...scene,
    eraYear: input.eraYear,
    qualityProfile: input.qualityProfile,
    colorGrading: input.colorGrading,
    depthOfField: input.depthOfField,
  };
}

/**
 * 2. Character Dialogue Scene
 * Framed as an authentic OTS or medium two-shot dialogue with expression cues & lip-sync windows.
 */
export interface CharacterDialogueSceneInput extends BaseTemplateInput {
  speakerId: string;
  listenerId: string;
  speakerPosition?: [number, number, number];
  listenerPosition?: [number, number, number];
  speakerAction?: CharacterActionType;
  listenerAction?: CharacterActionType;
  speakerExpressionCues?: ExpressionCue[];
  speakingWindows?: Array<[number, number]>;
  useOts?: boolean;
  otsSide?: 'left' | 'right';
  stage?: SceneStage3D;
}

export function createCharacterDialogueScene(
  input: CharacterDialogueSceneInput
): StoryboardScene3D {
  const speakerPos = input.speakerPosition ?? [-0.55, 0, -1.2];
  const listenerPos = input.listenerPosition ?? [0.62, 0, 0.85];
  const useOts = input.useOts ?? true;

  const speakerYaw = Math.atan2(listenerPos[0] - speakerPos[0], listenerPos[2] - speakerPos[2]);
  const listenerYaw = Math.atan2(speakerPos[0] - listenerPos[0], speakerPos[2] - listenerPos[2]);

  const camera = useOts
    ? createOtsCamera(speakerPos, listenerPos, {
        side: input.otsSide ?? 'right',
        fov: 40,
      })
    : {
        shotType: 'medium' as const,
        shotScale: 'medium' as const,
        focalLengthMm: 50,
        autoAspectCompensate: true,
        occlusionGuard: true,
        startPosition: [0.3, 1.55, 4.1] as [number, number, number],
        endPosition: [0.1, 1.52, 3.65] as [number, number, number],
        startLookAt: [0, 1.38, -0.2] as [number, number, number],
        endLookAt: [0, 1.38, -0.2] as [number, number, number],
        handheldIntensity: 0.05,
      };

  const scene = createScene({
    sceneId: input.sceneId,
    durationSeconds: input.durationSeconds,
    narration: input.narration,
    theme: input.theme ?? 'warm-documentary',
    lightingPreset: input.lightingPreset,
    locationAndTime: input.locationAndTime,
    historicalAccuracyNote: input.historicalAccuracyNote,
    transitionToNext: input.transitionToNext ?? 'hard-cut',
    isHook0to3s: input.isHook0to3s,
    subtitleBadge: input.subtitleBadge,
    subtitleChunks: input.subtitleChunks,
    camera: useOts ? { ...camera, focalLengthMm: 42 } : camera,
    stage: input.stage,
    placements: [
      {
        characterId: input.speakerId,
        startPosition: speakerPos,
        rotationY: speakerYaw,
        action: input.speakerAction ?? 'twoWayTalk',
        lookAtTarget: [listenerPos[0], listenerPos[1] + 1.5, listenerPos[2]],
        expressionCues: input.speakerExpressionCues,
        speakingWindows: input.speakingWindows ?? [[0.15, Math.max(0.5, input.durationSeconds - 0.2)]],
      },
      {
        characterId: input.listenerId,
        startPosition: listenerPos,
        rotationY: listenerYaw,
        action: input.listenerAction ?? 'idle',
        lookAtTarget: [speakerPos[0], speakerPos[1] + 1.5, speakerPos[2]],
      },
    ],
  });

  return {
    ...scene,
    eraYear: input.eraYear,
    qualityProfile: input.qualityProfile,
    colorGrading: input.colorGrading,
    depthOfField: input.depthOfField,
  };
}

/**
 * 3. Character Interaction Scene
 * Two characters collaborating over a prop or diegetic document (`handOverProp` / `groupInteract`).
 */
export interface CharacterInteractionSceneInput extends BaseTemplateInput {
  primaryCharacterId: string;
  secondaryCharacterId: string;
  interactionAction?: CharacterActionType;
  prop?: PropType;
  documentTitle?: string;
  documentLines?: string[];
  stageProps?: StagePropSpec[];
  historicalProps?: HistoricalPropSpec[];
}

export function createCharacterInteractionScene(
  input: CharacterInteractionSceneInput
): StoryboardScene3D {
  const defaultProps: StagePropSpec[] = input.documentTitle
    ? [
        {
          kind: 'diegetic-document',
          position: [0, 0.92, -0.35],
          rotation: [-0.95, 0, 0],
          variant: 'treaty',
          title: input.documentTitle,
          lines: input.documentLines,
        },
      ]
    : [];

  const scene = createScene({
    sceneId: input.sceneId,
    durationSeconds: input.durationSeconds,
    narration: input.narration,
    theme: input.theme ?? 'warm-study-afternoon',
    lightingPreset: input.lightingPreset,
    locationAndTime: input.locationAndTime,
    historicalAccuracyNote: input.historicalAccuracyNote,
    transitionToNext: input.transitionToNext ?? 'hard-cut',
    isHook0to3s: input.isHook0to3s,
    subtitleBadge: input.subtitleBadge,
    subtitleChunks: input.subtitleChunks,
    camera: {
      shotType: 'medium-wide',
      shotScale: 'medium-wide',
      focalLengthMm: 45,
      autoAspectCompensate: true,
      occlusionGuard: true,
      startPosition: [0.6, 1.65, 4.4],
      endPosition: [-0.25, 1.55, 3.8],
      startLookAt: [0, 1.25, -0.35],
      endLookAt: [0, 1.25, -0.35],
      handheldIntensity: 0.04,
    },
    stage: {
      props: [...defaultProps, ...(input.stageProps ?? [])],
      historicalProps: input.historicalProps ?? [
        { id: 'inter-table', kind: 'wooden-table', position: [0, 0, -0.45] },
      ],
    },
    placements: [
      {
        characterId: input.primaryCharacterId,
        startPosition: [-0.85, 0, -0.4],
        rotationY: Math.PI * 0.44,
        action: input.interactionAction ?? 'handOverProp',
        rightProp: input.prop,
        lookAtTarget: [0.85, 1.45, -0.4],
      },
      {
        characterId: input.secondaryCharacterId,
        startPosition: [0.85, 0, -0.4],
        rotationY: -Math.PI * 0.44,
        action: 'groupInteract',
        lookAtTarget: [-0.85, 1.45, -0.4],
      },
    ],
  });

  return {
    ...scene,
    eraYear: input.eraYear,
    qualityProfile: input.qualityProfile,
    colorGrading: input.colorGrading,
    depthOfField: input.depthOfField,
  };
}

/**
 * 4. Animal Herd Scene
 * Hero articulated animal alongside a GPU-instanced herd or bird flock across rolling terrain.
 */
export interface AnimalHerdSceneInput extends BaseTemplateInput {
  heroAnimal?: AnimalPlacementSpec;
  herd?: AnimalHerdSpec;
  terrain?: ProceduralTerrainSpec;
  placements?: CharacterPlacement[];
}

export function createAnimalHerdScene(input: AnimalHerdSceneInput): StoryboardScene3D {
  const heroAnimal: AnimalPlacementSpec = input.heroAnimal ?? {
    animalId: 'hero-animal',
    species: 'horse',
    gait: 'trot',
    startPosition: [-2.2, 0, 0.2],
    endPosition: [2.4, 0, -0.4],
    rotationY: Math.PI / 2,
    alignToTerrain: true,
  };

  const herd: AnimalHerdSpec = input.herd ?? {
    herdId: 'bg-herd',
    species: heroAnimal.species,
    gait: heroAnimal.gait === 'idle' ? 'graze' : heroAnimal.gait,
    count: 10,
    center: [-3.5, 0, -4.5],
    endCenter: [2.5, 0, -4.8],
    spreadRadiusX: 4.5,
    spreadRadiusZ: 2.5,
    rotationY: Math.PI / 2,
    alignToTerrain: true,
  };

  const scene = createScene({
    sceneId: input.sceneId,
    durationSeconds: input.durationSeconds,
    narration: input.narration,
    theme: input.theme ?? 'golden-hour',
    lightingPreset: input.lightingPreset,
    locationAndTime: input.locationAndTime,
    historicalAccuracyNote: input.historicalAccuracyNote,
    transitionToNext: input.transitionToNext ?? 'hard-cut',
    isHook0to3s: input.isHook0to3s,
    subtitleBadge: input.subtitleBadge,
    subtitleChunks: input.subtitleChunks,
    placements: input.placements ?? [],
    camera: {
      shotType: 'tracking',
      shotScale: 'wide',
      focalLengthMm: 35,
      autoAspectCompensate: true,
      occlusionGuard: true,
      startPosition: [-3.2, 1.85, 6.8],
      endPosition: [3.2, 1.95, 6.4],
      startLookAt: [-1.5, 1.0, -0.6],
      endLookAt: [2.0, 1.0, -0.8],
      dampedLookAt: 0.45,
    },
    stage: {
      proceduralTerrain: input.terrain ?? {
        kind: 'rolling-hills',
        width: 60,
        depth: 60,
        heightScale: 1.8,
        flatCenterRadius: 6,
      },
      animals: [heroAnimal],
      herds: [herd],
      particles: { mode: 'dust', count: 60 },
    },
  });

  return {
    ...scene,
    eraYear: input.eraYear,
    qualityProfile: input.qualityProfile,
    colorGrading: input.colorGrading,
    depthOfField: input.depthOfField,
  };
}

/**
 * 5. Transportation Convoy Scene
 * Historical wagon, carriage, chariot, or sailing vessel with wheel-sync/sails and escort tracking.
 */
export interface TransportationConvoySceneInput extends BaseTemplateInput {
  vehicle?: HistoricalVehicleSpec;
  additionalVehicles?: HistoricalVehicleSpec[];
  escortPlacements?: CharacterPlacement[];
  terrain?: ProceduralTerrainSpec;
  wind?: StageWindSpec;
}

export function createTransportationConvoyScene(
  input: TransportationConvoySceneInput
): StoryboardScene3D {
  const mainVehicle: HistoricalVehicleSpec = input.vehicle ?? {
    vehicleId: 'convoy-lead',
    kind: 'supply-wagon',
    startPosition: [-4.0, 0, 0],
    endPosition: [3.8, 0, -0.3],
    rotationY: Math.PI / 2,
    hitchedAnimalKind: 'horse',
    hitchedAnimalCount: 2,
    agingLevel: 0.45,
    alignToTerrain: true,
  };

  const scene = createScene({
    sceneId: input.sceneId,
    durationSeconds: input.durationSeconds,
    narration: input.narration,
    theme: input.theme ?? 'warm-documentary',
    lightingPreset: input.lightingPreset,
    locationAndTime: input.locationAndTime,
    historicalAccuracyNote: input.historicalAccuracyNote,
    transitionToNext: input.transitionToNext ?? 'hard-cut',
    isHook0to3s: input.isHook0to3s,
    subtitleBadge: input.subtitleBadge,
    subtitleChunks: input.subtitleChunks,
    placements: input.escortPlacements ?? [],
    camera: {
      shotType: 'tracking',
      shotScale: 'wide',
      focalLengthMm: 35,
      autoAspectCompensate: true,
      occlusionGuard: true,
      startPosition: [-3.4, 2.2, 7.6],
      endPosition: [4.2, 2.1, 7.0],
      startLookAt: [-2.8, 1.15, 0],
      endLookAt: [2.8, 1.15, -0.2],
      dampedLookAt: 0.4,
    },
    stage: {
      proceduralTerrain: input.terrain ?? {
        kind: 'desert-dunes',
        width: 60,
        depth: 60,
        heightScale: 1.5,
        flatCenterRadius: 10,
      },
      historicalVehicles: [mainVehicle, ...(input.additionalVehicles ?? [])],
      wind: input.wind ?? { strength: 0.45, directionX: 0.6, directionZ: 0.2 },
      particles: { mode: 'dust', count: 65 },
    },
  });

  return {
    ...scene,
    eraYear: input.eraYear,
    qualityProfile: input.qualityProfile,
    colorGrading: input.colorGrading,
    depthOfField: input.depthOfField,
  };
}

/**
 * 6. Environmental Storytelling Scene
 * Quiet atmospheric tableau with oil lanterns, everyday props, god rays, and slow reveal camera.
 */
export interface EnvironmentalStorytellingSceneInput extends BaseTemplateInput {
  historicalProps?: HistoricalPropSpec[];
  architecture?: ArchitecturePlacementSpec[];
  godRays?: GodRaysSpec;
  particles?: StageParticlesSpec | null;
  placements?: CharacterPlacement[];
}

export function createEnvironmentalStorytellingScene(
  input: EnvironmentalStorytellingSceneInput
): StoryboardScene3D {
  const scene = createScene({
    sceneId: input.sceneId,
    durationSeconds: input.durationSeconds,
    narration: input.narration,
    theme: input.theme ?? 'candlelit-interior-night',
    lightingPreset: input.lightingPreset,
    locationAndTime: input.locationAndTime,
    historicalAccuracyNote: input.historicalAccuracyNote,
    transitionToNext: input.transitionToNext ?? 'cross-dissolve',
    isHook0to3s: input.isHook0to3s,
    subtitleBadge: input.subtitleBadge,
    subtitleChunks: input.subtitleChunks,
    placements: input.placements ?? [],
    camera: {
      shotType: 'reveal',
      shotScale: 'medium-wide',
      focalLengthMm: 38,
      useQuaternionSlerp: true,
      autoAspectCompensate: true,
      occlusionGuard: true,
      startPosition: [-1.8, 0.95, 4.6],
      endPosition: [0.9, 1.95, 3.8],
      startLookAt: [0, 0.85, -0.8],
      endLookAt: [0, 1.15, -1.0],
      easing: 'ease-out',
    },
    stage: {
      architecture: input.architecture,
      historicalProps: input.historicalProps ?? [
        { id: 'env-table', kind: 'wooden-table', position: [0, 0, -0.9], agingLevel: 0.55 },
        { id: 'env-lantern', kind: 'oil-lantern', position: [0.35, 0.82, -0.82], emissiveIntensity: 1.4 },
        { id: 'env-astrolabe', kind: 'astrolabe-stand', position: [-0.45, 0.82, -0.95], agingLevel: 0.5 },
        { id: 'env-scrolls', kind: 'bookshelf-scrolls', position: [-1.9, 0, -2.4], agingLevel: 0.6 },
      ],
      godRays: input.godRays ?? {
        position: [-3.2, 4.5, -3.5],
        target: [0, 0.7, -0.9],
        color: '#E8A86B',
        intensity: 0.4,
      },
      particles: input.particles === undefined ? { mode: 'embers', count: 40 } : input.particles,
    },
  });

  return {
    ...scene,
    eraYear: input.eraYear,
    qualityProfile: input.qualityProfile,
    colorGrading: input.colorGrading,
    depthOfField: input.depthOfField,
  };
}

/**
 * 7. Historical Reconstruction Scene
 * Modular architecture street/courtyard with cobble road, market stalls, and hybrid-PBR aging.
 */
export interface HistoricalReconstructionSceneInput extends BaseTemplateInput {
  architecture?: ArchitecturePlacementSpec[];
  historicalProps?: HistoricalPropSpec[];
  agingLevel?: number;
  placements?: CharacterPlacement[];
}

export function createHistoricalReconstructionScene(
  input: HistoricalReconstructionSceneInput
): StoryboardScene3D {
  const aging = input.agingLevel ?? 0.5;
  const scene = createScene({
    sceneId: input.sceneId,
    durationSeconds: input.durationSeconds,
    narration: input.narration,
    theme: input.theme ?? 'fajr-dawn',
    lightingPreset: input.lightingPreset,
    locationAndTime: input.locationAndTime,
    historicalAccuracyNote: input.historicalAccuracyNote,
    transitionToNext: input.transitionToNext ?? 'hard-cut',
    isHook0to3s: input.isHook0to3s,
    subtitleBadge: input.subtitleBadge,
    subtitleChunks: input.subtitleChunks,
    placements: input.placements ?? [],
    camera: {
      shotType: 'fly-through',
      shotScale: 'wide',
      focalLengthMm: 32,
      useQuaternionSlerp: true,
      autoAspectCompensate: true,
      occlusionGuard: true,
      startPosition: [0.4, 2.1, 8.6],
      endPosition: [-0.4, 1.75, 2.8],
      startLookAt: [0, 1.5, -2.5],
      endLookAt: [0, 1.4, -5.0],
    },
    stage: {
      architecture: input.architecture ?? [
        { id: 'rec-road', kind: 'cobble-road', position: [0, 0, -2.0], segments: 4, agingLevel: aging },
        { id: 'rec-stall-l', kind: 'market-stall', position: [-3.1, 0, -1.5], rotationY: Math.PI / 2, agingLevel: aging },
        { id: 'rec-house-r', kind: 'stone-house', position: [3.8, 0, -3.2], rotationY: -Math.PI / 2, agingLevel: aging, warmWindows: true },
        { id: 'rec-arch', kind: 'palace-arch', position: [0, 0, -7.8], agingLevel: aging },
      ],
      historicalProps: input.historicalProps ?? [
        { id: 'rec-crates', kind: 'market-crates', position: [-2.1, 0, -0.8], agingLevel: aging },
        { id: 'rec-amphora', kind: 'amphora-cluster', position: [2.2, 0, -1.4], agingLevel: aging },
      ],
      setDressing: {
        depthSilhouettes: { kind: 'city-skyline', layers: 2, z: -22 },
      },
    },
  });

  return {
    ...scene,
    materialMode: 'hybrid-stylized-pbr',
    eraYear: input.eraYear,
    qualityProfile: input.qualityProfile,
    colorGrading: input.colorGrading,
    depthOfField: input.depthOfField,
  };
}

/**
 * 8. Atmospheric Cinematic Scene
 * Slow pull-back or sweeping arc with weather particles, color grading, and shallow DoF.
 */
export interface AtmosphericCinematicSceneInput extends BaseTemplateInput {
  cameraMode?: 'pull-back' | 'arc';
  weatherMode?: StageParticlesSpec['mode'];
  wind?: StageWindSpec;
  focusDistance?: number;
  aperture?: number;
  placements?: CharacterPlacement[];
  stage?: SceneStage3D;
}

export function createAtmosphericCinematicScene(
  input: AtmosphericCinematicSceneInput
): StoryboardScene3D {
  const cameraMode = input.cameraMode ?? 'pull-back';
  const focusDistance = input.focusDistance ?? 4.8;
  const aperture = input.aperture ?? 2.8;

  const scene = createScene({
    sceneId: input.sceneId,
    durationSeconds: input.durationSeconds,
    narration: input.narration,
    theme: input.theme ?? 'moody-crisis',
    lightingPreset: input.lightingPreset,
    locationAndTime: input.locationAndTime,
    historicalAccuracyNote: input.historicalAccuracyNote,
    transitionToNext: input.transitionToNext ?? 'dip-to-black',
    isHook0to3s: input.isHook0to3s,
    subtitleBadge: input.subtitleBadge,
    subtitleChunks: input.subtitleChunks,
    placements: input.placements ?? [],
    camera: {
      shotType: cameraMode,
      shotScale: cameraMode === 'pull-back' ? 'wide' : 'medium-wide',
      focalLengthMm: 50,
      focusDistance,
      aperture,
      useQuaternionSlerp: true,
      orbitAngle: cameraMode === 'arc' ? 0.65 : undefined,
      autoAspectCompensate: true,
      occlusionGuard: true,
      startPosition: cameraMode === 'pull-back' ? [0.2, 1.55, 3.8] : [-2.8, 1.85, 4.6],
      endPosition: cameraMode === 'pull-back' ? [0.4, 2.35, 8.2] : [2.8, 1.95, 4.6],
      startLookAt: [0, 1.35, 0],
      endLookAt: [0, 1.3, 0],
    },
    stage: input.stage ?? {
      particles: { mode: input.weatherMode ?? 'rain', count: 120 },
      wind: input.wind ?? { strength: 0.6, directionX: 0.7, directionZ: 0.25 },
      setDressing: {
        depthSilhouettes: { kind: 'mountain-ridges', layers: 3, z: -22 },
      },
    },
  });

  return {
    ...scene,
    eraYear: input.eraYear,
    qualityProfile: input.qualityProfile,
    colorGrading: input.colorGrading ?? {
      contrast: 1.08,
      saturation: 0.92,
      lutPreset: 'fajr-cinematic',
      lutIntensity: 0.6,
    },
    depthOfField: input.depthOfField ?? {
      enabled: true,
      focusDistance,
      aperture,
      maxBlurPx: 4,
    },
  };
}
