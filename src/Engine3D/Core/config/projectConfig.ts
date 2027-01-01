import { CORE_LIGHTING_PROFILES } from '../../ArtDirection/lightingProfiles';
import { CORE_STYLE_PROFILES } from '../../ArtDirection/styleProfiles';
import type {
  BrandTokenConfig,
  OverlayBrandTokens,
  ProjectConfig,
  RenderPresetConfig,
} from '../contracts/projectConfig';

export const DEFAULT_RENDER_PRESETS: Readonly<Record<string, RenderPresetConfig>> = Object.freeze({
  'landscape-1080p': Object.freeze({
    id: 'landscape-1080p',
    width: 1920,
    height: 1080,
    fps: 30,
    qualityProfile: 'high' as const,
  }),
  'portrait-1080x1920': Object.freeze({
    id: 'portrait-1080x1920',
    width: 1080,
    height: 1920,
    fps: 30,
    qualityProfile: 'high' as const,
  }),
  'cinema-scope-239': Object.freeze({
    id: 'cinema-scope-239',
    width: 1920,
    height: 804,
    fps: 24,
    qualityProfile: 'ultra' as const,
  }),
  'square-1080': Object.freeze({
    id: 'square-1080',
    width: 1080,
    height: 1080,
    fps: 30,
    qualityProfile: 'high' as const,
  }),
});

export function createNeutralBrandTokens(): BrandTokenConfig {
  return {
    brandTag: '',
    seriesTitle: '',
    tagline: '',
    fonts: {
      display: 'system-ui, -apple-system, "Segoe UI", sans-serif',
      subtitle: 'system-ui, -apple-system, "Segoe UI", sans-serif',
      body: 'system-ui, -apple-system, "Segoe UI", sans-serif',
      editorial: 'Georgia, "Times New Roman", serif',
    },
    colors: {
      text: '#F2F4F7',
      accent: '#E0B472',
      secondaryAccent: '#8DA4BF',
      backdrop: 'rgba(18, 22, 30, 0.78)',
      stroke: '#10141C',
      border: 'rgba(224, 180, 114, 0.45)',
      badgeBg: '#E0B472',
      badgeText: '#12161E',
    },
    subtitle: {
      defaultStyle: 'cinematic-stroke',
      bottomPx: 120,
      portraitFontSizePx: 54,
      landscapeFontSizePx: 46,
      squareFontSizePx: 46,
      strokeWidthPx: 4,
    },
    watermark: {
      topPx: 48,
      leftPx: 48,
      fontSizePx: 18,
      opacity: 0.75,
    },
  };
}

export function createNeutralOverlayTokens(brand?: BrandTokenConfig): OverlayBrandTokens {
  const b = brand ?? createNeutralBrandTokens();
  return {
    brandTag: b.brandTag,
    seriesTitle: b.seriesTitle,
    tagline: b.tagline,
    displayFont: b.fonts.display,
    subtitleFont: b.fonts.subtitle,
    bodyFont: b.fonts.body,
    editorialFont: b.fonts.editorial,
    googleFontsUrl: b.fonts.googleFontsUrl,
    textColor: b.colors.text ?? '#F2F4F7',
    accentColor: b.colors.accent ?? '#E0B472',
    secondaryAccentColor: b.colors.secondaryAccent ?? '#8DA4BF',
    backdropColor: b.colors.backdrop ?? 'rgba(18, 22, 30, 0.78)',
    strokeColor: b.colors.stroke ?? '#10141C',
    borderColor: b.colors.border ?? 'rgba(224, 180, 114, 0.45)',
    badgeBgColor: b.colors.badgeBg ?? '#E0B472',
    badgeTextColor: b.colors.badgeText ?? '#12161E',
    watermarkTopPx: Number(b.watermark.topPx ?? 48),
    watermarkLeftPx: Number(b.watermark.leftPx ?? 48),
    watermarkFontSizePx: Number(b.watermark.fontSizePx ?? 18),
    watermarkOpacity: Number(b.watermark.opacity ?? 0.75),
    subtitleBottomPx: Number(b.subtitle.bottomPx ?? 120),
    subtitlePortraitFontSizePx: Number(b.subtitle.portraitFontSizePx ?? 54),
    subtitleLandscapeFontSizePx: Number(b.subtitle.landscapeFontSizePx ?? 46),
    subtitleSquareFontSizePx: Number(b.subtitle.squareFontSizePx ?? 46),
    subtitleStrokeWidthPx: Number(b.subtitle.strokeWidthPx ?? 4),
  };
}

function deepFreeze<T>(value: T): Readonly<T> {
  if (value === null || typeof value !== 'object') {
    return value;
  }
  if (Object.isFrozen(value)) {
    return value;
  }
  for (const key of Object.keys(value as Record<string, unknown>)) {
    const child = (value as Record<string, unknown>)[key];
    if (child !== null && typeof child === 'object') {
      deepFreeze(child);
    }
  }
  return Object.freeze(value);
}

export type PartialProjectConfig = Partial<Omit<ProjectConfig, 'brand' | 'overlayTokens'>> & {
  brand?: Partial<BrandTokenConfig> & {
    fonts?: Partial<BrandTokenConfig['fonts']>;
    colors?: Partial<Record<string, string>>;
    subtitle?: Partial<Record<string, number | string>>;
    watermark?: Partial<Record<string, number | string>>;
  };
  overlayTokens?: Partial<OverlayBrandTokens>;
};

/**
 * Pure, immutable universal project configuration with zero client-specific defaults.
 */
export function createNeutralProjectConfig(overrides?: PartialProjectConfig): Readonly<ProjectConfig> {
  const baseBrand = createNeutralBrandTokens();
  const mergedBrand: BrandTokenConfig = overrides?.brand
    ? {
        brandTag: overrides.brand.brandTag ?? baseBrand.brandTag,
        seriesTitle: overrides.brand.seriesTitle ?? baseBrand.seriesTitle,
        tagline: overrides.brand.tagline ?? baseBrand.tagline,
        fonts: { ...baseBrand.fonts, ...(overrides.brand.fonts ?? {}) },
        colors: { ...baseBrand.colors, ...(overrides.brand.colors ?? {}) } as Record<string, string>,
        subtitle: { ...baseBrand.subtitle, ...(overrides.brand.subtitle ?? {}) } as Record<
          string,
          number | string
        >,
        watermark: { ...baseBrand.watermark, ...(overrides.brand.watermark ?? {}) } as Record<
          string,
          number | string
        >,
      }
    : baseBrand;

  const baseOverlay = createNeutralOverlayTokens(mergedBrand);
  const mergedOverlay: OverlayBrandTokens = overrides?.overlayTokens
    ? { ...baseOverlay, ...overrides.overlayTokens }
    : baseOverlay;

  const config: ProjectConfig = {
    id: overrides?.id ?? 'universal-default',
    locale: overrides?.locale ?? 'en-US',
    defaultArtDirection: overrides?.defaultArtDirection ?? 'expressive-cinematic-realism',
    defaultThemeId: overrides?.defaultThemeId ?? 'natural-daylight',
    defaultRenderPresetId: overrides?.defaultRenderPresetId ?? 'landscape-1080p',
    brand: mergedBrand,
    overlayTokens: mergedOverlay,
    styles: { ...CORE_STYLE_PROFILES, ...(overrides?.styles ?? {}) },
    themes: { ...CORE_LIGHTING_PROFILES, ...(overrides?.themes ?? {}) },
    renderPresets: { ...DEFAULT_RENDER_PRESETS, ...(overrides?.renderPresets ?? {}) },
    characterTemplates: { ...(overrides?.characterTemplates ?? {}) },
    validators: [...(overrides?.validators ?? [])],
    strings: overrides?.strings ? { ...overrides.strings } : {},
  };

  return deepFreeze(config);
}

/**
 * Deterministic resolver returning a deeply frozen `ProjectConfig` without mutating inputs
 * or module-level state (safe across parallel worker executions).
 */
export function resolveProjectConfig(partial?: PartialProjectConfig): Readonly<ProjectConfig> {
  return createNeutralProjectConfig(partial);
}
