import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import type { LightingProfile } from '../../Core/contracts/lighting';

export interface ProceduralIBLOptions {
  source?: 'procedural-sky' | 'room-environment' | 'custom-hdri';
  pmremResolution?: 128 | 256;
}

const iblCache = new Map<string, THREE.WebGLRenderTarget>();

function computeIBLKey(
  profile: LightingProfile,
  source: string,
  pmremResolution: number
): string {
  return [
    profile.id,
    source,
    pmremResolution,
    profile.keyLight.azimuthDeg.toFixed(1),
    profile.keyLight.elevationDeg.toFixed(1),
    profile.ibl.skyZenith,
    profile.ibl.skyHorizon,
    profile.ibl.groundBounce,
    profile.ibl.studioRoomWeight.toFixed(2),
  ].join('|');
}

function buildSkyScene(profile: LightingProfile): THREE.Scene {
  const skyScene = new THREE.Scene();

  // Gradient hemisphere dome derived strictly from LightingProfile colors
  const domeGeo = new THREE.SphereGeometry(50, 32, 16);
  const domeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uZenith: { value: new THREE.Color(profile.ibl.skyZenith) },
      uHorizon: { value: new THREE.Color(profile.ibl.skyHorizon) },
      uGround: { value: new THREE.Color(profile.ibl.groundBounce) },
      uSunDir: {
        value: sphericalDegToVector3(profile.keyLight.azimuthDeg, profile.keyLight.elevationDeg),
      },
      uSunBoost: { value: Math.max(0.5, profile.keyLight.intensity * 0.45) },
      uStudioBoost: { value: Math.max(0, profile.ibl.studioRoomWeight) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uZenith;
      uniform vec3 uHorizon;
      uniform vec3 uGround;
      uniform vec3 uSunDir;
      uniform float uSunBoost;
      uniform float uStudioBoost;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        vec3 col;
        if (d.y >= 0.0) {
          col = mix(uHorizon * 0.55, uZenith * 0.55, pow(clamp(d.y, 0.0, 1.0), 0.6));
        } else {
          col = mix(uHorizon * 0.35, uGround * 0.28, pow(clamp(-d.y, 0.0, 1.0), 0.5));
        }
        float sunDot = max(dot(d, normalize(uSunDir)), 0.0);
        // Tight HDR sun specular lobe (does not wash out diffuse sky irradiance)
        col += vec3(1.0, 0.92, 0.78) * (pow(sunDot, 360.0) * 9.0 + pow(sunDot, 32.0) * 0.4) * uSunBoost;
        // Soft overhead studio fill lobe when studioRoomWeight > 0
        float overhead = smoothstep(0.45, 0.95, d.y);
        col += vec3(0.88, 0.91, 0.96) * overhead * uStudioBoost * 0.35;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const domeMesh = new THREE.Mesh(domeGeo, domeMat);
  skyScene.add(domeMesh);

  // Add subtle Preetham Sky scatter layer for exterior daylight/golden-hour profiles
  if (profile.keyLight.elevationDeg > 2 && profile.ibl.studioRoomWeight < 0.35) {
    const preetham = new Sky();
    preetham.scale.setScalar(40);
    const u = preetham.material.uniforms;
    u.turbidity.value = profile.atmosphere.fogDensity > 0.018 ? 6.5 : 3.2;
    u.rayleigh.value = profile.keyLight.elevationDeg < 22 ? 2.4 : 1.4;
    u.mieCoefficient.value = 0.005;
    u.mieDirectionalG.value = 0.82;
    u.sunPosition.value.copy(
      sphericalDegToVector3(profile.keyLight.azimuthDeg, profile.keyLight.elevationDeg)
    );
    const mat = preetham.material;
    mat.transparent = true;
    mat.depthWrite = false;
    mat.blending = THREE.AdditiveBlending;
    mat.opacity = 0.035;
    skyScene.add(preetham);
  }

  return skyScene;
}

export function sphericalDegToVector3(azimuthDeg: number, elevationDeg: number): THREE.Vector3 {
  const az = THREE.MathUtils.degToRad(azimuthDeg);
  const el = THREE.MathUtils.degToRad(elevationDeg);
  const cosEl = Math.cos(el);
  return new THREE.Vector3(Math.sin(az) * cosEl, Math.sin(el), Math.cos(az) * cosEl).normalize();
}

/**
 * Deterministic procedural HDR IBL factory using `THREE.PMREMGenerator`.
 * Cached by exact profile + resolution hash so zero `.hdr` network fetches are needed.
 */
export function createProceduralIBL(
  gl: THREE.WebGLRenderer,
  profile: LightingProfile,
  options: ProceduralIBLOptions = {}
): THREE.WebGLRenderTarget {
  const source = options.source ?? 'procedural-sky';
  const pmremResolution = options.pmremResolution ?? 256;
  const key = computeIBLKey(profile, source, pmremResolution);
  const cached = iblCache.get(key);
  if (cached) return cached;

  const pmrem = new THREE.PMREMGenerator(gl);
  pmrem.compileEquirectangularShader();

  let target: THREE.WebGLRenderTarget;
  if (source === 'room-environment') {
    const roomEnv = new RoomEnvironment();
    target = pmrem.fromScene(roomEnv, 0.04, 0.1, 100);
    roomEnv.dispose();
  } else {
    const skyScene = buildSkyScene(profile);
    target = pmrem.fromScene(skyScene, 0.02, 0.1, 120);
    skyScene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) m.dispose();
      }
    });
  }

  pmrem.dispose();
  iblCache.set(key, target);
  return target;
}

export function disposeIBLCache(): number {
  let count = 0;
  for (const rt of iblCache.values()) {
    rt.dispose();
    count++;
  }
  iblCache.clear();
  return count;
}
