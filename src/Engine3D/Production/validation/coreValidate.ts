import type {
  EditorialPolicyValidator,
  ValidationIssueV6,
} from '../../Core/contracts/projectConfig';

export interface ProjectStoryboardLike {
  episodeId?: string;
  title?: string;
  theme?: string;
  pillar?: string;
  fps?: number;
  width?: number;
  height?: number;
  characters: Record<
    string,
    {
      characterId: string;
      skinTone?: string;
      headMode?: string;
      facialSpec?: unknown;
    }
  >;
  scenes: Array<{
    sceneId: string;
    theme?: string;
    durationSeconds: number;
    placements?: Array<{ characterId: string }>;
  }>;
}

export interface CoreValidateOptions {
  /** Optional pluggable editorial/project policy validators (none run by default in core). */
  validators?: ReadonlyArray<EditorialPolicyValidator>;
  /** Optional set of allowed theme IDs. When omitted, any non-empty string theme is accepted. */
  knownThemes?: ReadonlySet<string>;
}

export interface CoreValidationResult {
  valid: boolean;
  errors: ValidationIssueV6[];
  warnings: ValidationIssueV6[];
  issues: ValidationIssueV6[];
}

/**
 * Brand-neutral structural storyboard validator.
 * Contains zero hardcoded project/religious/editorial policies — pass project rules via `options.validators`.
 */
export function validateProjectStoryboard(
  episode: ProjectStoryboardLike,
  options: CoreValidateOptions = {}
): CoreValidationResult {
  const issues: ValidationIssueV6[] = [];

  if (episode.theme && options.knownThemes && !options.knownThemes.has(episode.theme)) {
    issues.push({
      level: 'error',
      code: 'UNKNOWN_THEME',
      path: 'theme',
      message: `Unknown episode theme "${episode.theme}".`,
    });
  }

  if (!episode.scenes || episode.scenes.length === 0) {
    issues.push({
      level: 'error',
      code: 'EMPTY_SCENES',
      path: 'scenes',
      message: 'Storyboard must have at least one scene.',
    });
  }

  for (const [key, char] of Object.entries(episode.characters ?? {})) {
    if (char.characterId !== key) {
      issues.push({
        level: 'warning',
        code: 'CHARACTER_ID_MISMATCH',
        path: `characters.${key}`,
        message: `Key "${key}" does not match character.characterId "${char.characterId}".`,
      });
    }
  }

  const seenSceneIds = new Set<string>();
  (episode.scenes ?? []).forEach((scene, sIdx) => {
    const prefix = `scenes[${sIdx}](${scene.sceneId})`;
    if (seenSceneIds.has(scene.sceneId)) {
      issues.push({
        level: 'error',
        code: 'DUPLICATE_SCENE_ID',
        path: `${prefix}.sceneId`,
        message: `Duplicate sceneId "${scene.sceneId}".`,
      });
    }
    seenSceneIds.add(scene.sceneId);

    if (scene.theme && options.knownThemes && !options.knownThemes.has(scene.theme)) {
      issues.push({
        level: 'error',
        code: 'UNKNOWN_SCENE_THEME',
        path: `${prefix}.theme`,
        message: `Unknown scene theme "${scene.theme}".`,
      });
    }

    if (scene.durationSeconds <= 0 || !Number.isFinite(scene.durationSeconds)) {
      issues.push({
        level: 'error',
        code: 'INVALID_DURATION',
        path: `${prefix}.durationSeconds`,
        message: 'durationSeconds must be > 0.',
      });
    }

    for (const p of scene.placements ?? []) {
      if (!(p.characterId in (episode.characters ?? {}))) {
        issues.push({
          level: 'error',
          code: 'MISSING_CHARACTER',
          path: `${prefix}.placements`,
          message: `Placement references unknown characterId "${p.characterId}".`,
        });
      }
    }
  });

  if (options.validators && options.validators.length > 0) {
    for (const validator of options.validators) {
      const extra = validator.validate({ episode });
      for (const issue of extra) {
        issues.push(issue);
      }
    }
  }

  const errors = issues.filter((i) => i.level === 'error');
  const warnings = issues.filter((i) => i.level === 'warning');
  return {
    valid: errors.length === 0,
    errors,
    warnings,
    issues,
  };
}
