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
import type { CharacterActionType, CharacterReference3D } from '../schema/rig';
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
            3D STYLIZED CEL-SHADED DIORAMA ENGINE v3.5 • SMOOTH ORGANIC RIG &amp; WARDROBE SYSTEM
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
            Character Archetypes &amp; Era-Authentic Wardrobes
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
          Soft-Oval Head &amp; Rich Documentary Expressions (v3.5)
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

interface WardrobeShowcaseItem {
  label: string;
  sublabel: string;
  action: CharacterActionType;
  def: CharacterReference3D;
}

const WARDROBE_SHOWCASE_ITEMS: WardrobeShowcaseItem[] = [
  {
    label: 'ALPINE PARKA',
    sublabel: 'QUILTED DOWN • O2 TANK • ICE AXE',
    action: 'climbSlope',
    def: {
      characterId: 'WARD-ALPINE',
      name: 'High-Altitude Mountaineer',
      periodAndAge: 'Himalaya, 1996',
      historicalRole: 'Expedition Leader',
      headMode: 'facial',
      skinTone: 'fair-cool',
      skinColor: '#EAC2A8',
      visualReferences: ['1996 high-altitude alpine down suit'],
      facialSpec: {
        eyebrowColor: '#36271F',
        eyeColor: '#2B3E52',
        beard: 'full',
        beardColor: '#3B2B22',
        expression: 'determined',
        blinkEnabled: false,
      },
      outfitStyle: 'alpine-parka',
      backAccessory: 'oxygen-tank',
      showBaldricSash: false,
      accentColor: '#E5AE3C',
      headgear: 'alpine-hood-goggles',
      headgearColor: '#C8422C',
      headgearAccentColor: '#232C3C',
      tunicColor: '#C8422C',
      trouserColor: '#253142',
      bootColor: '#1B2028',
      defaultRightProp: 'ice-axe',
      defaultLeftProp: 'trekking-pole',
      consistencyNotes: 'Puffy baffled alpine down suit, goggles hood, oxygen cylinder, ice axe.',
    },
  },
  {
    label: 'MARITIME NAVAL',
    sublabel: 'PEACOAT • PEAKED CAP • DOSSIER',
    action: 'salute',
    def: {
      characterId: 'WARD-NAVAL',
      name: 'WWII Naval Officer',
      periodAndAge: 'North Atlantic, 1943',
      historicalRole: 'Naval Watch Officer',
      headMode: 'facial',
      skinTone: 'fair-warm',
      skinColor: '#E5BC9E',
      visualReferences: ['1943 naval peacoat & peaked officer cap'],
      facialSpec: {
        eyebrowColor: '#2E231D',
        eyeColor: '#27384A',
        mustache: 'short',
        expression: 'stern',
        blinkEnabled: false,
      },
      outfitStyle: 'maritime-naval',
      showBaldricSash: false,
      accentColor: '#D4A84E',
      headgear: 'peaked-officer-cap',
      headgearColor: '#1A263B',
      headgearAccentColor: '#D4A84E',
      tunicColor: '#1A263B',
      trouserColor: '#162030',
      bootColor: '#15171C',
      defaultLeftProp: 'dossier-folder',
      consistencyNotes: 'Double-breasted naval peacoat, brass buttons, peaked officer cap.',
    },
  },
  {
    label: 'MODERN SUIT',
    sublabel: 'LAPEL BLAZER • TIE • BLUEPRINT',
    action: 'briefingGesture',
    def: {
      characterId: 'WARD-SUIT',
      name: 'Aerospace Chief Designer',
      periodAndAge: 'California, 1980',
      historicalRole: 'Lead Aircraft Designer',
      headMode: 'facial',
      skinTone: 'light-olive',
      skinColor: '#D8B490',
      visualReferences: ['Mid-to-late 20th century engineering suit'],
      facialSpec: {
        eyebrowColor: '#3A322C',
        eyeColor: '#2A2520',
        glasses: 'rectangular',
        expression: 'focused',
        blinkEnabled: false,
      },
      outfitStyle: 'modern-suit',
      showBaldricSash: false,
      accentColor: '#9E3228',
      headgear: 'hair-parted-classic',
      headgearColor: '#463E38',
      tunicColor: '#2C384A',
      trouserColor: '#232D3C',
      bootColor: '#1A1817',
      defaultRightProp: 'blueprint-tube',
      defaultLeftProp: 'briefcase',
      consistencyNotes: 'Tailored suit blazer, collared shirt, necktie, blueprint tube.',
    },
  },
  {
    label: 'INDUSTRIAL TECH',
    sublabel: 'HI-VIS COVERALL • WELDING TORCH',
    action: 'inspectProp',
    def: {
      characterId: 'WARD-IND',
      name: 'Hangar Fabrication Tech',
      periodAndAge: 'Industrial Plant, 1986',
      historicalRole: 'Field Technician',
      headMode: 'facial',
      skinTone: 'deep-brown',
      skinColor: '#6D452E',
      visualReferences: ['Industrial protective coverall & hard hat'],
      facialSpec: {
        eyebrowColor: '#1B1410',
        eyeColor: '#1A1410',
        expression: 'determined',
        blinkEnabled: false,
      },
      outfitStyle: 'industrial-coverall',
      showBaldricSash: false,
      accentColor: '#E5A235',
      headgear: 'hard-hat',
      headgearColor: '#DFAA2E',
      headgearAccentColor: '#28303A',
      tunicColor: '#34495C',
      trouserColor: '#273645',
      bootColor: '#1B1A19',
      defaultRightProp: 'welding-torch',
      defaultLeftProp: 'clipboard',
      consistencyNotes: 'Reflective hi-vis coverall, hard hat, welding torch.',
    },
  },
  {
    label: 'ROYAL GOWN',
    sublabel: 'MUGHAL PAGRI • WAIST PATKA',
    action: 'twoWayTalk',
    def: {
      characterId: 'WARD-MUGHAL',
      name: '17th-Century Imperial Architect',
      periodAndAge: 'Agra, 1632',
      historicalRole: 'Court Dignitary',
      headMode: 'facial',
      skinTone: 'warm-brown',
      skinColor: '#A8734F',
      visualReferences: ['17th-century Mughal jama & pagri'],
      facialSpec: {
        eyebrowColor: '#1D1714',
        eyeColor: '#1E1713',
        mustache: 'short',
        beard: 'trimmed',
        beardColor: '#201A17',
        expression: 'warm-smile',
        blinkEnabled: false,
      },
      outfitStyle: 'royal-gown',
      showBaldricSash: false,
      accentColor: '#D4A548',
      headgear: 'mughal-pagri',
      headgearColor: '#7A252E',
      headgearAccentColor: '#D4A548',
      tunicColor: '#E5DAC4',
      trouserColor: '#C5B89E',
      bootColor: '#4A2B1D',
      defaultRightProp: 'scroll',
      consistencyNotes: 'Layered imperial jama with waist patka and Mughal pagri.',
    },
  },
  {
    label: 'SEA COURT',
    sublabel: 'JAVANESE UDHENG • DODOT • KERIS',
    action: 'gesture',
    def: {
      characterId: 'WARD-JAVA',
      name: '13th-Century Javanese Noble',
      periodAndAge: 'East Java, 1293',
      historicalRole: 'Court Commander',
      headMode: 'facial',
      skinTone: 'golden-brown',
      skinColor: '#B57F56',
      visualReferences: ['13th-century Singhasari-Majapahit court dress'],
      facialSpec: {
        eyebrowColor: '#1C1612',
        eyeColor: '#1D1612',
        mustache: 'short',
        expression: 'serious',
        blinkEnabled: false,
      },
      outfitStyle: 'southeast-asian-court',
      showBaldricSash: false,
      accentColor: '#C99B4A',
      headgear: 'javanese-udheng-13c',
      headgearColor: '#5B2B23',
      headgearAccentColor: '#C99B4A',
      tunicColor: '#462620',
      trouserColor: '#3A2319',
      bootColor: '#261812',
      defaultRightProp: 'keris-early',
      consistencyNotes: 'Tropical Javanese dodot waist wrap, udheng, and early keris.',
    },
  },
];

/**
 * 16:9 v3.5 Theme-Authentic Wardrobe & Smooth Organic Rig Showcase (1920x1080)
 */
export const WardrobeShowcase16x9: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const timeSec = frame / fps;
  const progress = Math.min(1, frame / Math.max(1, durationInFrames - 1));
  const theme = resolveThemeSpec('fajr-dawn');

  return (
    <AbsoluteFill style={{ backgroundColor: theme.bgColor }}>
      <BrandFontsLoader />
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: 35, near: 0.1, far: 160 }}>
        <LightingRig theme="fajr-dawn" shadowQuality="high" timeSec={timeSec}>
          <CameraDirector
            keyframe={{
              shotType: 'wide',
              startPosition: [0, 2.25, 9.8],
              endPosition: [0, 2.2, 9.3],
              startLookAt: [0, 1.15, 0],
              endLookAt: [0, 1.15, 0],
              fov: 35,
            }}
            progress={progress}
            timeSec={timeSec}
          />

          <StylizedFlatFloor kind="industrial-floor" groundColor="#243248" />
          <StageSetDressing
            timeSec={timeSec}
            spec={{
              depthSilhouettes: { kind: 'alpine-peaks', baseColor: '#1B2A44', layers: 3, z: -26 },
              reflectiveFloor: { kind: 'wet-stone', position: [0, 0.012, 0], width: 16, depth: 8, sheenOpacity: 0.42 },
            }}
          />
          <StagePedestal position={[0, 0.08, 0]} args={[11.2, 0.22, 2.2]} color="#1D2A42" />

          {WARDROBE_SHOWCASE_ITEMS.map((item, idx) => {
            const x = -4.5 + idx * 1.8;
            return (
              <CharacterRig
                key={item.def.characterId}
                character={item.def}
                action={item.action}
                timeSec={timeSec}
                phaseOffset={idx * 0.55}
                windStrength={0.35}
                position={[x, 0.19, 0]}
                rotationY={idx < 3 ? 0.18 : -0.18}
              />
            );
          })}

          <AtmosphericParticles3D timeSec={timeSec} mode="dust" count={44} seed={9501} />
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
              color: '#E8A86B',
            }}
          >
            ENGINE v3.5.0 • SMOOTH ORGANIC LIMBS &amp; 11 ERA-AUTHENTIC OUTFIT SILHOUETTES
          </div>
          <div
            style={{
              fontFamily: BTD_FONTS.display,
              fontSize: 44,
              fontWeight: 700,
              color: '#F4F6FA',
              textShadow: '0 3px 16px rgba(10,16,30,0.75)',
              marginTop: 4,
            }}
          >
            Theme-Authentic Wardrobe, Headgear &amp; Back Gear
          </div>
        </div>
        <div
          style={{
            padding: '8px 18px',
            backgroundColor: 'rgba(14, 21, 37, 0.88)',
            border: '1px solid #E8A86B',
            borderRadius: 8,
            fontFamily: BTD_FONTS.body,
            fontSize: 17,
            fontWeight: 600,
            color: '#F4F6FA',
          }}
        >
          Fajr Dawn Theme • 22 Headgears • 22 Props • 26 Actions
        </div>
      </div>

      <div
        style={{
          position: 'absolute',
          bottom: 38,
          left: 68,
          right: 68,
          display: 'grid',
          gridTemplateColumns: 'repeat(6, 1fr)',
          gap: 14,
          pointerEvents: 'none',
        }}
      >
        {WARDROBE_SHOWCASE_ITEMS.map((item) => (
          <div
            key={item.def.characterId}
            style={{
              padding: '12px 10px',
              backgroundColor: 'rgba(14, 21, 37, 0.9)',
              borderTop: '3px solid #E8A86B',
              borderRadius: 6,
              textAlign: 'center',
              boxShadow: '0 10px 24px rgba(0,0,0,0.45)',
            }}
          >
            <div
              style={{
                fontFamily: BTD_FONTS.body,
                fontSize: 17,
                fontWeight: 800,
                letterSpacing: '0.08em',
                color: '#F4F6FA',
              }}
            >
              {item.label}
            </div>
            <div
              style={{
                fontFamily: BTD_FONTS.body,
                fontSize: 11.5,
                fontWeight: 700,
                letterSpacing: '0.06em',
                color: '#E8A86B',
                marginTop: 4,
              }}
            >
              {item.sublabel}
            </div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/**
 * 9:16 Vertical v3.5 Alpine Documentary Showcase (1080x1920)
 * Demonstrates Alpine Parka + Oxygen Tank + Ice Axe + Snow Blizzard + Firewatch Peaks + Ice Sheen
 */
export const AlpineShowcase916: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const timeSec = frame / fps;
  const progress = Math.min(1, frame / Math.max(1, durationInFrames - 1));
  const theme = resolveThemeSpec('fajr-dawn');
  const lead = WARDROBE_SHOWCASE_ITEMS[0].def;
  const partner: CharacterReference3D = {
    ...lead,
    characterId: 'WARD-ALPINE-2',
    name: 'Expedition Guide',
    skinTone: 'warm-brown',
    skinColor: '#B5825E',
    headgear: 'alpine-beanie',
    headgearColor: '#1E2F47',
    headgearAccentColor: '#E5AE3C',
    tunicColor: '#2D679E',
    accentColor: '#E5AE3C',
    backAccessory: 'expedition-pack',
    defaultRightProp: 'radio-handset',
    defaultLeftProp: 'ice-axe',
    facialSpec: {
      eyebrowColor: '#1D1815',
      eyeColor: '#221A15',
      expression: 'concerned',
      blinkEnabled: false,
    },
  };

  return (
    <AbsoluteFill style={{ backgroundColor: theme.bgColor }}>
      <BrandFontsLoader />
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: 44, near: 0.1, far: 160 }}>
        <LightingRig theme="fajr-dawn" shadowQuality="high" timeSec={timeSec}>
          <CameraDirector
            keyframe={{
              shotType: 'medium-wide',
              shotScale: 'medium-wide',
              autoAspectCompensate: true,
              dampedLookAt: 0.3,
              occlusionGuard: true,
              framingOffset: [0, -0.14],
              startPosition: [-0.85, 1.85, 4.3],
              endPosition: [0.45, 1.78, 3.9],
              startLookAt: [0, 1.22, 0],
              endLookAt: [0, 1.22, 0],
              fov: 42,
              handheldIntensity: 0.02,
            }}
            progress={progress}
            timeSec={timeSec}
          />

          <StylizedFlatFloor kind="clean-studio" groundColor="#DCE6F2" />
          <StageSetDressing
            timeSec={timeSec}
            spec={{
              depthSilhouettes: { kind: 'alpine-peaks', baseColor: '#1F314F', layers: 3, z: -20 },
              reflectiveFloor: { kind: 'ice-sheen', position: [0, 0.015, 0], width: 16, depth: 12, sheenOpacity: 0.48 },
            }}
          />

          <CharacterRig
            character={lead}
            action="climbSlope"
            timeSec={timeSec}
            windStrength={0.78}
            position={[-0.78, 0, 0.1]}
            rotationY={0.34}
          />
          <CharacterRig
            character={partner}
            action="radioCall"
            timeSec={timeSec}
            phaseOffset={0.9}
            windStrength={0.78}
            position={[0.78, 0, -0.25]}
            rotationY={-0.36}
          />

          <AtmosphericParticles3D timeSec={timeSec} mode="snow" count={130} windStrength={0.8} seed={8848} />
        </LightingRig>
      </ThreeCanvas>

      <FinishingLayer finishing={theme.finishing} />

      <div
        style={{
          position: 'absolute',
          top: 240,
          left: 48,
          fontFamily: BTD_FONTS.display,
          fontSize: 28,
          fontWeight: 800,
          letterSpacing: '0.14em',
          color: '#F4F6FA',
          textShadow: '0 2px 10px rgba(14,21,37,0.85)',
        }}
      >
        BTD
      </div>

      <div
        style={{
          position: 'absolute',
          left: 64,
          right: 64,
          top: 1280,
          textAlign: 'center',
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            display: 'inline-block',
            padding: '6px 16px',
            borderRadius: 999,
            backgroundColor: 'rgba(14, 21, 37, 0.82)',
            border: '1px solid rgba(232, 168, 107, 0.65)',
            fontFamily: BTD_FONTS.body,
            fontSize: 22,
            fontWeight: 700,
            letterSpacing: '0.12em',
            color: '#E8A86B',
            marginBottom: 14,
          }}
        >
          ALPINE EXPEDITION · ENGINE v3.5
        </div>
        <div
          style={{
            fontFamily: BTD_FONTS.display,
            fontSize: 56,
            fontWeight: 800,
            lineHeight: 1.15,
            color: '#F4F6FA',
            WebkitTextStroke: '3px #0E1525',
            paintOrder: 'stroke fill',
            textShadow: '0 6px 20px rgba(14,21,37,0.88)',
          }}
        >
          ANTREAN DI ZONA KEMATIAN
        </div>
      </div>
    </AbsoluteFill>
  );
};
