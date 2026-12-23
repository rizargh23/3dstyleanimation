/**
 * Global Brand Design Tokens & Default Configuration (v3.3)
 * Single Source of Truth derived from `design/BeforeTheDawn-Brand-Identity.figcraft`:
 * - Option D Split-Horizon Master Identity
 * - Fajr Sky Color Palette (WCAG 2.1 AA/AAA verified)
 * - Typography System: Poppins (Primary / Display / Subtitles) + Inter (Body / Archival Data)
 * - Compact UI Brand Tag / Corner Watermark: "BTD"
 */

export const BTD_BRAND_TAG = 'BTD' as const;
export const BTD_SERIES_TITLE = 'BEFORE THE DAWN' as const;
export const BTD_TAGLINE = 'Mengungkap kisah di balik sejarah.' as const;

export const BTD_COLORS = {
  // 01. Primary Dark (Fajr Sky)
  deepFajrIndigo: '#131B2E',
  twilightSlate: '#1B2740',
  fajrHorizonBlue: '#2E4369',
  cardSurface: '#19243C',
  cardBorder: '#2B3C60',
  divider: '#263656',
  subtitleScrimHex: '#0E1525',
  subtitleScrimRgba: 'rgba(14, 21, 37, 0.88)',

  // 01b. Dawn Accents (First Light)
  fajrApricot: '#E8A86B',
  sunriseBlush: '#D9856C',
  warmTerracotta: '#A85B2A',
  warmTerracottaBar: '#C47A42',

  // 02. Archival Neutrals (WCAG AA/AAA Verified)
  morningMist: '#F6F3EE',
  cloudWhite: '#F4F6FA',
  mistySkySlate: '#9BB0CE',
  softIceText: '#CBD8EC',
  beforeEyebrow: '#CFD9EC',
  twilightInk: '#1A2338',
  duskSlate: '#4A5A78',
  mutedMeta: '#7D93B8',

  // 03. 3D Diorama Lighting Mood Support
  moodDesertDaylight: '#E5B576',
  moodNightMoonlight: '#5A78A8',
  moodTorchlightEmber: '#E0834A',
  moodFlashbackTwilight: '#A799C4',
} as const;

export const BTD_FONTS = {
  /** Primary typeface: Display, Logo, Headings, Badges & 9:16 Subtitles */
  display: '"Poppins", "Inter", system-ui, -apple-system, sans-serif',
  /** Subtitle typeface: Poppins Bold (700) */
  subtitle: '"Poppins", "Inter", system-ui, -apple-system, sans-serif',
  /** Secondary typeface: Body copy, Archival notes, Citations & Cutaway legends */
  body: '"Inter", "Poppins", system-ui, -apple-system, sans-serif',
  /** Official Google Fonts stylesheet URL for Poppins (400/600/700 + Italic) & Inter (400/500/600/700) */
  googleFontsCssUrl:
    'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Poppins:ital,wght@0,400;0,600;0,700;1,400&display=swap',
} as const;

export const BTD_SUBTITLE_DEFAULTS = {
  /** v3.4 Default: Option 1 Clean No-Box Stroke & Soft Shadow */
  defaultStyle: 'cinematic-stroke' as const,
  fontFamily: BTD_FONTS.subtitle,
  badgeFontFamily: BTD_FONTS.display,
  editorialFontFamily: 'Georgia, "Times New Roman", "Palatino Linotype", serif',
  fontWeight: 800,
  /** 52–58px spec @ 1080x1920 (scaled 1.06x = 57px on Option 1 cinematic-stroke) */
  portraitFontSizePx: 54,
  landscapeFontSizePx: 48,
  squareFontSizePx: 46,
  /** Safe vertical range Y = 1240..1420px on 9:16 canvas -> bottom = 500px */
  portraitBottomPx: 500,
  textColor: BTD_COLORS.cloudWhite,
  highlightColor: BTD_COLORS.fajrApricot,
  strokeColor: BTD_COLORS.subtitleScrimHex,
  strokeWidthPx: 4.5,
  activeWordScale: 1.05,
  /** Harmonious Fajr Sky per-speaker accent tokens */
  speakerAccents: {
    primary: BTD_COLORS.fajrApricot,
    secondary: BTD_COLORS.sunriseBlush,
    source: BTD_COLORS.mistySkySlate,
    warm: BTD_COLORS.moodDesertDaylight,
  },
  /** Retained for 'clean-pill' / 'inline-marker' presets */
  backdropColor: BTD_COLORS.subtitleScrimRgba,
  borderColor: 'rgba(232, 168, 107, 0.52)',
  borderRadiusPx: 16,
  badgeBgColor: BTD_COLORS.fajrApricot,
  badgeBorderColor: BTD_COLORS.fajrApricot,
  badgeTextColor: BTD_COLORS.deepFajrIndigo,
  badgeRadiusPx: 8,
} as const;

export const BTD_WATERMARK_DEFAULTS = {
  /** Mandatory compact UI brand tag (never "BeforeTheDawn") */
  tag: BTD_BRAND_TAG,
  /** Official 9:16 top-left safe position (below TikTok/Reels/Shorts top UI) */
  portraitTopPx: 240,
  portraitLeftPx: 48,
  fontFamily: BTD_FONTS.display,
  fontWeight: 700,
  fontSizePx: 20,
  textColor: BTD_COLORS.cloudWhite,
  accentColor: BTD_COLORS.fajrApricot,
  backdropColor: 'rgba(19, 27, 46, 0.76)',
  borderColor: 'rgba(232, 168, 107, 0.58)',
  borderRadiusPx: 12,
  opacity: 0.84,
} as const;

const LEGACY_BRAND_TAG_REGEX = /^@?before[\s_-]*the[\s_-]*dawn$/i;

/**
 * Normalizes UI watermark/tag text so legacy "BeforeTheDawn" / "@BeforeTheDawn" / "BEFORE THE DAWN"
 * tags automatically standardize to "BTD", while defaulting omitted tags to "BTD" for every new project.
 * Pass an explicit empty string `""` only if a scene intentionally hides the corner watermark.
 */
export function normalizeBrandTag(label?: string): string {
  if (label === undefined) {
    return BTD_BRAND_TAG;
  }
  const trimmed = label.trim();
  if (!trimmed) {
    return '';
  }
  if (LEGACY_BRAND_TAG_REGEX.test(trimmed)) {
    return BTD_BRAND_TAG;
  }
  return trimmed;
}
