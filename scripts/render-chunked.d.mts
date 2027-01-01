export interface RenderChunkEntry {
  index: number;
  startFrame: number;
  endFrame: number;
  frameCount: number;
  segmentFile: string;
}

export interface RenderChunkPlan {
  totalFrames: number;
  chunkSize: number;
  chunks: RenderChunkEntry[];
  concatList: string;
}

export function planRenderChunks(
  totalFrames: number,
  chunkSize?: number,
  outputDir?: string
): RenderChunkPlan;
