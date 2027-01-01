export * from '../../../engine/core/brandTokens';

import {
  BTD_BRAND_TAG,
  BTD_COLORS,
  BTD_FONTS,
  BTD_SERIES_TITLE,
  BTD_SUBTITLE_DEFAULTS,
  BTD_TAGLINE,
  BTD_WATERMARK_DEFAULTS,
} from '../../../engine/core/brandTokens';
import type { BrandTokenConfig } from '../../../Engine3D/Core/contracts/projectConfig';

export const BTD_BRAND_TOKEN_CONFIG: BrandTokenConfig = Object.freeze({
  brandTag: BTD_BRAND_TAG,
  seriesTitle: BTD_SERIES_TITLE,
  tagline: BTD_TAGLINE,
  fonts: Object.freeze({
    display: BTD_FONTS.display,
    subtitle: BTD_FONTS.subtitle,
    body: BTD_FONTS.body,
    editorial: BTD_SUBTITLE_DEFAULTS.editorialFontFamily,
    googleFontsUrl: BTD_FONTS.googleFontsCssUrl,
  }),
  colors: Object.freeze({
    text: BTD_COLORS.cloudWhite,
    accent: BTD_COLORS.fajrApricot,
    secondaryAccent: BTD_COLORS.sunriseBlush,
    backdrop: BTD_COLORS.subtitleScrimRgba,
    stroke: BTD_COLORS.subtitleScrimHex,
    border: BTD_SUBTITLE_DEFAULTS.borderColor,
    badgeBg: BTD_SUBTITLE_DEFAULTS.badgeBgColor,
    badgeText: BTD_SUBTITLE_DEFAULTS.badgeTextColor,
    deepFajrIndigo: BTD_COLORS.deepFajrIndigo,
    twilightSlate: BTD_COLORS.twilightSlate,
    fajrHorizonBlue: BTD_COLORS.fajrHorizonBlue,
    morningMist: BTD_COLORS.morningMist,
  }),
  subtitle: Object.freeze({
    defaultStyle: BTD_SUBTITLE_DEFAULTS.defaultStyle,
    bottomPx: BTD_SUBTITLE_DEFAULTS.portraitBottomPx,
    portraitFontSizePx: BTD_SUBTITLE_DEFAULTS.portraitFontSizePx,
    landscapeFontSizePx: BTD_SUBTITLE_DEFAULTS.landscapeFontSizePx,
    squareFontSizePx: BTD_SUBTITLE_DEFAULTS.squareFontSizePx,
    strokeWidthPx: BTD_SUBTITLE_DEFAULTS.strokeWidthPx,
  }),
  watermark: Object.freeze({
    topPx: BTD_WATERMARK_DEFAULTS.portraitTopPx,
    leftPx: BTD_WATERMARK_DEFAULTS.portraitLeftPx,
    fontSizePx: BTD_WATERMARK_DEFAULTS.fontSizePx,
    opacity: BTD_WATERMARK_DEFAULTS.opacity,
  }),
});
