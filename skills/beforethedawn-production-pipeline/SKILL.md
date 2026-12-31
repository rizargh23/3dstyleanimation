---
name: beforethedawn-production-pipeline
description: Build complete Before the Dawn 9:16 and 16:9 storyboards using 8 scene templates, brand tokens, Option 1 subtitles, Dual-Policy checks, and validators.
---

# Before the Dawn Production Pipeline

## Purpose
Standardize episode authoring from script to validated declarative storyboard while enforcing Fajr Sky branding, typography, subtitles, and historical integrity.

## Key APIs & File Paths
- `src/templates/sceneTemplates.ts`: `createHistoricalEstablishingScene`, `createCharacterDialogueScene`, `createCharacterInteractionScene`, `createAnimalHerdScene`, `createTransportationConvoyScene`, `createEnvironmentalStorytellingScene`, `createHistoricalReconstructionScene`, `createAtmosphericCinematicScene`
- `src/schema/builders.ts`: `createEpisodeStoryboard`, `createScene`, `createTechScene`, `createCutawayScene`, `createEndCardScene`
- `src/schema/validate.ts`: `validateStoryboard`, `validateProductionConsistency`, `computeEpisodeDurationInFrames`
- `src/engine/core/brandTokens.ts`: Fajr Sky palette, `BTD_BRAND_TAG`, `normalizeBrandTag`
- `src/scenes/StoryboardRunner.tsx`: `StoryboardRunner`

## Minimal Usage
```ts
const episode = createEpisodeStoryboard({
  episodeId: 'ep-sample',
  title: 'Episode Title',
  pillar: 'world-history',
  scenes: [
    createHistoricalEstablishingScene({ sceneId: 's1', durationSeconds: 4, narration: '...', subtitleChunks: [], terrain: { kind: 'desert-dunes' } }),
  ],
});
const result = validateStoryboard(episode);
const consistency = validateProductionConsistency(episode);
```

## Configuration Options
- 8 scene templates cover establishing, dialogue, interaction, animal herd, convoy, environmental storytelling, historical reconstruction, and atmospheric cinema.
- Brand defaults (via `createEpisodeStoryboard`): `fajr-dawn` theme, Poppins/Inter via `BrandFontsLoader`, Option 1 `cinematic-stroke` uniform `#F4F6FA` subtitles (safe zone `Y = 1240–1420px`), corner tag `"BTD"` (`X=48, Y=240`).
- Validation checks: Dual-Policy (`faceless` for Islamic History, zero Prophet depiction), attire era authenticity, animal gait plausibility, 9:16 hero safe-zone, and vehicle `eraYear` anachronisms.

## Determinism Rule
Declarative storyboards render strictly through `useCurrentFrame()` inside `<StoryboardRunner>`—zero `useFrame()`, zero `Math.random()`.

## Performance Notes
- Keep agent delivery build-only (no `node_modules`, no unrequested renders) and verify episodes with `validateStoryboard()`, `validateProductionConsistency()`, and `auditShotContinuity()`.

