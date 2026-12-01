import type React from 'react';
import { useMemo } from 'react';
import * as THREE from 'three';
import type {
  ArticulationKeyframes,
  GroundTechPresetId,
  TechLiveryPalette,
} from '../../../schema/tech';
import { HardSurfaceMesh } from '../../core/materials';
import { evalScalarTrack, getExtrudedPlanformGeometry } from '../../hard-surface/HardSurfacePrimitives';

export interface GroundTechProps {
  preset: GroundTechPresetId;
  livery?: TechLiveryPalette;
  articulations?: ArticulationKeyframes;
  progress?: number;
  timeSec?: number;
}

/**
 * Main Battle Tank (MBT): Sloped glacis hull, 360° rotating turret (`turretYaw`),
 * barrel elevation (`barrelPitch`) + recoil (`recoil`), and animated track roadwheels.
 */
const MainBattleTankModel: React.FC<Omit<GroundTechProps, 'preset'>> = ({
  livery,
  articulations,
  progress = 0,
  timeSec = 0,
}) => {
  const armorColor = livery?.primary ?? '#5A6352';
  const darkColor = livery?.secondary ?? '#363C34';
  const turretYaw = evalScalarTrack(articulations?.turretYaw, progress, 0);
  const barrelPitch = evalScalarTrack(articulations?.barrelPitch, progress, 0.08);
  const recoil = evalScalarTrack(articulations?.recoil, progress, 0);
  const wheelSpin = timeSec * (articulations?.fanSpeed ?? 2.2) * Math.PI;

  const hullGeo = useMemo(() => new THREE.BoxGeometry(1.72, 0.56, 3.35), []);
  const trackGeo = useMemo(() => new THREE.BoxGeometry(0.42, 0.54, 3.25), []);
  const wheelGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.22, 0.22, 0.46, 12);
    g.rotateZ(Math.PI / 2);
    return g;
  }, []);
  const turretGeo = useMemo(
    () =>
      getExtrudedPlanformGeometry(
        [
          [-0.64, -0.82],
          [0.64, -0.82],
          [0.82, 0.15],
          [0.68, 1.05],
          [-0.68, 1.05],
          [-0.82, 0.15],
        ],
        0.46,
        0.04,
        0.03
      ),
    []
  );
  const barrelGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.055, 0.072, 2.45, 12);
    g.rotateX(Math.PI / 2);
    return g;
  }, []);
  const boreEvacGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.095, 0.095, 0.42, 12);
    g.rotateX(Math.PI / 2);
    return g;
  }, []);

  return (
    <group>
      {/* Armored Hull */}
      <HardSurfaceMesh
        geometry={hullGeo}
        color={armorColor}
        position={[0, 0.62, 0]}
        surfaceTexture="panel-lines"
      />
      {/* Left & Right Armored Track Assemblies + Spinning Roadwheels */}
      {[-0.96, 0.96].map((tx, tIdx) => (
        <group key={tIdx} position={[tx, 0.34, 0]}>
          <HardSurfaceMesh geometry={trackGeo} color={darkColor} outlineLayer="prop" />
          {[-1.18, -0.58, 0.02, 0.62, 1.22].map((wz, wIdx) => (
            <HardSurfaceMesh
              key={wIdx}
              geometry={wheelGeo}
              color="#474E46"
              position={[0, -0.06, wz]}
              rotation={[wheelSpin, 0, 0]}
              outlineLayer="none"
            />
          ))}
        </group>
      ))}
      {/* 360° Articulated Turret + Elevated Recoiling Cannon */}
      <group position={[0, 1.12, -0.08]} rotation={[0, turretYaw, 0]}>
        <HardSurfaceMesh geometry={turretGeo} color={armorColor} surfaceTexture="panel-lines" />
        <group position={[0, 0.04, -0.78]} rotation={[barrelPitch, 0, 0]}>
          <group position={[0, 0, recoil * 0.32]}>
            <HardSurfaceMesh
              geometry={barrelGeo}
              color={darkColor}
              position={[0, 0, -1.18]}
              outlineLayer="prop"
            />
            <HardSurfaceMesh
              geometry={boreEvacGeo}
              color={armorColor}
              position={[0, 0, -1.05]}
              outlineLayer="prop"
            />
          </group>
        </group>
      </group>
    </group>
  );
};

/**
 * Mobile SAM Air-Defense Missile Launcher (TEL truck + elevating quad canister tubes).
 */
const MobileSamLauncherModel: React.FC<Omit<GroundTechProps, 'preset'>> = ({
  livery,
  articulations,
  progress = 0,
}) => {
  const color = livery?.primary ?? '#546151';
  const dark = livery?.secondary ?? '#2E352F';
  const elev = evalScalarTrack(articulations?.barrelPitch, progress, 0.72);
  const yaw = evalScalarTrack(articulations?.turretYaw, progress, 0);

  const chassisGeo = useMemo(() => new THREE.BoxGeometry(1.55, 0.62, 4.2), []);
  const cabGeo = useMemo(() => new THREE.BoxGeometry(1.48, 0.78, 1.15), []);
  const tubeGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.18, 0.18, 2.55, 12);
    g.rotateX(Math.PI / 2);
    return g;
  }, []);
  const wheelGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.32, 0.32, 0.28, 14);
    g.rotateZ(Math.PI / 2);
    return g;
  }, []);

  return (
    <group>
      <HardSurfaceMesh geometry={chassisGeo} color={color} position={[0, 0.65, 0]} />
      <HardSurfaceMesh geometry={cabGeo} color={color} position={[0, 1.15, -1.45]} />
      {[-0.82, 0.82].map((wx) =>
        [-1.4, -0.45, 0.55, 1.45].map((wz) => (
          <HardSurfaceMesh
            key={`${wx}_${wz}`}
            geometry={wheelGeo}
            color="#212529"
            position={[wx, 0.34, wz]}
            outlineLayer="prop"
          />
        ))
      )}
      <group position={[0, 1.12, 1.35]} rotation={[elev, yaw, 0]}>
        {[-0.36, -0.12, 0.12, 0.36].map((tx, idx) => (
          <HardSurfaceMesh
            key={idx}
            geometry={tubeGeo}
            color={dark}
            position={[tx, 0.25, -1.1]}
            outlineLayer="prop"
          />
        ))}
      </group>
    </group>
  );
};

/**
 * Rotating Phased-Array / Parabolic Early-Warning Radar Station.
 */
const RadarStationModel: React.FC<Omit<GroundTechProps, 'preset'>> = ({
  livery,
  articulations,
  timeSec = 0,
}) => {
  const color = livery?.primary ?? '#6C7B88';
  const accent = livery?.accent ?? '#E89B3C';
  const spin = timeSec * (articulations?.fanSpeed ?? 0.65) * Math.PI * 2;

  const baseGeo = useMemo(() => new THREE.CylinderGeometry(0.75, 0.95, 0.9, 10), []);
  const pedestalGeo = useMemo(() => new THREE.CylinderGeometry(0.24, 0.34, 1.1, 10), []);
  const arrayGeo = useMemo(() => new THREE.BoxGeometry(2.1, 0.86, 0.18), []);

  return (
    <group>
      <HardSurfaceMesh geometry={baseGeo} color="#4A545E" position={[0, 0.45, 0]} />
      <HardSurfaceMesh geometry={pedestalGeo} color={color} position={[0, 1.4, 0]} />
      <group position={[0, 2.25, 0]} rotation={[0, spin, 0]}>
        <HardSurfaceMesh
          geometry={arrayGeo}
          color={color}
          rotation={[-0.22, 0, 0]}
          surfaceTexture="grating"
        />
        <HardSurfaceMesh
          geometry={new THREE.BoxGeometry(2.14, 0.1, 0.22)}
          color={accent}
          position={[0, 0.44, 0]}
          rotation={[-0.22, 0, 0]}
          outlineLayer="none"
        />
      </group>
    </group>
  );
};

/**
 * High-Altitude Reconnaissance / Strike UAV Drone (MQ-9 / Predator silhouette).
 */
const UavDroneModel: React.FC<Omit<GroundTechProps, 'preset'>> = ({
  livery,
  articulations,
  timeSec = 0,
}) => {
  const color = livery?.primary ?? '#C8D0D8';
  const propSpin = timeSec * (articulations?.fanSpeed ?? 6.5) * Math.PI * 2;

  const bodyGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.14, 0.1, 2.8, 12);
    g.rotateX(Math.PI / 2);
    return g;
  }, []);
  const domeGeo = useMemo(() => {
    const g = new THREE.SphereGeometry(0.21, 14, 10);
    g.scale(0.88, 0.82, 1.85);
    return g;
  }, []);
  const wingGeo = useMemo(() => new THREE.BoxGeometry(4.4, 0.05, 0.32), []);
  const vTailGeo = useMemo(() => new THREE.BoxGeometry(0.045, 0.56, 0.26), []);
  const propGeo = useMemo(() => new THREE.BoxGeometry(0.04, 0.52, 0.025), []);

  return (
    <group>
      <HardSurfaceMesh geometry={bodyGeo} color={color} />
      <HardSurfaceMesh geometry={domeGeo} color={color} position={[0, 0.08, -1.05]} />
      <HardSurfaceMesh geometry={wingGeo} color={color} position={[0, 0.0, 0.05]} />
      <HardSurfaceMesh
        geometry={vTailGeo}
        color="#8B96A2"
        position={[0.2, 0.22, 1.2]}
        rotation={[0, 0, -0.58]}
      />
      <HardSurfaceMesh
        geometry={vTailGeo}
        color="#8B96A2"
        position={[-0.2, 0.22, 1.2]}
        rotation={[0, 0, 0.58]}
      />
      <group position={[0, 0, 1.44]} rotation={[0, 0, propSpin]}>
        <HardSurfaceMesh geometry={propGeo} color="#283038" outlineLayer="none" />
        <HardSurfaceMesh
          geometry={propGeo}
          color="#283038"
          rotation={[0, 0, Math.PI / 2]}
          outlineLayer="none"
        />
      </group>
    </group>
  );
};

export const GroundTechFactory: React.FC<GroundTechProps> = ({ preset, ...rest }) => {
  switch (preset) {
    case 'mbt-tank':
      return <MainBattleTankModel {...rest} />;
    case 'sam-launcher':
      return <MobileSamLauncherModel {...rest} />;
    case 'radar-station':
      return <RadarStationModel {...rest} />;
    case 'uav-drone':
      return <UavDroneModel {...rest} />;
    default:
      return null;
  }
};
