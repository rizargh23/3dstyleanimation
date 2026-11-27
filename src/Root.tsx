import React from 'react';
import { Composition } from 'remotion';
import {
  CharacterLineup16x9,
  CharacterShowcase916,
  ExpressionSheet16x9,
} from './scenes/CharacterShowcase';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="CharacterShowcase916"
        component={CharacterShowcase916}
        durationInFrames={360}
        fps={30}
        width={1080}
        height={1920}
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
    </>
  );
};
