import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import type React from 'react';
import { useLayoutEffect, useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import * as THREE from 'three';
import { V6LightingRig } from '../../ArtDirection/pipeline/renderPipeline';
import { resolveAnatomyV6 } from '../../Characters/anatomyV6';
import { evaluateEmotionalPerformance } from '../../Characters/facial/emotionalPerformance';
import { HeadV6 } from '../../Characters/facial/HeadV6';
import type { EmotionId } from '../../Core/contracts/facial';

const CameraAim: React.FC<{ pos: [number, number, number]; target: [number, number, number] }> = ({
  pos,
  target,
}) => {
  const { camera } = useThree();
  useLayoutEffect(() => {
    camera.position.set(pos[0], pos[1], pos[2]);
    camera.lookAt(target[0], target[1], target[2]);
    camera.updateMatrixWorld(true);
  }, [camera, pos, target]);
  return null;
};

interface PortraitCell {
  emotion: EmotionId;
  label: string;
  auHint: string;
  x: number;
  y: number;
  skin: string;
  hair: string;
  iris: string;
}

const PORTRAITS: PortraitCell[] = [
  { emotion: 'happy', label: 'HAPPY', auHint: 'AU6 + AU12 + AU25', x: -0.44, y: 0.2, skin: '#D49B7A', hair: '#2E2017', iris: '#4E3926' },
  { emotion: 'sad', label: 'SAD', auHint: 'AU1 + AU4 + AU15', x: 0.0, y: 0.2, skin: '#C9906F', hair: '#1E1A18', iris: '#3E3228' },
  { emotion: 'angry', label: 'ANGRY', auHint: 'AU4 + AU7 + AU23/24', x: 0.44, y: 0.2, skin: '#BA7F5E', hair: '#261B15', iris: '#473020' },
  { emotion: 'fearful', label: 'FEARFUL', auHint: 'AU1 + AU2 + AU5 + AU20', x: -0.44, y: -0.18, skin: '#D8A686', hair: '#3B281B', iris: '#3A5362' },
  { emotion: 'surprised', label: 'SURPRISED', auHint: 'AU1 + AU2 + AU5 + AU26', x: 0.0, y: -0.18, skin: '#AD7556', hair: '#1C1714', iris: '#38261B' },
  { emotion: 'determined', label: 'DETERMINED', auHint: 'AU4 + AU7 + AU17 + AU24', x: 0.44, y: -0.18, skin: '#C28968', hair: '#2A1F18', iris: '#4D3C2C' },
];

const ExpressionPortrait: React.FC<{ cell: PortraitCell; timeSec: number }> = ({ cell, timeSec }) => {
  const anatomy = useMemo(
    () =>
      resolveAnatomyV6(
        { sexPresentation: 0.72, ageYears: 29, heightMeters: 1.74 },
        cell.label,
        0.3
      ),
    [cell.label]
  );

  const perf = useMemo(
    () => evaluateEmotionalPerformance(cell.emotion, 1.0, timeSec, cell.label),
    [cell.emotion, timeSec, cell.label]
  );

  return (
    <group
      position={[cell.x, cell.y, 0]}
      rotation={[perf.headPitchRad * 0.55, Math.sin(timeSec * 0.4) * 0.06, perf.headTiltRad * 0.55]}
    >
      <HeadV6
        anatomy={anatomy}
        mode="hybrid-3d"
        skinColor={cell.skin}
        hairColor={cell.hair}
        irisColor={cell.iris}
        pose={perf.face}
        idSeed={cell.label}
      />
    </group>
  );
};

/**
 * Stage 5 Benchmark B — Facial Expressions & Lighting (`1920×1080`).
 * Six close-up sculpted 3D heads demonstrating ARKit-52 FACS recipes, cornea parallax eyes,
 * eyelid–eyeball tracking, wet tearline, region-masked wrinkle normals, Penner SSS & AgX!
 */
export const BenchmarkBExpressionsScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const timeSec = frame / fps;

  return (
    <AbsoluteFill style={{ backgroundColor: '#161920' }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        gl={{
          antialias: true,
          toneMapping: THREE.AgXToneMapping,
          toneMappingExposure: 1.0,
          powerPreference: 'high-performance',
        }}
        camera={{ fov: 28, position: [0, 0.04, 1.85], near: 0.05, far: 40 }}
      >
        <CameraAim pos={[0, 0.02, 1.85]} target={[0, 0.01, 0]} />
        <V6LightingRig
          lightingProfileId="golden-hour"
          styleProfileId="expressive-cinematic-realism"
          tier="high"
          renderMode="final"
          fogEnabled={false}
        >
          {/* Studio Backdrop (pushed back cleanly so directional shadows don't blot edges) */}
          <mesh position={[0, 0, -2.6]}>
            <planeGeometry args={[10, 6]} />
            <meshStandardMaterial color="#272B33" roughness={0.92} metalness={0.0} />
          </mesh>

          {PORTRAITS.map((cell) => (
            <ExpressionPortrait key={cell.label} cell={cell} timeSec={timeSec} />
          ))}
        </V6LightingRig>
      </ThreeCanvas>

      <div
        style={{
          position: 'absolute',
          top: 26,
          left: 44,
          color: '#F2F4F7',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          textShadow: '0 2px 10px rgba(0,0,0,0.6)',
        }}
      >
        <div
          style={{
            fontSize: 13,
            letterSpacing: '0.2em',
            textTransform: 'uppercase',
            color: '#E8C082',
          }}
        >
          Engine3D V6 · Stage 5 · Benchmark B — Facial Performance
        </div>
        <div style={{ fontSize: 26, fontWeight: 700, marginTop: 4 }}>
          Hybrid 3D Head · ARKit-52 FACS · JALI Lip-Sync · Refractive Eyes · Wrinkles
        </div>
      </div>

      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}
      >
        {PORTRAITS.map((p, idx) => {
          const col = idx % 3;
          const row = Math.floor(idx / 3);
          const leftPct = 20 + col * 30;
          const topPct = row === 0 ? 45 : 88;
          return (
            <div
              key={`lbl-${p.label}`}
              style={{
                position: 'absolute',
                left: `${leftPct}%`,
                top: `${topPct}%`,
                transform: 'translate(-50%, 0)',
                textAlign: 'center',
                color: '#F2F4F7',
                textShadow: '0 2px 8px rgba(0,0,0,0.75)',
              }}
            >
              <div style={{ fontSize: 16, fontWeight: 700, letterSpacing: '0.14em' }}>
                {p.label}
              </div>
              <div style={{ fontSize: 11, color: '#CBD2DD', letterSpacing: '0.08em' }}>
                {p.auHint}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
