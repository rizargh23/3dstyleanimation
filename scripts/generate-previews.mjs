#!/usr/bin/env node
/**
 * Automated Engine3D v4.0.0 Preview Pipeline.
 * Renders real stills (JPEG) and animated GIF previews into `docs/assets/previews/<category>/`
 * using Remotion's built-in Chromium ANGLE renderer, and records actual render timings.
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const OUT_ROOT = path.resolve(process.cwd(), 'docs/assets/previews');
const CATEGORIES = ['characters', 'animals', 'vehicles', 'props', 'environments', 'cinematic'];

for (const cat of CATEGORIES) {
  fs.mkdirSync(path.join(OUT_ROOT, cat), { recursive: true });
}

const STILLS = [
  // Characters
  { id: 'WardrobeShowcase16x9', frame: 40, out: 'characters/wardrobe-showcase.jpg' },
  { id: 'CharacterLineup16x9', frame: 45, out: 'characters/character-lineup.jpg' },
  { id: 'ExpressionSheet16x9', frame: 20, out: 'characters/expression-sheet.jpg' },
  { id: 'SkinToneSheet16x9', frame: 10, out: 'characters/skin-tone-sheet.jpg' },
  // Animals
  { id: 'AnimalShowcase16x9', frame: 35, out: 'animals/animal-showcase.jpg' },
  // Vehicles
  { id: 'HistoricalVehicleShowcase16x9', frame: 38, out: 'vehicles/historical-vehicles.jpg' },
  { id: 'AviationBlueprintSheet16x9', frame: 15, out: 'vehicles/aviation-blueprints-7.jpg' },
  // Props & Architecture
  { id: 'HistoricalPropsShowcase16x9', frame: 35, out: 'props/historical-props-architecture.jpg' },
  // Environments
  { id: 'AlpineShowcase916', frame: 35, out: 'environments/alpine-expedition-9x16.jpg' },
  { id: 'CharacterShowcase16x9', frame: 140, out: 'environments/industrial-set-dressing.jpg' },
  // Cinematic & Integrated Demo
  { id: 'IntegratedCinematicDemo16x9', frame: 55, out: 'cinematic/integrated-demo-16x9.jpg' },
  { id: 'IntegratedCinematicDemo916', frame: 55, out: 'cinematic/integrated-demo-9x16.jpg' },
  { id: 'CinematicRenderingShowcase16x9', frame: 35, out: 'cinematic/cinematic-rendering.jpg' },
];

const GIFS = [
  {
    id: 'AnimalShowcase16x9',
    frames: '0-35',
    scale: 0.35,
    out: 'animals/animal-gaits.gif',
  },
  {
    id: 'HistoricalVehicleShowcase16x9',
    frames: '0-35',
    scale: 0.35,
    out: 'vehicles/wagon-motion.gif',
  },
  {
    id: 'IntegratedCinematicDemo16x9',
    frames: '0-44',
    scale: 0.35,
    out: 'cinematic/integrated-demo-preview.gif',
  },
  {
    id: 'CinematicRenderingShowcase16x9',
    frames: '0-35',
    scale: 0.35,
    out: 'cinematic/cinematic-camera.gif',
  },
];

const skipGifs = process.argv.includes('--stills-only');
const metrics = [];

function run(cmd, meta) {
  const t0 = Date.now();
  console.log(`>>> [${meta.kind}] ${meta.out}`);
  execSync(cmd, { stdio: 'inherit' });
  const elapsedMs = Date.now() - t0;
  const fullPath = path.join(OUT_ROOT, meta.out);
  const sizeKb = fs.existsSync(fullPath) ? Math.round(fs.statSync(fullPath).size / 1024) : 0;
  metrics.push({ ...meta, elapsedMs, sizeKb });
  console.log(`    OK (${elapsedMs} ms, ${sizeKb} KB)`);
}

for (const s of STILLS) {
  const outPath = `docs/assets/previews/${s.out}`;
  run(
    `npx remotion still src/index.ts ${s.id} "${outPath}" --frame=${s.frame} --image-format=jpeg --jpeg-quality=86 --gl=angle --log=error`,
    { kind: 'still', id: s.id, out: s.out }
  );
}

if (!skipGifs) {
  for (const g of GIFS) {
    const outPath = `docs/assets/previews/${g.out}`;
    run(
      `npx remotion render src/index.ts ${g.id} "${outPath}" --frames=${g.frames} --scale=${g.scale} --codec=gif --every-nth-frame=2 --gl=angle --log=error`,
      { kind: 'gif', id: g.id, out: g.out, frames: g.frames, scale: g.scale }
    );
  }
}

const reportPath = path.join(OUT_ROOT, 'render-metrics.json');
fs.writeFileSync(reportPath, JSON.stringify({ generatedAt: new Date().toISOString(), metrics }, null, 2));
console.log(`\nSaved metrics to ${reportPath}`);
