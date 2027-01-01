import type React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';

/**
 * Engine3D V6 — Canonical Benchmark Gallery A–F (Stage 1 Scaffold).
 * Progressive stages populate each benchmark scene with real WebGL2 scenes:
 * - Stage 2: HDR calibration (separate composition `HDRCalibration16x9`)
 * - Stage 3: Material profiles / Penner SSS
 * - Stage 4: Benchmark A (Hero Anatomy) & Benchmark C (Wardrobe / Fabrics)
 * - Stage 5: Benchmark B (Expressions / Lighting)
 * - Stage 6: Benchmark F (Motion / Physics)
 * - Stage 8: Benchmark E (Environment / Atmosphere)
 * - Stage 9: Benchmark D (10 Style Profiles)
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

export const BenchmarkA_HeroAnatomy: React.FC = () => (
  <BenchmarkStub
    id="Benchmark A"
    title="Hero Anatomy"
    stageTarget="Stage 4"
    description="Full-body + close-up hero anatomy, Penner skin SSS, eyes, articulated hands, and DQS joint bend."
  />
);

export const BenchmarkB_ExpressionsLighting: React.FC = () => (
  <BenchmarkStub
    id="Benchmark B"
    title="Expressions & Lighting"
    stageTarget="Stage 5"
    description="Six-expression grid, JALI lip-sync, eye parallax/catchlights, lid wrap, wrinkles, and AgX roll-off."
  />
);

export const BenchmarkC_WardrobeFabrics: React.FC = () => (
  <BenchmarkStub
    id="Benchmark C"
    title="Wardrobe & Fabrics"
    stageTarget="Stage 4"
    description="Draped cloth, armor, leather, wood, glass transmission, Charlie sheen, ORM wear, and RNM triplanar."
  />
);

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
