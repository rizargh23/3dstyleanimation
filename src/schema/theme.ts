/**
 * Theme-Adaptive Color Grading, Lighting & Finishing Schema (v3.4)
 * Supports the flagship `fajr-dawn` BTD brand theme + 6 historical documentary themes
 * + 2 interior storytelling themes + 4 hard-surface / tech history environment themes.
 */

export type ThemePresetId =
  | 'fajr-dawn'
  | 'daylight-clean'
  | 'warm-documentary'
  | 'golden-hour'
  | 'historical-archive'
  | 'editorial-pastel'
  | 'moody-crisis'
  // v3.4 Interior Storytelling Themes:
  | 'warm-study-afternoon'
  | 'candlelit-interior-night'
  // v3.2 Technology, Aerospace & Maritime History Themes:
  | 'high-altitude-sky'
  | 'studio-blueprint'
  | 'hangar-tarmac'
  | 'open-ocean';

export type SubtitleStyleId =
  | 'cinematic-stroke'
  | 'subdued-karaoke'
  | 'editorial-serif'
  | 'inline-marker'
  | 'clean-pill';

export type OutlineLayer = 'hero' | 'prop' | 'environment' | 'none';

export type CutawayVisualTheme = 'parchment' | 'blueprint' | 'clean-editorial';

export interface FinishingConfig {
  vignetteOpacity: number; // 0.06 (daylight-clean) .. 0.48 (moody-crisis)
  filmGrainOpacity: number; // 0.015 .. 0.065 (deterministic per frame + prng)
  gradeTintColor: string;
  gradeTintOpacity: number; // subtle soft-light/screen tint
  softGlowIntensity: number; // subtle emissive-friendly radial bloom accent
}

export interface ThemePaletteSpec {
  id: ThemePresetId;
  label: string;
  // Sky & Fog (fogExp2)
  bgColor: string;
  skyZenith: string;
  skyMid: string;
  skyHorizon: string;
  horizonGlow: string;
  starOpacity: number;
  fogColor: string;
  fogDensity: number;
  fogNear: number;
  fogFar: number;
  // 3-Point Documentary Lighting (calibrated to avoid pure #000000 / #FFFFFF)
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  keyColor: string;
  keyIntensity: number;
  keyPosition: [number, number, number];
  fillColor: string;
  fillIntensity: number;
  fillPosition: [number, number, number];
  rimColor: string;
  rimIntensity: number;
  rimPosition: [number, number, number];
  exposure: number;
  // Toon Shader Mood
  shadowTint: string;
  shadowStrength: number;
  shaderRimColor: string;
  shaderRimIntensity: number;
  shaderRimPower: number;
  outlineColor: string;
  // Editorial Overlays & Cutaway Accents (synced to BTD Fajr Sky Brand Tokens)
  accentColor: string;
  secondaryAccentColor?: string;
  subtitleTextColor: string;
  subtitleHighlightColor?: string;
  subtitleBackdropColor: string;
  cutawayStyle: CutawayVisualTheme;
  cutawayPaperColor: string;
  cutawayInkColor: string;
  // Volumetric cone visibility default for practical lights
  volumetricOpacity: number;
  // 2D Cinematic Finishing Layer
  finishing: FinishingConfig;
}
