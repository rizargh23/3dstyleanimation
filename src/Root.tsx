import type React from 'react';
import { Composition } from 'remotion';
import { computeEpisodeDurationInFrames } from './schema/validate';
import {
  CharacterLineup16x9,
  ExpressionSheet16x9,
  SkinToneSheet16x9,
  ThemeComparison16x9,
} from './scenes/ShowcaseMatrices';
import { StoryboardRunner } from './scenes/StoryboardRunner';
import {
  CHARACTER_SHOWCASE_16X9,
  CHARACTER_SHOWCASE_916,
} from './storyboards/character-showcase';

const Showcase916Composition: React.FC = () => (
  <StoryboardRunner episode={CHARACTER_SHOWCASE_916} />
);

const Showcase16x9Composition: React.FC = () => (
  <StoryboardRunner episode={CHARACTER_SHOWCASE_16X9} />
);

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="CharacterShowcase916"
        component={Showcase916Composition}
        durationInFrames={computeEpisodeDurationInFrames(CHARACTER_SHOWCASE_916)}
        fps={CHARACTER_SHOWCASE_916.fps}
        width={CHARACTER_SHOWCASE_916.width}
        height={CHARACTER_SHOWCASE_916.height}
      />
      <Composition
        id="CharacterShowcase16x9"
        component={Showcase16x9Composition}
        durationInFrames={computeEpisodeDurationInFrames(CHARACTER_SHOWCASE_16X9)}
        fps={CHARACTER_SHOWCASE_16X9.fps}
        width={CHARACTER_SHOWCASE_16X9.width}
        height={CHARACTER_SHOWCASE_16X9.height}
      />
      <Composition
        id="CharacterLineup16x9"
        component={CharacterLineup16x9}
        durationInFrames={90}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="ExpressionSheet16x9"
        component={ExpressionSheet16x9}
        durationInFrames={60}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="SkinToneSheet16x9"
        component={SkinToneSheet16x9}
        durationInFrames={60}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="ThemeComparison16x9"
        component={ThemeComparison16x9}
        durationInFrames={90}
        fps={30}
        width={1920}
        height={1080}
      />
    </>
  );
};
