import type React from 'react';
import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { continueRender, delayRender } from 'remotion';
import type * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { ArticulationKeyframes } from '../../schema/tech';
import type { OutlineLayer } from '../../schema/theme';
import { useClippingPlanes, useLightingMood } from '../core/materials';
import type { SurfaceTextureKind } from '../core/textures';
import { injectAutoToonMaterials } from './AutoToonInjector';
import { evalScalarTrack } from './HardSurfacePrimitives';

const gltfCache = new Map<string, THREE.Group>();

export interface GltfToonAssetProps {
  url: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  colorOverride?: string;
  surfaceTexture?: SurfaceTextureKind;
  outlineLayer?: OutlineLayer;
  outlineThickness?: number;
  creaseThresholdDeg?: number;
  articulations?: ArticulationKeyframes;
  progress?: number;
  timeSec?: number;
}

/**
 * Remotion-Safe GLTF/GLB Asset Loader + Auto-Toon Material Injector (v3.2).
 * - Uses Remotion `delayRender()` / `continueRender()` so headless rendering waits for GLB load.
 * - Automatically converts loaded PBR materials into the engine's unified cel-shader + outlines.
 * - Binds `articulations` deterministically to exposed named nodes (`canards`, `landingGear`,
 *   `turretYaw`, `fanSpeed`, `glbNodeRotations`, etc.).
 */
export const GltfToonAsset: React.FC<GltfToonAssetProps> = ({
  url,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  colorOverride,
  surfaceTexture = 'panel-lines',
  outlineLayer = 'hero',
  outlineThickness = 0.012,
  creaseThresholdDeg = 24,
  articulations,
  progress = 0,
  timeSec = 0,
}) => {
  const mood = useLightingMood();
  const clipCtx = useClippingPlanes();
  const [loadedScene, setLoadedScene] = useState<THREE.Group | null>(
    () => gltfCache.get(url) ?? null
  );

  useEffect(() => {
    const cached = gltfCache.get(url);
    if (cached) {
      setLoadedScene(cached);
      return;
    }

    let cancelled = false;
    const handle = delayRender(`Loading GLB asset: ${url}`);
    const loader = new GLTFLoader();

    loader.load(
      url,
      (gltf) => {
        if (!cancelled) {
          gltfCache.set(url, gltf.scene);
          setLoadedScene(gltf.scene);
        }
        continueRender(handle);
      },
      undefined,
      () => {
        continueRender(handle);
      }
    );

    return () => {
      cancelled = true;
    };
  }, [url]);

  const injected = useMemo(() => {
    if (!loadedScene) return null;
    const cloned = loadedScene.clone(true);
    return injectAutoToonMaterials(cloned, {
      mood,
      colorOverride,
      surfaceTexture,
      outlineLayer,
      outlineThickness,
      creaseThresholdDeg,
      clippingPlanes: clipCtx?.planes,
    });
  }, [
    loadedScene,
    mood,
    colorOverride,
    surfaceTexture,
    outlineLayer,
    outlineThickness,
    creaseThresholdDeg,
    clipCtx?.planes,
  ]);

  // Apply deterministic articulations to matching named nodes
  useLayoutEffect(() => {
    if (!injected || !articulations) return;
    const { namedNodes } = injected;

    const turretYaw = evalScalarTrack(articulations.turretYaw, progress, 0);
    const turretNode = namedNodes.get('Turret') ?? namedNodes.get('turret');
    if (turretNode) turretNode.rotation.y = turretYaw;

    const fanSpeed = articulations.fanSpeed ?? 0;
    if (fanSpeed !== 0) {
      for (const [name, node] of namedNodes.entries()) {
        if (/fan|propeller|rotor|turbine|radar/i.test(name)) {
          if (/radar/i.test(name)) {
            node.rotation.y = timeSec * fanSpeed * Math.PI * 2;
          } else {
            node.rotation.z = timeSec * fanSpeed * Math.PI * 2;
          }
        }
      }
    }

    if (articulations.glbNodeRotations) {
      for (const [nodeName, rot] of Object.entries(articulations.glbNodeRotations)) {
        const node = namedNodes.get(nodeName);
        if (node) {
          node.rotation.set(rot[0], rot[1], rot[2]);
        }
      }
    }
  }, [injected, articulations, progress, timeSec]);

  if (!injected) return null;

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <primitive object={injected.root} />
    </group>
  );
};
