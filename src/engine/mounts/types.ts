import type React from 'react';

export const ZERO_MOUNT_POS: [number, number, number] = [0, 0, 0];

export interface MountProps {
  position?: [number, number, number];
  rotationY?: number;
  timeSec: number;
  isMoving?: boolean;
  hasCargoPacks?: boolean;
  coatColor?: string;
  saddleColor?: string;
  children?: React.ReactNode; // Optional mounted rider in saddle socket
}
