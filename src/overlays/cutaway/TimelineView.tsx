import type React from 'react';
import { spring } from 'remotion';
import { BTD_FONTS } from '../../engine/core/brandTokens';
import type { Cutaway2DSpec } from '../../schema/storyboard';
import type { SafeAreaMetrics } from '../layout/SafeArea';
import type { CutawayColorScheme } from './Cutaway2D';
import type { CutawayTimingState } from './cutawayTiming';

/**
 * Responsive Chronological Timeline Cutaway (vertical spine in 9:16, balanced row in 16:9).
 * Theme-adaptive across parchment, blueprint, and clean-editorial cutaway schemes.
 */
export const TimelineView: React.FC<{
  spec: Cutaway2DSpec;
  timing: CutawayTimingState;
  fps: number;
  safe: SafeAreaMetrics;
  colors: CutawayColorScheme;
}> = ({ spec, timing, fps, safe, colors }) => {
  if (!spec.timelineEvents || spec.timelineEvents.length === 0) return null;

  const isLandscape = safe.orientation === 'landscape';

  return (
    <div
      style={{
        position: 'absolute',
        top: isLandscape ? Math.round(270 * safe.scale) : Math.round(430 * safe.scale),
        left: isLandscape ? Math.round(120 * safe.scale) : Math.round(110 * safe.scale),
        right: isLandscape ? Math.round(120 * safe.scale) : Math.round(120 * safe.scale),
        display: 'flex',
        flexDirection: isLandscape ? 'row' : 'column',
        gap: Math.round(30 * safe.scale),
      }}
    >
      {!isLandscape ? (
        <div
          style={{
            position: 'absolute',
            left: 22,
            top: 20,
            bottom: 20,
            width: 5,
            backgroundColor: colors.borderOuter,
            opacity: 0.7,
          }}
        />
      ) : null}

      {spec.timelineEvents.map((ev, idx) => {
        const pop = spring({
          frame: timing.timelineDelayFrames(idx),
          fps,
          config: { damping: 16, stiffness: 130 },
        });
        return (
          <div
            key={`${ev.year}-${idx}`}
            style={{
              flex: isLandscape ? 1 : undefined,
              display: 'flex',
              flexDirection: isLandscape ? 'column' : 'row',
              alignItems: 'flex-start',
              gap: Math.round(24 * safe.scale),
              opacity: pop,
              transform: isLandscape
                ? `translateY(${(1 - pop) * 24}px)`
                : `translateX(${(1 - pop) * 28}px)`,
            }}
          >
            <div
              style={{
                width: Math.round(44 * safe.scale),
                height: Math.round(44 * safe.scale),
                borderRadius: 999,
                backgroundColor: ev.highlight ? colors.accent : colors.ink,
                border: `5px solid ${colors.markerHalo}`,
                flexShrink: 0,
                marginTop: isLandscape ? 0 : 12,
                zIndex: 2,
              }}
            />
            <div
              style={{
                flex: 1,
                width: '100%',
                padding: `${Math.round(20 * safe.scale)}px ${Math.round(26 * safe.scale)}px`,
                backgroundColor: ev.highlight ? colors.cardHighlightBg : colors.cardBg,
                border: `1.5px solid ${ev.highlight ? colors.accent : colors.borderOuter}`,
                borderLeft: `5px solid ${ev.highlight ? colors.accent : colors.borderOuter}`,
                borderRadius: Math.round(14 * safe.scale),
              }}
            >
              <div
                style={{
                  fontFamily: BTD_FONTS.display,
                  fontSize: Math.round(22 * safe.scale),
                  fontWeight: 700,
                  letterSpacing: '0.12em',
                  color: ev.highlight ? colors.accent : colors.mutedInk,
                }}
              >
                {ev.year}
              </div>
              <div
                style={{
                  fontFamily: BTD_FONTS.display,
                  fontSize: Math.round(32 * safe.scale),
                  fontWeight: 700,
                  color: colors.ink,
                  marginTop: 4,
                }}
              >
                {ev.title}
              </div>
              <div
                style={{
                  fontFamily: BTD_FONTS.body,
                  fontSize: Math.round(22 * safe.scale),
                  color: colors.mutedInk,
                  marginTop: 6,
                  lineHeight: 1.42,
                }}
              >
                {ev.detail}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
