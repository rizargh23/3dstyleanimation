import { useVideoConfig } from 'remotion';

export type AspectOrientation = 'portrait' | 'landscape' | 'square';

export interface SafeAreaMetrics {
  width: number;
  height: number;
  aspectRatio: number;
  orientation: AspectOrientation;
  scale: number;
  // Subtitle safe-zone box
  subtitleLeft: number;
  subtitleRight: number;
  subtitleBottom: number;
  subtitleFontSize: number;
  badgeFontSize: number;
  // Top HUD / watermark safe-zone
  hudTop: number;
  hudSide: number;
  // EndCard typography & padding
  endCardPaddingX: number;
  endCardHeadlineSize: number;
  endCardSublineSize: number;
  endCardMaxWidth: number;
  // Cutaway framing
  cutawayBorderInset: number;
  cutawayHeaderTop: number;
  cutawayHeaderSide: number;
  cutawayFootnoteBottom: number;
}

/**
 * Pure aspect-ratio & resolution safe-area calculator (unit-testable, zero Remotion hook coupling).
 * Automatically adapts TikTok/Reels/Shorts 9:16 safe zones, YouTube 16:9 widescreen margins,
 * and 1:1 square framing while scaling cleanly across 720p, 1080p, and 4K.
 */
export function computeSafeArea(width: number, height: number): SafeAreaMetrics {
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  const aspectRatio = safeW / safeH;
  const orientation: AspectOrientation =
    aspectRatio < 0.85 ? 'portrait' : aspectRatio > 1.15 ? 'landscape' : 'square';

  const shortSide = Math.min(safeW, safeH);
  const scale = shortSide / 1080;

  if (orientation === 'portrait') {
    return {
      width: safeW,
      height: safeH,
      aspectRatio,
      orientation,
      scale,
      subtitleLeft: Math.round(72 * scale),
      subtitleRight: Math.round(132 * scale), // Clears TikTok/Reels/Shorts right action rail
      subtitleBottom: Math.round(355 * scale), // Clears bottom caption & audio bar
      subtitleFontSize: Math.round(56 * scale),
      badgeFontSize: Math.round(22 * scale),
      hudTop: Math.round(112 * scale),
      hudSide: Math.round(56 * scale),
      endCardPaddingX: Math.round(88 * scale),
      endCardHeadlineSize: Math.round(70 * scale),
      endCardSublineSize: Math.round(30 * scale),
      endCardMaxWidth: Math.round(820 * scale),
      cutawayBorderInset: Math.round(36 * scale),
      cutawayHeaderTop: Math.round(175 * scale),
      cutawayHeaderSide: Math.round(72 * scale),
      cutawayFootnoteBottom: Math.round(245 * scale),
    };
  }

  if (orientation === 'landscape') {
    return {
      width: safeW,
      height: safeH,
      aspectRatio,
      orientation,
      scale,
      subtitleLeft: Math.round(160 * scale),
      subtitleRight: Math.round(160 * scale),
      subtitleBottom: Math.round(84 * scale),
      subtitleFontSize: Math.round(52 * scale),
      badgeFontSize: Math.round(20 * scale),
      hudTop: Math.round(48 * scale),
      hudSide: Math.round(64 * scale),
      endCardPaddingX: Math.round(140 * scale),
      endCardHeadlineSize: Math.round(78 * scale),
      endCardSublineSize: Math.round(32 * scale),
      endCardMaxWidth: Math.round(1120 * scale),
      cutawayBorderInset: Math.round(36 * scale),
      cutawayHeaderTop: Math.round(56 * scale),
      cutawayHeaderSide: Math.round(72 * scale),
      cutawayFootnoteBottom: Math.round(54 * scale),
    };
  }

  // Square 1:1
  return {
    width: safeW,
    height: safeH,
    aspectRatio,
    orientation,
    scale,
    subtitleLeft: Math.round(84 * scale),
    subtitleRight: Math.round(84 * scale),
    subtitleBottom: Math.round(130 * scale),
    subtitleFontSize: Math.round(50 * scale),
    badgeFontSize: Math.round(20 * scale),
    hudTop: Math.round(54 * scale),
    hudSide: Math.round(54 * scale),
    endCardPaddingX: Math.round(84 * scale),
    endCardHeadlineSize: Math.round(64 * scale),
    endCardSublineSize: Math.round(28 * scale),
    endCardMaxWidth: Math.round(840 * scale),
    cutawayBorderInset: Math.round(32 * scale),
    cutawayHeaderTop: Math.round(72 * scale),
    cutawayHeaderSide: Math.round(64 * scale),
    cutawayFootnoteBottom: Math.round(72 * scale),
  };
}

/**
 * React hook returning responsive safe-area metrics derived from Remotion's useVideoConfig().
 */
export function useSafeArea(): SafeAreaMetrics {
  const { width, height } = useVideoConfig();
  return computeSafeArea(width, height);
}
