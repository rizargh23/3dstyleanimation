import type React from 'react';
import { useMemo } from 'react';
import * as THREE from 'three';
import type {
  ArticulationKeyframes,
  NavalPresetId,
  TechLiveryPalette,
} from '../../../schema/tech';
import { HardSurfaceMesh } from '../../core/materials';
import {
  evalScalarTrack,
  getExtrudedPlanformGeometry,
  getFuselageLatheGeometry,
} from '../../hard-surface/HardSurfacePrimitives';
import { VesselBowWake } from './StylizedOcean';

export interface NavalVesselProps {
  preset: NavalPresetId;
  livery?: TechLiveryPalette;
  articulations?: ArticulationKeyframes;
  progress?: number;
  timeSec?: number;
  showWake?: boolean;
}

/**
 * Modern Stealth Guided-Missile Destroyer (Aegis-class proportions):
 * Tumblehome/flared hull, forward naval turret, VLS missile cells, phased-array mast,
 * rotating search radar, helicopter deck & bow wake.
 */
const DestroyerModel: React.FC<Omit<NavalVesselProps, 'preset'>> = ({
  livery,
  articulations,
  progress = 0,
  timeSec = 0,
  showWake = true,
}) => {
  const hullColor = livery?.primary ?? '#5A6875';
  const deckColor = livery?.secondary ?? '#394450';
  const redHull = livery?.accent ?? '#8E342D';

  const turretYaw = evalScalarTrack(articulations?.turretYaw, progress, 0.25);
  const barrelPitch = evalScalarTrack(articulations?.barrelPitch, progress, 0.18);
  const radarSpin = timeSec * (articulations?.fanSpeed ?? 1.2) * Math.PI * 2;
  const bobY = Math.sin(timeSec * 1.9) * 0.05;
  const pitchRock = Math.cos(timeSec * 1.6) * 0.025;

  const hullGeo = useMemo(
    () =>
      getExtrudedPlanformGeometry(
        [
          [0, -3.2],
          [0.48, -1.75],
          [0.54, 1.85],
          [0.42, 3.05],
          [-0.42, 3.05],
          [-0.54, 1.85],
          [-0.48, -1.75],
        ],
        0.52,
        0.04,
        0.03
      ),
    []
  );
  const superGeo = useMemo(() => new THREE.BoxGeometry(0.76, 0.56, 2.2), []);
  const bridgeGeo = useMemo(() => new THREE.BoxGeometry(0.62, 0.36, 0.92), []);
  const mastGeo = useMemo(() => new THREE.CylinderGeometry(0.05, 0.14, 0.95, 6), []);
  const radarBarGeo = useMemo(() => new THREE.BoxGeometry(0.56, 0.09, 0.12), []);
  const vlsDeckGeo = useMemo(() => new THREE.BoxGeometry(0.48, 0.08, 0.62), []);
  const turretGeo = useMemo(() => new THREE.BoxGeometry(0.24, 0.18, 0.28), []);
  const barrelGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.024, 0.032, 0.48, 8);
    g.rotateX(Math.PI / 2);
    return g;
  }, []);
  const waterlineGeo = useMemo(() => new THREE.BoxGeometry(0.98, 0.16, 5.6), []);

  return (
    <group position={[0, bobY, 0]} rotation={[pitchRock, 0, 0]}>
      {/* Main Naval Hull + Red Boot-Top Waterline */}
      <HardSurfaceMesh
        geometry={hullGeo}
        color={hullColor}
        position={[0, 0.22, 0]}
        surfaceTexture="panel-lines"
      />
      <HardSurfaceMesh
        geometry={waterlineGeo}
        color={redHull}
        position={[0, -0.02, 0.1]}
        outlineLayer="none"
      />

      {/* Forward VLS Vertical Launch Cells */}
      <HardSurfaceMesh
        geometry={vlsDeckGeo}
        color={deckColor}
        position={[0, 0.52, -1.55]}
        surfaceTexture="grating"
        outlineLayer="prop"
      />

      {/* Articulated Forward Naval Gun Turret */}
      <group position={[0, 0.54, -2.18]} rotation={[0, turretYaw, 0]}>
        <HardSurfaceMesh geometry={turretGeo} color={hullColor} outlineLayer="prop" />
        <group position={[0, 0.02, -0.14]} rotation={[barrelPitch, 0, 0]}>
          <HardSurfaceMesh
            geometry={barrelGeo}
            color="#2E3640"
            position={[0, 0, -0.22]}
            outlineLayer="prop"
          />
        </group>
      </group>

      {/* Stepped Stealth Superstructure + Bridge + Rotating Radar Array */}
      <HardSurfaceMesh
        geometry={superGeo}
        color={hullColor}
        position={[0, 0.74, 0.05]}
        surfaceTexture="panel-lines"
      />
      <HardSurfaceMesh geometry={bridgeGeo} color={deckColor} position={[0, 1.16, -0.35]} />
      <HardSurfaceMesh
        geometry={mastGeo}
        color={deckColor}
        position={[0, 1.72, -0.28]}
        outlineLayer="prop"
      />
      <group position={[0, 2.2, -0.28]} rotation={[0, radarSpin, 0]}>
        <HardSurfaceMesh geometry={radarBarGeo} color="#D8E0E8" outlineLayer="prop" />
      </group>

      {showWake ? <VesselBowWake timeSec={timeSec} length={5.8} beam={0.95} position={[0, 0.05, 0.15]} /> : null}
    </group>
  );
};

/**
 * Supercarrier (Aircraft Carrier): Angled flight deck, starboard island superstructure,
 * rotating radar mast, runway markings & bow wake.
 */
const AircraftCarrierModel: React.FC<Omit<NavalVesselProps, 'preset'>> = ({
  livery,
  articulations,
  timeSec = 0,
  showWake = true,
}) => {
  const hullColor = livery?.primary ?? '#4B5764';
  const deckColor = livery?.secondary ?? '#313942';
  const radarSpin = timeSec * (articulations?.fanSpeed ?? 1.0) * Math.PI * 2;
  const bobY = Math.sin(timeSec * 1.4) * 0.035;

  const deckGeo = useMemo(
    () =>
      getExtrudedPlanformGeometry(
        [
          [-0.68, -4.1],
          [0.68, -4.1],
          [1.22, -1.2],
          [1.18, 3.85],
          [-0.78, 4.05],
          [-1.38, 1.25], // angled landing runway sponson!
          [-1.12, -1.65],
        ],
        0.16,
        0.03,
        0.02
      ),
    []
  );
  const hullGeo = useMemo(() => new THREE.BoxGeometry(1.48, 0.85, 7.6), []);
  const islandGeo = useMemo(() => new THREE.BoxGeometry(0.46, 0.96, 1.35), []);
  const radarGeo = useMemo(() => new THREE.BoxGeometry(0.58, 0.1, 0.12), []);
  const stripeGeo = useMemo(() => new THREE.BoxGeometry(0.08, 0.02, 5.4), []);

  return (
    <group position={[0, bobY, 0]}>
      <HardSurfaceMesh geometry={hullGeo} color={hullColor} position={[0, 0.34, 0]} />
      <HardSurfaceMesh
        geometry={deckGeo}
        color={deckColor}
        position={[0, 0.82, 0]}
        surfaceTexture="tarmac-asphalt"
        textureRepeat={[2, 4]}
      />
      {/* Angled landing centerline stripe */}
      <HardSurfaceMesh
        geometry={stripeGeo}
        color="#E5B94E"
        position={[-0.36, 0.92, 0.55]}
        rotation={[0, -0.15, 0]}
        outlineLayer="none"
      />
      {/* Starboard Island Superstructure */}
      <HardSurfaceMesh geometry={islandGeo} color={hullColor} position={[0.88, 1.34, 0.85]} />
      <group position={[0.88, 1.98, 0.85]} rotation={[0, radarSpin, 0]}>
        <HardSurfaceMesh geometry={radarGeo} color="#D8E0E8" outlineLayer="prop" />
      </group>
      {showWake ? <VesselBowWake timeSec={timeSec} length={7.8} beam={1.6} position={[0, 0.06, 0.2]} /> : null}
    </group>
  );
};

/**
 * Nuclear Submarine: Teardrop hydrodynamic hull, conning tower (sail) with diving planes,
 * cruciform stern fins, and spinning 7-blade skewed propeller.
 */
const NuclearSubmarineModel: React.FC<Omit<NavalVesselProps, 'preset'>> = ({
  livery,
  articulations,
  timeSec = 0,
  showWake = true,
}) => {
  const hullColor = livery?.primary ?? '#28313C';
  const accentColor = livery?.accent ?? '#1B222A';
  const propSpin = timeSec * (articulations?.fanSpeed ?? 4.0) * Math.PI * 2;
  const bobY = Math.sin(timeSec * 1.5) * 0.04;

  const hullGeo = useMemo(
    () =>
      getFuselageLatheGeometry(
        [
          [0.01, -3.15],
          [0.36, -2.85],
          [0.48, -2.2],
          [0.5, 1.15],
          [0.36, 2.35],
          [0.14, 3.1],
        ],
        20,
        1.0,
        1.0
      ),
    []
  );
  const sailGeo = useMemo(() => new THREE.BoxGeometry(0.24, 0.72, 1.05), []);
  const divePlaneGeo = useMemo(() => new THREE.BoxGeometry(1.02, 0.045, 0.28), []);
  const sternFinGeo = useMemo(() => new THREE.BoxGeometry(0.05, 0.92, 0.42), []);
  const bladeGeo = useMemo(() => new THREE.BoxGeometry(0.05, 0.34, 0.03), []);

  return (
    <group position={[0, 0.14 + bobY, 0]}>
      <HardSurfaceMesh geometry={hullGeo} color={hullColor} surfaceTexture="panel-lines" />
      {/* Conning Tower (Sail) + Fairwater Planes */}
      <HardSurfaceMesh geometry={sailGeo} color={accentColor} position={[0, 0.62, -0.82]} />
      <HardSurfaceMesh geometry={divePlaneGeo} color={hullColor} position={[0, 0.68, -0.88]} outlineLayer="prop" />
      {/* Cruciform Stern Stabilizers */}
      <HardSurfaceMesh geometry={sternFinGeo} color={accentColor} position={[0, 0, 2.65]} outlineLayer="prop" />
      <HardSurfaceMesh
        geometry={sternFinGeo}
        color={accentColor}
        position={[0, 0, 2.65]}
        rotation={[0, 0, Math.PI / 2]}
        outlineLayer="prop"
      />
      {/* Spinning Submarine Propeller */}
      <group position={[0, 0, 3.14]} rotation={[0, 0, propSpin]}>
        {[0, 1, 2, 3, 4].map((idx) => (
          <group key={idx} rotation={[0, 0, (idx / 5) * Math.PI * 2]}>
            <HardSurfaceMesh
              geometry={bladeGeo}
              color="#B8904C"
              position={[0, 0.16, 0]}
              rotation={[0, 0.35, 0]}
              outlineLayer="none"
            />
          </group>
        ))}
      </group>
      {showWake ? <VesselBowWake timeSec={timeSec} length={5.2} beam={0.78} position={[0, -0.06, 0.25]} /> : null}
    </group>
  );
};

export const NavalVesselFactory: React.FC<NavalVesselProps> = ({ preset, ...rest }) => {
  switch (preset) {
    case 'destroyer':
      return <DestroyerModel {...rest} />;
    case 'aircraft-carrier':
      return <AircraftCarrierModel {...rest} />;
    case 'nuclear-submarine':
      return <NuclearSubmarineModel {...rest} />;
    default:
      return null;
  }
};
