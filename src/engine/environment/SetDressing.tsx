import type React from 'react';
import { useEffect, useLayoutEffect, useMemo } from 'react';
import * as THREE from 'three';
import type {
  DepthSilhouetteSpec,
  ReflectiveFloorSpec,
  StageSetDressingSpec,
} from '../../schema/storyboard';
import {
  getStylizedToonMaterial,
  OutlinedCylinder,
  OutlinedRoundedBox,
  useLightingMood,
} from '../core/materials';
import { createRng, range } from '../core/prng';
import { getProceduralSurfaceTexture } from '../core/textures';
import { InteriorRoomKit } from './InteriorRoomKit';

let cachedFlatFloorGeo: THREE.PlaneGeometry | null = null;
function getFlatFloorGeo(): THREE.PlaneGeometry {
  if (!cachedFlatFloorGeo) {
    cachedFlatFloorGeo = new THREE.PlaneGeometry(60, 60);
    cachedFlatFloorGeo.rotateX(-Math.PI / 2);
  }
  return cachedFlatFloorGeo;
}

/**
 * Clean Concrete Industrial Floor or Editorial Bright Studio Floor
 * so modern/documentary/pastel stories aren't limited to desert sand.
 */
export const StylizedFlatFloor: React.FC<{
  kind: 'industrial-floor' | 'clean-studio';
  groundColor?: string;
}> = ({ kind, groundColor }) => {
  const mood = useLightingMood();
  const geo = useMemo(() => getFlatFloorGeo(), []);
  const color =
    groundColor ?? (kind === 'industrial-floor' ? '#58626B' : '#DCE2E8');

  const mat = useMemo(
    () =>
      getStylizedToonMaterial({
        color,
        surfaceTexture: kind === 'industrial-floor' ? 'concrete' : 'none',
        textureRepeat: [12, 12],
        mood,
        rimIntensityScale: 0.12,
      }),
    [color, kind, mood]
  );

  return <mesh geometry={geo} material={mat} receiveShadow />;
};

function buildDepthSilhouetteGeometry(
  kind: DepthSilhouetteSpec['kind'],
  layerIdx: number,
  width: number,
  baseHeight: number
): THREE.ShapeGeometry {
  const shape = new THREE.Shape();
  const halfW = width * 0.5;
  const seed =
    (kind === 'alpine-peaks'
      ? 3101
      : kind === 'mountain-ridges'
        ? 4201
        : kind === 'city-skyline'
          ? 5301
          : 6401) +
    layerIdx * 197;
  const rng = createRng(seed);

  shape.moveTo(-halfW, -1.5);

  if (kind === 'city-skyline') {
    let x = -halfW;
    shape.lineTo(x, baseHeight * 0.35);
    while (x < halfW) {
      const bWidth = range(rng, 1.1, 2.8);
      const nextX = Math.min(halfW, x + bWidth);
      const h = baseHeight * range(rng, 0.38, 1.18);
      shape.lineTo(x, h);
      if (rng() > 0.72 && nextX - x > 1.3) {
        const mid = (x + nextX) * 0.5;
        shape.lineTo(mid - 0.16, h);
        shape.lineTo(mid, h + baseHeight * 0.24);
        shape.lineTo(mid + 0.16, h);
      }
      shape.lineTo(nextX, h);
      const gap = range(rng, 0.15, 0.55);
      x = nextX + gap;
      if (x < halfW) {
        const alleyH = baseHeight * range(rng, 0.18, 0.42);
        shape.lineTo(nextX, alleyH);
        shape.lineTo(x, alleyH);
      }
    }
  } else {
    const steps = kind === 'alpine-peaks' ? 28 : kind === 'mountain-ridges' ? 24 : 26;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const x = -halfW + t * width;
      let y = baseHeight * 0.42;

      if (kind === 'alpine-peaks') {
        const ridgeWave = Math.abs(Math.sin(t * Math.PI * (3.2 + layerIdx * 0.7) + layerIdx * 1.4));
        const secondary = Math.abs(Math.sin(t * Math.PI * 7.5 + layerIdx * 2.1)) * 0.42;
        const jitter = (rng() - 0.5) * 0.22;
        const peakEnvelope = 0.72 + Math.sin(t * Math.PI) * 0.45;
        y = baseHeight * Math.max(0.24, (0.35 + (1 - ridgeWave) * 0.65 + secondary + jitter) * peakEnvelope);
      } else if (kind === 'mountain-ridges') {
        const wave1 = Math.sin(t * Math.PI * (2.6 + layerIdx * 0.5) + layerIdx * 1.3) * 0.34;
        const wave2 = Math.cos(t * Math.PI * 5.8 + layerIdx * 2.2) * 0.16;
        const jitter = (rng() - 0.5) * 0.1;
        y = baseHeight * (0.62 + wave1 + wave2 + jitter);
      } else {
        // desert-dunes: sweeping asymmetrical smooth dune crests
        const dune1 = Math.sin(t * Math.PI * (2.1 + layerIdx * 0.45) + layerIdx * 1.7);
        const dune2 = Math.sin(t * Math.PI * 4.2 + layerIdx * 0.9) * 0.24;
        y = baseHeight * (0.48 + (dune1 * 0.28 + dune2 * 0.16) + 0.14);
      }

      shape.lineTo(x, y);
    }
  }

  shape.lineTo(halfW, -1.5);
  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}

/**
 * Firewatch-style Depth Silhouette Backdrop (v3.5):
 * Renders 2–4 layered mountain ridges, alpine peaks, desert dunes, or urban skylines
 * tinted progressively toward `mood.fogColor` with zero outlines (`outlineLayer="none"`)
 * for rich vertical 9:16 atmospheric depth.
 */
export const DepthSilhouetteBackdrop: React.FC<{
  spec: DepthSilhouetteSpec;
}> = ({ spec }) => {
  const mood = useLightingMood();
  const layerCount = Math.max(2, Math.min(4, spec.layers ?? 3));
  const startZ = spec.z ?? -14;

  const layers = useMemo(() => {
    const baseCol = new THREE.Color(spec.baseColor ?? mood.shadowTint);
    const fogCol = new THREE.Color(mood.fogColor);

    return Array.from({ length: layerCount }, (_, idx) => {
      const t = layerCount > 1 ? idx / (layerCount - 1) : 0;
      const z = startZ - idx * 6.5;
      const width = 36 + idx * 12;
      const baseHeight = 4.6 + idx * 2.55;
      const geo = buildDepthSilhouetteGeometry(spec.kind, idx, width, baseHeight);
      const layerColor = baseCol.clone().lerp(fogCol, 0.24 + t * 0.62);
      const mat = new THREE.MeshBasicMaterial({
        color: layerColor,
        fog: false,
        depthWrite: true,
        side: THREE.DoubleSide,
      });
      return { idx, z, geo, mat };
    });
  }, [spec.kind, spec.baseColor, layerCount, startZ, mood.shadowTint, mood.fogColor]);

  useEffect(() => {
    return () => {
      for (const layer of layers) {
        layer.geo.dispose();
        layer.mat.dispose();
      }
    };
  }, [layers]);

  return (
    <group>
      {layers.map((layer) => (
        <mesh
          key={layer.idx}
          geometry={layer.geo}
          material={layer.mat}
          position={[0, -0.05, layer.z]}
          renderOrder={-5 + layer.idx}
        />
      ))}
    </group>
  );
};

/**
 * Stylized Cel-Shaded Reflective Floor Overlay (v3.5):
 * Lightweight single-pass Fresnel horizon reflection + procedural puddle/ice/marble sheen
 * (zero multi-pass WebGL render targets so Remotion rendering stays blazing fast).
 */
export const StylizedReflectiveFloor: React.FC<{
  spec: ReflectiveFloorSpec;
  timeSec: number;
}> = ({ spec, timeSec }) => {
  const mood = useLightingMood();
  const kind = spec.kind ?? 'wet-stone';
  const width = spec.width ?? 20;
  const depth = spec.depth ?? 20;
  const pos = spec.position ?? [0, 0.014, 0];
  const sheenOpacity =
    spec.sheenOpacity ?? (kind === 'ice-sheen' ? 0.68 : kind === 'polished-marble' ? 0.56 : 0.62);

  const surfaceMap = useMemo(() => {
    if (kind === 'wet-stone') {
      return getProceduralSurfaceTexture('wet-paving', Math.max(2, width / 3.5), Math.max(2, depth / 3.5));
    }
    if (kind === 'ice-sheen') {
      return getProceduralSurfaceTexture('snow-ice', Math.max(2, width / 4), Math.max(2, depth / 4));
    }
    return null;
  }, [kind, width, depth]);

  const material = useMemo(() => {
    const baseTintHex =
      kind === 'ice-sheen'
        ? '#C2DCF0'
        : kind === 'polished-marble'
          ? '#D6D9DF'
          : '#384658';
    const kindCode = kind === 'ice-sheen' ? 1.0 : kind === 'polished-marble' ? 2.0 : 0.0;

    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      uniforms: {
        uBaseColor: { value: new THREE.Color(baseTintHex) },
        uReflectColor: { value: new THREE.Color(mood.fogColor) },
        uRimColor: { value: new THREE.Color(mood.rimColor) },
        uOpacity: { value: sheenOpacity },
        uKind: { value: kindCode },
        uTime: { value: 0 },
        uMap: { value: surfaceMap },
        uHasMap: { value: surfaceMap ? 1.0 : 0.0 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vWorldPos;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uBaseColor;
        uniform vec3 uReflectColor;
        uniform vec3 uRimColor;
        uniform float uOpacity;
        uniform float uKind;
        uniform float uTime;
        uniform sampler2D uMap;
        uniform float uHasMap;
        varying vec2 vUv;
        varying vec3 vWorldPos;

        float hash21(vec2 p) {
          p = fract(p * vec2(127.1, 311.7));
          p += dot(p, p + 34.5);
          return fract(p.x * p.y);
        }

        float vnoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
            mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }

        void main() {
          // Flat up normal in view space approximation via world grazing angle
          vec3 camDir = normalize(cameraPosition - vWorldPos);
          float ndotv = clamp(camDir.y, 0.0, 1.0);
          float fresnel = pow(1.0 - ndotv, 2.2);

          vec2 xz = vWorldPos.xz;
          float n1 = vnoise(xz * 0.55);
          float n2 = vnoise(xz * 1.45 + vec2(2.3, -1.7));
          float field = n1 * 0.65 + n2 * 0.35;

          float sheenMask = 0.5;
          float specBand = 0.0;
          if (uKind < 0.5) {
            // wet-stone: distinct stylized puddles with subtle animated shimmer
            float ripple = sin(xz.x * 3.8 + uTime * 2.2) * cos(xz.y * 3.4 - uTime * 1.7) * 0.04;
            sheenMask = smoothstep(0.42, 0.58, field + ripple);
            specBand = smoothstep(0.62, 0.72, field + fresnel * 0.48);
          } else if (uKind < 1.5) {
            // ice-sheen: crisp faceted glacial sheen bands
            float facet = vnoise(xz * 2.6);
            sheenMask = smoothstep(0.28, 0.56, field * 0.7 + facet * 0.3);
            specBand = smoothstep(0.58, 0.68, facet * 0.55 + fresnel * 0.65);
          } else {
            // polished-marble: broad architectural sheen + subtle diagonal vein glints
            float vein = abs(sin((xz.x + xz.y * 0.65) * 1.1 + n1 * 3.2));
            sheenMask = 0.45 + (1.0 - smoothstep(0.0, 0.28, vein)) * 0.35;
            specBand = smoothstep(0.54, 0.7, fresnel * 0.85 + (1.0 - vein) * 0.25);
          }

          vec3 baseCol = uBaseColor;
          if (uHasMap > 0.5) {
            vec3 texCol = texture2D(uMap, vUv * 4.0).rgb;
            baseCol *= mix(vec3(1.0), texCol, 0.65);
          }

          vec3 col = mix(baseCol, uReflectColor, clamp(fresnel * 0.72 + sheenMask * 0.24, 0.0, 0.88));
          col += uRimColor * specBand * 0.42;

          // Radial edge feather so the reflective patch blends seamlessly into surrounding terrain
          vec2 edgeUv = abs(vUv * 2.0 - 1.0);
          float edgeFade = 1.0 - smoothstep(0.76, 1.0, max(edgeUv.x, edgeUv.y));
          float alpha = uOpacity * (0.28 + sheenMask * 0.52 + fresnel * 0.28) * edgeFade;

          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
        }
      `,
    });
  }, [kind, mood.fogColor, mood.rimColor, sheenOpacity, surfaceMap]);

  useLayoutEffect(() => {
    material.uniforms.uTime.value = timeSec;
  }, [material, timeSec]);

  useEffect(() => {
    return () => {
      material.dispose();
    };
  }, [material]);

  return (
    <mesh
      position={pos}
      rotation={[-Math.PI / 2, 0, 0]}
      material={material}
      renderOrder={2}
    >
      <planeGeometry args={[width, depth]} />
    </mesh>
  );
};

/**
 * 3-Layer Set Dressing System:
 * 1) Background: Modular concrete/stone wall panels with vertical seams, vents, conduits, fusebox
 * 2) Midground: Floor grating walkway & optional semi-transparent water surface with deterministic ripples
 * 3) Foreground: Subtle dark silhouette pipes framing the left/right edges
 */
export const StageSetDressing: React.FC<{
  spec: StageSetDressingSpec;
  timeSec: number;
}> = ({ spec, timeSec }) => {
  const mood = useLightingMood();

  const waterMat = useMemo(() => {
    const col = spec.waterSurface?.color ?? '#2D6073';
    return new THREE.MeshToonMaterial({
      color: col,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    });
  }, [spec.waterSurface?.color]);

  const wall = spec.wallBackdrop;
  const grating = spec.floorGrating;
  const water = spec.waterSurface;
  const fg = spec.foregroundPipes;
  const interior = spec.interiorRoom;
  const silhouettes = spec.depthSilhouettes;
  const reflective = spec.reflectiveFloor;

  return (
    <group>
      {/* v3.5 FIREWATCH-STYLE DEPTH SILHOUETTE BACKDROP */}
      {silhouettes ? <DepthSilhouetteBackdrop spec={silhouettes} /> : null}

      {/* v3.5 STYLIZED CEL-SHADED REFLECTIVE FLOOR SHEEN OVERLAY */}
      {reflective ? <StylizedReflectiveFloor spec={reflective} timeSec={timeSec} /> : null}

      {/* v3.4 MODULAR INTERIOR DOCUMENTARY ROOM */}
      {interior ? <InteriorRoomKit spec={interior} /> : null}

      {/* LAYER 1 — BACKGROUND MODULAR ARCHITECTURAL WALL */}
      {wall ? (
        <group position={wall.position}>
          {/* Main precast concrete wall slab (zero/thin outline per Sable hierarchy) */}
          <OutlinedRoundedBox
            args={[wall.width ?? 14, wall.height ?? 5.6, 0.35]}
            radius={0.03}
            color={wall.wallColor ?? '#6E7985'}
            surfaceTexture="concrete"
            textureRepeat={[5, 2]}
            position={[0, (wall.height ?? 5.6) * 0.5, 0]}
            outlineLayer="none"
          />

          {/* Horizontal accent dado stripe */}
          <OutlinedRoundedBox
            args={[wall.width ?? 14, 0.16, 0.38]}
            radius={0.01}
            color={wall.accentColor ?? '#C77A38'}
            position={[0, 1.35, 0.02]}
            outlineLayer="none"
          />

          {/* Vertical architectural pilasters / seams */}
          {[-4.2, -1.4, 1.4, 4.2].map((px) => (
            <OutlinedRoundedBox
              key={px}
              args={[0.24, wall.height ?? 5.6, 0.44]}
              radius={0.02}
              color="#55606B"
              surfaceTexture="concrete"
              position={[px, (wall.height ?? 5.6) * 0.5, 0.06]}
              outlineLayer="environment"
              outlineThickness={0.012}
            />
          ))}

          {/* Upper horizontal utility conduit pipes */}
          <OutlinedCylinder
            args={[0.055, 0.055, wall.width ?? 14, 12]}
            color="#3B4550"
            surfaceTexture="metal"
            position={[0, 3.65, 0.25]}
            rotation={[0, 0, Math.PI / 2]}
            outlineLayer="environment"
            outlineThickness={0.01}
          />
          <OutlinedCylinder
            args={[0.038, 0.038, wall.width ?? 14, 12]}
            color="#7B4834"
            surfaceTexture="rust-metal"
            position={[0, 3.42, 0.23]}
            rotation={[0, 0, Math.PI / 2]}
            outlineLayer="environment"
            outlineThickness={0.009}
          />

          {/* Louvered ventilation grille */}
          {wall.withVents !== false ? (
            <group position={[-2.8, 2.55, 0.22]}>
              <OutlinedRoundedBox args={[1.15, 0.68, 0.08]} radius={0.015} color="#343D46" surfaceTexture="metal" outlineLayer="environment" outlineThickness={0.01} />
              {[-0.18, -0.06, 0.06, 0.18].map((ly, i) => (
                <OutlinedRoundedBox key={i} args={[0.98, 0.045, 0.09]} radius={0.005} color="#1E252C" position={[0, ly, 0.02]} rotation={[0.35, 0, 0]} outlineLayer="none" />
              ))}
            </group>
          ) : null}

          {/* Wall-mounted electrical fusebox + warning badge */}
          {wall.withFuseBox !== false ? (
            <group position={[2.8, 1.92, 0.26]}>
              <OutlinedRoundedBox args={[0.72, 0.92, 0.22]} radius={0.02} color="#4A5560" surfaceTexture="metal" outlineLayer="prop" outlineThickness={0.011} />
              <OutlinedRoundedBox args={[0.24, 0.18, 0.02]} radius={0.005} color="#E6AE3C" position={[0, 0.16, 0.115]} outlineLayer="none" />
              <OutlinedRoundedBox args={[0.05, 0.18, 0.04]} radius={0.008} color="#232A30" position={[0.26, 0, 0.12]} outlineLayer="none" />
            </group>
          ) : null}
        </group>
      ) : null}

      {/* LAYER 2A — MIDGROUND FLOOR GRATING DECK */}
      {grating ? (
        <group position={grating.position}>
          <OutlinedRoundedBox
            args={[grating.width ?? 6.4, 0.08, grating.depth ?? 2.6]}
            radius={0.012}
            color="#68737E"
            surfaceTexture="grating"
            textureRepeat={[4, 2]}
            position={[0, 0.04, 0]}
            outlineLayer="environment"
            outlineThickness={0.011}
          />
          <OutlinedRoundedBox
            args={[grating.width ?? 6.4, 0.09, 0.12]}
            radius={0.01}
            color="#36404A"
            position={[0, 0.05, (grating.depth ?? 2.6) * 0.5]}
            outlineLayer="none"
          />
        </group>
      ) : null}

      {/* LAYER 2B — MIDGROUND SEMI-TRANSPARENT WATER SURFACE + DETERMINISTIC RIPPLES */}
      {water ? (
        <group position={water.position}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} material={waterMat} receiveShadow>
            <planeGeometry args={[water.width ?? 12, water.depth ?? 8]} />
          </mesh>
          {[0, 1, 2].map((i) => {
            const prog = (timeSec * 0.55 + i / 3) % 1;
            const rInner = 0.18 + prog * 1.65;
            const opacity = Math.sin(prog * Math.PI) * 0.36;
            return (
              <mesh
                key={i}
                position={[water.rippleCenter?.[0] ?? 0, 0.012, water.rippleCenter?.[1] ?? 0]}
                rotation={[-Math.PI / 2, 0, 0]}
              >
                <ringGeometry args={[rInner, rInner + 0.05, 32]} />
                <meshBasicMaterial
                  color={mood.rimColor}
                  transparent
                  opacity={opacity}
                  depthWrite={false}
                />
              </mesh>
            );
          })}
        </group>
      ) : null}

      {/* LAYER 3 — OPTIONAL FOREGROUND FRAMING PIPES */}
      {fg ? (
        <group>
          {fg.leftX !== undefined ? (
            <group position={[fg.leftX, 0, fg.z ?? 2.6]}>
              <OutlinedCylinder args={[0.09, 0.09, 4.4, 16]} color={fg.color ?? '#222A32'} position={[0, 2.2, 0]} outlineLayer="none" />
              <OutlinedCylinder args={[0.14, 0.14, 0.07, 16]} color="#192027" position={[0, 1.5, 0]} outlineLayer="none" />
            </group>
          ) : null}
          {fg.rightX !== undefined ? (
            <group position={[fg.rightX, 0, fg.z ?? 2.6]}>
              <OutlinedCylinder args={[0.09, 0.09, 4.4, 16]} color={fg.color ?? '#222A32'} position={[0, 2.2, 0]} outlineLayer="none" />
              <OutlinedCylinder args={[0.14, 0.14, 0.07, 16]} color="#192027" position={[0, 2.1, 0]} outlineLayer="none" />
            </group>
          ) : null}
        </group>
      ) : null}
    </group>
  );
};
