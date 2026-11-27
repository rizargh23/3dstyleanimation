import React from 'react';
import { evolvePath } from '@remotion/paths';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Cutaway2DSpec } from '../schema/storyboard';

/**
 * Hybrid 2D Cutaway Insert (1-3 seconds) for 9:16 Vertical Documentaries.
 * Used strictly as a supporting element between 3D character action scenes
 * to clarify geography, movement routes, or chronology.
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
      {/* Subtle parchment grid & warm archival border */}
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <radialGradient id="parchmentVignette" cx="50%" cy="48%" r="68%">
            <stop offset="0%" stopColor="rgba(246, 236, 212, 0)" />
            <stop offset="80%" stopColor="rgba(96, 65, 38, 0.18)" />
            <stop offset="100%" stopColor="rgba(45, 28, 16, 0.45)" />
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

        {/* Western Red Sea coastal band (stylized clean cel-map) */}
        <path
          d="M 0 0 L 290 0 L 325 460 L 365 980 L 420 1480 L 480 1920 L 0 1920 Z"
          fill="#35556B"
          stroke="#1C2C38"
          strokeWidth={5}
        />
        <text
          x={145}
          y={1040}
          fill="rgba(240, 228, 200, 0.55)"
          fontSize={36}
          fontStyle="italic"
          letterSpacing="0.28em"
          transform="rotate(79 145 1040)"
        >
          LAUT MERAH
        </text>

        {/* Stylized relief hill chevrons (clear of waypoint text) */}
        {[
          [820, 530],
          [835, 860],
          [780, 1110],
          [490, 740],
        ].map(([mx, my], i) => (
          <path
            key={`hill-${i}`}
            d={`M ${mx - 65} ${my + 26} L ${mx - 12} ${my - 28} L ${mx + 14} ${my - 4} L ${mx + 42} ${my - 32} L ${mx + 82} ${my + 26} Z`}
            fill="#B79465"
            stroke="#3B2516"
            strokeWidth={4}
          />
        ))}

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

        {/* Secondary Route (e.g. Makkah force advancing) */}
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
          backgroundColor: 'rgba(24, 18, 15, 0.88)',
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
            color: 'rgba(251, 243, 224, 0.8)',
            marginTop: 4,
          }}
        >
          {spec.subtitle}
        </div>
      </div>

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
