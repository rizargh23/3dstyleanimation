export type EmotionId =
  | 'neutral'
  | 'happy'
  | 'sad'
  | 'angry'
  | 'fearful'
  | 'surprised'
  | 'disgusted'
  | 'curious'
  | 'confused'
  | 'suspicious'
  | 'proud'
  | 'embarrassed'
  | 'relieved'
  | 'frustrated'
  | 'determined'
  | 'exhausted'
  | 'shocked';

export interface FacialBonePose {
  jawPitchRad: number;
  jawSlideX: number;
  jawProtrudeZ: number;
  tongueRootPitchRad: number;
  tongueRootYawRad?: number;
  eyeLeftYawRad: number;
  eyeLeftPitchRad: number;
  eyeRightYawRad: number;
  eyeRightPitchRad: number;
  lidUpperLeftRad: number;
  lidLowerLeftRad: number;
  lidUpperRightRad: number;
  lidLowerRightRad: number;
}

export interface FacialWrinkleWeights {
  forehead: number;
  glabella: number;
  crowsFeetL: number;
  crowsFeetR: number;
  nasolabialL: number;
  nasolabialR: number;
  noseBridge: number;
  chin: number;
}

export interface FacialPose {
  /** Canonical ARKit-52 keys in [0..1]. */
  morphs: Record<string, number>;
  /** Sparse corrective morph weights in [0..1]. */
  correctives: Record<string, number>;
  bones: FacialBonePose;
  /** Normalized pupil dilation in [0..1]. */
  pupilDilation: number;
  wrinkles: FacialWrinkleWeights;
}

export interface FaceRig {
  solve(timeSec: number, state: unknown): FacialPose;
  apply(pose: FacialPose): void;
}
