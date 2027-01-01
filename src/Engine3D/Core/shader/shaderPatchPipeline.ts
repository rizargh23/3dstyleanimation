import type { Material } from 'three';
import type {
  CsmLike,
  ShaderPatchHook,
  ShaderPatchPipeline,
} from '../contracts/shaderPatchPipeline';

/**
 * Composable `onBeforeCompile` hook-chaining pipeline (`DL-22`).
 * Uses a `WeakMap` so materials can be garbage-collected with zero leaks,
 * sorts hooks deterministically by `(order asc, id asc)`, composes a stable
 * `customProgramCacheKey()`, and guards `three/examples/jsm/csm/CSM.js`
 * (`L269` overwrite / `L364` delete) so sibling shader hooks never get wiped.
 */
export function createShaderPatchPipeline(): ShaderPatchPipeline {
  const registry = new WeakMap<Material, Map<string, ShaderPatchHook>>();

  const getSortedHooks = (material: Material): ShaderPatchHook[] => {
    const map = registry.get(material);
    if (!map || map.size === 0) return [];
    return Array.from(map.values()).sort((a, b) =>
      a.order !== b.order ? a.order - b.order : a.id.localeCompare(b.id)
    );
  };

  const compile = (material: Material): void => {
    const sorted = getSortedHooks(material);
    if (sorted.length === 0) {
      material.customProgramCacheKey = () => 'v6:base';
      material.onBeforeCompile = () => {};
      material.needsUpdate = true;
      return;
    }

    const composedKey = `v6:${sorted.map((h) => h.cacheKey).join('|')}`;
    material.customProgramCacheKey = () => composedKey;
    material.onBeforeCompile = (shader, renderer) => {
      for (const hook of sorted) {
        hook.apply(shader, renderer);
      }
    };
    material.needsUpdate = true;
  };

  const register = (material: Material, hook: ShaderPatchHook): void => {
    let map = registry.get(material);
    if (!map) {
      map = new Map<string, ShaderPatchHook>();
      registry.set(material, map);
    }
    map.set(hook.id, hook);
    compile(material);
  };

  const unregister = (material: Material, hookId: string): void => {
    const map = registry.get(material);
    if (!map || !map.has(hookId)) return;
    map.delete(hookId);
    if (map.size === 0) {
      registry.delete(material);
    }
    compile(material);
  };

  const has = (material: Material, hookId: string): boolean => {
    return Boolean(registry.get(material)?.has(hookId));
  };

  const getHooks = (material: Material): readonly ShaderPatchHook[] => {
    return getSortedHooks(material);
  };

  const wrapCSM = <T extends CsmLike>(csm: T): T => {
    const originalSetup = csm.setupMaterial.bind(csm);
    const originalDispose = csm.dispose.bind(csm);
    const trackedMaterials = new Set<Material>();

    csm.setupMaterial = (material: Material) => {
      const existingOnBeforeCompile = material.onBeforeCompile;
      originalSetup(material);
      const csmInstalledHook = material.onBeforeCompile;
      // Restore temporarily so register/compile owns final hook composition cleanly.
      material.onBeforeCompile = existingOnBeforeCompile;
      trackedMaterials.add(material);
      register(material, {
        id: 'csm',
        order: 10,
        cacheKey: `csm_${csm.cascades ?? 3}`,
        apply: (shader, renderer) => {
          if (typeof csmInstalledHook === 'function') {
            csmInstalledHook(shader, renderer);
          }
        },
      });
    };

    csm.dispose = () => {
      originalDispose();
      for (const material of trackedMaterials) {
        unregister(material, 'csm');
      }
      trackedMaterials.clear();
    };

    return csm;
  };

  return {
    register,
    unregister,
    has,
    getHooks,
    compile,
    wrapCSM,
  };
}

export const shaderPatchPipeline: ShaderPatchPipeline = createShaderPatchPipeline();
