import React from 'react';
import { LightingPresetId } from '../schema/storyboard';

interface LightingConfig {
  bgColor: string;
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
}

const PRESETS: Record<LightingPresetId, LightingConfig> = {
  'desert-daylight': {
    bgColor: '#C59A6C',
    fogColor: '#C59A6C',
    fogNear: 14,
    fogFar: 42,
    hemiSky: '#FFE5BD',
    hemiGround: '#7B4E2D',
    hemiIntensity: 0.72,
    keyColor: '#FFF1D4',
    keyIntensity: 2.0,
    keyPosition: [12, 16, 9],
    rimColor: '#FFCE7A',
    rimIntensity: 1.0,
    rimPosition: [-10, 7, -12],
  },
  'night-moonlight': {
    bgColor: '#131D34',
    fogColor: '#15213A',
    fogNear: 10,
    fogFar: 36,
    hemiSky: '#5878A8',
    hemiGround: '#1D1824',
    hemiIntensity: 0.58,
    keyColor: '#9AC0F5',
    keyIntensity: 1.35,
    keyPosition: [-10, 15, 8],
    rimColor: '#B8DCFF',
    rimIntensity: 1.45,
    rimPosition: [9, 8, -11],
  },
  'torchlight-campfire': {
    bgColor: '#161E34',
    fogColor: '#1B2236',
    fogNear: 11,
    fogFar: 36,
    hemiSky: '#4B6390',
    hemiGround: '#3E2417',
    hemiIntensity: 0.62,
    keyColor: '#8FB2E6',
    keyIntensity: 0.95,
    keyPosition: [-9, 14, 7],
    rimColor: '#FFB35C',
    rimIntensity: 1.55,
    rimPosition: [8, 6, -10],
  },
  'flashback-glow': {
    bgColor: '#3E3328',
    fogColor: '#56422F',
    fogNear: 10,
    fogFar: 34,
    hemiSky: '#FBE0B4',
    hemiGround: '#4A3122',
    hemiIntensity: 0.85,
    keyColor: '#FFE09E',
    keyIntensity: 1.85,
    keyPosition: [10, 12, 6],
    rimColor: '#FFF0C6',
    rimIntensity: 1.6,
    rimPosition: [-8, 9, -9],
  },
  'dusk-battlefield': {
    bgColor: '#2E2A42',
    fogColor: '#5C3F34',
    fogNear: 14,
    fogFar: 46,
    hemiSky: '#F3B476',
    hemiGround: '#4A2F24',
    hemiIntensity: 0.92,
    keyColor: '#FFC27A',
    keyIntensity: 2.15,
    keyPosition: [11, 9, 8],
    rimColor: '#FFE5A6',
    rimIntensity: 1.9,
    rimPosition: [-8, 6, -10],
  },
};

/**
 * Documentary 3D Lighting Rig supporting all 5 Before the Dawn serious historical mood presets.
 */
export const LightingRig: React.FC<{ preset: LightingPresetId }> = ({ preset }) => {
  const cfg = PRESETS[preset];
  return (
    <>
      <color attach="background" args={[cfg.bgColor]} />
      <fog attach="fog" args={[cfg.fogColor, cfg.fogNear, cfg.fogFar]} />

      <hemisphereLight args={[cfg.hemiSky, cfg.hemiGround, cfg.hemiIntensity]} />

      {/* Main Directional Key Light with Cast Shadows */}
      <directionalLight
        color={cfg.keyColor}
        intensity={cfg.keyIntensity}
        position={cfg.keyPosition}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={1}
        shadow-camera-far={45}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-bias={-0.0005}
        shadow-normalBias={0.055}
      />

      {/* Dramatic Documentary Rim Light to pop dark outlines & silhouettes */}
      <directionalLight
        color={cfg.rimColor}
        intensity={cfg.rimIntensity}
        position={cfg.rimPosition}
      />
    </>
  );
};
