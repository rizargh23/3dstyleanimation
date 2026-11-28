import type React from 'react';
import { useMemo } from 'react';
import { ThreeCanvas } from '@remotion/three';
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig } from 'remotion';
import { CharacterRig } from '../engine/character/CharacterRig';
import { CameraDirector, type CameraTransitionImpulse } from '../engine/core/CameraDirector';
import { LightingRig } from '../engine/core/LightingRig';
import { applyEasing, lerp } from '../engine/core/prng';
import { resolveThemeSpec } from '../engine/core/themes';
import { AtmosphericParticles3D } from '../engine/environment/AtmosphericParticles';
import { DesertCampTerrain } from '../engine/environment/DesertTerrain';
import { StageSetDressing, StylizedFlatFloor } from '../engine/environment/SetDressing';
import { ArticulatedCamel } from '../engine/mounts/ArticulatedCamel';
import { ArticulatedHorse } from '../engine/mounts/ArticulatedHorse';
import { ArabianTent } from '../engine/props/ArabianTent';
import { CampfireProp } from '../engine/props/CampfireProp';
import {
  ControlPanelProp,
  PracticalLampProp,
  ValveWheelPipe,
} from '../engine/props/DocumentaryProps';
import { StagePedestal } from '../engine/props/StagePedestal';
import { StandingTorch } from '../engine/props/StandingTorch';
import { WeaponAndSupplyCluster } from '../engine/props/WeaponAndSupplyCluster';
import { Cutaway2D } from '../overlays/cutaway/Cutaway2D';
import { EndCard } from '../overlays/EndCard';
import { FinishingLayer } from '../overlays/layout/FinishingLayer';
import { useSafeArea } from '../overlays/layout/SafeArea';
import { Subtitles } from '../overlays/Subtitles';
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

export interface SceneExtraRenderContext {
  episode: EpisodeStoryboard3D;
  scene: StoryboardScene3D;
  frame: number;
  durationInFrames: number;
  timeSec: number;
  progress: number;
}

export interface StoryboardRunnerProps {
  episode: EpisodeStoryboard3D;
  /**
   * Optional plugin hook rendered inside each 3D scene's `<LightingRig>` so episode projects
   * can inject era-specific terrains, architectures, ships, or props without forking the engine.
   */
  renderSceneExtra?: (ctx: SceneExtraRenderContext) => React.ReactNode;
}

const StoryboardScene3DContent: React.FC<{
  episode: EpisodeStoryboard3D;
  scene: StoryboardScene3D;
  durationInFrames: number;
  transitionImpulse?: CameraTransitionImpulse;
  renderSceneExtra?: (ctx: SceneExtraRenderContext) => React.ReactNode;
}> = ({ episode, scene, durationInFrames, transitionImpulse, renderSceneExtra }) => {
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

  return (
    <LightingRig
      theme={scene.theme ?? episode.theme}
      preset={scene.lightingPreset}
      shadowQuality={episode.shadowQuality ?? 'standard'}
    >
      <CameraDirector
        keyframe={scene.cameraDirection}
        progress={progress}
        timeSec={timeSec}
        characterPositions={characterPositions}
        transitionImpulse={transitionImpulse}
      />

      {terrain.kind === 'desert-camp' ? (
        <DesertCampTerrain groundColor={terrain.groundColor} ridgeColor={terrain.ridgeColor} />
      ) : null}

      {terrain.kind === 'industrial-floor' || terrain.kind === 'clean-studio' ? (
        <StylizedFlatFloor kind={terrain.kind} groundColor={terrain.groundColor} />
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
          progress={progress}
          timeSec={timeSec}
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
 * Generic Data-Driven 3D Storyboard Runner (v3.1 — Local Package & Plugin Extensible).
 * Uses ONE persistent <ThreeCanvas> with <Sequence layout="none">, Theme-Adaptive Color Grading,
 * 3-Layer Set Dressing, Sharp Documentary Props, Deterministic FinishingLayer,
 * Scene Transitions, `renderSceneExtra` plugin hook, and Aspect-Ratio Agnostic Overlays.
 */
export const StoryboardRunner: React.FC<StoryboardRunnerProps> = ({
  episode,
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
  const isEndCard = Boolean(activeScene.isEndCard);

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

  return (
    <AbsoluteFill style={{ backgroundColor: activeTheme.bgColor }}>
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: 44, near: 0.1, far: 140 }}>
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
                transitionImpulse={transitionImpulse}
                renderSceneExtra={renderSceneExtra}
              />
            </Sequence>
          ))}
      </ThreeCanvas>

      {/* Hybrid 2D Cutaway Inserts (Theme-Adaptive) */}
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

      {/* 2D Deterministic Cinematic Finishing Layer (Adaptive Vignette + Grade + Film Grain) */}
      <FinishingLayer
        finishing={activeTheme.finishing}
        disabled={Boolean(activeScene.cutaway2D)}
      />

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
                color: 'rgba(248, 240, 224, 0.88)',
                textShadow: '0 2px 10px rgba(0,0,0,0.75)',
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
                backgroundColor: activeTheme.subtitleBackdropColor,
                border: `1px solid ${activeTheme.accentColor}`,
                borderRadius: 6,
                fontFamily: 'Segoe UI, Inter, sans-serif',
                fontSize: Math.round(16 * safe.scale),
                fontWeight: 600,
                color: activeTheme.subtitleTextColor,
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
};
