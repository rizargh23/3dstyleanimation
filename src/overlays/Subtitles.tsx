import type React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { SubtitleChunkSpec } from '../schema/storyboard';
import type { ThemePaletteSpec } from '../schema/theme';
import { useSafeArea } from './layout/SafeArea';

export type SubtitleChunk = SubtitleChunkSpec;

/**
 * Aspect-Ratio Agnostic Editorial Dynamic Subtitles (v3.0).
 * Theme-adaptive accent & soft gradient legibility band (works on both daylight-clean and moody-crisis),
 * plus automatic clean fade-out prior to EndCard so text never overlaps closing typography.
 */
export const Subtitles: React.FC<{
  chunks: SubtitleChunk[];
  defaultBadge?: string;
  sceneTimeSec: number;
  theme?: ThemePaletteSpec;
  /** Remaining frames until an upcoming EndCard (triggers smooth fade-out in final 0.28s) */
  fadeOutRemainingFrames?: number;
}> = ({ chunks, defaultBadge, sceneTimeSec, theme, fadeOutRemainingFrames }) => {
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
  const stroke = Math.max(2, Math.round(3 * safe.scale));
  const accentColor = theme?.accentColor ?? '#F5C469';
  const textColor = theme?.subtitleTextColor ?? '#FFFDF7';
  const backdropColor = theme?.subtitleBackdropColor ?? 'rgba(16, 14, 14, 0.78)';

  return (
    <>
      {/* Subtle lower editorial legibility gradient band (adapts to bright & dark themes) */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: safe.orientation === 'portrait' ? '30%' : '26%',
          background: `linear-gradient(to top, ${backdropColor} 0%, rgba(0, 0, 0, 0) 100%)`,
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
          transform: `translateY(${(1 - pop) * 8 * safe.scale}px) scale(${0.97 + pop * 0.03})`,
          opacity: Math.min(1, 0.55 + pop * 0.45) * endFade,
        }}
      >
        {badge ? (
          <div
            style={{
              marginBottom: Math.round(14 * safe.scale),
              padding: `${Math.round(7 * safe.scale)}px ${Math.round(20 * safe.scale)}px`,
              backgroundColor: backdropColor,
              border: `2px solid ${accentColor}`,
              borderRadius: 8,
              fontFamily: 'Segoe UI, Inter, sans-serif',
              fontSize: safe.badgeFontSize,
              fontWeight: 800,
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
              color: '#F8E3B5',
              boxShadow: '0 6px 18px rgba(0, 0, 0, 0.45)',
            }}
          >
            {badge}
          </div>
        ) : null}

        <div
          style={{
            textAlign: 'center',
            fontFamily: '"Arial Black", "Segoe UI", Inter, sans-serif',
            fontSize: safe.subtitleFontSize,
            fontWeight: 900,
            lineHeight: 1.18,
            letterSpacing: '0.02em',
            textTransform: 'uppercase',
            color: textColor,
            textShadow: `-${stroke}px -${stroke}px 0 #140F0D, ${stroke}px -${stroke}px 0 #140F0D, -${stroke}px ${stroke}px 0 #140F0D, ${stroke}px ${stroke}px 0 #140F0D, 0 8px 22px rgba(0,0,0,0.82)`,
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
                  color: isHighlight ? '#F8CB69' : textColor,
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
