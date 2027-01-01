#!/usr/bin/env node
/**
 * Chunked Long-Episode Remotion Render Runner (zero extra npm deps).
 * Splits long renders (> chunkSize frames) into bounded `--frames=start-end` segments
 * to prevent headless Chromium ANGLE memory growth, then stitches cleanly via FFmpeg concat.
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

/**
 * Pure deterministic chunk boundary planner covering `[0..totalFrames - 1]` with zero
 * dropped or duplicated frames.
 */
export function planRenderChunks(totalFrames, chunkSize = 450, outputDir = 'out/chunks') {
  const safeTotal = Math.max(1, Math.floor(totalFrames));
  const safeChunk = Math.max(1, Math.floor(chunkSize));
  const chunks = [];
  let index = 0;
  for (let startFrame = 0; startFrame < safeTotal; startFrame += safeChunk) {
    const endFrame = Math.min(safeTotal - 1, startFrame + safeChunk - 1);
    const segName = `segment-${String(index).padStart(4, '0')}.mp4`;
    chunks.push({
      index,
      startFrame,
      endFrame,
      frameCount: endFrame - startFrame + 1,
      segmentFile: path.join(outputDir, segName).replace(/\\/g, '/'),
    });
    index++;
  }
  const concatList = path.join(outputDir, 'concat.txt').replace(/\\/g, '/');
  return { totalFrames: safeTotal, chunkSize: safeChunk, chunks, concatList };
}

function parseArg(name, fallback) {
  const prefix = `--${name}=`;
  const found = process.argv.find((a) => a.startsWith(prefix));
  return found ? found.slice(prefix.length) : fallback;
}

function main() {
  const composition = parseArg('composition', '');
  const totalFrames = Number(parseArg('total-frames', '0'));
  const chunkSize = Number(parseArg('chunk-size', '450'));
  const gl = parseArg('gl', 'angle');
  const outFile = parseArg('out', `out/${composition || 'episode'}.mp4`);
  const chunksDir = parseArg('chunks-dir', 'out/chunks');
  const dryRun = process.argv.includes('--dry-run');

  if (!Number.isFinite(totalFrames) || totalFrames <= 0) {
    console.error('Usage: node scripts/render-chunked.mjs --composition=<id> --total-frames=<N> [--chunk-size=450] [--gl=angle] [--out=out/ep.mp4] [--dry-run]');
    process.exit(1);
  }

  const plan = planRenderChunks(totalFrames, chunkSize, chunksDir);

  if (dryRun) {
    console.log(JSON.stringify(plan, null, 2));
    return;
  }

  if (!composition) {
    console.error('Missing --composition=<id>');
    process.exit(1);
  }

  fs.mkdirSync(chunksDir, { recursive: true });
  for (const chunk of plan.chunks) {
    const cmd = `npx remotion render src/index.ts ${composition} "${chunk.segmentFile}" --frames=${chunk.startFrame}-${chunk.endFrame} --gl=${gl} --log=error`;
    console.log(`>>> Chunk ${chunk.index + 1}/${plan.chunks.length} [${chunk.startFrame}-${chunk.endFrame}]`);
    execSync(cmd, { stdio: 'inherit' });
  }

  const concatBody = plan.chunks
    .map((c) => `file '${path.resolve(c.segmentFile).replace(/'/g, "'\\''")}'`)
    .join('\n');
  fs.writeFileSync(plan.concatList, `${concatBody}\n`, 'utf8');
  fs.mkdirSync(path.dirname(outFile), { recursive: true });

  console.log(`>>> Stitching ${plan.chunks.length} chunks -> ${outFile}`);
  execSync(`ffmpeg -y -f concat -safe 0 -i "${plan.concatList}" -c copy "${outFile}"`, {
    stdio: 'inherit',
  });
  console.log(`Done: ${outFile}`);
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  main();
}
