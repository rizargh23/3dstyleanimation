import type React from 'react';
import type { Cutaway2DSpec } from '../../schema/storyboard';
import type { SafeAreaMetrics } from '../layout/SafeArea';

/**
 * Responsive Primary-Source Archival Quotation Card.
 */
export const SourceArchiveView: React.FC<{
  spec: Cutaway2DSpec;
  enter: number;
  safe: SafeAreaMetrics;
}> = ({ spec, enter, safe }) => {
  const isLandscape = safe.orientation === 'landscape';

  return (
    <div
      style={{
        position: 'absolute',
        top: isLandscape ? Math.round(310 * safe.scale) : Math.round(520 * safe.scale),
        left: isLandscape ? Math.round(180 * safe.scale) : Math.round(96 * safe.scale),
        right: isLandscape ? Math.round(180 * safe.scale) : Math.round(112 * safe.scale),
        padding: `${Math.round(44 * safe.scale)}px ${Math.round(42 * safe.scale)}px`,
        backgroundColor: 'rgba(34, 23, 16, 0.08)',
        borderTop: '4px solid #3B2516',
        borderBottom: '4px solid #3B2516',
        opacity: enter,
        transform: `translateY(${(1 - enter) * 20}px)`,
      }}
    >
      <div style={{ fontSize: Math.round(78 * safe.scale), lineHeight: 0.6, color: '#A53524', opacity: 0.65 }}>“</div>
      <div
        style={{
          fontSize: Math.round(38 * safe.scale),
          fontStyle: 'italic',
          lineHeight: 1.48,
          color: '#22160F',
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
            color: '#5A3E29',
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
