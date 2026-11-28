import type React from 'react';
import { evolvePath } from '@remotion/paths';
import { spring } from 'remotion';
import type { Cutaway2DSpec } from '../../schema/storyboard';
import type { CutawayTimingState } from './cutawayTiming';

/**
 * Data-driven SVG Tactical Map layer (coastlines, relief chevrons, animated routes,
 * waypoint markers, and compass rose) rendered inside the responsive parchment viewBox.
 */
export const TacticalMapView: React.FC<{
  spec: Cutaway2DSpec;
  timing: CutawayTimingState;
  fps: number;
  width: number;
  height: number;
}> = ({ spec, timing, fps, width, height }) => {
  const primaryPath = spec.routePathD
    ? evolvePath(timing.primaryRouteProgress, spec.routePathD)
    : null;
  const secondaryPath = spec.secondaryRoutePathD
    ? evolvePath(timing.secondaryRouteProgress, spec.secondaryRoutePathD)
    : null;

  const isLandscape = width > height;
  const compassX = isLandscape ? width - 165 : width - 165;
  const compassY = isLandscape ? 250 : 520;
  const anchorFlipX = width * 0.6;

  return (
    <>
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
          y={spec.waterLabelPos?.[1] ?? Math.round(height * 0.54)}
          fill="rgba(240, 228, 200, 0.58)"
          fontSize={36}
          fontStyle="italic"
          letterSpacing="0.28em"
          transform={`rotate(${spec.waterLabelPos?.[2] ?? 0} ${spec.waterLabelPos?.[0] ?? 150} ${spec.waterLabelPos?.[1] ?? Math.round(height * 0.54)})`}
        >
          {spec.waterLabel}
        </text>
      ) : null}

      {(spec.terrainMarks ?? []).map(([mx, my], i) => (
        <path
          key={`hill-${i}`}
          d={`M ${mx - 65} ${my + 26} L ${mx - 12} ${my - 28} L ${mx + 14} ${my - 4} L ${mx + 42} ${my - 32} L ${mx + 82} ${my + 26} Z`}
          fill="#B79465"
          stroke="#3B2516"
          strokeWidth={4}
        />
      ))}

      {/* Archival Compass Rose */}
      <g transform={`translate(${compassX}, ${compassY})`} opacity={0.45}>
        <circle r={44} fill="none" stroke="#3B2516" strokeWidth={2.5} />
        <path d="M 0 -54 L 10 -10 L 54 0 L 10 10 L 0 54 L -10 10 L -54 0 L -10 -10 Z" fill="#5A3D26" />
        <text x={0} y={-62} textAnchor="middle" fill="#3B2516" fontSize={22} fontWeight={700}>
          N
        </text>
      </g>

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

      {(spec.points ?? []).map((pt, i) => {
        const pop = spring({
          frame: timing.markerDelayFrames(i),
          fps,
          config: { damping: 14, stiffness: 130 },
        });
        const alignLeft = pt.x > anchorFlipX;
        return (
          <g key={pt.label} transform={`translate(${pt.x}, ${pt.y}) scale(${pop})`}>
            <circle
              r={pt.highlight ? 20 : 14}
              fill={pt.highlight ? '#A53524' : '#2C1D14'}
              stroke="#F5EAD2"
              strokeWidth={5}
            />
            <text
              x={alignLeft ? -28 : 28}
              y={-4}
              textAnchor={alignLeft ? 'end' : 'start'}
              fill="#22160F"
              fontSize={36}
              fontWeight={700}
            >
              {pt.label}
            </text>
            {pt.sublabel ? (
              <text
                x={alignLeft ? -28 : 28}
                y={28}
                textAnchor={alignLeft ? 'end' : 'start'}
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
  );
};
