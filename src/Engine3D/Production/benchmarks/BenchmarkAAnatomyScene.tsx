import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import type React from 'react';
import { useLayoutEffect, useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import * as THREE from 'three';
import { V6LightingRig } from '../../ArtDirection/pipeline/renderPipeline';
import { resolveAnatomyV6 } from '../../Characters/anatomyV6';
import { CharacterV6 } from '../../Characters/CharacterV6';
import { evaluateEmotionalPerformance } from '../../Characters/facial/emotionalPerformance';
import { HeadV6 } from '../../Characters/facial/HeadV6';
import type { CharacterSpec } from '../../Core/contracts/characterSpec';

const MALE_SPEC: CharacterSpec = {
  id: 'bench-a-male',
  styleProfile: 'expressive-cinematic-realism',
  meshSource: 'procedural',
  skinningMode: 'dqs',
  skeletonProfile: 'humanoid-v6',
  lodPolicy: 'lod0',
  body: {
    canon: 'realistic-7.5h',
    ageYears: 32,
    sexPresentation: 0.92,
    heightMeters: 1.76,
    weight: 0.52,
    muscle: 0.62,
    ethnicBlend: { african: 0.1, asian: 0.3, caucasian: 0.6 },
  },
  face: {
    mode: 'hybrid-3d',
    asymmetrySeed: 'male-hero-v6',
    asymmetryStrength: 0.35,
    structure: {},
  },
  garmentLayers: [{ id: 'coat', slot: 'outer', bodyMaskRegions: ['torso-upper', 'torso-lower'] }],
};

const FEMALE_SPEC: CharacterSpec = {
  id: 'bench-a-female',
  styleProfile: 'expressive-cinematic-realism',
  meshSource: 'procedural',
  skinningMode: 'dqs',
  skeletonProfile: 'humanoid-v6',
  lodPolicy: 'lod0',
  body: {
    canon: 'realistic-7.5h',
    ageYears: 27,
    sexPresentation: 0.08,
    heightMeters: 1.63,
    weight: 0.44,
    muscle: 0.4,
    ethnicBlend: { african: 0.15, asian: 0.45, caucasian: 0.4 },
  },
  face: {
    mode: 'hybrid-3d',
    asymmetrySeed: 'female-hero-v6',
    asymmetryStrength: 0.35,
    structure: {},
  },
  garmentLayers: [{ id: 'coat', slot: 'outer', bodyMaskRegions: ['torso-upper', 'torso-lower'] }],
};

const CameraAim: React.FC<{ position: [number, number, number]; target: [number, number, number] }> = ({
  position,
  target,
}) => {
  const { camera } = useThree();
  useLayoutEffect(() => {
    camera.position.set(position[0], position[1], position[2]);
    camera.lookAt(target[0], target[1], target[2]);
    camera.updateMatrixWorld(true);
  }, [camera, position, target]);
  return null;
};

/**
 * Benchmark A — Hero Anatomy (`1080×1920`, Portrait).
 * Showcases ANSUR II exact-sum proportions, sloped shoulders, conformed Charlie-sheen garments,
 * Penner skin SSS, hybrid 3D heads with refractive eyes, organic hands/feet, and 3-angle turnaround.
 */
export const BenchmarkAAnatomyScene: React.FC<{
  maleHeadNode?: React.ReactNode;
  femaleHeadNode?: React.ReactNode;
}> = ({ maleHeadNode, femaleHeadNode }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const timeSec = frame / fps;
  const turn = Math.sin(frame * 0.025) * 0.18;

  const maleAnatomy = useMemo(
    () => resolveAnatomyV6(MALE_SPEC.body, MALE_SPEC.face.asymmetrySeed, MALE_SPEC.face.asymmetryStrength),
    []
  );
  const femaleAnatomy = useMemo(
    () => resolveAnatomyV6(FEMALE_SPEC.body, FEMALE_SPEC.face.asymmetrySeed, FEMALE_SPEC.face.asymmetryStrength),
    []
  );
  const malePerf = useMemo(() => evaluateEmotionalPerformance('determined', 0.45, timeSec, 'bench-a-male'), [timeSec]);
  const femalePerf = useMemo(() => evaluateEmotionalPerformance('happy', 0.4, timeSec, 'bench-a-female'), [timeSec]);
  const backPerf = useMemo(() => evaluateEmotionalPerformance('neutral', 0.5, timeSec, 'bench-a-back'), [timeSec]);

  const resolvedMaleHead = maleHeadNode ?? (
    <HeadV6
      anatomy={maleAnatomy}
      mode="hybrid-3d"
      skinColor="#D09978"
      hairColor="#241913"
      irisColor="#4A3626"
      pose={malePerf.face}
      idSeed="bench-a-male"
    />
  );
  const resolvedFemaleHead = femaleHeadNode ?? (
    <HeadV6
      anatomy={femaleAnatomy}
      mode="hybrid-3d"
      skinColor="#BA8362"
      hairColor="#1E1714"
      irisColor="#3D2B1F"
      pose={femalePerf.face}
      idSeed="bench-a-female"
    />
  );
  const resolvedBackHead = maleHeadNode ?? (
    <HeadV6
      anatomy={maleAnatomy}
      mode="hybrid-3d"
      skinColor="#9E6B4F"
      hairColor="#1B1613"
      irisColor="#36261B"
      pose={backPerf.face}
      idSeed="bench-a-back"
    />
  );

  return (
    <AbsoluteFill style={{ backgroundColor: '#161A22' }}>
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
        camera={{ fov: 36, position: [0, 1.08, 6.1], near: 0.1, far: 80 }}
      >
        <CameraAim position={[0, 1.08, 6.1]} target={[0, 0.9, 0]} />
        <V6LightingRig
          lightingProfileId="golden-hour"
          styleProfileId="expressive-cinematic-realism"
          tier="high"
          renderMode="final"
          fogDensityScale={0.14}
        >
          {/* Studio Floor */}
          <mesh position={[0, -0.05, 0]} receiveShadow>
            <boxGeometry args={[14, 0.1, 14]} />
            <meshStandardMaterial color="#252830" roughness={0.8} metalness={0.05} />
          </mesh>
          {/* Backdrop wall */}
          <mesh position={[0, 2.5, -2.4]} receiveShadow>
            <boxGeometry args={[14, 6.0, 0.25]} />
            <meshStandardMaterial color="#3B3E47" roughness={0.88} metalness={0.0} />
          </mesh>

          <CharacterV6
            spec={MALE_SPEC}
            position={[-0.78, 0, 0.1]}
            rotationY={0.12 + turn}
            skinColor="#D09978"
            garmentColor="#2E4054"
            collarColor="#7A342B"
            trouserColor="#26282E"
            bootColor="#3D291E"
            headNode={resolvedMaleHead}
          />
          <CharacterV6
            spec={FEMALE_SPEC}
            position={[0.02, 0, -0.05]}
            rotationY={-0.38 + turn}
            skinColor="#BA8362"
            garmentColor="#5B3332"
            collarColor="#C69D63"
            trouserColor="#25262B"
            bootColor="#3A251B"
            hemLengthFactor={0.72}
            headNode={resolvedFemaleHead}
          />
          <CharacterV6
            spec={MALE_SPEC}
            position={[0.8, 0, -0.15]}
            rotationY={2.5 + turn}
            skinColor="#9E6B4F"
            garmentColor="#3D4B3B"
            collarColor="#8A6E4B"
            trouserColor="#272726"
            bootColor="#2E2019"
            headNode={resolvedBackHead}
          />
        </V6LightingRig>
      </ThreeCanvas>

      <div
        style={{
          position: 'absolute',
          top: 52,
          left: 48,
          right: 48,
          color: '#F2F4F7',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          textShadow: '0 2px 12px rgba(0,0,0,0.5)',
        }}
      >
        <div
          style={{
            fontSize: 16,
            letterSpacing: '0.2em',
            textTransform: 'uppercase',
            color: '#E8C082',
          }}
        >
          Engine3D V6 · Stage 4 · Benchmark A
        </div>
        <div style={{ fontSize: 38, fontWeight: 700, marginTop: 6 }}>
          Hero Anatomy · 7.5H · 73-Bone Rig
        </div>
        <div style={{ fontSize: 19, color: '#CBD2DD', marginTop: 6 }}>
          ANSUR II Proportions · Conformed Charlie-Sheen Garments · Penner SSS · Zero Outlines
        </div>
      </div>

      <div
        style={{
          position: 'absolute',
          bottom: 56,
          left: 48,
          right: 48,
          display: 'flex',
          justifyContent: 'space-around',
          color: '#D5DCE6',
          fontSize: 18,
          fontWeight: 600,
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}
      >
        <span>Front · Male 1.76 m</span>
        <span>3/4 · Female 1.63 m</span>
        <span>Back / Turnaround</span>
      </div>
    </AbsoluteFill>
  );
};
