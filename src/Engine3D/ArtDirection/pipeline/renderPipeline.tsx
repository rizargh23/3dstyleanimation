import { useThree } from '@react-three/fiber';
import type React from 'react';
import { useEffect, useLayoutEffect, useMemo } from 'react';
import { useCurrentFrame } from 'remotion';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { CopyShader } from 'three/examples/jsm/shaders/CopyShader.js';
import { FXAAShader } from 'three/examples/jsm/shaders/FXAAShader.js';
import type { LightingProfile, LinearGradeConfig } from '../../Core/contracts/lighting';
import type { RenderPipelineConfig } from '../../Core/contracts/renderPipeline';
import type { StyleProfile } from '../../Core/contracts/styleProfile';
import type {
  QualityTierId,
  RenderMode,
  ToneMappingMode,
} from '../../Core/contracts/types';
import { resolveAdaptiveTier } from '../../Production/validation/renderBudget';
import { createProceduralIBL } from '../lighting/iblFactory';
import { resolveDirectionalLightRig } from '../lighting/shadowSystem';
import { resolveEffectiveGrade, resolveLightingProfile } from '../lightingProfiles';
import { createLinearGradePass, updateLinearGradePass } from '../post/linearGradePass';
import {
  createNprStylePass,
  needsNprStylePass,
  updateNprStylePass,
} from '../post/nprStylePass';
import { PhysicalDoFPass } from '../post/physicalDofPass';
import { resolveStyleProfile } from '../styleProfiles';
import { DeterministicGTAOPass } from './deterministicGtaoPass';

export function toneMappingModeToThree(mode: ToneMappingMode): THREE.ToneMapping {
  switch (mode) {
    case 'neutral':
      return THREE.NeutralToneMapping;
    case 'aces-filmic':
      return THREE.ACESFilmicToneMapping;
    default:
      return THREE.AgXToneMapping;
  }
}

export interface ResolveRenderPipelineOptions {
  tier?: QualityTierId;
  renderMode?: RenderMode;
  complexityScore?: number;
  styleProfile?: StyleProfile;
  lightingProfile?: LightingProfile;
  overrides?: Partial<RenderPipelineConfig>;
}

/**
 * Pure deterministic builder translating tier, preview/final mode, style, and lighting
 * into a canonical V6 `RenderPipelineConfig` matching Proposal §10.
 */
export function resolveRenderPipelineConfig(
  options: ResolveRenderPipelineOptions = {}
): RenderPipelineConfig {
  const tierInput = options.tier ?? 'high';
  const renderMode = options.renderMode ?? 'final';
  const tier =
    tierInput === 'adaptive' ? resolveAdaptiveTier(options.complexityScore ?? 30) : tierInput;
  const style = options.styleProfile ?? resolveStyleProfile();
  const lighting = options.lightingProfile ?? resolveLightingProfile();
  const effectiveGrade = resolveEffectiveGrade({
    styleProfile: style,
    lightingProfile: lighting,
  });

  const isPreview = renderMode === 'preview';

  let base: RenderPipelineConfig;
  if (tier === 'low') {
    base = {
      mode: 'v6-hdr',
      tier,
      renderMode,
      outputScale: isPreview ? 0.5 : 1.0,
      styleProfile: style.id,
      hdrBuffer: false,
      toneMapping: effectiveGrade.toneMapping ?? 'agx',
      exposure: 1.0,
      ibl: { enabled: true, source: 'room-environment', intensity: lighting.ibl.envIntensity, pmremResolution: 128 },
      antiAliasing: 'fxaa',
      ao: { enabled: false, technique: 'none', scale: 0.5, intensity: 0, radius: 0.4 },
      shadows: { technique: 'pcf-soft', mapSize: 512, cascades: 1, maxDistance: 24, softness: 0.35 },
      bloom: { enabled: false, threshold: 1.05, strength: 0, radius: 0.3 },
      dof: { enabled: false, focalLengthMm: 50, fStop: 4, sensorWidthMm: 36, focusDistance: 6, halfRes: true, maxBokehPx: 0 },
      motionBlur: { enabled: false, shutterAngleDeg: 180, maxSamples: 5 },
      volumetrics: { enabled: false, depthSoftFade: false, aerialPerspective: false },
      planarReflections: { enabled: false, scale: 0.5, blurLevels: 0 },
      gradingInCanvas: true,
      ssaaScale: 1,
    };
  } else if (tier === 'medium') {
    base = {
      mode: 'v6-hdr',
      tier,
      renderMode,
      outputScale: isPreview ? 0.65 : 1.0,
      styleProfile: style.id,
      hdrBuffer: true,
      toneMapping: effectiveGrade.toneMapping ?? 'agx',
      exposure: 1.0,
      ibl: { enabled: true, source: 'procedural-sky', intensity: lighting.ibl.envIntensity, pmremResolution: 128 },
      antiAliasing: 'smaa',
      ao: { enabled: false, technique: 'none', scale: 0.5, intensity: 0, radius: 0.4 },
      shadows: { technique: 'csm-pcf', mapSize: 1024, cascades: 2, maxDistance: 40, softness: 0.4 },
      bloom: { enabled: true, threshold: 1.35, strength: 0.22, radius: 0.42 },
      dof: { enabled: false, focalLengthMm: 50, fStop: 4, sensorWidthMm: 36, focusDistance: 6, halfRes: true, maxBokehPx: isPreview ? 8 : 12 },
      motionBlur: { enabled: false, shutterAngleDeg: 180, maxSamples: 5 },
      volumetrics: { enabled: false, depthSoftFade: false, aerialPerspective: true },
      planarReflections: { enabled: false, scale: 0.5, blurLevels: 0 },
      gradingInCanvas: true,
      ssaaScale: 1,
    };
  } else if (tier === 'ultra') {
    base = {
      mode: 'v6-hdr',
      tier,
      renderMode,
      outputScale: isPreview ? 0.75 : 1.0,
      styleProfile: style.id,
      hdrBuffer: true,
      toneMapping: effectiveGrade.toneMapping ?? 'agx',
      exposure: 1.0,
      ibl: { enabled: true, source: 'procedural-sky', intensity: lighting.ibl.envIntensity, pmremResolution: 256 },
      antiAliasing: 'msaa4+smaa',
      ao: { enabled: true, technique: 'deterministic-gtao', scale: isPreview ? 0.5 : 1.0, intensity: 0.72, radius: 0.45 },
      shadows: { technique: 'csm-pcss', mapSize: 2048, cascades: 3, maxDistance: 64, softness: lighting.keyLight.shadowSoftness },
      bloom: { enabled: true, threshold: 1.35, strength: 0.24, radius: 0.45 },
      dof: { enabled: false, focalLengthMm: 50, fStop: 2.8, sensorWidthMm: 36, focusDistance: 6, halfRes: isPreview, maxBokehPx: isPreview ? 8 : 20 },
      motionBlur: { enabled: false, shutterAngleDeg: 180, maxSamples: 9 },
      volumetrics: { enabled: true, depthSoftFade: true, aerialPerspective: true },
      planarReflections: { enabled: true, scale: isPreview ? 0.5 : 0.65, blurLevels: isPreview ? 2 : 3 },
      gradingInCanvas: true,
      ssaaScale: 1,
    };
  } else {
    // 'high' default
    base = {
      mode: 'v6-hdr',
      tier: 'high',
      renderMode,
      outputScale: isPreview ? 0.75 : 1.0,
      styleProfile: style.id,
      hdrBuffer: true,
      toneMapping: effectiveGrade.toneMapping ?? 'agx',
      exposure: 1.0,
      ibl: { enabled: true, source: 'procedural-sky', intensity: lighting.ibl.envIntensity, pmremResolution: 256 },
      antiAliasing: 'msaa4',
      ao: { enabled: true, technique: 'deterministic-gtao', scale: 0.5, intensity: 0.65, radius: 0.42 },
      shadows: { technique: 'csm-pcss', mapSize: 2048, cascades: 3, maxDistance: 52, softness: lighting.keyLight.shadowSoftness },
      bloom: { enabled: true, threshold: 1.35, strength: 0.22, radius: 0.42 },
      dof: { enabled: false, focalLengthMm: 50, fStop: 3.5, sensorWidthMm: 36, focusDistance: 6, halfRes: true, maxBokehPx: isPreview ? 8 : 14 },
      motionBlur: { enabled: false, shutterAngleDeg: 180, maxSamples: 9 },
      volumetrics: { enabled: true, depthSoftFade: true, aerialPerspective: true },
      planarReflections: { enabled: true, scale: 0.5, blurLevels: 2 },
      gradingInCanvas: true,
      ssaaScale: 1,
    };
  }

  return options.overrides ? { ...base, ...options.overrides } : base;
}

export interface RenderPipelineProps {
  config: RenderPipelineConfig;
  grade: LinearGradeConfig;
}

/**
 * Deterministic WebGL2 Linear HDR EffectComposer (`DL-01`, `DL-02`, `DL-09`, `DL-20`, `DL-21`):
 * - Renders scene into a dedicated MSAA `HalfFloatType` target, resolves cleanly via WebGL2
 *   `blitFramebuffer` into non-MSAA `EffectComposer` ping-pong targets (never clones `samples:4`).
 * - Runs `DeterministicGTAOPass` (seeded noise, transparent filter, `OUTPUT.Off` ambient composite).
 * - Runs `UnrealBloomPass` (HDR threshold >= 1.0) and `LinearGradePass` before `OutputPass`.
 * - Keeps `gl.toneMapping` synced to `config.toneMapping` so `OutputPass` applies it ONCE.
 * - Runs `AntialiasPass` (`SMAAPass` / `ShaderPass(FXAAShader)`) **AFTER** `OutputPass` on LDR `[0..1]`.
 * - Triggered strictly from `useLayoutEffect` keyed to `useCurrentFrame()` — ZERO `useFrame()`.
 */
export const RenderPipeline: React.FC<RenderPipelineProps> = ({ config, grade }) => {
  const { gl, scene, camera, size, set } = useThree();
  const frame = useCurrentFrame();

  const resources = useMemo(() => {
    const w = Math.max(1, Math.round(size.width));
    const h = Math.max(1, Math.round(size.height));
    const wantsMsaa = config.antiAliasing === 'msaa4' || config.antiAliasing === 'msaa4+smaa';
    const maxSamples = gl.capabilities.isWebGL2 ? gl.capabilities.maxSamples : 0;
    const actualSamples = wantsMsaa && maxSamples >= 4 ? Math.min(4, maxSamples) : 0;

    // Dedicated MSAA scene RT (resolved into non-MSAA composer.readBuffer before post-passes!)
    const sceneMsaaTarget = new THREE.WebGLRenderTarget(w, h, {
      type: config.hdrBuffer ? THREE.HalfFloatType : THREE.UnsignedByteType,
      format: THREE.RGBAFormat,
      depthBuffer: true,
      samples: actualSamples,
    });

    // Non-MSAA ping-pong RT passed to EffectComposer (`EffectComposer.js` clones this for RT2!)
    const composerTarget = new THREE.WebGLRenderTarget(w, h, {
      type: config.hdrBuffer ? THREE.HalfFloatType : THREE.UnsignedByteType,
      format: THREE.RGBAFormat,
      depthBuffer: true,
      samples: 0,
    });

    const composer = new EffectComposer(gl, composerTarget);
    composer.setPixelRatio(1);
    composer.setSize(w, h);

    // Ensure composer ping-pong passes start from `readBuffer` (resolved scene)
    const copyPass = new ShaderPass(CopyShader);
    copyPass.enabled = false;

    let gtaoPass: DeterministicGTAOPass | null = null;
    if (config.ao.enabled && config.ao.technique === 'deterministic-gtao') {
      const aoW = Math.max(1, Math.round(w * config.ao.scale));
      const aoH = Math.max(1, Math.round(h * config.ao.scale));
      gtaoPass = new DeterministicGTAOPass(scene, camera, aoW, aoH, config.ao.intensity);
      gtaoPass.updateGtaoMaterial({ radius: config.ao.radius });
      composer.addPass(gtaoPass);
    }

    let dofPass: PhysicalDoFPass | null = null;
    if (config.dof.enabled && config.dof.maxBokehPx > 0) {
      dofPass = new PhysicalDoFPass({
        scene,
        camera,
        width: w,
        height: h,
        dof: {
          enabled: true,
          focalLengthMm: 50,
          fStop: 3.5,
          sensorWidthMm: 36,
          focusDistance: 6,
          halfRes: config.dof.halfRes,
          maxBokehPx: config.dof.maxBokehPx,
        },
      });
      composer.addPass(dofPass);
    }

    let bloomPass: UnrealBloomPass | null = null;
    if (config.bloom.enabled) {
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(w, h),
        config.bloom.strength,
        config.bloom.radius,
        config.bloom.threshold
      );
      composer.addPass(bloomPass);
    }

    let gradePass: ShaderPass | null = null;
    if (config.gradingInCanvas) {
      gradePass = createLinearGradePass({
        exposureStops: 0,
        kelvinTemp: 6500,
        tintMagentaGreen: 0,
        lift: [0, 0, 0],
        gamma: [1, 1, 1],
        gain: [1, 1, 1],
        contrast: 1,
        saturation: 1,
        vignetteStrength: 0,
        grainIntensity: 0,
      });
      composer.addPass(gradePass);
    }

    const activeStyle = resolveStyleProfile(config.styleProfile);
    const hasNpr = needsNprStylePass(activeStyle);
    const wantsSmaa =
      config.antiAliasing === 'smaa' ||
      config.antiAliasing === 'msaa4+smaa' ||
      (config.antiAliasing === 'msaa4' && actualSamples === 0);
    const wantsFxaa = config.antiAliasing === 'fxaa';
    const hasPostAA = wantsSmaa || wantsFxaa;

    const outputPass = new OutputPass();
    outputPass.renderToScreen = !hasNpr && !hasPostAA;
    composer.addPass(outputPass);

    let nprPass: ShaderPass | null = null;
    if (hasNpr) {
      nprPass = createNprStylePass(activeStyle, w, h);
      nprPass.renderToScreen = !hasPostAA;
      composer.addPass(nprPass);
    }

    let aaPass: SMAAPass | ShaderPass | null = null;
    if (wantsSmaa) {
      aaPass = new SMAAPass(w, h);
      aaPass.renderToScreen = true;
      composer.addPass(aaPass);
    } else if (wantsFxaa) {
      const fxaa = new ShaderPass(FXAAShader);
      fxaa.uniforms.resolution.value.set(1 / w, 1 / h);
      fxaa.renderToScreen = true;
      aaPass = fxaa;
      composer.addPass(fxaa);
    }

    return {
      w,
      h,
      actualSamples,
      sceneMsaaTarget,
      composerTarget,
      composer,
      copyPass,
      gtaoPass,
      dofPass,
      bloomPass,
      gradePass,
      outputPass,
      nprPass,
      aaPass,
    };
  }, [
    gl,
    scene,
    camera,
    size.width,
    size.height,
    config.styleProfile,
    config.hdrBuffer,
    config.antiAliasing,
    config.ao.enabled,
    config.ao.technique,
    config.ao.scale,
    config.ao.radius,
    config.ao.intensity,
    config.dof.enabled,
    config.dof.maxBokehPx,
    config.dof.halfRes,
    config.bloom.enabled,
    config.bloom.strength,
    config.bloom.radius,
    config.bloom.threshold,
    config.gradingInCanvas,
  ]);

  useEffect(() => {
    return () => {
      resources.gtaoPass?.dispose();
      resources.dofPass?.dispose();
      resources.bloomPass?.dispose();
      resources.gradePass?.dispose();
      resources.outputPass.dispose();
      resources.nprPass?.material.dispose();
      resources.nprPass?.dispose();
      resources.aaPass?.dispose();
      resources.copyPass.dispose();
      resources.composer.dispose();
      resources.sceneMsaaTarget.dispose();
      resources.composerTarget.dispose();
    };
  }, [resources]);

  useLayoutEffect(() => {
    // Prevent R3F from performing a second default render pass over our composer output
    set({ frameloop: 'never' });
    gl.toneMapping = toneMappingModeToThree(config.toneMapping);
    gl.toneMappingExposure = config.exposure;
    gl.outputColorSpace = THREE.SRGBColorSpace;
  }, [gl, set, config.toneMapping, config.exposure]);

  // Runs strictly AFTER @remotion/three's ManualFrameRenderer effect (first sibling child),
  // guaranteeing GTAO -> PhysicalDoF -> Bloom -> LinearGrade -> OutputPass -> NPR -> LDR AA
  // is the final image painted to the canvas before Remotion captures the frame.
  useEffect(() => {
    gl.toneMapping = toneMappingModeToThree(config.toneMapping);
    gl.toneMappingExposure = config.exposure;
    gl.outputColorSpace = THREE.SRGBColorSpace;

    if (resources.gradePass) {
      updateLinearGradePass(resources.gradePass, grade);
    }
    if (resources.gtaoPass) {
      resources.gtaoPass.aoIntensity = config.ao.intensity;
    }
    if (resources.dofPass) {
      resources.dofPass.updateConfig(config.dof, camera);
    }
    if (resources.nprPass) {
      updateNprStylePass(
        resources.nprPass,
        resolveStyleProfile(config.styleProfile),
        resources.w,
        resources.h
      );
    }

    const { w, h, sceneMsaaTarget, composer, actualSamples } = resources;

    // 1. Render scene into dedicated RT (MSAA if supported, else direct into composer.readBuffer)
    if (actualSamples > 0) {
      gl.setRenderTarget(sceneMsaaTarget);
      gl.clear();
      gl.render(scene, camera);

      // Explicit WebGL2 MSAA resolve blit into non-MSAA composer.readBuffer (`DL-20`)
      const webgl = gl.getContext() as WebGL2RenderingContext;
      const props = gl.properties as unknown as {
        get(obj: unknown): { __webglFramebuffer?: WebGLFramebuffer };
      };
      const srcFb = props.get(sceneMsaaTarget).__webglFramebuffer;
      const dstFb = props.get(composer.readBuffer).__webglFramebuffer;
      if (srcFb && dstFb && typeof webgl.blitFramebuffer === 'function') {
        webgl.bindFramebuffer(webgl.READ_FRAMEBUFFER, srcFb);
        webgl.bindFramebuffer(webgl.DRAW_FRAMEBUFFER, dstFb);
        webgl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, webgl.COLOR_BUFFER_BIT, webgl.NEAREST);
        webgl.bindFramebuffer(webgl.READ_FRAMEBUFFER, null);
        webgl.bindFramebuffer(webgl.DRAW_FRAMEBUFFER, null);
      } else {
        gl.setRenderTarget(composer.readBuffer);
        gl.clear();
        gl.render(scene, camera);
      }
    } else {
      gl.setRenderTarget(composer.readBuffer);
      gl.clear();
      gl.render(scene, camera);
    }

    gl.setRenderTarget(null);
    // 2. Run post-processing passes deterministically (GTAO -> DoF -> Bloom -> LinearGrade -> Output -> NPR -> LDR AA)
    composer.render(0);
    // Explicitly tie execution to Remotion frame counter
    void frame;
  }, [gl, scene, camera, frame, resources, config.styleProfile, config.toneMapping, config.exposure, config.ao.intensity, config.dof, grade]);

  return null;
};

export interface V6LightingRigProps {
  lightingProfileId?: string;
  styleProfileId?: string;
  tier?: QualityTierId;
  renderMode?: RenderMode;
  fogEnabled?: boolean;
  fogDensityScale?: number;
  gradeOverride?: Partial<LinearGradeConfig>;
  dofOverride?: Partial<RenderPipelineConfig['dof']>;
  children?: React.ReactNode;
}

/**
 * Universal V6 Lighting Rig pairing procedural HDR `PMREM` IBL, motivated key/fill/rim
 * directional lights (`keyToFillStops`), exponential sky fog, and the linear HDR `RenderPipeline`.
 */
export const V6LightingRig: React.FC<V6LightingRigProps> = ({
  lightingProfileId = 'golden-hour',
  styleProfileId = 'expressive-cinematic-realism',
  tier = 'high',
  renderMode = 'final',
  fogEnabled = true,
  fogDensityScale = 0.35,
  gradeOverride,
  dofOverride,
  children,
}) => {
  const { gl, scene } = useThree();
  const lightingProfile = resolveLightingProfile(lightingProfileId);
  const styleProfile = resolveStyleProfile(styleProfileId);
  const effectiveGrade = useMemo(
    () =>
      resolveEffectiveGrade({
        styleProfile,
        lightingProfile,
        shotOverride: gradeOverride,
      }),
    [styleProfile, lightingProfile, gradeOverride]
  );

  const pipelineConfig = useMemo(() => {
    const base = resolveRenderPipelineConfig({
      tier,
      renderMode,
      styleProfile,
      lightingProfile,
    });
    return dofOverride
      ? {
          ...base,
          dof: { ...base.dof, ...dofOverride },
        }
      : base;
  }, [tier, renderMode, styleProfile, lightingProfile, dofOverride]);

  const rig = useMemo(() => resolveDirectionalLightRig(lightingProfile), [lightingProfile]);

  // Procedural sky dome matching the LightingProfile horizon/zenith/sun
  const skyDomeMat = useMemo(() => {
    const dir = new THREE.Vector3(...rig.key.position).normalize();
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uZenith: { value: new THREE.Color(lightingProfile.ibl.skyZenith) },
        uHorizon: { value: new THREE.Color(lightingProfile.ibl.skyHorizon) },
        uGround: { value: new THREE.Color(lightingProfile.ibl.groundBounce) },
        uSunDir: { value: dir },
      },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uZenith;
        uniform vec3 uHorizon;
        uniform vec3 uGround;
        uniform vec3 uSunDir;
        varying vec3 vDir;
        void main() {
          vec3 d = normalize(vDir);
          vec3 col = d.y >= 0.0
            ? mix(uHorizon, uZenith, pow(clamp(d.y, 0.0, 1.0), 0.55))
            : mix(uHorizon, uGround, pow(clamp(-d.y, 0.0, 1.0), 0.45));
          float sunDot = max(dot(d, normalize(uSunDir)), 0.0);
          col += vec3(1.0, 0.92, 0.78) * (pow(sunDot, 180.0) * 3.5 + pow(sunDot, 10.0) * 0.45);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }, [lightingProfile.ibl.skyZenith, lightingProfile.ibl.skyHorizon, lightingProfile.ibl.groundBounce, rig.key.position]);

  useEffect(() => {
    return () => {
      skyDomeMat.dispose();
    };
  }, [skyDomeMat]);

  useLayoutEffect(() => {
    if (!pipelineConfig.ibl.enabled) return;
    const rt = createProceduralIBL(gl, lightingProfile, {
      source: pipelineConfig.ibl.source,
      pmremResolution: pipelineConfig.ibl.pmremResolution,
    });
    scene.environment = rt.texture;
    scene.environmentIntensity = pipelineConfig.ibl.intensity * 0.55;
  }, [gl, scene, lightingProfile, pipelineConfig.ibl.enabled, pipelineConfig.ibl.source, pipelineConfig.ibl.pmremResolution, pipelineConfig.ibl.intensity]);

  const shadowSize = Math.min(2048, pipelineConfig.shadows.mapSize);

  return (
    <>
      <color attach="background" args={[lightingProfile.ibl.skyHorizon]} />
      {fogEnabled && lightingProfile.atmosphere.fogDensity * fogDensityScale > 0 ? (
        <fogExp2
          attach="fog"
          args={[
            lightingProfile.atmosphere.fogColor,
            lightingProfile.atmosphere.fogDensity * fogDensityScale,
          ]}
        />
      ) : null}
      <mesh renderOrder={-10} userData={{ excludeFromAO: true }} material={skyDomeMat}>
        <sphereGeometry args={[70, 32, 16]} />
      </mesh>
      <hemisphereLight
        color={new THREE.Color().setRGB(rig.hemiSky[0], rig.hemiSky[1], rig.hemiSky[2])}
        groundColor={new THREE.Color().setRGB(rig.hemiGround[0], rig.hemiGround[1], rig.hemiGround[2])}
        intensity={rig.hemiIntensity}
      />
      <directionalLight
        color={new THREE.Color().setRGB(rig.key.color[0], rig.key.color[1], rig.key.color[2])}
        intensity={rig.key.intensity}
        position={rig.key.position}
        castShadow
        shadow-mapSize-width={shadowSize}
        shadow-mapSize-height={shadowSize}
        shadow-camera-near={1}
        shadow-camera-far={48}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />
      <directionalLight
        color={new THREE.Color().setRGB(rig.fill.color[0], rig.fill.color[1], rig.fill.color[2])}
        intensity={rig.fill.intensity}
        position={rig.fill.position}
      />
      <directionalLight
        color={new THREE.Color().setRGB(rig.rim.color[0], rig.rim.color[1], rig.rim.color[2])}
        intensity={rig.rim.intensity}
        position={rig.rim.position}
      />
      {children}
      <RenderPipeline config={pipelineConfig} grade={effectiveGrade} />
    </>
  );
};
