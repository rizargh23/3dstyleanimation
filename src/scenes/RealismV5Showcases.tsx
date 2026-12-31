import type React from 'react';
import { ThreeCanvas } from '@remotion/three';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { ArticulatedAnimal } from '../engine/animals/ArticulatedAnimal';
import { solveAnimalTerrainContact } from '../engine/animals/animalBiomechanics';
import { HistoricalArchitecture } from '../engine/architecture/HistoricalArchitecture';
import { CharacterRig } from '../engine/character/CharacterRig';
import { createCharacterFromTemplate } from '../engine/character/characterTemplates';
import { BTD_FONTS } from '../engine/core/brandTokens';
import { CameraDirector } from '../engine/core/CameraDirector';
import { evaluatePhysicalCamera } from '../engine/core/cameraPhysics';
import { LightingRig } from '../engine/core/LightingRig';
import { resolveThemeSpec } from '../engine/core/themes';
import { VolumetricGodRays } from '../engine/core/VolumetricGodRays';
import { AtmosphericParticles3D } from '../engine/environment/AtmosphericParticles';
import { ProceduralTerrain } from '../engine/environment/ProceduralTerrain';
import { StylizedFlatFloor } from '../engine/environment/SetDressing';
import { WaterSurface } from '../engine/environment/WaterSurface';
import { evaluateCharacterInteraction } from '../engine/interactions/characterInteraction';
import { evaluateObjectInteraction } from '../engine/interactions/objectInteraction';
import { HistoricalObject } from '../engine/props/HistoricalObjects';
import { HistoricalLandVehicle } from '../engine/vehicles/historical/HistoricalLandVehicle';
import {
  evaluateAnimalHitchDynamics,
  evaluateSailingVesselDynamics,
  evaluateWheeledVehicleDynamics,
} from '../engine/vehicles/historical/vehicleDynamics';
import { HistoricalVessel } from '../engine/vehicles/historical/HistoricalVessel';
import { BrandFontsLoader } from '../overlays/layout/BrandFonts';
import { FinishingLayer } from '../overlays/layout/FinishingLayer';
import type { ColorGradingSpec } from '../schema/quality';

const V5_GRADING: ColorGradingSpec = {
  lutPreset: 'fajr-cinematic',
  lutIntensity: 0.55,
  contrast: 1.05,
  saturation: 1.06,
  whiteBalance: 0.06,
};

const Banner: React.FC<{ kicker: string; title: string; badge: string; compact?: boolean }> = ({
  kicker,
  title,
  badge,
  compact = false,
}) => (
  <div
    style={{
      position: 'absolute',
      top: compact ? 86 : 32,
      left: compact ? 42 : 56,
      right: compact ? 42 : 56,
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'flex-end',
      pointerEvents: 'none',
    }}
  >
    <div>
      <div
        style={{
          fontFamily: BTD_FONTS.body,
          fontSize: compact ? 14 : 15,
          fontWeight: 800,
          letterSpacing: '0.18em',
          color: '#E8A86B',
        }}
      >
        {kicker}
      </div>
      <div
        style={{
          fontFamily: BTD_FONTS.display,
          fontSize: compact ? 32 : 40,
          fontWeight: 700,
          color: '#F4F6FA',
          textShadow: '0 3px 16px rgba(10,16,30,0.82)',
          marginTop: 2,
        }}
      >
        {title}
      </div>
    </div>
    {!compact ? (
      <div
        style={{
          padding: '8px 14px',
          backgroundColor: 'rgba(14, 21, 37, 0.88)',
          border: '1px solid #E8A86B',
          borderRadius: 8,
          fontFamily: BTD_FONTS.body,
          fontSize: 14,
          fontWeight: 600,
          color: '#F4F6FA',
        }}
      >
        {badge}
      </div>
    ) : null}
  </div>
);

const FooterLabels: React.FC<{ items: Array<{ label: string; sub: string }> }> = ({ items }) => (
  <div
    style={{
      position: 'absolute',
      bottom: 30,
      left: 56,
      right: 56,
      display: 'grid',
      gridTemplateColumns: `repeat(${items.length}, 1fr)`,
      gap: 12,
      pointerEvents: 'none',
    }}
  >
    {items.map((item) => (
      <div
        key={item.label}
        style={{
          padding: '9px 10px',
          backgroundColor: 'rgba(14, 21, 37, 0.9)',
          borderTop: '3px solid #E8A86B',
          borderRadius: 6,
          textAlign: 'center',
        }}
      >
        <div
          style={{
            fontFamily: BTD_FONTS.display,
            fontSize: 16,
            fontWeight: 700,
            color: '#F4F6FA',
          }}
        >
          {item.label}
        </div>
        <div
          style={{
            fontFamily: BTD_FONTS.body,
            fontSize: 12,
            color: '#9BB0CE',
            marginTop: 2,
          }}
        >
          {item.sub}
        </div>
      </div>
    ))}
  </div>
);

const BASE_MALE = createCharacterFromTemplate('historical-commander', 'v5-male', {
  name: 'Realistic Male',
  proportionProfile: 'realistic-v5',
  bodySex: 'male',
  bodyBuild: 'athletic',
  ageGroup: 'adult',
});

const BASE_FEMALE = createCharacterFromTemplate('royal-dignitary', 'v5-female', {
  name: 'Realistic Female',
  proportionProfile: 'realistic-v5',
  bodySex: 'female',
  bodyBuild: 'slender',
  ageGroup: 'adult',
  outfitStyle: 'royal-gown',
  headgear: 'hair-parted-classic',
  headgearColor: '#2B2018',
  tunicColor: '#2E4C6B',
  trouserColor: '#22364A',
  bootColor: '#2D2018',
  facialSpec: {
    eyebrowColor: '#2B2018',
    eyeColor: '#231C17',
    mustache: 'none',
    beard: 'none',
    expression: 'calm',
    blinkEnabled: true,
    eyeSaccadeEnabled: true,
  },
  defaultRightProp: 'none',
  defaultLeftProp: 'none',
});

const BASE_FACELESS = createCharacterFromTemplate('desert-companion-faceless', 'v5-faceless', {
  name: 'Faceless Companion (Dual-Policy)',
  proportionProfile: 'realistic-v5',
  bodySex: 'male',
  bodyBuild: 'average',
  headMode: 'faceless',
});

const LEGACY_V3_CHAR = createCharacterFromTemplate('historical-commander', 'v4-legacy', {
  name: 'Legacy v3 Stylized (~3.6 Heads)',
  proportionProfile: 'stylized-v3',
});

const RUNNER_CHAR = createCharacterFromTemplate('diplomat-envoy', 'v5-runner', {
  proportionProfile: 'realistic-v5',
  bodySex: 'male',
  bodyBuild: 'athletic',
});

const ROLLING_SLOPE = (_x: number, z: number) => Math.sin(z * 0.28) * 0.22;

/**
 * 1. Before-and-After Anatomy Comparison (v4 Stylized vs v5 Realistic Male/Female/Faceless + Turnaround).
 */
export const RealismAnatomyComparison16x9: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const timeSec = frame / fps;
  const progress = frame / Math.max(1, durationInFrames - 1);
  const theme = resolveThemeSpec('fajr-dawn');
  const turnYaw = (timeSec * 0.85) % (Math.PI * 2);

  return (
    <AbsoluteFill style={{ backgroundColor: '#131B2E' }}>
      <BrandFontsLoader />
      <ThreeCanvas width={width} height={height} shadows dpr={[1, 1.5]} gl={{ antialias: true }}>
        <LightingRig theme="fajr-dawn" shadowQuality="high" timeSec={timeSec}>
          <CameraDirector
            keyframe={{
              shotType: 'wide',
              startPosition: [0, 1.38, 6.4],
              endPosition: [0, 1.32, 6.0],
              startLookAt: [0, 1.0, 0],
              endLookAt: [0, 1.0, 0],
              fov: 38,
              easing: 'ease-in-out',
            }}
            progress={progress}
            timeSec={timeSec}
          />
          <StylizedFlatFloor kind="clean-studio" groundColor="#2B3448" />
          <CharacterRig
            character={LEGACY_V3_CHAR}
            action="idle"
            timeSec={timeSec}
            position={[-2.4, 0, 0]}
            rotationY={0.22}
          />
          <CharacterRig
            character={BASE_MALE}
            action="idle"
            timeSec={timeSec}
            position={[-0.75, 0, 0]}
            rotationY={0.12}
          />
          <CharacterRig
            character={BASE_FEMALE}
            action="idle"
            timeSec={timeSec}
            position={[0.85, 0, 0]}
            rotationY={-0.12}
          />
          <CharacterRig
            character={BASE_FACELESS}
            action="idle"
            timeSec={timeSec}
            position={[2.4, 0, 0]}
            rotationY={turnYaw}
          />
        </LightingRig>
      </ThreeCanvas>
      <FinishingLayer finishing={theme.finishing} colorGrading={V5_GRADING} />
      <Banner
        kicker="ENGINE3D V5.0 · MILESTONE 1 & 2"
        title="Before vs After: Human Anatomy & Dual-Policy Rig"
        badge="SkinnedMesh · 29 Bones · ~7.3 Heads"
      />
      <FooterLabels
        items={[
          { label: 'v3/v4 Stylized', sub: '~3.6 heads · capsule rig (legacy opt-in)' },
          { label: 'v5 Realistic Male', sub: '~7.4 heads · athletic SkinnedMesh' },
          { label: 'v5 Realistic Female', sub: '~7.3 heads · slender SkinnedMesh' },
          { label: 'v5 Faceless Turnaround', sub: 'Dual-Policy preserved · 360°' },
        ]}
      />
    </AbsoluteFill>
  );
};

/**
 * 2. Walk & Run Biomechanics Showcase (stance pinning, heel-strike/toe-off, running flight phase).
 */
export const RealismWalkRun16x9: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const timeSec = frame / fps;
  const progress = frame / Math.max(1, durationInFrames - 1);
  const theme = resolveThemeSpec('fajr-dawn');

  return (
    <AbsoluteFill style={{ backgroundColor: '#131B2E' }}>
      <BrandFontsLoader />
      <ThreeCanvas width={width} height={height} shadows dpr={[1, 1.5]} gl={{ antialias: true }}>
        <LightingRig theme="fajr-dawn" shadowQuality="high" timeSec={timeSec}>
          <CameraDirector
            keyframe={{
              shotType: 'tracking',
              startPosition: [3.8, 1.45, 3.8],
              endPosition: [3.5, 1.4, 3.4],
              startLookAt: [0, 0.96, 0],
              endLookAt: [0, 0.96, 0],
              fov: 40,
            }}
            progress={progress}
            timeSec={timeSec}
          />
          <StylizedFlatFloor kind="industrial-floor" groundColor="#293244" />
          <CharacterRig
            character={BASE_MALE}
            action="walk"
            locomotionState="walk"
            distanceTraveled={timeSec * 1.38}
            timeSec={timeSec}
            position={[-1.05, 0, 0]}
            rotationY={Math.PI * 0.5}
          />
          <CharacterRig
            character={RUNNER_CHAR}
            action="run"
            locomotionState="run"
            distanceTraveled={timeSec * 4.2}
            timeSec={timeSec}
            position={[1.05, 0, 0]}
            rotationY={Math.PI * 0.5}
            windStrength={0.7}
          />
        </LightingRig>
      </ThreeCanvas>
      <FinishingLayer finishing={theme.finishing} colorGrading={V5_GRADING} />
      <Banner
        kicker="ENGINE3D V5.0 · MILESTONE 3"
        title="Biomechanical Walk & Run Locomotion"
        badge="World-Space Stance Pin · Zero Foot Slide"
      />
      <FooterLabels
        items={[
          { label: 'Walk Cycle (1.38 m/s)', sub: 'Heel-strike → flat roll → toe-off' },
          { label: 'Run Cycle (4.20 m/s)', sub: 'Flight phase · forward lean · arm pump' },
        ]}
      />
    </AbsoluteFill>
  );
};

/**
 * 3. Physical IK Object Pickup & Two-Character Scroll Pass Showcase.
 */
export const RealismInteraction16x9: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const timeSec = frame / fps;
  const progress = frame / Math.max(1, durationInFrames - 1);
  const theme = resolveThemeSpec('fajr-dawn');

  const pass = evaluateCharacterInteraction(
    {
      mode: 'pass-object',
      startSec: 0,
      endSec: 2.8,
      actorAPos: [-0.46, 0, 0],
      actorBPos: [0.46, 0, 0],
      minSeparation: 0.96,
    },
    timeSec % 2.8
  );

  const pickup = evaluateObjectInteraction(
    {
      mode: 'pickup',
      startSec: 0,
      endSec: 2.6,
      objectStartPos: [2.25, 0.72, 0.42],
      objectEndPos: [2.25, 1.12, 0.25],
      hands: 'right',
    },
    timeSec % 2.6
  );

  return (
    <AbsoluteFill style={{ backgroundColor: '#131B2E' }}>
      <BrandFontsLoader />
      <ThreeCanvas width={width} height={height} shadows dpr={[1, 1.5]} gl={{ antialias: true }}>
        <LightingRig theme="fajr-dawn" shadowQuality="high" timeSec={timeSec}>
          <CameraDirector
            keyframe={{
              shotType: 'medium-wide',
              startPosition: [0.8, 1.48, 5.2],
              endPosition: [0.6, 1.42, 4.6],
              startLookAt: [0.75, 1.05, 0.1],
              endLookAt: [0.75, 1.05, 0.1],
              fov: 40,
            }}
            progress={progress}
            timeSec={timeSec}
          />
          <StylizedFlatFloor kind="clean-studio" groundColor="#2C313C" />
          <CharacterRig
            character={BASE_MALE}
            action="idle"
            timeSec={timeSec}
            position={pass.actorAPos}
            rotationY={Math.PI * 0.42}
            rightProp="none"
            leftProp="none"
            rightHandTarget={pass.actorARightHandTarget}
            rightHandGrip={pass.actorAGrip}
            lookAtTarget={[pass.actorBPos[0], 1.48, pass.actorBPos[2]]}
          />
          <CharacterRig
            character={BASE_FEMALE}
            action="idle"
            timeSec={timeSec}
            position={pass.actorBPos}
            rotationY={-Math.PI * 0.42}
            rightProp="none"
            leftProp="none"
            leftHandTarget={pass.actorBLeftHandTarget}
            leftHandGrip={pass.actorBGrip}
            lookAtTarget={[pass.actorAPos[0], 1.48, pass.actorAPos[2]]}
          />
          {pass.sharedObjectPos ? (
            <HistoricalObject
              spec={{ kind: 'treasure-chest', position: pass.sharedObjectPos, scale: 0.34 }}
              timeSec={timeSec}
            />
          ) : null}

          <CharacterRig
            character={BASE_FACELESS}
            action="idle"
            timeSec={timeSec}
            position={[2.0, 0, -0.05]}
            rotationY={0.2}
            rightProp="none"
            leftProp="none"
            rightHandTarget={pickup.rightHandTarget}
            rightHandGrip={pickup.handGrip}
            lookAtTarget={pickup.objectPosition}
          />
          <HistoricalObject
            spec={{ kind: 'wooden-barrel', position: [2.25, 0, 0.42], scale: 0.72 }}
            timeSec={timeSec}
          />
          <HistoricalObject
            spec={{ kind: 'oil-lantern', position: pickup.objectPosition, scale: 0.85, emissiveIntensity: 1.4 }}
            timeSec={timeSec}
          />
        </LightingRig>
      </ThreeCanvas>
      <FinishingLayer finishing={theme.finishing} colorGrading={V5_GRADING} />
      <Banner
        kicker="ENGINE3D V5.0 · MILESTONE 4"
        title="Deterministic IK Object & Character Interactions"
        badge="Hand-Target IK · Surface Contact · Zero Overlap"
      />
      <FooterLabels
        items={[
          { label: 'Two-Character Pass-Object', sub: 'Non-overlapping separation + hand sync' },
          { label: 'Single-Hand IK Pickup', sub: 'Reach → grip → curved lift arc' },
        ]}
      />
    </AbsoluteFill>
  );
};

/**
 * 4. Animal Biomechanics Showcase (11 species profiles, horse gallop, camel pace, elephant, eagle).
 */
export const RealismAnimalBiomechanics16x9: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const timeSec = frame / fps;
  const progress = frame / Math.max(1, durationInFrames - 1);
  const theme = resolveThemeSpec('golden-hour');

  const horseGround = solveAnimalTerrainContact([-2.6, 0, 0.2], Math.PI * 0.42, ROLLING_SLOPE, 'horse');
  const camelGround = solveAnimalTerrainContact([0.2, 0, 0.4], Math.PI * 0.45, ROLLING_SLOPE, 'camel');
  const elephGround = solveAnimalTerrainContact([3.0, 0, -0.6], Math.PI * 0.32, ROLLING_SLOPE, 'elephant');

  return (
    <AbsoluteFill style={{ backgroundColor: '#131B2E' }}>
      <BrandFontsLoader />
      <ThreeCanvas width={width} height={height} shadows dpr={[1, 1.5]} gl={{ antialias: true }}>
        <LightingRig theme="golden-hour" shadowQuality="high" timeSec={timeSec}>
          <CameraDirector
            keyframe={{
              shotType: 'wide',
              startPosition: [0.3, 2.2, 9.2],
              endPosition: [-0.2, 2.0, 8.4],
              startLookAt: [0.2, 1.1, 0],
              endLookAt: [0.2, 1.1, 0],
              fov: 40,
            }}
            progress={progress}
            timeSec={timeSec}
          />
          <ProceduralTerrain
            spec={{ kind: 'rolling-hills', width: 42, depth: 36, heightScale: 0.32 }}
          />
          <group position={[-2.6, horseGround.groundY, 0.2]} rotation={[horseGround.pitch, Math.PI * 0.42, horseGround.roll]}>
            <ArticulatedAnimal species="horse" gait="gallop" timeSec={timeSec} scale={1.08} />
          </group>
          <group position={[0.2, camelGround.groundY, 0.4]} rotation={[camelGround.pitch, Math.PI * 0.45, camelGround.roll]}>
            <ArticulatedAnimal species="camel" gait="pace" timeSec={timeSec} scale={1.0} />
          </group>
          <group position={[3.0, elephGround.groundY, -0.6]} rotation={[elephGround.pitch, Math.PI * 0.32, elephGround.roll]}>
            <ArticulatedAnimal species="elephant" gait="amble" timeSec={timeSec} scale={0.86} />
          </group>
          <ArticulatedAnimal
            species="eagle"
            gait="glide"
            timeSec={timeSec}
            position={[-0.6 + Math.sin(timeSec * 0.8) * 1.4, 3.1, -1.2]}
            rotationY={0.45}
            scale={1.3}
          />
          <AtmosphericParticles3D mode="dust" count={40} timeSec={timeSec} windStrength={0.5} />
        </LightingRig>
      </ThreeCanvas>
      <FinishingLayer finishing={theme.finishing} colorGrading={V5_GRADING} />
      <Banner
        kicker="ENGINE3D V5.0 · MILESTONE 5"
        title="Species-Specific Animal Biomechanics"
        badge="11 Species · Terrain Slope Alignment"
      />
      <FooterLabels
        items={[
          { label: 'Horse Gallop', sub: '4-beat rotary + suspension phase' },
          { label: 'Camel Pace', sub: 'Ipsilateral sway + neck stabilize' },
          { label: 'Elephant Amble', sub: '4.8t mass transfer + trunk sway' },
          { label: 'Eagle Glide', sub: 'Wingbeat / thermal soar kinematics' },
        ]}
      />
    </AbsoluteFill>
  );
};

/**
 * 5. Vehicle Physics Showcase (zero-slip wagon suspension, hitched horse, wind-coupled vessel).
 */
export const RealismVehiclePhysics16x9: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const timeSec = frame / fps;
  const progress = frame / Math.max(1, durationInFrames - 1);
  const theme = resolveThemeSpec('golden-hour');

  const veh = evaluateWheeledVehicleDynamics({
    timeSec,
    wheelRadius: 0.55,
    wheelbaseM: 2.2,
    trackWidthM: 1.5,
    cruiseSpeedMps: 1.45,
    origin: [-3.2, 0, -0.5],
    yaw: Math.PI * 0.5,
    terrainHeightFn: ROLLING_SLOPE,
  });

  const hitch = evaluateAnimalHitchDynamics(
    [veh.position[0] + 2.35, 0, veh.position[2]],
    Math.PI * 0.5,
    veh.distanceTraveled,
    0.55,
    2.35,
    veh.speedMps,
    ROLLING_SLOPE
  );

  const ship = evaluateSailingVesselDynamics({
    origin: [1.5, -0.15, -6.2],
    headingYaw: Math.PI * 0.5,
    timeSec,
    windDirXZ: [0.85, 0.52],
    windSpeedMps: 7.2,
  });

  return (
    <AbsoluteFill style={{ backgroundColor: '#131B2E' }}>
      <BrandFontsLoader />
      <ThreeCanvas width={width} height={height} shadows dpr={[1, 1.5]} gl={{ antialias: true }}>
        <LightingRig theme="golden-hour" shadowQuality="high" timeSec={timeSec}>
          <CameraDirector
            keyframe={{
              shotType: 'wide',
              startPosition: [0.2, 2.8, 9.2],
              endPosition: [0.8, 2.5, 8.6],
              startLookAt: [0.2, 0.9, -1.6],
              endLookAt: [0.8, 0.9, -1.6],
              fov: 42,
            }}
            progress={progress}
            timeSec={timeSec}
          />
          {/* Road / quay strip terminating before harbor water so Dhow floats visibly! */}
          <mesh position={[0, -0.15, 2.2]} receiveShadow>
            <boxGeometry args={[42, 0.3, 9.6]} />
            <meshStandardMaterial color="#6D5A44" roughness={0.92} />
          </mesh>
          <mesh position={[0, -0.05, -2.55]} receiveShadow>
            <boxGeometry args={[42, 0.16, 0.38]} />
            <meshStandardMaterial color="#8A7A63" roughness={0.88} />
          </mesh>
          <WaterSurface
            spec={{
              position: [0, -0.22, -7.8],
              width: 46,
              depth: 12,
              color: '#2F6E85',
              deepColor: '#183C52',
              waveHeight: 0.18,
              waveSpeed: 1.15,
            }}
            timeSec={timeSec}
          />
          <group position={veh.position} rotation={[veh.chassisPitch, veh.yaw, veh.chassisRoll]}>
            <HistoricalLandVehicle
              spec={{
                vehicleId: 'v5-wagon',
                kind: 'supply-wagon',
                startPosition: [0, 0, 0],
                rotationY: 0,
              }}
              distanceTraveled={veh.distanceTraveled}
              speed={veh.speedMps}
              timeSec={timeSec}
            />
          </group>
          <ArticulatedAnimal
            species="horse"
            gait="trot"
            timeSec={timeSec}
            position={hitch.animalPosition}
            rotationY={hitch.animalYaw}
          />
          <group position={ship.position} rotation={[ship.pitch, ship.yaw, ship.rollHeel]}>
            <HistoricalVessel
              spec={{
                vehicleId: 'v5-dhow',
                kind: 'sailing-dhow',
                startPosition: [0, 0, 0],
                rotationY: 0,
                sailWindScale: ship.sailBillow,
              }}
              timeSec={timeSec}
              speed={ship.forwardSpeedMps}
            />
          </group>
        </LightingRig>
      </ThreeCanvas>
      <FinishingLayer finishing={theme.finishing} colorGrading={V5_GRADING} />
      <Banner
        kicker="ENGINE3D V5.0 · MILESTONE 6"
        title="Zero-Slip Wheel Sync, Hitching & Sailing Physics"
        badge="ΔwheelAngle × r === Δdist"
      />
      <FooterLabels
        items={[
          { label: 'Supply Wagon Suspension', sub: '4-corner terrain probes + zero slip' },
          { label: 'Animal Hitch Coupling', sub: 'Rigid shaft distance + pulling tension' },
          { label: 'Wind-Driven Dhow', sub: 'Wave buoyancy + wind heel roll' },
        ]}
      />
    </AbsoluteFill>
  );
};

const IntegratedRealismContent: React.FC<{ vertical?: boolean }> = ({ vertical = false }) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const timeSec = frame / fps;
  const progress = frame / Math.max(1, durationInFrames - 1);
  const theme = resolveThemeSpec('golden-hour');

  const physCam = evaluatePhysicalCamera(
    (t) => ({
      position: vertical
        ? [0.15 + t * 0.12, 2.35, 11.4 - t * 0.4]
        : [-0.4 + t * 0.35, 2.2, 8.2 - t * 0.3],
      lookAt: [0.0, 1.15, -0.6],
      fov: vertical ? 48 : 40,
    }),
    timeSec,
    {
      mass: 1.35,
      handheldIntensity: 0.38,
      shakeEvents: [{ atSec: 1.2, durationSec: 0.35, amplitude: 0.04, frequency: 11 }],
    }
  );

  const pass = evaluateCharacterInteraction(
    {
      mode: 'pass-object',
      startSec: 0,
      endSec: 3.6,
      actorAPos: [-1.1, 0, 1.15],
      actorBPos: [-0.15, 0, 1.15],
      minSeparation: 0.94,
    },
    timeSec % 3.6
  );

  const veh = evaluateWheeledVehicleDynamics({
    timeSec,
    wheelRadius: 0.55,
    wheelbaseM: 2.2,
    trackWidthM: 1.5,
    cruiseSpeedMps: 0.95,
    origin: [1.6, 0, -1.8],
    yaw: Math.PI * 0.42,
  });

  return (
    <AbsoluteFill style={{ backgroundColor: '#131B2E' }}>
      <BrandFontsLoader />
      <ThreeCanvas width={width} height={height} shadows dpr={[1, 1.5]} gl={{ antialias: true }}>
        <LightingRig theme="golden-hour" shadowQuality="high" timeSec={timeSec}>
          <CameraDirector
            keyframe={{
              shotType: 'wide',
              startPosition: physCam.position,
              endPosition: physCam.position,
              startLookAt: physCam.lookAt,
              endLookAt: physCam.lookAt,
              fov: physCam.fov,
              focusDistance: physCam.focusDistance,
            }}
            progress={progress}
            timeSec={timeSec}
          />
          <ProceduralTerrain
            spec={{ kind: 'coastal-cliff', width: 42, depth: 36, heightScale: 0.14 }}
          />
          <HistoricalArchitecture
            spec={{
              id: 'v5-arch',
              kind: 'palace-arch',
              position: [0, 0, -4.8],
              scale: 1.05,
              primaryColor: '#D6BE96',
              secondaryColor: '#9E7B52',
              roofColor: '#2E4F69',
            }}
          />
          <HistoricalObject
            spec={{ kind: 'wooden-barrel', position: [-2.2, 0, 0.9], scale: 0.85 }}
            timeSec={timeSec}
          />
          <HistoricalObject
            spec={{ kind: 'amphora-cluster', position: [-2.8, 0, 0.6], scale: 0.9 }}
            timeSec={timeSec}
          />

          <CharacterRig
            character={BASE_MALE}
            action="idle"
            timeSec={timeSec}
            position={pass.actorAPos}
            rotationY={Math.PI * 0.4}
            rightProp="none"
            leftProp="none"
            rightHandTarget={pass.actorARightHandTarget}
            rightHandGrip={pass.actorAGrip}
            lookAtTarget={[pass.actorBPos[0], 1.48, pass.actorBPos[2]]}
            windStrength={0.55}
          />
          <CharacterRig
            character={BASE_FEMALE}
            action="idle"
            timeSec={timeSec}
            position={pass.actorBPos}
            rotationY={-Math.PI * 0.4}
            rightProp="none"
            leftProp="none"
            leftHandTarget={pass.actorBLeftHandTarget}
            leftHandGrip={pass.actorBGrip}
            lookAtTarget={[pass.actorAPos[0], 1.48, pass.actorAPos[2]]}
            windStrength={0.55}
          />
          {pass.sharedObjectPos ? (
            <HistoricalObject
              spec={{ kind: 'treasure-chest', position: pass.sharedObjectPos, scale: 0.28 }}
              timeSec={timeSec}
            />
          ) : null}

          <CharacterRig
            character={BASE_FACELESS}
            action="walk"
            locomotionState="walk"
            distanceTraveled={timeSec * 1.25}
            timeSec={timeSec}
            position={[-2.8 + timeSec * 0.45, 0, -0.5]}
            rotationY={Math.PI * 0.5}
            windStrength={0.55}
          />

          <ArticulatedAnimal
            species="horse"
            gait="trot"
            timeSec={timeSec}
            position={[veh.position[0] + 2.25, 0, veh.position[2] + 0.55]}
            rotationY={Math.PI * 0.42}
          />
          <group position={veh.position} rotation={[veh.chassisPitch, veh.yaw, veh.chassisRoll]}>
            <HistoricalLandVehicle
              spec={{
                vehicleId: 'v5-int-wagon',
                kind: 'supply-wagon',
                startPosition: [0, 0, 0],
                rotationY: 0,
              }}
              distanceTraveled={veh.distanceTraveled}
              speed={veh.speedMps}
              timeSec={timeSec}
            />
          </group>

          <VolumetricGodRays
            spec={{
              position: [4, 7, -6],
              target: [0, 0.5, 0],
              color: '#FAD39B',
              intensity: 0.45,
              rayCount: 5,
              length: 20,
            }}
            timeSec={timeSec}
          />
          <AtmosphericParticles3D mode="dust" count={55} timeSec={timeSec} windStrength={0.55} />
        </LightingRig>
      </ThreeCanvas>
      <FinishingLayer finishing={theme.finishing} colorGrading={V5_GRADING} bloomEnabled bloomIntensity={0.4} />
      <Banner
        kicker="ENGINE3D V5.0 · INTEGRATED REALISM SHOWCASE"
        title={vertical ? 'Realism & Physics (9:16)' : 'Coherent Physical World: Anatomy, IK, Animals & Vehicles'}
        badge="Deterministic · 0 useFrame · 0 Math.random"
        compact={vertical}
      />
    </AbsoluteFill>
  );
};

export const RealismIntegratedShowcase16x9: React.FC = () => (
  <IntegratedRealismContent vertical={false} />
);

export const RealismIntegratedShowcase916: React.FC = () => (
  <IntegratedRealismContent vertical={true} />
);
