import * as THREE from 'three';
import type { OutlineLayer } from '../../schema/theme';
import {
  getDistanceOutlineMaterial,
  getStylizedToonMaterial,
  type LightingMoodParams,
} from '../core/materials';
import type { SurfaceTextureKind } from '../core/textures';

export interface AutoToonInjectOptions {
  mood: LightingMoodParams;
  /** Optional base color override; otherwise preserves each mesh's existing albedo color */
  colorOverride?: string;
  surfaceTexture?: SurfaceTextureKind;
  outlineLayer?: OutlineLayer;
  outlineThickness?: number;
  creaseThresholdDeg?: number;
  creaseOpacity?: number;
  clippingPlanes?: THREE.Plane[];
  castShadow?: boolean;
  receiveShadow?: boolean;
}

export interface AutoToonInjectionResult {
  root: THREE.Object3D;
  /** All named nodes inside the GLB hierarchy exposed for deterministic articulation */
  namedNodes: Map<string, THREE.Object3D>;
  meshCount: number;
}

const OUTLINE_MULTIPLIER: Record<OutlineLayer, number> = {
  hero: 1.0,
  prop: 0.68,
  environment: 0.34,
  none: 0.0,
};

function extractBaseColorHex(material: THREE.Material | THREE.Material[]): string {
  const mat = Array.isArray(material) ? material[0] : material;
  if (mat && 'color' in mat && mat.color instanceof THREE.Color) {
    return `#${mat.color.getHexString()}`;
  }
  return '#7D8896';
}

function extractEmissiveInfo(
  material: THREE.Material | THREE.Material[]
): { emissive: string; emissiveIntensity: number } {
  const mat = Array.isArray(material) ? material[0] : material;
  if (mat && 'emissive' in mat && mat.emissive instanceof THREE.Color) {
    const intensity =
      'emissiveIntensity' in mat && typeof mat.emissiveIntensity === 'number'
        ? mat.emissiveIntensity
        : 0;
    return {
      emissive: `#${mat.emissive.getHexString()}`,
      emissiveIntensity: intensity,
    };
  }
  return { emissive: '#000000', emissiveIntensity: 0 };
}

/**
 * Auto-Toon Material Injector (v3.2):
 * Traverses any loaded GLTF/GLB scene (or procedural Three.js Group), converts standard/PBR
 * materials into the engine's unified chromatic 3-band MeshToonMaterial + Fresnel Rim,
 * attaches distance-compensated silhouette outlines + crisp EdgesGeometry crease lines,
 * binds optional Cross-Section clippingPlanes, and returns all named nodes for articulation.
 */
export function injectAutoToonMaterials(
  sourceRoot: THREE.Object3D,
  options: AutoToonInjectOptions
): AutoToonInjectionResult {
  const {
    mood,
    colorOverride,
    surfaceTexture = 'panel-lines',
    outlineLayer = 'hero',
    outlineThickness = 0.012,
    creaseThresholdDeg = 24,
    creaseOpacity = 0.7,
    clippingPlanes,
    castShadow = true,
    receiveShadow = true,
  } = options;

  const namedNodes = new Map<string, THREE.Object3D>();
  const meshesToProcess: THREE.Mesh[] = [];

  sourceRoot.traverse((obj) => {
    if (obj.name) {
      namedNodes.set(obj.name, obj);
    }
    if (
      obj instanceof THREE.Mesh &&
      !obj.userData.__btdOutlineShell &&
      !obj.userData.__btdCreaseLines
    ) {
      meshesToProcess.push(obj);
    }
  });

  const effectiveThickness = outlineThickness * OUTLINE_MULTIPLIER[outlineLayer];
  const outlineMat =
    effectiveThickness > 0.0005
      ? getDistanceOutlineMaterial(
          effectiveThickness,
          mood.outlineColor,
          mood.fogColor,
          mood.fogNear,
          mood.fogFar,
          clippingPlanes
        )
      : null;

  const lineMat =
    creaseThresholdDeg > 0
      ? new THREE.LineBasicMaterial({
          color: mood.outlineColor,
          transparent: creaseOpacity < 0.99,
          opacity: creaseOpacity,
          ...(clippingPlanes?.length ? { clippingPlanes } : {}),
        })
      : null;

  for (const mesh of meshesToProcess) {
    const baseHex = colorOverride ?? extractBaseColorHex(mesh.material);
    const { emissive, emissiveIntensity } = extractEmissiveInfo(mesh.material);

    mesh.material = getStylizedToonMaterial({
      color: baseHex,
      emissive,
      emissiveIntensity,
      surfaceTexture,
      mood,
      clippingPlanes,
    });
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;

    // Remove stale injected children if re-injecting on theme change
    const stale = mesh.children.filter(
      (c) => c.userData.__btdOutlineShell || c.userData.__btdCreaseLines
    );
    for (const s of stale) {
      mesh.remove(s);
    }

    if (outlineMat && mesh.geometry) {
      const shell = new THREE.Mesh(mesh.geometry, outlineMat);
      shell.userData.__btdOutlineShell = true;
      shell.castShadow = false;
      shell.receiveShadow = false;
      mesh.add(shell);
    }

    if (lineMat && mesh.geometry) {
      const edges = new THREE.EdgesGeometry(mesh.geometry, creaseThresholdDeg);
      const segments = new THREE.LineSegments(edges, lineMat);
      segments.userData.__btdCreaseLines = true;
      mesh.add(segments);
    }
  }

  return {
    root: sourceRoot,
    namedNodes,
    meshCount: meshesToProcess.length,
  };
}
