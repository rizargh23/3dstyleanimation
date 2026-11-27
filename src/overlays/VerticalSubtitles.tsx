import React from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';

export interface SubtitleChunk {
  text: string;
  highlightWord?: string;
  startSec: number;
  endSec: number;
  badge?: string;
}

/**
 * 9:16 Vertical Safe-Zone Dynamic Subtitles for TikTok / Instagram Reels / YouTube Shorts.
 * Positioned in the safe lower-middle band (bottom: 340px, clear of platform caption/UI overlays
 * and right-hand action column), 2-4 words per chunk, high-contrast bold typography + optional entity badge.
 */
export const VerticalSubtitles: React.FC<{
  chunks: SubtitleChunk[];
  defaultBadge?: string;
  sceneTimeSec: number;
}> = ({ chunks, defaultBadge, sceneTimeSec }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const active = chunks.find((c) => sceneTimeSec >= c.startSec && sceneTimeSec < c.endSec);
  if (!active) return null;

  const chunkStartFrame = Math.floor(active.startSec * fps);
  const pop = spring({
    frame: Math.max(0, frame - chunkStartFrame),
    fps,
    config: { damping: 18, stiffness: 220 },
  });

  const badge = active.badge ?? defaultBadge;
  const words = active.text.split(' ');

  return (
    <div
      style={{
        position: 'absolute',
        left: 72,
        right: 132, // Extra right margin to clear TikTok/Reels/Shorts right-side icon column
        bottom: 355, // Clear of bottom platform caption & audio bar safe zone
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        pointerEvents: 'none',
        transform: `translateY(${(1 - pop) * 8}px) scale(${0.97 + pop * 0.03})`,
        opacity: Math.min(1, 0.55 + pop * 0.45),
      }}
    >
      {/* Optional Speaker / Entity / Historical Term Badge */}
      {badge ? (
        <div
          style={{
            marginBottom: 14,
            padding: '7px 20px',
            backgroundColor: 'rgba(18, 14, 12, 0.88)',
            border: '2px solid #E5A94C',
            borderRadius: 8,
            fontFamily: 'Segoe UI, Inter, sans-serif',
            fontSize: 22,
            fontWeight: 800,
            letterSpacing: '0.16em',
            textTransform: 'uppercase',
            color: '#F5C469',
            boxShadow: '0 6px 18px rgba(0, 0, 0, 0.55)',
          }}
        >
          {badge}
        </div>
      ) : null}

      {/* High-Contrast 2-4 Word Vertical Documentary Subtitle */}
      <div
        style={{
          textAlign: 'center',
          fontFamily: '"Arial Black", "Segoe UI", Inter, sans-serif',
          fontSize: 56,
          fontWeight: 900,
          lineHeight: 1.18,
          letterSpacing: '0.02em',
          textTransform: 'uppercase',
          color: '#FFFDF7',
          textShadow:
            '-3px -3px 0 #140F0D, 3px -3px 0 #140F0D, -3px 3px 0 #140F0D, 3px 3px 0 #140F0D, 0 8px 22px rgba(0,0,0,0.85)',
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
                color: isHighlight ? '#F7C25B' : '#FFFDF7',
              }}
            >
              {w}
              {idx < words.length - 1 ? ' ' : ''}
            </span>
          );
        })}
      </div>
    </div>
  );
};
