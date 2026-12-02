import type React from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';
import * as THREE from 'three';
import { BTD_COLORS, BTD_FONTS } from '../../engine/core/brandTokens';
import type { ComputedCameraTransform } from '../../engine/core/CameraDirector';
import { applyEasing, lerp } from '../../engine/core/prng';
import { evaluateFlightPath } from '../../engine/tech/FlightPathController';
import type { Callout3DSpec, TechEntitySpec } from '../../schema/tech';
import type { ThemePaletteSpec } from '../../schema/theme';
import { useSafeArea } from '../layout/SafeArea';

export interface ResolvedTechTransform {
  position: [number, number, number];
  rotation: [number, number, number];
  scale: number;
  forward: [number, number, number];
  right: [number, number, number];
}

/**
 * Shared deterministic world transform resolver for any TechEntitySpec.
 * Used identically by StoryboardRunner (3D rendering), CameraDirector (followTarget),
 * and Callout3D (exact millimeter-accurate 3D -> 2D anchor projection).
 */
export function resolveTechEntityWorldTransform(
  entity: TechEntitySpec,
  progress: number,
  timeSec: number
): ResolvedTechTransform {
  const scale = entity.scale ?? 1.0;

  if (entity.flightPath && entity.flightPath.waypoints.length >= 2) {
    const sample = evaluateFlightPath(entity.flightPath, progress, timeSec);
    return {
      position: sample.position,
      rotation: sample.rotation,
      scale,
      forward: sample.forward,
      right: sample.right,
    };
  }

  const startPos = entity.position ?? [0, 0, 0];
  const endPos = entity.endPosition ?? startPos;
  const startRot = entity.rotation ?? [0, 0, 0];
  const endRot = entity.endRotation ?? startRot;
  const t = applyEasing(Math.max(0, Math.min(1, progress)), 'ease-in-out');

  const position: [number, number, number] = [
    lerp(startPos[0], endPos[0], t),
    lerp(startPos[1], endPos[1], t),
    lerp(startPos[2], endPos[2], t),
  ];
  const rotation: [number, number, number] = [
    lerp(startRot[0], endRot[0], t),
    lerp(startRot[1], endRot[1], t),
    lerp(startRot[2], endRot[2], t),
  ];

  const euler = new THREE.Euler(rotation[0], rotation[1], rotation[2], 'XYZ');
  const fwd = new THREE.Vector3(0, 0, -1).applyEuler(euler).normalize();
  const rgt = new THREE.Vector3(1, 0, 0).applyEuler(euler).normalize();

  return {
    position,
    rotation,
    scale,
    forward: [fwd.x, fwd.y, fwd.z],
    right: [rgt.x, rgt.y, rgt.z],
  };
}

/**
 * Pure deterministic 3D world-space -> 2D pixel screen-space projector.
 * Reconstructs the exact Three.js PerspectiveCamera matrix from ComputedCameraTransform.
 */
export function projectWorldToScreen(
  worldPos: [number, number, number],
  cam: ComputedCameraTransform,
  width: number,
  height: number
): { x: number; y: number; visible: boolean } {
  const aspect = width / Math.max(1, height);
  const camera = new THREE.PerspectiveCamera(cam.fov, aspect, 0.1, 200);
  camera.position.set(cam.position[0], cam.position[1], cam.position[2]);
  camera.lookAt(cam.lookAt[0], cam.lookAt[1], cam.lookAt[2]);
  camera.updateMatrixWorld(true);
  camera.updateProjectionMatrix();

  const v = new THREE.Vector3(worldPos[0], worldPos[1], worldPos[2]);
  v.project(camera);

  const visible = v.z >= -1 && v.z <= 1;
  const x = (v.x * 0.5 + 0.5) * width;
  const y = (-v.y * 0.5 + 0.5) * height;
  return { x, y, visible };
}

/**
 * 3D-Anchored Technical Callout Overlay (v3.2 — Safe-Zone 9:16 & 16:9 Protected).
 * Draws crisp SVG leader lines from exact 3D feature coordinates to non-overlapping
 * editorial label docks well clear of TikTok/Reels/Shorts buttons & bottom subtitles.
 */
export const Callout3DOverlay: React.FC<{
  callouts: Callout3DSpec[];
  cameraTransform: ComputedCameraTransform;
  entityTransforms: Map<string, ResolvedTechTransform>;
  sceneTimeSec: number;
  theme?: ThemePaletteSpec;
}> = ({ callouts, cameraTransform, entityTransforms, sceneTimeSec, theme }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const safe = useSafeArea();

  if (!callouts || callouts.length === 0) return null;

  const isPortrait = safe.orientation === 'portrait';
  const defaultAccent = theme?.accentColor ?? BTD_COLORS.fajrApricot;
  const backdrop = theme?.subtitleBackdropColor ?? BTD_COLORS.subtitleScrimRgba;
  const labelWidth = isPortrait ? Math.round(320 * safe.scale) : Math.round(330 * safe.scale);
  const leftDockX = Math.round(52 * safe.scale);
  const rightDockX = width - (isPortrait ? Math.round(128 * safe.scale) : Math.round(72 * safe.scale)) - labelWidth;
  const baseTopY = isPortrait ? Math.round(315 * safe.scale) : Math.round(145 * safe.scale);
  const slotStepY = isPortrait ? Math.round(126 * safe.scale) : Math.round(115 * safe.scale);

  const rendered = callouts
    .map((c, idx) => {
      const startSec = c.startSec ?? 0;
      const endSec = c.endSec ?? 9999;
      if (sceneTimeSec < startSec || sceneTimeSec > endSec) return null;

      let worldTarget: [number, number, number] = c.target;
      if (c.anchorEntityId) {
        const ent = entityTransforms.get(c.anchorEntityId);
        if (ent) {
          const euler = new THREE.Euler(ent.rotation[0], ent.rotation[1], ent.rotation[2], 'XYZ');
          const local = new THREE.Vector3(
            c.target[0] * ent.scale,
            c.target[1] * ent.scale,
            c.target[2] * ent.scale
          ).applyEuler(euler);
          worldTarget = [
            ent.position[0] + local.x,
            ent.position[1] + local.y,
            ent.position[2] + local.z,
          ];
        }
      }

      const proj = projectWorldToScreen(worldTarget, cameraTransform, width, height);
      if (!proj.visible) return null;

      const enter = spring({
        frame: Math.max(0, frame - Math.round(startSec * fps)),
        fps,
        config: { damping: 16, stiffness: 160 },
      });

      const side: 'left' | 'right' =
        c.side === 'left' || c.side === 'right'
          ? c.side
          : proj.x < width * 0.5
            ? 'left'
            : 'right';

      const slot = c.slotIndex ?? idx;
      const dockX = side === 'left' ? leftDockX : rightDockX;
      const dockY = baseTopY + slot * slotStepY;
      const anchorEdgeX = side === 'left' ? dockX + labelWidth : dockX;
      const anchorEdgeY = dockY + Math.round(26 * safe.scale);
      const elbowX =
        side === 'left'
          ? Math.min(proj.x, anchorEdgeX + Math.round(42 * safe.scale))
          : Math.max(proj.x, anchorEdgeX - Math.round(42 * safe.scale));

      return {
        c,
        proj,
        enter,
        side,
        dockX,
        dockY,
        anchorEdgeX,
        anchorEdgeY,
        elbowX,
        accent: c.accentColor ?? defaultAccent,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  if (rendered.length === 0) return null;

  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      {/* Crisp SVG Leader Lines & Target Reticles */}
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ position: 'absolute', inset: 0 }}
        aria-hidden="true"
      >
        {rendered.map((item) => (
          <g key={`line-${item.c.id}`} opacity={item.enter}>
            <polyline
              points={`${item.proj.x.toFixed(1)},${item.proj.y.toFixed(1)} ${item.elbowX.toFixed(1)},${item.anchorEdgeY.toFixed(1)} ${item.anchorEdgeX.toFixed(1)},${item.anchorEdgeY.toFixed(1)}`}
              fill="none"
              stroke="rgba(8, 12, 18, 0.72)"
              strokeWidth={5}
              strokeLinejoin="round"
            />
            <polyline
              points={`${item.proj.x.toFixed(1)},${item.proj.y.toFixed(1)} ${item.elbowX.toFixed(1)},${item.anchorEdgeY.toFixed(1)} ${item.anchorEdgeX.toFixed(1)},${item.anchorEdgeY.toFixed(1)}`}
              fill="none"
              stroke={item.accent}
              strokeWidth={2.5}
              strokeLinejoin="round"
            />
            <circle
              cx={item.proj.x}
              cy={item.proj.y}
              r={10 * item.enter}
              fill="none"
              stroke={item.accent}
              strokeWidth={2.2}
              opacity={0.85}
            />
            <circle cx={item.proj.x} cy={item.proj.y} r={4.5} fill="#FFFFFF" />
          </g>
        ))}
      </svg>

      {/* Safe-Zone Editorial Label Badges */}
      {rendered.map((item) => (
        <div
          key={`lbl-${item.c.id}`}
          style={{
            position: 'absolute',
            left: item.dockX,
            top: item.dockY,
            width: labelWidth,
            padding: `${Math.round(10 * safe.scale)}px ${Math.round(14 * safe.scale)}px`,
            backgroundColor: backdrop,
            borderLeft: item.side === 'left' ? `4px solid ${item.accent}` : `1.5px solid ${BTD_COLORS.cardBorder}`,
            borderRight: item.side === 'right' ? `4px solid ${item.accent}` : `1.5px solid ${BTD_COLORS.cardBorder}`,
            borderTop: `1px solid ${BTD_COLORS.cardBorder}`,
            borderBottom: `1px solid ${BTD_COLORS.cardBorder}`,
            borderRadius: Math.round(12 * safe.scale),
            boxShadow: '0 10px 24px rgba(7, 11, 20, 0.52)',
            opacity: item.enter,
            transform: `translateY(${((1 - item.enter) * 10).toFixed(1)}px)`,
          }}
        >
          <div
            style={{
              fontFamily: BTD_FONTS.display,
              fontSize: Math.round(19 * safe.scale),
              fontWeight: 700,
              letterSpacing: '0.07em',
              textTransform: 'uppercase',
              color: BTD_COLORS.cloudWhite,
              lineHeight: 1.18,
            }}
          >
            {item.c.label}
          </div>
          {item.c.sublabel ? (
            <div
              style={{
                fontFamily: BTD_FONTS.body,
                fontSize: Math.round(15 * safe.scale),
                fontWeight: 600,
                color: item.accent,
                marginTop: 3,
                lineHeight: 1.25,
              }}
            >
              {item.c.sublabel}
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
};
