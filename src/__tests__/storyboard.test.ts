import { describe, expect, it } from 'vitest';
import { computeEpisodeDurationInFrames, validateStoryboard } from '../schema/validate';
import {
  CHARACTER_SHOWCASE_16X9,
  CHARACTER_SHOWCASE_916,
} from '../storyboards/character-showcase';
import { BTD_EPISODE_TEMPLATE_916 } from '../storyboards/episode-template';

describe('storyboard schema validation & duration scheduling', () => {
  it('validates built-in 9:16, 16:9 showcase, and canonical BTD episode template with zero errors', () => {
    const res916 = validateStoryboard(CHARACTER_SHOWCASE_916);
    expect(res916.valid).toBe(true);
    expect(res916.issues.filter((i) => i.level === 'error')).toHaveLength(0);
    expect(computeEpisodeDurationInFrames(CHARACTER_SHOWCASE_916)).toBe(510);

    const res169 = validateStoryboard(CHARACTER_SHOWCASE_16X9);
    expect(res169.valid).toBe(true);
    expect(computeEpisodeDurationInFrames(CHARACTER_SHOWCASE_16X9)).toBe(510);

    const resTemplate = validateStoryboard(BTD_EPISODE_TEMPLATE_916);
    expect(resTemplate.valid).toBe(true);
    expect(resTemplate.issues.filter((i) => i.level === 'error')).toHaveLength(0);
    expect(BTD_EPISODE_TEMPLATE_916.watermarkLabel).toBe('BTD');
    expect(BTD_EPISODE_TEMPLATE_916.theme).toBe('fajr-dawn');
  });

  it('rejects facial characters in islamic-history episodes (Dual-Policy guardrail)', () => {
    const broken = {
      ...CHARACTER_SHOWCASE_916,
      pillar: 'islamic-history' as const,
    };
    const res = validateStoryboard(broken);
    expect(res.valid).toBe(false);
    expect(res.issues.some((i) => i.message.includes('Islamic History'))).toBe(true);
  });

  it('rejects unknown characterId and invalid mount references in placements', () => {
    const broken = {
      ...CHARACTER_SHOWCASE_916,
      scenes: [
        {
          ...CHARACTER_SHOWCASE_916.scenes[0],
          stage: {
            ...CHARACTER_SHOWCASE_916.scenes[0].stage,
            mounts: [],
          },
          placements: [
            {
              characterId: 'NON_EXISTENT',
              startPosition: [0, 0, 0] as [number, number, number],
              rotationY: 0,
              action: 'idle' as const,
              mountedOnId: 'missing-horse',
            },
          ],
        },
      ],
    };
    const res = validateStoryboard(broken);
    expect(res.valid).toBe(false);
    expect(res.issues.some((i) => i.message.includes('Unknown characterId'))).toBe(true);
    expect(res.issues.some((i) => i.message.includes('mountedOnId'))).toBe(true);
  });

  it('flags invalid subtitle timing and duplicate sceneIds', () => {
    const broken = {
      ...CHARACTER_SHOWCASE_916,
      scenes: [
        {
          ...CHARACTER_SHOWCASE_916.scenes[0],
          subtitleChunks: [{ text: 'BAD', startSec: 2.0, endSec: 1.0 }],
        },
        CHARACTER_SHOWCASE_916.scenes[0],
      ],
    };
    const res = validateStoryboard(broken);
    expect(res.valid).toBe(false);
    expect(res.issues.some((i) => i.message.includes('Duplicate sceneId'))).toBe(true);
    expect(res.issues.some((i) => i.message.includes('endSec'))).toBe(true);
  });
});
