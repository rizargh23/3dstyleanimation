import type React from 'react';
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { Cutaway2DSpec, CutawayRevealStyle } from '../../schema/storyboard';
import type { ThemePaletteSpec } from '../../schema/theme';
import { useSafeArea } from '../layout/SafeArea';
import { SpecCardView } from '../tech/SpecCardView';
import { computeCutawayTiming } from './cutawayTiming';
import { SourceArchiveView } from './SourceArchiveView';
import { TacticalMapView } from './TacticalMapView';
import { TimelineView } from './TimelineView';

export interface CutawayColorScheme {
  isDark: boolean;
  paper: string;
  ink: string;
  mutedInk: string;
  accent: string;
  secondaryAccent: string;
  gridStroke: string;
  borderOuter: string;
  borderInner: string;
  headerBg: string;
  headerTitle: string;
  headerSubtitle: string;
  cardBg: string;
  cardHighlightBg: string;
  hillFill: string;
  waterFill: string;
  markerHalo: string;
}

export function resolveCutawayColors(theme?: ThemePaletteSpec): CutawayColorScheme {
  const style = theme?.cutawayStyle ?? 'parchment';
  const accent = theme?.accentColor ?? '#C98532';

  if (style === 'blueprint') {
    return {
      isDark: true,
      paper: theme?.cutawayPaperColor ?? '#132231',
      ink: theme?.cutawayInkColor ?? '#DCEBF5',
      mutedInk: 'rgba(186, 214, 232, 0.78)',
      accent,
      secondaryAccent: '#4FB3E8',
      gridStroke: 'rgba(116, 186, 228, 0.14)',
      borderOuter: 'rgba(126, 198, 238, 0.58)',
      borderInner: 'rgba(232, 106, 58, 0.48)',
      headerBg: 'rgba(9, 17, 25, 0.92)',
      headerTitle: '#F2F8FC',
      headerSubtitle: 'rgba(198, 222, 238, 0.84)',
      cardBg: 'rgba(28, 52, 74, 0.45)',
      cardHighlightBg: 'rgba(232, 106, 58, 0.18)',
      hillFill: '#24415A',
      waterFill: '#0C1A26',
      markerHalo: '#132231',
    };
  }

  if (style === 'clean-editorial') {
    return {
      isDark: false,
      paper: theme?.cutawayPaperColor ?? '#F2F5F8',
      ink: theme?.cutawayInkColor ?? '#1D2733',
      mutedInk: '#4A5969',
      accent,
      secondaryAccent: '#C94B38',
      gridStroke: 'rgba(30, 44, 62, 0.08)',
      borderOuter: '#273545',
      borderInner: 'rgba(43, 121, 184, 0.42)',
      headerBg: 'rgba(20, 28, 38, 0.92)',
      headerTitle: '#F7F9FB',
      headerSubtitle: 'rgba(226, 234, 242, 0.84)',
      cardBg: 'rgba(28, 42, 58, 0.06)',
      cardHighlightBg: 'rgba(43, 121, 184, 0.12)',
      hillFill: '#C5D0DA',
      waterFill: '#3B6482',
      markerHalo: '#F4F7FA',
    };
  }

  // Default archival parchment
  return {
    isDark: false,
    paper: theme?.cutawayPaperColor ?? '#E9DCC0',
    ink: theme?.cutawayInkColor ?? '#22160F',
    mutedInk: '#5A3E29',
    accent,
    secondaryAccent: '#A53524',
    gridStroke: 'rgba(78, 52, 30, 0.1)',
    borderOuter: '#3B2718',
    borderInner: 'rgba(165, 114, 48, 0.55)',
    headerBg: 'rgba(24, 18, 15, 0.9)',
    headerTitle: '#FBF3E0',
    headerSubtitle: 'rgba(251, 243, 224, 0.82)',
    cardBg: 'rgba(44, 29, 20, 0.08)',
    cardHighlightBg: 'rgba(165, 53, 36, 0.14)',
    hillFill: '#B79465',
    waterFill: '#35556B',
    markerHalo: '#F5EAD2',
  };
}

/**
 * Aspect-Ratio Agnostic Hybrid 2D Cutaway Insert (v3.0 — Theme-Adaptive).
 * Supports `parchment`, `blueprint`, and `clean-editorial` palettes plus 3 deterministic reveal styles:
 * `blueprint-wipe`, `panel-slide`, and `3d-dim-backdrop`.
 */
export const Cutaway2D: React.FC<{
  spec: Cutaway2DSpec;
  durationInFrames: number;
  theme?: ThemePaletteSpec;
  revealStyle?: CutawayRevealStyle;
}> = ({ spec, durationInFrames, theme, revealStyle }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const safe = useSafeArea();

  const enter = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 125 },
  });
  const timing = computeCutawayTiming(frame, fps, durationInFrames);
  const colors = resolveCutawayColors(theme);
  const activeReveal: CutawayRevealStyle = revealStyle ?? spec.revealStyle ?? 'panel-slide';

  const gridCols = Math.max(6, Math.round(width / 115));
  const gridRows = Math.max(6, Math.round(height / 120));
  const inset = safe.cutawayBorderInset;
  const innerInset = inset + 12;

  const isFloatingBackdrop = activeReveal === '3d-dim-backdrop';
  const revealClipPath =
    activeReveal === 'blueprint-wipe'
      ? `inset(0 ${((1 - enter) * 100).toFixed(2)}% 0 0)`
      : undefined;
  const revealTransform =
    activeReveal === 'panel-slide'
      ? `translateY(${((1 - enter) * 42 * safe.scale).toFixed(1)}px)`
      : activeReveal === '3d-dim-backdrop'
        ? `scale(${(0.94 + enter * 0.06).toFixed(4)})`
        : undefined;

  const innerContent = (
    <div
      style={{
        position: 'absolute',
        inset: isFloatingBackdrop ? Math.round(28 * safe.scale) : 0,
        backgroundColor: colors.paper,
        borderRadius: isFloatingBackdrop ? 16 : 0,
        overflow: 'hidden',
        boxShadow: isFloatingBackdrop ? '0 24px 64px rgba(0, 0, 0, 0.58)' : undefined,
        opacity: isFloatingBackdrop ? enter * timing.exitOpacity : timing.exitOpacity,
        clipPath: revealClipPath,
        transform: revealTransform,
        fontFamily: colors.isDark
          ? 'Segoe UI, Inter, sans-serif'
          : 'Georgia, "Times New Roman", serif',
      }}
    >
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="cutawayVignette" cx="50%" cy="48%" r="68%">
            <stop offset="0%" stopColor="rgba(0, 0, 0, 0)" />
            <stop
              offset="78%"
              stopColor={colors.isDark ? 'rgba(6, 12, 18, 0.22)' : 'rgba(65, 48, 32, 0.14)'}
            />
            <stop
              offset="100%"
              stopColor={colors.isDark ? 'rgba(4, 9, 14, 0.56)' : 'rgba(38, 25, 16, 0.36)'}
            />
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
              stroke={colors.gridStroke}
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
              stroke={colors.gridStroke}
              strokeWidth={1.5}
            />
          );
        })}

        {spec.type === 'tactical-map' ? (
          <TacticalMapView
            spec={spec}
            timing={timing}
            fps={fps}
            width={width}
            height={height}
            colors={colors}
          />
        ) : null}

        <rect
          x={inset}
          y={inset}
          width={width - inset * 2}
          height={height - inset * 2}
          fill="none"
          stroke={colors.borderOuter}
          strokeWidth={4}
        />
        <rect
          x={innerInset}
          y={innerInset}
          width={width - innerInset * 2}
          height={height - innerInset * 2}
          fill="none"
          stroke={colors.borderInner}
          strokeWidth={2}
        />
        <rect x={0} y={0} width={width} height={height} fill="url(#cutawayVignette)" />
      </svg>

      {/* Responsive Documentary Header Card */}
      <div
        style={{
          position: 'absolute',
          top: safe.cutawayHeaderTop,
          left: safe.cutawayHeaderSide,
          right: safe.cutawayHeaderSide,
          padding: `${Math.round(22 * safe.scale)}px ${Math.round(28 * safe.scale)}px`,
          backgroundColor: colors.headerBg,
          borderLeft: `6px solid ${colors.accent}`,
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
            color: colors.accent,
          }}
        >
          {spec.eraLabel}
        </div>
        <div
          style={{
            fontSize: Math.round(42 * safe.scale),
            fontWeight: 700,
            color: colors.headerTitle,
            marginTop: 6,
          }}
        >
          {spec.title}
        </div>
        <div
          style={{
            fontFamily: 'Segoe UI, Inter, sans-serif',
            fontSize: Math.round(22 * safe.scale),
            color: colors.headerSubtitle,
            marginTop: 4,
          }}
        >
          {spec.subtitle}
        </div>
      </div>

      {spec.type === 'timeline' ? (
        <TimelineView spec={spec} timing={timing} fps={fps} safe={safe} colors={colors} />
      ) : null}

      {spec.type === 'source-archive' ? (
        <SourceArchiveView spec={spec} enter={enter} safe={safe} colors={colors} />
      ) : null}

      {spec.type === 'spec-card' ? (
        <SpecCardView spec={spec} timing={timing} fps={fps} safe={safe} colors={colors} />
      ) : null}

      {/* Archival Footnote */}
      <div
        style={{
          position: 'absolute',
          bottom: safe.cutawayFootnoteBottom,
          left: safe.cutawayHeaderSide,
          right:
            safe.orientation === 'portrait'
              ? Math.round(120 * safe.scale)
              : safe.cutawayHeaderSide,
          textAlign: 'center',
          fontFamily: 'Segoe UI, Inter, sans-serif',
          fontSize: Math.round(20 * safe.scale),
          fontStyle: 'italic',
          color: colors.mutedInk,
        }}
      >
        {spec.footnote}
      </div>
    </div>
  );

  if (isFloatingBackdrop) {
    return (
      <AbsoluteFill
        style={{
          backgroundColor: `rgba(10, 14, 20, ${(0.68 * enter * timing.exitOpacity).toFixed(3)})`,
          backdropFilter: `blur(${(6 * enter).toFixed(1)}px)`,
        }}
      >
        {innerContent}
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={{ opacity: activeReveal === 'blueprint-wipe' ? timing.exitOpacity : enter * timing.exitOpacity }}>
      {innerContent}
    </AbsoluteFill>
  );
};
