/**
 * Engine3D V6 — Core Primitive Contract Types.
 * Zero project/client coupling. Frozen before parallel tracks start.
 */

export type HeadFaceMode = 'hybrid-3d' | 'stylized-3d' | 'decal-2d' | 'plain' | 'masked';

export type LegacyHeadFaceMode = 'faceless' | 'restricted' | 'facial' | 'full-3d' | 'decal-legacy';

export type CadenceSpec = 'ones' | 'twos' | 'threes' | { holdFrames: number };

export type ToneMappingMode = 'agx' | 'neutral' | 'aces-filmic';

export type SubsurfaceMode = 'penner-lut' | 'wrap' | 'thin-foliage' | 'none';

export type QualityTierId = 'ultra' | 'high' | 'medium' | 'low' | 'adaptive';

export type RenderMode = 'preview' | 'final';

/**
 * Normalizes both V6 canonical `HeadFaceMode` values and legacy V5 aliases
 * into a canonical `HeadFaceMode` without encoding any client editorial policy.
 */
export function normalizeHeadFaceMode(
  mode: HeadFaceMode | LegacyHeadFaceMode | (string & {}) | undefined
): HeadFaceMode {
  switch (mode) {
    case 'hybrid-3d':
    case 'facial':
    case 'full-3d':
      return 'hybrid-3d';
    case 'stylized-3d':
      return 'stylized-3d';
    case 'decal-2d':
    case 'decal-legacy':
      return 'decal-2d';
    case 'plain':
    case 'faceless':
      return 'plain';
    case 'masked':
    case 'restricted':
      return 'masked';
    default:
      return 'hybrid-3d';
  }
}

/**
 * Resolves a `CadenceSpec` into a positive integer frame-hold count (1 = every frame).
 */
export function resolveHoldFrames(cadence: CadenceSpec | undefined): number {
  if (!cadence || cadence === 'ones') return 1;
  if (cadence === 'twos') return 2;
  if (cadence === 'threes') return 3;
  return Math.max(1, Math.round(cadence.holdFrames));
}
