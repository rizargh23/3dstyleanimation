import type React from 'react';
import { spring } from 'remotion';
import { BTD_FONTS } from '../../engine/core/brandTokens';
import type { Cutaway2DSpec } from '../../schema/storyboard';
import type { CutawayColorScheme } from '../cutaway/Cutaway2D';
import type { CutawayTimingState } from '../cutaway/cutawayTiming';
import type { SafeAreaMetrics } from '../layout/SafeArea';

/**
 * Technical Spec Comparison Card View (`type: 'spec-card'`) for Cutaway2D (1–3s).
 * Displays crisp side-by-side or stacked tech cards (Mach speed, wingspan, range, RCS, year)
 * with spring-animated comparison bars styled in Blueprint / Editorial aesthetics.
 */
export const SpecCardView: React.FC<{
  spec: Cutaway2DSpec;
  timing: CutawayTimingState;
  fps: number;
  safe: SafeAreaMetrics;
  colors: CutawayColorScheme;
}> = ({ spec, timing, fps, safe, colors }) => {
  const cards = spec.specCards ?? [];
  if (cards.length === 0) return null;

  const isLandscape = safe.orientation === 'landscape';

  return (
    <div
      style={{
        position: 'absolute',
        top: isLandscape ? Math.round(255 * safe.scale) : Math.round(420 * safe.scale),
        left: isLandscape ? Math.round(110 * safe.scale) : Math.round(74 * safe.scale),
        right: isLandscape ? Math.round(110 * safe.scale) : Math.round(122 * safe.scale),
        display: 'grid',
        gridTemplateColumns: isLandscape ? `repeat(${Math.min(3, cards.length)}, 1fr)` : '1fr',
        gap: Math.round(22 * safe.scale),
      }}
    >
      {cards.map((card, cIdx) => {
        const pop = spring({
          frame: timing.timelineDelayFrames(cIdx),
          fps,
          config: { damping: 16, stiffness: 135 },
        });
        return (
          <div
            key={`${card.name}-${cIdx}`}
            style={{
              padding: `${Math.round(20 * safe.scale)}px ${Math.round(24 * safe.scale)}px`,
              backgroundColor: card.highlight ? colors.cardHighlightBg : colors.cardBg,
              border: `1.5px solid ${card.highlight ? colors.accent : colors.borderOuter}`,
              borderLeft: `5px solid ${card.highlight ? colors.accent : colors.borderOuter}`,
              borderRadius: Math.round(14 * safe.scale),
              opacity: pop,
              transform: `translateY(${((1 - pop) * 20).toFixed(1)}px)`,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <div
                style={{
                  fontFamily: BTD_FONTS.display,
                  fontSize: Math.round(28 * safe.scale),
                  fontWeight: 700,
                  color: colors.ink,
                }}
              >
                {card.name}
              </div>
              {card.tag ? (
                <div
                  style={{
                    fontFamily: BTD_FONTS.display,
                    fontSize: Math.round(16 * safe.scale),
                    fontWeight: 700,
                    letterSpacing: '0.12em',
                    color: colors.accent,
                    textTransform: 'uppercase',
                  }}
                >
                  {card.tag}
                </div>
              ) : null}
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: Math.round(12 * safe.scale),
                marginTop: Math.round(14 * safe.scale),
              }}
            >
              {card.metrics.map((m, mIdx) => (
                <div key={`${m.label}-${mIdx}`}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontFamily: BTD_FONTS.body,
                      fontSize: Math.round(20 * safe.scale),
                      color: colors.mutedInk,
                    }}
                  >
                    <span>{m.label}</span>
                    <span style={{ fontWeight: 700, color: colors.ink }}>{m.value}</span>
                  </div>
                  {m.barRatio !== undefined ? (
                    <div
                      style={{
                        marginTop: 5,
                        height: Math.round(8 * safe.scale),
                        backgroundColor: colors.isDark
                          ? 'rgba(255,255,255,0.12)'
                          : 'rgba(20,28,38,0.12)',
                        borderRadius: 4,
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          width: `${Math.round(Math.max(0.04, Math.min(1, m.barRatio)) * pop * 100)}%`,
                          height: '100%',
                          backgroundColor: card.highlight ? colors.accent : colors.secondaryAccent,
                        }}
                      />
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
};
