import * as THREE from 'three';

/**
 * Engine3D V5.0 — Realistic Organic Materials & Surface Detail (Hybrid Stylized-PBR).
 *
 * Calibrates physical light response across 12 organic & natural materials
 * (preventing plastic sheen!) while keeping BeforeTheDawn's refined thin Sable outlines.
 */

export type OrganicMaterialKind =
  | 'skin'
  | 'hair'
  | 'fabric'
  | 'leather'
  | 'wood'
  | 'stone'
  | 'metal'
  | 'water'
  | 'soil'
  | 'fur'
  | 'feathers'
  | 'scales';

export interface OrganicMaterialSpec {
  kind: OrganicMaterialKind;
  roughness: number;
  metalness: number;
  /** Subtle warm terminator subsurface wrap approximation (0..1) */
  subsurfaceWrap: number;
  subsurfaceTint: string;
  /** Fabric / hair sheen intensity */
  sheen: number;
  /** Micro-normal relief strength */
  normalScale: number;
  /** Edge wear / patina multiplier */
  edgeWear: number;
  /** Subtle clearcoat (kept 0 on skin/fabric to avoid plastic look!) */
  clearcoat: number;
  /** Outline multiplier relative to legacy v4 thickness */
  outlineScale: number;
}

export const V5_OUTLINE_CALIBRATION = {
  realisticCharacterOutlineScale: 0.34,
  realisticHeadOutlineThickness: 0.0042,
  realisticLimbOutlineThickness: 0.0032,
  realisticHandOutlineThickness: 0.0022,
  organicPropOutlineScale: 0.65,
} as const;

export const ORGANIC_MATERIAL_SPECS: Record<OrganicMaterialKind, OrganicMaterialSpec> = {
  skin: {
    kind: 'skin',
    roughness: 0.64,
    metalness: 0.0,
    subsurfaceWrap: 0.38,
    subsurfaceTint: '#D86A50',
    sheen: 0.14,
    normalScale: 0.18,
    edgeWear: 0.0,
    clearcoat: 0.0,
    outlineScale: 0.34,
  },
  hair: {
    kind: 'hair',
    roughness: 0.56,
    metalness: 0.02,
    subsurfaceWrap: 0.16,
    subsurfaceTint: '#7A5438',
    sheen: 0.42,
    normalScale: 0.42,
    edgeWear: 0.08,
    clearcoat: 0.08,
    outlineScale: 0.38,
  },
  fabric: {
    kind: 'fabric',
    roughness: 0.88,
    metalness: 0.0,
    subsurfaceWrap: 0.12,
    subsurfaceTint: '#E2D4C0',
    sheen: 0.55,
    normalScale: 0.48,
    edgeWear: 0.22,
    clearcoat: 0.0,
    outlineScale: 0.42,
  },
  leather: {
    kind: 'leather',
    roughness: 0.58,
    metalness: 0.04,
    subsurfaceWrap: 0.05,
    subsurfaceTint: '#8C4E2B',
    sheen: 0.18,
    normalScale: 0.55,
    edgeWear: 0.38,
    clearcoat: 0.08,
    outlineScale: 0.48,
  },
  wood: {
    kind: 'wood',
    roughness: 0.78,
    metalness: 0.0,
    subsurfaceWrap: 0.02,
    subsurfaceTint: '#7B4E2D',
    sheen: 0.08,
    normalScale: 0.65,
    edgeWear: 0.34,
    clearcoat: 0.04,
    outlineScale: 0.62,
  },
  stone: {
    kind: 'stone',
    roughness: 0.92,
    metalness: 0.0,
    subsurfaceWrap: 0.0,
    subsurfaceTint: '#808080',
    sheen: 0.0,
    normalScale: 0.85,
    edgeWear: 0.45,
    clearcoat: 0.0,
    outlineScale: 0.68,
  },
  metal: {
    kind: 'metal',
    roughness: 0.34,
    metalness: 0.86,
    subsurfaceWrap: 0.0,
    subsurfaceTint: '#B0BAC8',
    sheen: 0.0,
    normalScale: 0.32,
    edgeWear: 0.52,
    clearcoat: 0.12,
    outlineScale: 0.62,
  },
  water: {
    kind: 'water',
    roughness: 0.08,
    metalness: 0.08,
    subsurfaceWrap: 0.25,
    subsurfaceTint: '#3A7B8C',
    sheen: 0.0,
    normalScale: 0.42,
    edgeWear: 0.0,
    clearcoat: 0.9,
    outlineScale: 0.0,
  },
  soil: {
    kind: 'soil',
    roughness: 0.95,
    metalness: 0.0,
    subsurfaceWrap: 0.0,
    subsurfaceTint: '#6B4F35',
    sheen: 0.0,
    normalScale: 0.88,
    edgeWear: 0.18,
    clearcoat: 0.0,
    outlineScale: 0.0,
  },
  fur: {
    kind: 'fur',
    roughness: 0.9,
    metalness: 0.0,
    subsurfaceWrap: 0.22,
    subsurfaceTint: '#A67C52',
    sheen: 0.62,
    normalScale: 0.68,
    edgeWear: 0.15,
    clearcoat: 0.0,
    outlineScale: 0.48,
  },
  feathers: {
    kind: 'feathers',
    roughness: 0.66,
    metalness: 0.06,
    subsurfaceWrap: 0.24,
    subsurfaceTint: '#C4B39A',
    sheen: 0.48,
    normalScale: 0.58,
    edgeWear: 0.12,
    clearcoat: 0.06,
    outlineScale: 0.45,
  },
  scales: {
    kind: 'scales',
    roughness: 0.46,
    metalness: 0.08,
    subsurfaceWrap: 0.08,
    subsurfaceTint: '#4A5F3D',
    sheen: 0.22,
    normalScale: 0.82,
    edgeWear: 0.28,
    clearcoat: 0.22,
    outlineScale: 0.58,
  },
};

const ORGANIC_MAT_CACHE = new Map<string, THREE.MeshPhysicalMaterial>();

/**
 * Returns a cached calibrated `MeshPhysicalMaterial` for any of the 12 organic material kinds.
 * Uses subtle SSS-style warm emissive terminator lift on skin/fur/feathers (zero plastic look).
 */
export function getOrganicMaterial(
  kind: OrganicMaterialKind,
  baseHex: string,
  options?: { aging?: number; tintEmissiveStrength?: number }
): THREE.MeshPhysicalMaterial {
  const aging = Math.max(0, Math.min(1, options?.aging ?? 0.2));
  const key = `${kind}:${baseHex}:${aging.toFixed(2)}`;
  const cached = ORGANIC_MAT_CACHE.get(key);
  if (cached) return cached;

  const spec = ORGANIC_MATERIAL_SPECS[kind];
  const color = new THREE.Color(baseHex);
  const sssColor = new THREE.Color(spec.subsurfaceTint);
  const agedRough = Math.min(1, spec.roughness + aging * spec.edgeWear * 0.16);
  const mat = new THREE.MeshPhysicalMaterial({
    color,
    roughness: agedRough,
    metalness: spec.metalness,
    sheen: spec.sheen,
    sheenRoughness: Math.max(0.35, agedRough),
    sheenColor: color.clone().lerp(new THREE.Color('#FFFFFF'), 0.22),
    clearcoat: spec.clearcoat,
    clearcoatRoughness: Math.max(0.12, agedRough * 0.55),
    emissive: spec.subsurfaceWrap > 0 ? sssColor : new THREE.Color('#000000'),
    emissiveIntensity:
      spec.subsurfaceWrap > 0
        ? (options?.tintEmissiveStrength ?? spec.subsurfaceWrap * 0.14)
        : 0,
  });

  ORGANIC_MAT_CACHE.set(key, mat);
  return mat;
}

export function disposeOrganicMaterialCache(): void {
  for (const mat of ORGANIC_MAT_CACHE.values()) {
    mat.dispose();
  }
  ORGANIC_MAT_CACHE.clear();
}
