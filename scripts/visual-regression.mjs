#!/usr/bin/env node
/**
 * Engine3D V6 Visual Regression Pipeline (zero extra npm deps).
 * Captures lossless PNGs per GL backend, checks YIQ diff (<= 0.5%) & SSIM (>= 0.992),
 * and emits standalone `out/visual-report/index.html`.
 */
import { execSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { compareImages, decodePng, encodePng } from './lib/pngMetrics.mjs';

const BENCHMARKS = [
  { id: 'BenchmarkA-HeroAnatomy', frame: 0, qaFile: 'benchmark-a-anatomy.png', label: 'Benchmark A · Hero Anatomy' },
  { id: 'BenchmarkB-ExpressionsLighting', frame: 0, qaFile: 'benchmark-b-expressions.png', label: 'Benchmark B · Expressions & Lighting' },
  { id: 'BenchmarkC-WardrobeFabrics', frame: 0, qaFile: 'benchmark-c-materials.png', label: 'Benchmark C · Material Lab' },
  { id: 'BenchmarkD-StyleProfiles', frame: 15, qaFile: 'benchmark-d-styles.png', label: 'Benchmark D · Style Profiles' },
  { id: 'BenchmarkE-EnvironmentAtmosphere', frame: 18, qaFile: 'benchmark-e-environment.png', label: 'Benchmark E · Environment & Atmosphere' },
  { id: 'BenchmarkF-MotionPhysics', frame: 24, qaFile: 'benchmark-f-motion.png', label: 'Benchmark F · Motion & Physics' },
];

const MAX_DIFF_RATIO = 0.005;
const MIN_SSIM = 0.992;

function parseArg(name, fallback) {
  const prefix = `--${name}=`;
  const found = process.argv.find((a) => a.startsWith(prefix));
  return found ? found.slice(prefix.length) : fallback;
}

const gl = parseArg('gl', 'angle');
const updateBaselines = process.argv.includes('--update-baselines');
const skipRender = process.argv.includes('--skip-render');

const baselineDir = path.resolve(process.cwd(), 'tests/visual-baselines', gl);
const reportDir = path.resolve(process.cwd(), 'out/visual-report');
const actualDir = path.join(reportDir, 'actual');
const diffDir = path.join(reportDir, 'diff');
const qaDir = path.resolve(process.cwd(), 'out/qa-v6');

fs.mkdirSync(baselineDir, { recursive: true });
fs.mkdirSync(actualDir, { recursive: true });
fs.mkdirSync(diffDir, { recursive: true });

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex').slice(0, 16);
}

const manifest = { glBackend: gl, updatedAt: new Date().toISOString(), entries: [] };
const results = [];
let failed = 0;

for (const bm of BENCHMARKS) {
  const actualPath = path.join(actualDir, `${bm.id}.png`);
  const qaCandidate = path.join(qaDir, bm.qaFile);
  let elapsedMs = 0;

  if (skipRender && fs.existsSync(actualPath)) {
    // Reuse freshly rendered PNG in out/visual-report/actual/
  } else if (skipRender && fs.existsSync(qaCandidate)) {
    fs.copyFileSync(qaCandidate, actualPath);
  } else {
    const t0 = Date.now();
    const cmd = `npx remotion still src/index.ts ${bm.id} "${actualPath}" --frame=${bm.frame} --image-format=png --gl=${gl} --log=error`;
    console.log(`>>> Render ${bm.id} (frame ${bm.frame}, --gl=${gl})`);
    execSync(cmd, { stdio: 'inherit' });
    elapsedMs = Date.now() - t0;
  }

  const actualBuf = fs.readFileSync(actualPath);
  const actualImg = decodePng(actualBuf);
  const basePath = path.join(baselineDir, `${bm.id}.png`);

  if (updateBaselines || !fs.existsSync(basePath)) {
    fs.copyFileSync(actualPath, basePath);
    manifest.entries.push({
      id: bm.id,
      frame: bm.frame,
      width: actualImg.width,
      height: actualImg.height,
      bytes: actualBuf.length,
      sha256: sha256(actualBuf),
      renderMs: elapsedMs,
    });
    results.push({
      ...bm,
      width: actualImg.width,
      height: actualImg.height,
      diffPct: '0.000',
      ssim: '1.0000',
      status: 'PROMOTED',
      renderMs: elapsedMs,
    });
    console.log(`    PROMOTED ${bm.id} (${actualImg.width}x${actualImg.height}, ${elapsedMs} ms)`);
    continue;
  }

  const baseImg = decodePng(fs.readFileSync(basePath));
  const cmp = compareImages({ baseline: baseImg, actual: actualImg, threshold: 0.1 });
  const diffPath = path.join(diffDir, `${bm.id}.png`);
  fs.writeFileSync(
    diffPath,
    encodePng({ width: actualImg.width, height: actualImg.height, data: cmp.diffRgba })
  );

  const ok = cmp.diffRatio <= MAX_DIFF_RATIO && cmp.ssim >= MIN_SSIM;
  if (!ok) failed++;

  results.push({
    ...bm,
    width: actualImg.width,
    height: actualImg.height,
    diffPct: (cmp.diffRatio * 100).toFixed(3),
    ssim: cmp.ssim.toFixed(4),
    status: ok ? 'PASS' : 'FAIL',
    renderMs: elapsedMs,
  });
  console.log(
    `    ${ok ? 'PASS' : 'FAIL'} ${bm.id} | diff=${(cmp.diffRatio * 100).toFixed(3)}% | SSIM=${cmp.ssim.toFixed(4)}`
  );
}

if (updateBaselines) {
  fs.writeFileSync(path.join(baselineDir, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
}

const rowsHtml = results
  .map(
    (r) => `
    <div class="card">
      <div class="card-head">
        <span><strong>${r.label}</strong> · ${r.width}×${r.height} · frame ${r.frame}</span>
        <span class="badge ${r.status.toLowerCase()}">${r.status} · diff ${r.diffPct}% · SSIM ${r.ssim}</span>
      </div>
      <div class="grid">
        <figure><figcaption>Baseline (${gl})</figcaption><img src="../../tests/visual-baselines/${gl}/${r.id}.png" /></figure>
        <figure><figcaption>Actual</figcaption><img src="actual/${r.id}.png" /></figure>
        ${r.status === 'PROMOTED' ? '' : `<figure><figcaption>YIQ Diff</figcaption><img src="diff/${r.id}.png" /></figure>`}
      </div>
    </div>`
  )
  .join('\n');

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Engine3D V6 Visual Regression Report (${gl})</title>
<style>
  body { background: #12161E; color: #F2F4F7; font-family: system-ui, -apple-system, sans-serif; margin: 28px; }
  h1 { margin: 0 0 6px; font-size: 24px; }
  .meta { color: #9EA8B8; margin-bottom: 20px; font-size: 13px; }
  .card { background: #1B212C; border: 1px solid #2C3545; border-radius: 10px; padding: 14px; margin-bottom: 18px; }
  .card-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; font-size: 14px; }
  .badge { padding: 3px 10px; border-radius: 999px; font-weight: 700; font-size: 12px; }
  .badge.pass, .badge.promoted { background: #164E3B; color: #6EE7B7; }
  .badge.fail { background: #5C1D2A; color: #FDA4AF; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 10px; }
  figure { margin: 0; }
  figcaption { font-size: 11px; color: #9EA8B8; margin-bottom: 4px; text-transform: uppercase; letter-spacing: 0.08em; }
  img { width: 100%; border-radius: 6px; border: 1px solid #2A3240; display: block; }
</style>
</head>
<body>
  <h1>Engine3D V6 Visual Regression Report</h1>
  <div class="meta">Backend: <strong>${gl}</strong> · Thresholds: diff &le; 0.500% · SSIM &ge; 0.9920 · Failures: ${failed}/${results.length}</div>
  ${rowsHtml}
</body>
</html>`;

fs.writeFileSync(path.join(reportDir, 'index.html'), html, 'utf8');
console.log(`\nReport written to ${path.join(reportDir, 'index.html')}`);

if (failed > 0) {
  process.exit(1);
}
