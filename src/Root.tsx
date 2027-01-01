import type React from 'react';
import { Composition } from 'remotion';
import { HDRCalibrationScene } from './Engine3D/Production/benchmarks/HDRCalibrationScene';
import {
  BenchmarkA_HeroAnatomy,
  BenchmarkB_ExpressionsLighting,
  BenchmarkC_WardrobeFabrics,
  BenchmarkD_StyleProfiles,
  BenchmarkE_EnvironmentAtmosphere,
  BenchmarkF_MotionPhysics,
} from './Engine3D/Production/benchmarks/BenchmarkGallery';
import { computeEpisodeDurationInFrames } from './schema/validate';
import {
  AnimalShowcase16x9,
  CinematicRenderingShowcase16x9,
  HistoricalPropsShowcase16x9,
  HistoricalVehicleShowcase16x9,
  IntegratedCinematicDemo16x9,
  IntegratedCinematicDemo916,
} from './scenes/CinematicV4Showcases';
import {
  RealismAnatomyComparison16x9,
  RealismAnimalBiomechanics16x9,
  RealismIntegratedShowcase16x9,
  RealismIntegratedShowcase916,
  RealismInteraction16x9,
  RealismVehiclePhysics16x9,
  RealismWalkRun16x9,
} from './scenes/RealismV5Showcases';
import {
  AlpineShowcase916,
  CharacterLineup16x9,
  ExpressionSheet16x9,
  SkinToneSheet16x9,
  ThemeComparison16x9,
  WardrobeShowcase16x9,
} from './scenes/ShowcaseMatrices';
import { StoryboardRunner } from './scenes/StoryboardRunner';
import {
  AviationBlueprintSheet16x9,
  PrototypeAviationTech916,
  PrototypeGadgetMech916,
} from './scenes/TechShowcaseCompositions';
import {
  CHARACTER_SHOWCASE_16X9,
  CHARACTER_SHOWCASE_916,
} from './storyboards/character-showcase';
import { BTD_EPISODE_TEMPLATE_916 } from './storyboards/episode-template';
import {
  PROTOTYPE_AVIATION_TECH_916,
  PROTOTYPE_GADGET_MECH_916,
} from './storyboards/tech-prototypes';

const EpisodeTemplate916Composition: React.FC = () => (
  <StoryboardRunner episode={BTD_EPISODE_TEMPLATE_916} />
);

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
        id="EpisodeTemplate916"
        component={EpisodeTemplate916Composition}
        durationInFrames={computeEpisodeDurationInFrames(BTD_EPISODE_TEMPLATE_916)}
        fps={BTD_EPISODE_TEMPLATE_916.fps}
        width={BTD_EPISODE_TEMPLATE_916.width}
        height={BTD_EPISODE_TEMPLATE_916.height}
      />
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
        id="PrototypeAviationTech916"
        component={PrototypeAviationTech916}
        durationInFrames={computeEpisodeDurationInFrames(PROTOTYPE_AVIATION_TECH_916)}
        fps={PROTOTYPE_AVIATION_TECH_916.fps}
        width={PROTOTYPE_AVIATION_TECH_916.width}
        height={PROTOTYPE_AVIATION_TECH_916.height}
      />
      <Composition
        id="PrototypeGadgetMech916"
        component={PrototypeGadgetMech916}
        durationInFrames={computeEpisodeDurationInFrames(PROTOTYPE_GADGET_MECH_916)}
        fps={PROTOTYPE_GADGET_MECH_916.fps}
        width={PROTOTYPE_GADGET_MECH_916.width}
        height={PROTOTYPE_GADGET_MECH_916.height}
      />
      <Composition
        id="AviationBlueprintSheet16x9"
        component={AviationBlueprintSheet16x9}
        durationInFrames={60}
        fps={30}
        width={1920}
        height={1080}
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
      <Composition
        id="WardrobeShowcase16x9"
        component={WardrobeShowcase16x9}
        durationInFrames={90}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="AlpineShowcase916"
        component={AlpineShowcase916}
        durationInFrames={90}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="IntegratedCinematicDemo16x9"
        component={IntegratedCinematicDemo16x9}
        durationInFrames={120}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="IntegratedCinematicDemo916"
        component={IntegratedCinematicDemo916}
        durationInFrames={120}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="AnimalShowcase16x9"
        component={AnimalShowcase16x9}
        durationInFrames={90}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="HistoricalVehicleShowcase16x9"
        component={HistoricalVehicleShowcase16x9}
        durationInFrames={90}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="HistoricalPropsShowcase16x9"
        component={HistoricalPropsShowcase16x9}
        durationInFrames={90}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="CinematicRenderingShowcase16x9"
        component={CinematicRenderingShowcase16x9}
        durationInFrames={90}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="RealismAnatomyComparison16x9"
        component={RealismAnatomyComparison16x9}
        durationInFrames={90}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="RealismWalkRun16x9"
        component={RealismWalkRun16x9}
        durationInFrames={90}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="RealismInteraction16x9"
        component={RealismInteraction16x9}
        durationInFrames={90}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="RealismAnimalBiomechanics16x9"
        component={RealismAnimalBiomechanics16x9}
        durationInFrames={90}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="RealismVehiclePhysics16x9"
        component={RealismVehiclePhysics16x9}
        durationInFrames={90}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="RealismIntegratedShowcase16x9"
        component={RealismIntegratedShowcase16x9}
        durationInFrames={120}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="RealismIntegratedShowcase916"
        component={RealismIntegratedShowcase916}
        durationInFrames={120}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="BenchmarkA-HeroAnatomy"
        component={BenchmarkA_HeroAnatomy}
        durationInFrames={60}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="BenchmarkB-ExpressionsLighting"
        component={BenchmarkB_ExpressionsLighting}
        durationInFrames={60}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="BenchmarkC-WardrobeFabrics"
        component={BenchmarkC_WardrobeFabrics}
        durationInFrames={60}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="BenchmarkD-StyleProfiles"
        component={BenchmarkD_StyleProfiles}
        durationInFrames={60}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="BenchmarkE-EnvironmentAtmosphere"
        component={BenchmarkE_EnvironmentAtmosphere}
        durationInFrames={60}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="BenchmarkF-MotionPhysics"
        component={BenchmarkF_MotionPhysics}
        durationInFrames={60}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="HDRCalibration16x9"
        component={HDRCalibrationScene}
        durationInFrames={30}
        fps={30}
        width={1920}
        height={1080}
      />
    </>
  );
};
