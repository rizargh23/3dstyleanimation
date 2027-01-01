/**
 * @deprecated Compatibility barrel preserving 100% of Engine3D v5.0.0 root exports
 * for all existing BeforeTheDawn episodes through `6.x`.
 * Prefer subpath imports in new code:
 *   `3dstyleanimation/core`, `/characters`, `/assets`, `/art-direction`, `/production`, `/projects/before-the-dawn`
 */
export * from '../engine';
export * from '../overlays';
export {
  type SceneExtraRenderContext,
  StoryboardRunner,
  type StoryboardRunnerProps,
} from '../scenes/StoryboardRunner';
export * from '../schema';
export * from '../templates';
