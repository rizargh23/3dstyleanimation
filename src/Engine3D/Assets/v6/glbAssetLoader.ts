import type * as THREE from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export interface UniversalAssetTemplate {
  id: string;
  category: 'quadruped' | 'avian' | 'vegetation' | 'rock' | 'architecture' | 'vehicle';
  description: string;
  defaultScale: number;
  licenseNote: string;
}

/**
 * Project-neutral registry of universal procedural/CC0 asset templates.
 */
export const UNIVERSAL_ASSET_TEMPLATES: Readonly<Record<string, UniversalAssetTemplate>> =
  Object.freeze({
    'quadruped-equine': {
      id: 'quadruped-equine',
      category: 'quadruped',
      description: 'Floating-scapula quadruped with 3-bone hindlimb hock and Verlet tail.',
      defaultScale: 1.0,
      licenseNote: 'Procedural / CC0-compatible',
    },
    'avian-raptor': {
      id: 'avian-raptor',
      category: 'avian',
      description: '3-bone articulated wing with shingled feather cards and soar/flap/perch modes.',
      defaultScale: 1.0,
      licenseNote: 'Procedural / CC0-compatible',
    },
    'conifer-pine': {
      id: 'conifer-pine',
      category: 'vegetation',
      description: 'Multi-tier conifer crown optimized for BatchedMesh and 2-tier vertex wind.',
      defaultScale: 1.0,
      licenseNote: 'Procedural / CC0-compatible',
    },
    'boulder-weathered': {
      id: 'boulder-weathered',
      category: 'rock',
      description: 'Faceted weathered granite boulder for Voronoi biome scatter.',
      defaultScale: 1.0,
      licenseNote: 'Procedural / CC0-compatible',
    },
    'modular-stone-arch': {
      id: 'modular-stone-arch',
      category: 'architecture',
      description: 'Grid-snapped stone archway with stepped plinth, cornice, and world-Y grime.',
      defaultScale: 1.0,
      licenseNote: 'Procedural / CC0-compatible',
    },
    'expedition-utility-cart': {
      id: 'expedition-utility-cart',
      category: 'vehicle',
      description: 'Four-wheel curved-path Ackermann vehicle with terrain suspension tilt.',
      defaultScale: 1.0,
      licenseNote: 'Procedural / CC0-compatible',
    },
  });

/**
 * Enforces strict offline/self-hosted asset loading (`0` remote CDN calls).
 * Rejects `http://`, `https://`, and protocol-relative `//` URLs.
 */
export function assertOfflineAssetUri(uri: string): string {
  const trimmed = uri.trim();
  if (!trimmed) {
    throw new Error('Asset URI must not be empty.');
  }
  if (/^(https?:)?\/\//i.test(trimmed)) {
    throw new Error(
      `Remote CDN asset URIs are forbidden in Engine3D V6 offline mode: "${trimmed}". Bundle assets locally.`
    );
  }
  return trimmed;
}

const glbCache = new Map<string, Promise<THREE.Group>>();
let sharedLoader: GLTFLoader | null = null;

function getLoader(): GLTFLoader {
  if (!sharedLoader) {
    sharedLoader = new GLTFLoader();
    sharedLoader.setMeshoptDecoder(MeshoptDecoder);
  }
  return sharedLoader;
}

/**
 * Loads and caches a local/offline GLB/GLTF asset with bundled `MeshoptDecoder`.
 * Always returns a fresh `.clone(true)` so callers never mutate cached scene graphs.
 */
export async function loadOfflineGlbAsset(uri: string): Promise<THREE.Group> {
  const safeUri = assertOfflineAssetUri(uri);
  let pending = glbCache.get(safeUri);
  if (!pending) {
    pending = getLoader()
      .loadAsync(safeUri)
      .then((gltf) => gltf.scene);
    glbCache.set(safeUri, pending);
  }
  const root = await pending;
  return root.clone(true);
}

/**
 * Disposes all cached GLB geometries/materials/textures and clears cache.
 */
export async function disposeGlbAssetCache(): Promise<number> {
  let count = 0;
  for (const promise of glbCache.values()) {
    try {
      const root = await promise;
      root.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.geometry?.dispose();
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const mat of mats) mat?.dispose();
          count++;
        }
      });
    } catch {
      // Ignore failed entries during disposal sweep
    }
  }
  glbCache.clear();
  return count;
}
