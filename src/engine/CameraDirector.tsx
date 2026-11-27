import React, { useLayoutEffect } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { CameraKeyframe3D } from '../schema/storyboard';
import { easeInOutCubic, lerp } from './prng';

export interface CameraDirectorProps {
  keyframe: CameraKeyframe3D;
  progress: number; // 0..1 deterministic progress inside current scene
}

/**
 * Deterministic 3D Camera Director driven strictly by Remotion frame progress.
 * Supports high-angle establishing, wide, medium, close-up, OTS, tracking, dolly, and foreground framing.
 */
export const CameraDirector: React.FC<CameraDirectorProps> = ({ keyframe, progress }) => {
  const camera = useThree((state) => state.camera) as THREE.PerspectiveCamera;
  const eased = easeInOutCubic(progress);

  const px = lerp(keyframe.startPosition[0], keyframe.endPosition[0], eased);
  const py = lerp(keyframe.startPosition[1], keyframe.endPosition[1], eased);
  const pz = lerp(keyframe.startPosition[2], keyframe.endPosition[2], eased);

  const lx = lerp(keyframe.startLookAt[0], keyframe.endLookAt[0], eased);
  const ly = lerp(keyframe.startLookAt[1], keyframe.endLookAt[1], eased);
  const lz = lerp(keyframe.startLookAt[2], keyframe.endLookAt[2], eased);

  useLayoutEffect(() => {
    camera.position.set(px, py, pz);
    if (keyframe.fov && Math.abs(camera.fov - keyframe.fov) > 0.01) {
      camera.fov = keyframe.fov;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(lx, ly, lz);
    camera.updateMatrixWorld();
  }, [camera, px, py, pz, lx, ly, lz, keyframe.fov]);

  return null;
};
