import * as THREE from 'three';
import { assertOfflineAssetUri } from '../../Assets/v6/glbAssetLoader';
import type { MaterialCategory } from '../../Core/contracts/materialProfile';
import { createLocalKtx2Loader, generateProceduralSurfaceTextures } from './texturePipeline';

export interface Ktx2TextureRequest {
  uri: string;
  /** `'normal'` / `'orm'` use linear `NoColorSpace` (UASTC); `'albedo'` uses `SRGBColorSpace` (ETC1S). */
  channel: 'albedo' | 'normal' | 'orm';
  fallbackCategory: MaterialCategory;
  fallbackRoughness?: number;
  fallbackMetalness?: number;
  fallbackSeed?: number;
  fallbackSize?: 128 | 256 | 512;
}

const ktx2Cache = new Map<string, THREE.Texture>();

/**
 * Loads a self-hosted local `.ktx2` texture (`0` remote CDN calls!) with proper
 * linear/sRGB color-space tagging and automatic deterministic procedural fallback
 * when offline `.ktx2` assets are not bundled.
 */
export async function loadOfflineKtx2OrFallback(
  gl: THREE.WebGLRenderer | null,
  req: Ktx2TextureRequest,
  transcoderPath = '/basis/'
): Promise<{ texture: THREE.Texture; source: 'ktx2' | 'procedural-fallback' }> {
  const safeUri = assertOfflineAssetUri(req.uri);
  const key = `${safeUri}|${req.channel}`;
  const cached = ktx2Cache.get(key);
  if (cached) {
    return { texture: cached, source: 'ktx2' };
  }

  if (gl) {
    const loader = createLocalKtx2Loader(gl, transcoderPath);
    try {
      const tex = await loader.loadAsync(safeUri);
      tex.colorSpace = req.channel === 'albedo' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.needsUpdate = true;
      ktx2Cache.set(key, tex);
      return { texture: tex, source: 'ktx2' };
    } catch {
      // Gracefully fall back to deterministic procedural PBR maps when local .ktx2 absent
    } finally {
      loader.dispose();
    }
  }

  const bundle = generateProceduralSurfaceTextures(
    req.fallbackCategory,
    req.fallbackRoughness ?? 0.65,
    req.fallbackMetalness ?? 0.0,
    req.fallbackSeed ?? 101,
    req.fallbackSize ?? 256
  );
  const texture =
    req.channel === 'albedo'
      ? bundle.albedo
      : req.channel === 'normal'
        ? bundle.normalMap
        : bundle.ormHeightMap;

  return { texture, source: 'procedural-fallback' };
}

export function disposeKtx2TextureCache(): number {
  let count = 0;
  for (const tex of ktx2Cache.values()) {
    tex.dispose();
    count++;
  }
  ktx2Cache.clear();
  return count;
}
