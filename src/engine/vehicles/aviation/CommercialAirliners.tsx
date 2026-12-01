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
  RetractableLandingGear,
  SpinningTurbofanBlades,
} from './AircraftBase';

/**
 * 6. BOEING 777
 * Iconic signatures:
 * - Long cylindrical widebody fuselage
 * - Twin MASSIVE high-bypass turbofan engines (GE90/GE9X proportions) with spinning fan blades
 * - Swept wings with raked wingtips + optional 777X folding wingtips (`foldingWingtips: 0..1`)
 * - 6-wheel main landing gear bogies (3 axles per side!)
 * - Signature blade-shaped vertical chisel tail cone
 */
export const Boeing777Model: React.FC<AircraftComponentProps> = ({
  livery,
  articulations,
  progress = 0,
  timeSec = 0,
}) => {
  const pal = { ...AIRCRAFT_SPECS.b777.defaultLivery, ...livery };
  const gear = evalScalarTrack(articulations?.landingGear, progress, 0);
  const fold = evalScalarTrack(articulations?.foldingWingtips, progress, 0);
  const fanSpeed = articulations?.fanSpeed ?? 3.5;

  // Long cylindrical widebody fuselage (~7.4u long)
  const fuselageGeo = useMemo(
    () =>
      getFuselageLatheGeometry(
        [
          [0.01, -3.65],
          [0.24, -3.35],
          [0.36, -2.85],
          [0.38, -2.1],
          [0.38, 2.05],
          [0.31, 2.85],
          [0.14, 3.52],
          [0.02, 3.72],
        ],
        20,
        1.0,
        1.02
      ),
    []
  );

  // Signature Boeing 777 blade-shaped chisel tail cone
  const bladeConeGeo = useMemo(() => new THREE.BoxGeometry(0.06, 0.22, 0.42), []);

  // Swept widebody wings (span 6.8u including raked wingtips)
  const wingRightGeo = useMemo(
    () =>
      getExtrudedPlanformGeometry(
        [
          [0.28, -0.78],
          [2.78, 0.72],
          [2.78, 1.02],
          [0.32, 0.56],
        ],
        0.09,
        0.022,
        0.018
      ),
    []
  );
  const wingLeftGeo = useMemo(
    () =>
      getExtrudedPlanformGeometry(
        [
          [-0.28, -0.78],
          [-0.32, 0.56],
          [-2.78, 1.02],
          [-2.78, 0.72],
        ],
        0.09,
        0.022,
        0.018
      ),
    []
  );

  // Raked wingtips (hinged for optional 777X folding wingtip articulation!)
  const tipRightGeo = useMemo(
    () =>
      getExtrudedPlanformGeometry(
        [
          [0, 0.0],
          [0.64, 0.46],
          [0.58, 0.62],
          [0, 0.3],
        ],
        0.065,
        0.015,
        0.012
      ),
    []
  );
  const tipLeftGeo = useMemo(
    () =>
      getExtrudedPlanformGeometry(
        [
          [0, 0.0],
          [0, 0.3],
          [-0.58, 0.62],
          [-0.64, 0.46],
        ],
        0.065,
        0.015,
        0.012
      ),
    []
  );

  const hStabGeo = useMemo(
    () =>
      getExtrudedPlanformGeometry(
        [
          [0, 2.55],
          [1.22, 3.25],
          [1.18, 3.52],
          [0, 3.26],
          [-1.18, 3.52],
          [-1.22, 3.25],
        ],
        0.065,
        0.014,
        0.012
      ),
    []
  );

  const vTailGeo = useMemo(
    () =>
      getVerticalFinGeometry(
        [
          [2.32, 0.18],
          [3.15, 1.56],
          [3.6, 1.52],
          [3.38, 0.14],
        ],
        0.08,
        0.018
      ),
    []
  );

  // MASSIVE high-bypass turbofan nacelle (nearly 65% of fuselage diameter!)
  const nacelleGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.255, 0.235, 0.92, 20);
    g.rotateX(Math.PI / 2);
    return g;
  }, []);
  const pylonGeo = useMemo(() => new THREE.BoxGeometry(0.08, 0.22, 0.62), []);
  const cheatlineGeo = useMemo(() => new THREE.BoxGeometry(0.79, 0.075, 4.65), []);
  const cockpitBandGeo = useMemo(() => new THREE.BoxGeometry(0.46, 0.11, 0.28), []);

  const foldAngle = fold * (Math.PI * 0.48);

  return (
    <group>
      {/* Long Cylindrical Widebody Fuselage */}
      <HardSurfaceMesh
        geometry={fuselageGeo}
        color={pal.primary}
        surfaceTexture="panel-lines"
        textureRepeat={[2, 5]}
        creaseThresholdDeg={32}
      />

      {/* Livery Window / Cheatline Band */}
      <HardSurfaceMesh
        geometry={cheatlineGeo}
        color={pal.secondary}
        position={[0, 0.04, -0.25]}
        outlineLayer="none"
        creaseThresholdDeg={0}
      />

      {/* Cockpit Windshield Strip */}
      <HardSurfaceMesh
        geometry={cockpitBandGeo}
        color={pal.canopy}
        position={[0, 0.12, -3.14]}
        outlineLayer="none"
      />

      {/* Signature Blade-Shaped Tail Cone */}
      <HardSurfaceMesh
        geometry={bladeConeGeo}
        color={pal.primary}
        position={[0, 0.02, 3.68]}
        outlineLayer="prop"
      />

      {/* Swept Wings + Raked / Optional Folding 777X Wingtips */}
      <HardSurfaceMesh geometry={wingRightGeo} color="#DCE2E8" position={[0, -0.1, 0]} />
      <HardSurfaceMesh geometry={wingLeftGeo} color="#DCE2E8" position={[0, -0.1, 0]} />
      <group position={[2.76, -0.1, 0.72]} rotation={[0, 0, foldAngle]}>
        <HardSurfaceMesh geometry={tipRightGeo} color={pal.accent} />
      </group>
      <group position={[-2.76, -0.1, 0.72]} rotation={[0, 0, -foldAngle]}>
        <HardSurfaceMesh geometry={tipLeftGeo} color={pal.accent} />
      </group>

      {/* Empennage */}
      <HardSurfaceMesh geometry={hStabGeo} color="#DCE2E8" position={[0, 0.06, 0]} />
      <HardSurfaceMesh geometry={vTailGeo} color={pal.secondary} />

      {/* Twin Massive High-Bypass Turbofan Engines */}
      {[-1.18, 1.18].map((x, idx) => (
        <group key={idx} position={[x, -0.34, -0.32]}>
          <HardSurfaceMesh geometry={pylonGeo} color="#B8C2CC" position={[0, 0.22, 0.16]} outlineLayer="prop" />
          <HardSurfaceMesh geometry={nacelleGeo} color={pal.primary} surfaceTexture="panel-lines" />
          <SpinningTurbofanBlades
            radius={0.22}
            bladeCount={14}
            timeSec={timeSec}
            fanSpeed={fanSpeed}
            position={[0, 0, -0.44]}
          />
        </group>
      ))}

      {/* Iconic 6-Wheel Main Landing Gear Bogies (3 axles per side!) */}
      <RetractableLandingGear
        deploy={gear}
        nosePos={[0, -0.36, -2.75]}
        mainPos={[0.82, -0.34, 0.25]}
        strutLength={0.56}
        wheelRadius={0.1}
        wheelsPerMainBogie={3}
      />
    </group>
  );
};

/**
 * 7. AIRBUS A380
 * Iconic signatures:
 * - Full-length DOUBLE-DECK oval fuselage (tall cross-section + high forehead + TWO full rows of windows!)
 * - FOUR wing-mounted turbofan engines (2 per wing with spinning fan blades)
 * - Huge swept wings with Airbus arrow-shaped wingtip fences
 * - Giant towering vertical tailfin
 */
export const AirbusA380Model: React.FC<AircraftComponentProps> = ({
  livery,
  articulations,
  progress = 0,
  timeSec = 0,
}) => {
  const pal = { ...AIRCRAFT_SPECS.a380.defaultLivery, ...livery };
  const gear = evalScalarTrack(articulations?.landingGear, progress, 0);
  const fanSpeed = articulations?.fanSpeed ?? 3.2;

  // Full-length tall double-deck oval cross-section fuselage (scaleY = 1.38!)
  const fuselageGeo = useMemo(
    () =>
      getFuselageLatheGeometry(
        [
          [0.01, -3.55],
          [0.34, -3.18], // tall distinctive A380 forehead
          [0.44, -2.62],
          [0.46, -1.8],
          [0.46, 2.05],
          [0.38, 2.85],
          [0.14, 3.55],
        ],
        22,
        0.96,
        1.34
      ),
    []
  );

  // Huge swept wings (span ~7.4u)
  const wingGeo = useMemo(
    () =>
      getExtrudedPlanformGeometry(
        [
          [0.36, -0.98],
          [3.68, 0.96],
          [3.68, 1.34],
          [0.38, 0.85],
          [-0.38, 0.85],
          [-3.68, 1.34],
          [-3.68, 0.96],
          [-0.36, -0.98],
        ],
        0.11,
        0.025,
        0.02
      ),
    []
  );

  // Signature Airbus arrow-shaped wingtip fences (upper + lower vertical fence)
  const wingtipFenceGeo = useMemo(
    () =>
      getVerticalFinGeometry(
        [
          [0.92, -0.14],
          [1.12, 0.3],
          [1.36, 0.24],
          [1.34, -0.14],
        ],
        0.036,
        0.008
      ),
    []
  );

  const hStabGeo = useMemo(
    () =>
      getExtrudedPlanformGeometry(
        [
          [0, 2.38],
          [1.48, 3.22],
          [1.44, 3.56],
          [0, 3.22],
          [-1.44, 3.56],
          [-1.48, 3.22],
        ],
        0.075,
        0.016,
        0.012
      ),
    []
  );

  // Giant towering A380 vertical stabilizer
  const giantVTailGeo = useMemo(
    () =>
      getVerticalFinGeometry(
        [
          [2.05, 0.34],
          [3.08, 2.08],
          [3.62, 2.02],
          [3.38, 0.24],
        ],
        0.095,
        0.02
      ),
    []
  );

  // Four wing-mounted turbofan engines
  const nacelleGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.195, 0.18, 0.78, 18);
    g.rotateX(Math.PI / 2);
    return g;
  }, []);
  const pylonGeo = useMemo(() => new THREE.BoxGeometry(0.065, 0.2, 0.52), []);

  // TWO full-length rows of double-deck passenger windows!
  const upperWindowBandGeo = useMemo(() => new THREE.BoxGeometry(0.84, 0.068, 4.95), []);
  const lowerWindowBandGeo = useMemo(() => new THREE.BoxGeometry(0.89, 0.068, 5.15), []);
  const cockpitBandGeo = useMemo(() => new THREE.BoxGeometry(0.54, 0.11, 0.28), []);

  return (
    <group>
      {/* Full-Length Double-Deck Oval Fuselage */}
      <HardSurfaceMesh
        geometry={fuselageGeo}
        color={pal.primary}
        surfaceTexture="panel-lines"
        textureRepeat={[2, 5]}
        creaseThresholdDeg={32}
      />

      {/* Iconic TWO-ROW Full-Length Double-Deck Windows */}
      <HardSurfaceMesh
        geometry={upperWindowBandGeo}
        color="#233852"
        position={[0, 0.26, -0.08]}
        outlineLayer="none"
        creaseThresholdDeg={0}
      />
      <HardSurfaceMesh
        geometry={lowerWindowBandGeo}
        color="#233852"
        position={[0, -0.02, -0.12]}
        outlineLayer="none"
        creaseThresholdDeg={0}
      />

      {/* Mid-deck Cockpit Windshield (distinctively lower than upper deck crown) */}
      <HardSurfaceMesh
        geometry={cockpitBandGeo}
        color={pal.canopy}
        position={[0, 0.06, -3.14]}
        outlineLayer="none"
      />

      {/* Huge Swept Wings + Airbus Wingtip Fences */}
      <HardSurfaceMesh geometry={wingGeo} color="#DCE2E8" position={[0, -0.22, 0]} />
      <HardSurfaceMesh geometry={wingtipFenceGeo} color={pal.secondary} position={[3.68, -0.2, 0]} />
      <HardSurfaceMesh geometry={wingtipFenceGeo} color={pal.secondary} position={[-3.68, -0.2, 0]} />

      {/* Giant Empennage */}
      <HardSurfaceMesh geometry={hStabGeo} color="#DCE2E8" position={[0, 0.18, 0]} />
      <HardSurfaceMesh geometry={giantVTailGeo} color={pal.secondary} />

      {/* FOUR Wing-Mounted Turbofan Engines (Inboard & Outboard Pairs) */}
      {[
        { x: -1.38, z: -0.38 },
        { x: -2.42, z: 0.28 },
        { x: 1.38, z: -0.38 },
        { x: 2.42, z: 0.28 },
      ].map((eng, idx) => (
        <group key={idx} position={[eng.x, -0.44, eng.z]}>
          <HardSurfaceMesh geometry={pylonGeo} color="#B8C2CC" position={[0, 0.19, 0.14]} outlineLayer="prop" />
          <HardSurfaceMesh geometry={nacelleGeo} color={pal.primary} surfaceTexture="panel-lines" />
          <SpinningTurbofanBlades
            radius={0.165}
            bladeCount={12}
            timeSec={timeSec}
            fanSpeed={fanSpeed}
            position={[0, 0, -0.37]}
          />
        </group>
      ))}

      {/* Heavy Multi-Bogie Landing Gear */}
      <RetractableLandingGear
        deploy={gear}
        nosePos={[0, -0.58, -2.7]}
        mainPos={[1.05, -0.56, 0.3]}
        strutLength={0.58}
        wheelRadius={0.1}
        wheelsPerMainBogie={3}
      />
    </group>
  );
};
