import * as THREE from 'three';
import { shaderPatchPipeline } from '../../Core/shader/shaderPatchPipeline';
import { createRng, fbm2D } from '../../../engine/core/prng';

const eyeTexCache = new Map<string, THREE.DataTexture>();

/**
 * Generates a deterministic procedural radial iris + dark limbal ring + soft sclera texture (`R-FAC-07`).
 * Zero `Math.random()`, zero static painted catchlights (real HDR/IBL catchlights come from cornea clearcoat!).
 */
export function generateIrisScleraTexture(
  irisHex = '#4E3B2C',
  size = 256
): THREE.DataTexture {
  const key = `${irisHex}|${size}`;
  const existing = eyeTexCache.get(key);
  if (existing) return existing;

  const irisColor = new THREE.Color(irisHex);
  const darkIris = irisColor.clone().multiplyScalar(0.24);
  const brightIris = irisColor.clone().lerp(new THREE.Color('#CFA87C'), 0.2);
  const scleraColor = new THREE.Color('#D5CCC2');
  const limbalColor = irisColor.clone().multiplyScalar(0.09);
  const rng = createRng(9127);
  const seed = Math.floor(rng() * 1000);

  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const v = y / (size - 1);
    for (let x = 0; x < size; x++) {
      const u = x / (size - 1);
      // Map UV center (0.5, 0.5) to front iris disc on sphere polar-aligned facing +Z.
      // SphereGeometry U spans 2*PI while V spans PI, so dx uses *4 vs dy *2 for circular iris.
      const dx = (u - 0.5) * 4;
      const dy = (v - 0.5) * 2;
      const r = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx);

      let outR = scleraColor.r;
      let outG = scleraColor.g;
      let outB = scleraColor.b;

      const irisRadius = 0.36;
      const pupilRadius = 0.14;

      if (r < pupilRadius) {
        outR = 0.008;
        outG = 0.008;
        outB = 0.012;
      } else if (r < irisRadius) {
        const rn = (r - pupilRadius) / (irisRadius - pupilRadius); // 0..1 across iris
        const fibers = fbm2D(Math.cos(angle) * 6 + rn * 1.5, Math.sin(angle) * 6 + rn * 1.5, 3, seed);
        const streaks = Math.sin(angle * 34 + fibers * 5) * 0.5 + 0.5;
        const collarette = Math.exp(-(((rn - 0.36) / 0.18) ** 2)) * 0.28;
        const mixColor = darkIris.clone().lerp(brightIris, Math.min(1, streaks * 0.45 + collarette));
        // Strong dark limbal ring framing the iris crisply
        const limbus = Math.max(0, (rn - 0.72) / 0.28);
        const finalCol = mixColor.lerp(limbalColor, limbus * limbus * 0.94);
        outR = finalCol.r;
        outG = finalCol.g;
        outB = finalCol.b;
      } else {
        // Sclera ambient shading (subtle warm corners so eyes feel recessed in real sockets)
        const scleraT = Math.min(1, (r - irisRadius) / 0.5);
        const rimShade = 1 - Math.exp(-(((r - irisRadius) / 0.045) ** 2)) * 0.35;
        const edgeAO = 1 - scleraT * scleraT * 0.28;
        outR = THREE.MathUtils.lerp(scleraColor.r * 0.96, scleraColor.r * 0.88, scleraT) * rimShade * edgeAO;
        outG = THREE.MathUtils.lerp(scleraColor.g * 0.94, scleraColor.g * 0.8, scleraT) * rimShade * edgeAO;
        outB = THREE.MathUtils.lerp(scleraColor.b * 0.91, scleraColor.b * 0.76, scleraT) * rimShade * edgeAO;
      }

      const toSrgb = (c: number) => {
        const cl = Math.max(0, Math.min(1, c));
        const s = cl <= 0.0031308 ? cl * 12.92 : 1.055 * cl ** (1 / 2.4) - 0.055;
        return Math.max(0, Math.min(255, Math.round(s * 255)));
      };

      const idx = (y * size + x) * 4;
      data[idx] = toSrgb(outR);
      data[idx + 1] = toSrgb(outG);
      data[idx + 2] = toSrgb(outB);
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  eyeTexCache.set(key, tex);
  return tex;
}

/**
 * Physically based eye material with corneal clearcoat (`IOR 1.376`, `roughness 0.025`)
 * and Snell view-ray parallax iris refraction patched via `shaderPatchPipeline` (`R-FAC-07`).
 */
export function createRefractiveEyeMaterial(
  irisHex = '#4E3B2C',
  pupilDilation = 0.45
): THREE.MeshPhysicalMaterial {
  const map = generateIrisScleraTexture(irisHex, 256);
  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#FFFFFF'),
    map,
    roughness: 0.16,
    metalness: 0.0,
    clearcoat: 0.95,
    clearcoatRoughness: 0.04,
    ior: 1.376,
    reflectivity: 0.55,
  });

  shaderPatchPipeline.register(mat, {
    id: 'eye-refract',
    order: 34,
    cacheKey: 'eye_refract_v6',
    apply: (shader) => {
      const pupilUniform = { value: pupilDilation };
      shader.uniforms.uPupilDilation = pupilUniform;
      mat.userData.v6EyeUniforms = { uPupilDilation: pupilUniform };
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          uniform float uPupilDilation;
          `
        )
        .replace(
          '#include <map_fragment>',
          /* glsl */ `
          #ifdef USE_MAP
            vec2 eyeCenter = vMapUv - vec2(0.5);
            // Aspect-corrected radial distance (U spans 2*PI vs V spanning PI)
            float eyeDist = length(vec2(eyeCenter.x * 2.0, eyeCenter.y));
            vec3 eyeV = normalize(vViewPosition);
            // Snell refraction parallax offset inside the iris disc
            float irisMask = 1.0 - smoothstep(0.14, 0.22, eyeDist);
            vec2 refrOffset = vec2(eyeV.x * 0.014, eyeV.y * 0.028) * irisMask;
            // Subtle dynamic pupil scaling
            float dilate = mix(0.88, 1.18, clamp(uPupilDilation, 0.0, 1.0));
            vec2 scaledUv = vec2(0.5) + (eyeCenter + refrOffset) / mix(1.0, dilate, irisMask * 0.45);
            vec4 sampledDiffuseColor = texture2D(map, clamp(scaledUv, 0.002, 0.998));
            diffuseColor *= sampledDiffuseColor;
          #endif
          `
        );
    },
  });

  return mat;
}

/**
 * Thin glossy wet tear-meniscus strip material sitting along lower/upper lid margins (`R-FAC-08`).
 */
export function createTearlineMaterial(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#FFFFFF'),
    roughness: 0.02,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.015,
    ior: 1.336,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
}

export function disposeEyeTextureCache(): number {
  let count = 0;
  for (const tex of eyeTexCache.values()) {
    tex.dispose();
    count++;
  }
  eyeTexCache.clear();
  return count;
}
