import type React from 'react';
import { useMemo } from 'react';
import { ThreeCanvas } from '@remotion/three';
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig } from 'remotion';
import { AnimalHerdInstanced } from '../engine/animals/AnimalHerdInstanced';
import { ArticulatedAnimal } from '../engine/animals/ArticulatedAnimal';
import { HistoricalArchitecture } from '../engine/architecture/HistoricalArchitecture';
import { CharacterRig } from '../engine/character/CharacterRig';
import { ProjectProvider } from '../Engine3D/Core/config/ProjectContext';
import type { ProjectConfig } from '../Engine3D/Core/contracts/projectConfig';
import {
  BTD_COLORS,
  BTD_FONTS,
  BTD_WATERMARK_DEFAULTS,
  normalizeBrandTag,
} from '../engine/core/brandTokens';
import {
  CameraDirector,
  type CameraFollowTarget,
  type CameraRoomBounds,
  type CameraTransitionImpulse,
  computeCameraTransform,
} from '../engine/core/CameraDirector';
import { LightingRig } from '../engine/core/LightingRig';
import { applyEasing, lerp } from '../engine/core/prng';
import { resolveQualityProfile } from '../engine/core/qualityProfiles';
import { resolveThemeSpec } from '../engine/core/themes';
import { VolumetricGodRays } from '../engine/core/VolumetricGodRays';
import { AtmosphericParticles3D } from '../engine/environment/AtmosphericParticles';
import { DesertCampTerrain } from '../engine/environment/DesertTerrain';
import { InstancedScatter } from '../engine/environment/InstancedScatter';
import { getTerrainHeight, ProceduralTerrain } from '../engine/environment/ProceduralTerrain';
import { StageSetDressing, StylizedFlatFloor } from '../engine/environment/SetDressing';
import {
  HangarTarmacStage,
  HighAltitudeSkyStage,
  OpenOceanStage,
  StudioBlueprintStage,
} from '../engine/environment/TechEnvironments';
import { WaterSurface } from '../engine/environment/WaterSurface';
import { GltfToonAsset } from '../engine/hard-surface/GltfToonAsset';
import { CutawayClipGroup } from '../engine/hard-surface/HardSurfacePrimitives';
import { ArticulatedCamel } from '../engine/mounts/ArticulatedCamel';
import { ArticulatedHorse } from '../engine/mounts/ArticulatedHorse';
import { ArabianTent } from '../engine/props/ArabianTent';
import { CampfireProp } from '../engine/props/CampfireProp';
import { DiegeticDocumentProp } from '../engine/props/DiegeticDocumentProp';
import {
  ControlPanelProp,
  PracticalLampProp,
  ValveWheelPipe,
} from '../engine/props/DocumentaryProps';
import { HistoricalObject } from '../engine/props/HistoricalObjects';
import { StagePedestal } from '../engine/props/StagePedestal';
import { StandingTorch } from '../engine/props/StandingTorch';
import { WeaponAndSupplyCluster } from '../engine/props/WeaponAndSupplyCluster';
import { GadgetTechFactory } from '../engine/tech/GadgetAndMechModels';
import { ScaleComparisonRig } from '../engine/tech/ScaleComparisonRig';
import { AircraftFactory } from '../engine/vehicles/aviation/AircraftFactory';
import { GroundTechFactory } from '../engine/vehicles/ground/ArmoredDefenseKit';
import { HistoricalLandVehicle } from '../engine/vehicles/historical/HistoricalLandVehicle';
import { HistoricalVessel } from '../engine/vehicles/historical/HistoricalVessel';
import { NavalVesselFactory } from '../engine/vehicles/maritime/NavalVessel';
import {
  AfterburnerVfx,
  ContrailsVfx,
  MachVaporConeVfx,
  MissileLaunchVfx,
} from '../engine/vfx/PropulsionVfx';
import {
  AirflowStreamlinesVfx,
  FlareCountermeasuresVfx,
  MuzzleFlashVfx,
  RadarStealthVfx,
} from '../engine/vfx/StealthAndAeroVfx';
import { Cutaway2D } from '../overlays/cutaway/Cutaway2D';
import { EndCard } from '../overlays/EndCard';
import { BrandFontsLoader } from '../overlays/layout/BrandFonts';
import { FinishingLayer } from '../overlays/layout/FinishingLayer';
import { useSafeArea } from '../overlays/layout/SafeArea';
import { Subtitles } from '../overlays/Subtitles';
import {
  Callout3DOverlay,
  type ResolvedTechTransform,
  resolveTechEntityWorldTransform,
} from '../overlays/tech/Callout3D';
import {
  computeTransitionCameraImpulse,
  SceneTransition,
} from '../overlays/transitions/SceneTransition';
import type {
  CharacterPlacement,
  EpisodeStoryboard3D,
  StageMountSpec,
  StagePropSpec,
  StoryboardScene3D,
} from '../schema/storyboard';
import type {
  AviationPresetId,
  GadgetPresetId,
  GroundTechPresetId,
  NavalPresetId,
  TechEntitySpec,
  TechVfxEvent,
} from '../schema/tech';

const AVIATION_PRESETS = new Set<string>(['f22', 'f35', 'j20', 'su57', 'b2', 'b777', 'a380']);
const GADGET_PRESETS = new Set<string>([
  'smartphone',
  'turbofan-engine',
  'microchip-pcb',
  'satellite',
]);
const NAVAL_PRESETS = new Set<string>(['destroyer', 'aircraft-carrier', 'nuclear-submarine']);
const GROUND_PRESETS = new Set<string>(['mbt-tank', 'sam-launcher', 'radar-station', 'uav-drone']);

export interface SceneExtraRenderContext {
  episode: EpisodeStoryboard3D;
  scene: StoryboardScene3D;
  /** Local frame inside the active scene (0 .. durationInFrames - 1) */
  frame: number;
  durationInFrames: number;
  /** Local scene time in seconds */
  timeSec: number;
  /** Normalized 0..1 progress inside the active scene */
  progress: number;
}

export interface StoryboardRunnerProps {
  episode: EpisodeStoryboard3D;
  /** Optional V6 universal project config driving neutral or custom brand/overlay tokens. */
  projectConfig?: ProjectConfig;
  /**
   * Optional plugin hook rendered inside each 3D scene's `<LightingRig>`, allowing individual
   * episodes to inject custom era-specific 3D sets, props, or animated elements without
   * copying or modifying engine source files.
   */
  renderSceneExtra?: (ctx: SceneExtraRenderContext) => React.ReactNode;
}

interface ScheduledScene {
  scene: StoryboardScene3D;
  startFrame: number;
  durationInFrames: number;
  index: number;
}

function resolveMotionPos(
  startPos: [number, number, number],
  endPos: [number, number, number] | undefined,
  progress: number,
  easing: CharacterPlacement['moveEasing'] = 'linear'
): { pos: [number, number, number]; distanceTraveled: number | undefined } {
  if (!endPos) {
    return { pos: startPos, distanceTraveled: undefined };
  }
  const t = applyEasing(progress, easing);
  const pos: [number, number, number] = [
    lerp(startPos[0], endPos[0], t),
    lerp(startPos[1], endPos[1], t),
    lerp(startPos[2], endPos[2], t),
  ];
  const dist = Math.hypot(pos[0] - startPos[0], pos[2] - startPos[2]);
  return { pos, distanceTraveled: dist };
}

function resolveMotionRotY(
  startRotY: number,
  endRotY: number | undefined,
  progress: number,
  easing: CharacterPlacement['moveEasing'] = 'ease-in-out'
): number {
  if (endRotY === undefined) return startRotY;
  return lerp(startRotY, endRotY, applyEasing(progress, easing));
}

const DeclarativePropRenderer: React.FC<{ prop: StagePropSpec; timeSec: number }> = ({
  prop,
  timeSec,
}) => {
  switch (prop.kind) {
    case 'arabian-tent':
      return (
        <ArabianTent
          position={prop.position}
          rotationY={prop.rotationY}
          scale={prop.scale}
          fabricColor={prop.fabricColor}
          trimColor={prop.trimColor}
          warmInteriorGlow={prop.warmInteriorGlow}
        />
      );
    case 'campfire':
      return (
        <CampfireProp
          position={prop.position}
          timeSec={timeSec}
          castShadow={prop.castShadow ?? false}
        />
      );
    case 'standing-torch':
      return <StandingTorch position={prop.position} timeSec={timeSec} />;
    case 'weapon-supply-cluster':
      return <WeaponAndSupplyCluster position={prop.position} rotationY={prop.rotationY} />;
    case 'stage-pedestal':
      return <StagePedestal position={prop.position} args={prop.args} color={prop.color} />;
    case 'valve-wheel-pipe':
      return (
        <ValveWheelPipe
          position={prop.position}
          rotationY={prop.rotationY}
          scale={prop.scale}
          pipeColor={prop.pipeColor}
          wheelColor={prop.wheelColor}
          wheelSpinSpeed={prop.wheelSpinSpeed}
          timeSec={timeSec}
        />
      );
    case 'control-panel':
      return (
        <ControlPanelProp
          position={prop.position}
          rotationY={prop.rotationY}
          scale={prop.scale}
          alertMode={prop.alertMode}
          timeSec={timeSec}
        />
      );
    case 'practical-lamp':
      return (
        <PracticalLampProp
          position={prop.position}
          rotation={prop.rotation}
          color={prop.color}
          coneLength={prop.coneLength}
          coneRadius={prop.coneRadius}
        />
      );
    case 'diegetic-document':
      return (
        <DiegeticDocumentProp
          position={prop.position}
          rotation={prop.rotation}
          scale={prop.scale}
          variant={prop.variant}
          title={prop.title}
          lines={prop.lines}
          footnote={prop.footnote}
          paperColor={prop.paperColor}
          inkColor={prop.inkColor}
          accentColor={prop.accentColor}
          timeSec={timeSec}
          revealStartSec={prop.revealStartSec}
          revealEndSec={prop.revealEndSec}
          revealProgress={prop.revealProgress}
          showSeal={prop.showSeal}
        />
      );
    default:
      return null;
  }
};

const DeclarativeTechEntityRenderer: React.FC<{
  entity: TechEntitySpec;
  transform: ResolvedTechTransform;
  progress: number;
  timeSec: number;
}> = ({ entity, transform, progress, timeSec }) => {
  const inner =
    entity.source === 'glb' && entity.glbUrl ? (
      <GltfToonAsset
        url={entity.glbUrl}
        colorOverride={entity.livery?.primary}
        articulations={entity.articulations}
        progress={progress}
        timeSec={timeSec}
      />
    ) : AVIATION_PRESETS.has(entity.preset) ? (
      <AircraftFactory
        preset={entity.preset as AviationPresetId}
        livery={entity.livery}
        articulations={entity.articulations}
        progress={progress}
        timeSec={timeSec}
        thermalOverlay={entity.thermalOverlay}
      />
    ) : GADGET_PRESETS.has(entity.preset) ? (
      <GadgetTechFactory
        preset={entity.preset as GadgetPresetId}
        livery={entity.livery}
        articulations={entity.articulations}
        progress={progress}
        timeSec={timeSec}
        circuitPulse={entity.circuitPulse}
      />
    ) : NAVAL_PRESETS.has(entity.preset) ? (
      <NavalVesselFactory
        preset={entity.preset as NavalPresetId}
        livery={entity.livery}
        articulations={entity.articulations}
        progress={progress}
        timeSec={timeSec}
      />
    ) : GROUND_PRESETS.has(entity.preset) ? (
      <GroundTechFactory
        preset={entity.preset as GroundTechPresetId}
        livery={entity.livery}
        articulations={entity.articulations}
        progress={progress}
        timeSec={timeSec}
      />
    ) : null;

  if (!inner) return null;

  return (
    <group position={transform.position} rotation={transform.rotation} scale={transform.scale}>
      <CutawayClipGroup cutaway={entity.cutaway} progress={progress}>
        {inner}
      </CutawayClipGroup>
    </group>
  );
};

const DeclarativeTechVfxRenderer: React.FC<{
  vfx: TechVfxEvent;
  entityTransforms: Map<string, ResolvedTechTransform>;
  timeSec: number;
}> = ({ vfx, entityTransforms, timeSec }) => {
  const startSec = vfx.startSec ?? 0;
  const endSec = vfx.endSec ?? 9999;
  if (timeSec < startSec || timeSec > endSec) return null;

  const anchor = vfx.targetEntityId ? entityTransforms.get(vfx.targetEntityId) : undefined;
  const content = (() => {
    switch (vfx.kind) {
      case 'afterburner':
        return (
          <AfterburnerVfx
            timeSec={timeSec}
            position={vfx.position}
            scale={vfx.scale}
            color={vfx.color}
            secondaryColor={vfx.secondaryColor}
          />
        );
      case 'contrails':
        return (
          <ContrailsVfx
            timeSec={timeSec}
            position={vfx.position}
            color={vfx.color}
          />
        );
      case 'mach-cone':
        return <MachVaporConeVfx timeSec={timeSec} position={vfx.position} scale={vfx.scale} />;
      case 'missile-launch':
        return <MissileLaunchVfx timeSec={timeSec} startSec={startSec} position={vfx.position} />;
      case 'radar-pulse':
      case 'stealth-deflect':
        return (
          <RadarStealthVfx
            timeSec={timeSec}
            position={vfx.position}
            stealthMode={vfx.stealthMode ?? 'stealth'}
            scale={vfx.scale}
            color={vfx.color}
          />
        );
      case 'airflow':
        return <AirflowStreamlinesVfx timeSec={timeSec} position={vfx.position} scale={vfx.scale} />;
      case 'flares':
        return <FlareCountermeasuresVfx timeSec={timeSec} position={vfx.position} />;
      case 'muzzle-flash':
        return (
          <MuzzleFlashVfx
            timeSec={timeSec}
            startSec={startSec}
            position={vfx.position}
            scale={vfx.scale}
          />
        );
      default:
        return null;
    }
  })();

  if (!content) return null;

  if (anchor) {
    return (
      <group position={anchor.position} rotation={anchor.rotation} scale={anchor.scale}>
        {content}
      </group>
    );
  }
  return <group rotation={vfx.rotation}>{content}</group>;
};

function resolveSpeakingWindowsForPlacement(
  placement: CharacterPlacement,
  subtitleChunks: StoryboardScene3D['subtitleChunks']
): Array<[number, number]> | undefined {
  if (placement.speakingWindows && placement.speakingWindows.length > 0) {
    return placement.speakingWindows;
  }
  if (placement.speakingOverride !== undefined) {
    return undefined;
  }
  const linked = subtitleChunks
    .filter((c) => c.speakerCharacterId === placement.characterId)
    .map((c): [number, number] => [c.startSec, c.endSec]);
  return linked.length > 0 ? linked : undefined;
}

const DeclarativeMountRenderer: React.FC<{
  mount: StageMountSpec;
  rider?: CharacterPlacement;
  episode: EpisodeStoryboard3D;
  subtitleChunks: StoryboardScene3D['subtitleChunks'];
  progress: number;
  timeSec: number;
  windStrength?: number;
}> = ({ mount, rider, episode, subtitleChunks, progress, timeSec, windStrength = 0 }) => {
  const { pos } = resolveMotionPos(
    mount.startPosition,
    mount.endPosition,
    progress,
    mount.moveEasing ?? 'linear'
  );
  const rotY = resolveMotionRotY(mount.rotationY, mount.endRotationY, progress, mount.moveEasing);
  const isMoving = mount.isMoving ?? Boolean(mount.endPosition);

  const riderNode =
    rider && episode.characters[rider.characterId] ? (
      <CharacterRig
        character={episode.characters[rider.characterId]}
        action={rider.action}
        upperBodyAction={rider.upperBodyAction}
        timeSec={timeSec}
        phaseOffset={rider.phaseOffset}
        rightProp={rider.rightProp}
        leftProp={rider.leftProp}
        lookAtTarget={rider.lookAtTarget}
        expressionOverride={rider.expressionOverride}
        expressionCues={rider.expressionCues}
        speakingOverride={rider.speakingOverride}
        speakingWindows={resolveSpeakingWindowsForPlacement(rider, subtitleChunks)}
        windStrength={windStrength}
        showContactShadow={false}
      />
    ) : null;

  if (mount.kind === 'camel') {
    return (
      <ArticulatedCamel
        position={pos}
        rotationY={rotY}
        timeSec={timeSec}
        isMoving={isMoving}
        hasCargoPacks={mount.hasCargoPacks}
        coatColor={mount.coatColor}
        saddleColor={mount.saddleColor}
      >
        {riderNode}
      </ArticulatedCamel>
    );
  }

  return (
    <ArticulatedHorse
      position={pos}
      rotationY={rotY}
      timeSec={timeSec}
      isMoving={isMoving}
      coatColor={mount.coatColor}
      saddleColor={mount.saddleColor}
    >
      {riderNode}
    </ArticulatedHorse>
  );
};

const StoryboardScene3DContent: React.FC<{
  episode: EpisodeStoryboard3D;
  scene: StoryboardScene3D;
  durationInFrames: number;
  transitionImpulse?: CameraTransitionImpulse;
  renderSceneExtra?: StoryboardRunnerProps['renderSceneExtra'];
  /** v3.4 Optional freeze mode to hold the final 3D frame behind a blurred EndCard */
  freezeAtEnd?: boolean;
}> = ({ episode, scene, durationInFrames, transitionImpulse, renderSceneExtra, freezeAtEnd }) => {
  const rawFrame = useCurrentFrame(); // Local frame inside <Sequence layout="none">
  const { fps } = useVideoConfig();
  const frame = freezeAtEnd ? Math.max(0, durationInFrames - 1) : rawFrame;
  const timeSec = frame / fps;
  const progress = freezeAtEnd ? 1 : Math.min(1, frame / Math.max(1, durationInFrames - 1));

  const stage = scene.stage;
  const terrain = stage?.terrain ?? { kind: 'desert-camp' };
  const props = stage?.props ?? [];
  const mounts = stage?.mounts ?? [];

  const mountedByMountId = new Map<string, CharacterPlacement>();
  const groundPlacements: CharacterPlacement[] = [];
  for (const placement of scene.placements) {
    if (placement.mountedOnId) {
      mountedByMountId.set(placement.mountedOnId, placement);
    } else {
      groundPlacements.push(placement);
    }
  }

  // Compute current ground character world positions for deterministic camera occlusion guard
  const resolvedGroundPlacements = groundPlacements.map((placement) => {
    const motion = resolveMotionPos(
      placement.startPosition,
      placement.endPosition,
      progress,
      placement.moveEasing ?? 'linear'
    );
    return { placement, ...motion };
  });
  const characterPositions = resolvedGroundPlacements.map((item) => item.pos);

  // Resolve all v3.2 tech entity transforms once per frame (shared by entities, VFX & chase-cam)
  const techEntityTransforms = new Map<string, ResolvedTechTransform>();
  for (const ent of scene.techEntities ?? []) {
    techEntityTransforms.set(ent.entityId, resolveTechEntityWorldTransform(ent, progress, timeSec));
  }

  const followEnt = scene.cameraDirection.followEntityId
    ? techEntityTransforms.get(scene.cameraDirection.followEntityId)
    : undefined;
  const followTarget: CameraFollowTarget | undefined = followEnt
    ? { position: followEnt.position, forward: followEnt.forward, right: followEnt.right }
    : undefined;

  // Derive interior room camera bounds automatically when InteriorRoomKit is active (prevents wall blocking)
  const interiorSpec = stage?.setDressing?.interiorRoom;
  const roomBounds: CameraRoomBounds | undefined = interiorSpec
    ? (() => {
        const [rx, ry, rz] = interiorSpec.position ?? [0, 0, 0];
        const halfW = (interiorSpec.width ?? 8.4) * 0.5 - 0.55;
        const halfD = (interiorSpec.depth ?? 7.2) * 0.5 - 0.55;
        const maxH = (interiorSpec.height ?? 4.2) - 0.45;
        return {
          minX: rx - halfW,
          maxX: rx + halfW,
          minZ: rz - halfD,
          maxZ: rz + halfD + 1.8, // Front side of diorama room is open toward camera (+Z)
          maxY: ry + maxH,
        };
      })()
    : undefined;

  return (
    <LightingRig
      theme={scene.theme ?? episode.theme}
      preset={scene.lightingPreset}
      shadowQuality={episode.shadowQuality ?? 'standard'}
      timeSec={timeSec}
    >
      <CameraDirector
        keyframe={scene.cameraDirection}
        progress={progress}
        timeSec={timeSec}
        characterPositions={characterPositions}
        roomBounds={roomBounds}
        followTarget={followTarget}
        transitionImpulse={transitionImpulse}
      />

      {terrain.kind === 'desert-camp' ? (
        <DesertCampTerrain groundColor={terrain.groundColor} ridgeColor={terrain.ridgeColor} />
      ) : null}

      {terrain.kind === 'industrial-floor' || terrain.kind === 'clean-studio' ? (
        <StylizedFlatFloor kind={terrain.kind} groundColor={terrain.groundColor} />
      ) : null}

      {terrain.kind === 'high-altitude-sky' ? (
        <HighAltitudeSkyStage timeSec={timeSec} options={terrain.techOptions} />
      ) : null}

      {terrain.kind === 'studio-blueprint' ? (
        <StudioBlueprintStage options={terrain.techOptions} groundColor={terrain.groundColor} />
      ) : null}

      {terrain.kind === 'hangar-tarmac' ? (
        <HangarTarmacStage options={terrain.techOptions} groundColor={terrain.groundColor} />
      ) : null}

      {terrain.kind === 'open-ocean' ? (
        <OpenOceanStage timeSec={timeSec} options={terrain.techOptions} />
      ) : null}

      {stage?.proceduralTerrain ? (
        <ProceduralTerrain
          spec={stage.proceduralTerrain}
          materialMode={scene.materialMode ?? episode.materialMode ?? 'hybrid-stylized-pbr'}
        />
      ) : null}

      {stage?.setDressing ? (
        <StageSetDressing spec={stage.setDressing} timeSec={timeSec} />
      ) : null}

      {props.map((prop, idx) => (
        <DeclarativePropRenderer key={`${scene.sceneId}-prop-${idx}`} prop={prop} timeSec={timeSec} />
      ))}

      {mounts.map((mount) => (
        <DeclarativeMountRenderer
          key={`${scene.sceneId}-mount-${mount.mountId}`}
          mount={mount}
          rider={mountedByMountId.get(mount.mountId)}
          episode={episode}
          subtitleChunks={scene.subtitleChunks}
          progress={progress}
          timeSec={timeSec}
          windStrength={stage?.wind?.strength ?? 0}
        />
      ))}

      {resolvedGroundPlacements.map(({ placement, pos, distanceTraveled }) => {
        const charDef = episode.characters[placement.characterId];
        if (!charDef) return null;
        const transDur = placement.transitionDurationSec ?? 0.6;
        const transWeight = placement.transitionFromAction
          ? Math.min(1, timeSec / Math.max(0.05, transDur))
          : 1;

        return (
          <CharacterRig
            key={`${scene.sceneId}-${placement.characterId}`}
            character={charDef}
            action={placement.action}
            upperBodyAction={placement.upperBodyAction}
            transitionFromAction={placement.transitionFromAction}
            transitionWeight={transWeight}
            timeSec={timeSec}
            phaseOffset={placement.phaseOffset}
            distanceTraveled={distanceTraveled}
            position={pos}
            rotationY={resolveMotionRotY(
              placement.rotationY,
              placement.endRotationY,
              progress,
              placement.moveEasing
            )}
            lookAtTarget={placement.lookAtTarget}
            rightProp={placement.rightProp}
            leftProp={placement.leftProp}
            expressionOverride={placement.expressionOverride}
            expressionCues={placement.expressionCues}
            speakingOverride={placement.speakingOverride}
            speakingWindows={resolveSpeakingWindowsForPlacement(placement, scene.subtitleChunks)}
            actionTrack={placement.actionTrack}
            visemeCues={placement.visemeCues}
            windStrength={stage?.wind?.strength ?? 0}
          />
        );
      })}

      {/* v4.0 First-Class Species-Accurate Articulated Animals */}
      {(stage?.animals ?? []).map((animal) => {
        const motion = resolveMotionPos(
          animal.startPosition,
          animal.endPosition,
          progress,
          animal.moveEasing ?? 'linear'
        );
        const posY =
          animal.alignToTerrain && stage?.proceduralTerrain
            ? getTerrainHeight(motion.pos[0], motion.pos[2], stage.proceduralTerrain)
            : motion.pos[1];
        const rotY = resolveMotionRotY(
          animal.rotationY,
          animal.endRotationY,
          progress,
          animal.moveEasing
        );
        const riderDef = animal.riderCharacterId
          ? episode.characters[animal.riderCharacterId]
          : undefined;
        return (
          <ArticulatedAnimal
            key={`${scene.sceneId}-animal-${animal.animalId}`}
            species={animal.species}
            gait={animal.gait}
            position={[motion.pos[0], posY, motion.pos[2]]}
            rotationY={rotY}
            scale={animal.scale}
            timeSec={timeSec}
            phaseOffset={animal.phaseOffset}
            speed={animal.speed}
            coatColor={animal.coatColor}
            secondaryColor={animal.secondaryColor}
            saddleColor={animal.saddleColor}
            hasCargoPacks={animal.hasCargoPacks}
          >
            {riderDef ? (
              <CharacterRig
                character={riderDef}
                action="rideMount"
                timeSec={timeSec}
                showContactShadow={false}
              />
            ) : null}
          </ArticulatedAnimal>
        );
      })}

      {/* v4.0 GPU-Instanced Herds & Bird Flocks */}
      {(stage?.herds ?? []).map((herd) => {
        const q = resolveQualityProfile(scene.qualityProfile ?? episode.qualityProfile);
        return (
          <AnimalHerdInstanced
            key={`${scene.sceneId}-herd-${herd.herdId}`}
            spec={herd}
            timeSec={timeSec}
            maxInstances={q.maxInstancedCount}
          />
        );
      })}

      {/* v4.0 Modular Historical Land Vehicles & Sailing Vessels */}
      {(stage?.historicalVehicles ?? []).map((vehicle) => {
        const motion = resolveMotionPos(
          vehicle.startPosition,
          vehicle.endPosition,
          progress,
          vehicle.moveEasing ?? 'linear'
        );
        const isWater =
          vehicle.kind === 'sailing-dhow' ||
          vehicle.kind === 'sailing-caravel' ||
          vehicle.kind === 'sailing-junk' ||
          vehicle.kind === 'rowing-boat';
        const posY =
          !isWater && vehicle.alignToTerrain && stage?.proceduralTerrain
            ? getTerrainHeight(motion.pos[0], motion.pos[2], stage.proceduralTerrain)
            : motion.pos[1];
        const rotY = resolveMotionRotY(
          vehicle.rotationY,
          vehicle.endRotationY,
          progress,
          vehicle.moveEasing
        );
        const speed = vehicle.endPosition
          ? Math.hypot(
              vehicle.endPosition[0] - vehicle.startPosition[0],
              vehicle.endPosition[2] - vehicle.startPosition[2]
            ) / Math.max(0.1, scene.durationSeconds)
          : 0;
        const pos: [number, number, number] = [motion.pos[0], posY, motion.pos[2]];

        if (isWater) {
          return (
            <HistoricalVessel
              key={`${scene.sceneId}-veh-${vehicle.vehicleId}`}
              spec={vehicle}
              position={pos}
              rotationY={rotY}
              speed={speed}
              timeSec={timeSec}
            />
          );
        }

        const hitchedCount = vehicle.hitchedAnimalCount ?? 1;
        const hitchedNode = vehicle.hitchedAnimalKind ? (
          <group>
            {Array.from({ length: hitchedCount }, (_, idx) => {
              const offsetX = hitchedCount === 2 ? (idx === 0 ? -0.56 : 0.56) : 0;
              return (
                <ArticulatedAnimal
                  key={`hitch-${idx}`}
                  species={vehicle.hitchedAnimalKind!}
                  gait={
                    speed > 0.1
                      ? vehicle.hitchedAnimalKind === 'camel'
                        ? 'pace'
                        : 'trot'
                      : 'idle'
                  }
                  position={[offsetX, 0, 0]}
                  rotationY={0}
                  timeSec={timeSec}
                  phaseOffset={idx * 0.45}
                  speed={Math.max(0.6, speed * 0.7)}
                />
              );
            })}
          </group>
        ) : undefined;

        return (
          <HistoricalLandVehicle
            key={`${scene.sceneId}-veh-${vehicle.vehicleId}`}
            spec={vehicle}
            position={pos}
            rotationY={rotY}
            distanceTraveled={motion.distanceTraveled ?? 0}
            speed={speed}
            timeSec={timeSec}
            hitchedAnimalsNode={hitchedNode}
          />
        );
      })}

      {/* v4.0 Modular Historical Architecture */}
      {(stage?.architecture ?? []).map((arch) => (
        <HistoricalArchitecture key={`${scene.sceneId}-arch-${arch.id}`} spec={arch} />
      ))}

      {/* v4.0 Historical Everyday Objects & Equipment */}
      {(stage?.historicalProps ?? []).map((obj, idx) => (
        <HistoricalObject
          key={`${scene.sceneId}-hprop-${obj.id ?? idx}`}
          spec={obj}
          timeSec={timeSec}
        />
      ))}

      {/* v4.0 Procedural Water Body */}
      {stage?.waterBody ? (
        <WaterSurface spec={stage.waterBody} timeSec={timeSec} />
      ) : null}

      {/* v4.0 GPU-Instanced Environmental Scatter */}
      {(stage?.instancedScatter ?? []).map((sc, idx) => {
        const q = resolveQualityProfile(scene.qualityProfile ?? episode.qualityProfile);
        return (
          <InstancedScatter
            key={`${scene.sceneId}-scatter-${sc.kind}-${idx}`}
            spec={sc}
            terrain={stage?.proceduralTerrain}
            maxInstances={q.maxInstancedCount}
            timeSec={timeSec}
            windStrength={stage?.wind?.strength ?? 0.35}
          />
        );
      })}

      {/* v4.0 Volumetric Sun / Window God Rays */}
      {stage?.godRays &&
      resolveQualityProfile(scene.qualityProfile ?? episode.qualityProfile).godRaysEnabled ? (
        <VolumetricGodRays spec={stage.godRays} timeSec={timeSec} />
      ) : null}

      {/* v3.2 Hard-Surface, Vehicle & Tech History Entities */}
      {(scene.techEntities ?? []).map((ent) => {
        const tr = techEntityTransforms.get(ent.entityId);
        if (!tr) return null;
        return (
          <DeclarativeTechEntityRenderer
            key={`${scene.sceneId}-tech-${ent.entityId}`}
            entity={ent}
            transform={tr}
            progress={progress}
            timeSec={timeSec}
          />
        );
      })}

      {/* v3.2 Precision Multi-Vehicle Scale Comparison Stage */}
      {scene.scaleComparison ? (
        <ScaleComparisonRig spec={scene.scaleComparison} progress={progress} timeSec={timeSec} />
      ) : null}

      {/* v3.2 Stylized Cel-Shaded Tech VFX */}
      {(scene.techVfx ?? []).map((vfx) => (
        <DeclarativeTechVfxRenderer
          key={`${scene.sceneId}-vfx-${vfx.id}`}
          vfx={vfx}
          entityTransforms={techEntityTransforms}
          timeSec={timeSec}
        />
      ))}

      {stage?.particles ? (
        <AtmosphericParticles3D
          timeSec={timeSec}
          mode={stage.particles.mode}
          count={Math.max(
            8,
            Math.round(
              (stage.particles.count ?? 72) *
                resolveQualityProfile(scene.qualityProfile ?? episode.qualityProfile)
                  .particleMultiplier
            )
          )}
          seed={stage.particles.seed}
          windStrength={stage?.wind?.strength ?? 0}
        />
      ) : null}

      {renderSceneExtra
        ? renderSceneExtra({
            episode,
            scene,
            frame,
            durationInFrames,
            timeSec,
            progress,
          })
        : null}
    </LightingRig>
  );
};

/**
 * Generic Data-Driven 3D Storyboard Runner (v3.2 — Character Diorama + Hard-Surface & Tech History).
 * Uses ONE persistent `<ThreeCanvas gl={{ localClippingEnabled: true }}>`, Theme-Adaptive Grading,
 * Hard-Surface Vehicles & Gadgets, Tech VFX, 3D-Anchored Callouts, FinishingLayer, Scene Transitions,
 * `renderSceneExtra` plugin hook, and Aspect-Ratio Agnostic Overlays.
 */
export const StoryboardRunner: React.FC<StoryboardRunnerProps> = ({
  episode,
  projectConfig,
  renderSceneExtra,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const safe = useSafeArea();

  const scheduled = useMemo<ScheduledScene[]>(() => {
    let cursor = 0;
    return episode.scenes.map((scene, index) => {
      const durationInFrames = Math.max(1, Math.round(scene.durationSeconds * fps));
      const entry: ScheduledScene = {
        scene,
        startFrame: cursor,
        durationInFrames,
        index,
      };
      cursor += durationInFrames;
      return entry;
    });
  }, [episode.scenes, fps]);

  const activeEntry =
    scheduled.find(
      (item) => frame >= item.startFrame && frame < item.startFrame + item.durationInFrames
    ) ?? scheduled[scheduled.length - 1];

  const activeScene = activeEntry.scene;
  const activeTheme = resolveThemeSpec(activeScene.theme ?? episode.theme, activeScene.lightingPreset);
  const localFrame = Math.max(0, frame - activeEntry.startFrame);
  const localTimeSec = localFrame / fps;
  const localProgress = Math.min(1, localFrame / Math.max(1, activeEntry.durationInFrames - 1));
  const isEndCard = Boolean(activeScene.isEndCard);
  const resolvedWatermark = normalizeBrandTag(episode.watermarkLabel);

  // Detect if the immediately following scene is an EndCard so subtitles fade out cleanly
  const nextEntry = scheduled[activeEntry.index + 1];
  const fadeOutRemainingFrames =
    nextEntry?.scene.isEndCard
      ? Math.max(0, activeEntry.startFrame + activeEntry.durationInFrames - frame)
      : undefined;

  // Deterministic transition boundaries & camera impulse for whip-pan / zoom-match
  const transitionBoundaries = useMemo(
    () =>
      scheduled.map((item) => ({
        startFrame: item.startFrame,
        durationInFrames: item.durationInFrames,
        transitionToNext: item.scene.transitionToNext,
      })),
    [scheduled]
  );
  const transitionImpulse = computeTransitionCameraImpulse(transitionBoundaries, frame, fps);

  // Compute deterministic camera & entity transforms for 3D-Anchored Callouts (zero lag!)
  const activeEntityTransforms = new Map<string, ResolvedTechTransform>();
  if (activeScene.callouts3D?.length) {
    for (const ent of activeScene.techEntities ?? []) {
      activeEntityTransforms.set(
        ent.entityId,
        resolveTechEntityWorldTransform(ent, localProgress, localTimeSec)
      );
    }
  }
  const activeFollowEnt = activeScene.cameraDirection.followEntityId
    ? activeEntityTransforms.get(activeScene.cameraDirection.followEntityId)
    : undefined;
  const activeCameraTransform = activeScene.callouts3D?.length
    ? computeCameraTransform(
        activeScene.cameraDirection,
        localProgress,
        localTimeSec,
        width / Math.max(1, height),
        {
          followTarget: activeFollowEnt
            ? {
                position: activeFollowEnt.position,
                forward: activeFollowEnt.forward,
                right: activeFollowEnt.right,
              }
            : undefined,
          transitionImpulse,
        }
      )
    : null;

  const content = (
    <AbsoluteFill style={{ backgroundColor: activeTheme.bgColor }}>
      <BrandFontsLoader />
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        gl={{ localClippingEnabled: true }}
        camera={{ fov: 44, near: 0.1, far: 180 }}
      >
        {scheduled
          .filter((item) => !item.scene.cutaway2D)
          .map((item) => {
            // v3.4 Frozen Blurred Last-Frame Backdrop for EndCard scenes
            let renderScene = item.scene;
            let renderDuration = item.durationInFrames;
            let freezeAtEnd = false;

            if (item.scene.isEndCard && item.scene.holdLastSceneBackdrop) {
              for (let i = item.index - 1; i >= 0; i--) {
                const candidate = scheduled[i];
                if (!candidate.scene.cutaway2D && !candidate.scene.isEndCard) {
                  renderScene = candidate.scene;
                  renderDuration = candidate.durationInFrames;
                  freezeAtEnd = true;
                  break;
                }
              }
            }

            return (
              <Sequence
                key={item.scene.sceneId}
                from={item.startFrame}
                durationInFrames={item.durationInFrames}
                layout="none"
              >
                <StoryboardScene3DContent
                  episode={episode}
                  scene={renderScene}
                  durationInFrames={renderDuration}
                  transitionImpulse={freezeAtEnd ? undefined : transitionImpulse}
                  renderSceneExtra={renderSceneExtra}
                  freezeAtEnd={freezeAtEnd}
                />
              </Sequence>
            );
          })}
      </ThreeCanvas>

      {/* Hybrid 2D Cutaway Inserts (Theme-Adaptive: Map, Timeline, Archive & Spec-Card) */}
      {scheduled
        .filter((item) => Boolean(item.scene.cutaway2D))
        .map((item) => {
          const itemTheme = resolveThemeSpec(
            item.scene.theme ?? episode.theme,
            item.scene.lightingPreset
          );
          return (
            <Sequence
              key={`cutaway-${item.scene.sceneId}`}
              from={item.startFrame}
              durationInFrames={item.durationInFrames}
            >
              <Cutaway2D
                spec={item.scene.cutaway2D!}
                durationInFrames={item.durationInFrames}
                theme={itemTheme}
                revealStyle={item.scene.cutawayRevealStyle ?? item.scene.cutaway2D?.revealStyle}
              />
            </Sequence>
          );
        })}

      {/* v3.2 3D-Anchored Technical Callouts (projected cleanly to 2D Safe Zone) */}
      {!activeScene.cutaway2D && activeScene.callouts3D?.length && activeCameraTransform ? (
        <Sequence
          key={`callouts-${activeScene.sceneId}`}
          from={activeEntry.startFrame}
          durationInFrames={activeEntry.durationInFrames}
        >
          <Callout3DOverlay
            callouts={activeScene.callouts3D}
            cameraTransform={activeCameraTransform}
            entityTransforms={activeEntityTransforms}
            sceneTimeSec={localTimeSec}
            theme={activeTheme}
          />
        </Sequence>
      ) : null}

      {/* 2D Deterministic Cinematic Finishing & Color Grading Layer (v4.0) */}
      <FinishingLayer
        finishing={activeTheme.finishing}
        colorGrading={activeScene.colorGrading ?? episode.colorGrading}
        dof={
          activeScene.depthOfField ??
          (activeScene.cameraDirection.aperture && activeScene.cameraDirection.focusDistance
            ? {
                enabled: resolveQualityProfile(
                  activeScene.qualityProfile ?? episode.qualityProfile
                ).dofEnabled,
                focusDistance: activeScene.cameraDirection.focusDistance,
                aperture: activeScene.cameraDirection.aperture,
              }
            : undefined)
        }
        bloomEnabled={
          resolveQualityProfile(activeScene.qualityProfile ?? episode.qualityProfile).bloomEnabled
        }
        disabled={Boolean(activeScene.cutaway2D)}
      />

      {/* Global BTD Corner Brand Tag ("BTD") & Optional Reconstruction Note (Safe-Zone 9:16 & 16:9) */}
      {!isEndCard &&
      !activeScene.cutaway2D &&
      (resolvedWatermark || episode.reconstructionNote) ? (
        <div
          style={{
            position: 'absolute',
            top: safe.hudTop,
            left: safe.hudSide,
            right: safe.hudSide,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            pointerEvents: 'none',
          }}
        >
          {resolvedWatermark ? (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: Math.round(9 * safe.scale),
                padding: `${Math.round(7 * safe.scale)}px ${Math.round(15 * safe.scale)}px`,
                backgroundColor: BTD_WATERMARK_DEFAULTS.backdropColor,
                border: `1.5px solid ${BTD_WATERMARK_DEFAULTS.borderColor}`,
                borderRadius: Math.round(BTD_WATERMARK_DEFAULTS.borderRadiusPx * safe.scale),
                opacity: BTD_WATERMARK_DEFAULTS.opacity,
                boxShadow: '0 6px 18px rgba(7, 11, 20, 0.44)',
              }}
            >
              <span
                style={{
                  width: Math.round(9 * safe.scale),
                  height: Math.round(9 * safe.scale),
                  borderRadius: 999,
                  backgroundColor: activeTheme.accentColor ?? BTD_WATERMARK_DEFAULTS.accentColor,
                  flexShrink: 0,
                }}
              />
              <span
                style={{
                  fontFamily: BTD_WATERMARK_DEFAULTS.fontFamily,
                  fontSize: Math.round(BTD_WATERMARK_DEFAULTS.fontSizePx * safe.scale),
                  fontWeight: BTD_WATERMARK_DEFAULTS.fontWeight,
                  letterSpacing: '0.16em',
                  color: BTD_WATERMARK_DEFAULTS.textColor,
                  lineHeight: 1,
                }}
              >
                {resolvedWatermark}
              </span>
            </div>
          ) : (
            <div />
          )}
          {episode.reconstructionNote ? (
            <div
              style={{
                padding: `${Math.round(6 * safe.scale)}px ${Math.round(14 * safe.scale)}px`,
                backgroundColor: 'rgba(27, 39, 64, 0.84)',
                border: '1.5px solid rgba(232, 168, 107, 0.45)',
                borderRadius: Math.round(10 * safe.scale),
                fontFamily: BTD_FONTS.body,
                fontSize: Math.round(15 * safe.scale),
                fontWeight: 600,
                color: BTD_COLORS.softIceText,
                boxShadow: '0 6px 16px rgba(7, 11, 20, 0.36)',
              }}
            >
              {episode.reconstructionNote}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Documentary Cut Transitions */}
      <SceneTransition scheduled={transitionBoundaries} globalFrame={frame} fps={fps} />

      {/* Responsive Subtitles or End Card */}
      {!isEndCard ? (
        <Sequence
          key={`sub-${activeScene.sceneId}`}
          from={activeEntry.startFrame}
          durationInFrames={activeEntry.durationInFrames}
        >
          <Subtitles
            chunks={activeScene.subtitleChunks}
            defaultBadge={activeScene.subtitleBadge}
            sceneTimeSec={localTimeSec}
            theme={activeTheme}
            style={episode.subtitleStyle}
            fadeOutRemainingFrames={fadeOutRemainingFrames}
          />
        </Sequence>
      ) : (
        <Sequence
          from={activeEntry.startFrame}
          durationInFrames={activeEntry.durationInFrames}
        >
          <EndCard
            seriesTitle={episode.seriesTitle}
            headline={episode.closingHeadline}
            subline={episode.closingSubline}
            partLabel={episode.partLabel}
            tagline={episode.tagline}
            theme={activeTheme}
          />
        </Sequence>
      )}
    </AbsoluteFill>
  );

  return projectConfig ? <ProjectProvider config={projectConfig}>{content}</ProjectProvider> : content;
};
