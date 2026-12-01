import type React from 'react';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type {
  ArticulationKeyframes,
  GadgetPresetId,
  TechLiveryPalette,
} from '../../schema/tech';
import { HardSurfaceMesh } from '../core/materials';
import { ExplodedViewPart } from '../hard-surface/ExplodedView';
import { evalScalarTrack } from '../hard-surface/HardSurfacePrimitives';
import { SpinningTurbofanBlades } from '../vehicles/aviation/AircraftBase';

export interface GadgetTechProps {
  preset: GadgetPresetId;
  livery?: TechLiveryPalette;
  articulations?: ArticulationKeyframes;
  progress?: number;
  timeSec?: number;
  circuitPulse?: boolean;
}

/**
 * Dynamic Emissive Screen Texture (deterministic per screenMode + timeSec bucket).
 */
function createScreenCanvasTexture(
  mode: NonNullable<TechLiveryPalette['screenMode']>,
  timeSec: number
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#0D1928';
  ctx.fillRect(0, 0, 256, 512);

  if (mode === 'radar' || mode === 'telemetry') {
    ctx.strokeStyle = 'rgba(72, 184, 244, 0.35)';
    ctx.lineWidth = 2;
    for (const r of [36, 72, 108]) {
      ctx.beginPath();
      ctx.arc(128, 220, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    const sweep = (timeSec * 1.8) % (Math.PI * 2);
    ctx.strokeStyle = '#5CE1E6';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(128, 220);
    ctx.lineTo(128 + Math.cos(sweep) * 108, 220 + Math.sin(sweep) * 108);
    ctx.stroke();
    // Telemetry bars
    for (let i = 0; i < 6; i++) {
      const h = 24 + Math.abs(Math.sin(timeSec * 2.2 + i * 0.9)) * 64;
      ctx.fillStyle = i === 3 ? '#F5A642' : '#48B8F4';
      ctx.fillRect(28 + i * 34, 465 - h, 22, h);
    }
  } else {
    // Modern OS / Technical UI cards
    const grad = ctx.createLinearGradient(0, 0, 256, 512);
    grad.addColorStop(0, '#142E4C');
    grad.addColorStop(1, '#0B1726');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 512);
    // Top notch pill
    ctx.fillStyle = '#070B10';
    ctx.fillRect(84, 18, 88, 18);
    // Crisp UI widgets
    ctx.fillStyle = '#224C75';
    ctx.fillRect(22, 64, 212, 118);
    ctx.fillStyle = '#48B8F4';
    ctx.fillRect(38, 84, 130, 14);
    ctx.fillStyle = '#E89B3C';
    ctx.fillRect(38, 112, 92, 10);
    // App icon grid
    const colors = ['#48B8F4', '#E89B3C', '#56C496', '#D96452'];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        ctx.fillStyle = colors[(r + c) % colors.length];
        ctx.fillRect(26 + c * 54, 214 + r * 62, 40, 40);
      }
    }
    // Animated bottom pulse bar
    const pulseW = 80 + Math.sin(timeSec * 3.5) * 40;
    ctx.fillStyle = '#5CE1E6';
    ctx.fillRect(128 - pulseW / 2, 468, pulseW, 8);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 1. Exploded-View Smartphone (`explodeFactor: 0 -> 1`):
 * Separates OLED Display + Glass, Titanium Midframe, Motherboard PCB + SoC Chip + Circuit Pulse,
 * Lithium Battery, Triple-Lens Camera Array, and Rear Glass Plate smoothly along Z!
 */
const SmartphoneExplodedModel: React.FC<Omit<GadgetTechProps, 'preset'>> = ({
  livery,
  articulations,
  progress = 0,
  timeSec = 0,
  circuitPulse = true,
}) => {
  const frameColor = livery?.primary ?? '#5A6470';
  const accentColor = livery?.accent ?? '#48B8F4';
  const explode = evalScalarTrack(articulations?.explodeFactor, progress, 0);

  const frameGeo = useMemo(() => new THREE.BoxGeometry(1.42, 2.86, 0.14), []);
  const screenGeo = useMemo(() => new THREE.BoxGeometry(1.32, 2.74, 0.04), []);
  const pcbGeo = useMemo(() => new THREE.BoxGeometry(0.62, 1.95, 0.045), []);
  const socGeo = useMemo(() => new THREE.BoxGeometry(0.34, 0.34, 0.06), []);
  const batteryGeo = useMemo(() => new THREE.BoxGeometry(0.62, 1.65, 0.085), []);
  const backGeo = useMemo(() => new THREE.BoxGeometry(1.38, 2.82, 0.045), []);
  const camIslandGeo = useMemo(() => new THREE.BoxGeometry(0.56, 0.56, 0.07), []);
  const lensGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.11, 0.11, 0.09, 16);
    g.rotateX(Math.PI / 2);
    return g;
  }, []);
  const pulseDotGeo = useMemo(() => new THREE.BoxGeometry(0.06, 0.06, 0.025), []);

  // Quantize screen refresh to ~10Hz so texture updates are lightweight & deterministic
  const timeBucket = Math.floor(timeSec * 10) / 10;
  const screenTex = useMemo(
    () => createScreenCanvasTexture(livery?.screenMode ?? 'modern-os', timeBucket),
    [livery?.screenMode, timeBucket]
  );

  useEffect(() => {
    return () => {
      screenTex?.dispose();
    };
  }, [screenTex]);

  const pulsePos = ((timeSec * 0.9) % 1) * 1.4 - 0.7;

  return (
    <group>
      {/* Layer 1 (+Z): OLED Screen & Front Cover Glass */}
      <ExplodedViewPart explodeVector={[0, 0, 1.15]} explodeFactor={explode} staggerDelay={0}>
        <HardSurfaceMesh geometry={screenGeo} color="#151C24" position={[0, 0, 0.08]} outlineLayer="prop" />
        <mesh position={[0, 0, 0.105]}>
          <planeGeometry args={[1.22, 2.62]} />
          <meshBasicMaterial
            color={screenTex ? '#FFFFFF' : accentColor}
            {...(screenTex ? { map: screenTex } : {})}
          />
        </mesh>
      </ExplodedViewPart>

      {/* Layer 2 (Center): Titanium Structural Chassis Frame */}
      <ExplodedViewPart explodeVector={[0, 0, 0.2]} explodeFactor={explode} staggerDelay={0.08}>
        <HardSurfaceMesh geometry={frameGeo} color={frameColor} surfaceTexture="metal" />
      </ExplodedViewPart>

      {/* Layer 3 (-Z slight): Logic Board PCB + SoC Silicon Die + Animated Circuit Pulse */}
      <ExplodedViewPart
        basePosition={[0.32, 0.18, -0.02]}
        explodeVector={[0.25, 0.08, -0.45]}
        explodeFactor={explode}
        staggerDelay={0.14}
      >
        <HardSurfaceMesh
          geometry={pcbGeo}
          color="#1D5C43"
          surfaceTexture="circuit-pcb"
          outlineLayer="prop"
        />
        {/* Flagship SoC Processor Die */}
        <HardSurfaceMesh
          geometry={socGeo}
          color="#262C36"
          emissive={accentColor}
          emissiveIntensity={0.35}
          position={[0, 0.25, 0.03]}
          outlineLayer="prop"
        />
        {/* Animated Electric Signal Pulse traveling across PCB */}
        {circuitPulse ? (
          <>
            <HardSurfaceMesh
              geometry={pulseDotGeo}
              color="#63E6FF"
              emissive="#48D4FF"
              emissiveIntensity={1.5}
              position={[0.12, pulsePos, 0.04]}
              outlineLayer="none"
            />
            <HardSurfaceMesh
              geometry={pulseDotGeo}
              color="#F5B44C"
              emissive="#F5A623"
              emissiveIntensity={1.5}
              position={[-0.14, -pulsePos * 0.85, 0.04]}
              outlineLayer="none"
            />
          </>
        ) : null}
      </ExplodedViewPart>

      {/* Layer 4 (-Z mid): Lithium-Ion Battery Cell */}
      <ExplodedViewPart
        basePosition={[-0.32, -0.18, -0.02]}
        explodeVector={[-0.25, -0.08, -0.58]}
        explodeFactor={explode}
        staggerDelay={0.18}
      >
        <HardSurfaceMesh geometry={batteryGeo} color="#28303A" outlineLayer="prop" />
        <HardSurfaceMesh
          geometry={new THREE.BoxGeometry(0.42, 0.14, 0.02)}
          color="#E89B3C"
          position={[0, 0.35, 0.05]}
          outlineLayer="none"
        />
      </ExplodedViewPart>

      {/* Layer 5 (-Z far): Rear Glass Cover & Triple-Lens Camera Array */}
      <ExplodedViewPart explodeVector={[0, 0, -1.25]} explodeFactor={explode} staggerDelay={0.22}>
        <HardSurfaceMesh geometry={backGeo} color="#3A4756" position={[0, 0, -0.08]} outlineLayer="prop" />
        <group position={[-0.32, 0.92, -0.13]}>
          <HardSurfaceMesh geometry={camIslandGeo} color="#2B3642" outlineLayer="prop" />
          {[
            [-0.13, 0.13],
            [-0.13, -0.13],
            [0.13, 0.0],
          ].map(([lx, ly], idx) => (
            <HardSurfaceMesh
              key={idx}
              geometry={lensGeo}
              color="#15202E"
              emissive="#2D6D9E"
              emissiveIntensity={0.45}
              position={[lx, ly, -0.04]}
              outlineLayer="prop"
            />
          ))}
        </group>
      </ExplodedViewPart>
    </group>
  );
};

/**
 * 2. High-Bypass Turbofan Jet Engine Cutaway (Boeing 777 GE90 class):
 * Supports BOTH `CutawayClipGroup` outer-cowling cross-section AND `explodeFactor` axial separation!
 * Internal stages (front fan, multi-stage compressor, glowing combustor, turbine, exhaust cone)
 * set `ignoreClipping` so slicing the outer casing reveals the entire working jet core!
 */
const TurbofanCutawayEngineModel: React.FC<Omit<GadgetTechProps, 'preset'>> = ({
  livery,
  articulations,
  progress = 0,
  timeSec = 0,
}) => {
  const cowlingColor = livery?.primary ?? '#DCE4EC';
  const accentColor = livery?.accent ?? '#2A558C';
  const explode = evalScalarTrack(articulations?.explodeFactor, progress, 0);
  const fanSpeed = articulations?.fanSpeed ?? 2.4;
  const spin = timeSec * fanSpeed * Math.PI * 2;

  // Outer cowling nacelle (gets sliced cleanly when CutawayClipGroup is enabled!)
  const nacelleGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(1.18, 1.02, 3.6, 28, 1, true);
    g.rotateX(Math.PI / 2);
    return g;
  }, []);
  const lipGeo = useMemo(() => new THREE.TorusGeometry(1.16, 0.09, 12, 28), []);
  const shaftGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.14, 0.14, 3.35, 16);
    g.rotateX(Math.PI / 2);
    return g;
  }, []);
  const stageDiscGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.56, 0.52, 0.14, 18);
    g.rotateX(Math.PI / 2);
    return g;
  }, []);
  const combustorGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.64, 0.64, 0.68, 20);
    g.rotateX(Math.PI / 2);
    return g;
  }, []);
  const exhaustConeGeo = useMemo(() => {
    const g = new THREE.ConeGeometry(0.54, 1.15, 20);
    g.rotateX(Math.PI / 2);
    return g;
  }, []);

  return (
    <group>
      {/* Outer Cowling & Chrome Intake Lip (sliced by CutawayClipGroup!) */}
      <ExplodedViewPart explodeVector={[0, 0.85, 0]} explodeFactor={explode} staggerDelay={0}>
        <HardSurfaceMesh
          geometry={nacelleGeo}
          color={cowlingColor}
          surfaceTexture="panel-lines"
          doubleSided
        />
        <HardSurfaceMesh
          geometry={lipGeo}
          color={accentColor}
          position={[0, 0, -1.78]}
          outlineLayer="prop"
        />
      </ExplodedViewPart>

      {/* Central Drive Shaft (always visible inside cutaway) */}
      <HardSurfaceMesh
        geometry={shaftGeo}
        color="#7C8A98"
        outlineLayer="prop"
        ignoreClipping
      />

      {/* Front High-Bypass Spinning Fan */}
      <ExplodedViewPart
        basePosition={[0, 0, -1.42]}
        explodeVector={[0, 0, -0.95]}
        explodeFactor={explode}
        staggerDelay={0.05}
      >
        <SpinningTurbofanBlades
          radius={1.04}
          bladeCount={16}
          timeSec={timeSec}
          fanSpeed={fanSpeed}
          bladeColor="#A2B0BE"
        />
      </ExplodedViewPart>

      {/* Multi-Stage Axial Compressor Discs */}
      <ExplodedViewPart explodeVector={[0, 0, -0.25]} explodeFactor={explode} staggerDelay={0.12}>
        {[-0.78, -0.48, -0.18].map((z, idx) => (
          <HardSurfaceMesh
            key={idx}
            geometry={stageDiscGeo}
            color="#5C8BB8"
            position={[0, 0, z]}
            rotation={[0, 0, spin * (1.2 + idx * 0.25)]}
            scale={1 - idx * 0.08}
            outlineLayer="prop"
            ignoreClipping
          />
        ))}
      </ExplodedViewPart>

      {/* Glowing Amber-Orange Combustion Chamber */}
      <ExplodedViewPart explodeVector={[0, 0, 0.35]} explodeFactor={explode} staggerDelay={0.18}>
        <HardSurfaceMesh
          geometry={combustorGeo}
          color="#E86A2C"
          emissive="#FF5514"
          emissiveIntensity={0.65 + Math.sin(timeSec * 12) * 0.15}
          position={[0, 0, 0.48]}
          outlineLayer="prop"
          ignoreClipping
        />
      </ExplodedViewPart>

      {/* Rear Turbine Stages & Exhaust Tail Cone */}
      <ExplodedViewPart explodeVector={[0, 0, 1.05]} explodeFactor={explode} staggerDelay={0.24}>
        {[1.05, 1.32].map((z, idx) => (
          <HardSurfaceMesh
            key={idx}
            geometry={stageDiscGeo}
            color="#B86B46"
            position={[0, 0, z]}
            rotation={[0, 0, -spin * 1.4]}
            scale={0.95 + idx * 0.12}
            outlineLayer="prop"
            ignoreClipping
          />
        ))}
        <HardSurfaceMesh
          geometry={exhaustConeGeo}
          color="#46515E"
          position={[0, 0, 2.02]}
          outlineLayer="prop"
          ignoreClipping
        />
      </ExplodedViewPart>
    </group>
  );
};

/**
 * 3. Microchip / PCB Board with Silicon Die & Glowing Circuit Pulses.
 */
const MicrochipPcbModel: React.FC<Omit<GadgetTechProps, 'preset'>> = ({
  livery,
  articulations,
  progress = 0,
  timeSec = 0,
}) => {
  const explode = evalScalarTrack(articulations?.explodeFactor, progress, 0);
  const accent = livery?.accent ?? '#48D4FF';
  const boardGeo = useMemo(() => new THREE.BoxGeometry(3.2, 0.12, 2.4), []);
  const dieGeo = useMemo(() => new THREE.BoxGeometry(1.15, 0.18, 1.15), []);
  const spreaderGeo = useMemo(() => new THREE.BoxGeometry(1.24, 0.1, 1.24), []);
  const pulseGeo = useMemo(() => new THREE.BoxGeometry(0.14, 0.05, 0.14), []);
  const t = (timeSec * 0.85) % 1;

  return (
    <group>
      <HardSurfaceMesh geometry={boardGeo} color="#1C5A40" surfaceTexture="circuit-pcb" />
      <ExplodedViewPart explodeVector={[0, 0.45, 0]} explodeFactor={explode}>
        <HardSurfaceMesh
          geometry={dieGeo}
          color="#242C36"
          emissive={accent}
          emissiveIntensity={0.35}
          position={[0, 0.15, 0]}
        />
      </ExplodedViewPart>
      <ExplodedViewPart explodeVector={[0, 1.05, 0]} explodeFactor={explode} staggerDelay={0.12}>
        <HardSurfaceMesh
          geometry={spreaderGeo}
          color="#B6C0CA"
          surfaceTexture="metal"
          position={[0, 0.28, 0]}
        />
      </ExplodedViewPart>
      {/* Animated signal pulses racing outward along traces */}
      {[-1, 1].map((dir) => (
        <HardSurfaceMesh
          key={dir}
          geometry={pulseGeo}
          color="#63E6FF"
          emissive="#48D4FF"
          emissiveIntensity={1.6}
          position={[dir * (0.65 + t * 0.85), 0.1, 0.4 * dir]}
          outlineLayer="none"
        />
      ))}
    </group>
  );
};

/**
 * 4. Orbital Communications / Reconnaissance Satellite (Gold MLI Bus + Solar Wings + Dish).
 */
const SatelliteModel: React.FC<Omit<GadgetTechProps, 'preset'>> = ({ timeSec = 0 }) => {
  const busGeo = useMemo(() => new THREE.BoxGeometry(1.1, 1.1, 1.3), []);
  const wingGeo = useMemo(() => new THREE.BoxGeometry(2.35, 0.04, 0.88), []);
  const dishGeo = useMemo(() => new THREE.CylinderGeometry(0.52, 0.12, 0.24, 18), []);
  const gentleSpin = Math.sin(timeSec * 0.8) * 0.18;

  return (
    <group rotation={[0, gentleSpin, 0]}>
      <HardSurfaceMesh geometry={busGeo} color="#D8A742" surfaceTexture="metal" />
      <HardSurfaceMesh
        geometry={wingGeo}
        color="#1F4D8C"
        position={[1.95, 0, 0]}
        surfaceTexture="grating"
      />
      <HardSurfaceMesh
        geometry={wingGeo}
        color="#1F4D8C"
        position={[-1.95, 0, 0]}
        surfaceTexture="grating"
      />
      <HardSurfaceMesh
        geometry={dishGeo}
        color="#E2E8EE"
        position={[0, 0.72, -0.35]}
        rotation={[0.55, 0, 0]}
        outlineLayer="prop"
      />
    </group>
  );
};

export const GadgetTechFactory: React.FC<GadgetTechProps> = ({ preset, ...rest }) => {
  switch (preset) {
    case 'smartphone':
      return <SmartphoneExplodedModel {...rest} />;
    case 'turbofan-engine':
      return <TurbofanCutawayEngineModel {...rest} />;
    case 'microchip-pcb':
      return <MicrochipPcbModel {...rest} />;
    case 'satellite':
      return <SatelliteModel {...rest} />;
    default:
      return null;
  }
};
