import type React from 'react';
import { ThreeCanvas } from '@remotion/three';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { AnimalHerdInstanced } from '../engine/animals/AnimalHerdInstanced';
import { ArticulatedAnimal } from '../engine/animals/ArticulatedAnimal';
import { HistoricalArchitecture } from '../engine/architecture/HistoricalArchitecture';
import { CharacterRig } from '../engine/character/CharacterRig';
import { createCharacterFromTemplate } from '../engine/character/characterTemplates';
import { BTD_FONTS } from '../engine/core/brandTokens';
import { CameraDirector } from '../engine/core/CameraDirector';
import { LightingRig } from '../engine/core/LightingRig';
import { PlanarReflectionFloor } from '../engine/core/PlanarReflectionFloor';
import { resolveThemeSpec } from '../engine/core/themes';
import { EmissiveBloomHalo, VolumetricGodRays } from '../engine/core/VolumetricGodRays';
import { AtmosphericParticles3D } from '../engine/environment/AtmosphericParticles';
import { InstancedScatter } from '../engine/environment/InstancedScatter';
import { ProceduralTerrain } from '../engine/environment/ProceduralTerrain';
import { StageSetDressing, StylizedFlatFloor } from '../engine/environment/SetDressing';
import { WaterSurface } from '../engine/environment/WaterSurface';
import { HistoricalObject } from '../engine/props/HistoricalObjects';
import { HistoricalLandVehicle } from '../engine/vehicles/historical/HistoricalLandVehicle';
import { HistoricalVessel } from '../engine/vehicles/historical/HistoricalVessel';
import { BrandFontsLoader } from '../overlays/layout/BrandFonts';
import { FinishingLayer } from '../overlays/layout/FinishingLayer';
import type { AnimalGaitType, AnimalSpeciesId } from '../schema/animals';
import type { ArchitectureKind, HistoricalPropKind } from '../schema/historical';
import type { ColorGradingSpec } from '../schema/quality';

const SHOWCASE_GRADING: ColorGradingSpec = {
  lutPreset: 'fajr-cinematic',
  lutIntensity: 0.6,
  contrast: 1.06,
  saturation: 1.08,
  whiteBalance: 0.08,
};

const BannerHeader: React.FC<{
  kicker: string;
  title: string;
  badge: string;
  light?: boolean;
}> = ({ kicker, title, badge, light = true }) => (
  <div
    style={{
      position: 'absolute',
      top: 34,
      left: 58,
      right: 58,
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
          fontSize: 16,
          fontWeight: 800,
          letterSpacing: '0.2em',
          color: light ? '#E8A86B' : '#6A320C',
        }}
      >
        {kicker}
      </div>
      <div
        style={{
          fontFamily: BTD_FONTS.display,
          fontSize: 42,
          fontWeight: 700,
          color: light ? '#F4F6FA' : '#182032',
          textShadow: light
            ? '0 3px 16px rgba(10,16,30,0.8)'
            : '0 2px 10px rgba(255,255,255,0.8)',
          marginTop: 3,
        }}
      >
        {title}
      </div>
    </div>
    <div
      style={{
        padding: '8px 16px',
        backgroundColor: 'rgba(14, 21, 37, 0.88)',
        border: '1px solid #E8A86B',
        borderRadius: 8,
        fontFamily: BTD_FONTS.body,
        fontSize: 15,
        fontWeight: 600,
        color: '#F4F6FA',
      }}
    >
      {badge}
    </div>
  </div>
);

const LabelStrip: React.FC<{ items: Array<{ label: string; sub: string }> }> = ({ items }) => (
  <div
    style={{
      position: 'absolute',
      bottom: 34,
      left: 58,
      right: 58,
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
          padding: '10px 8px',
          backgroundColor: 'rgba(14, 21, 37, 0.9)',
          borderTop: '3px solid #E8A86B',
          borderRadius: 6,
          textAlign: 'center',
          boxShadow: '0 8px 20px rgba(0,0,0,0.42)',
        }}
      >
        <div
          style={{
            fontFamily: BTD_FONTS.body,
            fontSize: 15,
            fontWeight: 800,
            letterSpacing: '0.08em',
            color: '#F4F6FA',
          }}
        >
          {item.label}
        </div>
        <div
          style={{
            fontFamily: BTD_FONTS.body,
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: '0.06em',
            color: '#E8A86B',
            marginTop: 3,
          }}
        >
          {item.sub}
        </div>
      </div>
    ))}
  </div>
);

/**
 * 1. Integrated BeforeTheDawn Cinematic Demo (16:9 & 9:16).
 * Unites: BTD Characters (latest v3.3/v4.0 rig), Animals (Horse, Camel, Flocking Birds),
 * Historical Vehicles (Supply Wagon w/ hitched horse + Sailing Dhow on harbor water),
 * Modular Architecture (Palace Arch Gate, Market Stalls, Stone Bridge, Watch Tower),
 * Historical Props (Amphorae, Rugs, Oil Lanterns, Barrels, Chests),
 * Procedural Terrain + Instanced Scatter + Planar Reflections + Volumetric God Rays + Grading.
 */
const IntegratedDemoScene: React.FC<{ vertical?: boolean }> = ({ vertical = false }) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const timeSec = frame / fps;
  const progress = Math.min(1, frame / Math.max(1, durationInFrames - 1));
  const theme = resolveThemeSpec('golden-hour');

  const merchant = createCharacterFromTemplate('medieval-scholar', 'DEMO-MERCH', {
    name: 'Silk Road Merchant',
    headgear: 'turban-arabian',
    headgearColor: '#EAE0CE',
    headgearAccentColor: '#9E3228',
    outfitStyle: 'desert-robe',
    showBaldricSash: false,
    tunicColor: '#2E4C63',
    accentColor: '#D4A548',
    defaultRightProp: 'scroll',
  });
  const guard = createCharacterFromTemplate('desert-companion-faceless', 'DEMO-GUARD', {
    name: 'Gate Guard',
    headgear: 'turban-arabian',
    headgearColor: '#C8B99D',
    headgearAccentColor: '#5C3D26',
    outfitStyle: 'desert-robe',
    showBaldricSash: false,
    tunicColor: '#5C4332',
    defaultRightProp: 'spear',
    defaultLeftProp: 'shield-round',
  });
  const traveler = createCharacterFromTemplate('historical-commander', 'DEMO-RIDER', {
    headgear: 'headwrap-desert',
    headgearColor: '#E0D2B8',
    headgearAccentColor: '#8B4F2C',
    outfitStyle: 'desert-robe',
    showBaldricSash: false,
    tunicColor: '#7A3528',
  });

  const wagonX = -2.2 + progress * 3.4;

  return (
    <AbsoluteFill style={{ backgroundColor: theme.bgColor }}>
      <BrandFontsLoader />
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        gl={{ localClippingEnabled: true }}
        camera={{ fov: vertical ? 46 : 38, near: 0.1, far: 180 }}
      >
        <LightingRig theme="golden-hour" shadowQuality="high" timeSec={timeSec}>
          <CameraDirector
            keyframe={{
              shotType: vertical ? 'crane' : 'arc',
              focalLengthMm: vertical ? 28 : 34,
              autoAspectCompensate: vertical,
              useQuaternionSlerp: true,
              orbitAngle: vertical ? 0.25 : 0.42,
              startPosition: vertical ? [-2.8, 3.8, 12.2] : [-6.8, 4.4, 12.8],
              endPosition: vertical ? [2.2, 2.3, 9.4] : [3.2, 2.8, 10.6],
              startLookAt: [0, 1.8, -1.5],
              endLookAt: [0.4, 1.5, -1.2],
              easing: 'ease-in-out',
            }}
            progress={progress}
            timeSec={timeSec}
          />

          <ProceduralTerrain
            spec={{
              kind: 'coastal-cliff',
              width: 84,
              depth: 84,
              segments: 48,
              heightScale: 3.4,
              flatCenterRadius: 12,
              baseColor: '#C5A072',
              ridgeColor: '#8A6444',
              peakColor: '#E6CFA8',
              yOffset: -0.05,
              seed: 2026,
            }}
            materialMode="hybrid-stylized-pbr"
          />
          <StageSetDressing
            timeSec={timeSec}
            spec={{
              depthSilhouettes: {
                kind: 'desert-dunes',
                baseColor: '#6D4F40',
                layers: 3,
                z: -32,
              },
            }}
          />

          {/* Cobble courtyard & harbor water */}
          <HistoricalArchitecture
            spec={{
              id: 'road',
              kind: 'cobble-road',
              position: [0, 0.02, 0.8],
              segments: 6,
              width: 4.8,
            }}
          />
          <HistoricalArchitecture
            spec={{
              id: 'gate',
              kind: 'palace-arch',
              position: [0, 0, -5.6],
              scale: 1.05,
              primaryColor: '#D6BE96',
              secondaryColor: '#9E7B52',
              roofColor: '#2E4F69',
            }}
          />
          <HistoricalArchitecture
            spec={{
              id: 'wall-l',
              kind: 'fortification-wall',
              position: [-6.4, 0, -5.8],
              segments: 2,
              primaryColor: '#C7AF89',
            }}
          />
          <HistoricalArchitecture
            spec={{
              id: 'tower-r',
              kind: 'watch-tower',
              position: [6.8, 0, -6.2],
              primaryColor: '#C5AD86',
              roofColor: '#6D3E28',
            }}
          />
          <HistoricalArchitecture
            spec={{
              id: 'stall-l',
              kind: 'market-stall',
              position: [-4.6, 0, -1.6],
              rotationY: 0.45,
              awningColor: '#B54434',
            }}
          />
          <HistoricalArchitecture
            spec={{
              id: 'stall-r',
              kind: 'market-stall',
              position: [4.8, 0, -1.4],
              rotationY: -0.5,
              awningColor: '#2F6582',
            }}
          />

          {/* Foreground harbor water strip + Sailing Dhow */}
          <WaterSurface
            spec={{
              position: [9.5, -0.18, 1.5],
              width: 14,
              depth: 22,
              color: '#2F6E85',
              deepColor: '#183C52',
              waveHeight: 0.14,
              waveSpeed: 1.15,
            }}
            timeSec={timeSec}
          />
          <HistoricalVessel
            spec={{
              vehicleId: 'dhow-1',
              kind: 'sailing-dhow',
              startPosition: [8.8, -0.1, -0.8],
              rotationY: -0.35,
              scale: 0.85,
              sailWindScale: 0.85,
            }}
            position={[8.8, -0.1, -0.8 + progress * 1.4]}
            rotationY={-0.35}
            speed={0.8}
            timeSec={timeSec}
          />

          {/* Supply Wagon pulled by harnessed horse */}
          <HistoricalLandVehicle
            spec={{
              vehicleId: 'wagon-1',
              kind: 'supply-wagon',
              startPosition: [-2.2, 0, 1.4],
              rotationY: Math.PI * 0.5,
              scale: 0.88,
              wheelRadius: 0.52,
              suspensionBounce: 0.45,
            }}
            position={[wagonX, 0, 1.4]}
            rotationY={Math.PI * 0.5}
            distanceTraveled={progress * 3.4}
            speed={0.75}
            timeSec={timeSec}
            hitchedAnimalsNode={
              <ArticulatedAnimal
                species="horse"
                gait="trot"
                position={[0, 0, 0]}
                rotationY={0}
                timeSec={timeSec}
                scale={0.95}
                coatColor="#5E3B26"
              />
            }
          />

          {/* Pacing Camel with mounted rider */}
          <ArticulatedAnimal
            species="camel"
            gait="pace"
            position={[-3.2 + progress * 1.6, 0, -2.5]}
            rotationY={Math.PI * 0.42}
            timeSec={timeSec}
            scale={0.95}
            hasCargoPacks
          >
            <CharacterRig
              character={traveler}
              action="rideMount"
              timeSec={timeSec}
              showContactShadow={false}
            />
          </ArticulatedAnimal>

          {/* Ground BTD Characters */}
          <CharacterRig
            character={merchant}
            action="twoWayTalk"
            timeSec={timeSec}
            position={[2.4, 0, -1.6]}
            rotationY={-0.45}
            speakingOverride
          />
          <CharacterRig
            character={guard}
            action="idle"
            timeSec={timeSec}
            position={[-1.4, 0, -3.5]}
            rotationY={0.18}
          />

          {/* Everyday Historical Props */}
          <HistoricalObject
            spec={{ kind: 'amphora-cluster', position: [-3.4, 0, -0.4], scale: 1.05 }}
            timeSec={timeSec}
          />
          <HistoricalObject
            spec={{ kind: 'woven-rug', position: [2.4, 0.02, -1.2], rotationY: 0.2, scale: 1.0 }}
            timeSec={timeSec}
          />
          <HistoricalObject
            spec={{ kind: 'wooden-barrel', position: [3.8, 0, -0.3] }}
            timeSec={timeSec}
          />
          <HistoricalObject
            spec={{ kind: 'oil-lantern', position: [1.5, 0, -2.6], emissiveIntensity: 1.8 }}
            timeSec={timeSec}
          />
          <HistoricalObject
            spec={{ kind: 'treasure-chest', position: [-3.8, 0, -1.2], rotationY: 0.4 }}
            timeSec={timeSec}
          />

          {/* Flocking Birds + Instanced Palms */}
          <AnimalHerdInstanced
            spec={{
              herdId: 'doves-flock',
              species: 'dove',
              gait: 'fly',
              count: 14,
              center: [0, 5.4, -4.5],
              endCenter: [2.8, 6.2, -3.5],
              spreadRadiusX: 5.5,
              spreadRadiusZ: 3.5,
              altitudeRange: [0, 1.8],
              seed: 707,
            }}
            timeSec={timeSec}
          />
          <InstancedScatter
            spec={{
              kind: 'palm-trees',
              count: 18,
              areaWidth: 52,
              areaDepth: 42,
              center: [0, -10],
              minRadius: 12,
              excludeZones: [
                [0, -4, 11],
                [0, 10, 15],
                [9, 1, 10],
              ],
              alignToTerrain: true,
              seed: 4401,
            }}
            timeSec={timeSec}
            windStrength={0.55}
          />

          {/* Volumetric God Rays & Atmospheric Dust */}
          <VolumetricGodRays
            spec={{
              position: [-10, 11, -12],
              target: [1.5, 0.5, -1.5],
              color: '#FAD39B',
              intensity: 0.55,
              rayCount: 6,
              length: 24,
            }}
            timeSec={timeSec}
          />
          <AtmosphericParticles3D timeSec={timeSec} mode="dust" count={64} windStrength={0.45} />
        </LightingRig>
      </ThreeCanvas>

      <FinishingLayer
        finishing={theme.finishing}
        colorGrading={SHOWCASE_GRADING}
        bloomEnabled
        bloomIntensity={0.45}
      />

      {vertical ? (
        <>
          <div
            style={{
              position: 'absolute',
              top: 240,
              left: 48,
              fontFamily: BTD_FONTS.display,
              fontSize: 28,
              fontWeight: 800,
              letterSpacing: '0.14em',
              color: '#F4F6FA',
              textShadow: '0 2px 10px rgba(14,21,37,0.85)',
            }}
          >
            BTD
          </div>
          <div
            style={{
              position: 'absolute',
              left: 56,
              right: 56,
              top: 1280,
              textAlign: 'center',
              pointerEvents: 'none',
            }}
          >
            <div
              style={{
                display: 'inline-block',
                padding: '6px 16px',
                borderRadius: 999,
                backgroundColor: 'rgba(14, 21, 37, 0.82)',
                border: '1px solid rgba(232, 168, 107, 0.7)',
                fontFamily: BTD_FONTS.body,
                fontSize: 20,
                fontWeight: 700,
                letterSpacing: '0.12em',
                color: '#E8A86B',
                marginBottom: 12,
              }}
            >
              ENGINE3D v4.0 · INTEGRATED DEMO
            </div>
            <div
              style={{
                fontFamily: BTD_FONTS.display,
                fontSize: 54,
                fontWeight: 800,
                lineHeight: 1.15,
                color: '#F4F6FA',
                WebkitTextStroke: '3px #0E1525',
                paintOrder: 'stroke fill',
                textShadow: '0 6px 20px rgba(14,21,37,0.88)',
              }}
            >
              GERBANG JALUR SUTRA
            </div>
          </div>
        </>
      ) : (
        <BannerHeader
          kicker="ENGINE3D v4.0.0 · INTEGRATED BEFORETHEDAWN DEMO"
          title="Characters, Animals, Vehicles, Architecture & Atmosphere"
          badge="Hybrid Stylized-PBR · ACES + God Rays · 30 fps"
        />
      )}
    </AbsoluteFill>
  );
};

export const IntegratedCinematicDemo16x9: React.FC = () => <IntegratedDemoScene vertical={false} />;
export const IntegratedCinematicDemo916: React.FC = () => <IntegratedDemoScene vertical />;

/**
 * 2. Multi-Species Animal & Herd Showcase (16:9).
 */
export const AnimalShowcase16x9: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const timeSec = frame / fps;
  const progress = Math.min(1, frame / Math.max(1, durationInFrames - 1));
  const theme = resolveThemeSpec('warm-documentary');

  const lineup: Array<{
    species: AnimalSpeciesId;
    gait: AnimalGaitType;
    x: number;
    y: number;
    z: number;
    rotY: number;
    scale: number;
    label: string;
    sub: string;
  }> = [
    {
      species: 'horse',
      gait: 'gallop',
      x: -5.0,
      y: 0,
      z: 0.2,
      rotY: 0.72,
      scale: 0.88,
      label: 'HORSE',
      sub: 'DIAGONAL TROT / GALLOP',
    },
    {
      species: 'camel',
      gait: 'pace',
      x: -2.7,
      y: 0,
      z: -0.3,
      rotY: 0.52,
      scale: 0.86,
      label: 'CAMEL',
      sub: 'IPSILATERAL PACING',
    },
    {
      species: 'elephant',
      gait: 'amble',
      x: -0.2,
      y: 0,
      z: -0.9,
      rotY: 0.22,
      scale: 0.82,
      label: 'ELEPHANT',
      sub: '4-BEAT AMBLE & TRUNK',
    },
    {
      species: 'wolf',
      gait: 'trot',
      x: 2.0,
      y: 0,
      z: 0.3,
      rotY: -0.52,
      scale: 0.96,
      label: 'WOLF',
      sub: 'BOUNDING TROT & TAIL',
    },
    {
      species: 'sheep',
      gait: 'graze',
      x: 3.55,
      y: 0,
      z: 0.35,
      rotY: -0.72,
      scale: 0.95,
      label: 'SHEEP',
      sub: 'WOOL & GRAZE CYCLE',
    },
    {
      species: 'crocodile',
      gait: 'walk',
      x: 5.05,
      y: 0,
      z: 1.1,
      rotY: -1.05,
      scale: 0.82,
      label: 'CROCODILE',
      sub: 'S-CURVE SPINE CRAWL',
    },
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: theme.bgColor }}>
      <BrandFontsLoader />
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: 36, near: 0.1, far: 160 }}>
        <LightingRig theme="warm-documentary" shadowQuality="high" timeSec={timeSec}>
          <CameraDirector
            keyframe={{
              shotType: 'arc',
              startPosition: [0, 3.0, 12.6],
              endPosition: [0, 2.7, 11.8],
              startLookAt: [0, 1.15, -0.2],
              endLookAt: [0, 1.15, -0.2],
              orbitAngle: 0.14,
              fov: 36,
            }}
            progress={progress}
            timeSec={timeSec}
          />
          <ProceduralTerrain
            spec={{
              kind: 'rolling-hills',
              width: 72,
              depth: 72,
              segments: 40,
              heightScale: 2.2,
              flatCenterRadius: 11,
              baseColor: '#B8A074',
              ridgeColor: '#8B7452',
              seed: 123,
            }}
          />
          <InstancedScatter
            spec={{
              kind: 'olive-trees',
              count: 20,
              areaWidth: 44,
              areaDepth: 34,
              minRadius: 10,
              seed: 91,
            }}
            timeSec={timeSec}
          />
          {lineup.map((item, idx) => (
            <ArticulatedAnimal
              key={item.species}
              species={item.species}
              gait={item.gait}
              position={[item.x, item.y, item.z]}
              rotationY={item.rotY}
              scale={item.scale}
              timeSec={timeSec}
              phaseOffset={idx * 0.45}
            />
          ))}
          <ArticulatedAnimal
            species="eagle"
            gait="fly"
            position={[-2.2 + progress * 4.4, 3.6, -2.2]}
            rotationY={Math.PI * 0.42}
            scale={1.25}
            timeSec={timeSec}
          />
          <AnimalHerdInstanced
            spec={{
              herdId: 'bg-birds',
              species: 'dove',
              gait: 'fly',
              count: 16,
              center: [0, 4.6, -8],
              spreadRadiusX: 9,
              spreadRadiusZ: 4,
              altitudeRange: [0, 1.8],
              seed: 515,
            }}
            timeSec={timeSec}
          />
        </LightingRig>
      </ThreeCanvas>
      <FinishingLayer finishing={theme.finishing} colorGrading={{ lutPreset: 'warm-parchment' }} />
      <BannerHeader
        kicker="ENGINE3D v4.0.0 · ANIMAL & CREATURE SYSTEM"
        title="11 Species · Anatomically Distinct Gaits & GPU-Instanced Flocks"
        badge="Smooth Organic Rigs · Zero useFrame()"
        light={false}
      />
      <LabelStrip items={lineup.map((l) => ({ label: l.label, sub: l.sub }))} />
    </AbsoluteFill>
  );
};

/**
 * 3. Historical Vehicles Showcase (16:9).
 */
export const HistoricalVehicleShowcase16x9: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const timeSec = frame / fps;
  const progress = Math.min(1, frame / Math.max(1, durationInFrames - 1));
  const theme = resolveThemeSpec('fajr-dawn');

  return (
    <AbsoluteFill style={{ backgroundColor: theme.bgColor }}>
      <BrandFontsLoader />
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: 36, near: 0.1, far: 160 }}>
        <LightingRig theme="fajr-dawn" shadowQuality="high" timeSec={timeSec}>
          <CameraDirector
            keyframe={{
              shotType: 'tracking',
              startPosition: [-0.8, 3.4, 13.0],
              endPosition: [1.0, 3.2, 12.3],
              startLookAt: [0, 1.25, -1.6],
              endLookAt: [0.2, 1.25, -1.6],
              fov: 36,
            }}
            progress={progress}
            timeSec={timeSec}
          />
          <StylizedFlatFloor kind="industrial-floor" groundColor="#2F3B4D" />
          <HistoricalArchitecture
            spec={{
              id: 'road-v',
              kind: 'cobble-road',
              position: [0, 0.02, 1.2],
              rotationY: Math.PI * 0.5,
              segments: 4,
              width: 5.2,
            }}
          />
          <WaterSurface
            spec={{
              position: [0, -0.02, -9.2],
              width: 44,
              depth: 13,
              color: '#2B5B78',
              deepColor: '#142B42',
              waveHeight: 0.12,
            }}
            timeSec={timeSec}
          />
          <HistoricalLandVehicle
            spec={{
              vehicleId: 'v-wagon',
              kind: 'supply-wagon',
              startPosition: [-5.2, 0, 1.2],
              rotationY: 0.55,
              scale: 0.8,
              wheelRadius: 0.52,
            }}
            position={[-5.2 + progress * 1.1, 0, 1.2]}
            rotationY={0.55}
            distanceTraveled={progress * 1.8}
            speed={0.85}
            timeSec={timeSec}
            hitchedAnimalsNode={
              <ArticulatedAnimal
                species="horse"
                gait="trot"
                position={[0, 0, 0]}
                timeSec={timeSec}
                scale={0.9}
              />
            }
          />
          <HistoricalLandVehicle
            spec={{
              vehicleId: 'v-carriage',
              kind: 'royal-carriage',
              startPosition: [-0.2, 0, 1.0],
              rotationY: 0.42,
              scale: 0.82,
              primaryColor: '#5B2528',
              accentColor: '#D4A548',
            }}
            position={[-0.2, 0, 1.0]}
            rotationY={0.42}
            distanceTraveled={progress * 1.6}
            speed={0.7}
            timeSec={timeSec}
          />
          <HistoricalLandVehicle
            spec={{
              vehicleId: 'v-chariot',
              kind: 'war-chariot',
              startPosition: [4.6, 0, 1.1],
              rotationY: -0.45,
              scale: 0.88,
            }}
            position={[4.6, 0, 1.1]}
            rotationY={-0.45}
            distanceTraveled={progress * 2.2}
            speed={1.0}
            timeSec={timeSec}
          />
          <HistoricalVessel
            spec={{
              vehicleId: 'v-dhow',
              kind: 'sailing-dhow',
              startPosition: [-5.0, 0.08, -7.8],
              rotationY: 0.65,
              scale: 0.92,
              sailWindScale: 0.9,
            }}
            position={[-5.0 + progress * 0.9, 0.08, -7.8]}
            rotationY={0.65}
            speed={0.9}
            timeSec={timeSec}
          />
          <HistoricalVessel
            spec={{
              vehicleId: 'v-junk',
              kind: 'sailing-junk',
              startPosition: [1.2, 0.1, -8.4],
              rotationY: -0.35,
              scale: 0.84,
              sailWindScale: 0.85,
            }}
            position={[1.2, 0.1, -8.4]}
            rotationY={-0.35}
            speed={0.8}
            timeSec={timeSec}
          />
          <HistoricalVessel
            spec={{
              vehicleId: 'v-row',
              kind: 'rowing-boat',
              startPosition: [6.4, 0.14, -7.4],
              rotationY: -0.65,
              scale: 1.0,
            }}
            position={[6.4 - progress * 0.6, 0.14, -7.4]}
            rotationY={-0.65}
            speed={1.1}
            timeSec={timeSec}
          />
        </LightingRig>
      </ThreeCanvas>
      <FinishingLayer finishing={theme.finishing} colorGrading={SHOWCASE_GRADING} />
      <BannerHeader
        kicker="ENGINE3D v4.0.0 · HISTORICAL VEHICLES & VESSELS"
        title="Distance-Synced Spoked Wheels, Animal Hitching & Wind Sails"
        badge="9 Vehicle Classes · Ground & Wave Physics"
      />
      <LabelStrip
        items={[
          { label: 'SUPPLY WAGON', sub: 'HITCHED HORSE + CANOPY' },
          { label: 'ROYAL CARRIAGE', sub: 'GOLD TRIM + SUSPENSION' },
          { label: 'WAR CHARIOT', sub: 'BRONZE SPOKED WHEELS' },
          { label: 'SAILING DHOW', sub: 'LATEEN BILLOW SAIL' },
          { label: 'SAILING JUNK', sub: 'BATTENED RIBS + HULL' },
          { label: 'ROWING BOAT', sub: 'ANIMATED OAR STROKES' },
        ]}
      />
    </AbsoluteFill>
  );
};

/**
 * 4. Modular Historical Architecture & Everyday Props Showcase (16:9).
 */
export const HistoricalPropsShowcase16x9: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const timeSec = frame / fps;
  const progress = Math.min(1, frame / Math.max(1, durationInFrames - 1));
  const theme = resolveThemeSpec('warm-study-afternoon');

  const archItems: Array<{ kind: ArchitectureKind; pos: [number, number, number]; rot: number; scale?: number }> = [
    { kind: 'adobe-house', pos: [-6.0, 0, -4.4], rot: 0.25, scale: 0.85 },
    { kind: 'palace-arch', pos: [-0.8, 0, -5.2], rot: 0, scale: 0.9 },
    { kind: 'dome-pavilion', pos: [5.0, 0, -4.6], rot: -0.2, scale: 0.85 },
    { kind: 'market-stall', pos: [-3.4, 0, -0.8], rot: 0.35, scale: 0.95 },
  ];

  const propItems: Array<{ kind: HistoricalPropKind; pos: [number, number, number]; rot?: number }> = [
    { kind: 'wooden-table', pos: [0.4, 0, 0.2], rot: 0.1 },
    { kind: 'astrolabe-stand', pos: [2.2, 0, 0.3] },
    { kind: 'treasure-chest', pos: [3.6, 0, 0.4], rot: -0.35 },
    { kind: 'amphora-cluster', pos: [-1.4, 0, 0.8] },
    { kind: 'wooden-barrel', pos: [5.0, 0, 0.4] },
    { kind: 'oil-lantern', pos: [0.4, 0.78, 0.2] },
    { kind: 'woven-rug', pos: [0.4, 0.02, 0.4] },
    { kind: 'bookshelf-scrolls', pos: [3.2, 0, -1.6], rot: -0.35 },
    { kind: 'anvil-forge', pos: [-5.2, 0, 0.8], rot: 0.3 },
    { kind: 'woven-baskets', pos: [-2.8, 0, 1.1] },
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: theme.bgColor }}>
      <BrandFontsLoader />
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: 37, near: 0.1, far: 140 }}>
        <LightingRig theme="warm-study-afternoon" shadowQuality="high" timeSec={timeSec}>
          <CameraDirector
            keyframe={{
              shotType: 'reveal',
              startPosition: [-2.4, 3.0, 10.6],
              endPosition: [1.8, 2.7, 9.8],
              startLookAt: [-0.2, 1.4, -1.8],
              endLookAt: [0.2, 1.4, -1.4],
              fov: 37,
            }}
            progress={progress}
            timeSec={timeSec}
          />
          <StylizedFlatFloor kind="clean-studio" groundColor="#C8B290" />
          <HistoricalArchitecture
            spec={{ id: 'cobble-p', kind: 'cobble-road', position: [0, 0.015, 0.6], segments: 7, width: 12 }}
          />
          {archItems.map((a) => (
            <HistoricalArchitecture
              key={a.kind}
              spec={{ id: a.kind, kind: a.kind, position: a.pos, rotationY: a.rot, scale: a.scale }}
            />
          ))}
          {propItems.map((p, idx) => (
            <HistoricalObject
              key={`${p.kind}-${idx}`}
              spec={{ kind: p.kind, position: p.pos, rotationY: p.rot, emissiveIntensity: 2.0 }}
              timeSec={timeSec}
            />
          ))}
        </LightingRig>
      </ThreeCanvas>
      <FinishingLayer finishing={theme.finishing} colorGrading={{ lutPreset: 'warm-parchment' }} />
      <BannerHeader
        kicker="ENGINE3D v4.0.0 · ARCHITECTURE & HISTORICAL OBJECTS"
        title="10 Modular Buildings & 14 Aged Everyday Props"
        badge="Sable Hierarchy · Surface Aging"
        light={false}
      />
    </AbsoluteFill>
  );
};

/**
 * 5. Cinematic Rendering Showcase — Planar Reflection RT + God Rays + Bloom Halos + Grading + DoF (16:9).
 */
export const CinematicRenderingShowcase16x9: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const timeSec = frame / fps;
  const progress = Math.min(1, frame / Math.max(1, durationInFrames - 1));
  const theme = resolveThemeSpec('moody-crisis');

  const scholar = createCharacterFromTemplate('medieval-scholar', 'REND-SCHOLAR', {
    outfitStyle: 'royal-gown',
    headgear: 'mughal-pagri',
    headgearColor: '#7A252E',
    headgearAccentColor: '#D4A548',
    tunicColor: '#EAE0CE',
    accentColor: '#D4A548',
    showBaldricSash: false,
  });

  return (
    <AbsoluteFill style={{ backgroundColor: theme.bgColor }}>
      <BrandFontsLoader />
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        gl={{ localClippingEnabled: true }}
        camera={{ fov: 36, near: 0.1, far: 140 }}
      >
        <LightingRig theme="moody-crisis" shadowQuality="high" timeSec={timeSec}>
          <CameraDirector
            keyframe={{
              shotType: 'pull-back',
              focalLengthMm: 40,
              startPosition: [0.3, 1.8, 5.2],
              endPosition: [-0.8, 2.2, 6.4],
              startLookAt: [0, 1.35, -1.2],
              endLookAt: [0, 1.4, -1.4],
            }}
            progress={progress}
            timeSec={timeSec}
          />
          <PlanarReflectionFloor
            position={[0, 0, 0]}
            width={22}
            depth={20}
            baseColor="#182236"
            puddleMask
            reflectionStrength={0.78}
            resolutionScale={0.5}
            enabled
            timeSec={timeSec}
          />
          <HistoricalArchitecture
            spec={{
              id: 'arch-r',
              kind: 'palace-arch',
              position: [0, 0, -4.4],
              primaryColor: '#485A75',
              secondaryColor: '#2B3B54',
              roofColor: '#1E2C42',
              warmWindows: true,
            }}
          />
          <CharacterRig
            character={scholar}
            action="readDocument"
            timeSec={timeSec}
            position={[0, 0, -0.4]}
            rotationY={0.18}
            rightProp="scroll"
          />
          <HistoricalObject
            spec={{ kind: 'oil-lantern', position: [-1.45, 0, -0.2], emissiveIntensity: 2.8 }}
            timeSec={timeSec}
          />
          <HistoricalObject
            spec={{ kind: 'oil-lantern', position: [1.45, 0, -0.2], emissiveIntensity: 2.8 }}
            timeSec={timeSec}
          />
          <EmissiveBloomHalo
            position={[-1.45, 0.45, -0.2]}
            color="#FFB85C"
            size={1.9}
            intensity={0.75}
            timeSec={timeSec}
          />
          <EmissiveBloomHalo
            position={[1.45, 0.45, -0.2]}
            color="#FFB85C"
            size={1.9}
            intensity={0.75}
            timeSec={timeSec}
          />
          <VolumetricGodRays
            spec={{
              position: [-4.5, 7.2, -5.5],
              target: [0.6, 0.2, 0.5],
              color: '#F5C484',
              intensity: 0.72,
              rayCount: 6,
              length: 14,
            }}
            timeSec={timeSec}
          />
          <AtmosphericParticles3D timeSec={timeSec} mode="embers" count={58} />
        </LightingRig>
      </ThreeCanvas>
      <FinishingLayer
        finishing={theme.finishing}
        colorGrading={{ lutPreset: 'nocturne-teal', lutIntensity: 0.55, contrast: 1.08 }}
        dof={{ enabled: true, focusDistance: 5.5, aperture: 2.4, maxBlurPx: 3.5 }}
        bloomEnabled
        bloomIntensity={0.6}
      />
      <BannerHeader
        kicker="ENGINE3D v4.0.0 · ADVANCED RENDERING PIPELINE"
        title="Planar Reflections · God Rays · Bloom · DoF · Color Grading"
        badge="ACES Filmic · Mirrored RT · Deterministic"
      />
    </AbsoluteFill>
  );
};
