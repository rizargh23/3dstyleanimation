import React from 'react';
import { ThreeCanvas } from '@remotion/three';
import { AbsoluteFill, interpolate, Sequence, useCurrentFrame, useVideoConfig } from 'remotion';
import { CameraDirector } from '../engine/CameraDirector';
import { CharacterRig } from '../engine/CharacterRig';
import { AtmosphericParticles3D, DesertCampTerrain, StandingTorch } from '../engine/DioramaKit';
import { LightingRig } from '../engine/LightingRig';
import { ArticulatedHorse } from '../engine/Mounts';
import { OutlinedRoundedBox } from '../engine/materials';
import { VerticalSubtitles } from '../overlays/VerticalSubtitles';
import { CharacterReference3D, FacialExpression, LightingPresetId } from '../schema/storyboard';

/**
 * Generic Character Archetypes Showcase (zero proprietary episode content)
 * Demonstrates Dual-Policy (`facial` vs `faceless`), 8 expressions, 3D beards, glasses, headgear, and animations.
 */
export const SHOWCASE_CHARACTERS: Array<{
  def: CharacterReference3D;
  expressionLabel: string;
  archetypeLabel: string;
  action: 'idle' | 'gesture' | 'point' | 'twoWayTalk' | 'inspectProp' | 'react';
}> = [
  {
    archetypeLabel: 'COMMANDER',
    expressionLabel: 'STERN • FACIAL',
    action: 'point',
    def: {
      characterId: 'DEMO-01',
      name: 'Historical Commander',
      periodAndAge: 'Early 19th Century',
      historicalRole: 'Military Commander',
      headMode: 'facial',
      visualReferences: ['19th-century historical portrait & uniform reference'],
      facialSpec: {
        eyebrowColor: '#231A15',
        eyeColor: '#1B1816',
        expression: 'stern',
        ageLines: true,
        blinkEnabled: true,
      },
      headgear: 'bicorne-napoleon',
      headgearColor: '#1E222B',
      headgearAccentColor: '#B5382A',
      skinColor: '#DFB694',
      tunicColor: '#1E2F4D',
      cloakColor: '#162033',
      sashColor: '#A83226',
      trouserColor: '#E5DEC9',
      bootColor: '#1B1614',
      defaultRightProp: 'sword-curved',
      consistencyNotes: 'Bicorne hat, navy coat, red sash, stern expression.',
    },
  },
  {
    archetypeLabel: 'SCIENTIST',
    expressionLabel: 'FOCUSED • GLASSES',
    action: 'gesture',
    def: {
      characterId: 'DEMO-02',
      name: 'Theoretical Physicist',
      periodAndAge: 'Mid 20th Century',
      historicalRole: 'Scientist / Researcher',
      headMode: 'facial',
      visualReferences: ['Archival portrait reference'],
      facialSpec: {
        eyebrowColor: '#C9C4BA',
        eyeColor: '#2A221D',
        mustache: 'full',
        beardColor: '#D6D1C8',
        glasses: 'round-wire',
        expression: 'focused',
        ageLines: true,
        blinkEnabled: true,
      },
      headgear: 'hair-wild-einstein',
      headgearColor: '#DCD8D0',
      skinColor: '#DFB594',
      tunicColor: '#5B5148',
      sashColor: '#362E28',
      trouserColor: '#3D3732',
      bootColor: '#221C18',
      defaultLeftProp: 'scroll',
      consistencyNotes: 'Wild white 3D hair, full mustache, round wire glasses.',
    },
  },
  {
    archetypeLabel: 'SCHOLAR',
    expressionLabel: 'CALM • FULL BEARD',
    action: 'twoWayTalk',
    def: {
      characterId: 'DEMO-03',
      name: 'Classical Scholar',
      periodAndAge: 'Classical / Medieval Era',
      historicalRole: 'Historian & Chronicler',
      headMode: 'facial',
      visualReferences: ['Classical period robe & scholar cap'],
      facialSpec: {
        eyebrowColor: '#382B22',
        eyeColor: '#1E1814',
        mustache: 'short',
        beard: 'full',
        beardColor: '#4A3C31',
        expression: 'calm',
        speaking: true,
        blinkEnabled: true,
      },
      headgear: 'scholar-cap',
      headgearColor: '#5E2B24',
      headgearAccentColor: '#C89B4C',
      skinColor: '#C79670',
      tunicColor: '#3E4B3C',
      cloakColor: '#2B332A',
      sashColor: '#C49648',
      trouserColor: '#2F2924',
      bootColor: '#221812',
      defaultRightProp: 'scroll',
      consistencyNotes: 'Full 3D beard, speaking cadence, warm scholar robes.',
    },
  },
  {
    archetypeLabel: 'DIPLOMAT',
    expressionLabel: 'CONCERNED • TALKING',
    action: 'twoWayTalk',
    def: {
      characterId: 'DEMO-04',
      name: 'Envoy / Diplomat',
      periodAndAge: 'Early Modern Era',
      historicalRole: 'State Envoy',
      headMode: 'facial',
      visualReferences: ['Period archival dress'],
      facialSpec: {
        eyebrowColor: '#29201A',
        eyeColor: '#1E1A17',
        mustache: 'handlebar',
        glasses: 'rectangular',
        expression: 'concerned',
        speaking: true,
        blinkEnabled: true,
      },
      headgear: 'hair-parted-classic',
      headgearColor: '#2C211B',
      skinColor: '#D4A581',
      tunicColor: '#4A342B',
      cloakColor: '#2E1F1A',
      sashColor: '#B88D44',
      trouserColor: '#2C2420',
      bootColor: '#1B1411',
      consistencyNotes: 'Parted 3D hair, handlebar mustache, rectangular glasses, concerned brow.',
    },
  },
  {
    archetypeLabel: 'MESSENGER',
    expressionLabel: 'SURPRISED • REACT',
    action: 'react',
    def: {
      characterId: 'DEMO-05',
      name: 'Field Messenger',
      periodAndAge: 'Historical Era',
      historicalRole: 'Scout & Courier',
      headMode: 'facial',
      visualReferences: ['Period traveler attire'],
      facialSpec: {
        eyebrowColor: '#231A15',
        eyeColor: '#1B1613',
        expression: 'surprised',
        blinkEnabled: true,
      },
      headgear: 'hair-swept-back',
      headgearColor: '#2A1F19',
      skinColor: '#C6956E',
      tunicColor: '#694E38',
      sashColor: '#3C281B',
      trouserColor: '#3D2F24',
      bootColor: '#231811',
      defaultLeftProp: 'waterskin',
      consistencyNotes: 'Swept-back hair, wide surprised eyes & raised brows.',
    },
  },
  {
    archetypeLabel: 'FACELESS MODE',
    expressionLabel: 'FACELESS • RESPECTFUL',
    action: 'inspectProp',
    def: {
      characterId: 'DEMO-06',
      name: 'Faceless Historical Figure',
      periodAndAge: '7th Century Arabia',
      historicalRole: 'Respectful Faceless Standard',
      headMode: 'faceless',
      visualReferences: ['Faceless policy for religious/culturally restricted subjects'],
      headgear: 'turban-arabian',
      headgearColor: '#D8CAB0',
      headgearAccentColor: '#5C3D26',
      skinColor: '#B6845E',
      tunicColor: '#4D3A2D',
      cloakColor: '#2A1F19',
      sashColor: '#8B4F2C',
      trouserColor: '#382B22',
      bootColor: '#221711',
      defaultRightProp: 'spear',
      defaultLeftProp: 'shield-round',
      consistencyNotes: 'Zero facial features; identified by 3D silhouette, headgear, tunic, and props.',
    },
  },
];

/**
 * 16:9 Wide Lineup Banner Composition (1920x1080) for GitHub README Preview
 * Shows all 6 Character Archetypes & Expressions side-by-side on a cel-shaded diorama stage.
 */
export const CharacterLineup16x9: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const timeSec = frame / fps;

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
            progress={Math.min(1, frame / 90)}
            timeSec={timeSec}
          />

          {/* Studio Diorama Pedestal Floor */}
          <DesertCampTerrain groundColor="#846041" ridgeColor="#4A3429" />
          <OutlinedRoundedBox
            args={[11.2, 0.24, 2.6]}
            radius={0.08}
            color="#3A2A22"
            surfaceTexture="wood"
            position={[0, 0.08, 0]}
            outlineThickness={0.016}
          />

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

      {/* Clean Showcase Header & Per-Character Labels */}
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

      {/* Bottom 6-column Labels aligned under each character */}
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
 * Renders all 8 Facial Expressions on the same planar-front blocky head so consistency is crystal clear.
 */
const EXPRESSION_LIST: Array<{ expr: FacialExpression; label: string; speaking?: boolean }> = [
  { expr: 'calm', label: 'CALM' },
  { expr: 'serious', label: 'SERIOUS' },
  { expr: 'focused', label: 'FOCUSED' },
  { expr: 'stern', label: 'STERN' },
  { expr: 'determined', label: 'DETERMINED' },
  { expr: 'concerned', label: 'CONCERNED' },
  { expr: 'somber', label: 'SOMBER' },
  { expr: 'surprised', label: 'SURPRISED' },
];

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

          {/* Two rows of 4 characters showing all 8 expressions with generous breathing room */}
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

/**
 * 9:16 Vertical Animated Showcase Reel v2 (1080x1920, 30fps, 12 seconds = 360 frames)
 * Uses a SINGLE PERSISTENT <ThreeCanvas> with <Sequence layout="none"> across all 4 segments,
 * smooth quick-dip transitions, lookAt eye tracking, and handheld documentary micro-drift.
 */
interface ShowcaseSegmentDef {
  id: string;
  from: number;
  durationInFrames: number;
  preset: LightingPresetId;
  badge: string;
  subtitleText: string;
  highlightWord: string;
  camera: {
    startPos: [number, number, number];
    endPos: [number, number, number];
    startLook: [number, number, number];
    endLook: [number, number, number];
    fov: number;
    easing?: 'linear' | 'ease-in-out' | 'ease-out';
    handheldIntensity?: number;
  };
  renderContent: (timeSec: number, progress: number) => React.ReactNode;
}

const SHOWCASE_SEGMENTS: ShowcaseSegmentDef[] = [
  {
    id: 'seg-facial',
    from: 0,
    durationInFrames: 90,
    preset: 'dusk-battlefield',
    badge: 'FACIAL MODE • EXPRESSIONS',
    subtitleText: 'WAJAH & EKSPRESI',
    highlightWord: 'EKSPRESI',
    camera: {
      startPos: [-0.8, 1.75, 3.7],
      endPos: [0.8, 1.72, 3.5],
      startLook: [0, 1.42, 0],
      endLook: [0, 1.42, 0],
      fov: 46,
      easing: 'ease-in-out',
      handheldIntensity: 0.025,
    },
    renderContent: (timeSec) => (
      <>
        <CharacterRig
          character={SHOWCASE_CHARACTERS[0].def}
          action="twoWayTalk"
          speakingOverride
          timeSec={timeSec}
          position={[-0.78, 0, 0]}
          rotationY={0.22}
          lookAtTarget={[0.6, 1.55, 1.55]}
        />
        <CharacterRig
          character={SHOWCASE_CHARACTERS[1].def}
          action="gesture"
          timeSec={timeSec}
          phaseOffset={0.8}
          position={[0.78, 0, 0]}
          rotationY={-0.22}
          lookAtTarget={[-0.6, 1.55, 1.55]}
        />
      </>
    ),
  },
  {
    id: 'seg-torchlight',
    from: 90,
    durationInFrames: 90,
    preset: 'torchlight-campfire',
    badge: 'BLINK • SPEAKING • 3D BEARD',
    subtitleText: 'INTERAKSI DUA ARAH',
    highlightWord: 'INTERAKSI',
    camera: {
      startPos: [1.4, 1.85, 3.85],
      endPos: [-0.6, 1.78, 3.55],
      startLook: [0, 1.4, 0],
      endLook: [0, 1.4, 0],
      fov: 46,
      easing: 'ease-in-out',
      handheldIntensity: 0.03,
    },
    renderContent: (timeSec) => (
      <>
        <StandingTorch position={[0, 0, -1.6]} timeSec={timeSec} />
        <CharacterRig
          character={SHOWCASE_CHARACTERS[2].def}
          action="twoWayTalk"
          timeSec={timeSec}
          position={[-0.74, 0, 0]}
          rotationY={0.28}
          lookAtTarget={[0.5, 1.55, 1.45]}
        />
        <CharacterRig
          character={SHOWCASE_CHARACTERS[3].def}
          action="twoWayTalk"
          timeSec={timeSec}
          phaseOffset={1.1}
          position={[0.74, 0, 0]}
          rotationY={-0.28}
          lookAtTarget={[-0.5, 1.55, 1.45]}
        />
      </>
    ),
  },
  {
    id: 'seg-dualpolicy',
    from: 180,
    durationInFrames: 90,
    preset: 'night-moonlight',
    badge: 'DUAL-POLICY HEAD SYSTEM',
    subtitleText: 'FACELESS ATAU FACIAL',
    highlightWord: 'FACIAL',
    camera: {
      startPos: [0, 1.85, 4.4],
      endPos: [0, 1.78, 3.7],
      startLook: [0, 1.38, 0],
      endLook: [0, 1.38, 0],
      fov: 48,
      easing: 'ease-out',
      handheldIntensity: 0.02,
    },
    renderContent: (timeSec) => (
      <>
        <CharacterRig
          character={SHOWCASE_CHARACTERS[5].def}
          action="inspectProp"
          timeSec={timeSec}
          position={[-0.82, 0, 0]}
          rotationY={0.28}
        />
        <CharacterRig
          character={SHOWCASE_CHARACTERS[4].def}
          action="react"
          timeSec={timeSec}
          position={[0.82, 0, 0]}
          rotationY={-0.18}
          lookAtTarget={[-0.45, 1.55, 1.8]}
        />
      </>
    ),
  },
  {
    id: 'seg-mounted',
    from: 270,
    durationInFrames: 90,
    preset: 'desert-daylight',
    badge: 'ARTICULATED 3D MOUNTS',
    subtitleText: 'AKSI & KAMERA 3D',
    highlightWord: '3D',
    camera: {
      startPos: [-2.0, 2.0, 6.8],
      endPos: [2.2, 2.0, 6.2],
      startLook: [-1.5, 1.45, 0],
      endLook: [1.5, 1.45, 0],
      fov: 50,
      easing: 'linear',
      handheldIntensity: 0.03,
    },
    renderContent: (timeSec, progress) => (
      <ArticulatedHorse
        position={[-2.2 + progress * 4.4, 0, 0]}
        rotationY={Math.PI * 0.5}
        timeSec={timeSec}
        isMoving
        coatColor="#EAE4D8"
        saddleColor="#1E2F4D"
      >
        <CharacterRig
          character={SHOWCASE_CHARACTERS[0].def}
          action="rideMount"
          timeSec={timeSec}
          rightProp="sword-curved"
          showContactShadow={false}
        />
      </ArticulatedHorse>
    ),
  },
];

const ShowcaseSegment3DContent: React.FC<{ seg: ShowcaseSegmentDef }> = ({ seg }) => {
  const frame = useCurrentFrame(); // Local frame inside <Sequence layout="none">
  const { fps } = useVideoConfig();
  const timeSec = frame / fps;
  const progress = Math.min(1, frame / Math.max(1, seg.durationInFrames - 1));

  return (
    <LightingRig preset={seg.preset}>
      <CameraDirector
        keyframe={{
          shotType: 'medium',
          startPosition: seg.camera.startPos,
          endPosition: seg.camera.endPos,
          startLookAt: seg.camera.startLook,
          endLookAt: seg.camera.endLook,
          fov: seg.camera.fov,
          easing: seg.camera.easing,
          handheldIntensity: seg.camera.handheldIntensity,
        }}
        progress={progress}
        timeSec={timeSec}
      />
      <DesertCampTerrain groundColor="#866243" ridgeColor="#523828" />
      {seg.renderContent(timeSec, progress)}
      <AtmosphericParticles3D
        timeSec={timeSec}
        mode={seg.preset === 'torchlight-campfire' ? 'embers' : 'dust'}
        count={76}
        seed={3210}
      />
    </LightingRig>
  );
};

export const CharacterShowcase916: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  const activeSeg =
    SHOWCASE_SEGMENTS.find((s) => frame >= s.from && frame < s.from + s.durationInFrames) ??
    SHOWCASE_SEGMENTS[SHOWCASE_SEGMENTS.length - 1];

  const localFrame = Math.max(0, frame - activeSeg.from);

  // Subtle quick-dip transition between segments
  let dipOpacity = 0;
  for (const boundary of [90, 180, 270]) {
    const dist = Math.abs(frame - boundary);
    if (dist <= 4) {
      dipOpacity = Math.max(
        dipOpacity,
        interpolate(dist, [0, 4], [0.85, 0], { extrapolateRight: 'clamp' })
      );
    }
  }

  return (
    <AbsoluteFill style={{ backgroundColor: '#141928' }}>
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: 48, near: 0.1, far: 140 }}>
        {SHOWCASE_SEGMENTS.map((seg) => (
          <Sequence
            key={seg.id}
            from={seg.from}
            durationInFrames={seg.durationInFrames}
            layout="none"
          >
            <ShowcaseSegment3DContent seg={seg} />
          </Sequence>
        ))}
      </ThreeCanvas>

      <AbsoluteFill
        style={{
          pointerEvents: 'none',
          background:
            'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 48%, rgba(10,8,12,0.5) 100%)',
        }}
      />

      {dipOpacity > 0.005 ? (
        <AbsoluteFill
          style={{
            backgroundColor: '#090B12',
            opacity: dipOpacity,
            pointerEvents: 'none',
          }}
        />
      ) : null}

      <Sequence
        key={`sub-${activeSeg.id}`}
        from={activeSeg.from}
        durationInFrames={activeSeg.durationInFrames}
      >
        <VerticalSubtitles
          chunks={[
            {
              text: activeSeg.subtitleText,
              highlightWord: activeSeg.highlightWord,
              startSec: 0,
              endSec: activeSeg.durationInFrames / fps,
            },
          ]}
          defaultBadge={activeSeg.badge}
          sceneTimeSec={localFrame / fps}
        />
      </Sequence>
    </AbsoluteFill>
  );
};
