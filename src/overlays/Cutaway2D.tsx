import React from 'react';
import { evolvePath } from '@remotion/paths';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Cutaway2DSpec } from '../schema/storyboard';

/**
 * Generic Hybrid 2D Cutaway Insert (1–3 seconds) for 9:16 Vertical Documentaries (v2.0).
 * Completely decoupled from any single episode's geography. Supports all 3 modes:
 * 1) `tactical-map` — data-driven coastline, terrain chevrons, animated routes, waypoints & compass rose
 * 2) `timeline` — animated chronological spine with spring-in historical milestone cards
 * 3) `source-archive` — archival primary-source manuscript citation card
 */
export const Cutaway2D: React.FC<{
  spec: Cutaway2DSpec;
  durationInFrames: number;
}> = ({ spec, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 120 },
  });
  const exit = interpolate(frame, [durationInFrames - 8, durationInFrames], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const routeProg = interpolate(frame, [6, Math.max(18, durationInFrames - 16)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const secProg = interpolate(frame, [16, Math.max(24, durationInFrames - 10)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const primaryPath = spec.routePathD ? evolvePath(routeProg, spec.routePathD) : null;
  const secondaryPath = spec.secondaryRoutePathD ? evolvePath(secProg, spec.secondaryRoutePathD) : null;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#E9DCC0',
        opacity: enter * exit,
        fontFamily: 'Georgia, "Times New Roman", serif',
      }}
    >
      {/* Archival Parchment Backdrop SVG */}
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <radialGradient id="parchmentVignette" cx="50%" cy="48%" r="68%">
            <stop offset="0%" stopColor="rgba(246, 236, 212, 0)" />
            <stop offset="80%" stopColor="rgba(96, 65, 38, 0.18)" />
            <stop offset="100%" stopColor="rgba(45, 28, 16, 0.48)" />
          </radialGradient>
        </defs>

        {/* Cartographic subtle grid lines */}
        {Array.from({ length: 9 }).map((_, idx) => (
          <line
            key={`v-${idx}`}
            x1={(idx + 1) * 108}
            y1={0}
            x2={(idx + 1) * 108}
            y2={1920}
            stroke="rgba(78, 52, 30, 0.1)"
            strokeWidth={1.5}
          />
        ))}
        {Array.from({ length: 15 }).map((_, idx) => (
          <line
            key={`h-${idx}`}
            x1={0}
            y1={(idx + 1) * 120}
            x2={1080}
            y2={(idx + 1) * 120}
            stroke="rgba(78, 52, 30, 0.1)"
            strokeWidth={1.5}
          />
        ))}

        {/* === MODE 1: DATA-DRIVEN TACTICAL MAP === */}
        {spec.type === 'tactical-map' ? (
          <>
            {/* Optional Coastline / Sea Layer provided by episode data */}
            {spec.coastlinePathD ? (
              <path
                d={spec.coastlinePathD}
                fill={spec.waterColor ?? '#35556B'}
                stroke="#1C2C38"
                strokeWidth={5}
              />
            ) : null}

            {spec.waterLabel ? (
              <text
                x={spec.waterLabelPos?.[0] ?? 150}
                y={spec.waterLabelPos?.[1] ?? 1040}
                fill="rgba(240, 228, 200, 0.58)"
                fontSize={36}
                fontStyle="italic"
                letterSpacing="0.28em"
                transform={`rotate(${spec.waterLabelPos?.[2] ?? 0} ${spec.waterLabelPos?.[0] ?? 150} ${spec.waterLabelPos?.[1] ?? 1040})`}
              >
                {spec.waterLabel}
              </text>
            ) : null}

            {/* Optional Stylized Relief Hill Chevrons */}
            {(spec.terrainMarks ?? []).map(([mx, my], i) => (
              <path
                key={`hill-${i}`}
                d={`M ${mx - 65} ${my + 26} L ${mx - 12} ${my - 28} L ${mx + 14} ${my - 4} L ${mx + 42} ${my - 32} L ${mx + 82} ${my + 26} Z`}
                fill="#B79465"
                stroke="#3B2516"
                strokeWidth={4}
              />
            ))}

            {/* Minimalist Archival Compass Rose */}
            <g transform="translate(915, 520)" opacity={0.45}>
              <circle r={44} fill="none" stroke="#3B2516" strokeWidth={2.5} />
              <path d="M 0 -54 L 10 -10 L 54 0 L 10 10 L 0 54 L -10 10 L -54 0 L -10 -10 Z" fill="#5A3D26" />
              <text x={0} y={-62} textAnchor="middle" fill="#3B2516" fontSize={22} fontWeight={700}>
                N
              </text>
            </g>

            {/* Primary Animated Route */}
            {spec.routePathD && primaryPath ? (
              <>
                <path
                  d={spec.routePathD}
                  fill="none"
                  stroke="rgba(35, 22, 14, 0.25)"
                  strokeWidth={18}
                  strokeLinecap="round"
                  strokeDasharray={primaryPath.strokeDasharray}
                  strokeDashoffset={primaryPath.strokeDashoffset}
                />
                <path
                  d={spec.routePathD}
                  fill="none"
                  stroke="#2C1D14"
                  strokeWidth={8}
                  strokeLinecap="round"
                  strokeDasharray={primaryPath.strokeDasharray}
                  strokeDashoffset={primaryPath.strokeDashoffset}
                />
              </>
            ) : null}

            {/* Secondary Animated Route */}
            {spec.secondaryRoutePathD && secondaryPath ? (
              <path
                d={spec.secondaryRoutePathD}
                fill="none"
                stroke="#A53524"
                strokeWidth={8}
                strokeLinecap="round"
                strokeDasharray={secondaryPath.strokeDasharray}
                strokeDashoffset={secondaryPath.strokeDashoffset}
              />
            ) : null}

            {/* Waypoint Markers */}
            {(spec.points ?? []).map((pt, i) => {
              const pop = spring({
                frame: Math.max(0, frame - 6 - i * 5),
                fps,
                config: { damping: 14, stiffness: 130 },
              });
              return (
                <g key={pt.label} transform={`translate(${pt.x}, ${pt.y}) scale(${pop})`}>
                  <circle
                    r={pt.highlight ? 20 : 14}
                    fill={pt.highlight ? '#A53524' : '#2C1D14'}
                    stroke="#F5EAD2"
                    strokeWidth={5}
                  />
                  <text
                    x={pt.x > 640 ? -28 : 28}
                    y={-4}
                    textAnchor={pt.x > 640 ? 'end' : 'start'}
                    fill="#22160F"
                    fontSize={36}
                    fontWeight={700}
                  >
                    {pt.label}
                  </text>
                  {pt.sublabel ? (
                    <text
                      x={pt.x > 640 ? -28 : 28}
                      y={28}
                      textAnchor={pt.x > 640 ? 'end' : 'start'}
                      fill="#5A3E29"
                      fontFamily="Segoe UI, Inter, sans-serif"
                      fontSize={22}
                      fontWeight={600}
                    >
                      {pt.sublabel}
                    </text>
                  ) : null}
                </g>
              );
            })}
          </>
        ) : null}

        {/* Archival Double Border */}
        <rect x={36} y={36} width={1008} height={1848} fill="none" stroke="#3B2718" strokeWidth={4} />
        <rect x={48} y={48} width={984} height={1824} fill="none" stroke="rgba(165, 114, 48, 0.55)" strokeWidth={2} />
        <rect x={0} y={0} width={1080} height={1920} fill="url(#parchmentVignette)" />
      </svg>

      {/* Top Documentary Header Card (inside top safe zone) */}
      <div
        style={{
          position: 'absolute',
          top: 175,
          left: 72,
          right: 72,
          padding: '22px 28px',
          backgroundColor: 'rgba(24, 18, 15, 0.9)',
          borderLeft: '6px solid #E2A94B',
          boxShadow: '0 12px 30px rgba(0,0,0,0.32)',
        }}
      >
        <div
          style={{
            fontFamily: 'Segoe UI, Inter, sans-serif',
            fontSize: 20,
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
            fontSize: 42,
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
            fontSize: 22,
            color: 'rgba(251, 243, 224, 0.82)',
            marginTop: 4,
          }}
        >
          {spec.subtitle}
        </div>
      </div>

      {/* === MODE 2: CHRONOLOGICAL TIMELINE === */}
      {spec.type === 'timeline' && spec.timelineEvents ? (
        <div
          style={{
            position: 'absolute',
            top: 430,
            left: 110,
            right: 120,
            display: 'flex',
            flexDirection: 'column',
            gap: 34,
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: 22,
              top: 20,
              bottom: 20,
              width: 5,
              backgroundColor: '#3B2516',
              opacity: 0.7,
            }}
          />
          {spec.timelineEvents.map((ev, idx) => {
            const pop = spring({
              frame: Math.max(0, frame - 6 - idx * 7),
              fps,
              config: { damping: 16, stiffness: 130 },
            });
            return (
              <div
                key={`${ev.year}-${idx}`}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 28,
                  opacity: pop,
                  transform: `translateX(${(1 - pop) * 28}px)`,
                }}
              >
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 999,
                    backgroundColor: ev.highlight ? '#A53524' : '#2C1D14',
                    border: '5px solid #F5EAD2',
                    flexShrink: 0,
                    marginTop: 12,
                    zIndex: 2,
                  }}
                />
                <div
                  style={{
                    flex: 1,
                    padding: '20px 26px',
                    backgroundColor: ev.highlight
                      ? 'rgba(165, 53, 36, 0.14)'
                      : 'rgba(44, 29, 20, 0.08)',
                    borderLeft: `5px solid ${ev.highlight ? '#A53524' : '#3B2516'}`,
                    borderRadius: 6,
                  }}
                >
                  <div
                    style={{
                      fontFamily: 'Segoe UI, Inter, sans-serif',
                      fontSize: 22,
                      fontWeight: 800,
                      letterSpacing: '0.14em',
                      color: ev.highlight ? '#A53524' : '#5A3E29',
                    }}
                  >
                    {ev.year}
                  </div>
                  <div style={{ fontSize: 34, fontWeight: 700, color: '#22160F', marginTop: 4 }}>
                    {ev.title}
                  </div>
                  <div
                    style={{
                      fontFamily: 'Segoe UI, Inter, sans-serif',
                      fontSize: 23,
                      color: '#473120',
                      marginTop: 6,
                      lineHeight: 1.4,
                    }}
                  >
                    {ev.detail}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      {/* === MODE 3: PRIMARY-SOURCE ARCHIVE CARD === */}
      {spec.type === 'source-archive' ? (
        <div
          style={{
            position: 'absolute',
            top: 520,
            left: 96,
            right: 112,
            padding: '48px 42px',
            backgroundColor: 'rgba(34, 23, 16, 0.08)',
            borderTop: '4px solid #3B2516',
            borderBottom: '4px solid #3B2516',
            opacity: enter,
            transform: `translateY(${(1 - enter) * 20}px)`,
          }}
        >
          <div style={{ fontSize: 78, lineHeight: 0.6, color: '#A53524', opacity: 0.65 }}>“</div>
          <div
            style={{
              fontSize: 38,
              fontStyle: 'italic',
              lineHeight: 1.48,
              color: '#22160F',
              marginTop: 18,
            }}
          >
            {spec.archiveQuote ?? spec.subtitle}
          </div>
          {spec.archiveSource ? (
            <div
              style={{
                marginTop: 34,
                fontFamily: 'Segoe UI, Inter, sans-serif',
                fontSize: 24,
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
      ) : null}

      {/* Archival Footnote cleanly below subtitle safe zone */}
      <div
        style={{
          position: 'absolute',
          bottom: 245,
          left: 72,
          right: 120,
          textAlign: 'center',
          fontFamily: 'Segoe UI, Inter, sans-serif',
          fontSize: 20,
          fontStyle: 'italic',
          color: '#3A281A',
        }}
      >
        {spec.footnote}
      </div>
    </AbsoluteFill>
  );
};
