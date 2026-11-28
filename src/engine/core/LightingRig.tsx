import { useThree } from '@react-three/fiber';
import type React from 'react';
import { useEffect, useLayoutEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { LightingPresetId } from '../../schema/storyboard';
import type { ThemePaletteSpec, ThemePresetId } from '../../schema/theme';
import { LightingMoodContext, type LightingMoodParams } from './materials';
import { resolveThemeSpec, THEME_PRESETS } from './themes';

const DEFAULT_SHADOW_FOCUS: [number, number, number] = [0, 0, 0];

/**
 * Legacy v1/v2 lighting configurations preserved for exact backward compatibility
 * whenever a scene only specifies `preset` without a v3 `theme`.
 */
const LEGACY_PRESETS: Record<LightingPresetId, ThemePaletteSpec> = {
  'desert-daylight': THEME_PRESETS['warm-documentary'],
  'night-moonlight': {
    ...THEME_PRESETS['moody-crisis'],
    bgColor: '#10192E',
    skyZenith: '#070C1A',
    skyMid: '#121E38',
    skyHorizon: '#243658',
    horizonGlow: '#78A2D6',
    starOpacity: 0.85,
    fogColor: '#16233E',
    fogDensity: 0.025,
    fogNear: 11,
    fogFar: 38,
    hemiSky: '#6384B8',
    hemiGround: '#1D1826',
    hemiIntensity: 0.62,
    keyColor: '#A4C8FA',
    keyIntensity: 1.4,
    rimColor: '#C4E2FF',
    rimIntensity: 1.5,
    shadowTint: '#131E3D',
    shaderRimColor: '#A8D4FF',
  },
  'torchlight-campfire': {
    ...THEME_PRESETS['moody-crisis'],
    bgColor: '#11182C',
    skyZenith: '#080D1C',
    skyMid: '#141E36',
    skyHorizon: '#2F2734',
    horizonGlow: '#C66B36',
    starOpacity: 0.78,
    fogColor: '#1B2134',
    fogDensity: 0.024,
    fogNear: 12,
    fogFar: 38,
    hemiSky: '#4E6796',
    hemiGround: '#452818',
    hemiIntensity: 0.66,
    keyColor: '#91B4E8',
    keyIntensity: 0.92,
    rimColor: '#FFB662',
    rimIntensity: 1.55,
    shadowTint: '#181E38',
    shaderRimColor: '#FFAC52',
  },
  'flashback-glow': THEME_PRESETS['historical-archive'],
  'dusk-battlefield': THEME_PRESETS['golden-hour'],
};

export function resolveLightingSpec(
  preset?: LightingPresetId,
  theme?: ThemePresetId
): ThemePaletteSpec {
  if (theme) {
    return resolveThemeSpec(theme, preset);
  }
  if (preset && LEGACY_PRESETS[preset]) {
    return LEGACY_PRESETS[preset];
  }
  return THEME_PRESETS['warm-documentary'];
}

export function getLightingMoodPreset(
  preset?: LightingPresetId,
  theme?: ThemePresetId
): LightingMoodParams {
  const cfg = resolveLightingSpec(preset, theme);
  return {
    shadowTint: cfg.shadowTint,
    shadowStrength: cfg.shadowStrength,
    rimColor: cfg.shaderRimColor,
    rimIntensity: cfg.shaderRimIntensity,
    rimPower: cfg.shaderRimPower,
    outlineColor: cfg.outlineColor,
    fogColor: cfg.fogColor,
    fogNear: cfg.fogNear,
    fogFar: cfg.fogFar,
    volumetricOpacity: cfg.volumetricOpacity,
  };
}

let cachedSkySphereGeo: THREE.SphereGeometry | null = null;
function getSkySphereGeometry(): THREE.SphereGeometry {
  if (!cachedSkySphereGeo) {
    cachedSkySphereGeo = new THREE.SphereGeometry(86, 32, 20);
  }
  return cachedSkySphereGeo;
}

const StylizedSkyDome: React.FC<{ config: ThemePaletteSpec }> = ({ config }) => {
  const geo = useMemo(() => getSkySphereGeometry(), []);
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

          vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.28, h));
          col = mix(col, uZenith, smoothstep(0.22, 0.78, h));

          float horizonBand = pow(1.0 - h, 4.2);
          col = mix(col, uGlow, horizonBand * 0.34);

          float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
          col += uGlow * pow(sunDot, 12.0) * 0.2;

          if (uStarOpacity > 0.01 && h > 0.1) {
            vec3 grid = floor(dir * 125.0);
            float n = hash31(grid);
            if (n > 0.992) {
              float twinkle = smoothstep(0.1, 0.38, h) * uStarOpacity;
              float starBright = smoothstep(0.992, 0.999, n);
              col += vec3(0.95, 0.96, 1.0) * starBright * twinkle * 0.82;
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

  useEffect(() => {
    return () => {
      material.dispose();
    };
  }, [material]);

  return <mesh geometry={geo} material={material} renderOrder={-10} />;
};

/**
 * Documentary 3D Lighting Rig v3:
 * - Supports all 6 Theme-Adaptive Color Grading presets + 5 legacy lighting presets
 * - Firewatch-inspired fogExp2 depth + Procedural Sky Dome
 * - Configurable shadowQuality ('standard' 1024px budget default for 10–15 min videos, or 'high' 2048px)
 * - 3-point lighting (Key + Soft Fill + Rim + Hemisphere) calibrated to prevent flat black/white clipping
 */
export const LightingRig: React.FC<{
  preset?: LightingPresetId;
  theme?: ThemePresetId;
  shadowQuality?: 'standard' | 'high';
  shadowFocus?: [number, number, number];
  children?: React.ReactNode;
}> = ({
  preset,
  theme,
  shadowQuality = 'standard',
  shadowFocus = DEFAULT_SHADOW_FOCUS,
  children,
}) => {
  const gl = useThree((state) => state.gl);
  const cfg = resolveLightingSpec(preset, theme);
  const shadowSize = shadowQuality === 'high' ? 2048 : 1024;

  useLayoutEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = cfg.exposure;
  }, [gl, cfg.exposure]);

  const mood: LightingMoodParams = useMemo(
    () => ({
      shadowTint: cfg.shadowTint,
      shadowStrength: cfg.shadowStrength,
      rimColor: cfg.shaderRimColor,
      rimIntensity: cfg.shaderRimIntensity,
      rimPower: cfg.shaderRimPower,
      outlineColor: cfg.outlineColor,
      fogColor: cfg.fogColor,
      fogNear: cfg.fogNear,
      fogFar: cfg.fogFar,
      volumetricOpacity: cfg.volumetricOpacity,
    }),
    [cfg]
  );

  const keyPos: [number, number, number] = [
    cfg.keyPosition[0] + shadowFocus[0],
    cfg.keyPosition[1],
    cfg.keyPosition[2] + shadowFocus[2],
  ];

  return (
    <LightingMoodContext.Provider value={mood}>
      <color attach="background" args={[cfg.bgColor]} />
      <fogExp2 attach="fog" args={[cfg.fogColor, cfg.fogDensity]} />

      <StylizedSkyDome config={cfg} />

      <hemisphereLight args={[cfg.hemiSky, cfg.hemiGround, cfg.hemiIntensity]} />

      {/* Main Directional Key Light (single shadow-casting light for optimal budget) */}
      <directionalLight
        color={cfg.keyColor}
        intensity={cfg.keyIntensity}
        position={keyPos}
        castShadow
        shadow-mapSize-width={shadowSize}
        shadow-mapSize-height={shadowSize}
        shadow-camera-near={1}
        shadow-camera-far={42}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-bias={-0.0004}
        shadow-normalBias={0.045}
      />

      {/* Soft Fill Light to keep facial expressions & dark skin tones cleanly legible */}
      <directionalLight
        color={cfg.fillColor}
        intensity={cfg.fillIntensity}
        position={cfg.fillPosition}
      />

      {/* Documentary Rim Light */}
      <directionalLight
        color={cfg.rimColor}
        intensity={cfg.rimIntensity}
        position={cfg.rimPosition}
      />

      {children}
    </LightingMoodContext.Provider>
  );
};
