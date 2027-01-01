import type { Group } from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export interface LoadedBaseCharacterAsset {
  uri: string;
  scene: Group;
  dispose: () => void;
}

const baseMeshCache = new Map<string, LoadedBaseCharacterAsset>();

/**
 * Deterministic CC0 GLB base-character loader using bundled `three/examples/jsm`
 * `GLTFLoader` + `MeshoptDecoder` (`DL-18`, zero new runtime dependencies).
 */
export async function loadBaseCharacterGlb(uri: string): Promise<LoadedBaseCharacterAsset> {
  const existing = baseMeshCache.get(uri);
  if (existing) return existing;

  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.loadAsync(uri);

  const asset: LoadedBaseCharacterAsset = {
    uri,
    scene: gltf.scene,
    dispose: () => {
      gltf.scene.traverse((obj) => {
        const mesh = obj as {
          geometry?: { dispose?: () => void };
          material?: { dispose?: () => void } | Array<{ dispose?: () => void }>;
        };
        mesh.geometry?.dispose?.();
        const mats = Array.isArray(mesh.material)
          ? mesh.material
          : mesh.material
            ? [mesh.material]
            : [];
        for (const m of mats) m.dispose?.();
      });
    },
  };
  baseMeshCache.set(uri, asset);
  return asset;
}

export function disposeBaseMeshCache(): number {
  let count = 0;
  for (const asset of baseMeshCache.values()) {
    asset.dispose();
    count++;
  }
  baseMeshCache.clear();
  return count;
}
