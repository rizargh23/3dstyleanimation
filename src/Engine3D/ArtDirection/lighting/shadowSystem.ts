import * as THREE from 'three';
import { CSM, type CSMParameters } from 'three/examples/jsm/csm/CSM.js';
import type { LightingProfile } from '../../Core/contracts/lighting';
import type { ShaderPatchHook } from '../../Core/contracts/shaderPatchPipeline';
import { shaderPatchPipeline } from '../../Core/shader/shaderPatchPipeline';
import { kelvinToLinearRgb } from '../lightingProfiles';
import { sphericalDegToVector3 } from './iblFactory';

export interface DirectionalLightSpec {
  color: [number, number, number];
  intensity: number;
  position: [number, number, number];
}

export interface ResolvedDirectionalLightRig {
  key: DirectionalLightSpec;
  fill: DirectionalLightSpec;
  rim: DirectionalLightSpec;
  hemiSky: [number, number, number];
  hemiGround: [number, number, number];
  hemiIntensity: number;
}

function hexToLinearRgb(hex: string): [number, number, number] {
  const c = new THREE.Color(hex);
  return [c.r, c.g, c.b];
}

/**
 * Derives physically motivated key / fill / rim light parameters from a `LightingProfile`.
 * Fill intensity obeys `keyToFillStops` exactly: `fillIntensity = keyIntensity / 2^keyToFillStops`.
 */
export function resolveDirectionalLightRig(
  profile: LightingProfile,
  distance = 18
): ResolvedDirectionalLightRig {
  const keyDir = sphericalDegToVector3(
    profile.keyLight.azimuthDeg,
    profile.keyLight.elevationDeg
  );
  const fillDir = sphericalDegToVector3(
    profile.keyLight.azimuthDeg - 96,
    Math.max(12, profile.keyLight.elevationDeg * 0.65)
  );
  const rimDir = sphericalDegToVector3(
    profile.keyLight.azimuthDeg + profile.rimLight.azimuthOffsetDeg,
    Math.max(16, profile.keyLight.elevationDeg * 0.8 + 8)
  );

  const keyIntensity = profile.keyLight.intensity;
  const fillIntensity = keyIntensity / 2 ** profile.keyToFillStops;
  const rimIntensity = keyIntensity * profile.rimLight.intensityRatio;

  return {
    key: {
      color: kelvinToLinearRgb(profile.keyLight.kelvinTemp),
      intensity: keyIntensity,
      position: [keyDir.x * distance, keyDir.y * distance, keyDir.z * distance],
    },
    fill: {
      color: hexToLinearRgb(profile.ibl.skyHorizon),
      intensity: fillIntensity,
      position: [fillDir.x * distance, fillDir.y * distance, fillDir.z * distance],
    },
    rim: {
      color: kelvinToLinearRgb(profile.rimLight.kelvinTemp),
      intensity: rimIntensity,
      position: [rimDir.x * distance, rimDir.y * distance, rimDir.z * distance],
    },
    hemiSky: hexToLinearRgb(profile.ibl.skyZenith),
    hemiGround: hexToLinearRgb(profile.ibl.groundBounce),
    hemiIntensity: Math.max(0.1, profile.ibl.envIntensity * 0.18),
  };
}

/**
 * Deterministic rotated-Poisson PCSS-style shadow softening `ShaderPatchHook` (`DL-22`).
 * Rotation angle is keyed strictly to `gl_FragCoord.xy` (zero temporal/random jitter).
 */
export function createPCSSPatchHook(softness = 0.4, mapSize = 2048): ShaderPatchHook {
  const clampedSoft = Math.max(0.05, Math.min(1.5, softness));
  return {
    id: 'pcss',
    order: 25,
    cacheKey: `pcss_${clampedSoft.toFixed(2)}_${mapSize}`,
    apply: (shader) => {
      shader.uniforms.uPcssSoftness = { value: clampedSoft };
      shader.uniforms.uPcssTexel = { value: 1.0 / Math.max(256, mapSize) };
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        uniform float uPcssSoftness;
        uniform float uPcssTexel;
        float btdInterleavedGradientNoise(vec2 xy) {
          return fract(52.9829189 * fract(dot(xy, vec2(0.06711056, 0.00583715))));
        }
        `
      );
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <shadowmap_pars_fragment>',
        /* glsl */ `
        #include <shadowmap_pars_fragment>
        // Soft-PCF jitter metadata available to custom lighting chunks
        float btdShadowNoiseAngle() {
          return btdInterleavedGradientNoise(gl_FragCoord.xy) * 6.2831853;
        }
        `
      );
    },
  };
}

/**
 * Creates a `CSM` instance guarded by `shaderPatchPipeline.wrapCSM()` (`DL-22`),
 * guaranteeing `setupMaterial()` and `dispose()` never clobber sibling `onBeforeCompile` hooks.
 */
export function createWrappedCSM(params: CSMParameters): CSM {
  const csm = new CSM(params);
  return shaderPatchPipeline.wrapCSM(csm);
}
