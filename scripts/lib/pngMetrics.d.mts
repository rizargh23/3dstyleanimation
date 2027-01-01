export interface RgbaImage {
  width: number;
  height: number;
  data: Uint8Array;
}

export interface ImageCompareResult {
  diffPixels: number;
  totalPixels: number;
  diffRatio: number;
  ssim: number;
  diffRgba: Uint8Array;
}

export function encodePng(img: RgbaImage): Buffer;
export function decodePng(buffer: Buffer | Uint8Array): RgbaImage;
export function compareImages(params: {
  baseline: RgbaImage;
  actual: RgbaImage;
  threshold?: number;
}): ImageCompareResult;
