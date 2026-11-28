import type React from 'react';
import { useMemo } from 'react';
import { ThreeCanvas } from '@remotion/three';
import { AbsoluteFill, interpolate, Sequence, useCurrentFrame, useVideoConfig } from 'remotion';
import { CharacterRig } from '../engine/character/CharacterRig';
import { CameraDirector } from '../engine/core/CameraDirector';
import { LightingRig } from '../engine/core/LightingRig';
import { applyEasing, lerp } from '../engine/core/prng';
import { AtmosphericParticles3D } from '../engine/environment/AtmosphericParticles';
import { DesertCampTerrain } from '../engine/environment/DesertTerrain';
import { ArticulatedCamel } from '../engine/mounts/ArticulatedCamel';
import { ArticulatedHorse } from '../engine/mounts/ArticulatedHorse';
import { ArabianTent } from '../engine/props/ArabianTent';
import { CampfireProp } from '../engine/props/CampfireProp';
import { StagePedestal } from '../engine/props/StagePedestal';
import { StandingTorch } from '../engine/props/StandingTorch';
import { WeaponAndSupplyCluster } from '../engine/props/WeaponAndSupplyCluster';
import { Cutaway2D } from '../overlays/cutaway/Cutaway2D';
import { EndCard } from '../overlays/EndCard';
import { useSafeArea } from '../overlays/layout/SafeArea';
import { Subtitles } from '../overlays/Subtitles';
import type {
  CharacterPlacement,
  EpisodeStoryboard3D,
  StageMountSpec,
  StagePropSpec,
  StoryboardScene3D,
} from '../schema/storyboard';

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
      return <CampfireProp position={prop.position} timeSec={timeSec} />;
    case 'standing-torch':
      return <StandingTorch position={prop.position} timeSec={timeSec} />;
    case 'weapon-supply-cluster':
      return <WeaponAndSupplyCluster position={prop.position} rotationY={prop.rotationY} />;
    case 'stage-pedestal':
      return <StagePedestal position={prop.position} args={prop.args} color={prop.color} />;
    default:
      return null;
  }
};

const DeclarativeMountRenderer: React.FC<{
  mount: StageMountSpec;
  rider?: CharacterPlacement;
  episode: EpisodeStoryboard3D;
  progress: number;
  timeSec: number;
}> = ({ mount, rider, episode, progress, timeSec }) => {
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
        speakingOverride={rider.speakingOverride}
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
}> = ({ episode, scene, durationInFrames }) => {
  const frame = useCurrentFrame(); // Local frame inside <Sequence layout="none">
  const { fps } = useVideoConfig();
  const timeSec = frame / fps;
  const progress = Math.min(1, frame / Math.max(1, durationInFrames - 1));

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

  return (
    <LightingRig preset={scene.lightingPreset}>
      <CameraDirector keyframe={scene.cameraDirection} progress={progress} timeSec={timeSec} />

      {terrain.kind === 'desert-camp' ? (
        <DesertCampTerrain groundColor={terrain.groundColor} ridgeColor={terrain.ridgeColor} />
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
          progress={progress}
          timeSec={timeSec}
        />
      ))}

      {groundPlacements.map((placement) => {
        const charDef = episode.characters[placement.characterId];
        if (!charDef) return null;
        const { pos, distanceTraveled } = resolveMotionPos(
          placement.startPosition,
          placement.endPosition,
          progress,
          placement.moveEasing ?? 'linear'
        );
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
            speakingOverride={placement.speakingOverride}
          />
        );
      })}

      {stage?.particles ? (
        <AtmosphericParticles3D
          timeSec={timeSec}
          mode={stage.particles.mode}
          count={stage.particles.count}
          seed={stage.particles.seed}
        />
      ) : null}
    </LightingRig>
  );
};

/**
 * FPS-independent documentary transition overlay (`quick-dip` & `match-cut`).
 */
const SceneTransitionOverlay: React.FC<{
  scheduled: ScheduledScene[];
  globalFrame: number;
  fps: number;
}> = ({ scheduled, globalFrame, fps }) => {
  const dipHalfWindow = Math.max(2, Math.round(0.15 * fps));
  const matchHalfWindow = Math.max(2, Math.round(0.12 * fps));
  let dipOpacity = 0;

  for (let i = 0; i < scheduled.length - 1; i++) {
    const item = scheduled[i];
    const boundary = item.startFrame + item.durationInFrames;
    const dist = Math.abs(globalFrame - boundary);

    if (item.scene.transitionToNext === 'quick-dip' && dist <= dipHalfWindow) {
      const val = interpolate(dist, [0, dipHalfWindow], [0.88, 0], { extrapolateRight: 'clamp' });
      dipOpacity = Math.max(dipOpacity, val);
    } else if (item.scene.transitionToNext === 'match-cut' && dist <= matchHalfWindow) {
      const val = interpolate(dist, [0, matchHalfWindow], [0.32, 0], { extrapolateRight: 'clamp' });
      dipOpacity = Math.max(dipOpacity, val);
    }
  }

  if (dipOpacity <= 0.005) return null;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#0A090D',
        opacity: dipOpacity,
        pointerEvents: 'none',
      }}
    />
  );
};

/**
 * Generic Data-Driven 3D Storyboard Runner (9:16 & 16:9).
 * Uses ONE persistent <ThreeCanvas> with <Sequence layout="none">, declarative stage props/mounts,
 * aspect-ratio agnostic SafeArea overlays, and zero episode-specific hardcoding.
 */
export const StoryboardRunner: React.FC<{ episode: EpisodeStoryboard3D }> = ({ episode }) => {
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
  const localFrame = Math.max(0, frame - activeEntry.startFrame);
  const localTimeSec = localFrame / fps;
  const isEndCard = Boolean(activeScene.isEndCard);

  return (
    <AbsoluteFill style={{ backgroundColor: '#0C101C' }}>
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: 48, near: 0.1, far: 140 }}>
        {scheduled
          .filter((item) => !item.scene.cutaway2D)
          .map((item) => (
            <Sequence
              key={item.scene.sceneId}
              from={item.startFrame}
              durationInFrames={item.durationInFrames}
              layout="none"
            >
              <StoryboardScene3DContent
                episode={episode}
                scene={item.scene}
                durationInFrames={item.durationInFrames}
              />
            </Sequence>
          ))}
      </ThreeCanvas>

      {/* Hybrid 2D Cutaway Inserts */}
      {scheduled
        .filter((item) => Boolean(item.scene.cutaway2D))
        .map((item) => (
          <Sequence
            key={`cutaway-${item.scene.sceneId}`}
            from={item.startFrame}
            durationInFrames={item.durationInFrames}
          >
            <Cutaway2D spec={item.scene.cutaway2D!} durationInFrames={item.durationInFrames} />
          </Sequence>
        ))}

      {/* Cinematic Documentary Vignette */}
      {!activeScene.cutaway2D ? (
        <AbsoluteFill
          style={{
            pointerEvents: 'none',
            background:
              'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 48%, rgba(10,8,12,0.52) 100%)',
          }}
        />
      ) : null}

      {/* Optional Top HUD Watermark & Reconstruction Note (aspect-ratio safe) */}
      {!isEndCard &&
      !activeScene.cutaway2D &&
      (episode.watermarkLabel || episode.reconstructionNote) ? (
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
          {episode.watermarkLabel ? (
            <div
              style={{
                fontFamily: 'Georgia, "Times New Roman", serif',
                fontSize: Math.round(22 * safe.scale),
                fontWeight: 700,
                letterSpacing: '0.2em',
                color: 'rgba(248, 224, 174, 0.8)',
                textShadow: '0 2px 10px rgba(0,0,0,0.8)',
              }}
            >
              {episode.watermarkLabel}
            </div>
          ) : (
            <div />
          )}
          {episode.reconstructionNote ? (
            <div
              style={{
                padding: '5px 14px',
                backgroundColor: 'rgba(14, 12, 16, 0.65)',
                border: '1px solid rgba(232, 182, 84, 0.45)',
                borderRadius: 6,
                fontFamily: 'Segoe UI, Inter, sans-serif',
                fontSize: Math.round(16 * safe.scale),
                fontWeight: 600,
                color: 'rgba(251, 243, 224, 0.8)',
              }}
            >
              {episode.reconstructionNote}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Documentary Cut Transitions */}
      <SceneTransitionOverlay scheduled={scheduled} globalFrame={frame} fps={fps} />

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
          />
        </Sequence>
      )}
    </AbsoluteFill>
  );
};
