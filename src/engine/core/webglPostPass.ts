import * as THREE from 'three';
import type { ColorGradingSpec, ColorLutPresetId } from '../../schema/quality';
import { clamp } from './prng';

const FULLSCREEN_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

interface LutShaderParams {
  contrast: number;
  saturation: number;
  whiteBalance: number;
  tint: [number, number, number];
  tintAmount: number;
  lift: [number, number, number];
  gamma: [number, number, number];
  gain: [number, number, number];
}

const SHADER_LUT_PRESETS: Record<ColorLutPresetId, LutShaderParams> = {
  none: {
    contrast: 1.0,
    saturation: 1.0,
    whiteBalance: 0.0,
    tint: [1.0, 1.0, 1.0],
    tintAmount: 0.0,
    lift: [0.0, 0.0, 0.0],
    gamma: [1.0, 1.0, 1.0],
    gain: [1.0, 1.0, 1.0],
  },
  'fajr-cinematic': {
    contrast: 1.08,
    saturation: 1.04,
    whiteBalance: 0.14,
    tint: [0.91, 0.66, 0.42],
    tintAmount: 0.14,
    lift: [-0.015, -0.005, 0.025],
    gamma: [1.02, 1.0, 0.98],
    gain: [1.06, 1.01, 0.94],
  },
  'warm-parchment': {
    contrast: 1.05,
    saturation: 0.92,
    whiteBalance: 0.28,
    tint: [0.94, 0.81, 0.61],
    tintAmount: 0.18,
    lift: [0.02, 0.01, -0.015],
    gamma: [1.04, 1.01, 0.94],
    gain: [1.05, 0.99, 0.88],
  },
  'alpine-cold': {
    contrast: 1.1,
    saturation: 0.9,
    whiteBalance: -0.28,
    tint: [0.68, 0.83, 0.98],
    tintAmount: 0.16,
    lift: [-0.02, 0.0, 0.035],
    gamma: [0.96, 1.0, 1.05],
    gain: [0.92, 0.98, 1.08],
  },
  'nocturne-teal': {
    contrast: 1.14,
    saturation: 0.95,
    whiteBalance: -0.18,
    tint: [0.28, 0.62, 0.68],
    tintAmount: 0.2,
    lift: [-0.025, 0.005, 0.02],
    gamma: [0.94, 1.02, 1.03],
    gain: [0.95, 1.01, 1.06],
  },
  'archival-sepia': {
    contrast: 1.06,
    saturation: 0.58,
    whiteBalance: 0.35,
    tint: [0.76, 0.6, 0.4],
    tintAmount: 0.28,
    lift: [0.025, 0.015, 0.0],
    gamma: [1.03, 0.99, 0.91],
    gain: [1.06, 0.97, 0.84],
  },
};

/**
 * Pure GLSL bright-pass threshold extractor for selective bloom.
 * Safe to instantiate in Node/Vitest (zero DOM or React dependencies).
 */
export function createSelectiveBloomExtractMaterial(threshold = 0.85): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tDiffuse: { value: null },
      uThreshold: { value: clamp(threshold, 0.0, 4.0) },
      uSoftKnee: { value: 0.18 },
    },
    vertexShader: FULLSCREEN_VERTEX_SHADER,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse;
      uniform float uThreshold;
      uniform float uSoftKnee;
      varying vec2 vUv;

      void main() {
        vec4 texel = texture2D(tDiffuse, vUv);
        float luma = dot(texel.rgb, vec3(0.2126, 0.7152, 0.0722));
        float soft = luma - uThreshold + uSoftKnee;
        soft = clamp(soft, 0.0, 2.0 * uSoftKnee);
        soft = (soft * soft) / (4.0 * max(0.0001, uSoftKnee));
        float contrib = max(soft, luma - uThreshold) / max(0.0001, luma);
        gl_FragColor = vec4(texel.rgb * max(0.0, contrib), 1.0);
      }
    `,
  });
}

/**
 * Pure GLSL separable 9-tap Gaussian blur pass (horizontal or vertical via uDirection).
 */
export function createSeparableBlurMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tDiffuse: { value: null },
      uDirection: { value: new THREE.Vector2(1.0, 0.0) },
      uResolution: { value: new THREE.Vector2(1080.0, 1920.0) },
      uRadius: { value: 1.0 },
    },
    vertexShader: FULLSCREEN_VERTEX_SHADER,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse;
      uniform vec2 uDirection;
      uniform vec2 uResolution;
      uniform float uRadius;
      varying vec2 vUv;

      void main() {
        vec2 stepUv = (uDirection / max(vec2(1.0), uResolution)) * uRadius;
        vec3 sum = texture2D(tDiffuse, vUv).rgb * 0.227027027;
        sum += texture2D(tDiffuse, vUv + stepUv * 1.3846153846).rgb * 0.3162162162;
        sum += texture2D(tDiffuse, vUv - stepUv * 1.3846153846).rgb * 0.3162162162;
        sum += texture2D(tDiffuse, vUv + stepUv * 3.2307692308).rgb * 0.0702702703;
        sum += texture2D(tDiffuse, vUv - stepUv * 3.2307692308).rgb * 0.0702702703;
        gl_FragColor = vec4(sum, 1.0);
      }
    `,
  });
}

/**
 * Pure GLSL Circle-of-Confusion Depth of Field composite shader.
 */
export function createDepthOfFieldMaterial(
  focusDist = 6.0,
  aperture = 2.8,
  maxBlur = 0.015
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tDiffuse: { value: null },
      tDepth: { value: null },
      uFocusDist: { value: Math.max(0.1, focusDist) },
      uAperture: { value: Math.max(0.5, aperture) },
      uMaxBlur: { value: clamp(maxBlur, 0.0, 0.08) },
      uNear: { value: 0.1 },
      uFar: { value: 120.0 },
    },
    vertexShader: FULLSCREEN_VERTEX_SHADER,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse;
      uniform sampler2D tDepth;
      uniform float uFocusDist;
      uniform float uAperture;
      uniform float uMaxBlur;
      uniform float uNear;
      uniform float uFar;
      varying vec2 vUv;

      float linearizeDepth(float d) {
        float z = d * 2.0 - 1.0;
        return (2.0 * uNear * uFar) / max(0.0001, uFar + uNear - z * (uFar - uNear));
      }

      void main() {
        float depth = linearizeDepth(texture2D(tDepth, vUv).r);
        float coc = clamp(abs(depth - uFocusDist) / max(0.25, uAperture * 2.0), 0.0, 1.0) * uMaxBlur;
        if (coc < 0.0005) {
          gl_FragColor = texture2D(tDiffuse, vUv);
          return;
        }
        vec3 acc = vec3(0.0);
        acc += texture2D(tDiffuse, vUv).rgb * 0.24;
        acc += texture2D(tDiffuse, vUv + vec2(coc, 0.0)).rgb * 0.11;
        acc += texture2D(tDiffuse, vUv - vec2(coc, 0.0)).rgb * 0.11;
        acc += texture2D(tDiffuse, vUv + vec2(0.0, coc)).rgb * 0.11;
        acc += texture2D(tDiffuse, vUv - vec2(0.0, coc)).rgb * 0.11;
        acc += texture2D(tDiffuse, vUv + vec2(coc, coc) * 0.7071).rgb * 0.08;
        acc += texture2D(tDiffuse, vUv + vec2(-coc, coc) * 0.7071).rgb * 0.08;
        acc += texture2D(tDiffuse, vUv + vec2(coc, -coc) * 0.7071).rgb * 0.08;
        acc += texture2D(tDiffuse, vUv + vec2(-coc, -coc) * 0.7071).rgb * 0.08;
        gl_FragColor = vec4(acc, 1.0);
      }
    `,
  });
}

/**
 * Pure GLSL Cinematic Color Grading shader:
 * ACES Filmic tone map + Exposure + White Balance + Lift/Gamma/Gain + Contrast + Saturation + LUT tint.
 */
export function createCinematicGradeMaterial(grading?: ColorGradingSpec): THREE.ShaderMaterial {
  const lutId: ColorLutPresetId = grading?.lutPreset ?? 'none';
  const lutIntensity = clamp(grading?.lutIntensity ?? 0.65, 0, 1);
  const lut = SHADER_LUT_PRESETS[lutId];

  const exposure = clamp(grading?.exposure ?? 1.0, 0.25, 3.0);
  const contrast = clamp((grading?.contrast ?? 1.0) * (1 + (lut.contrast - 1) * lutIntensity), 0.5, 1.8);
  const saturation = clamp(
    (grading?.saturation ?? 1.0) * (1 + (lut.saturation - 1) * lutIntensity),
    0.0,
    2.0
  );
  const whiteBalance = clamp((grading?.whiteBalance ?? 0.0) + lut.whiteBalance * lutIntensity, -1, 1);

  const userLift = grading?.lift ?? [0, 0, 0];
  const userGamma = grading?.gamma ?? [1, 1, 1];
  const userGain = grading?.gain ?? [1, 1, 1];

  const lift = new THREE.Vector3(
    userLift[0] + lut.lift[0] * lutIntensity,
    userLift[1] + lut.lift[1] * lutIntensity,
    userLift[2] + lut.lift[2] * lutIntensity
  );
  const gamma = new THREE.Vector3(
    clamp(userGamma[0] + (lut.gamma[0] - 1) * lutIntensity, 0.4, 2.2),
    clamp(userGamma[1] + (lut.gamma[1] - 1) * lutIntensity, 0.4, 2.2),
    clamp(userGamma[2] + (lut.gamma[2] - 1) * lutIntensity, 0.4, 2.2)
  );
  const gain = new THREE.Vector3(
    clamp(userGain[0] + (lut.gain[0] - 1) * lutIntensity, 0.4, 2.2),
    clamp(userGain[1] + (lut.gain[1] - 1) * lutIntensity, 0.4, 2.2),
    clamp(userGain[2] + (lut.gain[2] - 1) * lutIntensity, 0.4, 2.2)
  );

  return new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tDiffuse: { value: null },
      tBloom: { value: null },
      uBloomStrength: { value: 0.0 },
      uExposure: { value: exposure },
      uContrast: { value: contrast },
      uSaturation: { value: saturation },
      uWhiteBalance: { value: whiteBalance },
      uLift: { value: lift },
      uGamma: { value: gamma },
      uGain: { value: gain },
      uLutTint: { value: new THREE.Vector3(lut.tint[0], lut.tint[1], lut.tint[2]) },
      uLutTintAmount: { value: lut.tintAmount * lutIntensity },
    },
    vertexShader: FULLSCREEN_VERTEX_SHADER,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse;
      uniform sampler2D tBloom;
      uniform float uBloomStrength;
      uniform float uExposure;
      uniform float uContrast;
      uniform float uSaturation;
      uniform float uWhiteBalance;
      uniform vec3 uLift;
      uniform vec3 uGamma;
      uniform vec3 uGain;
      uniform vec3 uLutTint;
      uniform float uLutTintAmount;
      varying vec2 vUv;

      vec3 acesFilm(vec3 x) {
        const float a = 2.51;
        const float b = 0.03;
        const float c = 2.43;
        const float d = 0.59;
        const float e = 0.14;
        return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
      }

      void main() {
        vec3 col = texture2D(tDiffuse, vUv).rgb;
        if (uBloomStrength > 0.001) {
          col += texture2D(tBloom, vUv).rgb * uBloomStrength;
        }

        // Linear exposure & ACES Filmic curve
        col = acesFilm(col * uExposure);

        // White balance shift (-1 cool .. +1 warm)
        col.r *= 1.0 + uWhiteBalance * 0.14;
        col.b *= 1.0 - uWhiteBalance * 0.14;
        col = clamp(col, 0.0, 1.0);

        // Lift / Gamma / Gain
        col = clamp((col + uLift) * uGain, 0.0, 1.0);
        col = pow(max(col, vec3(0.0001)), 1.0 / max(vec3(0.1), uGamma));

        // Contrast around mid-gray
        col = clamp((col - 0.5) * uContrast + 0.5, 0.0, 1.0);

        // Saturation
        float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
        col = clamp(mix(vec3(luma), col, uSaturation), 0.0, 1.0);

        // LUT tint matrix blend
        vec3 tinted = col * uLutTint;
        col = mix(col, tinted, uLutTintAmount);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}
