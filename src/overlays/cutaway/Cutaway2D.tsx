import type React from 'react';
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { Cutaway2DSpec } from '../../schema/storyboard';
import { useSafeArea } from '../layout/SafeArea';
import { computeCutawayTiming } from './cutawayTiming';
import { SourceArchiveView } from './SourceArchiveView';
import { TacticalMapView } from './TacticalMapView';
import { TimelineView } from './TimelineView';

/**
 * Aspect-Ratio Agnostic Hybrid 2D Cutaway Insert (1–3 seconds).
 * Separates frame/FPS timing (`cutawayTiming.ts`) from responsive parchment layout and
 * mode-specific views (`TacticalMapView`, `TimelineView`, `SourceArchiveView`).
 */
export const Cutaway2D: React.FC<{
  spec: Cutaway2DSpec;
  durationInFrames: number;
}> = ({ spec, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const safe = useSafeArea();

  const enter = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 120 },
  });
  const timing = computeCutawayTiming(frame, fps, durationInFrames);

  const gridCols = Math.max(6, Math.round(width / 115));
  const gridRows = Math.max(6, Math.round(height / 120));
  const inset = safe.cutawayBorderInset;
  const innerInset = inset + 12;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#E9DCC0',
        opacity: enter * timing.exitOpacity,
        fontFamily: 'Georgia, "Times New Roman", serif',
      }}
    >
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ position: 'absolute', inset: 0 }}
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="parchmentVignette" cx="50%" cy="48%" r="68%">
            <stop offset="0%" stopColor="rgba(246, 236, 212, 0)" />
            <stop offset="80%" stopColor="rgba(96, 65, 38, 0.18)" />
            <stop offset="100%" stopColor="rgba(45, 28, 16, 0.48)" />
          </radialGradient>
        </defs>

        {Array.from({ length: gridCols - 1 }).map((_, idx) => {
          const x = ((idx + 1) * width) / gridCols;
          return (
            <line
              key={`v-${idx}`}
              x1={x}
              y1={0}
              x2={x}
              y2={height}
              stroke="rgba(78, 52, 30, 0.1)"
              strokeWidth={1.5}
            />
          );
        })}
        {Array.from({ length: gridRows - 1 }).map((_, idx) => {
          const y = ((idx + 1) * height) / gridRows;
          return (
            <line
              key={`h-${idx}`}
              x1={0}
              y1={y}
              x2={width}
              y2={y}
              stroke="rgba(78, 52, 30, 0.1)"
              strokeWidth={1.5}
            />
          );
        })}

        {spec.type === 'tactical-map' ? (
          <TacticalMapView spec={spec} timing={timing} fps={fps} width={width} height={height} />
        ) : null}

        <rect x={inset} y={inset} width={width - inset * 2} height={height - inset * 2} fill="none" stroke="#3B2718" strokeWidth={4} />
        <rect x={innerInset} y={innerInset} width={width - innerInset * 2} height={height - innerInset * 2} fill="none" stroke="rgba(165, 114, 48, 0.55)" strokeWidth={2} />
        <rect x={0} y={0} width={width} height={height} fill="url(#parchmentVignette)" />
      </svg>

      {/* Responsive Documentary Header Card */}
      <div
        style={{
          position: 'absolute',
          top: safe.cutawayHeaderTop,
          left: safe.cutawayHeaderSide,
          right: safe.cutawayHeaderSide,
          padding: `${Math.round(22 * safe.scale)}px ${Math.round(28 * safe.scale)}px`,
          backgroundColor: 'rgba(24, 18, 15, 0.9)',
          borderLeft: '6px solid #E2A94B',
          boxShadow: '0 12px 30px rgba(0,0,0,0.32)',
        }}
      >
        <div
          style={{
            fontFamily: 'Segoe UI, Inter, sans-serif',
            fontSize: Math.round(20 * safe.scale),
            fontWeight: 700,
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
            color: '#E2A94B',
          }}
        >
          {spec.eraLabel}
        </div>
        <div
          style={{
            fontSize: Math.round(42 * safe.scale),
            fontWeight: 700,
            color: '#FBF3E0',
            marginTop: 6,
          }}
        >
          {spec.title}
        </div>
        <div
          style={{
            fontFamily: 'Segoe UI, Inter, sans-serif',
            fontSize: Math.round(22 * safe.scale),
            color: 'rgba(251, 243, 224, 0.82)',
            marginTop: 4,
          }}
        >
          {spec.subtitle}
        </div>
      </div>

      {spec.type === 'timeline' ? (
        <TimelineView spec={spec} timing={timing} fps={fps} safe={safe} />
      ) : null}

      {spec.type === 'source-archive' ? (
        <SourceArchiveView spec={spec} enter={enter} safe={safe} />
      ) : null}

      {/* Archival Footnote */}
      <div
        style={{
          position: 'absolute',
          bottom: safe.cutawayFootnoteBottom,
          left: safe.cutawayHeaderSide,
          right: safe.orientation === 'portrait' ? Math.round(120 * safe.scale) : safe.cutawayHeaderSide,
          textAlign: 'center',
          fontFamily: 'Segoe UI, Inter, sans-serif',
          fontSize: Math.round(20 * safe.scale),
          fontStyle: 'italic',
          color: '#3A281A',
        }}
      >
        {spec.footnote}
      </div>
    </AbsoluteFill>
  );
};
