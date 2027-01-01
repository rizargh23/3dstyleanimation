import * as THREE from 'three';
import { FullScreenQuad, Pass } from 'three/examples/jsm/postprocessing/Pass.js';
import type { RenderPipelineConfig } from '../../Core/contracts/renderPipeline';

export interface PhysicalDoFPassOptions {
  scene: THREE.Scene;
  camera: THREE.Camera;
  width: number;
  height: number;
  dof: RenderPipelineConfig['dof'];
  anamorphicSqueeze?: number;
}

/**
 * Deterministic Physical Thin-Lens Circle-of-Confusion (CoC) Depth-of-Field Pass.
 * - Owns its own non-MSAA `depthTarget` (`DepthTexture`) + `MeshDepthMaterial` override pass
 *   so it works cleanly alongside the MSAA `HalfFloatType` scene resolve without WebGL2 depth blit issues.
 * - Runs a 16-tap deterministic Vogel golden-angle spiral gather in linear HDR before Bloom/Grading/OutputPass.
 * - Prevents sharp foreground pixels from bleeding into background blur and clamps extreme HDR fireflies.
 */
export class PhysicalDoFPass extends Pass {
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.Camera;
  private readonly depthTarget: THREE.WebGLRenderTarget;
  private readonly depthOverrideMat: THREE.MeshDepthMaterial;
  private readonly dofMaterial: THREE.ShaderMaterial;
  private readonly fsQuad: FullScreenQuad;
  private readonly visCache = new Map<THREE.Object3D, boolean>();

  constructor(options: PhysicalDoFPassOptions) {
    super();
    this.scene = options.scene;
    this.camera = options.camera;
    this.needsSwap = true;

    const scale = options.dof.halfRes ? 0.5 : 1.0;
    const dw = Math.max(1, Math.round(options.width * scale));
    const dh = Math.max(1, Math.round(options.height * scale));

    const depthTexture = new THREE.DepthTexture(dw, dh, THREE.FloatType);
    depthTexture.minFilter = THREE.NearestFilter;
    depthTexture.magFilter = THREE.NearestFilter;

    this.depthTarget = new THREE.WebGLRenderTarget(dw, dh, {
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      depthBuffer: true,
      stencilBuffer: false,
      depthTexture,
    });

    this.depthOverrideMat = new THREE.MeshDepthMaterial({
      depthPacking: THREE.BasicDepthPacking,
      side: THREE.FrontSide,
    });

    const persp = options.camera as THREE.PerspectiveCamera;
    this.dofMaterial = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: null },
        tDepth: { value: depthTexture },
        uResolution: { value: new THREE.Vector2(options.width, options.height) },
        uNear: { value: persp.near ?? 0.1 },
        uFar: { value: persp.far ?? 100 },
        uFocalLengthM: { value: Math.max(0.004, options.dof.focalLengthMm * 0.001) },
        uFStop: { value: Math.max(0.7, options.dof.fStop) },
        uFocusDistanceM: { value: Math.max(0.2, options.dof.focusDistance) },
        uSensorWidthM: { value: Math.max(0.008, options.dof.sensorWidthMm * 0.001) },
        uMaxBokehPx: { value: Math.max(0, options.dof.maxBokehPx) },
        uAnamorphicSqueeze: { value: Math.max(1, options.anamorphicSqueeze ?? 1) },
        uEnabled: { value: options.dof.enabled ? 1 : 0 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        #include <packing>

        uniform sampler2D tDiffuse;
        uniform sampler2D tDepth;
        uniform vec2 uResolution;
        uniform float uNear;
        uniform float uFar;
        uniform float uFocalLengthM;
        uniform float uFStop;
        uniform float uFocusDistanceM;
        uniform float uSensorWidthM;
        uniform float uMaxBokehPx;
        uniform float uAnamorphicSqueeze;
        uniform float uEnabled;
        varying vec2 vUv;

        float linearizeDepth(float rawDepth) {
          float viewZ = perspectiveDepthToViewZ(rawDepth, uNear, uFar);
          return max(0.05, -viewZ);
        }

        float signedCoCPx(float depthM) {
          float f = uFocalLengthM;
          float s1 = max(f + 0.02, uFocusDistanceM);
          float cocSensorM = ((f * f) / (uFStop * (s1 - f))) * ((depthM - s1) / depthM);
          float rawPx = 0.5 * uResolution.x * (cocSensorM / uSensorWidthM);
          return clamp(rawPx, -uMaxBokehPx, uMaxBokehPx);
        }

        void main() {
          vec4 centerColor = texture2D(tDiffuse, vUv);
          if (uEnabled < 0.5 || uMaxBokehPx < 0.35) {
            gl_FragColor = centerColor;
            return;
          }

          float centerRawDepth = texture2D(tDepth, vUv).r;
          float centerDepth = centerRawDepth >= 0.9999 ? uFar : linearizeDepth(centerRawDepth);
          float centerCoc = signedCoCPx(centerDepth);
          float absCenterCoc = abs(centerCoc);

          if (absCenterCoc < 0.35) {
            gl_FragColor = centerColor;
            return;
          }

          vec2 texel = 1.0 / max(uResolution, vec2(1.0));
          // Vertical stretch for anamorphic oval bokeh
          vec2 aspectBokeh = vec2(1.0 / max(1.0, uAnamorphicSqueeze), 1.0);

          vec3 accum = min(centerColor.rgb, vec3(12.0));
          float totalWeight = 1.0;

          const float GOLDEN_ANGLE = 2.39996323;
          const int TAPS = 16;

          for (int i = 1; i <= TAPS; i++) {
            float fi = float(i);
            float rNorm = sqrt(fi / float(TAPS));
            float theta = fi * GOLDEN_ANGLE;
            vec2 offsetPx = vec2(cos(theta), sin(theta)) * (rNorm * absCenterCoc) * aspectBokeh;
            vec2 sampleUv = clamp(vUv + offsetPx * texel, vec2(0.001), vec2(0.999));

            float tapRawDepth = texture2D(tDepth, sampleUv).r;
            float tapDepth = tapRawDepth >= 0.9999 ? uFar : linearizeDepth(tapRawDepth);
            float tapCoc = signedCoCPx(tapDepth);

            // Prevent sharp foreground silhouettes from bleeding behind onto blurred backgrounds
            float sampleWeight = 1.0;
            if (tapDepth < centerDepth - 0.15 && abs(tapCoc) < 0.5) {
              sampleWeight = 0.08;
            }
            // Reject background samples sharply behind a blurred foreground edge
            if (centerCoc < 0.0 && tapDepth > centerDepth + 0.3 && tapCoc > 0.0) {
              sampleWeight *= 0.35;
            }

            vec3 tapRgb = min(texture2D(tDiffuse, sampleUv).rgb, vec3(12.0));
            accum += tapRgb * sampleWeight;
            totalWeight += sampleWeight;
          }

          gl_FragColor = vec4(accum / max(totalWeight, 1e-4), centerColor.a);
        }
      `,
      depthTest: false,
      depthWrite: false,
      blending: THREE.NoBlending,
    });

    this.fsQuad = new FullScreenQuad(this.dofMaterial);
  }

  public updateConfig(dof: RenderPipelineConfig['dof'], camera: THREE.Camera): void {
    const persp = camera as THREE.PerspectiveCamera;
    const u = this.dofMaterial.uniforms;
    u.uNear.value = persp.near ?? 0.1;
    u.uFar.value = persp.far ?? 100;
    u.uFocalLengthM.value = Math.max(0.004, dof.focalLengthMm * 0.001);
    u.uFStop.value = Math.max(0.7, dof.fStop);
    u.uFocusDistanceM.value = Math.max(0.2, dof.focusDistance);
    u.uSensorWidthM.value = Math.max(0.008, dof.sensorWidthMm * 0.001);
    u.uMaxBokehPx.value = Math.max(0, dof.maxBokehPx);
    u.uEnabled.value = dof.enabled && dof.maxBokehPx > 0 ? 1 : 0;
  }

  public override setSize(width: number, height: number): void {
    this.dofMaterial.uniforms.uResolution.value.set(width, height);
  }

  private hideNonDepthObjects(): void {
    this.visCache.clear();
    this.scene.traverse((obj) => {
      this.visCache.set(obj, obj.visible);
      if (!obj.visible) return;
      const isPtsOrLine = (obj as THREE.Points).isPoints || (obj as THREE.Line).isLine;
      const isExcluded = obj.renderOrder < 0 || obj.userData?.excludeFromDoF === true;
      let isTransparent = false;
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh && mesh.material) {
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        isTransparent = mats.some((m) => Boolean(m.transparent || !m.depthWrite));
      }
      if (isPtsOrLine || isExcluded || isTransparent) {
        obj.visible = false;
      }
    });
  }

  private restoreObjects(): void {
    this.scene.traverse((obj) => {
      const prev = this.visCache.get(obj);
      if (prev !== undefined) obj.visible = prev;
    });
    this.visCache.clear();
  }

  public override render(
    renderer: THREE.WebGLRenderer,
    writeBuffer: THREE.WebGLRenderTarget,
    readBuffer: THREE.WebGLRenderTarget
  ): void {
    if (this.dofMaterial.uniforms.uEnabled.value < 0.5) {
      return;
    }

    const prevTarget = renderer.getRenderTarget();
    const prevOverride = this.scene.overrideMaterial;
    const prevClearColor = renderer.getClearColor(new THREE.Color());
    const prevClearAlpha = renderer.getClearAlpha();

    // 1. Render opaque scene depth into dedicated non-MSAA DepthTexture
    this.hideNonDepthObjects();
    this.scene.overrideMaterial = this.depthOverrideMat;
    renderer.setRenderTarget(this.depthTarget);
    renderer.setClearColor(0xffffff, 1);
    renderer.clear(true, true, false);
    renderer.render(this.scene, this.camera);
    this.scene.overrideMaterial = prevOverride;
    this.restoreObjects();

    // 2. Gather deterministic 16-tap Vogel thin-lens bokeh
    renderer.setClearColor(prevClearColor, prevClearAlpha);
    this.dofMaterial.uniforms.tDiffuse.value = readBuffer.texture;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.fsQuad.render(renderer);
    renderer.setRenderTarget(prevTarget);
  }

  public override dispose(): void {
    this.depthTarget.depthTexture?.dispose();
    this.depthTarget.dispose();
    this.depthOverrideMat.dispose();
    this.dofMaterial.dispose();
    this.fsQuad.dispose();
  }
}
