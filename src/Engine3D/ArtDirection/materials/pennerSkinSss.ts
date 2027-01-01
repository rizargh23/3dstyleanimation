import * as THREE from 'three';
import type { ShaderPatchHook } from '../../Core/contracts/shaderPatchPipeline';

let cachedPennerLut: THREE.DataTexture | null = null;
let cachedPennerLutSize = 0;

/**
 * 6-Gaussian skin diffusion profile approximation (d'Eon & Luebke 2007 / Penner & Borshukov SIGGRAPH 2011).
 * Sums weighted Gaussians of variance `v` across RGB channels (wide red, narrow green/blue scatter).
 */
const SKIN_GAUSSIANS: ReadonlyArray<{ v: number; r: number; g: number; b: number }> = [
  { v: 0.0064, r: 0.233, g: 0.455, b: 0.649 },
  { v: 0.0484, r: 0.1, g: 0.336, b: 0.344 },
  { v: 0.187, r: 0.118, g: 0.198, b: 0.0 },
  { v: 0.567, r: 0.113, g: 0.007, b: 0.007 },
  { v: 1.99, r: 0.358, g: 0.004, b: 0.0 },
  { v: 7.41, r: 0.078, g: 0.0, b: 0.0 },
];

function evaluateSkinProfile(distMm: number): [number, number, number] {
  let r = 0;
  let g = 0;
  let b = 0;
  const d2 = distMm * distMm;
  for (const k of SKIN_GAUSSIANS) {
    const w = Math.exp(-d2 / (2 * k.v));
    r += k.r * w;
    g += k.g * w;
    b += k.b * w;
  }
  return [r, g, b];
}

function linearToSrgbByte(c: number): number {
  const v = Math.max(0, Math.min(1, c));
  const s = v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055;
  return Math.max(0, Math.min(255, Math.round(s * 255)));
}

/**
 * Pure deterministic CPU baker for Penner & Borshukov (SIGGRAPH 2011) pre-integrated
 * `(N·L, curvature)` skin subsurface scattering LUT.
 * Zero `Math.random()`, cached by resolution, and disposed via `disposePennerLutCache()`.
 */
export function generatePennerSkinLut(size = 128): THREE.DataTexture {
  if (cachedPennerLut && cachedPennerLutSize === size) {
    return cachedPennerLut;
  }
  if (cachedPennerLut) {
    cachedPennerLut.dispose();
  }

  const data = new Uint8Array(size * size * 4);
  const SAMPLES = 48;
  const halfRange = Math.PI * 0.5;
  const dt = (halfRange * 2) / SAMPLES;

  for (let y = 0; y < size; y++) {
    // V axis: normalized inverse curvature radius (0 = flat, 1 = high curvature nose/ear/lip)
    const invRadius = (y + 0.5) / size; // 0..1
    const radiusMm = 1.0 / Math.max(0.05, invRadius * 0.45); // ~2.2mm .. 20mm effective ring

    for (let x = 0; x < size; x++) {
      // U axis: N·L mapped from [0..1] -> [-1..1]
      const ndl = (x / Math.max(1, size - 1)) * 2 - 1;
      const theta = Math.acos(Math.max(-1, Math.min(1, ndl)));

      let numR = 0;
      let numG = 0;
      let numB = 0;
      let denR = 0;
      let denG = 0;
      let denB = 0;

      for (let s = 0; s < SAMPLES; s++) {
        const phi = -halfRange + (s + 0.5) * dt;
        const arcMm = Math.abs(2 * radiusMm * Math.sin(phi * 0.5));
        const [pr, pg, pb] = evaluateSkinProfile(arcMm);
        const weight = Math.max(0, Math.cos(theta + phi));
        numR += pr * weight;
        numG += pg * weight;
        numB += pb * weight;
        denR += pr;
        denG += pg;
        denB += pb;
      }

      const sr = denR > 1e-6 ? numR / denR : 0;
      const sg = denG > 1e-6 ? numG / denG : 0;
      const sb = denB > 1e-6 ? numB / denB : 0;

      const idx = (y * size + x) * 4;
      data[idx] = linearToSrgbByte(sr);
      data[idx + 1] = linearToSrgbByte(sg);
      data[idx + 2] = linearToSrgbByte(sb);
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  cachedPennerLut = tex;
  cachedPennerLutSize = size;
  return tex;
}

export function disposePennerLutCache(): number {
  if (cachedPennerLut) {
    cachedPennerLut.dispose();
    cachedPennerLut = null;
    cachedPennerLutSize = 0;
    return 1;
  }
  return 0;
}

/**
 * Precomputes smooth per-vertex mean curvature attribute `aCurvature` in `[0..1]`.
 * Avoids screen-space `dFdx/dFdy` derivatives which facet low-poly geometry (`DL-08`).
 */
export function computeVertexCurvatureAttribute(
  geometry: THREE.BufferGeometry,
  scaleFactor = 0.25
): THREE.BufferGeometry {
  const pos = geometry.attributes.position;
  if (!pos) return geometry;

  if (!geometry.attributes.normal) {
    geometry.computeVertexNormals();
  }
  const norm = geometry.attributes.normal;
  const count = pos.count;
  const index = geometry.index;

  const accum = new Float32Array(count);
  const weightCount = new Uint32Array(count);

  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const nA = new THREE.Vector3();
  const nB = new THREE.Vector3();

  const addEdge = (a: number, b: number) => {
    vA.fromBufferAttribute(pos, a);
    vB.fromBufferAttribute(pos, b);
    const dist = vA.distanceTo(vB);
    if (dist < 1e-6) return;
    nA.fromBufferAttribute(norm, a);
    nB.fromBufferAttribute(norm, b);
    const dNorm = nA.distanceTo(nB);
    const k = Math.min(1, (dNorm / dist) * scaleFactor);
    accum[a] += k;
    accum[b] += k;
    weightCount[a]++;
    weightCount[b]++;
  };

  if (index) {
    for (let i = 0; i < index.count; i += 3) {
      const a = index.getX(i);
      const b = index.getX(i + 1);
      const c = index.getX(i + 2);
      addEdge(a, b);
      addEdge(b, c);
      addEdge(c, a);
    }
  } else {
    for (let i = 0; i < count; i += 3) {
      addEdge(i, i + 1);
      addEdge(i + 1, i + 2);
      addEdge(i + 2, i);
    }
  }

  const out = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    out[i] = weightCount[i] > 0 ? Math.max(0, Math.min(1, accum[i] / weightCount[i])) : 0.35;
  }

  geometry.setAttribute('aCurvature', new THREE.BufferAttribute(out, 1));
  return geometry;
}

export interface PennerSkinHookOptions {
  sssMode: 'penner-lut' | 'wrap' | 'none';
  sssTint: [number, number, number];
  scatterRadius: number;
  poreStrength: number;
  hasVertexCurvature?: boolean;
  regionalTint?: boolean;
}

/**
 * Composable `ShaderPatchHook` implementing pre-integrated Penner skin SSS (`DL-08`)
 * without constant emissive washout. Registered via `shaderPatchPipeline`.
 */
export function createPennerSkinPatchHook(opts: PennerSkinHookOptions): ShaderPatchHook {
  const modeKey = opts.sssMode;
  const useAttr = Boolean(opts.hasVertexCurvature);
  const regional = Boolean(opts.regionalTint);

  return {
    id: 'skin-sss',
    order: 30,
    cacheKey: `skin_${modeKey}_${useAttr ? 'va' : 'fc'}_${regional ? 'rt' : 'nr'}`,
    apply: (shader) => {
      if (modeKey === 'none') return;

      const lut = modeKey === 'penner-lut' ? generatePennerSkinLut(128) : null;
      shader.uniforms.uSkinSssTint = {
        value: new THREE.Vector3(opts.sssTint[0], opts.sssTint[1], opts.sssTint[2]),
      };
      shader.uniforms.uSkinScatterRadius = { value: Math.max(0.05, Math.min(1.5, opts.scatterRadius)) };
      shader.uniforms.uSkinPoreStrength = { value: Math.max(0, Math.min(1, opts.poreStrength)) };
      if (lut) {
        shader.uniforms.uPennerLut = { value: lut };
      }

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          ${useAttr ? 'attribute float aCurvature;' : ''}
          varying float vSkinCurvature;
          varying vec3 vSkinLocalPos;
          `
        )
        .replace(
          '#include <begin_vertex>',
          /* glsl */ `
          #include <begin_vertex>
          vSkinCurvature = ${useAttr ? 'aCurvature' : '0.35'};
          vSkinLocalPos = position;
          `
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          uniform vec3 uSkinSssTint;
          uniform float uSkinScatterRadius;
          uniform float uSkinPoreStrength;
          ${lut ? 'uniform sampler2D uPennerLut;' : ''}
          varying float vSkinCurvature;
          varying vec3 vSkinLocalPos;
          `
        )
        .replace(
          '#include <color_fragment>',
          /* glsl */ `
          #include <color_fragment>
          ${
            regional
              ? `
          // Subtle facial/organic hemoglobin-melanin zone modulation (never flat uniform plastic)
          float midBand = exp(-pow((vSkinLocalPos.y - 0.0) * 3.0, 2.0));
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.06, 0.96, 0.94), midBand * 0.22);
          `
              : ''
          }
          `
        )
        .replace(
          '#include <opaque_fragment>',
          /* glsl */ `
          // Pre-integrated Penner SSS / warm terminator wrap (replaces flat emissive hack)
          vec3 skinN = normalize(normal);
          vec3 skinV = normalize(vViewPosition);
          float skinRim = pow(1.0 - clamp(dot(skinN, skinV), 0.0, 1.0), 2.4);
          float curvSample = clamp(vSkinCurvature * uSkinScatterRadius, 0.0, 1.0);
          float lumaDiffuse = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));
          float termMask = smoothstep(0.02, 0.34, lumaDiffuse) * (1.0 - smoothstep(0.30, 0.88, lumaDiffuse));
          ${
            lut
              ? `
          vec3 lutRgb = texture2D(uPennerLut, vec2(clamp(lumaDiffuse * 0.95 + 0.05, 0.0, 1.0), curvSample)).rgb;
          outgoingLight += lutRgb * uSkinSssTint * diffuseColor.rgb * (0.28 * curvSample + 0.14 * termMask);
          `
              : `
          outgoingLight += uSkinSssTint * diffuseColor.rgb * termMask * (0.24 + 0.18 * curvSample);
          `
          }
          // Delicate rim scattering at grazing contours (ear/cheek/finger backlight glow)
          outgoingLight += uSkinSssTint * diffuseColor.rgb * skinRim * 0.14 * curvSample;
          #include <opaque_fragment>
          `
        );
    },
  };
}
