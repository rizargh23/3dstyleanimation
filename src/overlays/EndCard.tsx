import type React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { ThemePaletteSpec } from '../schema/theme';
import { useSafeArea } from './layout/SafeArea';

/**
 * Aspect-Ratio Agnostic Minimalist Documentary End Card (9:16, 16:9, 1:1).
 * Theme-adaptive accent bar & badge, FPS-independent timing, zero hardcoded channel taglines.
 */
export const EndCard: React.FC<{
  seriesTitle: string;
  headline: string;
  subline: string;
  partLabel?: string;
  tagline?: string;
  theme?: ThemePaletteSpec;
}> = ({ seriesTitle, headline, subline, partLabel, tagline, theme }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const safe = useSafeArea();

  const fadeFrames = Math.max(1, Math.round(0.46 * fps));
  const riseDelayFrames = Math.round(0.2 * fps);

  const fade = interpolate(frame, [0, fadeFrames], [0, 1], { extrapolateRight: 'clamp' });
  const rise = spring({
    frame: Math.max(0, frame - riseDelayFrames),
    fps,
    config: { damping: 18, stiffness: 100 },
  });

  const s = safe.scale;
  const accent = theme?.accentColor ?? '#E8B654';

  return (
    <AbsoluteFill
      style={{
        backgroundColor: `rgba(11, 14, 21, ${0.8 * fade})`,
        backdropFilter: `blur(${8 * fade}px)`,
        alignItems: 'center',
        justifyContent: 'center',
        padding: `0 ${safe.endCardPaddingX}px`,
        textAlign: 'center',
      }}
    >
      <div
        style={{
          opacity: rise,
          transform: `translateY(${(1 - rise) * 24 * s}px)`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        {partLabel ? (
          <div
            style={{
              padding: `${Math.round(8 * s)}px ${Math.round(24 * s)}px`,
              border: `2px solid ${accent}`,
              borderRadius: 999,
              fontFamily: 'Segoe UI, Inter, sans-serif',
              fontSize: Math.round(24 * s),
              fontWeight: 700,
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              color: '#F5D083',
              marginBottom: Math.round(28 * s),
            }}
          >
            {partLabel}
          </div>
        ) : null}

        <div
          style={{
            fontFamily: 'Georgia, "Times New Roman", serif',
            fontSize: safe.endCardHeadlineSize,
            fontWeight: 700,
            letterSpacing: '0.06em',
            color: '#F7CE78',
            lineHeight: 1.15,
            textShadow: '0 6px 26px rgba(0, 0, 0, 0.75)',
          }}
        >
          {headline}
        </div>

        <div
          style={{
            width: Math.round(140 * s),
            height: 3,
            backgroundColor: accent,
            margin: `${Math.round(30 * s)}px 0`,
          }}
        />

        <div
          style={{
            fontFamily: 'Segoe UI, Inter, sans-serif',
            fontSize: safe.endCardSublineSize,
            fontWeight: 500,
            color: 'rgba(251, 243, 224, 0.92)',
            lineHeight: 1.45,
            maxWidth: safe.endCardMaxWidth,
          }}
        >
          {subline}
        </div>

        <div
          style={{
            marginTop: Math.round((safe.orientation === 'landscape' ? 48 : 72) * s),
            fontFamily: 'Georgia, "Times New Roman", serif',
            fontSize: Math.round(32 * s),
            fontWeight: 700,
            letterSpacing: '0.24em',
            textTransform: 'uppercase',
            color: '#FFF6E0',
          }}
        >
          {seriesTitle}
        </div>

        {tagline ? (
          <div
            style={{
              marginTop: Math.round(10 * s),
              fontFamily: 'Segoe UI, Inter, sans-serif',
              fontSize: Math.round(22 * s),
              letterSpacing: '0.12em',
              color: 'rgba(242, 206, 134, 0.85)',
            }}
          >
            {tagline}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};
