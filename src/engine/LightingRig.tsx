import React, { useMemo } from 'react';
import * as THREE from 'three';
import { LightingPresetId } from '../schema/storyboard';
import { LightingMoodContext, LightingMoodParams } from './materials';

interface LightingConfig {
  bgColor: string;
  skyZenith: string;
  skyMid: string;
  skyHorizon: string;
  horizonGlow: string;
  starOpacity: number;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  keyColor: string;
  keyIntensity: number;
  keyPosition: [number, number, number];
  rimColor: string;
  rimIntensity: number;
  rimPosition: [number, number, number];
  mood: LightingMoodParams;
}

const PRESETS: Record<LightingPresetId, LightingConfig> = {
  'desert-daylight': {
    bgColor: '#C99E6E',
    skyZenith: '#4C749E',
    skyMid: '#9EB5C4',
    skyHorizon: '#E7C18E',
    horizonGlow: '#FFF0C6',
    starOpacity: 0.0,
    fogColor: '#D2A879',
    fogNear: 16,
    fogFar: 48,
    hemiSky: '#FFE8C2',
    hemiGround: '#7B4E2D',
    hemiIntensity: 0.78,
    keyColor: '#FFF3DA',
    keyIntensity: 2.05,
    keyPosition: [12, 16, 9],
    rimColor: '#FFD68A',
    rimIntensity: 0.95,
    rimPosition: [-10, 7, -12],
    mood: {
      shadowTint: '#593A28',
      shadowStrength: 0.28,
      rimColor: '#FFE1A0',
      rimIntensity: 0.32,
      rimPower: 3.0,
      fogColor: '#D2A879',
      fogNear: 16,
      fogFar: 48,
    },
  },
  'night-moonlight': {
    bgColor: '#10192E',
    skyZenith: '#070C1A',
    skyMid: '#121E38',
    skyHorizon: '#243658',
    horizonGlow: '#78A2D6',
    starOpacity: 0.85,
    fogColor: '#16233E',
    fogNear: 11,
    fogFar: 38,
    hemiSky: '#6384B8',
    hemiGround: '#1D1826',
    hemiIntensity: 0.62,
    keyColor: '#A4C8FA',
    keyIntensity: 1.4,
    keyPosition: [-10, 15, 8],
    rimColor: '#C4E2FF',
    rimIntensity: 1.5,
    rimPosition: [9, 8, -11],
    mood: {
      shadowTint: '#131E3D',
      shadowStrength: 0.42,
      rimColor: '#A8D4FF',
      rimIntensity: 0.48,
      rimPower: 2.6,
      fogColor: '#16233E',
      fogNear: 11,
      fogFar: 38,
    },
  },
  'torchlight-campfire': {
    bgColor: '#11182C',
    skyZenith: '#080D1C',
    skyMid: '#141E36',
    skyHorizon: '#2F2734',
    horizonGlow: '#C66B36',
    starOpacity: 0.78,
    fogColor: '#1B2134',
    fogNear: 12,
    fogFar: 38,
    hemiSky: '#4E6796',
    hemiGround: '#452818',
    hemiIntensity: 0.66,
    keyColor: '#91B4E8',
    keyIntensity: 0.92,
    keyPosition: [-9, 14, 7],
    rimColor: '#FFB662',
    rimIntensity: 1.55,
    rimPosition: [8, 6, -10],
    mood: {
      shadowTint: '#181E38',
      shadowStrength: 0.38,
      rimColor: '#FFAC52',
      rimIntensity: 0.46,
      rimPower: 2.5,
      fogColor: '#1B2134',
      fogNear: 12,
      fogFar: 38,
    },
  },
  'flashback-glow': {
    bgColor: '#3B2F24',
    skyZenith: '#251D17',
    skyMid: '#4A3929',
    skyHorizon: '#9C754A',
    horizonGlow: '#F5CF8B',
    starOpacity: 0.12,
    fogColor: '#5C4631',
    fogNear: 11,
    fogFar: 36,
    hemiSky: '#FBE0B4',
    hemiGround: '#4A3122',
    hemiIntensity: 0.88,
    keyColor: '#FFE09E',
    keyIntensity: 1.85,
    keyPosition: [10, 12, 6],
    rimColor: '#FFF0C6',
    rimIntensity: 1.6,
    rimPosition: [-8, 9, -9],
    mood: {
      shadowTint: '#3B281B',
      shadowStrength: 0.32,
      rimColor: '#FFE4A6',
      rimIntensity: 0.44,
      rimPower: 2.6,
      fogColor: '#5C4631',
      fogNear: 11,
      fogFar: 36,
    },
  },
  'dusk-battlefield': {
    bgColor: '#24223B',
    skyZenith: '#14172E',
    skyMid: '#372D4B',
    skyHorizon: '#B56642',
    horizonGlow: '#FFB96A',
    starOpacity: 0.35,
    fogColor: '#5F4136',
    fogNear: 14,
    fogFar: 46,
    hemiSky: '#F3B476',
    hemiGround: '#4A2F24',
    hemiIntensity: 0.94,
    keyColor: '#FFC27A',
    keyIntensity: 2.15,
    keyPosition: [11, 9, 8],
    rimColor: '#FFE5A6',
    rimIntensity: 1.9,
    rimPosition: [-8, 6, -10],
    mood: {
      shadowTint: '#252142',
      shadowStrength: 0.36,
      rimColor: '#FFCE7E',
      rimIntensity: 0.5,
      rimPower: 2.5,
      fogColor: '#5F4136',
      fogNear: 14,
      fogFar: 46,
    },
  },
};

export function getLightingMoodPreset(preset: LightingPresetId): LightingMoodParams {
  return PRESETS[preset].mood;
}

/**
 * Procedural Stylized Documentary Sky Dome with smooth zenith->horizon gradient,
 * atmospheric sun/moon directional halo, and crisp deterministic starfield for night/dusk presets.
 */
const StylizedSkyDome: React.FC<{ config: LightingConfig }> = ({ config }) => {
  const material = useMemo(() => {
    const sunDir = new THREE.Vector3(...config.keyPosition).normalize();
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uZenith: { value: new THREE.Color(config.skyZenith) },
        uMid: { value: new THREE.Color(config.skyMid) },
        uHorizon: { value: new THREE.Color(config.skyHorizon) },
        uGlow: { value: new THREE.Color(config.horizonGlow) },
        uSunDir: { value: sunDir },
        uStarOpacity: { value: config.starOpacity },
      },
      vertexShader: /* glsl */ `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uZenith;
        uniform vec3 uMid;
        uniform vec3 uHorizon;
        uniform vec3 uGlow;
        uniform vec3 uSunDir;
        uniform float uStarOpacity;
        varying vec3 vWorldDir;

        float hash31(vec3 p) {
          p = fract(p * 0.1031);
          p += dot(p, p.yzx + 33.33);
          return fract((p.x + p.y) * p.z);
        }

        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = clamp(dir.y, 0.0, 1.0);

          // 3-stop smooth atmospheric gradient
          vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.28, h));
          col = mix(col, uZenith, smoothstep(0.22, 0.78, h));

          // Warm/cool horizon rim glow
          float horizonBand = pow(1.0 - h, 4.5);
          col = mix(col, uGlow, horizonBand * 0.36);

          // Subtle directional celestial halo (dawn/moonlight direction)
          float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
          col += uGlow * pow(sunDot, 12.0) * 0.24;

          // Deterministic stylized starfield in upper night/dusk sky
          if (uStarOpacity > 0.01 && h > 0.1) {
            vec3 grid = floor(dir * 125.0);
            float n = hash31(grid);
            if (n > 0.992) {
              float twinkle = smoothstep(0.1, 0.38, h) * uStarOpacity;
              float starBright = smoothstep(0.992, 0.999, n);
              col += vec3(0.95, 0.96, 1.0) * starBright * twinkle * 0.85;
            }
          }

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }, [
    config.skyZenith,
    config.skyMid,
    config.skyHorizon,
    config.horizonGlow,
    config.starOpacity,
    config.keyPosition[0],
    config.keyPosition[1],
    config.keyPosition[2],
  ]);

  return (
    <mesh material={material} renderOrder={-10}>
      <sphereGeometry args={[86, 32, 20]} />
    </mesh>
  );
};

/**
 * Documentary 3D Lighting Rig v2 supporting all 5 serious historical mood presets:
 * - Procedural atmospheric Sky Dome (horizon glow + stars)
 * - Upgraded 2048x2048 shadow maps with shadow-normalBias anti-acne tuning
 * - LightingMoodContext feeding chromatic shadow tint & Fresnel rim light into all toon materials
 */
export const LightingRig: React.FC<{
  preset: LightingPresetId;
  shadowFocus?: [number, number, number];
  children?: React.ReactNode;
}> = ({ preset, shadowFocus = [0, 0, 0], children }) => {
  const cfg = PRESETS[preset];

  const keyPos: [number, number, number] = [
    cfg.keyPosition[0] + shadowFocus[0],
    cfg.keyPosition[1],
    cfg.keyPosition[2] + shadowFocus[2],
  ];

  return (
    <LightingMoodContext.Provider value={cfg.mood}>
      <color attach="background" args={[cfg.bgColor]} />
      <fog attach="fog" args={[cfg.fogColor, cfg.fogNear, cfg.fogFar]} />

      <StylizedSkyDome config={cfg} />

      <hemisphereLight args={[cfg.hemiSky, cfg.hemiGround, cfg.hemiIntensity]} />

      {/* Main Directional Key Light with high-resolution 2048x2048 Cast Shadows */}
      <directionalLight
        color={cfg.keyColor}
        intensity={cfg.keyIntensity}
        position={keyPos}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={1}
        shadow-camera-far={42}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-bias={-0.0004}
        shadow-normalBias={0.045}
      />

      {/* Dramatic Documentary Rim Light to pop dark outlines & silhouettes */}
      <directionalLight
        color={cfg.rimColor}
        intensity={cfg.rimIntensity}
        position={cfg.rimPosition}
      />

      {children}
    </LightingMoodContext.Provider>
  );
};
