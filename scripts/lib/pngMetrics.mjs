/**
 * Pure-Node zero-dependency PNG codec, Kotsarenko & Ramos (2010) YIQ perceptual pixel diff,
 * and Wang et al. (2004) 8x8 luminance SSIM calculator (`node:zlib` only).
 */
import zlib from 'node:zlib';

const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[i] = c >>> 0;
}

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function paethPredictor(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

/**
 * Encodes an 8-bit RGBA image buffer into a valid PNG `Buffer`.
 */
export function encodePng({ width, height, data }) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter None
    const srcOff = y * stride;
    for (let i = 0; i < stride; i++) {
      raw[y * (stride + 1) + 1 + i] = data[srcOff + i];
    }
  }
  const idat = zlib.deflateSync(raw);
  return Buffer.concat([
    PNG_SIGNATURE,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', idat),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

/**
 * Decodes an 8-bit RGB (`colorType 2`) or RGBA (`colorType 6`) PNG `Buffer`
 * supporting all 5 scanline unfilters (`None`, `Sub`, `Up`, `Average`, `Paeth`).
 */
export function decodePng(buffer) {
  const buf = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
  if (!buf.subarray(0, 8).equals(PNG_SIGNATURE)) {
    throw new Error('Invalid PNG signature');
  }
  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  const idatChunks = [];

  while (offset < buf.length) {
    const len = buf.readUInt32BE(offset);
    const type = buf.toString('ascii', offset + 4, offset + 8);
    const data = buf.subarray(offset + 8, offset + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
    } else if (type === 'IDAT') {
      idatChunks.push(data);
    } else if (type === 'IEND') {
      break;
    }
    offset += 12 + len;
  }

  if (bitDepth !== 8 || (colorType !== 2 && colorType !== 6)) {
    throw new Error(`Unsupported PNG format (bitDepth=${bitDepth}, colorType=${colorType})`);
  }

  const bpp = colorType === 6 ? 4 : 3;
  const stride = width * bpp;
  const inflated = zlib.inflateSync(Buffer.concat(idatChunks));
  const rawPixels = new Uint8Array(width * height * bpp);

  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    const filter = inflated[rowStart];
    const dstRow = y * stride;
    const prevRow = (y - 1) * stride;

    for (let x = 0; x < stride; x++) {
      const val = inflated[rowStart + 1 + x];
      const a = x >= bpp ? rawPixels[dstRow + x - bpp] : 0;
      const b = y > 0 ? rawPixels[prevRow + x] : 0;
      const c = y > 0 && x >= bpp ? rawPixels[prevRow + x - bpp] : 0;
      let recon = val;
      if (filter === 1) recon = (val + a) & 0xff;
      else if (filter === 2) recon = (val + b) & 0xff;
      else if (filter === 3) recon = (val + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) recon = (val + paethPredictor(a, b, c)) & 0xff;
      rawPixels[dstRow + x] = recon;
    }
  }

  if (bpp === 4) {
    return { width, height, data: rawPixels };
  }
  const rgba = new Uint8Array(width * height * 4);
  for (let i = 0, j = 0; i < rawPixels.length; i += 3, j += 4) {
    rgba[j] = rawPixels[i];
    rgba[j + 1] = rawPixels[i + 1];
    rgba[j + 2] = rawPixels[i + 2];
    rgba[j + 3] = 255;
  }
  return { width, height, data: rgba };
}

function yiqDeltaSq(r1, g1, b1, r2, g2, b2) {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  const dy = dr * 0.29889531 + dg * 0.58662247 + db * 0.11448223;
  const di = dr * 0.59597799 - dg * 0.2741761 - db * 0.32180189;
  const dq = dr * 0.21147017 - dg * 0.52261711 + db * 0.31114694;
  return 0.5053 * dy * dy + 0.299 * di * di + 0.1957 * dq * dq;
}

function luminance(data, idx) {
  return data[idx] * 0.2126 + data[idx + 1] * 0.7152 + data[idx + 2] * 0.0722;
}

function isAaNeighbor(baseData, actualData, x, y, width, height) {
  const idx0 = (y * width + x) * 4;
  const l0 = luminance(baseData, idx0);
  let brighter = 0;
  let darker = 0;
  for (let dy = -1; dy <= 1; dy++) {
    const ny = y + dy;
    if (ny < 0 || ny >= height) continue;
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      const nx = x + dx;
      if (nx < 0 || nx >= width) continue;
      const ni = (ny * width + nx) * 4;
      const delta = luminance(baseData, ni) - l0;
      if (delta > 6) brighter++;
      else if (delta < -6) darker++;
      if (brighter >= 2 && darker >= 2) {
        const lA = luminance(actualData, idx0);
        if (Math.abs(lA - l0) < 28) return true;
      }
    }
  }
  return false;
}

/**
 * Compares two RGBA images returning Kotsarenko YIQ AA-tolerant diff ratio,
 * Wang et al. (2004) 8x8 luminance SSIM, and a highlighted diff RGBA buffer.
 */
export function compareImages({ baseline, actual, threshold = 0.1 }) {
  if (baseline.width !== actual.width || baseline.height !== actual.height) {
    throw new Error(
      `Image dimensions mismatch: ${baseline.width}x${baseline.height} vs ${actual.width}x${actual.height}`
    );
  }
  const { width, height } = baseline;
  const totalPixels = width * height;
  const maxDelta = 35215 * threshold * threshold;
  const diffRgba = new Uint8Array(totalPixels * 4);
  let diffPixels = 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const d = yiqDeltaSq(
        baseline.data[idx],
        baseline.data[idx + 1],
        baseline.data[idx + 2],
        actual.data[idx],
        actual.data[idx + 1],
        actual.data[idx + 2]
      );
      if (d > maxDelta && !isAaNeighbor(baseline.data, actual.data, x, y, width, height)) {
        diffPixels++;
        diffRgba[idx] = 255;
        diffRgba[idx + 1] = 48;
        diffRgba[idx + 2] = 96;
        diffRgba[idx + 3] = 255;
      } else {
        const g = Math.round(luminance(actual.data, idx) * 0.35);
        diffRgba[idx] = g;
        diffRgba[idx + 1] = g;
        diffRgba[idx + 2] = g;
        diffRgba[idx + 3] = 255;
      }
    }
  }

  // Wang et al. (2004) 8x8 block luminance SSIM
  const block = 8;
  const c1 = (0.01 * 255) ** 2;
  const c2 = (0.03 * 255) ** 2;
  let ssimSum = 0;
  let blockCount = 0;

  for (let by = 0; by < height; by += block) {
    const bh = Math.min(block, height - by);
    for (let bx = 0; bx < width; bx += block) {
      const bw = Math.min(block, width - bx);
      const n = bw * bh;
      let sumX = 0;
      let sumY = 0;
      for (let dy = 0; dy < bh; dy++) {
        for (let dx = 0; dx < bw; dx++) {
          const i = ((by + dy) * width + (bx + dx)) * 4;
          sumX += luminance(baseline.data, i);
          sumY += luminance(actual.data, i);
        }
      }
      const muX = sumX / n;
      const muY = sumY / n;
      let varX = 0;
      let varY = 0;
      let cov = 0;
      for (let dy = 0; dy < bh; dy++) {
        for (let dx = 0; dx < bw; dx++) {
          const i = ((by + dy) * width + (bx + dx)) * 4;
          const dxv = luminance(baseline.data, i) - muX;
          const dyv = luminance(actual.data, i) - muY;
          varX += dxv * dxv;
          varY += dyv * dyv;
          cov += dxv * dyv;
        }
      }
      varX /= n;
      varY /= n;
      cov /= n;
      const num = (2 * muX * muY + c1) * (2 * cov + c2);
      const den = (muX * muX + muY * muY + c1) * (varX + varY + c2);
      ssimSum += den > 0 ? num / den : 1;
      blockCount++;
    }
  }

  return {
    diffPixels,
    totalPixels,
    diffRatio: diffPixels / Math.max(1, totalPixels),
    ssim: blockCount > 0 ? ssimSum / blockCount : 1,
    diffRgba,
  };
}
