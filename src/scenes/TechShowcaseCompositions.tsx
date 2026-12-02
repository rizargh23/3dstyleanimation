import type React from 'react';
import { ThreeCanvas } from '@remotion/three';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { BTD_FONTS } from '../engine/core/brandTokens';
import { CameraDirector } from '../engine/core/CameraDirector';
import { LightingRig } from '../engine/core/LightingRig';
import { resolveThemeSpec } from '../engine/core/themes';
import { StudioBlueprintStage } from '../engine/environment/TechEnvironments';
import { AIRCRAFT_SPECS, AircraftFactory } from '../engine/vehicles/aviation';
import { BrandFontsLoader } from '../overlays/layout/BrandFonts';
import { FinishingLayer } from '../overlays/layout/FinishingLayer';
import type { AviationPresetId } from '../schema/tech';
import {
  PROTOTYPE_AVIATION_TECH_916,
  PROTOTYPE_GADGET_MECH_916,
} from '../storyboards/tech-prototypes';
import { StoryboardRunner } from './StoryboardRunner';

export const PrototypeAviationTech916: React.FC = () => (
  <StoryboardRunner episode={PROTOTYPE_AVIATION_TECH_916} />
);

export const PrototypeGadgetMech916: React.FC = () => (
  <StoryboardRunner episode={PROTOTYPE_GADGET_MECH_916} />
);

const ALL_7_AIRCRAFT: AviationPresetId[] = ['f22', 'f35', 'j20', 'su57', 'b2', 'b777', 'a380'];

/**
 * 16:9 7-Aircraft Blueprint QA Matrix (1920x1080)
 * Renders all 7 parametric aerospace blueprints (`F-22`, `F-35`, `J-20`, `Su-57`, `B-2 Spirit`,
 * `Boeing 777`, `Airbus A380`) cleanly in Studio Blueprint lighting for silhouette & outline QA.
 */
export const AviationBlueprintSheet16x9: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const timeSec = frame / fps;
  const theme = resolveThemeSpec('studio-blueprint');

  // Top row: 4 stealth fighters (F-22, F-35, J-20, Su-57); Bottom row: 3 large aircraft (B-2, B777, A380)
  const placements: Array<{
    id: AviationPresetId;
    pos: [number, number, number];
    scale: number;
    leftPx: number;
    topPx: number;
  }> = [
    { id: 'f22', pos: [-5.1, 0.9, -2.5], scale: 0.72, leftPx: 148, topPx: 468 },
    { id: 'f35', pos: [-1.7, 0.9, -2.5], scale: 0.76, leftPx: 590, topPx: 468 },
    { id: 'j20', pos: [1.7, 0.9, -2.5], scale: 0.68, leftPx: 1030, topPx: 468 },
    { id: 'su57', pos: [5.1, 0.9, -2.5], scale: 0.68, leftPx: 1475, topPx: 468 },
    { id: 'b2', pos: [-4.6, 0.9, 2.25], scale: 0.58, leftPx: 195, topPx: 965 },
    { id: 'b777', pos: [0.0, 0.9, 2.25], scale: 0.5, leftPx: 810, topPx: 965 },
    { id: 'a380', pos: [4.6, 0.9, 2.25], scale: 0.48, leftPx: 1425, topPx: 965 },
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: theme.bgColor }}>
      <BrandFontsLoader />
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        gl={{ localClippingEnabled: true }}
        camera={{ fov: 36, near: 0.1, far: 180 }}
      >
        <LightingRig theme="studio-blueprint" shadowQuality="high">
          <CameraDirector
            keyframe={{
              shotType: 'wide',
              startPosition: [0, 12.2, 9.6],
              endPosition: [0, 12.2, 9.6],
              startLookAt: [0, 0.4, 0.1],
              endLookAt: [0, 0.4, 0.1],
              fov: 36,
            }}
            progress={0}
            timeSec={timeSec}
          />
          <StudioBlueprintStage />

          {placements.map((p) => (
            <group key={p.id} position={p.pos} rotation={[0.12, 0.32, 0]} scale={p.scale}>
              <AircraftFactory
                preset={p.id}
                timeSec={timeSec}
                progress={0.5}
                articulations={{
                  canards: 0.18,
                  splitDragRudders: 0.55,
                  fanSpeed: 2.5,
                  stovlHover: p.id === 'f35' ? 0.45 : 0,
                }}
              />
            </group>
          ))}
        </LightingRig>
      </ThreeCanvas>

      <FinishingLayer finishing={theme.finishing} />

      <div
        style={{
          position: 'absolute',
          top: 28,
          left: 60,
          right: 60,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div>
          <div
            style={{
              fontFamily: BTD_FONTS.body,
              fontSize: 16,
              fontWeight: 800,
              letterSpacing: '0.2em',
              color: theme.accentColor,
            }}
          >
            HARD-SURFACE &amp; AEROSPACE MODULE v3.2 • PARAMETRIC CEL-SHADED BLUEPRINTS
          </div>
          <div
            style={{
              fontFamily: BTD_FONTS.display,
              fontSize: 38,
              fontWeight: 700,
              color: '#F2F8FC',
            }}
          >
            7 Reference Aircraft Silhouettes (Stealth, Flying-Wing &amp; Widebody)
          </div>
        </div>
        <div
          style={{
            padding: '8px 18px',
            backgroundColor: 'rgba(10, 18, 30, 0.88)',
            border: `1px solid ${theme.accentColor}`,
            borderRadius: 6,
            fontFamily: BTD_FONTS.body,
            fontSize: 16,
            fontWeight: 700,
            color: '#E2F0FA',
          }}
        >
          Chromatic Toon + Crease Lines + Articulations
        </div>
      </div>

      {placements.map((p) => {
        const spec = AIRCRAFT_SPECS[p.id];
        return (
          <div
            key={`lbl-${p.id}`}
            style={{
              position: 'absolute',
              left: p.leftPx,
              top: p.topPx,
              width: 295,
              padding: '8px 12px',
              backgroundColor: 'rgba(10, 18, 30, 0.9)',
              borderTop: `3px solid ${p.id === 'b2' ? '#38E0A8' : theme.accentColor}`,
              borderRadius: 6,
              textAlign: 'center',
            }}
          >
            <div
              style={{
                fontFamily: BTD_FONTS.body,
                fontSize: 18,
                fontWeight: 800,
                letterSpacing: '0.08em',
                color: '#F4F9FD',
                textTransform: 'uppercase',
              }}
            >
              {spec.displayName}
            </div>
            <div
              style={{
                fontFamily: BTD_FONTS.body,
                fontSize: 13,
                fontWeight: 600,
                color: '#8EC5E8',
                marginTop: 2,
              }}
            >
              Span {spec.wingspanMeters}m • {spec.maxMach}
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

export { ALL_7_AIRCRAFT };
