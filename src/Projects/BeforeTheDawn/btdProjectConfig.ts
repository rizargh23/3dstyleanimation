import { resolveProjectConfig } from '../../Engine3D/Core/config/projectConfig';
import type { ProjectConfig } from '../../Engine3D/Core/contracts/projectConfig';
import { BTD_BRAND_TOKEN_CONFIG } from './brand/btdTokens';
import { BTD_LOCALE_ID } from './locale/id';
import { btdEditorialValidators } from './policies/btdValidators';
import { BTD_LIGHTING_PROFILES } from './themes/btdThemes';

/**
 * BeforeTheDawn client configuration pack.
 * All BTD defaults (`fajr-dawn`, `9:16 1080x1920`, `'BTD'` watermark, Poppins/Inter,
 * Indonesian copy, Dual-Policy & attire guardrails) live strictly here.
 */
export const BTD_PROJECT_CONFIG: Readonly<ProjectConfig> = resolveProjectConfig({
  id: 'before-the-dawn',
  locale: 'id-ID',
  defaultArtDirection: 'expressive-cinematic-realism',
  defaultThemeId: 'fajr-dawn',
  defaultRenderPresetId: 'portrait-1080x1920',
  brand: BTD_BRAND_TOKEN_CONFIG,
  themes: BTD_LIGHTING_PROFILES,
  validators: btdEditorialValidators,
  strings: BTD_LOCALE_ID,
});
