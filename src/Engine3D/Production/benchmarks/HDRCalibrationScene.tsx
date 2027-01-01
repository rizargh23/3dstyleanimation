import { ThreeCanvas } from '@remotion/three';
import type React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import * as THREE from 'three';
import { V6LightingRig } from '../../ArtDirection/pipeline/renderPipeline';

const CALIBRATION_SPHERES: Array<{
  x: number;
  label: string;
  color: string;
  metalness: number;
  roughness: number;
  transmission?: number;
  emissive?: string;
  emissiveIntensity?: number;
}> = [
  { x: -3.25, label: 'Metal 0.08', color: '#D8DDE6', metalness: 1.0, roughness: 0.08 },
  { x: -1.95, label: 'Metal 0.35', color: '#C8A878', metalness: 1.0, roughness: 0.35 },
  { x: -0.65, label: 'Metal 0.80', color: '#8C96A6', metalness: 1.0, roughness: 0.8 },
  { x: 0.65, label: 'Dielectric 0.78', color: '#B86446', metalness: 0.0, roughness: 0.78 },
  { x: 1.95, label: 'Glass IOR 1.5', color: '#EAF4FA', metalness: 0.0, roughness: 0.04, transmission: 0.92 },
  {
    x: 3.25,
    label: 'HDR Emissive',
    color: '#FFE8C2',
    metalness: 0.0,
    roughness: 0.2,
    emissive: '#FFB05C',
    emissiveIntensity: 3.2,
  },
];

/**
 * Stage 2 Minimal HDR Calibration Scene (`DL-25`).
 * Validates PMREM IBL reflections, MSAA resolve, DeterministicGTAOPass crevice occlusion,
 * selective HDR bloom, LinearGradePass, AgX tone mapping (single OutputPass), and post-OutputPass AA.
 */
export const HDRCalibrationScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const camX = Math.sin(frame * 0.025) * 0.6;

  return (
    <AbsoluteFill style={{ backgroundColor: '#1E2430' }}>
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
        camera={{ fov: 36, position: [camX, 2.05, 8.2], near: 0.1, far: 120 }}
      >
        <V6LightingRig
          lightingProfileId="golden-hour"
          styleProfileId="expressive-cinematic-realism"
          tier="high"
          renderMode="final"
          fogDensityScale={0.18}
        >
          {/* Ground plinth */}
          <mesh position={[0, -0.05, 1.5]} receiveShadow>
            <boxGeometry args={[18, 0.1, 14]} />
            <meshStandardMaterial color="#2C2F36" roughness={0.78} metalness={0.08} />
          </mesh>

          {/* Architectural alcove corners to showcase DeterministicGTAOPass crevice occlusion */}
          <mesh position={[0, 1.95, -2.1]} receiveShadow castShadow>
            <boxGeometry args={[9.6, 4.0, 0.35]} />
            <meshStandardMaterial color="#6D6962" roughness={0.86} metalness={0.0} />
          </mesh>
          <mesh position={[-4.65, 1.95, -0.5]} receiveShadow castShadow>
            <boxGeometry args={[0.35, 4.0, 3.4]} />
            <meshStandardMaterial color="#5E5A54" roughness={0.88} metalness={0.0} />
          </mesh>
          <mesh position={[4.65, 1.95, -0.5]} receiveShadow castShadow>
            <boxGeometry args={[0.35, 4.0, 3.4]} />
            <meshStandardMaterial color="#5E5A54" roughness={0.88} metalness={0.0} />
          </mesh>

          {/* Calibration pedestals + spheres */}
          {CALIBRATION_SPHERES.map((s) => (
            <group key={s.label} position={[s.x, 0, -0.25]}>
              <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[0.42, 0.48, 0.84, 32]} />
                <meshStandardMaterial color="#2D3038" roughness={0.72} metalness={0.12} />
              </mesh>
              <mesh position={[0, 1.38, 0]} castShadow receiveShadow>
                <sphereGeometry args={[0.52, 48, 32]} />
                {s.transmission ? (
                  <meshPhysicalMaterial
                    color={s.color}
                    metalness={s.metalness}
                    roughness={s.roughness}
                    transmission={s.transmission}
                    ior={1.5}
                    thickness={0.45}
                    clearcoat={1.0}
                    clearcoatRoughness={0.04}
                  />
                ) : (
                  <meshPhysicalMaterial
                    color={s.color}
                    metalness={s.metalness}
                    roughness={s.roughness}
                    emissive={s.emissive ?? '#000000'}
                    emissiveIntensity={s.emissiveIntensity ?? 0}
                  />
                )}
              </mesh>
            </group>
          ))}
        </V6LightingRig>
      </ThreeCanvas>

      <div
        style={{
          position: 'absolute',
          top: 32,
          left: 44,
          color: '#F2F4F7',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          textShadow: '0 2px 10px rgba(0,0,0,0.45)',
        }}
      >
        <div style={{ fontSize: 14, letterSpacing: '0.2em', textTransform: 'uppercase', color: '#E8C082' }}>
          Engine3D V6 · Stage 2 · HDR Calibration
        </div>
        <div style={{ fontSize: 28, fontWeight: 700, marginTop: 4 }}>
          PMREM IBL · MSAA Resolve · DeterministicGTAO · LinearGrade · AgX
        </div>
      </div>
    </AbsoluteFill>
  );
};
