import type { ProjectConfig } from '../../Core/contracts/projectConfig';
import { createNeutralProjectConfig } from '../../Core/config/projectConfig';
import type { EpisodeStoryboard3D } from '../../../schema/storyboard';

export type ProjectStoryboardInput = Omit<
  EpisodeStoryboard3D,
  'seriesTitle' | 'tagline' | 'watermarkLabel' | 'theme' | 'shadowQuality' | 'fps' | 'width' | 'height'
> & {
  seriesTitle?: string;
  tagline?: string;
  watermarkLabel?: string;
  theme?: string;
  shadowQuality?: EpisodeStoryboard3D['shadowQuality'];
  fps?: number;
  width?: number;
  height?: number;
};

/**
 * Brand-neutral V6 project storyboard builder.
 * Defaults to neutral canvas (`1920x1080`, `30 fps`), empty watermark (`""`),
 * and `'natural-daylight'` theme — zero client-specific tokens baked in.
 */
export function createProjectStoryboard(
  input: ProjectStoryboardInput,
  projectConfig?: ProjectConfig
): EpisodeStoryboard3D {
  const cfg = projectConfig ?? createNeutralProjectConfig();
  const preset =
    cfg.renderPresets[cfg.defaultRenderPresetId] ??
    Object.values(cfg.renderPresets)[0] ?? {
      width: 1920,
      height: 1080,
      fps: 30,
    };

  return {
    ...(input as EpisodeStoryboard3D),
    seriesTitle: input.seriesTitle ?? cfg.brand.seriesTitle,
    tagline: input.tagline ?? cfg.brand.tagline,
    watermarkLabel: input.watermarkLabel ?? cfg.brand.brandTag,
    theme: (input.theme ?? cfg.defaultThemeId) as EpisodeStoryboard3D['theme'],
    subtitleStyle:
      input.subtitleStyle ??
      ((cfg.brand.subtitle.defaultStyle as EpisodeStoryboard3D['subtitleStyle']) ||
        'cinematic-stroke'),
    shadowQuality: input.shadowQuality ?? 'standard',
    fps: input.fps ?? preset.fps,
    width: input.width ?? preset.width,
    height: input.height ?? preset.height,
  };
}
