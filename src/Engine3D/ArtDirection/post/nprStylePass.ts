import * as THREE from 'three';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import type { StyleProfile } from '../../Core/contracts/styleProfile';

/**
 * Returns true iff a `StyleProfile` activates any screen-space NPR finishing effect.
 * Ensures zero extra post-pass cost on `expressive-cinematic-realism`, `photorealistic`,
 * `cinematic-realism`, `feature-animation`, `fantasy`, and `minimalist`.
 */
export function needsNprStylePass(style: StyleProfile): boolean {
  return (
    style.outline.mode === 'edge-post' ||
    style.npr.halftone > 0 ||
    style.npr.brushstroke > 0 ||
    style.npr.chromaticOffset > 0
  );
}

const NPR_STYLE_SHADER = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uResolution: { value: new THREE.Vector2(1920, 1080) },
    uEdgeWidthPx: { value: 0.0 },
    uEdgeLightFade: { value: 0.0 },
    uOutlineColor: { value: new THREE.Color('#111116') },
    uHalftone: { value: 0.0 },
    uBrushstroke: { value: 0.0 },
    uChromaticOffset: { value: 0.0 },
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
    uniform vec2 uResolution;
    uniform float uEdgeWidthPx;
    uniform float uEdgeLightFade;
    uniform vec3 uOutlineColor;
    uniform float uHalftone;
    uniform float uBrushstroke;
    uniform float uChromaticOffset;
    varying vec2 vUv;

    float luma(vec3 c) {
      return dot(c, vec3(0.2126, 0.7152, 0.0722));
    }

    // 4-quadrant Kuwahara painterly brushstroke filter (2x2 samples per quadrant)
    vec3 sampleKuwahara(vec2 uv, vec2 texel) {
      vec3 mean[4];
      vec3 sq[4];
      for (int q = 0; q < 4; q++) {
        mean[q] = vec3(0.0);
        sq[q] = vec3(0.0);
      }
      vec2 offsets[4];
      offsets[0] = vec2(-1.0, -1.0);
      offsets[1] = vec2(0.0, -1.0);
      offsets[2] = vec2(-1.0, 0.0);
      offsets[3] = vec2(0.0, 0.0);

      for (int q = 0; q < 4; q++) {
        vec2 base = offsets[q];
        for (int dy = 0; dy <= 1; dy++) {
          for (int dx = 0; dx <= 1; dx++) {
            vec2 o = (base + vec2(float(dx), float(dy))) * texel * 2.2;
            vec3 c = texture2D(tDiffuse, clamp(uv + o, 0.001, 0.999)).rgb;
            mean[q] += c;
            sq[q] += c * c;
          }
        }
        mean[q] *= 0.25;
        sq[q] *= 0.25;
      }

      float bestVar = 1e9;
      vec3 bestCol = mean[0];
      for (int q = 0; q < 4; q++) {
        vec3 varV = max(vec3(0.0), sq[q] - mean[q] * mean[q]);
        float v = varV.r + varV.g + varV.b;
        if (v < bestVar) {
          bestVar = v;
          bestCol = mean[q];
        }
      }
      return bestCol;
    }

    void main() {
      vec2 texel = 1.0 / max(uResolution, vec2(1.0));
      vec4 base = texture2D(tDiffuse, vUv);
      vec3 col = base.rgb;

      // 1. Optional Kuwahara painterly brushstroke pass
      if (uBrushstroke > 0.01) {
        vec3 brushed = sampleKuwahara(vUv, texel);
        col = mix(col, brushed, clamp(uBrushstroke, 0.0, 1.0) * 0.88);
      }

      // 2. Optional radial chromatic offset (comic / graphic edge separation)
      if (uChromaticOffset > 0.0001) {
        vec2 fromCenter = vUv - vec2(0.5);
        vec2 shift = fromCenter * uChromaticOffset * 3.0;
        float r = texture2D(tDiffuse, clamp(vUv + shift, 0.001, 0.999)).r;
        float b = texture2D(tDiffuse, clamp(vUv - shift, 0.001, 0.999)).b;
        col = vec3(mix(col.r, r, 0.85), col.g, mix(col.b, b, 0.85));
      }

      // 3. Optional rotated 45-degree halftone dot screen (graphic / comic)
      if (uHalftone > 0.01) {
        float lum = luma(col);
        vec2 px = vUv * uResolution;
        float ca = 0.70710678;
        vec2 rot = vec2(px.x * ca - px.y * ca, px.x * ca + px.y * ca) / 7.5;
        vec2 cell = fract(rot) - vec2(0.5);
        float d = length(cell);
        float shadowStrength = 1.0 - smoothstep(0.18, 0.82, lum);
        float radius = shadowStrength * 0.44 * uHalftone;
        float dotMask = smoothstep(radius + 0.06, radius - 0.06, d);
        col = mix(col, col * 0.34, dotMask * 0.72 * shadowStrength);
      }

      // 4. Dynamic light-faded 3x3 Sobel edge ink outline pass
      if (uEdgeWidthPx > 0.05) {
        vec2 stepUv = texel * max(0.5, uEdgeWidthPx);
        float tl = luma(texture2D(tDiffuse, clamp(vUv + vec2(-stepUv.x, stepUv.y), 0.001, 0.999)).rgb);
        float tc = luma(texture2D(tDiffuse, clamp(vUv + vec2(0.0, stepUv.y), 0.001, 0.999)).rgb);
        float tr = luma(texture2D(tDiffuse, clamp(vUv + vec2(stepUv.x, stepUv.y), 0.001, 0.999)).rgb);
        float ml = luma(texture2D(tDiffuse, clamp(vUv + vec2(-stepUv.x, 0.0), 0.001, 0.999)).rgb);
        float mr = luma(texture2D(tDiffuse, clamp(vUv + vec2(stepUv.x, 0.0), 0.001, 0.999)).rgb);
        float bl = luma(texture2D(tDiffuse, clamp(vUv + vec2(-stepUv.x, -stepUv.y), 0.001, 0.999)).rgb);
        float bc = luma(texture2D(tDiffuse, clamp(vUv + vec2(0.0, -stepUv.y), 0.001, 0.999)).rgb);
        float br = luma(texture2D(tDiffuse, clamp(vUv + vec2(stepUv.x, -stepUv.y), 0.001, 0.999)).rgb);

        float gx = -tl - 2.0 * ml - bl + tr + 2.0 * mr + br;
        float gy = -tl - 2.0 * tc - tr + bl + 2.0 * bc + br;
        float mag = sqrt(gx * gx + gy * gy);

        float centerLum = luma(base.rgb);
        float lightFade = 1.0 - clamp(uEdgeLightFade, 0.0, 1.0) * smoothstep(0.45, 0.9, centerLum);
        float edge = smoothstep(0.16, 0.42, mag) * lightFade;
        col = mix(col, uOutlineColor, edge * 0.88);
      }

      gl_FragColor = vec4(col, base.a);
    }
  `,
};

export function createNprStylePass(
  style: StyleProfile,
  width: number,
  height: number
): ShaderPass {
  const pass = new ShaderPass(NPR_STYLE_SHADER);
  updateNprStylePass(pass, style, width, height);
  return pass;
}

export function updateNprStylePass(
  pass: ShaderPass,
  style: StyleProfile,
  width: number,
  height: number
): void {
  const u = pass.uniforms;
  u.uResolution.value.set(Math.max(1, width), Math.max(1, height));
  u.uEdgeWidthPx.value = style.outline.mode === 'edge-post' ? style.outline.widthPx : 0;
  u.uEdgeLightFade.value = style.outline.lightFade;
  u.uOutlineColor.value.set(style.outline.color || '#111116');
  u.uHalftone.value = style.npr.halftone;
  u.uBrushstroke.value = style.npr.brushstroke;
  u.uChromaticOffset.value = style.npr.chromaticOffset;
}

/**
 * Split-screen multi-column NPR finishing pass (up to 6 columns in one WebGL2 context)
 * used by Benchmark D to compare distinct `StyleProfile`s side-by-side deterministically.
 */
export function createSplitScreenNprPass(
  styles: readonly StyleProfile[],
  width: number,
  height: number
): ShaderPass {
  const count = Math.max(1, Math.min(6, styles.length));
  const padded = Array.from({ length: 6 }, (_, i) => styles[Math.min(i, styles.length - 1)]);

  const shader = {
    uniforms: {
      tDiffuse: { value: null as THREE.Texture | null },
      uResolution: { value: new THREE.Vector2(Math.max(1, width), Math.max(1, height)) },
      uCount: { value: count },
      uEdgeWidth: {
        value: padded.map((s) => (s.outline.mode === 'edge-post' ? s.outline.widthPx : 0)),
      },
      uEdgeFade: { value: padded.map((s) => s.outline.lightFade) },
      uHalftone: { value: padded.map((s) => s.npr.halftone) },
      uBrushstroke: { value: padded.map((s) => s.npr.brushstroke) },
      uChromatic: { value: padded.map((s) => s.npr.chromaticOffset) },
      uOutlineColors: {
        value: padded.map((s) => new THREE.Color(s.outline.color || '#111116')),
      },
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
      uniform vec2 uResolution;
      uniform float uCount;
      uniform float uEdgeWidth[6];
      uniform float uEdgeFade[6];
      uniform float uHalftone[6];
      uniform float uBrushstroke[6];
      uniform float uChromatic[6];
      uniform vec3 uOutlineColors[6];
      varying vec2 vUv;

      float luma(vec3 c) {
        return dot(c, vec3(0.2126, 0.7152, 0.0722));
      }

      vec3 sampleKuwahara(vec2 uv, vec2 texel) {
        vec3 mean[4];
        vec3 sq[4];
        for (int q = 0; q < 4; q++) { mean[q] = vec3(0.0); sq[q] = vec3(0.0); }
        vec2 offs[4];
        offs[0] = vec2(-1.0, -1.0);
        offs[1] = vec2(0.0, -1.0);
        offs[2] = vec2(-1.0, 0.0);
        offs[3] = vec2(0.0, 0.0);
        for (int q = 0; q < 4; q++) {
          vec2 base = offs[q];
          for (int dy = 0; dy <= 1; dy++) {
            for (int dx = 0; dx <= 1; dx++) {
              vec3 c = texture2D(tDiffuse, clamp(uv + (base + vec2(float(dx), float(dy))) * texel * 4.2, 0.001, 0.999)).rgb;
              mean[q] += c;
              sq[q] += c * c;
            }
          }
          mean[q] *= 0.25;
          sq[q] *= 0.25;
        }
        float bestV = 1e9;
        vec3 bestC = mean[0];
        for (int q = 0; q < 4; q++) {
          vec3 vv = max(vec3(0.0), sq[q] - mean[q] * mean[q]);
          float v = vv.r + vv.g + vv.b;
          if (v < bestV) { bestV = v; bestC = mean[q]; }
        }
        return bestC;
      }

      void main() {
        vec2 texel = 1.0 / max(uResolution, vec2(1.0));
        vec4 base = texture2D(tDiffuse, vUv);
        vec3 col = base.rgb;

        float colF = clamp(floor(vUv.x * uCount), 0.0, uCount - 1.0);
        int idx = int(colF);

        float ew = 0.0; float ef = 0.0; float ht = 0.0; float bs = 0.0; float ch = 0.0;
        vec3 oc = vec3(0.07);
        for (int i = 0; i < 6; i++) {
          if (i == idx) {
            ew = uEdgeWidth[i];
            ef = uEdgeFade[i];
            ht = uHalftone[i];
            bs = uBrushstroke[i];
            ch = uChromatic[i];
            oc = uOutlineColors[i];
          }
        }

        if (bs > 0.01) {
          col = mix(col, sampleKuwahara(vUv, texel), clamp(bs, 0.0, 1.0));
        }
        if (ch > 0.0001) {
          float colCenter = (colF + 0.5) / uCount;
          vec2 shift = vec2((vUv.x - colCenter) * ch * 14.0, (vUv.y - 0.5) * ch * 5.0);
          float r = texture2D(tDiffuse, clamp(vUv + shift, 0.001, 0.999)).r;
          float b = texture2D(tDiffuse, clamp(vUv - shift, 0.001, 0.999)).b;
          col = vec3(mix(col.r, r, 0.85), col.g, mix(col.b, b, 0.85));
        }
        if (ht > 0.01) {
          float lum = luma(col);
          vec2 px = vUv * uResolution;
          float ca = 0.70710678;
          vec2 rot = vec2(px.x * ca - px.y * ca, px.x * ca + px.y * ca) / 7.5;
          float d = length(fract(rot) - vec2(0.5));
          float sh = 1.0 - smoothstep(0.16, 0.78, lum);
          float rad = sh * 0.4 * ht;
          float dotM = smoothstep(rad + 0.05, rad - 0.05, d);
          col = mix(col, col * 0.42, dotM * 0.75);
        }
        if (ew > 0.05) {
          vec2 s = texel * max(0.85, ew * 0.95);
          float tl = luma(texture2D(tDiffuse, clamp(vUv + vec2(-s.x, s.y), 0.001, 0.999)).rgb);
          float tc = luma(texture2D(tDiffuse, clamp(vUv + vec2(0.0, s.y), 0.001, 0.999)).rgb);
          float tr = luma(texture2D(tDiffuse, clamp(vUv + vec2(s.x, s.y), 0.001, 0.999)).rgb);
          float ml = luma(texture2D(tDiffuse, clamp(vUv + vec2(-s.x, 0.0), 0.001, 0.999)).rgb);
          float mr = luma(texture2D(tDiffuse, clamp(vUv + vec2(s.x, 0.0), 0.001, 0.999)).rgb);
          float bl = luma(texture2D(tDiffuse, clamp(vUv + vec2(-s.x, -s.y), 0.001, 0.999)).rgb);
          float bc = luma(texture2D(tDiffuse, clamp(vUv + vec2(0.0, -s.y), 0.001, 0.999)).rgb);
          float br = luma(texture2D(tDiffuse, clamp(vUv + vec2(s.x, -s.y), 0.001, 0.999)).rgb);
          float gx = -tl - 2.0 * ml - bl + tr + 2.0 * mr + br;
          float gy = -tl - 2.0 * tc - tr + bl + 2.0 * bc + br;
          float mag = sqrt(gx * gx + gy * gy);
          float lightFade = 1.0 - clamp(ef, 0.0, 1.0) * 0.6 * smoothstep(0.62, 0.96, luma(base.rgb));
          float edge = smoothstep(0.16, 0.42, mag) * lightFade;
          col = mix(col, oc, edge * 0.9);
        }

        // Crisp hairline divider lines between adjacent style columns
        float fracX = fract(vUv.x * uCount);
        float pxInCol = min(fracX, 1.0 - fracX) * (uResolution.x / uCount);
        if (vUv.x > texel.x * 2.0 && vUv.x < 1.0 - texel.x * 2.0 && pxInCol < 1.0) {
          col = vec3(0.14, 0.16, 0.2);
        }

        gl_FragColor = vec4(col, base.a);
      }
    `,
  };

  return new ShaderPass(shader);
}
