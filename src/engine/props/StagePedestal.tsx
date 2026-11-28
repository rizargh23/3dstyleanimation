import type React from 'react';
import { OutlinedRoundedBox } from '../core/materials';

const DEFAULT_PEDESTAL_ARGS: [number, number, number] = [11.2, 0.24, 2.6];

/**
 * Modular Wood-Textured Diorama Pedestal Platform (for character lineups or interior stages).
 */
export const StagePedestal: React.FC<{
  position: [number, number, number];
  args?: [number, number, number];
  color?: string;
}> = ({ position, args = DEFAULT_PEDESTAL_ARGS, color = '#3A2A22' }) => {
  return (
    <OutlinedRoundedBox
      args={args}
      radius={0.08}
      color={color}
      surfaceTexture="wood"
      position={position}
      outlineThickness={0.016}
    />
  );
};
