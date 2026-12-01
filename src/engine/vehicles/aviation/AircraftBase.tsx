import type React from 'react';
import { useMemo } from 'react';
import * as THREE from 'three';
import type {
  ArticulationKeyframes,
  AviationPresetId,
  TechLiveryPalette,
} from '../../../schema/tech';
import { HardSurfaceMesh } from '../../core/materials';

export interface AircraftRealSpec {
  id: AviationPresetId;
  displayName: string;
  role: string;
  year: number;
  wingspanMeters: number;
  lengthMeters: number;
  maxMach: string;
  /** Nominal local wingspan in world units at scale = 1.0 */
  modelSpanUnits: number;
  defaultLivery: Required<Pick<TechLiveryPalette, 'primary' | 'secondary' | 'accent' | 'canopy'>>;
}

export const AIRCRAFT_SPECS: Record<AviationPresetId, AircraftRealSpec> = {
  f22: {
    id: 'f22',
    displayName: 'F-22 Raptor',
    role: '5th-Gen Air Superiority Fighter',
    year: 2005,
    wingspanMeters: 13.56,
    lengthMeters: 18.92,
    maxMach: 'Mach 2.25',
    modelSpanUnits: 3.6,
    defaultLivery: {
      primary: '#6E7985',
      secondary: '#4E5863',
      accent: '#8D98A4',
      canopy: '#D4A84E',
    },
  },
  f35: {
    id: 'f35',
    displayName: 'F-35 Lightning II',
    role: '5th-Gen Multirole / STOVL Fighter',
    year: 2015,
    wingspanMeters: 10.7,
    lengthMeters: 15.7,
    maxMach: 'Mach 1.60',
    modelSpanUnits: 3.1,
    defaultLivery: {
      primary: '#59636E',
      secondary: '#404852',
      accent: '#7A8591',
      canopy: '#C99E4C',
    },
  },
  j20: {
    id: 'j20',
    displayName: 'Chengdu J-20',
    role: '5th-Gen Canard Stealth Fighter',
    year: 2017,
    wingspanMeters: 13.0,
    lengthMeters: 21.2,
    maxMach: 'Mach 2.00',
    modelSpanUnits: 3.5,
    defaultLivery: {
      primary: '#525B66',
      secondary: '#3B434D',
      accent: '#768290',
      canopy: '#C49A48',
    },
  },
  su57: {
    id: 'su57',
    displayName: 'Sukhoi Su-57',
    role: '5th-Gen Twin-TVC Stealth Fighter',
    year: 2020,
    wingspanMeters: 14.1,
    lengthMeters: 20.1,
    maxMach: 'Mach 2.00',
    modelSpanUnits: 3.7,
    defaultLivery: {
      primary: '#6E8394',
      secondary: '#3C4B5C',
      accent: '#9EB2C2',
      canopy: '#BFA054',
    },
  },
  b2: {
    id: 'b2',
    displayName: 'Northrop B-2 Spirit',
    role: 'Flying-Wing Stealth Strategic Bomber',
    year: 1997,
    wingspanMeters: 52.4,
    lengthMeters: 21.0,
    maxMach: 'Mach 0.95',
    modelSpanUnits: 6.4,
    defaultLivery: {
      primary: '#4A5462',
      secondary: '#323A46',
      accent: '#687485',
      canopy: '#1D2C3D',
    },
  },
  b777: {
    id: 'b777',
    displayName: 'Boeing 777',
    role: 'Long-Range Twin Widebody Airliner',
    year: 1995,
    wingspanMeters: 64.8,
    lengthMeters: 73.9,
    maxMach: 'Mach 0.89',
    modelSpanUnits: 6.8,
    defaultLivery: {
      primary: '#E8EDF2',
      secondary: '#2A558C',
      accent: '#C94436',
      canopy: '#1D2938',
    },
  },
  a380: {
    id: 'a380',
    displayName: 'Airbus A380',
    role: 'Full Double-Deck Superjumbo Airliner',
    year: 2007,
    wingspanMeters: 79.75,
    lengthMeters: 72.72,
    maxMach: 'Mach 0.89',
    modelSpanUnits: 7.4,
    defaultLivery: {
      primary: '#EAEFF4',
      secondary: '#1F4B85',
      accent: '#3B9AD9',
      canopy: '#192432',
    },
  },
};

export interface AircraftComponentProps {
  livery?: TechLiveryPalette;
  articulations?: ArticulationKeyframes;
  progress?: number;
  timeSec?: number;
  thermalOverlay?: boolean;
}

/**
 * Shared spinning turbofan rotor disc + blades (used by Boeing 777, Airbus A380, and Turbofan Cutaway).
 */
export const SpinningTurbofanBlades: React.FC<{
  radius: number;
  bladeCount?: number;
  timeSec: number;
  fanSpeed?: number;
  position?: [number, number, number];
  hubColor?: string;
  bladeColor?: string;
}> = ({
  radius,
  bladeCount = 12,
  timeSec,
  fanSpeed = 3.2,
  position = [0, 0, 0],
  hubColor = '#28303B',
  bladeColor = '#8F9AA6',
}) => {
  const spin = timeSec * fanSpeed * Math.PI * 2;
  const hubGeo = useMemo(() => {
    const g = new THREE.ConeGeometry(radius * 0.24, radius * 0.42, 12);
    g.rotateX(-Math.PI / 2);
    return g;
  }, [radius]);
  const bladeGeo = useMemo(
    () => new THREE.BoxGeometry(radius * 0.14, radius * 0.82, radius * 0.045),
    [radius]
  );

  return (
    <group position={position} rotation={[0, 0, spin]}>
      <HardSurfaceMesh
        geometry={hubGeo}
        color={hubColor}
        outlineLayer="prop"
        outlineThickness={0.008}
        creaseThresholdDeg={30}
      />
      {Array.from({ length: bladeCount }).map((_, idx) => {
        const angle = (idx / bladeCount) * Math.PI * 2;
        return (
          <group key={idx} rotation={[0, 0, angle]}>
            <HardSurfaceMesh
              geometry={bladeGeo}
              color={bladeColor}
              position={[0, radius * 0.46, 0]}
              rotation={[0, 0.34, 0]}
              outlineLayer="none"
              creaseThresholdDeg={0}
            />
          </group>
        );
      })}
    </group>
  );
};

/**
 * Shared Retractable Tricycle / Multi-Bogie Landing Gear assembly (`deploy: 0..1`).
 */
export const RetractableLandingGear: React.FC<{
  deploy: number;
  nosePos: [number, number, number];
  mainPos: [number, number, number]; // mirrored +/- X
  strutLength?: number;
  wheelRadius?: number;
  wheelsPerMainBogie?: 1 | 2 | 3; // 3 = Boeing 777 iconic 6-wheel bogie!
}> = ({
  deploy,
  nosePos,
  mainPos,
  strutLength = 0.48,
  wheelRadius = 0.11,
  wheelsPerMainBogie = 1,
}) => {
  if (deploy <= 0.02) return null;

  const strutGeo = useMemo(
    () => new THREE.CylinderGeometry(wheelRadius * 0.24, wheelRadius * 0.24, strutLength, 10),
    [wheelRadius, strutLength]
  );
  const wheelGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(wheelRadius, wheelRadius, wheelRadius * 0.65, 14);
    g.rotateZ(Math.PI / 2);
    return g;
  }, [wheelRadius]);
  const bogieBeamGeo = useMemo(
    () => new THREE.BoxGeometry(wheelRadius * 0.4, wheelRadius * 0.35, wheelRadius * 2.5 * wheelsPerMainBogie),
    [wheelRadius, wheelsPerMainBogie]
  );

  const swingAngle = (1 - deploy) * (Math.PI * 0.52);

  return (
    <group>
      {/* Nose Gear */}
      <group position={nosePos} rotation={[swingAngle, 0, 0]}>
        <HardSurfaceMesh
          geometry={strutGeo}
          color="#BCC4CE"
          position={[0, -strutLength * 0.5, 0]}
          outlineLayer="prop"
          outlineThickness={0.007}
        />
        <HardSurfaceMesh
          geometry={wheelGeo}
          color="#23272E"
          position={[-wheelRadius * 0.42, -strutLength, 0]}
          outlineLayer="prop"
          outlineThickness={0.007}
        />
        <HardSurfaceMesh
          geometry={wheelGeo}
          color="#23272E"
          position={[wheelRadius * 0.42, -strutLength, 0]}
          outlineLayer="prop"
          outlineThickness={0.007}
        />
      </group>

      {/* Port & Starboard Main Landing Gear */}
      {[-1, 1].map((side) => (
        <group
          key={side}
          position={[mainPos[0] * side, mainPos[1], mainPos[2]]}
          rotation={[0, 0, -side * swingAngle]}
        >
          <HardSurfaceMesh
            geometry={strutGeo}
            color="#BCC4CE"
            position={[0, -strutLength * 0.5, 0]}
            outlineLayer="prop"
            outlineThickness={0.007}
          />
          {wheelsPerMainBogie > 1 ? (
            <HardSurfaceMesh
              geometry={bogieBeamGeo}
              color="#7B8591"
              position={[0, -strutLength, 0]}
              outlineLayer="prop"
              outlineThickness={0.006}
            />
          ) : null}
          {Array.from({ length: wheelsPerMainBogie }).map((_, axleIdx) => {
            const zOff = (axleIdx - (wheelsPerMainBogie - 1) / 2) * wheelRadius * 2.25;
            return (
              <group key={axleIdx} position={[0, -strutLength, zOff]}>
                <HardSurfaceMesh
                  geometry={wheelGeo}
                  color="#23272E"
                  position={[-wheelRadius * 0.52, 0, 0]}
                  outlineLayer="prop"
                  outlineThickness={0.007}
                />
                {wheelsPerMainBogie > 1 ? (
                  <HardSurfaceMesh
                    geometry={wheelGeo}
                    color="#23272E"
                    position={[wheelRadius * 0.52, 0, 0]}
                    outlineLayer="prop"
                    outlineThickness={0.007}
                  />
                ) : null}
              </group>
            );
          })}
        </group>
      ))}
    </group>
  );
};

/**
 * Shared Internal Stealth Weapons Bay with articulated bay doors & visible ordnance missiles.
 */
export const InternalWeaponsBay: React.FC<{
  openAmount: number; // 0..1
  position: [number, number, number];
  width: number;
  length: number;
  missileCount?: number;
}> = ({ openAmount, position, width, length, missileCount = 4 }) => {
  const doorGeo = useMemo(() => new THREE.BoxGeometry(width * 0.5, 0.035, length), [width, length]);
  const cavityGeo = useMemo(
    () => new THREE.BoxGeometry(width * 0.94, 0.16, length * 0.94),
    [width, length]
  );
  const missileGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.032, 0.036, length * 0.78, 10);
    g.rotateX(Math.PI / 2);
    return g;
  }, [length]);

  const doorAngle = openAmount * (Math.PI * 0.56);

  return (
    <group position={position}>
      {/* Illuminated white-grey bay interior visible when doors swing open */}
      {openAmount > 0.05 ? (
        <group position={[0, 0.06, 0]}>
          <HardSurfaceMesh
            geometry={cavityGeo}
            color="#CFD6DE"
            emissive="#88A4BE"
            emissiveIntensity={0.22}
            outlineLayer="none"
            creaseThresholdDeg={25}
          />
          {Array.from({ length: missileCount }).map((_, idx) => {
            const x = ((idx + 0.5) / missileCount - 0.5) * width * 0.76;
            const drop = Math.max(0, openAmount - 0.45) * 0.16;
            return (
              <HardSurfaceMesh
                key={idx}
                geometry={missileGeo}
                color="#E4E8EC"
                position={[x, -0.04 - drop, 0]}
                outlineLayer="prop"
                outlineThickness={0.006}
              />
            );
          })}
        </group>
      ) : null}

      {/* Hinged Port & Starboard Bay Doors */}
      <group position={[-width * 0.5, 0, 0]} rotation={[0, 0, -doorAngle]}>
        <HardSurfaceMesh
          geometry={doorGeo}
          color="#4A5460"
          position={[width * 0.25, 0, 0]}
          outlineLayer="prop"
          outlineThickness={0.006}
        />
      </group>
      <group position={[width * 0.5, 0, 0]} rotation={[0, 0, doorAngle]}>
        <HardSurfaceMesh
          geometry={doorGeo}
          color="#4A5460"
          position={[-width * 0.25, 0, 0]}
          outlineLayer="prop"
          outlineThickness={0.006}
        />
      </group>
    </group>
  );
};
