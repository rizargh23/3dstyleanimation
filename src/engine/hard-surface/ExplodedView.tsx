import type React from 'react';
import { analyticSpring } from '../core/prng';

/**
 * Pure deterministic exploded-view offset calculator with spring easing.
 * Smoothly separates sub-components along their assigned `[dx, dy, dz]` explosion vector
 * as `explodeFactor` progresses from `0` (assembled) to `1` (fully exploded).
 */
export function computeExplodedOffset(
  basePosition: [number, number, number],
  explodeVector: [number, number, number],
  explodeFactor: number,
  staggerDelay = 0
): [number, number, number] {
  const clamped = Math.max(0, Math.min(1, explodeFactor));
  if (clamped <= 0.0001) return basePosition;

  const span = Math.max(0.1, 1 - staggerDelay);
  const localT = Math.max(0, Math.min(1, (clamped - staggerDelay) / span));
  const eased = analyticSpring(localT, 0.78, 9.5);

  return [
    basePosition[0] + explodeVector[0] * eased,
    basePosition[1] + explodeVector[1] * eased,
    basePosition[2] + explodeVector[2] * eased,
  ];
}

export interface ExplodedViewPartProps {
  basePosition?: [number, number, number];
  explodeVector: [number, number, number];
  explodeFactor: number;
  /** Optional 0..0.5 sequential peel stagger */
  staggerDelay?: number;
  rotation?: [number, number, number];
  children: React.ReactNode;
}

/**
 * Declarative sub-component container for Exploded View animations (`explodeFactor: 0 -> 1`).
 */
export const ExplodedViewPart: React.FC<ExplodedViewPartProps> = ({
  basePosition = [0, 0, 0],
  explodeVector,
  explodeFactor,
  staggerDelay = 0,
  rotation = [0, 0, 0],
  children,
}) => {
  const pos = computeExplodedOffset(basePosition, explodeVector, explodeFactor, staggerDelay);
  return (
    <group position={pos} rotation={rotation}>
      {children}
    </group>
  );
};
