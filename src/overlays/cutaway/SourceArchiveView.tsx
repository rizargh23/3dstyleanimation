import type React from 'react';
import type { Cutaway2DSpec } from '../../schema/storyboard';
import type { SafeAreaMetrics } from '../layout/SafeArea';
import type { CutawayColorScheme } from './Cutaway2D';

/**
 * Responsive Primary-Source Archival Quotation Card (Theme-Adaptive).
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
        left: isLandscape ? Math.round(180 * safe.scale) : Math.round(96 * safe.scale),
        right: isLandscape ? Math.round(180 * safe.scale) : Math.round(112 * safe.scale),
        padding: `${Math.round(44 * safe.scale)}px ${Math.round(42 * safe.scale)}px`,
        backgroundColor: colors.cardBg,
        borderTop: `4px solid ${colors.borderOuter}`,
        borderBottom: `4px solid ${colors.borderOuter}`,
        opacity: enter,
        transform: `translateY(${(1 - enter) * 20}px)`,
      }}
    >
      <div
        style={{
          fontSize: Math.round(78 * safe.scale),
          lineHeight: 0.6,
          color: colors.accent,
          opacity: 0.72,
        }}
      >
        “
      </div>
      <div
        style={{
          fontSize: Math.round(38 * safe.scale),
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
            marginTop: Math.round(34 * safe.scale),
            fontFamily: 'Segoe UI, Inter, sans-serif',
            fontSize: Math.round(24 * safe.scale),
            fontWeight: 700,
            letterSpacing: '0.08em',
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
