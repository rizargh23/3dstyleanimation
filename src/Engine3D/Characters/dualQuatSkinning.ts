import * as THREE from 'three';
import type { ShaderPatchHook } from '../Core/contracts/shaderPatchPipeline';

export interface DualQuatBuffers {
  real: Float32Array;
  dual: Float32Array;
}

/**
 * Pure CPU packer converting a `THREE.Skeleton` into normalized dual-quaternion arrays
 * (`real` = `vec4(x,y,z,w)`, `dual` = `vec4(dx,dy,dz,dw)`) for volume-preserving DQS (`R-CHR-08`).
 */
export function computeBoneDualQuats(skeleton: THREE.Skeleton): DualQuatBuffers {
  const n = skeleton.bones.length;
  const real = new Float32Array(n * 4);
  const dual = new Float32Array(n * 4);
  const mat = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scale = new THREE.Vector3();

  for (let i = 0; i < n; i++) {
    mat.multiplyMatrices(skeleton.bones[i].matrixWorld, skeleton.boneInverses[i]);
    mat.decompose(pos, quat, scale);
    quat.normalize();

    const o = i * 4;
    real[o] = quat.x;
    real[o + 1] = quat.y;
    real[o + 2] = quat.z;
    real[o + 3] = quat.w;

    // Dual part: 0.5 * (t, 0) * q_real
    dual[o] = 0.5 * (pos.x * quat.w + pos.y * quat.z - pos.z * quat.y);
    dual[o + 1] = 0.5 * (-pos.x * quat.z + pos.y * quat.w + pos.z * quat.x);
    dual[o + 2] = 0.5 * (pos.x * quat.y - pos.y * quat.x + pos.z * quat.w);
    dual[o + 3] = -0.5 * (pos.x * quat.x + pos.y * quat.y + pos.z * quat.z);
  }

  return { real, dual };
}

/**
 * Opt-in Dual Quaternion Skinning `ShaderPatchHook` registered via `shaderPatchPipeline` (`DL-22`).
 * Preserves elbow/shoulder/wrist cross-section volume on high/ultra hero LOD0 characters.
 */
export function createDualQuatSkinningPatchHook(
  maxBones = 73,
  initialBuffers?: DualQuatBuffers
): ShaderPatchHook {
  const realInit = initialBuffers?.real ?? new Float32Array(maxBones * 4);
  const dualInit = initialBuffers?.dual ?? new Float32Array(maxBones * 4);

  return {
    id: 'dqs',
    order: 20,
    cacheKey: `dqs_${maxBones}`,
    apply: (shader) => {
      shader.uniforms.uDqReal = { value: realInit };
      shader.uniforms.uDqDual = { value: dualInit };

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <skinning_pars_vertex>',
          /* glsl */ `
          #include <skinning_pars_vertex>
          uniform vec4 uDqReal[${maxBones}];
          uniform vec4 uDqDual[${maxBones}];
          vec3 dqRotate(vec4 q, vec3 v) {
            return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v);
          }
          `
        )
        .replace(
          '#include <skinning_vertex>',
          /* glsl */ `
          #ifdef USE_SKINNING
            vec4 qr0 = uDqReal[int(skinIndex.x)];
            vec4 qr1 = uDqReal[int(skinIndex.y)];
            vec4 qr2 = uDqReal[int(skinIndex.z)];
            vec4 qr3 = uDqReal[int(skinIndex.w)];
            // Antipodal hemisphere sign check ensures shortest-path blending
            float s1 = dot(qr0, qr1) < 0.0 ? -1.0 : 1.0;
            float s2 = dot(qr0, qr2) < 0.0 ? -1.0 : 1.0;
            float s3 = dot(qr0, qr3) < 0.0 ? -1.0 : 1.0;
            vec4 bR = qr0 * skinWeight.x + qr1 * (skinWeight.y * s1) + qr2 * (skinWeight.z * s2) + qr3 * (skinWeight.w * s3);
            vec4 bD = uDqDual[int(skinIndex.x)] * skinWeight.x
                    + uDqDual[int(skinIndex.y)] * (skinWeight.y * s1)
                    + uDqDual[int(skinIndex.z)] * (skinWeight.z * s2)
                    + uDqDual[int(skinIndex.w)] * (skinWeight.w * s3);
            float invLen = 1.0 / max(1e-6, length(bR));
            bR *= invLen;
            bD *= invLen;
            vec3 dqsTrans = 2.0 * (bR.w * bD.xyz - bD.w * bR.xyz + cross(bR.xyz, bD.xyz));
            vec3 dqsPos = dqRotate(bR, transformed) + dqsTrans;
            transformed = dqsPos;
          #endif
          `
        );
    },
  };
}
