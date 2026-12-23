import type React from 'react';
import { useMemo } from 'react';
import * as THREE from 'three';
import { BTD_COLORS } from '../core/brandTokens';
import { OutlinedRoundedBox } from '../core/materials';
import { clamp } from '../core/prng';

export type DiegeticDocumentVariant =
  | 'manuscript'
  | 'treaty'
  | 'map-sheet'
  | 'blueprint'
  | 'letter';

export interface DiegeticDocumentPropProps {
  /** Unique key for deterministic texture pooling (auto-derived if omitted) */
  docId?: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  variant?: DiegeticDocumentVariant;
  title?: string;
  lines?: string[];
  footnote?: string;
  paperColor?: string;
  inkColor?: string;
  accentColor?: string;
  /** Elapsed local scene time in seconds */
  timeSec?: number;
  /** Scene-relative second when ink reveal starts (default 0.25s) */
  revealStartSec?: number;
  /** Scene-relative second when ink reveal finishes (default 2.4s) */
  revealEndSec?: number;
  /** Explicit 0..1 reveal override (supersedes timeSec range) */
  revealProgress?: number;
  showSeal?: boolean;
}

interface PooledDocCanvas {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  texture: THREE.CanvasTexture;
  lastKey: string;
}

const docTexturePool = new Map<string, PooledDocCanvas>();
let cachedSheetPlaneGeo: THREE.PlaneGeometry | null = null;

function getSharedDocPlaneGeo(): THREE.PlaneGeometry {
  if (!cachedSheetPlaneGeo) {
    cachedSheetPlaneGeo = new THREE.PlaneGeometry(0.68, 0.88);
  }
  return cachedSheetPlaneGeo;
}

export function disposeDiegeticDocumentPool(): void {
  for (const entry of docTexturePool.values()) {
    entry.texture.dispose();
  }
  docTexturePool.clear();
  if (cachedSheetPlaneGeo) {
    cachedSheetPlaneGeo.dispose();
    cachedSheetPlaneGeo = null;
  }
}

/**
 * Computes deterministic 0..1 progressive ink-reveal fraction from scene time.
 */
export function computeDocumentRevealProgress(
  timeSec: number,
  revealStartSec = 0.25,
  revealEndSec = 2.4,
  explicitProgress?: number
): number {
  if (explicitProgress !== undefined) {
    return clamp(explicitProgress, 0, 1);
  }
  const span = Math.max(0.001, revealEndSec - revealStartSec);
  return clamp((timeSec - revealStartSec) / span, 0, 1);
}

function defaultPaletteForVariant(variant: DiegeticDocumentVariant): {
  paper: string;
  ink: string;
  accent: string;
} {
  switch (variant) {
    case 'blueprint':
      return {
        paper: BTD_COLORS.deepFajrIndigo,
        ink: BTD_COLORS.cloudWhite,
        accent: BTD_COLORS.fajrApricot,
      };
    case 'map-sheet':
      return {
        paper: '#EDE0C4',
        ink: '#241B14',
        accent: '#A85B2A',
      };
    case 'treaty':
      return {
        paper: '#F4ECDC',
        ink: '#1E1A17',
        accent: '#8C3A2B',
      };
    case 'letter':
      return {
        paper: '#F6F3EE',
        ink: '#1A2338',
        accent: '#A85B2A',
      };
    default:
      return {
        paper: '#F0E4CC',
        ink: '#221A14',
        accent: '#B67B3A',
      };
  }
}

function getDiegeticDocumentTexture(
  poolKey: string,
  variant: DiegeticDocumentVariant,
  title: string,
  lines: string[],
  footnote: string,
  paperColor: string,
  inkColor: string,
  accentColor: string,
  revealProgress: number,
  showSeal: boolean
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;

  const qProg = Math.round(clamp(revealProgress, 0, 1) * 48);
  const stateKey = [
    variant,
    title,
    lines.join('||'),
    footnote,
    paperColor,
    inkColor,
    accentColor,
    qProg,
    showSeal ? '1' : '0',
  ].join('::');

  let entry = docTexturePool.get(poolKey);
  if (!entry) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 640;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    entry = { canvas, ctx, texture, lastKey: '' };
    docTexturePool.set(poolKey, entry);
  }

  if (entry.lastKey === stateKey) {
    return entry.texture;
  }

  const { ctx } = entry;
  const W = 512;
  const H = 640;
  const prog = qProg / 48;

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = paperColor;
  ctx.fillRect(0, 0, W, H);

  // Subtle archival paper grain / blueprint grid
  if (variant === 'blueprint') {
    ctx.strokeStyle = 'rgba(155, 176, 206, 0.14)';
    ctx.lineWidth = 1;
    for (let x = 32; x < W; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 24);
      ctx.lineTo(x, H - 24);
      ctx.stroke();
    }
    for (let y = 32; y < H; y += 32) {
      ctx.beginPath();
      ctx.moveTo(24, y);
      ctx.lineTo(W - 24, y);
      ctx.stroke();
    }
  } else {
    // Subtle aged parchment vignette border
    ctx.strokeStyle = accentColor;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 24, W - 48, H - 48);
    ctx.lineWidth = 1.2;
    ctx.strokeRect(32, 32, W - 64, H - 64);
    ctx.globalAlpha = 1;
  }

  // Header / Title (reveals in first 18% of progress)
  const titleProg = clamp(prog / 0.18, 0, 1);
  if (title && titleProg > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(48, 44, (W - 96) * titleProg, 90);
    ctx.clip();
    ctx.fillStyle = accentColor;
    ctx.font =
      variant === 'blueprint'
        ? '700 28px "Inter", "Segoe UI", sans-serif'
        : '700 32px Georgia, "Times New Roman", serif';
    ctx.textBaseline = 'top';
    ctx.fillText(title, 52, 56, W - 104);

    // Decorative horizon rule under title
    ctx.fillStyle = accentColor;
    ctx.fillRect(52, 102, Math.max(20, (W - 104) * titleProg), 3);
    ctx.restore();
  }

  // Optional stylized map route / schematic diagram for map-sheet or blueprint
  let bodyTopY = 132;
  if (variant === 'map-sheet' || variant === 'blueprint') {
    const diagProg = clamp((prog - 0.12) / 0.48, 0, 1);
    const boxY = 126;
    const boxH = 190;
    ctx.strokeStyle = variant === 'blueprint' ? 'rgba(232,168,107,0.45)' : 'rgba(168,91,42,0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(52, boxY, W - 104, boxH);

    if (diagProg > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(52, boxY, (W - 104) * diagProg, boxH);
      ctx.clip();

      // Stylized historical route curve or technical schematic
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 4;
      ctx.setLineDash(variant === 'map-sheet' ? [10, 6] : []);
      ctx.beginPath();
      ctx.moveTo(86, boxY + 145);
      ctx.bezierCurveTo(175, boxY + 42, 310, boxY + 150, 424, boxY + 56);
      ctx.stroke();
      ctx.setLineDash([]);

      // Waypoint markers
      const pts: Array<[number, number]> = [
        [86, boxY + 145],
        [248, boxY + 98],
        [424, boxY + 56],
      ];
      for (const [px, py] of pts) {
        ctx.fillStyle = accentColor;
        ctx.beginPath();
        ctx.arc(px, py, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = inkColor;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
    }
    bodyTopY = boxY + boxH + 26;
  }

  // Progressive line-by-line ink reveal (writes across each line left-to-right deterministically)
  const lineCount = Math.max(1, lines.length);
  const bodyStart = variant === 'map-sheet' || variant === 'blueprint' ? 0.42 : 0.16;
  const bodySpan = 0.88 - bodyStart;
  const bodyProg = clamp((prog - bodyStart) / Math.max(0.05, bodySpan), 0, 1);

  ctx.fillStyle = inkColor;
  ctx.font =
    variant === 'blueprint'
      ? '600 24px "Inter", "Segoe UI", sans-serif'
      : '500 28px Georgia, "Times New Roman", serif';
  ctx.textBaseline = 'top';

  const lineHeight = 46;
  lines.forEach((line, idx) => {
    const lineStart = idx / lineCount;
    const lineEnd = (idx + 1) / lineCount;
    const localLineProg = clamp((bodyProg - lineStart) / Math.max(0.01, lineEnd - lineStart), 0, 1);
    if (localLineProg <= 0) return;

    const y = bodyTopY + idx * lineHeight;
    if (y > H - 108) return;

    // Subtle ruled notebook/manuscript baseline
    ctx.fillStyle = variant === 'blueprint' ? 'rgba(155,176,206,0.16)' : 'rgba(34,26,20,0.12)';
    ctx.fillRect(52, y + 34, W - 104, 1.5);

    ctx.save();
    ctx.beginPath();
    ctx.rect(50, y - 4, (W - 100) * localLineProg, lineHeight);
    ctx.clip();
    ctx.fillStyle = inkColor;
    ctx.fillText(line, 52, y, W - 104);
    ctx.restore();
  });

  // Footnote citation at bottom
  if (footnote && prog > 0.82) {
    const fnAlpha = clamp((prog - 0.82) / 0.14, 0, 1);
    ctx.globalAlpha = fnAlpha * 0.78;
    ctx.fillStyle = inkColor;
    ctx.font = '600 18px "Inter", "Segoe UI", sans-serif';
    ctx.fillText(footnote, 52, H - 72, W - 160);
    ctx.globalAlpha = 1;
  }

  // Optional wax / archival seal stamp revealed near completion
  if (showSeal && prog > 0.88) {
    const sealScale = clamp((prog - 0.88) / 0.12, 0, 1);
    const r = 28 * (0.7 + sealScale * 0.3);
    ctx.save();
    ctx.globalAlpha = sealScale;
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.arc(W - 88, H - 84, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = paperColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(W - 88, H - 84, r * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  entry.texture.needsUpdate = true;
  entry.lastKey = stateKey;
  return entry.texture;
}

/**
 * v3.4 Reusable 3D Diegetic Document / Manuscript / Blueprint Prop.
 * Supports deterministic progressive ink-reveal driven by `timeSec` (or explicit `revealProgress`)
 * for immersive POV / top-down 3D insert shots without breaking visual continuity.
 */
export const DiegeticDocumentProp: React.FC<DiegeticDocumentPropProps> = ({
  docId,
  position = [0, 0.82, 0],
  rotation = [-Math.PI / 2, 0, 0],
  scale = 1,
  variant = 'manuscript',
  title = 'ARSIP SEJARAH',
  lines = ['Catatan sumber primer', 'terdokumentasi secara akurat.'],
  footnote = 'Before the Dawn Archive',
  paperColor,
  inkColor,
  accentColor,
  timeSec = 2.5,
  revealStartSec = 0.25,
  revealEndSec = 2.4,
  revealProgress,
  showSeal = true,
}) => {
  const palette = defaultPaletteForVariant(variant);
  const resolvedPaper = paperColor ?? palette.paper;
  const resolvedInk = inkColor ?? palette.ink;
  const resolvedAccent = accentColor ?? palette.accent;
  const progress = computeDocumentRevealProgress(
    timeSec,
    revealStartSec,
    revealEndSec,
    revealProgress
  );

  const poolKey = docId ?? `${variant}_${title}_${position.join(',')}`;
  const sheetGeo = useMemo(() => getSharedDocPlaneGeo(), []);

  const texture = getDiegeticDocumentTexture(
    poolKey,
    variant,
    title,
    lines,
    footnote,
    resolvedPaper,
    resolvedInk,
    resolvedAccent,
    progress,
    showSeal
  );

  const inkMat = useMemo(() => {
    if (!texture) return null;
    return new THREE.MeshBasicMaterial({
      map: texture,
      toneMapped: false,
    });
  }, [texture]);

  return (
    <group position={position} rotation={rotation} scale={[scale, scale, scale]}>
      {/* Physical paper/parchment backing slab with Sable outline */}
      <OutlinedRoundedBox
        args={[0.72, 0.92, 0.022]}
        radius={0.008}
        color={resolvedPaper}
        outlineLayer="prop"
        outlineThickness={0.008}
        creaseThresholdDeg={32}
        creaseOpacity={0.22}
      />
      {/* Top printed/handwritten progressive ink face */}
      {inkMat ? (
        <mesh geometry={sheetGeo} material={inkMat} position={[0, 0, 0.0125]} />
      ) : null}
    </group>
  );
};
