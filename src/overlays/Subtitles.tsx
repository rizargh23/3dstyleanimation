import type React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import {
  BTD_COLORS,
  BTD_SUBTITLE_DEFAULTS,
} from '../engine/core/brandTokens';
import type { SubtitleChunkSpec } from '../schema/storyboard';
import type { ThemePaletteSpec } from '../schema/theme';
import { useBrandFonts } from './layout/BrandFonts';
import { useSafeArea } from './layout/SafeArea';

export type SubtitleChunk = SubtitleChunkSpec;

/**
 * Aspect-Ratio Agnostic Editorial Dynamic Subtitles (v3.3 — Official BTD Brand Spec).
 * Implements `BeforeTheDawn-Brand-Identity.figcraft` Page 4:
 * - Primary Typeface: Poppins Bold (700), 54px @ 1080w (2–4 words per chunk)
 * - Clean Dark Pill backdrop: Deep Fajr Indigo `#0E1525` @ 88% opacity, 16px border radius
 * - Cloud White `#F4F6FA` text + Fajr Apricot `#E8A86B` active keyword highlight (>14:1 contrast)
 * - Safe-zone Y = 1240..1420px on 9:16 + automatic clean fade-out prior to EndCard
 */
export const Subtitles: React.FC<{
  chunks: SubtitleChunk[];
  defaultBadge?: string;
  sceneTimeSec: number;
  theme?: ThemePaletteSpec;
  /** Remaining frames until an upcoming EndCard (triggers smooth fade-out in final 0.28s) */
  fadeOutRemainingFrames?: number;
}> = ({ chunks, defaultBadge, sceneTimeSec, theme, fadeOutRemainingFrames }) => {
  useBrandFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const safe = useSafeArea();

  const active = chunks.find((c) => sceneTimeSec >= c.startSec && sceneTimeSec < c.endSec);
  if (!active) return null;

  const chunkStartFrame = Math.floor(active.startSec * fps);
  const pop = spring({
    frame: Math.max(0, frame - chunkStartFrame),
    fps,
    config: { damping: 18, stiffness: 220 },
  });

  // Smooth fade-out before EndCard so subtitles never clash with closing card
  let endFade = 1;
  if (fadeOutRemainingFrames !== undefined) {
    const fadeWindow = Math.max(3, Math.round(0.28 * fps));
    endFade = interpolate(fadeOutRemainingFrames, [0, fadeWindow], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  }
  if (endFade <= 0.01) return null;

  const badge = active.badge ?? defaultBadge;
  const words = active.text.split(' ');
  const s = safe.scale;
  const accentColor = theme?.subtitleHighlightColor ?? theme?.accentColor ?? BTD_SUBTITLE_DEFAULTS.highlightColor;
  const textColor = theme?.subtitleTextColor ?? BTD_SUBTITLE_DEFAULTS.textColor;
  const backdropColor = theme?.subtitleBackdropColor ?? BTD_SUBTITLE_DEFAULTS.backdropColor;

  return (
    <>
      {/* Subtle lower editorial legibility scrim (keeps high contrast across bright desert & dark scenes) */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: safe.orientation === 'portrait' ? '34%' : '26%',
          background:
            'linear-gradient(to top, rgba(14, 21, 37, 0.56) 0%, rgba(14, 21, 37, 0) 100%)',
          opacity: 0.72 * endFade,
          pointerEvents: 'none',
        }}
      />

      <div
        style={{
          position: 'absolute',
          left: safe.subtitleLeft,
          right: safe.subtitleRight,
          bottom: safe.subtitleBottom,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          pointerEvents: 'none',
          transform: `translateY(${(1 - pop) * 8 * s}px) scale(${0.97 + pop * 0.03})`,
          opacity: Math.min(1, 0.55 + pop * 0.45) * endFade,
        }}
      >
        {badge ? (
          <div
            style={{
              marginBottom: Math.round(14 * s),
              padding: `${Math.round(7 * s)}px ${Math.round(18 * s)}px`,
              backgroundColor: BTD_SUBTITLE_DEFAULTS.badgeBgColor,
              border: `1.5px solid ${accentColor}`,
              borderRadius: Math.round(BTD_SUBTITLE_DEFAULTS.badgeRadiusPx * s),
              display: 'inline-flex',
              alignItems: 'center',
              gap: Math.round(10 * s),
              fontFamily: BTD_SUBTITLE_DEFAULTS.badgeFontFamily,
              fontSize: safe.badgeFontSize,
              fontWeight: 700,
              letterSpacing: '0.13em',
              textTransform: 'uppercase',
              color: BTD_SUBTITLE_DEFAULTS.badgeTextColor,
              boxShadow: '0 8px 20px rgba(7, 11, 20, 0.48)',
            }}
          >
            <span
              style={{
                width: Math.round(8 * s),
                height: Math.round(8 * s),
                borderRadius: 999,
                backgroundColor: accentColor,
                flexShrink: 0,
              }}
            />
            <span>{badge}</span>
          </div>
        ) : null}

        {/* Style A — Clean Dark Pill (Fajr Indigo #0E1525 @ 88%, 16px radius, Poppins Bold) */}
        <div
          style={{
            display: 'inline-block',
            maxWidth: '100%',
            padding: `${Math.round(16 * s)}px ${Math.round(28 * s)}px`,
            backgroundColor: backdropColor,
            border: `1.5px solid ${BTD_SUBTITLE_DEFAULTS.borderColor}`,
            borderRadius: Math.round(BTD_SUBTITLE_DEFAULTS.borderRadiusPx * s),
            boxShadow: '0 12px 30px rgba(7, 11, 20, 0.56)',
            textAlign: 'center',
            fontFamily: BTD_SUBTITLE_DEFAULTS.fontFamily,
            fontSize: safe.subtitleFontSize,
            fontWeight: BTD_SUBTITLE_DEFAULTS.fontWeight,
            lineHeight: 1.2,
            letterSpacing: '0.015em',
            textTransform: 'uppercase',
            color: textColor,
          }}
        >
          {words.map((w, idx) => {
            const isHighlight =
              active.highlightWord &&
              w.toLowerCase().replace(/[^a-z0-9]/g, '') ===
                active.highlightWord.toLowerCase().replace(/[^a-z0-9]/g, '');
            return (
              <span
                key={`${w}-${idx}`}
                style={{
                  color: isHighlight ? accentColor : textColor,
                  textShadow: isHighlight
                    ? '0 2px 10px rgba(232, 168, 107, 0.24)'
                    : '0 2px 8px rgba(14, 21, 37, 0.45)',
                }}
              >
                {w}
                {idx < words.length - 1 ? ' ' : ''}
              </span>
            );
          })}
        </div>
      </div>
    </>
  );
};

export { BTD_COLORS };
