import * as THREE from 'three';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import type { LinearGradeConfig } from '../../Core/contracts/lighting';

export const LINEAR_GRADE_SHADER = {
  uniforms: {
    tDiffuse: { value: null },
    uExposureStops: { value: 0.0 },
    uKelvinShift: { value: 0.0 },
    uTintMG: { value: 0.0 },
    uLift: { value: new THREE.Vector3(0, 0, 0) },
    uGamma: { value: new THREE.Vector3(1, 1, 1) },
    uGain: { value: new THREE.Vector3(1, 1, 1) },
    uContrast: { value: 1.0 },
    uSaturation: { value: 1.0 },
    uVignetteStrength: { value: 0.0 },
    uGrainIntensity: { value: 0.0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uExposureStops;
    uniform float uKelvinShift;
    uniform float uTintMG;
    uniform vec3 uLift;
    uniform vec3 uGamma;
    uniform vec3 uGain;
    uniform float uContrast;
    uniform float uSaturation;
    uniform float uVignetteStrength;
    uniform float uGrainIntensity;
    varying vec2 vUv;

    // Deterministic spatial-XY hash (NEVER time-random)
    float spatialHash(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      vec3 col = max(vec3(0.0), texel.rgb);

      // 1. Linear exposure (EV stops)
      col *= exp2(uExposureStops);

      // 2. White balance (Kelvin shift relative to 6500K + Magenta/Green tint)
      vec3 wb = vec3(
        1.0 + uKelvinShift * 0.16,
        1.0 - uTintMG * 0.10,
        1.0 - uKelvinShift * 0.16
      );
      col *= max(vec3(0.25), wb);

      // 3. Linear-safe ASC-CDL Lift / Gamma / Gain (scale lift into linear range so blacks never wash out!)
      col = max(vec3(0.0), (col + uLift * 0.15) * uGain);
      col = pow(max(col, vec3(0.00001)), 1.0 / max(vec3(0.2), uGamma));

      // 4. Linear-aware contrast around 18% mid-gray pivot
      const float pivot = 0.18;
      col = max(vec3(0.0), (col - pivot) * uContrast + pivot);

      // 5. Rec.709 luminance saturation
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = max(vec3(0.0), mix(vec3(luma), col, uSaturation));

      // 6. Optical corner vignette
      vec2 centered = vUv - 0.5;
      float r2 = dot(centered, centered) * 2.0;
      float vig = 1.0 - smoothstep(0.35, 1.25, r2) * uVignetteStrength;
      col *= vig;

      // 7. Deterministic spatial-XY film grain & subtle anti-banding dither
      float n = spatialHash(floor(gl_FragCoord.xy)) - 0.5;
      col = max(vec3(0.0), col + n * (uGrainIntensity * 0.08 + 0.0008));

      gl_FragColor = vec4(col, texel.a);
    }
  `,
};

export function createLinearGradePass(grade: LinearGradeConfig): ShaderPass {
  const pass = new ShaderPass(LINEAR_GRADE_SHADER);
  updateLinearGradePass(pass, grade);
  return pass;
}

export function updateLinearGradePass(pass: ShaderPass, grade: LinearGradeConfig): void {
  const u = pass.uniforms;
  // Positive kelvinShift = warmer (lower Kelvin than 6500K)
  const kelvinShift = Math.max(-1, Math.min(1, (6500 - grade.kelvinTemp) / 3000));
  u.uExposureStops.value = grade.exposureStops;
  u.uKelvinShift.value = kelvinShift;
  u.uTintMG.value = grade.tintMagentaGreen;
  u.uLift.value.set(grade.lift[0], grade.lift[1], grade.lift[2]);
  u.uGamma.value.set(grade.gamma[0], grade.gamma[1], grade.gamma[2]);
  u.uGain.value.set(grade.gain[0], grade.gain[1], grade.gain[2]);
  u.uContrast.value = grade.contrast;
  u.uSaturation.value = grade.saturation;
  u.uVignetteStrength.value = grade.vignetteStrength;
  u.uGrainIntensity.value = grade.grainIntensity;
}
