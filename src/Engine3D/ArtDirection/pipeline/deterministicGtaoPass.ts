import * as THREE from 'three';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { createRng } from '../../../engine/core/prng';

const GTAO_NOISE_SEED = 0x5eed67a0;

/**
 * Deterministic HDR-safe GTAO Pass fixing all 4 verified `three@0.174.0` defects (`DL-09`):
 * 1. Overrides `generateNoise()` to use deterministic seeded PRNG instead of `new SimplexNoise()` (`Math.random()` ×256/worker).
 * 2. Overrides `overrideVisibility()` to hide transparent meshes, `depthWrite === false`, sky domes (`renderOrder < 0`), and `userData.excludeFromAO`.
 * 3. Always owns its internal normal/depth render targets (never calls `setGBuffer()` with undefined `normalRenderTarget`).
 * 4. Runs `GTAOPass.OUTPUT.Off` and applies an HDR-safe ambient-only composite shader that protects sky pixels, emissives, and bright direct sunlight.
 */
export class DeterministicGTAOPass extends GTAOPass {
  public aoIntensity = 0.72;
  private readonly aoCompositeMaterial: THREE.ShaderMaterial;
  private readonly aoVisibilityCache = new Map<THREE.Object3D, boolean>();

  constructor(
    scene: THREE.Scene,
    camera: THREE.Camera,
    width: number,
    height: number,
    aoIntensity = 0.72
  ) {
    // Do NOT pass external depthTexture/normalTexture (avoids normalRenderTarget === undefined crash at GTAOPass.js L154/L208/L495)
    super(scene, camera, width, height);
    this.aoIntensity = aoIntensity;
    this.output = GTAOPass.OUTPUT.Off;
    this.needsSwap = true;

    this.aoCompositeMaterial = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: null },
        tAO: { value: null },
        tDepth: { value: null },
        uAoIntensity: { value: aoIntensity },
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
        uniform sampler2D tAO;
        uniform sampler2D tDepth;
        uniform float uAoIntensity;
        varying vec2 vUv;

        void main() {
          vec4 hdr = texture2D(tDiffuse, vUv);
          float depth = texture2D(tDepth, vUv).r;
          // Leave sky / far background untouched
          if (depth >= 0.9999) {
            gl_FragColor = hdr;
            return;
          }
          float ao = clamp(texture2D(tAO, vUv).r, 0.0, 1.0);
          float luma = dot(hdr.rgb, vec3(0.2126, 0.7152, 0.0722));
          // Protect bright direct sunlight, speculars, and HDR emissives from being crushed
          float directProtect = smoothstep(0.55, 1.85, luma);
          float effectiveAo = mix(1.0, ao, clamp(uAoIntensity, 0.0, 1.0) * (1.0 - directProtect * 0.85));
          gl_FragColor = vec4(hdr.rgb * effectiveAo, hdr.a);
        }
      `,
      depthTest: false,
      depthWrite: false,
      blending: THREE.NoBlending,
    });
  }

  /**
   * Byte-for-byte deterministic noise texture generator (zero `Math.random()`).
   */
  public override generateNoise(size = 64): THREE.DataTexture {
    const rng = createRng(GTAO_NOISE_SEED);
    const arraySize = size * size * 4;
    const data = new Uint8Array(arraySize);
    for (let i = 0; i < arraySize; i++) {
      data[i] = Math.floor(rng() * 256);
    }
    const noiseTexture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
    noiseTexture.wrapS = THREE.RepeatWrapping;
    noiseTexture.wrapT = THREE.RepeatWrapping;
    noiseTexture.needsUpdate = true;
    return noiseTexture;
  }

  public override overrideVisibility(): void {
    const cache = this.aoVisibilityCache;
    cache.clear();

    this.scene.traverse((object) => {
      cache.set(object, object.visible);
      if (!object.visible) return;

      const isPointsOrLine =
        (object as THREE.Points).isPoints || (object as THREE.Line).isLine;
      const isSkyOrExcluded = object.renderOrder < 0 || object.userData?.excludeFromAO === true;

      let isTransparentOrNoDepth = false;
      const mesh = object as THREE.Mesh;
      if (mesh.isMesh && mesh.material) {
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        isTransparentOrNoDepth = mats.some((m) => Boolean(m.transparent || !m.depthWrite));
      }

      if (isPointsOrLine || isSkyOrExcluded || isTransparentOrNoDepth) {
        object.visible = false;
      }
    });
  }

  public override restoreVisibility(): void {
    const cache = this.aoVisibilityCache;
    this.scene.traverse((object) => {
      const prev = cache.get(object);
      if (prev !== undefined) {
        object.visible = prev;
      }
    });
    cache.clear();
  }

  public override render(
    renderer: THREE.WebGLRenderer,
    writeBuffer: THREE.WebGLRenderTarget,
    readBuffer: THREE.WebGLRenderTarget
  ): void {
    const prevOutput = this.output;
    this.output = GTAOPass.OUTPUT.Off;
    super.render(renderer, writeBuffer, readBuffer, 0, false);
    this.output = prevOutput;

    const internalNormalRt = (this as unknown as { normalRenderTarget?: THREE.WebGLRenderTarget })
      .normalRenderTarget;
    this.aoCompositeMaterial.uniforms.tDiffuse.value = readBuffer.texture;
    this.aoCompositeMaterial.uniforms.tAO.value = this.pdRenderTarget.texture;
    this.aoCompositeMaterial.uniforms.tDepth.value = internalNormalRt?.depthTexture ?? null;
    this.aoCompositeMaterial.uniforms.uAoIntensity.value = this.aoIntensity;

    const prevTarget = renderer.getRenderTarget();
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.fsQuad.material = this.aoCompositeMaterial;
    this.fsQuad.render(renderer);
    renderer.setRenderTarget(prevTarget);
  }

  public override dispose(): void {
    this.aoCompositeMaterial.dispose();
    const internalNormalRt = (this as unknown as { normalRenderTarget?: THREE.WebGLRenderTarget })
      .normalRenderTarget;
    if (internalNormalRt) {
      super.dispose();
    } else {
      this.gtaoNoiseTexture?.dispose();
      this.pdNoiseTexture?.dispose();
      this.gtaoRenderTarget?.dispose();
      this.pdRenderTarget?.dispose();
      this.fsQuad?.dispose();
    }
  }
}
