import type { Material, WebGLProgramParametersWithUniforms, WebGLRenderer } from 'three';

/**
 * Composable `onBeforeCompile` hook contract (`DL-22`).
 * All V6 shader extensions (CSM, DQS, wrinkles, biplanar, wind, style, PCSS)
 * MUST register through `ShaderPatchPipeline` so hooks never clobber each other.
 */
export interface ShaderPatchHook {
  /** Stable unique identifier, e.g. 'csm' | 'dqs' | 'wrinkle' | 'biplanar' | 'wind' | 'style' | 'pcss'. */
  id: string;
  /** Deterministic ascending execution order (tie-broken lexicographically by `id`). */
  order: number;
  /** Cache fragment appended into `material.customProgramCacheKey()`. */
  cacheKey: string;
  /** Pure shader patch mutator invoked inside the composed `onBeforeCompile`. */
  apply: (shader: WebGLProgramParametersWithUniforms, renderer: WebGLRenderer) => void;
}

export interface CsmLike {
  cascades?: number;
  setupMaterial(material: Material): void;
  dispose(): void;
}

export interface ShaderPatchPipeline {
  register(material: Material, hook: ShaderPatchHook): void;
  unregister(material: Material, hookId: string): void;
  has(material: Material, hookId: string): boolean;
  getHooks(material: Material): readonly ShaderPatchHook[];
  compile(material: Material): void;
  wrapCSM<T extends CsmLike>(csm: T): T;
}
