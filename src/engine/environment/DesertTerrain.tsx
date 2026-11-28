import type React from 'react';
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import {
  ContactShadowDisc,
  getCachedRoundedBoxGeometry,
  getStylizedToonMaterial,
  OutlinedRoundedBox,
  useLightingMood,
} from '../core/materials';
import { createRng, fbm2D, range, smoothstepRange } from '../core/prng';

let cachedDesertTerrainGeo: THREE.PlaneGeometry | null = null;
let cachedClearingGeo: THREE.CircleGeometry | null = null;

function getDisplacedDesertGeometry(): THREE.PlaneGeometry {
  if (cachedDesertTerrainGeo) return cachedDesertTerrainGeo;

  const geo = new THREE.PlaneGeometry(88, 88, 58, 58);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const dist = Math.hypot(x, z);

    const duneBlend = smoothstepRange(5.8, 15.5, dist);
    const macroDune = fbm2D(x * 0.065, z * 0.065, 3, 7309) * 2.15;
    const ripple = Math.sin(x * 0.35 + z * 0.22) * 0.14;
    const backSlope = z < -10 ? smoothstepRange(-10, -34, z) * 3.8 : 0;

    const y = (macroDune + ripple) * duneBlend + backSlope * duneBlend;
    pos.setY(i, Math.max(-0.15, y));
  }

  geo.computeVertexNormals();
  cachedDesertTerrainGeo = geo;
  return geo;
}

function getClearingGeometry(): THREE.CircleGeometry {
  if (!cachedClearingGeo) {
    cachedClearingGeo = new THREE.CircleGeometry(6.4, 28);
  }
  return cachedClearingGeo;
}

/**
 * InstancedMesh desert scrub tufts (28 blades in 1 single draw call instead of 56 draw calls!).
 */
const InstancedScrubTufts: React.FC = () => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const mood = useLightingMood();
  const geo = useMemo(() => getCachedRoundedBoxGeometry(0.14, 0.28, 0.14, 2, 0.045), []);
  const mat = useMemo(
    () =>
      getStylizedToonMaterial({
        color: '#575236',
        mood,
        rimIntensityScale: 0.3,
      }),
    [mood]
  );

  const transforms = useMemo(() => {
    const rng = createRng(8842);
    const dummy = new THREE.Object3D();
    const matrices: THREE.Matrix4[] = [];
    for (let i = 0; i < 14; i++) {
      const angle = range(rng, 0, Math.PI * 2);
      const r = range(rng, 5.2, 9.8);
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      const rot = range(rng, 0, Math.PI);
      const sc = range(rng, 0.72, 1.25);

      dummy.position.set(x, 0.12, z);
      dummy.rotation.set(0.24, rot, 0.18);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      matrices.push(dummy.matrix.clone());

      dummy.position.set(x + 0.1 * sc, 0.1, z + 0.06 * sc);
      dummy.rotation.set(-0.2, rot + 0.5, -0.24);
      dummy.scale.set(sc * 0.85, sc * 0.85, sc * 0.85);
      dummy.updateMatrix();
      matrices.push(dummy.matrix.clone());
    }
    return matrices;
  }, []);

  useLayoutEffect(() => {
    const inst = meshRef.current;
    if (!inst) return;
    for (let i = 0; i < transforms.length; i++) {
      inst.setMatrixAt(i, transforms[i]);
    }
    inst.instanceMatrix.needsUpdate = true;
  }, [transforms]);

  return (
    <instancedMesh
      ref={meshRef}
      args={[geo, mat, transforms.length]}
      castShadow
      receiveShadow
      frustumCulled={false}
    />
  );
};

/**
 * Modular Desert Camp Terrain & Multi-Tiered Sandstone Mesas v3
 * Uses Sable outline weight hierarchy (`outlineLayer="environment"` / `'none'`) and InstancedMesh scrub.
 */
export const DesertCampTerrain: React.FC<{
  groundColor?: string;
  ridgeColor?: string;
}> = ({ groundColor = '#9A744F', ridgeColor = '#664732' }) => {
  const mood = useLightingMood();

  const terrainGeo = useMemo(() => getDisplacedDesertGeometry(), []);
  const clearingGeo = useMemo(() => getClearingGeometry(), []);

  const groundMat = useMemo(
    () =>
      getStylizedToonMaterial({
        color: groundColor,
        surfaceTexture: 'sand',
        textureRepeat: [12, 12],
        mood,
        rimIntensityScale: 0.2,
      }),
    [groundColor, mood]
  );

  const clearingMat = useMemo(
    () =>
      getStylizedToonMaterial({
        color: '#886342',
        surfaceTexture: 'sand',
        textureRepeat: [4, 4],
        mood,
        rimIntensityScale: 0.15,
      }),
    [mood]
  );

  return (
    <group>
      <mesh geometry={terrainGeo} material={groundMat} receiveShadow />

      <mesh
        geometry={clearingGeo}
        material={clearingMat}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.012, 0]}
        receiveShadow
      />

      {/* Distant sandstone mesas with whisper-thin environment outline hierarchy (Sable/Firewatch depth) */}
      <group position={[-11.5, 0, -15.5]} rotation={[0, 0.28, 0]}>
        <OutlinedRoundedBox args={[14.5, 3.2, 6.2]} radius={0.65} color={ridgeColor} surfaceTexture="stone" textureRepeat={[3, 1]} position={[0, 1.3, 0]} outlineLayer="environment" outlineThickness={0.018} />
        <OutlinedRoundedBox args={[9.4, 2.8, 4.4]} radius={0.55} color="#5B3F2D" surfaceTexture="stone" textureRepeat={[2, 1]} position={[-1.2, 3.6, -0.4]} outlineLayer="none" />
      </group>

      <group position={[3.2, 0, -18.5]} rotation={[0, -0.14, 0]}>
        <OutlinedRoundedBox args={[16.5, 3.8, 6.6]} radius={0.75} color="#583C2B" surfaceTexture="stone" textureRepeat={[3, 1]} position={[0, 1.6, 0]} outlineLayer="environment" outlineThickness={0.018} />
        <OutlinedRoundedBox args={[11.2, 3.2, 4.6]} radius={0.6} color="#4D3527" surfaceTexture="stone" textureRepeat={[2, 1]} position={[1.4, 4.4, -0.5]} outlineLayer="none" />
        <OutlinedRoundedBox args={[5.8, 1.9, 3.2]} radius={0.45} color="#664631" surfaceTexture="stone" position={[-3.2, 4.1, 0.6]} outlineLayer="none" />
      </group>

      <group position={[14.2, 0, -13.2]} rotation={[0, -0.45, 0]}>
        <OutlinedRoundedBox args={[13.8, 3.4, 5.6]} radius={0.65} color={ridgeColor} surfaceTexture="stone" textureRepeat={[3, 1]} position={[0, 1.4, 0]} outlineLayer="environment" outlineThickness={0.018} />
        <OutlinedRoundedBox args={[7.8, 2.5, 3.8]} radius={0.5} color="#553A29" surfaceTexture="stone" position={[1.2, 3.7, -0.3]} outlineLayer="none" />
      </group>

      {/* Midground flanking outcrops */}
      <OutlinedRoundedBox args={[9.5, 2.1, 4.0]} radius={0.48} color="#745136" surfaceTexture="stone" textureRepeat={[2, 1]} position={[-12.2, 0.85, -4.2]} rotation={[0, 0.65, 0]} outlineLayer="environment" outlineThickness={0.018} />
      <OutlinedRoundedBox args={[8.8, 1.95, 3.8]} radius={0.45} color="#704D33" surfaceTexture="stone" textureRepeat={[2, 1]} position={[13.0, 0.78, -2.2]} rotation={[0, -0.5, 0]} outlineLayer="environment" outlineThickness={0.018} />

      {/* Ground boulders */}
      <group position={[-5.2, 0, 3.6]} rotation={[0, 0.5, 0]}>
        <ContactShadowDisc position={[0, 0.02, 0]} radiusX={0.95} radiusZ={0.78} opacity={0.48} />
        <OutlinedRoundedBox args={[1.4, 0.68, 1.1]} radius={0.22} color="#644B3B" surfaceTexture="stone" position={[0, 0.28, 0]} outlineLayer="prop" outlineThickness={0.014} />
        <OutlinedRoundedBox args={[0.72, 0.42, 0.68]} radius={0.16} color="#574133" surfaceTexture="stone" position={[0.45, 0.18, 0.32]} rotation={[0, 0.4, 0]} outlineLayer="prop" outlineThickness={0.013} />
      </group>
      <group position={[5.6, 0, 3.2]} rotation={[0, -0.7, 0]}>
        <ContactShadowDisc position={[0, 0.02, 0]} radiusX={0.68} radiusZ={0.62} opacity={0.45} />
        <OutlinedRoundedBox args={[0.92, 0.5, 0.85]} radius={0.18} color="#584234" surfaceTexture="stone" position={[0, 0.22, 0]} outlineLayer="prop" outlineThickness={0.013} />
      </group>
      <group position={[4.5, 0, -6.5]} rotation={[0, 0.3, 0]}>
        <OutlinedRoundedBox args={[1.2, 0.58, 0.95]} radius={0.2} color="#614737" surfaceTexture="stone" position={[0, 0.24, 0]} outlineLayer="environment" outlineThickness={0.014} />
      </group>

      <InstancedScrubTufts />
    </group>
  );
};
