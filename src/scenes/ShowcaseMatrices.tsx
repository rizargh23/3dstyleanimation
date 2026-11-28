import type React from 'react';
import { ThreeCanvas } from '@remotion/three';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { CharacterRig } from '../engine/character/CharacterRig';
import { CameraDirector } from '../engine/core/CameraDirector';
import { LightingRig } from '../engine/core/LightingRig';
import { AtmosphericParticles3D } from '../engine/environment/AtmosphericParticles';
import { DesertCampTerrain } from '../engine/environment/DesertTerrain';
import { StagePedestal } from '../engine/props/StagePedestal';
import { EXPRESSION_LIST, SHOWCASE_CHARACTERS } from '../storyboards/character-archetypes';

/**
 * 16:9 Wide Lineup Banner Composition (1920x1080)
 * Shows all 6 Character Archetypes & Expressions side-by-side on a cel-shaded diorama stage.
 */
export const CharacterLineup16x9: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const timeSec = frame / fps;
  const progress = Math.min(1, frame / Math.max(1, durationInFrames - 1));

  return (
    <AbsoluteFill style={{ backgroundColor: '#1B2235' }}>
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: 36, near: 0.1, far: 140 }}>
        <LightingRig preset="dusk-battlefield">
          <CameraDirector
            keyframe={{
              shotType: 'wide',
              startPosition: [0, 2.35, 9.4],
              endPosition: [0, 2.35, 8.8],
              startLookAt: [0, 1.18, 0],
              endLookAt: [0, 1.18, 0],
              fov: 36,
            }}
            progress={progress}
            timeSec={timeSec}
          />

          <DesertCampTerrain groundColor="#846041" ridgeColor="#4A3429" />
          <StagePedestal position={[0, 0.08, 0]} />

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
                rotationY={idx < 3 ? 0.18 : -0.18}
              />
            );
          })}

          <AtmosphericParticles3D timeSec={timeSec} mode="dust" count={64} seed={9001} />
        </LightingRig>
      </ThreeCanvas>

      {/* Clean Showcase Header */}
      <div
        style={{
          position: 'absolute',
          top: 44,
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
              fontFamily: 'Segoe UI, Inter, sans-serif',
              fontSize: 18,
              fontWeight: 700,
              letterSpacing: '0.22em',
              color: '#F2BE5C',
            }}
          >
            3D STYLIZED CEL-SHADED DIORAMA ENGINE • DUAL-POLICY CHARACTER SYSTEM
          </div>
          <div
            style={{
              fontFamily: 'Georgia, "Times New Roman", serif',
              fontSize: 44,
              fontWeight: 700,
              color: '#FFF6E4',
              textShadow: '0 4px 18px rgba(0,0,0,0.65)',
              marginTop: 4,
            }}
          >
            Character Archetypes &amp; Expression Matrix
          </div>
        </div>
        <div
          style={{
            padding: '8px 18px',
            backgroundColor: 'rgba(15, 17, 26, 0.8)',
            border: '1px solid rgba(242, 190, 92, 0.55)',
            borderRadius: 8,
            fontFamily: 'Segoe UI, Inter, sans-serif',
            fontSize: 17,
            fontWeight: 600,
            color: '#FBE8C2',
          }}
        >
          Remotion + Three.js (@remotion/three)
        </div>
      </div>

      {/* Bottom 6-column Labels */}
      <div
        style={{
          position: 'absolute',
          bottom: 42,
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
              backgroundColor: 'rgba(16, 14, 18, 0.86)',
              borderTop: `3px solid ${item.def.headMode === 'faceless' ? '#91C4F2' : '#F2BE5C'}`,
              borderRadius: 6,
              textAlign: 'center',
              boxShadow: '0 10px 24px rgba(0,0,0,0.5)',
            }}
          >
            <div
              style={{
                fontFamily: 'Segoe UI, Inter, sans-serif',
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
                fontFamily: 'Segoe UI, Inter, sans-serif',
                fontSize: 13,
                fontWeight: 700,
                letterSpacing: '0.1em',
                color: item.def.headMode === 'faceless' ? '#91C4F2' : '#F2BE5C',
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
 * 16:9 Close-Up Expression Sheet Banner (1920x1080)
 * Renders all 8 Documentary Facial Expressions on the same planar-front blocky head.
 */
export const ExpressionSheet16x9: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const timeSec = frame / fps;
  const baseChar = SHOWCASE_CHARACTERS[0].def;

  return (
    <AbsoluteFill style={{ backgroundColor: '#161D2F' }}>
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: 32, near: 0.1, far: 140 }}>
        <LightingRig preset="desert-daylight">
          <CameraDirector
            keyframe={{
              shotType: 'medium',
              startPosition: [0, 1.95, 10.6],
              endPosition: [0, 1.95, 10.6],
              startLookAt: [0, 1.38, 0],
              endLookAt: [0, 1.38, 0],
              fov: 32,
            }}
            progress={0}
            timeSec={timeSec}
          />

          {EXPRESSION_LIST.map((item, idx) => {
            const row = Math.floor(idx / 4);
            const col = idx % 4;
            const x = -3.45 + col * 2.3;
            const y = row === 0 ? 1.65 : -0.95;
            return (
              <CharacterRig
                key={item.expr}
                character={{
                  ...baseChar,
                  headgear: idx % 2 === 0 ? 'hair-parted-classic' : 'bicorne-napoleon',
                  headgearColor: idx % 2 === 0 ? '#2A201B' : '#1E222B',
                  facialSpec: {
                    ...baseChar.facialSpec!,
                    expression: item.expr,
                    blinkEnabled: false,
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

      {/* Header */}
      <div
        style={{
          position: 'absolute',
          top: 32,
          left: 64,
          right: 64,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div
          style={{
            fontFamily: 'Georgia, "Times New Roman", serif',
            fontSize: 38,
            fontWeight: 700,
            color: '#FFF8EA',
            textShadow: '0 3px 14px rgba(0,0,0,0.7)',
          }}
        >
          8 Documentary Facial Expressions (Planar Front Face Decal)
        </div>
        <div
          style={{
            padding: '6px 16px',
            backgroundColor: 'rgba(18, 22, 34, 0.85)',
            border: '1px solid #F2BE5C',
            borderRadius: 6,
            fontFamily: 'Segoe UI, Inter, sans-serif',
            fontSize: 16,
            fontWeight: 700,
            color: '#F2BE5C',
          }}
        >
          + Deterministic Blink &amp; Speaking Cadence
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
              left: 220 + col * 412,
              top: row === 0 ? 492 : 955,
              width: 220,
              padding: '8px 12px',
              backgroundColor: 'rgba(14, 16, 24, 0.88)',
              borderTop: '3px solid #F2BE5C',
              borderRadius: 6,
              textAlign: 'center',
              fontFamily: 'Segoe UI, Inter, sans-serif',
              fontSize: 20,
              fontWeight: 800,
              letterSpacing: '0.14em',
              color: '#FFF8EA',
            }}
          >
            {item.label}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
