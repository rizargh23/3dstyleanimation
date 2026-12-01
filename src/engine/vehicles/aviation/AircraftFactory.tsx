import type React from 'react';
import type {
  ArticulationKeyframes,
  AviationPresetId,
  TechLiveryPalette,
} from '../../../schema/tech';
import { B2SpiritModel } from './B2Spirit';
import { AirbusA380Model, Boeing777Model } from './CommercialAirliners';
import {
  ChengduJ20Model,
  F22RaptorModel,
  F35LightningModel,
  SukhoiSu57Model,
} from './StealthFighters';

export interface AircraftFactoryProps {
  preset: AviationPresetId;
  livery?: TechLiveryPalette;
  articulations?: ArticulationKeyframes;
  progress?: number;
  timeSec?: number;
  thermalOverlay?: boolean;
}

/**
 * Declarative Dispatcher for all 7 Reference Aviation Blueprints:
 * `f22`, `f35`, `j20`, `su57`, `b2`, `b777`, `a380`.
 */
export const AircraftFactory: React.FC<AircraftFactoryProps> = ({
  preset,
  livery,
  articulations,
  progress = 0,
  timeSec = 0,
  thermalOverlay = false,
}) => {
  switch (preset) {
    case 'f22':
      return (
        <F22RaptorModel
          livery={livery}
          articulations={articulations}
          progress={progress}
          timeSec={timeSec}
          thermalOverlay={thermalOverlay}
        />
      );
    case 'f35':
      return (
        <F35LightningModel
          livery={livery}
          articulations={articulations}
          progress={progress}
          timeSec={timeSec}
          thermalOverlay={thermalOverlay}
        />
      );
    case 'j20':
      return (
        <ChengduJ20Model
          livery={livery}
          articulations={articulations}
          progress={progress}
          timeSec={timeSec}
          thermalOverlay={thermalOverlay}
        />
      );
    case 'su57':
      return (
        <SukhoiSu57Model
          livery={livery}
          articulations={articulations}
          progress={progress}
          timeSec={timeSec}
          thermalOverlay={thermalOverlay}
        />
      );
    case 'b2':
      return (
        <B2SpiritModel
          livery={livery}
          articulations={articulations}
          progress={progress}
          timeSec={timeSec}
          thermalOverlay={thermalOverlay}
        />
      );
    case 'b777':
      return (
        <Boeing777Model
          livery={livery}
          articulations={articulations}
          progress={progress}
          timeSec={timeSec}
          thermalOverlay={thermalOverlay}
        />
      );
    case 'a380':
      return (
        <AirbusA380Model
          livery={livery}
          articulations={articulations}
          progress={progress}
          timeSec={timeSec}
          thermalOverlay={thermalOverlay}
        />
      );
    default:
      return null;
  }
};
