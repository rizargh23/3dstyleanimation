import type React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { BenchmarkAAnatomyScene } from './BenchmarkAAnatomyScene';
import { MaterialLabScene } from './MaterialLabScene';

/**
 * Engine3D V6 — Canonical Benchmark Gallery A–F.
 */
const BenchmarkStub: React.FC<{
  id: string;
  title: string;
  stageTarget: string;
  description: string;
}> = ({ id, title, stageTarget, description }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#12161E',
        color: '#F2F4F7',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 48,
      }}
    >
      <div style={{ maxWidth: 820, textAlign: 'center' }}>
        <div
          style={{
            fontSize: 18,
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
            color: '#E0B472',
            marginBottom: 12,
          }}
        >
          Engine3D V6 · {id} · {stageTarget}
        </div>
        <h1 style={{ fontSize: 44, margin: '0 0 16px 0', fontWeight: 700 }}>{title}</h1>
        <p style={{ fontSize: 22, color: '#9EA8B8', lineHeight: 1.5 }}>{description}</p>
        <div style={{ marginTop: 28, fontSize: 16, color: '#6E7A8D' }}>
          {width}×{height} · {fps} fps · frame {frame}
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const BenchmarkA_HeroAnatomy: React.FC = () => <BenchmarkAAnatomyScene />;

export const BenchmarkB_ExpressionsLighting: React.FC = () => (
  <BenchmarkStub
    id="Benchmark B"
    title="Expressions & Lighting"
    stageTarget="Stage 5"
    description="Six-expression grid, JALI lip-sync, eye parallax/catchlights, lid wrap, wrinkles, and AgX roll-off."
  />
);

export const BenchmarkC_WardrobeFabrics: React.FC = () => <MaterialLabScene />;

export const BenchmarkD_StyleProfiles: React.FC = () => (
  <BenchmarkStub
    id="Benchmark D"
    title="10 Universal Style Profiles"
    stageTarget="Stage 9"
    description="Same scene rendered across ECR, Stylized Realism, Anime Cinematic, Painterly, and Graphic/Comic."
  />
);

export const BenchmarkE_EnvironmentAtmosphere: React.FC = () => (
  <BenchmarkStub
    id="Benchmark E"
    title="Environment & Atmosphere"
    stageTarget="Stage 8"
    description="Biplanar terrain, instanced scatter, wind, water, god rays, linear HDR bloom, and GTAO."
  />
);

export const BenchmarkF_MotionPhysics: React.FC = () => (
  <BenchmarkStub
    id="Benchmark F"
    title="Motion & Physics"
    stageTarget="Stage 6"
    description="Walk/run strip, foot-lock contact, Verlet/XPBD cloth, CoC DoF, and skinned creature locomotion."
  />
);
