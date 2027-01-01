import type { LightingProfile } from './lighting';
import type { StyleProfile, StyleProfileId } from './styleProfile';
import type { QualityTierId } from './types';

export interface BrandTokenConfig {
  /** Empty string disables corner watermark (universal neutral default). */
  brandTag: string;
  seriesTitle: string;
  tagline: string;
  fonts: {
    display: string;
    subtitle: string;
    body: string;
    editorial: string;
    googleFontsUrl?: string;
  };
  colors: Readonly<Record<string, string>>;
  subtitle: Readonly<Record<string, number | string>>;
  watermark: Readonly<Record<string, number | string>>;
}

export interface OverlayBrandTokens {
  brandTag: string;
  seriesTitle: string;
  tagline: string;
  displayFont: string;
  subtitleFont: string;
  bodyFont: string;
  editorialFont: string;
  googleFontsUrl?: string;
  textColor: string;
  accentColor: string;
  secondaryAccentColor: string;
  backdropColor: string;
  strokeColor: string;
  borderColor: string;
  badgeBgColor: string;
  badgeTextColor: string;
  watermarkTopPx: number;
  watermarkLeftPx: number;
  watermarkFontSizePx: number;
  watermarkOpacity: number;
  subtitleBottomPx: number;
  subtitlePortraitFontSizePx: number;
  subtitleLandscapeFontSizePx: number;
  subtitleSquareFontSizePx: number;
  subtitleStrokeWidthPx: number;
}

export interface RenderPresetConfig {
  id: string;
  width: number;
  height: number;
  fps: number;
  qualityProfile: QualityTierId;
}

export interface ValidationIssueV6 {
  level: 'error' | 'warning';
  code?: string;
  path: string;
  message: string;
}

export interface EditorialPolicyValidatorContext {
  episode: unknown;
}

export interface EditorialPolicyValidator {
  id: string;
  description: string;
  validate(ctx: EditorialPolicyValidatorContext): ValidationIssueV6[];
}

export interface ProjectConfig {
  id: string;
  locale: string;
  defaultArtDirection: StyleProfileId;
  defaultThemeId: string;
  defaultRenderPresetId: string;
  brand: BrandTokenConfig;
  overlayTokens: OverlayBrandTokens;
  styles?: Readonly<Record<string, StyleProfile>>;
  themes: Readonly<Record<string, LightingProfile>>;
  renderPresets: Readonly<Record<string, RenderPresetConfig>>;
  characterTemplates: Readonly<Record<string, unknown>>;
  validators: ReadonlyArray<EditorialPolicyValidator>;
  strings?: Readonly<Record<string, string>>;
}
