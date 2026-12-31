import type * as THREE from 'three';
import type { QualityProfileConfig, QualityProfileId } from '../../schema/quality';

export const QUALITY_PROFILES: Record<Exclude<QualityProfileId, 'adaptive'>, QualityProfileConfig> = {
  ultra: {
    id: 'ultra',
    label: 'Ultra (Cinema)',
    shadowMapSize: 2048,
    planarReflections: true,
    planarReflectionScale: 0.65,
    pbrNormalMaps: true,
    triplanarMapping: true,
    bloomEnabled: true,
    dofEnabled: true,
    godRaysEnabled: true,
    maxInstancedCount: 1200,
    lodDistanceScale: 1.5,
    particleMultiplier: 1.3,
    reflectionBlurTaps: 9,
  },
  high: {
    id: 'high',
    label: 'High (Balanced)',
    shadowMapSize: 2048,
    planarReflections: true,
    planarReflectionScale: 0.5,
    pbrNormalMaps: true,
    triplanarMapping: false,
    bloomEnabled: true,
    dofEnabled: true,
    godRaysEnabled: true,
    maxInstancedCount: 600,
    lodDistanceScale: 1.2,
    particleMultiplier: 1.0,
    reflectionBlurTaps: 5,
  },
  medium: {
    id: 'medium',
    label: 'Medium (Fast)',
    shadowMapSize: 1024,
    planarReflections: false,
    planarReflectionScale: 0,
    pbrNormalMaps: true,
    triplanarMapping: false,
    bloomEnabled: true,
    dofEnabled: true,
    godRaysEnabled: true,
    maxInstancedCount: 300,
    lodDistanceScale: 1.0,
    particleMultiplier: 0.75,
    reflectionBlurTaps: 3,
  },
  low: {
    id: 'low',
    label: 'Low (Lightweight)',
    shadowMapSize: 512,
    planarReflections: false,
    planarReflectionScale: 0,
    pbrNormalMaps: false,
    triplanarMapping: false,
    bloomEnabled: false,
    dofEnabled: false,
    godRaysEnabled: false,
    maxInstancedCount: 120,
    lodDistanceScale: 0.65,
    particleMultiplier: 0.4,
    reflectionBlurTaps: 0,
  },
};

/**
 * Resolves a quality profile ID into its concrete configuration.
 * Defaults to `'high'` if omitted.
 * `'adaptive'` picks a tier from sceneComplexity:
 *   < 18 -> ultra, < 45 -> high, < 95 -> medium, >= 95 -> low.
 */
export function resolveQualityProfile(
  id?: QualityProfileId,
  sceneComplexity = 30
): QualityProfileConfig {
  if (!id) {
    return QUALITY_PROFILES.high;
  }
  if (id === 'adaptive') {
    if (sceneComplexity < 18) return QUALITY_PROFILES.ultra;
    if (sceneComplexity < 45) return QUALITY_PROFILES.high;
    if (sceneComplexity < 95) return QUALITY_PROFILES.medium;
    return QUALITY_PROFILES.low;
  }
  return QUALITY_PROFILES[id];
}

export interface SceneTelemetryStats {
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  meshCount: number;
  instancedMeshCount: number;
  totalInstances: number;
}

/**
 * Collects live WebGL renderer and scene graph telemetry counts without mutating state.
 */
export function collectRendererTelemetry(
  gl: THREE.WebGLRenderer,
  scene: THREE.Scene
): SceneTelemetryStats {
  let meshCount = 0;
  let instancedMeshCount = 0;
  let totalInstances = 0;

  scene.traverse((obj) => {
    const asInstanced = obj as THREE.InstancedMesh;
    if (asInstanced.isInstancedMesh) {
      instancedMeshCount += 1;
      totalInstances += asInstanced.count ?? 0;
      return;
    }
    const asMesh = obj as THREE.Mesh;
    if (asMesh.isMesh) {
      meshCount += 1;
    }
  });

  return {
    drawCalls: gl.info.render.calls,
    triangles: gl.info.render.triangles,
    geometries: gl.info.memory.geometries,
    textures: gl.info.memory.textures,
    meshCount,
    instancedMeshCount,
    totalInstances,
  };
}
