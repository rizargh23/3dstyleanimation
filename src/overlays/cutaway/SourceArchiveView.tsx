import type React from 'react';
import { BTD_FONTS } from '../../engine/core/brandTokens';
import type { Cutaway2DSpec } from '../../schema/storyboard';
import type { SafeAreaMetrics } from '../layout/SafeArea';
import type { CutawayColorScheme } from './Cutaway2D';

/**
 * Responsive Primary-Source Archival Quotation Card (Theme-Adaptive — BTD Poppins + Inter).
 */
export const SourceArchiveView: React.FC<{
  spec: Cutaway2DSpec;
  enter: number;
  safe: SafeAreaMetrics;
  colors: CutawayColorScheme;
}> = ({ spec, enter, safe, colors }) => {
  const isLandscape = safe.orientation === 'landscape';

  return (
    <div
      style={{
        position: 'absolute',
        top: isLandscape ? Math.round(310 * safe.scale) : Math.round(520 * safe.scale),
        left: isLandscape ? Math.round(180 * safe.scale) : Math.round(88 * safe.scale),
        right: isLandscape ? Math.round(180 * safe.scale) : Math.round(112 * safe.scale),
        padding: `${Math.round(42 * safe.scale)}px ${Math.round(40 * safe.scale)}px`,
        backgroundColor: colors.cardBg,
        border: `1.5px solid ${colors.isDark ? colors.accent : colors.borderOuter}`,
        borderLeft: `6px solid ${colors.accent}`,
        borderRadius: Math.round(16 * safe.scale),
        opacity: enter,
        transform: `translateY(${(1 - enter) * 20}px)`,
      }}
    >
      <div
        style={{
          fontFamily: BTD_FONTS.display,
          fontSize: Math.round(74 * safe.scale),
          lineHeight: 0.6,
          color: colors.accent,
          opacity: 0.78,
        }}
      >
        “
      </div>
      <div
        style={{
          fontFamily: BTD_FONTS.display,
          fontSize: Math.round(34 * safe.scale),
          fontStyle: 'italic',
          lineHeight: 1.48,
          color: colors.ink,
          marginTop: Math.round(18 * safe.scale),
        }}
      >
        {spec.archiveQuote ?? spec.subtitle}
      </div>
      {spec.archiveSource ? (
        <div
          style={{
            marginTop: Math.round(32 * safe.scale),
            fontFamily: BTD_FONTS.body,
            fontSize: Math.round(22 * safe.scale),
            fontWeight: 600,
            letterSpacing: '0.06em',
            color: colors.mutedInk,
            textTransform: 'uppercase',
          }}
        >
          — {spec.archiveSource}
          {spec.archiveDate ? ` (${spec.archiveDate})` : ''}
        </div>
      ) : null}
    </div>
  );
};
