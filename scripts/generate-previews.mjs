#!/usr/bin/env node
/**
 * Automated Engine3D v4.0.0 / v5.0.0 Preview Pipeline.
 * Renders real stills (JPEG) and animated GIF previews into `docs/assets/previews/<category>/`
 * using Remotion's built-in Chromium ANGLE renderer, and records actual render timings.
 *
 * Flags:
 *   --stills-only   Skip GIF generation
 *   --v5-only       Only render new V5 realism/physics previews (keeps existing v4 previews & merges metrics)
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const OUT_ROOT = path.resolve(process.cwd(), 'docs/assets/previews');
const CATEGORIES = [
  'characters',
  'animals',
  'vehicles',
  'props',
  'environments',
  'cinematic',
  'comparison',
];

for (const cat of CATEGORIES) {
  fs.mkdirSync(path.join(OUT_ROOT, cat), { recursive: true });
}

const V4_STILLS = [
  { id: 'WardrobeShowcase16x9', frame: 40, out: 'characters/wardrobe-showcase.jpg' },
  { id: 'CharacterLineup16x9', frame: 45, out: 'characters/character-lineup.jpg' },
  { id: 'ExpressionSheet16x9', frame: 20, out: 'characters/expression-sheet.jpg' },
  { id: 'SkinToneSheet16x9', frame: 10, out: 'characters/skin-tone-sheet.jpg' },
  { id: 'AnimalShowcase16x9', frame: 35, out: 'animals/animal-showcase.jpg' },
  { id: 'HistoricalVehicleShowcase16x9', frame: 38, out: 'vehicles/historical-vehicles.jpg' },
  { id: 'AviationBlueprintSheet16x9', frame: 15, out: 'vehicles/aviation-blueprints-7.jpg' },
  { id: 'HistoricalPropsShowcase16x9', frame: 35, out: 'props/historical-props-architecture.jpg' },
  { id: 'AlpineShowcase916', frame: 35, out: 'environments/alpine-expedition-9x16.jpg' },
  { id: 'CharacterShowcase16x9', frame: 140, out: 'environments/industrial-set-dressing.jpg' },
  { id: 'IntegratedCinematicDemo16x9', frame: 55, out: 'cinematic/integrated-demo-16x9.jpg' },
  { id: 'IntegratedCinematicDemo916', frame: 55, out: 'cinematic/integrated-demo-9x16.jpg' },
  { id: 'CinematicRenderingShowcase16x9', frame: 35, out: 'cinematic/cinematic-rendering.jpg' },
];

const V4_GIFS = [
  { id: 'AnimalShowcase16x9', frames: '0-35', scale: 0.35, out: 'animals/animal-gaits.gif' },
  { id: 'HistoricalVehicleShowcase16x9', frames: '0-35', scale: 0.35, out: 'vehicles/wagon-motion.gif' },
  { id: 'IntegratedCinematicDemo16x9', frames: '0-44', scale: 0.35, out: 'cinematic/integrated-demo-preview.gif' },
  { id: 'CinematicRenderingShowcase16x9', frames: '0-35', scale: 0.35, out: 'cinematic/cinematic-camera.gif' },
];

const V5_STILLS = [
  { id: 'RealismAnatomyComparison16x9', frame: 20, out: 'comparison/v4-vs-v5-anatomy.jpg' },
  { id: 'RealismAnatomyComparison16x9', frame: 60, out: 'characters/v5-anatomy-turnaround.jpg' },
  { id: 'RealismWalkRun16x9', frame: 30, out: 'characters/v5-walk-run.jpg' },
  { id: 'RealismInteraction16x9', frame: 35, out: 'characters/v5-ik-interaction.jpg' },
  { id: 'RealismAnimalBiomechanics16x9', frame: 35, out: 'animals/v5-animal-biomechanics.jpg' },
  { id: 'RealismVehiclePhysics16x9', frame: 45, out: 'vehicles/v5-vehicle-physics.jpg' },
  { id: 'RealismIntegratedShowcase16x9', frame: 50, out: 'cinematic/v5-realism-integrated-16x9.jpg' },
  { id: 'RealismIntegratedShowcase916', frame: 50, out: 'cinematic/v5-realism-integrated-9x16.jpg' },
];

const V5_GIFS = [
  { id: 'RealismWalkRun16x9', frames: '0-35', scale: 0.35, out: 'characters/v5-walk-run.gif' },
  { id: 'RealismInteraction16x9', frames: '0-40', scale: 0.35, out: 'characters/v5-ik-interaction.gif' },
  { id: 'RealismAnimalBiomechanics16x9', frames: '0-35', scale: 0.35, out: 'animals/v5-animal-biomechanics.gif' },
  { id: 'RealismVehiclePhysics16x9', frames: '0-35', scale: 0.35, out: 'vehicles/v5-vehicle-physics.gif' },
  { id: 'RealismIntegratedShowcase16x9', frames: '0-44', scale: 0.35, out: 'cinematic/v5-realism-integrated.gif' },
];

const skipGifs = process.argv.includes('--stills-only');
const v5Only = process.argv.includes('--v5-only');
const onlyFilterArg = process.argv.find((a) => a.startsWith('--only='));
const onlyFilter = onlyFilterArg ? onlyFilterArg.slice('--only='.length).split(',') : null;

const selectedStills = (v5Only ? V5_STILLS : [...V4_STILLS, ...V5_STILLS]).filter((s) =>
  onlyFilter ? onlyFilter.some((f) => s.out.includes(f) || s.id.includes(f)) : true
);
const selectedGifs = (v5Only ? V5_GIFS : [...V4_GIFS, ...V5_GIFS]).filter((g) =>
  onlyFilter ? onlyFilter.some((f) => g.out.includes(f) || g.id.includes(f)) : true
);

const reportPath = path.join(OUT_ROOT, 'render-metrics.json');
let existingMetrics = [];
if (v5Only || onlyFilter) {
  if (fs.existsSync(reportPath)) {
    try {
      const prev = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
      if (Array.isArray(prev.metrics)) {
        existingMetrics = prev.metrics;
      }
    } catch {
      existingMetrics = [];
    }
  }
}

const newMetrics = [];

function run(cmd, meta) {
  const t0 = Date.now();
  console.log(`>>> [${meta.kind}] ${meta.out}`);
  execSync(cmd, { stdio: 'inherit' });
  const elapsedMs = Date.now() - t0;
  const fullPath = path.join(OUT_ROOT, meta.out);
  const sizeKb = fs.existsSync(fullPath) ? Math.round(fs.statSync(fullPath).size / 1024) : 0;
  newMetrics.push({ ...meta, elapsedMs, sizeKb });
  console.log(`    OK (${elapsedMs} ms, ${sizeKb} KB)`);
}

for (const s of selectedStills) {
  const outPath = `docs/assets/previews/${s.out}`;
  run(
    `npx remotion still src/index.ts ${s.id} "${outPath}" --frame=${s.frame} --image-format=jpeg --jpeg-quality=86 --gl=angle --log=error`,
    { kind: 'still', id: s.id, out: s.out }
  );
}

if (!skipGifs) {
  for (const g of selectedGifs) {
    const outPath = `docs/assets/previews/${g.out}`;
    run(
      `npx remotion render src/index.ts ${g.id} "${outPath}" --frames=${g.frames} --scale=${g.scale} --codec=gif --every-nth-frame=2 --gl=angle --log=error`,
      { kind: 'gif', id: g.id, out: g.out, frames: g.frames, scale: g.scale }
    );
  }
}

const mergedMap = new Map();
for (const m of existingMetrics) {
  mergedMap.set(`${m.kind}:${m.out}`, m);
}
for (const m of newMetrics) {
  mergedMap.set(`${m.kind}:${m.out}`, m);
}
const metrics = Array.from(mergedMap.values());
fs.writeFileSync(reportPath, JSON.stringify({ generatedAt: new Date().toISOString(), metrics }, null, 2), 'utf8');
console.log(`\nSaved ${metrics.length} metrics entries to ${reportPath}`);
