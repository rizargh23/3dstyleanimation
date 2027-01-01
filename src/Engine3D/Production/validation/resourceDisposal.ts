/**
 * Engine3D V6 — GPU Resource Lifecycle & Disposal Tracker.
 * Detects geometry/material/texture/renderTarget leaks across scene mounts & unmounts.
 */

export interface DisposableResource {
  dispose(): void;
}

export type ResourceKind = 'geometry' | 'material' | 'texture' | 'renderTarget';

export interface ResourceSnapshot {
  geometry: number;
  material: number;
  texture: number;
  renderTarget: number;
  total: number;
}

export class GpuResourceTracker {
  private readonly pools: Record<ResourceKind, Set<DisposableResource>> = {
    geometry: new Set(),
    material: new Set(),
    texture: new Set(),
    renderTarget: new Set(),
  };

  track<T extends DisposableResource>(kind: ResourceKind, resource: T): T {
    this.pools[kind].add(resource);
    return resource;
  }

  release(kind: ResourceKind, resource: DisposableResource): void {
    if (this.pools[kind].delete(resource)) {
      resource.dispose();
    }
  }

  snapshot(): ResourceSnapshot {
    const geometry = this.pools.geometry.size;
    const material = this.pools.material.size;
    const texture = this.pools.texture.size;
    const renderTarget = this.pools.renderTarget.size;
    return {
      geometry,
      material,
      texture,
      renderTarget,
      total: geometry + material + texture + renderTarget,
    };
  }

  disposeAll(): number {
    let count = 0;
    for (const kind of ['geometry', 'material', 'texture', 'renderTarget'] as const) {
      for (const resource of this.pools[kind]) {
        resource.dispose();
        count++;
      }
      this.pools[kind].clear();
    }
    return count;
  }
}

interface TraversableObject3D {
  geometry?: DisposableResource;
  material?: DisposableResource | DisposableResource[];
  traverse(cb: (node: TraversableObject3D) => void): void;
}

/**
 * Safely disposes all unique geometries and materials attached to a Three.js Object3D subtree.
 */
export function disposeObject3DTree(root: TraversableObject3D): {
  geometriesDisposed: number;
  materialsDisposed: number;
} {
  const seenGeos = new Set<DisposableResource>();
  const seenMats = new Set<DisposableResource>();

  root.traverse((node) => {
    if (node.geometry && typeof node.geometry.dispose === 'function') {
      seenGeos.add(node.geometry);
    }
    const mats = Array.isArray(node.material) ? node.material : node.material ? [node.material] : [];
    for (const m of mats) {
      if (m && typeof m.dispose === 'function') {
        seenMats.add(m);
      }
    }
  });

  for (const g of seenGeos) g.dispose();
  for (const m of seenMats) m.dispose();

  return {
    geometriesDisposed: seenGeos.size,
    materialsDisposed: seenMats.size,
  };
}

export interface V6CacheDisposalReport {
  materials: number;
  textures: number;
  pennerLuts: number;
  iblTargets: number;
  eyeTextures: number;
  ktx2Textures: number;
  glbAssets: number;
  total: number;
}

/**
 * Releases every shared Engine3D V6 GPU cache in one deterministic sweep (`+0` net leak).
 */
export async function disposeAllV6Caches(): Promise<V6CacheDisposalReport> {
  const [
    { disposeIBLCache },
    { disposeKtx2TextureCache },
    { disposeV6MaterialCache },
    { disposePennerLutCache },
    { disposeV6TextureCache },
    { disposeGlbAssetCache },
    { disposeEyeTextureCache },
  ] = await Promise.all([
    import('../../ArtDirection/lighting/iblFactory'),
    import('../../ArtDirection/materials/ktx2Pipeline'),
    import('../../ArtDirection/materials/materialFactory'),
    import('../../ArtDirection/materials/pennerSkinSss'),
    import('../../ArtDirection/materials/texturePipeline'),
    import('../../Assets/v6/glbAssetLoader'),
    import('../../Characters/facial/eyeShader'),
  ]);

  const materials = disposeV6MaterialCache();
  const textures = disposeV6TextureCache();
  const pennerLuts = disposePennerLutCache();
  const iblTargets = disposeIBLCache();
  const eyeTextures = disposeEyeTextureCache();
  const ktx2Textures = disposeKtx2TextureCache();
  const glbAssets = await disposeGlbAssetCache();

  return {
    materials,
    textures,
    pennerLuts,
    iblTargets,
    eyeTextures,
    ktx2Textures,
    glbAssets,
    total:
      materials + textures + pennerLuts + iblTargets + eyeTextures + ktx2Textures + glbAssets,
  };
}
