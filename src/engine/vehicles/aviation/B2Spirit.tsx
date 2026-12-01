import type React from 'react';
import { useMemo } from 'react';
import * as THREE from 'three';
import { HardSurfaceMesh } from '../../core/materials';
import {
  evalScalarTrack,
  getExtrudedPlanformGeometry,
} from '../../hard-surface/HardSurfacePrimitives';
import {
  AIRCRAFT_SPECS,
  type AircraftComponentProps,
  RetractableLandingGear,
} from './AircraftBase';

/**
 * 5. NORTHROP B-2 SPIRIT (STEALTH STRATEGIC BOMBER)
 * Iconic geometric signatures:
 * - Tailless flying-wing design (ZERO vertical tailfins)
 * - Unmistakable W-shaped sawtooth trailing edge (all edges aligned to 33° stealth angles)
 * - Smooth blended center-body with 4-panel wraparound curved dark cockpit windows
 * - Serrated dorsal engine intakes on upper wing shoulders
 * - Recessed over-wing exhaust troughs (heat/IR shielded from below; highlights on thermalOverlay)
 * - Articulated wingtip split drag rudders (`splitDragRudders: 0..1`)
 * - Dual internal rotary bomb bays (`bombBay: 0..1`) with visible rotary ordnance cylinders
 */
export const B2SpiritModel: React.FC<AircraftComponentProps> = ({
  livery,
  articulations,
  progress = 0,
  timeSec = 0,
  thermalOverlay = false,
}) => {
  const pal = { ...AIRCRAFT_SPECS.b2.defaultLivery, ...livery };
  const gear = evalScalarTrack(articulations?.landingGear, progress, 0);
  const bombBay = evalScalarTrack(articulations?.bombBay ?? articulations?.weaponsBay, progress, 0);
  const splitRudder = evalScalarTrack(articulations?.splitDragRudders, progress, 0);

  // Iconic B-2 Flying-Wing Planform with exact W-sawtooth trailing edge (span ~6.4u, length ~2.6u)
  const flyingWingGeo = useMemo(
    () =>
      getExtrudedPlanformGeometry(
        [
          [0.0, -1.32], // sharp stealth nose apex
          [3.18, 0.88], // starboard wingtip leading corner
          [2.78, 1.24], // starboard wingtip trailing edge
          [1.82, 0.58], // outer starboard sawtooth inward notch
          [1.08, 1.08], // inner starboard sawtooth peak
          [0.44, 0.62], // center-right notch
          [0.0, 0.94], // center beaver-tail diamond point
          [-0.44, 0.62], // center-left notch
          [-1.08, 1.08], // inner port sawtooth peak
          [-1.82, 0.58], // outer port sawtooth inward notch
          [-2.78, 1.24], // port wingtip trailing edge
          [-3.18, 0.88], // port wingtip leading corner
        ],
        0.13,
        0.04,
        0.032
      ),
    []
  );

  // Smooth blended dorsal center-body dome (houses cockpit & dual rotary bomb bays)
  const centerDomeGeo = useMemo(() => {
    const g = new THREE.SphereGeometry(0.66, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55);
    g.scale(1.18, 0.52, 1.65);
    return g;
  }, []);

  // Blended dorsal engine nacelles flanking the center body
  const nacelleGeo = useMemo(() => {
    const g = new THREE.BoxGeometry(0.46, 0.22, 1.18);
    return g;
  }, []);

  // Serrated intake lip wedge
  const intakeWedgeGeo = useMemo(
    () =>
      getExtrudedPlanformGeometry(
        [
          [-0.23, -0.18],
          [0.0, -0.34],
          [0.23, -0.18],
          [0.23, 0.14],
          [-0.23, 0.14],
        ],
        0.2,
        0.015,
        0.012
      ),
    []
  );

  // Recessed over-wing exhaust troughs (IR shielded from underneath!)
  const exhaustTroughGeo = useMemo(() => new THREE.BoxGeometry(0.36, 0.07, 0.44), []);

  // 4-panel curved cockpit windshield segments
  const windowGeo = useMemo(() => new THREE.BoxGeometry(0.16, 0.09, 0.03), []);

  // Wingtip Split Drag Rudder clamshell plates (upper & lower)
  const splitRudderGeo = useMemo(() => new THREE.BoxGeometry(0.54, 0.035, 0.22), []);

  // Dual rotary bomb bay doors & internal rotary launchers
  const bayDoorGeo = useMemo(() => new THREE.BoxGeometry(0.24, 0.035, 0.92), []);
  const rotaryCylinderGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.12, 0.12, 0.8, 12);
    g.rotateX(Math.PI / 2);
    return g;
  }, []);
  const bombGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.035, 0.04, 0.68, 8);
    g.rotateX(Math.PI / 2);
    return g;
  }, []);

  const bodyColor = thermalOverlay ? '#1B3A70' : pal.primary;
  const secondaryColor = thermalOverlay ? '#152B56' : pal.secondary;
  const splitAngle = splitRudder * 0.62;
  const bayAngle = bombBay * (Math.PI * 0.56);
  const rotarySpin = timeSec * 1.4;

  return (
    <group>
      {/* Tailless Flying-Wing Planform with Sawtooth W Trailing Edge */}
      <HardSurfaceMesh
        geometry={flyingWingGeo}
        color={bodyColor}
        surfaceTexture="panel-lines"
        textureRepeat={[4, 2]}
        creaseThresholdDeg={20}
      />

      {/* Blended Center-Body Cockpit & Bomb Bay Hump */}
      <HardSurfaceMesh
        geometry={centerDomeGeo}
        color={bodyColor}
        position={[0, 0.04, -0.22]}
        outlineLayer="prop"
        creaseThresholdDeg={38}
      />

      {/* 4-Panel Curved Wraparound Cockpit Windows */}
      {[
        { pos: [-0.26, 0.24, -0.78] as [number, number, number], ry: -0.58 },
        { pos: [-0.09, 0.25, -0.88] as [number, number, number], ry: -0.22 },
        { pos: [0.09, 0.25, -0.88] as [number, number, number], ry: 0.22 },
        { pos: [0.26, 0.24, -0.78] as [number, number, number], ry: 0.58 },
      ].map((win, idx) => (
        <HardSurfaceMesh
          key={idx}
          geometry={windowGeo}
          color={pal.canopy}
          emissive="#4B6E8C"
          emissiveIntensity={0.35}
          position={win.pos}
          rotation={[0.38, win.ry, 0]}
          outlineLayer="none"
          creaseThresholdDeg={35}
        />
      ))}

      {/* Twin Serrated Dorsal Engine Intakes & Recessed Over-Wing Exhaust Troughs */}
      {[-0.78, 0.78].map((x, idx) => (
        <group key={idx} position={[x, 0.14, -0.02]}>
          {/* Blended dorsal engine fairing */}
          <HardSurfaceMesh geometry={nacelleGeo} color={secondaryColor} outlineLayer="prop" />
          {/* Serrated forward dorsal intake lip */}
          <HardSurfaceMesh
            geometry={intakeWedgeGeo}
            color={pal.accent}
            position={[0, 0.02, -0.56]}
            outlineLayer="prop"
          />
          {/* Recessed over-wing exhaust trough (IR-masked from below, glows on thermalOverlay!) */}
          <HardSurfaceMesh
            geometry={exhaustTroughGeo}
            color={thermalOverlay ? '#FF8B2E' : '#1E232B'}
            emissive={thermalOverlay ? '#FF5E14' : '#2E3A4A'}
            emissiveIntensity={thermalOverlay ? 1.15 : 0.18}
            position={[0, 0.09, 0.54]}
            outlineLayer="prop"
          />
        </group>
      ))}

      {/* Articulated Wingtip Split Drag Rudders (Clamshell Opening!) */}
      {[-1, 1].map((side) => (
        <group
          key={side}
          position={[side * 2.52, 0.0, 0.84]}
          rotation={[0, side * 0.62, 0]}
        >
          {/* Upper clamshell plate */}
          <group position={[0, 0.04, -0.08]} rotation={[splitAngle, 0, 0]}>
            <HardSurfaceMesh
              geometry={splitRudderGeo}
              color={pal.accent}
              position={[0, 0, 0.1]}
              outlineLayer="prop"
              outlineThickness={0.008}
            />
          </group>
          {/* Lower clamshell plate */}
          <group position={[0, -0.04, -0.08]} rotation={[-splitAngle, 0, 0]}>
            <HardSurfaceMesh
              geometry={splitRudderGeo}
              color={pal.accent}
              position={[0, 0, 0.1]}
              outlineLayer="prop"
              outlineThickness={0.008}
            />
          </group>
        </group>
      ))}

      {/* Dual Internal Rotary Bomb Bays (Left & Right Bays in Center Belly) */}
      {[-0.28, 0.28].map((bayX, bIdx) => (
        <group key={bIdx} position={[bayX, -0.1, -0.05]}>
          {/* Rotary Launcher Drum visible when bay opens */}
          {bombBay > 0.06 ? (
            <group position={[0, 0.02 - Math.max(0, bombBay - 0.5) * 0.08, 0]} rotation={[0, 0, rotarySpin]}>
              <HardSurfaceMesh
                geometry={rotaryCylinderGeo}
                color="#A6B0BC"
                outlineLayer="prop"
                outlineThickness={0.006}
              />
              {[0, 1, 2, 3].map((slot) => {
                const a = (slot / 4) * Math.PI * 2;
                return (
                  <HardSurfaceMesh
                    key={slot}
                    geometry={bombGeo}
                    color="#55604A"
                    position={[Math.cos(a) * 0.13, Math.sin(a) * 0.13, 0]}
                    outlineLayer="none"
                  />
                );
              })}
            </group>
          ) : null}
          {/* Left & right doors per bay */}
          <group position={[-0.22, -0.02, 0]} rotation={[0, 0, -bayAngle]}>
            <HardSurfaceMesh
              geometry={bayDoorGeo}
              color={secondaryColor}
              position={[0.11, 0, 0]}
              outlineLayer="prop"
              outlineThickness={0.006}
            />
          </group>
          <group position={[0.22, -0.02, 0]} rotation={[0, 0, bayAngle]}>
            <HardSurfaceMesh
              geometry={bayDoorGeo}
              color={secondaryColor}
              position={[-0.11, 0, 0]}
              outlineLayer="prop"
              outlineThickness={0.006}
            />
          </group>
        </group>
      ))}

      {/* Heavy Retractable Landing Gear */}
      <RetractableLandingGear
        deploy={gear}
        nosePos={[0, -0.12, -0.78]}
        mainPos={[0.92, -0.12, 0.22]}
        strutLength={0.48}
        wheelRadius={0.12}
        wheelsPerMainBogie={2}
      />
    </group>
  );
};
