import type React from 'react';
import { useMemo } from 'react';
import * as THREE from 'three';
import { HardSurfaceMesh } from '../../core/materials';
import {
  evalScalarTrack,
  getExtrudedPlanformGeometry,
  getFuselageLatheGeometry,
  getVerticalFinGeometry,
} from '../../hard-surface/HardSurfacePrimitives';
import {
  AIRCRAFT_SPECS,
  type AircraftComponentProps,
  InternalWeaponsBay,
  RetractableLandingGear,
} from './AircraftBase';

/**
 * 1. F-22 RAPTOR
 * Iconic signatures: diamond clipped delta wings, trapezoidal diamond tailplanes,
 * twin outward-canted vertical stabilizers, trapezoidal caret intakes,
 * 2D rectangular thrust-vectoring nozzles, and ventral + side internal weapons bays.
 */
export const F22RaptorModel: React.FC<AircraftComponentProps> = ({
  livery,
  articulations,
  progress = 0,
  thermalOverlay = false,
}) => {
  const pal = { ...AIRCRAFT_SPECS.f22.defaultLivery, ...livery };
  const gear = evalScalarTrack(articulations?.landingGear, progress, 0);
  const bay = evalScalarTrack(articulations?.weaponsBay, progress, 0);
  const nozzle = evalScalarTrack(articulations?.nozzleVector, progress, 0);
  const canopyOpen = evalScalarTrack(articulations?.canopyOpen, progress, 0);

  const fuselageGeo = useMemo(
    () =>
      getFuselageLatheGeometry(
        [
          [0.01, -2.55],
          [0.14, -2.05],
          [0.32, -1.3],
          [0.44, -0.4],
          [0.52, 0.4],
          [0.5, 1.35],
          [0.42, 2.05],
        ],
        12,
        1.25,
        0.58
      ),
    []
  );

  // Iconic diamond clipped delta main wing planform
  const wingGeo = useMemo(
    () =>
      getExtrudedPlanformGeometry(
        [
          [0, -0.95],
          [0.54, -0.45],
          [1.82, 0.72],
          [1.82, 1.05],
          [0.52, 1.22],
          [-0.52, 1.22],
          [-1.82, 1.05],
          [-1.82, 0.72],
          [-0.54, -0.45],
        ],
        0.085,
        0.022,
        0.018
      ),
    []
  );

  // Diamond-shaped horizontal stabilizers
  const hStabGeo = useMemo(
    () =>
      getExtrudedPlanformGeometry(
        [
          [0.42, 1.32],
          [1.18, 1.88],
          [1.14, 2.18],
          [0.44, 2.05],
        ],
        0.055,
        0.014,
        0.012
      ),
    []
  );
  const hStabLeftGeo = useMemo(
    () =>
      getExtrudedPlanformGeometry(
        [
          [-0.42, 1.32],
          [-0.44, 2.05],
          [-1.14, 2.18],
          [-1.18, 1.88],
        ],
        0.055,
        0.014,
        0.012
      ),
    []
  );

  // Twin canted vertical stabilizers
  const vFinGeo = useMemo(
    () =>
      getVerticalFinGeometry(
        [
          [0.82, 0.0],
          [1.48, 0.94],
          [1.92, 0.92],
          [1.84, 0.0],
        ],
        0.055,
        0.014
      ),
    []
  );

  // Trapezoidal caret intake shroud
  const intakeGeo = useMemo(() => new THREE.BoxGeometry(0.32, 0.28, 0.95), []);
  // Signature 2D rectangular thrust-vectoring nozzle
  const nozzle2DGeo = useMemo(() => new THREE.BoxGeometry(0.34, 0.21, 0.42), []);
  const canopyGeo = useMemo(() => {
    const g = new THREE.SphereGeometry(0.28, 16, 12);
    g.scale(0.92, 0.65, 2.35);
    return g;
  }, []);

  const bodyColor = thermalOverlay ? '#2A4F8E' : pal.primary;
  const exhaustEmissive = thermalOverlay ? '#FF6A1A' : '#1E242D';

  return (
    <group>
      {/* Stealth Chined Fuselage */}
      <HardSurfaceMesh
        geometry={fuselageGeo}
        color={bodyColor}
        surfaceTexture="panel-lines"
        textureRepeat={[2, 3]}
      />
      {/* Diamond Clipped Delta Wings */}
      <HardSurfaceMesh
        geometry={wingGeo}
        color={bodyColor}
        position={[0, -0.02, 0]}
        surfaceTexture="panel-lines"
        textureRepeat={[3, 2]}
      />
      {/* Horizontal Stabilizers */}
      <HardSurfaceMesh geometry={hStabGeo} color={pal.secondary} position={[0, -0.02, 0]} />
      <HardSurfaceMesh geometry={hStabLeftGeo} color={pal.secondary} position={[0, -0.02, 0]} />

      {/* Twin Outward-Canted Vertical Stabilizers (28 deg) */}
      <HardSurfaceMesh
        geometry={vFinGeo}
        color={pal.secondary}
        position={[0.42, 0.14, 0]}
        rotation={[0, 0, -0.46]}
      />
      <HardSurfaceMesh
        geometry={vFinGeo}
        color={pal.secondary}
        position={[-0.42, 0.14, 0]}
        rotation={[0, 0, 0.46]}
      />

      {/* Trapezoidal Caret Intakes */}
      {[-1, 1].map((side) => (
        <group
          key={side}
          position={[side * 0.48, -0.03, -0.68]}
          rotation={[0, side * 0.16, side * 0.14]}
        >
          <HardSurfaceMesh geometry={intakeGeo} color={pal.secondary} outlineLayer="prop" />
        </group>
      ))}

      {/* Gold-Tinted Frameless Bubble Canopy */}
      <group position={[0, 0.24, -1.18]} rotation={[canopyOpen * 0.62, 0, 0]}>
        <HardSurfaceMesh
          geometry={canopyGeo}
          color={pal.canopy}
          emissive="#7A5A1E"
          emissiveIntensity={0.22}
          outlineLayer="prop"
          creaseThresholdDeg={40}
        />
      </group>

      {/* Iconic 2D Rectangular Thrust-Vectoring Nozzles */}
      {[-0.25, 0.25].map((x, idx) => (
        <group key={idx} position={[x, -0.01, 2.08]} rotation={[nozzle, 0, 0]}>
          <HardSurfaceMesh
            geometry={nozzle2DGeo}
            color={thermalOverlay ? '#FF7D2A' : '#353C46'}
            emissive={exhaustEmissive}
            emissiveIntensity={thermalOverlay ? 0.85 : 0.15}
            outlineLayer="prop"
          />
        </group>
      ))}

      {/* Internal Ventral Weapons Bay */}
      <InternalWeaponsBay openAmount={bay} position={[0, -0.26, 0.18]} width={0.68} length={1.25} />

      {/* Retractable Landing Gear */}
      <RetractableLandingGear
        deploy={gear}
        nosePos={[0, -0.22, -1.55]}
        mainPos={[0.62, -0.2, 0.52]}
        strutLength={0.44}
      />
    </group>
  );
};

/**
 * 2. F-35 LIGHTNING II (with optional F-35B STOVL Lift-Fan & 90° Swivel Nozzle)
 * Iconic signatures: stockier single-engine blended stealth body, DSI bump intakes,
 * chin EOTS faceted glass sensor prism, canted twin tails, single serrated exhaust.
 */
export const F35LightningModel: React.FC<AircraftComponentProps> = ({
  livery,
  articulations,
  progress = 0,
  thermalOverlay = false,
}) => {
  const pal = { ...AIRCRAFT_SPECS.f35.defaultLivery, ...livery };
  const gear = evalScalarTrack(articulations?.landingGear, progress, 0);
  const bay = evalScalarTrack(articulations?.weaponsBay, progress, 0);
  const stovl = evalScalarTrack(articulations?.stovlHover, progress, 0);
  const nozzle = evalScalarTrack(articulations?.nozzleVector, progress, 0);

  const fuselageGeo = useMemo(
    () =>
      getFuselageLatheGeometry(
        [
          [0.01, -2.18],
          [0.18, -1.72],
          [0.36, -1.05],
          [0.48, -0.15],
          [0.46, 0.95],
          [0.34, 1.72],
        ],
        12,
        1.18,
        0.7
      ),
    []
  );

  // Stocky trapezoidal stealth wings
  const wingGeo = useMemo(
    () =>
      getExtrudedPlanformGeometry(
        [
          [0, -0.68],
          [0.52, -0.35],
          [1.56, 0.45],
          [1.56, 0.88],
          [0.48, 0.96],
          [-0.48, 0.96],
          [-1.56, 0.88],
          [-1.56, 0.45],
          [-0.52, -0.35],
        ],
        0.085,
        0.02,
        0.016
      ),
    []
  );

  const hStabGeo = useMemo(
    () =>
      getExtrudedPlanformGeometry(
        [
          [0.35, 1.08],
          [1.02, 1.56],
          [0.98, 1.84],
          [0.36, 1.72],
        ],
        0.055,
        0.012,
        0.01
      ),
    []
  );
  const hStabLeftGeo = useMemo(
    () =>
      getExtrudedPlanformGeometry(
        [
          [-0.35, 1.08],
          [-0.36, 1.72],
          [-0.98, 1.84],
          [-1.02, 1.56],
        ],
        0.055,
        0.012,
        0.01
      ),
    []
  );

  const vFinGeo = useMemo(
    () =>
      getVerticalFinGeometry(
        [
          [0.72, 0.0],
          [1.3, 0.82],
          [1.68, 0.78],
          [1.6, 0.0],
        ],
        0.05,
        0.012
      ),
    []
  );

  // Chin EOTS faceted diamond prism
  const eotsGeo = useMemo(() => new THREE.OctahedronGeometry(0.11, 0), []);
  // Single serrated turbofan exhaust nozzle (rotates down 90 deg in STOVL hover)
  const nozzleGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.24, 0.28, 0.48, 14);
    g.rotateX(Math.PI / 2);
    return g;
  }, []);
  // F-35B STOVL dorsal lift-fan door
  const liftDoorGeo = useMemo(() => new THREE.BoxGeometry(0.42, 0.04, 0.56), []);
  const liftFanGeo = useMemo(() => new THREE.CylinderGeometry(0.19, 0.19, 0.08, 14), []);
  const dsiGeo = useMemo(() => new THREE.BoxGeometry(0.26, 0.24, 0.82), []);
  const canopyGeo = useMemo(() => {
    const g = new THREE.SphereGeometry(0.27, 16, 12);
    g.scale(0.95, 0.72, 2.05);
    return g;
  }, []);

  const bodyColor = thermalOverlay ? '#2A4F8E' : pal.primary;

  return (
    <group>
      <HardSurfaceMesh
        geometry={fuselageGeo}
        color={bodyColor}
        surfaceTexture="panel-lines"
        textureRepeat={[2, 3]}
      />
      <HardSurfaceMesh geometry={wingGeo} color={bodyColor} surfaceTexture="panel-lines" />
      <HardSurfaceMesh geometry={hStabGeo} color={pal.secondary} />
      <HardSurfaceMesh geometry={hStabLeftGeo} color={pal.secondary} />

      {/* Canted Twin Tails */}
      <HardSurfaceMesh
        geometry={vFinGeo}
        color={pal.secondary}
        position={[0.36, 0.16, 0]}
        rotation={[0, 0, -0.42]}
      />
      <HardSurfaceMesh
        geometry={vFinGeo}
        color={pal.secondary}
        position={[-0.36, 0.16, 0]}
        rotation={[0, 0, 0.42]}
      />

      {/* DSI Intakes */}
      {[-1, 1].map((side) => (
        <HardSurfaceMesh
          key={side}
          geometry={dsiGeo}
          color={pal.secondary}
          position={[side * 0.44, -0.02, -0.58]}
          rotation={[0, side * 0.12, 0]}
          outlineLayer="prop"
        />
      ))}

      {/* Signature Chin EOTS Sensor Prism */}
      <HardSurfaceMesh
        geometry={eotsGeo}
        color="#3BB3A8"
        emissive="#1C6862"
        emissiveIntensity={0.4}
        position={[0, -0.24, -1.42]}
        outlineLayer="prop"
        outlineThickness={0.007}
      />

      {/* Canopy */}
      <HardSurfaceMesh
        geometry={canopyGeo}
        color={pal.canopy}
        emissive="#7A5A1E"
        emissiveIntensity={0.2}
        position={[0, 0.28, -0.96]}
        outlineLayer="prop"
        creaseThresholdDeg={42}
      />

      {/* F-35B STOVL Dorsal Lift-Fan Door & Fan */}
      <group position={[0, 0.31, -0.18]}>
        <group position={[0, 0, -0.26]} rotation={[stovl * 1.15, 0, 0]}>
          <HardSurfaceMesh
            geometry={liftDoorGeo}
            color={pal.accent}
            position={[0, 0, 0.26]}
            outlineLayer="prop"
          />
        </group>
        {stovl > 0.08 ? (
          <HardSurfaceMesh
            geometry={liftFanGeo}
            color="#36404D"
            position={[0, -0.03, 0]}
            outlineLayer="none"
          />
        ) : null}
      </group>

      {/* Single Swivel Exhaust Nozzle (rotates down 90 deg for STOVL hover) */}
      <group position={[0, 0.0, 1.75]} rotation={[-(stovl * Math.PI * 0.48) + nozzle, 0, 0]}>
        <HardSurfaceMesh
          geometry={nozzleGeo}
          color={thermalOverlay ? '#FF7526' : '#313842'}
          emissive={thermalOverlay ? '#FF6A1A' : '#1E242D'}
          emissiveIntensity={thermalOverlay ? 0.9 : 0.15}
          outlineLayer="prop"
        />
      </group>

      <InternalWeaponsBay openAmount={bay} position={[0, -0.28, 0.15]} width={0.62} length={1.08} />
      <RetractableLandingGear
        deploy={gear}
        nosePos={[0, -0.24, -1.35]}
        mainPos={[0.56, -0.22, 0.45]}
        strutLength={0.44}
      />
    </group>
  );
};

/**
 * 3. CHENGDU J-20
 * Iconic signatures: long sleek stretched fuselage, active close-coupled canards,
 * DSI intakes, cropped delta main wings, low-profile all-moving twin outward-canted tailfins,
 * and twin ventral strakes.
 */
export const ChengduJ20Model: React.FC<AircraftComponentProps> = ({
  livery,
  articulations,
  progress = 0,
  thermalOverlay = false,
}) => {
  const pal = { ...AIRCRAFT_SPECS.j20.defaultLivery, ...livery };
  const gear = evalScalarTrack(articulations?.landingGear, progress, 0);
  const bay = evalScalarTrack(articulations?.weaponsBay, progress, 0);
  const canardPitch = evalScalarTrack(articulations?.canards, progress, 0.12);

  // Notably longer, sleeker stealth fuselage than F-22/F-35
  const fuselageGeo = useMemo(
    () =>
      getFuselageLatheGeometry(
        [
          [0.01, -2.92],
          [0.14, -2.32],
          [0.3, -1.45],
          [0.42, -0.45],
          [0.46, 0.65],
          [0.44, 1.65],
          [0.36, 2.38],
        ],
        12,
        1.16,
        0.54
      ),
    []
  );

  // Close-coupled all-moving canards (separate left/right so they pitch dynamically!)
  const canardRightGeo = useMemo(
    () =>
      getExtrudedPlanformGeometry(
        [
          [0.0, -0.34],
          [0.72, 0.12],
          [0.68, 0.34],
          [0.0, 0.24],
        ],
        0.048,
        0.012,
        0.01
      ),
    []
  );
  const canardLeftGeo = useMemo(
    () =>
      getExtrudedPlanformGeometry(
        [
          [0.0, -0.34],
          [0.0, 0.24],
          [-0.68, 0.34],
          [-0.72, 0.12],
        ],
        0.048,
        0.012,
        0.01
      ),
    []
  );

  // Aft cropped delta main wings
  const deltaWingGeo = useMemo(
    () =>
      getExtrudedPlanformGeometry(
        [
          [0, -0.25],
          [0.48, 0.05],
          [1.76, 1.38],
          [1.74, 1.74],
          [0.44, 1.82],
          [-0.44, 1.82],
          [-1.74, 1.74],
          [-1.76, 1.38],
          [-0.48, 0.05],
        ],
        0.08,
        0.02,
        0.016
      ),
    []
  );

  // Low-profile all-moving twin outward-canted tailfins
  const vFinGeo = useMemo(
    () =>
      getVerticalFinGeometry(
        [
          [1.45, 0.0],
          [1.98, 0.72],
          [2.32, 0.68],
          [2.24, 0.0],
        ],
        0.045,
        0.012
      ),
    []
  );

  // Twin ventral strakes beneath rear fuselage
  const ventralStrakeGeo = useMemo(
    () =>
      getVerticalFinGeometry(
        [
          [1.38, 0.0],
          [1.68, -0.36],
          [2.16, -0.34],
          [2.18, 0.0],
        ],
        0.036,
        0.008
      ),
    []
  );

  const dsiGeo = useMemo(() => new THREE.BoxGeometry(0.24, 0.24, 0.92), []);
  const nozzleGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.17, 0.21, 0.42, 12);
    g.rotateX(Math.PI / 2);
    return g;
  }, []);
  const canopyGeo = useMemo(() => {
    const g = new THREE.SphereGeometry(0.25, 16, 12);
    g.scale(0.88, 0.62, 2.38);
    return g;
  }, []);

  const bodyColor = thermalOverlay ? '#2A4F8E' : pal.primary;

  return (
    <group>
      <HardSurfaceMesh
        geometry={fuselageGeo}
        color={bodyColor}
        surfaceTexture="panel-lines"
        textureRepeat={[2, 4]}
      />
      <HardSurfaceMesh geometry={deltaWingGeo} color={bodyColor} surfaceTexture="panel-lines" />

      {/* Active Close-Coupled Canards */}
      <group position={[0.36, 0.05, -0.92]} rotation={[canardPitch, 0, 0.14]}>
        <HardSurfaceMesh geometry={canardRightGeo} color={pal.accent} />
      </group>
      <group position={[-0.36, 0.05, -0.92]} rotation={[canardPitch, 0, -0.14]}>
        <HardSurfaceMesh geometry={canardLeftGeo} color={pal.accent} />
      </group>

      {/* DSI Intakes behind Canards */}
      {[-1, 1].map((side) => (
        <HardSurfaceMesh
          key={side}
          geometry={dsiGeo}
          color={pal.secondary}
          position={[side * 0.43, -0.02, -0.35]}
          outlineLayer="prop"
        />
      ))}

      {/* All-Moving Twin Outward-Canted Tailfins */}
      <HardSurfaceMesh
        geometry={vFinGeo}
        color={pal.secondary}
        position={[0.42, 0.12, 0]}
        rotation={[0, 0, -0.52]}
      />
      <HardSurfaceMesh
        geometry={vFinGeo}
        color={pal.secondary}
        position={[-0.42, 0.12, 0]}
        rotation={[0, 0, 0.52]}
      />

      {/* Signature Twin Ventral Strakes */}
      <HardSurfaceMesh
        geometry={ventralStrakeGeo}
        color={pal.secondary}
        position={[0.34, -0.14, 0]}
        rotation={[0, 0, 0.34]}
        outlineLayer="prop"
      />
      <HardSurfaceMesh
        geometry={ventralStrakeGeo}
        color={pal.secondary}
        position={[-0.34, -0.14, 0]}
        rotation={[0, 0, -0.34]}
        outlineLayer="prop"
      />

      {/* Canopy */}
      <HardSurfaceMesh
        geometry={canopyGeo}
        color={pal.canopy}
        emissive="#7A5A1E"
        emissiveIntensity={0.2}
        position={[0, 0.22, -1.45]}
        outlineLayer="prop"
        creaseThresholdDeg={40}
      />

      {/* Twin Exhaust Nozzles */}
      {[-0.21, 0.21].map((x, idx) => (
        <HardSurfaceMesh
          key={idx}
          geometry={nozzleGeo}
          color={thermalOverlay ? '#FF7526' : '#2F3640'}
          emissive={thermalOverlay ? '#FF6A1A' : '#1E242D'}
          emissiveIntensity={thermalOverlay ? 0.85 : 0.12}
          position={[x, 0, 2.42]}
          outlineLayer="prop"
        />
      ))}

      <InternalWeaponsBay openAmount={bay} position={[0, -0.22, 0.38]} width={0.6} length={1.38} />
      <RetractableLandingGear
        deploy={gear}
        nosePos={[0, -0.2, -1.85]}
        mainPos={[0.58, -0.18, 0.65]}
        strutLength={0.44}
      />
    </group>
  );
};

/**
 * 4. SUKHOI Su-57
 * Iconic signatures: wide blended wing-body ("pancake flat fuselage"),
 * hinged LEVCON (Leading Edge Vortex Controllers), widely spaced twin engine nacelles
 * with 3D circular TVC nozzles, and tandem inline internal weapons bays.
 */
export const SukhoiSu57Model: React.FC<AircraftComponentProps> = ({
  livery,
  articulations,
  progress = 0,
  thermalOverlay = false,
}) => {
  const pal = { ...AIRCRAFT_SPECS.su57.defaultLivery, ...livery };
  const gear = evalScalarTrack(articulations?.landingGear, progress, 0);
  const bay = evalScalarTrack(articulations?.weaponsBay, progress, 0);
  const levcon = evalScalarTrack(articulations?.canards, progress, 0.08);
  const nozzle = evalScalarTrack(articulations?.nozzleVector, progress, 0);

  // Wide flattened "pancake" blended wing-body
  const bodyGeo = useMemo(
    () =>
      getExtrudedPlanformGeometry(
        [
          [0, -2.65],
          [0.24, -1.95],
          [0.54, -1.05],
          [0.74, -0.1],
          [0.72, 1.55],
          [0.52, 2.02],
          [0.14, 1.88],
          [0, 2.22], // central tail sting!
          [-0.14, 1.88],
          [-0.52, 2.02],
          [-0.72, 1.55],
          [-0.74, -0.1],
          [-0.54, -1.05],
          [-0.24, -1.95],
        ],
        0.24,
        0.045,
        0.035
      ),
    []
  );

  // Trapezoidal main wings
  const wingGeo = useMemo(
    () =>
      getExtrudedPlanformGeometry(
        [
          [0.58, -0.48],
          [1.86, 0.72],
          [1.86, 1.12],
          [0.64, 1.28],
        ],
        0.075,
        0.018,
        0.015
      ),
    []
  );
  const wingLeftGeo = useMemo(
    () =>
      getExtrudedPlanformGeometry(
        [
          [-0.58, -0.48],
          [-0.64, 1.28],
          [-1.86, 1.12],
          [-1.86, 0.72],
        ],
        0.075,
        0.018,
        0.015
      ),
    []
  );

  // Hinged LEVCON surfaces ahead of wing roots
  const levconRightGeo = useMemo(
    () =>
      getExtrudedPlanformGeometry(
        [
          [0, -0.52],
          [0.36, 0.16],
          [0.34, 0.34],
          [0, 0.24],
        ],
        0.05,
        0.012,
        0.01
      ),
    []
  );
  const levconLeftGeo = useMemo(
    () =>
      getExtrudedPlanformGeometry(
        [
          [0, -0.52],
          [0, 0.24],
          [-0.34, 0.34],
          [-0.36, 0.16],
        ],
        0.05,
        0.012,
        0.01
      ),
    []
  );

  const hStabRightGeo = useMemo(
    () =>
      getExtrudedPlanformGeometry(
        [
          [0.56, 1.38],
          [1.3, 1.94],
          [1.26, 2.22],
          [0.58, 2.02],
        ],
        0.05,
        0.012,
        0.01
      ),
    []
  );
  const hStabLeftGeo = useMemo(
    () =>
      getExtrudedPlanformGeometry(
        [
          [-0.56, 1.38],
          [-0.58, 2.02],
          [-1.26, 2.22],
          [-1.3, 1.94],
        ],
        0.05,
        0.012,
        0.01
      ),
    []
  );

  const vFinGeo = useMemo(
    () =>
      getVerticalFinGeometry(
        [
          [1.15, 0.0],
          [1.68, 0.76],
          [2.02, 0.72],
          [1.96, 0.0],
        ],
        0.045,
        0.012
      ),
    []
  );

  // Widely spaced underslung engine nacelles & 3D circular TVC nozzles
  const nacelleGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.22, 0.24, 2.55, 14);
    g.rotateX(Math.PI / 2);
    return g;
  }, []);
  const nozzleGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.18, 0.22, 0.46, 14);
    g.rotateX(Math.PI / 2);
    return g;
  }, []);
  const canopyGeo = useMemo(() => {
    const g = new THREE.SphereGeometry(0.25, 16, 12);
    g.scale(0.92, 0.68, 2.25);
    return g;
  }, []);

  const bodyColor = thermalOverlay ? '#2A4F8E' : pal.primary;

  return (
    <group>
      <HardSurfaceMesh
        geometry={bodyGeo}
        color={bodyColor}
        surfaceTexture="panel-lines"
        textureRepeat={[3, 3]}
      />
      <HardSurfaceMesh geometry={wingGeo} color={bodyColor} surfaceTexture="panel-lines" />
      <HardSurfaceMesh geometry={wingLeftGeo} color={bodyColor} surfaceTexture="panel-lines" />

      {/* Active LEVCON Controllers */}
      <group position={[0.42, 0.06, -0.78]} rotation={[levcon, 0, 0]}>
        <HardSurfaceMesh geometry={levconRightGeo} color={pal.accent} />
      </group>
      <group position={[-0.42, 0.06, -0.78]} rotation={[levcon, 0, 0]}>
        <HardSurfaceMesh geometry={levconLeftGeo} color={pal.accent} />
      </group>

      {/* Stabilizers & Small Canted Twin Tails */}
      <HardSurfaceMesh geometry={hStabRightGeo} color={pal.secondary} />
      <HardSurfaceMesh geometry={hStabLeftGeo} color={pal.secondary} />
      <HardSurfaceMesh
        geometry={vFinGeo}
        color={pal.secondary}
        position={[0.56, 0.12, 0]}
        rotation={[0, 0, -0.45]}
      />
      <HardSurfaceMesh
        geometry={vFinGeo}
        color={pal.secondary}
        position={[-0.56, 0.12, 0]}
        rotation={[0, 0, 0.45]}
      />

      {/* Widely Spaced Engine Nacelles + 3D Circular TVC Nozzles */}
      {[-0.46, 0.46].map((x, idx) => (
        <group key={idx} position={[x, -0.14, 0.62]}>
          <HardSurfaceMesh geometry={nacelleGeo} color={pal.secondary} outlineLayer="prop" />
          <group position={[0, 0, 1.46]} rotation={[nozzle, (idx === 0 ? -1 : 1) * nozzle * 0.4, 0]}>
            <HardSurfaceMesh
              geometry={nozzleGeo}
              color={thermalOverlay ? '#FF7526' : '#323A44'}
              emissive={thermalOverlay ? '#FF6A1A' : '#1E242D'}
              emissiveIntensity={thermalOverlay ? 0.9 : 0.15}
              outlineLayer="prop"
            />
          </group>
        </group>
      ))}

      {/* Canopy */}
      <HardSurfaceMesh
        geometry={canopyGeo}
        color={pal.canopy}
        emissive="#7A5A1E"
        emissiveIntensity={0.2}
        position={[0, 0.25, -1.25]}
        outlineLayer="prop"
        creaseThresholdDeg={40}
      />

      {/* Tandem Inline Internal Weapons Bays */}
      <InternalWeaponsBay
        openAmount={bay}
        position={[0, -0.14, -0.22]}
        width={0.44}
        length={0.86}
        missileCount={2}
      />
      <InternalWeaponsBay
        openAmount={bay}
        position={[0, -0.14, 0.78]}
        width={0.44}
        length={0.86}
        missileCount={2}
      />

      <RetractableLandingGear
        deploy={gear}
        nosePos={[0, -0.18, -1.65]}
        mainPos={[0.66, -0.18, 0.55]}
        strutLength={0.46}
      />
    </group>
  );
};
