import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import type React from 'react';
import { useEffect, useLayoutEffect, useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import {
  createPresetMaterialProfile,
  createV6Material,
} from '../../ArtDirection/materials/materialFactory';
import { createProceduralIBL } from '../../ArtDirection/lighting/iblFactory';
import { resolveDirectionalLightRig } from '../../ArtDirection/lighting/shadowSystem';
import { resolveLightingProfile } from '../../ArtDirection/lightingProfiles';
import { createSplitScreenNprPass } from '../../ArtDirection/post/nprStylePass';
import { resolveStyleProfile } from '../../ArtDirection/styleProfiles';
import { resolveAnatomyV6 } from '../../Characters/anatomyV6';
import { evaluateEmotionalPerformance } from '../../Characters/facial/emotionalPerformance';
import { HeadV6 } from '../../Characters/facial/HeadV6';
import type { StyleProfile } from '../../Core/contracts/styleProfile';

const SHOWCASE_STYLE_IDS = [
  'expressive-cinematic-realism',
  'stylized-realism',
  'anime-cinematic',
  'painterly',
  'graphic-comic',
] as const;

const COLUMN_META: ReadonlyArray<{ title: string; subtitle: string }> = [
  { title: 'ECR (Default)', subtitle: 'PBR · Penner SSS · No Ink' },
  { title: 'Stylized Realism', subtitle: 'Soft Wrap · Subtle Brush' },
  { title: 'Anime Cinematic', subtitle: '3-Band Cel · Light-Fade Ink' },
  { title: 'Painterly', subtitle: 'Kuwahara Brush · Warm Ink' },
  { title: 'Graphic / Comic', subtitle: '2-Band Cel · Halftone · Ink' },
];

const CameraAim: React.FC<{ pos: [number, number, number]; target: [number, number, number] }> = ({
  pos,
  target,
}) => {
  const { camera } = useThree();
  useLayoutEffect(() => {
    camera.position.set(pos[0], pos[1], pos[2]);
    camera.lookAt(target[0], target[1], target[2]);
    camera.updateMatrixWorld(true);
  }, [camera, pos, target]);
  return null;
};

const SplitStyleComposer: React.FC<{ styles: readonly StyleProfile[] }> = ({ styles }) => {
  const { gl, scene, camera, size, set } = useThree();
  const frame = useCurrentFrame();

  const resources = useMemo(() => {
    const w = Math.max(1, Math.round(size.width));
    const h = Math.max(1, Math.round(size.height));
    const target = new THREE.WebGLRenderTarget(w, h, {
      type: THREE.HalfFloatType,
      format: THREE.RGBAFormat,
      depthBuffer: true,
    });
    const composer = new EffectComposer(gl, target);
    composer.setPixelRatio(1);
    composer.setSize(w, h);
    const renderPass = new RenderPass(scene, camera);
    const outputPass = new OutputPass();
    const splitNpr = createSplitScreenNprPass(styles, w, h);
    splitNpr.renderToScreen = true;
    composer.addPass(renderPass);
    composer.addPass(outputPass);
    composer.addPass(splitNpr);
    return { composer, renderPass, outputPass, splitNpr, target };
  }, [gl, scene, camera, size.width, size.height, styles]);

  useEffect(() => {
    return () => {
      resources.renderPass.dispose();
      resources.outputPass.dispose();
      resources.splitNpr.material.dispose();
      resources.splitNpr.dispose();
      resources.composer.dispose();
      resources.target.dispose();
    };
  }, [resources]);

  useLayoutEffect(() => {
    set({ frameloop: 'never' });
    gl.toneMapping = THREE.AgXToneMapping;
    gl.toneMappingExposure = 1.0;
    gl.outputColorSpace = THREE.SRGBColorSpace;
  }, [gl, set]);

  // Runs strictly after @remotion/three's ManualFrameRenderer (mounted as first sibling child)
  // so EffectComposer + OutputPass + SplitScreen NPR never get overwritten by a default gl.render().
  useEffect(() => {
    gl.toneMapping = THREE.AgXToneMapping;
    gl.toneMappingExposure = 1.0;
    gl.outputColorSpace = THREE.SRGBColorSpace;
    resources.composer.render(0);
    void frame;
  }, [gl, resources, frame]);

  return null;
};

const StyleColumnBust: React.FC<{
  x: number;
  styleProfile: StyleProfile;
  timeSec: number;
  index: number;
}> = ({ x, styleProfile, timeSec, index }) => {
  const anatomy = useMemo(
    () => resolveAnatomyV6({ sexPresentation: 0.78, ageYears: 29, heightMeters: 1.75 }, `col-${index}`, 0.25),
    [index]
  );
  const perf = useMemo(
    () => evaluateEmotionalPerformance('determined', 0.65, timeSec, `style-col-${index}`),
    [timeSec, index]
  );

  const clothMat = useMemo(
    () =>
      createV6Material(
        createPresetMaterialProfile('cloth', '#385273', {
          id: `bench-d-cloth-${styleProfile.id}`,
          seed: 901,
          repeat: [4, 4],
        }),
        styleProfile,
        { textureSize: 128, hasVertexCurvature: false }
      ),
    [styleProfile]
  );
  const metalMat = useMemo(
    () =>
      createV6Material(
        createPresetMaterialProfile('metal', '#C89B54', {
          id: `bench-d-metal-${styleProfile.id}`,
          roughness: 0.26,
          metalness: 0.94,
          seed: 902,
        }),
        styleProfile,
        { textureSize: 128, hasVertexCurvature: false }
      ),
    [styleProfile]
  );
  const neckSkinMat = useMemo(
    () =>
      createV6Material(
        createPresetMaterialProfile('skin', '#D09876', {
          id: `bench-d-neck-${styleProfile.id}`,
          seed: 903,
        }),
        styleProfile,
        { textureSize: 128, hasVertexCurvature: false }
      ),
    [styleProfile]
  );
  const backdropMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: index % 2 === 0 ? '#313746' : '#2C3240',
        roughness: 0.92,
        metalness: 0.0,
      }),
    [index]
  );

  useEffect(() => {
    return () => {
      backdropMat.dispose();
    };
  }, [backdropMat]);

  return (
    <group position={[x, 0, 0]}>
      {/* Column Studio Backdrop Panel */}
      <mesh position={[0, 0.1, -0.7]} material={backdropMat} receiveShadow>
        <planeGeometry args={[1.1, 3.2]} />
      </mesh>
      {/* Draped Cloth Pedestal Bust */}
      <mesh position={[0, -0.34, -0.02]} material={clothMat} castShadow receiveShadow>
        <cylinderGeometry args={[0.145, 0.22, 0.38, 24]} />
      </mesh>
      {/* Sculpted Skin Neck Column */}
      <mesh position={[0, -0.09, 0]} material={neckSkinMat} castShadow>
        <cylinderGeometry args={[0.048, 0.058, 0.16, 16]} />
      </mesh>
      {/* Metallic Rim-Light Accent Sphere */}
      <mesh position={[0.165, -0.26, 0.12]} material={metalMat} castShadow>
        <sphereGeometry args={[0.072, 22, 16]} />
      </mesh>
      {/* Identical Sculpted HeadV6 Under Active StyleProfile */}
      <group position={[0, 0.06, 0]} rotation={[0.02, Math.sin(timeSec * 0.4) * 0.18 - 0.14, 0]}>
        <HeadV6
          anatomy={anatomy}
          mode="hybrid-3d"
          styleProfileId={styleProfile.id}
          skinColor="#D09876"
          hairColor="#261B15"
          irisColor="#453324"
          pose={perf.face}
          idSeed={`bench-d-${styleProfile.id}`}
        />
      </group>
    </group>
  );
};

const LightingEnvBridge: React.FC = () => {
  const { gl, scene } = useThree();
  const lighting = useMemo(() => resolveLightingProfile('golden-hour'), []);
  const rig = useMemo(() => resolveDirectionalLightRig(lighting), [lighting]);

  useLayoutEffect(() => {
    const rt = createProceduralIBL(gl, lighting, {
      source: 'procedural-sky',
      pmremResolution: 256,
    });
    scene.environment = rt.texture;
    scene.environmentIntensity = lighting.ibl.envIntensity * 0.55;
  }, [gl, scene, lighting]);

  return (
    <>
      <color attach="background" args={['#242936']} />
      <hemisphereLight
        color={new THREE.Color().setRGB(rig.hemiSky[0], rig.hemiSky[1], rig.hemiSky[2])}
        groundColor={new THREE.Color().setRGB(rig.hemiGround[0], rig.hemiGround[1], rig.hemiGround[2])}
        intensity={rig.hemiIntensity * 1.15}
      />
      <directionalLight
        color={new THREE.Color().setRGB(rig.key.color[0], rig.key.color[1], rig.key.color[2])}
        intensity={rig.key.intensity * 1.1}
        position={rig.key.position}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0004}
      />
      <directionalLight
        color={new THREE.Color().setRGB(rig.fill.color[0], rig.fill.color[1], rig.fill.color[2])}
        intensity={rig.fill.intensity * 0.9}
        position={rig.fill.position}
      />
      <directionalLight
        color={new THREE.Color().setRGB(rig.rim.color[0], rig.rim.color[1], rig.rim.color[2])}
        intensity={rig.rim.intensity * 1.2}
        position={rig.rim.position}
      />
    </>
  );
};

/**
 * Stage 9 Benchmark D — Universal Style Profiles (`1920×1080`).
 * Renders the identical sculpted bust, cloth pedestal, and bronze sphere side-by-side
 * across 5 distinct `StyleProfile`s in ONE single WebGL2 `<ThreeCanvas>` context.
 */
export const BenchmarkDStyleProfilesScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const timeSec = frame / fps;
  const styles = useMemo(
    () => SHOWCASE_STYLE_IDS.map((id) => resolveStyleProfile(id)),
    []
  );

  // Use orthographic camera so all 5 equal-width columns align pixel-exact with split-screen NPR shader
  const halfH = 0.86;
  const halfW = halfH * (width / height);
  const colSpacing = (halfW * 2) / styles.length;

  return (
    <AbsoluteFill style={{ backgroundColor: '#1B1F29' }}>
      <ThreeCanvas
        width={width}
        height={height}
        orthographic
        shadows="percentage"
        gl={{
          antialias: true,
          toneMapping: THREE.AgXToneMapping,
          toneMappingExposure: 1.0,
          powerPreference: 'high-performance',
        }}
        camera={{
          left: -halfW,
          right: halfW,
          top: halfH,
          bottom: -halfH,
          near: 0.1,
          far: 20,
          position: [0, 0.0, 4.0],
        }}
      >
        <CameraAim pos={[0, -0.02, 4.0]} target={[0, -0.02, 0]} />
        <LightingEnvBridge />
        {styles.map((styleProfile, i) => {
          const x = -halfW + colSpacing * (i + 0.5);
          return (
            <StyleColumnBust
              key={styleProfile.id}
              x={x}
              styleProfile={styleProfile}
              timeSec={timeSec}
              index={i}
            />
          );
        })}
        <SplitStyleComposer styles={styles} />
      </ThreeCanvas>

      {/* Header */}
      <div
        style={{
          position: 'absolute',
          top: 24,
          left: 40,
          color: '#F4F6FA',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          textShadow: '0 2px 10px rgba(0,0,0,0.75)',
        }}
      >
        <div style={{ fontSize: 13, letterSpacing: '0.2em', textTransform: 'uppercase', color: '#E8C082' }}>
          Engine3D V6 · Stage 9 · Benchmark D — Universal Art Direction
        </div>
        <div style={{ fontSize: 28, fontWeight: 700, marginTop: 4 }}>
          Single Renderer · 10×10 Style × Lighting Matrix · Split-Screen NPR Post-Pass
        </div>
      </div>

      {/* Column Labels */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 34,
          display: 'grid',
          gridTemplateColumns: 'repeat(5, 1fr)',
          textAlign: 'center',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          color: '#F4F6FA',
          textShadow: '0 2px 8px rgba(0,0,0,0.85)',
          pointerEvents: 'none',
        }}
      >
        {COLUMN_META.map((m) => (
          <div key={m.title} style={{ padding: '0 10px' }}>
            <div style={{ fontSize: 17, fontWeight: 700, letterSpacing: '0.06em' }}>{m.title}</div>
            <div style={{ fontSize: 12, color: '#CBD5E1', marginTop: 3 }}>{m.subtitle}</div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
