import type React from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { SubtitleChunkSpec } from '../schema/storyboard';
import { useSafeArea } from './layout/SafeArea';

export type SubtitleChunk = SubtitleChunkSpec;

/**
 * Aspect-Ratio Agnostic Dynamic Subtitles supporting 9:16 Vertical (TikTok/Reels/Shorts),
 * 16:9 Landscape (YouTube), and 1:1 Square via SafeArea + useVideoConfig().
 */
export const Subtitles: React.FC<{
  chunks: SubtitleChunk[];
  defaultBadge?: string;
  sceneTimeSec: number;
}> = ({ chunks, defaultBadge, sceneTimeSec }) => {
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

  const badge = active.badge ?? defaultBadge;
  const words = active.text.split(' ');
  const stroke = Math.max(2, Math.round(3 * safe.scale));

  return (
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
        opacity: Math.min(1, 0.55 + pop * 0.45),
      }}
    >
      {badge ? (
        <div
          style={{
            marginBottom: Math.round(14 * safe.scale),
            padding: `${Math.round(7 * safe.scale)}px ${Math.round(20 * safe.scale)}px`,
            backgroundColor: 'rgba(18, 14, 12, 0.88)',
            border: '2px solid #E5A94C',
            borderRadius: 8,
            fontFamily: 'Segoe UI, Inter, sans-serif',
            fontSize: safe.badgeFontSize,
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

      <div
        style={{
          textAlign: 'center',
          fontFamily: '"Arial Black", "Segoe UI", Inter, sans-serif',
          fontSize: safe.subtitleFontSize,
          fontWeight: 900,
          lineHeight: 1.18,
          letterSpacing: '0.02em',
          textTransform: 'uppercase',
          color: '#FFFDF7',
          textShadow: `-${stroke}px -${stroke}px 0 #140F0D, ${stroke}px -${stroke}px 0 #140F0D, -${stroke}px ${stroke}px 0 #140F0D, ${stroke}px ${stroke}px 0 #140F0D, 0 8px 22px rgba(0,0,0,0.85)`,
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
