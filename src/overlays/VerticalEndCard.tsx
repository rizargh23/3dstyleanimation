import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

/**
 * Minimalist Short-Form 9:16 End Card:
 * Darkened/blurred final 3D frame overlay + episode/part title + Before the Dawn branding.
 */
export const VerticalEndCard: React.FC<{
  seriesTitle: string;
  headline: string;
  subline: string;
  partLabel?: string;
}> = ({ seriesTitle, headline, subline, partLabel }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const fade = interpolate(frame, [0, 14], [0, 1], { extrapolateRight: 'clamp' });
  const rise = spring({
    frame: Math.max(0, frame - 6),
    fps,
    config: { damping: 18, stiffness: 100 },
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: `rgba(11, 13, 20, ${0.76 * fade})`,
        backdropFilter: `blur(${8 * fade}px)`,
        alignItems: 'center',
        justifyContent: 'center',
        padding: '0 88px',
        textAlign: 'center',
      }}
    >
      <div
        style={{
          opacity: rise,
          transform: `translateY(${(1 - rise) * 24}px)`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        {partLabel ? (
          <div
            style={{
              padding: '8px 24px',
              border: '2px solid rgba(232, 182, 84, 0.7)',
              borderRadius: 999,
              fontFamily: 'Segoe UI, Inter, sans-serif',
              fontSize: 24,
              fontWeight: 700,
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              color: '#F2C063',
              marginBottom: 28,
            }}
          >
            {partLabel}
          </div>
        ) : null}

        <div
          style={{
            fontFamily: 'Georgia, "Times New Roman", serif',
            fontSize: 70,
            fontWeight: 700,
            letterSpacing: '0.06em',
            color: '#F6C667',
            lineHeight: 1.15,
            textShadow: '0 6px 26px rgba(0, 0, 0, 0.75)',
          }}
        >
          {headline}
        </div>

        <div
          style={{
            width: 140,
            height: 3,
            backgroundColor: '#E8B654',
            margin: '30px 0',
          }}
        />

        <div
          style={{
            fontFamily: 'Segoe UI, Inter, sans-serif',
            fontSize: 30,
            fontWeight: 500,
            color: 'rgba(251, 243, 224, 0.92)',
            lineHeight: 1.45,
            maxWidth: 820,
          }}
        >
          {subline}
        </div>

        <div
          style={{
            marginTop: 72,
            fontFamily: 'Georgia, "Times New Roman", serif',
            fontSize: 32,
            fontWeight: 700,
            letterSpacing: '0.24em',
            textTransform: 'uppercase',
            color: '#FFF6E0',
          }}
        >
          {seriesTitle}
        </div>
        <div
          style={{
            marginTop: 10,
            fontFamily: 'Segoe UI, Inter, sans-serif',
            fontSize: 22,
            letterSpacing: '0.12em',
            color: 'rgba(232, 182, 84, 0.85)',
          }}
        >
          Mengungkap Kisah di Balik Sejarah
        </div>
      </div>
    </AbsoluteFill>
  );
};
