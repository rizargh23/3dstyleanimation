import type React from 'react';
import { ThreeCanvas } from '@remotion/three';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { CharacterRig } from '../engine/character/CharacterRig';
import { BTD_FONTS } from '../engine/core/brandTokens';
import { CameraDirector } from '../engine/core/CameraDirector';
import { LightingRig } from '../engine/core/LightingRig';
import { resolveThemeSpec } from '../engine/core/themes';
import { AtmosphericParticles3D } from '../engine/environment/AtmosphericParticles';
import { DesertCampTerrain } from '../engine/environment/DesertTerrain';
import { StageSetDressing, StylizedFlatFloor } from '../engine/environment/SetDressing';
import {
  ControlPanelProp,
  PracticalLampProp,
  ValveWheelPipe,
} from '../engine/props/DocumentaryProps';
import { StagePedestal } from '../engine/props/StagePedestal';
import { BrandFontsLoader } from '../overlays/layout/BrandFonts';
import { FinishingLayer } from '../overlays/layout/FinishingLayer';
import type { ThemePresetId } from '../schema/theme';
import {
  EXPRESSION_LIST,
  SHOWCASE_CHARACTERS,
  SKIN_TONE_SHOWCASE_ORDER,
} from '../storyboards/character-archetypes';

const ALL_THEMES: ThemePresetId[] = [
  'daylight-clean',
  'warm-documentary',
  'golden-hour',
  'historical-archive',
  'editorial-pastel',
  'moody-crisis',
];

/**
 * 16:9 Wide Lineup Banner Composition (1920x1080) — v3.0 Warm Documentary Theme
 * Shows all 6 Character Archetypes (soft-oval heads, diverse skin tones, Dual-Policy) side-by-side.
 */
export const CharacterLineup16x9: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const timeSec = frame / fps;
  const progress = Math.min(1, frame / Math.max(1, durationInFrames - 1));
  const theme = resolveThemeSpec('warm-documentary');

  return (
    <AbsoluteFill style={{ backgroundColor: theme.bgColor }}>
      <BrandFontsLoader />
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: 35, near: 0.1, far: 140 }}>
        <LightingRig theme="warm-documentary" shadowQuality="high">
          <CameraDirector
            keyframe={{
              shotType: 'wide',
              startPosition: [0, 2.25, 9.6],
              endPosition: [0, 2.25, 9.0],
              startLookAt: [0, 1.15, 0],
              endLookAt: [0, 1.15, 0],
              fov: 35,
            }}
            progress={progress}
            timeSec={timeSec}
          />

          <DesertCampTerrain groundColor="#B99672" ridgeColor="#7B5E45" />
          <StagePedestal position={[0, 0.08, 0]} color="#6E5A49" />

          {SHOWCASE_CHARACTERS.map((item, idx) => {
            const x = -4.5 + idx * 1.8;
            return (
              <CharacterRig
                key={item.def.characterId}
                character={item.def}
                action={item.action}
                timeSec={timeSec}
                phaseOffset={idx * 0.65}
                position={[x, 0.2, 0]}
                rotationY={idx < 3 ? 0.16 : -0.16}
              />
            );
          })}

          <AtmosphericParticles3D timeSec={timeSec} mode="dust" count={52} seed={9001} />
        </LightingRig>
      </ThreeCanvas>

      <FinishingLayer finishing={theme.finishing} />

      {/* Clean Showcase Header */}
      <div
        style={{
          position: 'absolute',
          top: 40,
          left: 64,
          right: 64,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          pointerEvents: 'none',
        }}
      >
        <div>
          <div
            style={{
              fontFamily: BTD_FONTS.body,
              fontSize: 18,
              fontWeight: 800,
              letterSpacing: '0.2em',
              color: '#3B2818',
              textShadow: '0 1px 8px rgba(255,248,236,0.75)',
            }}
          >
            3D STYLIZED CEL-SHADED DIORAMA ENGINE v3.0 • SOFT-OVAL RIG &amp; DUAL-POLICY
          </div>
          <div
            style={{
              fontFamily: BTD_FONTS.display,
              fontSize: 44,
              fontWeight: 700,
              color: '#1E1510',
              textShadow: '0 2px 14px rgba(255,248,236,0.85)',
              marginTop: 4,
            }}
          >
            Character Archetypes &amp; Diverse Skin Tones
          </div>
        </div>
        <div
          style={{
            padding: '8px 18px',
            backgroundColor: 'rgba(26, 20, 16, 0.86)',
            border: `1px solid ${theme.accentColor}`,
            borderRadius: 8,
            fontFamily: BTD_FONTS.body,
            fontSize: 17,
            fontWeight: 600,
            color: '#FBE8C2',
          }}
        >
          Warm Documentary Theme • Remotion + Three.js
        </div>
      </div>

      {/* Bottom 6-column Labels */}
      <div
        style={{
          position: 'absolute',
          bottom: 40,
          left: 72,
          right: 72,
          display: 'grid',
          gridTemplateColumns: 'repeat(6, 1fr)',
          gap: 14,
          pointerEvents: 'none',
        }}
      >
        {SHOWCASE_CHARACTERS.map((item) => (
          <div
            key={item.def.characterId}
            style={{
              padding: '12px 10px',
              backgroundColor: 'rgba(20, 16, 14, 0.88)',
              borderTop: `3px solid ${item.def.headMode === 'faceless' ? '#8EC5F0' : theme.accentColor}`,
              borderRadius: 6,
              textAlign: 'center',
              boxShadow: '0 10px 24px rgba(0,0,0,0.4)',
            }}
          >
            <div
              style={{
                fontFamily: BTD_FONTS.body,
                fontSize: 18,
                fontWeight: 800,
                letterSpacing: '0.08em',
                color: '#FFF8EA',
              }}
            >
              {item.archetypeLabel}
            </div>
            <div
              style={{
                fontFamily: BTD_FONTS.body,
                fontSize: 13,
                fontWeight: 700,
                letterSpacing: '0.1em',
                color: item.def.headMode === 'faceless' ? '#8EC5F0' : '#F2C36B',
                marginTop: 4,
              }}
            >
              {item.expressionLabel}
            </div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/**
 * 16:9 Close-Up Expression Sheet Banner (1920x1080) — v3.0 Daylight Clean
 * Renders 8 upgraded Documentary Facial Expressions (separate eyelids, 2-segment brows,
 * eye saccades, 8 mouth shapes) on the soft-oval head.
 */
export const ExpressionSheet16x9: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const timeSec = frame / fps;
  const baseChar = SHOWCASE_CHARACTERS[0].def;
  const theme = resolveThemeSpec('daylight-clean');

  return (
    <AbsoluteFill style={{ backgroundColor: theme.bgColor }}>
      <BrandFontsLoader />
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: 30, near: 0.1, far: 140 }}>
        <LightingRig theme="daylight-clean" shadowQuality="high">
          <CameraDirector
            keyframe={{
              shotType: 'medium',
              startPosition: [0, 1.45, 11.4],
              endPosition: [0, 1.45, 11.4],
              startLookAt: [0, 1.15, 0],
              endLookAt: [0, 1.15, 0],
              fov: 30,
            }}
            progress={0}
            timeSec={timeSec}
          />

          {EXPRESSION_LIST.map((item, idx) => {
            const row = Math.floor(idx / 4);
            const col = idx % 4;
            const x = -3.45 + col * 2.3;
            const y = row === 0 ? 1.12 : -1.55;
            return (
              <CharacterRig
                key={item.expr}
                character={{
                  ...baseChar,
                  characterId: `EXPR-${idx}`,
                  skinTone: idx % 2 === 0 ? 'fair-warm' : 'medium-tan',
                  headgear: idx % 2 === 0 ? 'hair-parted-classic' : 'bicorne-napoleon',
                  headgearColor: idx % 2 === 0 ? '#2A201B' : '#1E222B',
                  facialSpec: {
                    ...baseChar.facialSpec!,
                    expression: item.expr,
                    blinkEnabled: false,
                    eyeSaccadeEnabled: false,
                  },
                }}
                action="idle"
                timeSec={timeSec}
                phaseOffset={idx * 0.4}
                position={[x, y, 0]}
                rotationY={0.08}
                showContactShadow={false}
              />
            );
          })}
        </LightingRig>
      </ThreeCanvas>

      <FinishingLayer finishing={theme.finishing} />

      {/* Header */}
      <div
        style={{
          position: 'absolute',
          top: 30,
          left: 64,
          right: 64,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div
          style={{
            fontFamily: BTD_FONTS.display,
            fontSize: 36,
            fontWeight: 700,
            color: '#192430',
            textShadow: '0 2px 10px rgba(255,255,255,0.75)',
          }}
        >
          Soft-Oval Head &amp; Rich Documentary Expressions (v3.0)
        </div>
        <div
          style={{
            padding: '7px 16px',
            backgroundColor: 'rgba(18, 26, 36, 0.88)',
            border: `1px solid ${theme.accentColor}`,
            borderRadius: 6,
            fontFamily: BTD_FONTS.body,
            fontSize: 16,
            fontWeight: 700,
            color: '#E9F2FA',
          }}
        >
          Eyelids • 2-Segment Brows • 8 Mouth Shapes • Eye Saccades
        </div>
      </div>

      {/* 2x4 Expression Labels */}
      {EXPRESSION_LIST.map((item, idx) => {
        const row = Math.floor(idx / 4);
        const col = idx % 4;
        return (
          <div
            key={`lbl-${item.expr}`}
            style={{
              position: 'absolute',
              left: 256 + col * 392,
              top: row === 0 ? 506 : 996,
              width: 220,
              padding: '8px 12px',
              backgroundColor: 'rgba(18, 26, 36, 0.9)',
              borderTop: `3px solid ${theme.accentColor}`,
              borderRadius: 6,
              textAlign: 'center',
              fontFamily: BTD_FONTS.body,
              fontSize: 19,
              fontWeight: 800,
              letterSpacing: '0.13em',
              color: '#F7FAFC',
            }}
          >
            {item.label}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/**
 * 16:9 Curated 9-Skin-Tone Calibration Sheet (1920x1080) — v3.0
 * Verifies highlight clamping on fair skin (zero flat #FFFFFF blow-out) and warm
 * chromatic shadow readability on medium-to-rich-ebony skin tones in Daylight Clean & Moody Crisis.
 * Frame 0..29 = Daylight Clean | Frame 30..59 = Moody Crisis
 */
export const SkinToneSheet16x9: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const timeSec = frame / fps;
  const activeThemeId: ThemePresetId = frame < 30 ? 'daylight-clean' : 'moody-crisis';
  const theme = resolveThemeSpec(activeThemeId);
  const baseChar = SHOWCASE_CHARACTERS[3].def;

  return (
    <AbsoluteFill style={{ backgroundColor: theme.bgColor }}>
      <BrandFontsLoader />
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: 30, near: 0.1, far: 140 }}>
        <LightingRig theme={activeThemeId} shadowQuality="high">
          <CameraDirector
            keyframe={{
              shotType: 'wide',
              startPosition: [0, 1.45, 11.9],
              endPosition: [0, 1.45, 11.9],
              startLookAt: [0, 1.12, 0],
              endLookAt: [0, 1.12, 0],
              fov: 30,
            }}
            progress={0}
            timeSec={timeSec}
          />

          {SKIN_TONE_SHOWCASE_ORDER.map((tone, idx) => {
            const isTopRow = idx < 5;
            const col = isTopRow ? idx : idx - 5;
            const rowCount = isTopRow ? 5 : 4;
            const spacing = 2.15;
            const startX = -((rowCount - 1) * spacing) / 2;
            const x = startX + col * spacing;
            const y = isTopRow ? 1.12 : -1.55;
            return (
              <CharacterRig
                key={tone.id}
                character={{
                  ...baseChar,
                  characterId: `SKIN-${tone.id}`,
                  skinTone: tone.id,
                  headgear: idx % 3 === 0 ? 'hair-parted-classic' : idx % 3 === 1 ? 'hair-swept-back' : 'scholar-cap',
                  headgearColor: '#251D18',
                  headgearAccentColor: '#C59A54',
                  tunicColor: '#364759',
                  cloakColor: undefined,
                  facialSpec: {
                    eyebrowColor: '#1E1612',
                    eyeColor: '#1A1512',
                    expression: idx % 2 === 0 ? 'calm' : 'warm-smile',
                    blinkEnabled: false,
                    eyeSaccadeEnabled: false,
                  },
                }}
                action="idle"
                timeSec={timeSec}
                phaseOffset={idx * 0.3}
                position={[x, y, 0]}
                rotationY={0.1}
                showContactShadow={false}
              />
            );
          })}
        </LightingRig>
      </ThreeCanvas>

      <FinishingLayer finishing={theme.finishing} />

      <div
        style={{
          position: 'absolute',
          top: 28,
          left: 64,
          right: 64,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div
          style={{
            fontFamily: BTD_FONTS.display,
            fontSize: 36,
            fontWeight: 700,
            color: activeThemeId === 'moody-crisis' ? '#F4F7FA' : '#192430',
            textShadow:
              activeThemeId === 'moody-crisis'
                ? '0 3px 16px rgba(0,0,0,0.75)'
                : '0 2px 10px rgba(255,255,255,0.75)',
          }}
        >
          9 Calibrated Stylized Skin Tones (Toon Highlight Clamp + Warm Shadows)
        </div>
        <div
          style={{
            padding: '7px 16px',
            backgroundColor: theme.subtitleBackdropColor,
            border: `1px solid ${theme.accentColor}`,
            borderRadius: 6,
            fontFamily: BTD_FONTS.body,
            fontSize: 16,
            fontWeight: 700,
            color: theme.subtitleTextColor,
          }}
        >
          Active Lighting: {theme.label}
        </div>
      </div>

      {/* Labels aligned beneath top row (5) and bottom row (4) */}
      {SKIN_TONE_SHOWCASE_ORDER.map((tone, idx) => {
        const isTopRow = idx < 5;
        const col = isTopRow ? idx : idx - 5;
        const leftPx = isTopRow ? 168 + col * 342 : 338 + col * 342;
        const topPx = isTopRow ? 506 : 996;
        return (
          <div
            key={`tone-lbl-${tone.id}`}
            style={{
              position: 'absolute',
              left: leftPx,
              top: topPx,
              width: 210,
              padding: '7px 10px',
              backgroundColor: 'rgba(16, 22, 30, 0.9)',
              borderTop: `3px solid ${theme.accentColor}`,
              borderRadius: 6,
              textAlign: 'center',
              fontFamily: BTD_FONTS.body,
              fontSize: 17,
              fontWeight: 800,
              letterSpacing: '0.11em',
              color: '#F7FAFC',
            }}
          >
            {tone.label}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/**
 * 16:9 6-Theme Color Script Showcase (1920x1080, 90 frames = 15 frames per theme).
 * Renders the exact same documentary diorama stage across all 6 ThemePaletteSpecs:
 * 0-14: daylight-clean | 15-29: warm-documentary | 30-44: golden-hour
 * 45-59: historical-archive | 60-74: editorial-pastel | 75-89: moody-crisis
 */
export const ThemeComparison16x9: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const timeSec = frame / fps;
  const themeIdx = Math.min(ALL_THEMES.length - 1, Math.floor(frame / 15));
  const themeId = ALL_THEMES[themeIdx];
  const theme = resolveThemeSpec(themeId);
  const engineer = SHOWCASE_CHARACTERS[4].def;
  const scholar = SHOWCASE_CHARACTERS[2].def;

  return (
    <AbsoluteFill style={{ backgroundColor: theme.bgColor }}>
      <BrandFontsLoader />
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: 38, near: 0.1, far: 140 }}>
        <LightingRig theme={themeId} shadowQuality="high">
          <CameraDirector
            keyframe={{
              shotType: 'medium-wide',
              startPosition: [-0.9, 1.95, 5.2],
              endPosition: [0.4, 1.9, 4.9],
              startLookAt: [0, 1.25, -0.3],
              endLookAt: [0, 1.25, -0.3],
              fov: 38,
            }}
            progress={(frame % 15) / 14}
            timeSec={timeSec}
          />

          <StylizedFlatFloor
            kind={themeId === 'moody-crisis' ? 'industrial-floor' : 'clean-studio'}
            groundColor={themeId === 'moody-crisis' ? '#384450' : '#C8C2B8'}
          />

          <StageSetDressing
            timeSec={timeSec}
            spec={{
              wallBackdrop: {
                position: [0, 0, -2.6],
                width: 12,
                height: 5.2,
                wallColor: themeId === 'moody-crisis' ? '#46525C' : '#9AA4AC',
                withVents: true,
                withFuseBox: true,
              },
              floorGrating: { position: [0, 0.02, -0.1], width: 5.2, depth: 2.2 },
              waterSurface: { position: [0, 0.015, 1.65], width: 5.4, depth: 1.4 },
            }}
          />

          <ValveWheelPipe position={[1.45, 0, -0.35]} rotationY={-0.38} timeSec={timeSec} />
          <ControlPanelProp
            position={[-1.65, 0, -0.75]}
            rotationY={0.4}
            alertMode={themeId === 'moody-crisis' ? 'critical' : 'normal'}
            timeSec={timeSec}
          />
          <PracticalLampProp position={[0, 3.7, -0.3]} coneLength={3.6} coneRadius={1.55} />

          <CharacterRig
            character={engineer}
            action="operateValve"
            timeSec={timeSec}
            position={[0.72, 0, -0.05]}
            rotationY={0.55}
            rightProp="none"
            leftProp="none"
          />
          <CharacterRig
            character={scholar}
            action="twoWayTalk"
            timeSec={timeSec}
            position={[-0.75, 0, 0.15]}
            rotationY={0.35}
          />
        </LightingRig>
      </ThreeCanvas>

      <FinishingLayer finishing={theme.finishing} />

      <div
        style={{
          position: 'absolute',
          top: 38,
          left: 64,
          right: 64,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div
          style={{
            padding: '12px 22px',
            backgroundColor: theme.subtitleBackdropColor,
            borderLeft: `6px solid ${theme.accentColor}`,
            borderRadius: 6,
          }}
        >
          <div
            style={{
              fontFamily: BTD_FONTS.body,
              fontSize: 16,
              fontWeight: 800,
              letterSpacing: '0.18em',
              color: theme.accentColor,
            }}
          >
            THEME PRESET {themeIdx + 1} / 6
          </div>
          <div
            style={{
              fontFamily: BTD_FONTS.display,
              fontSize: 34,
              fontWeight: 700,
              color: theme.subtitleTextColor,
            }}
          >
            {theme.label} ({theme.id})
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
