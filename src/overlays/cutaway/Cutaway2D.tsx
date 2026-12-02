import type React from 'react';
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { BTD_COLORS, BTD_FONTS } from '../../engine/core/brandTokens';
import type { Cutaway2DSpec, CutawayRevealStyle } from '../../schema/storyboard';
import type { ThemePaletteSpec } from '../../schema/theme';
import { useBrandFonts } from '../layout/BrandFonts';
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
  const darkAccent = theme?.accentColor ?? BTD_COLORS.fajrApricot;

  if (style === 'blueprint') {
    // Fajr Twilight Mode (Official Brand Guidelines Page 5 — Dark Tactical / Spec Cutaway)
    return {
      isDark: true,
      paper: theme?.cutawayPaperColor ?? BTD_COLORS.deepFajrIndigo,
      ink: theme?.cutawayInkColor ?? BTD_COLORS.cloudWhite,
      mutedInk: BTD_COLORS.mistySkySlate,
      accent: darkAccent,
      secondaryAccent: theme?.secondaryAccentColor ?? BTD_COLORS.sunriseBlush,
      gridStroke: 'rgba(155, 176, 206, 0.12)',
      borderOuter: BTD_COLORS.fajrHorizonBlue,
      borderInner: 'rgba(232, 168, 107, 0.42)',
      headerBg: BTD_COLORS.twilightSlate,
      headerTitle: BTD_COLORS.cloudWhite,
      headerSubtitle: BTD_COLORS.mistySkySlate,
      cardBg: BTD_COLORS.twilightSlate,
      cardHighlightBg: 'rgba(232, 168, 107, 0.15)',
      hillFill: '#243554',
      waterFill: '#0E1525',
      markerHalo: BTD_COLORS.deepFajrIndigo,
    };
  }

  if (style === 'clean-editorial') {
    // Morning Mist Editorial Mode (Official Brand Guidelines Page 5 — Light AA Verified)
    return {
      isDark: false,
      paper: theme?.cutawayPaperColor ?? BTD_COLORS.morningMist,
      ink: theme?.cutawayInkColor ?? BTD_COLORS.twilightInk,
      mutedInk: BTD_COLORS.duskSlate,
      accent: BTD_COLORS.warmTerracotta,
      secondaryAccent: BTD_COLORS.sunriseBlush,
      gridStroke: 'rgba(26, 35, 56, 0.08)',
      borderOuter: BTD_COLORS.twilightInk,
      borderInner: 'rgba(168, 91, 42, 0.42)',
      headerBg: BTD_COLORS.twilightInk,
      headerTitle: BTD_COLORS.cloudWhite,
      headerSubtitle: BTD_COLORS.mistySkySlate,
      cardBg: 'rgba(26, 35, 56, 0.05)',
      cardHighlightBg: 'rgba(168, 91, 42, 0.11)',
      hillFill: '#D4CFC5',
      waterFill: '#2E4369',
      markerHalo: BTD_COLORS.morningMist,
    };
  }

  // Archival Morning Mist Mode (Official Brand Guidelines Page 5 — Archival Map / Timeline Light)
  return {
    isDark: false,
    paper: theme?.cutawayPaperColor ?? BTD_COLORS.morningMist,
    ink: theme?.cutawayInkColor ?? BTD_COLORS.twilightInk,
    mutedInk: BTD_COLORS.duskSlate,
    accent: BTD_COLORS.warmTerracotta,
    secondaryAccent: BTD_COLORS.warmTerracottaBar,
    gridStroke: 'rgba(26, 35, 56, 0.09)',
    borderOuter: BTD_COLORS.twilightInk,
    borderInner: 'rgba(196, 122, 66, 0.48)',
    headerBg: BTD_COLORS.twilightInk,
    headerTitle: BTD_COLORS.cloudWhite,
    headerSubtitle: BTD_COLORS.mistySkySlate,
    cardBg: 'rgba(26, 35, 56, 0.06)',
    cardHighlightBg: 'rgba(168, 91, 42, 0.12)',
    hillFill: '#D6CAB8',
    waterFill: '#2E4369',
    markerHalo: BTD_COLORS.morningMist,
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
  useBrandFonts();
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
        fontFamily: BTD_FONTS.display,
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

      {/* Responsive Documentary Header Card (Rounded 14px + Cel-Shaded Bridge Border) */}
      <div
        style={{
          position: 'absolute',
          top: safe.cutawayHeaderTop,
          left: safe.cutawayHeaderSide,
          right: safe.cutawayHeaderSide,
          padding: `${Math.round(22 * safe.scale)}px ${Math.round(28 * safe.scale)}px`,
          backgroundColor: colors.headerBg,
          border: `1.5px solid ${colors.isDark ? colors.accent : colors.borderOuter}`,
          borderLeft: `6px solid ${colors.isDark ? colors.accent : BTD_COLORS.fajrApricot}`,
          borderRadius: Math.round(14 * safe.scale),
          boxShadow: '0 12px 30px rgba(10, 14, 24, 0.34)',
        }}
      >
        <div
          style={{
            fontFamily: BTD_FONTS.display,
            fontSize: Math.round(19 * safe.scale),
            fontWeight: 700,
            letterSpacing: '0.16em',
            textTransform: 'uppercase',
            color: BTD_COLORS.fajrApricot,
          }}
        >
          {spec.eraLabel}
        </div>
        <div
          style={{
            fontFamily: BTD_FONTS.display,
            fontSize: Math.round(38 * safe.scale),
            fontWeight: 700,
            color: colors.headerTitle,
            marginTop: 6,
            lineHeight: 1.18,
          }}
        >
          {spec.title}
        </div>
        <div
          style={{
            fontFamily: BTD_FONTS.body,
            fontSize: Math.round(21 * safe.scale),
            color: colors.headerSubtitle,
            marginTop: 6,
            lineHeight: 1.4,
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

      {/* Archival Footnote (Inter SemiBold — Mandatory Source Anchor) */}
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
          fontFamily: BTD_FONTS.body,
          fontSize: Math.round(19 * safe.scale),
          fontWeight: 600,
          letterSpacing: '0.03em',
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
