---
name: animation-preview-generation
description: Render automated JPEG still QA sheets and lightweight animated GIF previews from Remotion compositions into docs/assets/previews/ with timing metrics.
---

# Animation Preview Generation

## Purpose
Generate reproducible visual QA stills and short GIF loops across characters, animals, vehicles, props, environments, and cinematic showcases with recorded render metrics.

## Key APIs & File Paths
- `scripts/generate-previews.mjs`: automated CLI preview runner
- Output folders: `docs/assets/previews/{characters,animals,vehicles,props,environments,cinematic}/`
- Metrics output: `docs/assets/previews/render-metrics.json`

## Minimal Usage
```bash
# Render all stills + animated GIF previews
node scripts/generate-previews.mjs

# Fast still-only QA pass
node scripts/generate-previews.mjs --stills-only

# Single custom still or GIF
npx remotion still src/index.ts <CompId> "docs/assets/previews/out.jpg" --frame=35 --image-format=jpeg --jpeg-quality=86 --gl=angle --log=error
npx remotion render src/index.ts <CompId> "docs/assets/previews/out.gif" --frames=0-35 --scale=0.35 --codec=gif --every-nth-frame=2 --gl=angle --log=error
```

## Configuration Options
- Stills: `--image-format=jpeg`, `--jpeg-quality=86`, `--frame=<n>`, `--gl=angle`.
- GIFs: `--codec=gif`, `--frames=0-35`, `--scale=0.35`, `--every-nth-frame=2`.
- Flag: `--stills-only` skips GIF encoding for rapid iteration.
- Metrics JSON records `kind`, `id`, `out`, `elapsedMs`, and `sizeKb` per asset.

## Determinism Rule
Remotion captures each frame independently from `useCurrentFrame()`, guaranteeing identical stills and GIFs across repeated runs when `useFrame()` and `Math.random()` are absent.

## Performance Notes
- Use `--scale=0.35` and `--every-nth-frame=2` on GIF previews to keep file sizes small for docs and PR review.
- Run `--stills-only` first when checking camera framing, lighting, attire, or safe-zone placement.
- Note: only execute render commands when the user explicitly requests rendering/preview generation.

