import { ThreeCanvas } from '@remotion/three';
import type React from 'react';
import { useEffect, useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import * as THREE from 'three';
import {
  createPresetMaterialProfile,
  createV6Material,
} from '../../ArtDirection/materials/materialFactory';
import { computeVertexCurvatureAttribute } from '../../ArtDirection/materials/pennerSkinSss';
import { V6LightingRig } from '../../ArtDirection/pipeline/renderPipeline';
import { resolveStyleProfile } from '../../ArtDirection/styleProfiles';
import type { MaterialCategory, MaterialWeatheringSpec } from '../../Core/contracts/materialProfile';

interface LabSwatchDef {
  label: string;
  sublabel: string;
  category: MaterialCategory;
  color: string;
  x: number;
  y: number;
  z: number;
  weathering?: MaterialWeatheringSpec;
  repeat?: [number, number];
  regionalSkinTint?: boolean;
}

const LAB_SWATCHES: LabSwatchDef[] = [
  { label: 'Skin', sublabel: 'Penner SSS LUT · Pores', category: 'skin', color: '#D49B7A', x: -3.2, y: 1.85, z: -0.6, repeat: [2, 2], regionalSkinTint: true },
  { label: 'Hair', sublabel: 'Kajiya-Kay Dual-Lobe', category: 'hair', color: '#3E2A1E', x: -1.6, y: 1.85, z: -0.6, repeat: [3, 2] },
  { label: 'Fabric', sublabel: 'Charlie Sheen · Weave', category: 'cloth', color: '#7D2C2B', x: 0.0, y: 1.85, z: -0.6, repeat: [3, 3] },
  { label: 'Leather', sublabel: 'Pebble · Edge Wear', category: 'leather', color: '#6E4427', x: 1.6, y: 1.85, z: -0.6, weathering: { wearAmount: 0.55, dirtAmount: 0.25, wetness: 0, heightContrast: 0.5 }, repeat: [2, 2] },
  { label: 'Wood', sublabel: 'Grain · Cavity Dirt', category: 'wood', color: '#8A5B36', x: 3.2, y: 1.85, z: -0.6, weathering: { wearAmount: 0.35, dirtAmount: 0.4, wetness: 0, heightContrast: 0.6 }, repeat: [2, 2] },
  { label: 'Stone', sublabel: 'Strata · AO Dirt', category: 'stone', color: '#9A968F', x: -2.4, y: 0.45, z: 0.8, weathering: { wearAmount: 0.45, dirtAmount: 0.5, wetness: 0, heightContrast: 0.6 }, repeat: [2, 2] },
  { label: 'Bronze', sublabel: 'Brushed Metal · Wear', category: 'metal', color: '#C69553', x: -0.8, y: 0.45, z: 0.8, weathering: { wearAmount: 0.6, dirtAmount: 0.2, wetness: 0, heightContrast: 0.5 }, repeat: [2, 2] },
  { label: 'Glass', sublabel: 'Transmission · IOR 1.5', category: 'glass', color: '#E8F4FA', x: 0.8, y: 0.45, z: 0.8 },
  { label: 'Wet Ceramic', sublabel: 'Clearcoat · Wetness', category: 'ceramic', color: '#2F6F7E', x: 2.4, y: 0.45, z: 0.8, weathering: { wearAmount: 0.15, dirtAmount: 0.1, wetness: 0.7, heightContrast: 0.5 }, repeat: [2, 2] },
];

const MaterialSwatchMesh: React.FC<{ swatch: LabSwatchDef }> = ({ swatch }) => {
  const style = useMemo(() => resolveStyleProfile('expressive-cinematic-realism'), []);

  const geometry = useMemo(() => {
    const geo = new THREE.SphereGeometry(0.46, 48, 32);
    // Provide uv2 for AO map compatibility + precomputed vertex curvature attribute
    if (geo.attributes.uv && !geo.attributes.uv2) {
      geo.setAttribute('uv2', geo.attributes.uv.clone());
    }
    computeVertexCurvatureAttribute(geo, 0.3);
    return geo;
  }, []);

  const material = useMemo(() => {
    const profile = createPresetMaterialProfile(swatch.category, swatch.color, {
      id: `lab-${swatch.category}`,
      weathering: swatch.weathering,
      repeat: swatch.repeat,
      seed: 2027,
    });
    return createV6Material(profile, style, {
      textureSize: 256,
      hasVertexCurvature: true,
      regionalSkinTint: swatch.regionalSkinTint,
    });
  }, [swatch, style]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  return (
    <group position={[swatch.x, swatch.y, swatch.z]}>
      <mesh position={[0, -0.52, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.34, 0.38, 0.16, 28]} />
        <meshStandardMaterial color="#24272E" roughness={0.68} metalness={0.18} />
      </mesh>
      {swatch.y > 1.0 ? (
        <mesh position={[0, -1.32, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.075, 0.095, 1.5, 20]} />
          <meshStandardMaterial color="#1C1F25" roughness={0.55} metalness={0.4} />
        </mesh>
      ) : null}
      <mesh geometry={geometry} material={material} castShadow receiveShadow />
    </group>
  );
};

/**
 * Stage 3 Benchmark C — Unified Material Laboratory (`BenchmarkC-WardrobeFabrics`).
 * Showcases 9 calibrated V6 `MaterialProfile` swatches driven through ONE `MeshPhysicalMaterial`
 * + `ShaderPatchPipeline` architecture under `expressive-cinematic-realism`.
 */
export const MaterialLabScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const camX = Math.sin(frame * 0.02) * 0.45;

  return (
    <AbsoluteFill style={{ backgroundColor: '#14171E' }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        gl={{
          antialias: true,
          toneMapping: THREE.AgXToneMapping,
          toneMappingExposure: 1.0,
          powerPreference: 'high-performance',
        }}
        camera={{ fov: 38, position: [camX, 1.55, 7.6], near: 0.1, far: 120 }}
      >
        <V6LightingRig
          lightingProfileId="golden-hour"
          styleProfileId="expressive-cinematic-realism"
          tier="high"
          renderMode="final"
          fogDensityScale={0.14}
        >
          {/* Studio cyclorama base */}
          <mesh position={[0, -0.22, 1.0]} receiveShadow>
            <boxGeometry args={[20, 0.12, 16]} />
            <meshStandardMaterial color="#23262D" roughness={0.78} metalness={0.06} />
          </mesh>
          <mesh position={[0, 2.2, -2.5]} receiveShadow>
            <boxGeometry args={[18, 5.2, 0.3]} />
            <meshStandardMaterial color="#3A3D45" roughness={0.86} metalness={0.0} />
          </mesh>

          {LAB_SWATCHES.map((swatch) => (
            <MaterialSwatchMesh key={swatch.label} swatch={swatch} />
          ))}
        </V6LightingRig>
      </ThreeCanvas>

      <div
        style={{
          position: 'absolute',
          top: 30,
          left: 44,
          color: '#F2F4F7',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          textShadow: '0 2px 10px rgba(0,0,0,0.55)',
        }}
      >
        <div
          style={{
            fontSize: 14,
            letterSpacing: '0.2em',
            textTransform: 'uppercase',
            color: '#E8C082',
          }}
        >
          Engine3D V6 · Stage 3 · Benchmark C — Material Laboratory
        </div>
        <div style={{ fontSize: 28, fontWeight: 700, marginTop: 4 }}>
          Penner SSS · Hair Anisotropy · Charlie Sheen · ORM+Height · Weathering
        </div>
      </div>

      <div
        style={{
          position: 'absolute',
          bottom: 24,
          left: 44,
          right: 44,
          display: 'flex',
          justifyContent: 'space-between',
          color: '#CBD2DD',
          fontSize: 13,
          fontFamily: 'system-ui, -apple-system, sans-serif',
          letterSpacing: '0.06em',
        }}
      >
        {LAB_SWATCHES.map((s) => (
          <div key={s.label} style={{ textAlign: 'center', minWidth: 96 }}>
            <div style={{ fontWeight: 700, color: '#F2F4F7' }}>{s.label}</div>
            <div style={{ fontSize: 11, color: '#9BA5B6' }}>{s.sublabel}</div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
