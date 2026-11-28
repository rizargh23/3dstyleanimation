import React, { useMemo } from 'react';
import * as THREE from 'three';
import {
  CharacterActionType,
  CharacterReference3D,
  FacialExpression,
  FacialSpec,
  HeadgearType,
  PropType,
} from '../schema/storyboard';
import {
  blendPoses,
  computeCharacterPose,
  computeFootSyncedTime,
  computeLookAtAngles,
  layerPoses,
} from './animations';
import {
  ContactShadowDisc,
  getToonGradientMap,
  OUTLINE_DARK_COLOR,
  OutlinedCylinder,
  OutlinedRoundedBox,
} from './materials';

/**
 * Cached 512x512 High-DPI 2D Facial Decal Textures keyed by (spec + blink + mouthState).
 * Supports 8 documentary facial expressions, deterministic blinking, and speaking cadence.
 * STRICTLY never invoked when headMode === 'faceless'.
 */
const facialTextureCache = new Map<string, THREE.CanvasTexture>();

function getFacialDecalTexture(
  spec: FacialSpec,
  isBlinking: boolean,
  mouthState: 0 | 1 | 2
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;

  const key = JSON.stringify({
    v: 2,
    e: spec.expression ?? 'serious',
    ec: spec.eyeColor,
    bc: spec.eyebrowColor,
    m: spec.mustache ?? 'none',
    g: spec.glasses ?? 'none',
    a: Boolean(spec.ageLines),
    bl: isBlinking,
    ms: mouthState,
  });

  const existing = facialTextureCache.get(key);
  if (existing) return existing;

  // High-DPI 512x512 canvas (2x coordinate scale for razor-sharp close-ups on 1080x1920)
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, 512, 512);
  ctx.scale(2, 2);

  const expr: FacialExpression = spec.expression ?? 'serious';
  const eyeColor = spec.eyeColor || '#1C1714';
  const browColor = spec.eyebrowColor || '#241B16';

  // Subtle under-brow documentary shading (gives depth to planar front face)
  ctx.fillStyle = 'rgba(42, 24, 15, 0.10)';
  ctx.beginPath();
  ctx.ellipse(90, 118, 22, 14, 0, 0, Math.PI * 2);
  ctx.ellipse(166, 118, 22, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // --- 1. EYES (with deterministic blink + expression shape) ---
  const leftEyeX = 90;
  const rightEyeX = 166;
  const eyeY = expr === 'surprised' ? 114 : 118;

  if (isBlinking) {
    ctx.strokeStyle = eyeColor;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(leftEyeX - 14, eyeY + 2);
    ctx.quadraticCurveTo(leftEyeX, eyeY + 8, leftEyeX + 14, eyeY + 2);
    ctx.moveTo(rightEyeX - 14, eyeY + 2);
    ctx.quadraticCurveTo(rightEyeX, eyeY + 8, rightEyeX + 14, eyeY + 2);
    ctx.stroke();
  } else {
    const rx = expr === 'surprised' ? 12 : 10;
    const ry =
      expr === 'surprised'
        ? 15
        : expr === 'somber'
          ? 8
          : expr === 'focused' || expr === 'determined'
            ? 9.5
            : 11.5;

    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.ellipse(leftEyeX, eyeY, rx, ry, 0, 0, Math.PI * 2);
    ctx.ellipse(rightEyeX, eyeY, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp catchlight
    ctx.fillStyle = 'rgba(255, 252, 242, 0.88)';
    ctx.beginPath();
    ctx.arc(leftEyeX + 3.5, eyeY - 4, 3, 0, Math.PI * 2);
    ctx.arc(rightEyeX + 3.5, eyeY - 4, 3, 0, Math.PI * 2);
    ctx.fill();

    // Subtle upper eyelid line for serious/somber/focused documentary tone
    if (expr === 'somber' || expr === 'focused' || expr === 'stern') {
      ctx.strokeStyle = '#241914';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(leftEyeX - 14, eyeY - ry + 1);
      ctx.lineTo(leftEyeX + 14, eyeY - ry + (expr === 'stern' ? 4 : 1));
      ctx.moveTo(rightEyeX - 14, eyeY - ry + (expr === 'stern' ? 4 : 1));
      ctx.lineTo(rightEyeX + 14, eyeY - ry + 1);
      ctx.stroke();
    }
  }

  // --- 2. EYEBROWS (8 distinct serious documentary expressions) ---
  ctx.strokeStyle = browColor;
  ctx.lineWidth = expr === 'stern' || expr === 'determined' ? 9 : 7.5;
  ctx.lineCap = 'round';

  let outerY = 92;
  let innerY = 92;
  switch (expr) {
    case 'calm':
      outerY = 91;
      innerY = 89;
      break;
    case 'serious':
      outerY = 93;
      innerY = 95;
      break;
    case 'focused':
      outerY = 94;
      innerY = 100;
      break;
    case 'stern':
      outerY = 88;
      innerY = 103;
      break;
    case 'determined':
      outerY = 90;
      innerY = 102;
      break;
    case 'concerned':
      outerY = 98;
      innerY = 86;
      break;
    case 'somber':
      outerY = 99;
      innerY = 89;
      break;
    case 'surprised':
      outerY = 80;
      innerY = 76;
      break;
  }

  ctx.beginPath();
  ctx.moveTo(68, outerY);
  ctx.quadraticCurveTo(90, (outerY + innerY) * 0.5 - 3, 110, innerY);
  ctx.moveTo(188, outerY);
  ctx.quadraticCurveTo(166, (outerY + innerY) * 0.5 - 3, 146, innerY);
  ctx.stroke();

  // --- 3. SUBTLE NOSE BRIDGE ---
  ctx.strokeStyle = 'rgba(42, 26, 18, 0.36)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(128, 120);
  ctx.lineTo(123, 147);
  ctx.lineTo(133, 149);
  ctx.stroke();

  // --- 4. AGE / FURROW LINES ---
  if (spec.ageLines || expr === 'concerned' || expr === 'stern') {
    ctx.strokeStyle = 'rgba(45, 28, 20, 0.28)';
    ctx.lineWidth = 3;
    if (spec.ageLines) {
      ctx.beginPath();
      ctx.moveTo(86, 68);
      ctx.lineTo(170, 68);
      ctx.moveTo(96, 76);
      ctx.lineTo(160, 76);
      ctx.stroke();
    }
    if (expr === 'stern' || expr === 'concerned' || expr === 'determined') {
      ctx.beginPath();
      ctx.moveTo(122, 92);
      ctx.lineTo(122, 105);
      ctx.moveTo(134, 92);
      ctx.lineTo(134, 105);
      ctx.stroke();
    }
  }

  // --- 5. MOUTH (expression + speaking animation) ---
  ctx.strokeStyle = '#332018';
  ctx.fillStyle = '#3D1E18';
  ctx.lineWidth = 5.5;
  ctx.lineCap = 'round';

  if (mouthState > 0) {
    const openH = mouthState === 2 ? 13 : 7.5;
    const openW = mouthState === 2 ? 20 : 15;
    ctx.beginPath();
    ctx.ellipse(128, 184, openW, openH, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expr === 'surprised') {
    ctx.beginPath();
    ctx.ellipse(128, 185, 13, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expr === 'calm') {
    ctx.beginPath();
    ctx.moveTo(106, 180);
    ctx.quadraticCurveTo(128, 189, 150, 180);
    ctx.stroke();
  } else if (expr === 'concerned' || expr === 'somber') {
    ctx.beginPath();
    ctx.moveTo(106, 188);
    ctx.quadraticCurveTo(128, 178, 150, 188);
    ctx.stroke();
  } else if (expr === 'stern' || expr === 'determined') {
    ctx.beginPath();
    ctx.moveTo(104, 184);
    ctx.quadraticCurveTo(128, 180, 152, 185);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(108, 183);
    ctx.lineTo(148, 183);
    ctx.stroke();
  }

  // --- 6. MUSTACHE ---
  if (spec.mustache && spec.mustache !== 'none') {
    ctx.fillStyle = spec.beardColor || browColor;
    ctx.beginPath();
    if (spec.mustache === 'full') {
      ctx.moveTo(86, 175);
      ctx.quadraticCurveTo(128, 152, 170, 175);
      ctx.quadraticCurveTo(128, 186, 86, 175);
    } else if (spec.mustache === 'handlebar') {
      ctx.moveTo(78, 172);
      ctx.quadraticCurveTo(104, 158, 128, 166);
      ctx.quadraticCurveTo(152, 158, 178, 172);
      ctx.quadraticCurveTo(154, 182, 128, 176);
      ctx.quadraticCurveTo(102, 182, 78, 172);
    } else {
      ctx.roundRect(108, 163, 40, 11, 4);
    }
    ctx.fill();
  }

  // --- 7. 2D GLASSES RIM ON DECAL ---
  if (spec.glasses && spec.glasses !== 'none') {
    ctx.strokeStyle = '#2B241E';
    ctx.lineWidth = 5;
    if (spec.glasses === 'round-wire') {
      ctx.fillStyle = 'rgba(235, 245, 255, 0.14)';
      ctx.beginPath();
      ctx.arc(leftEyeX, eyeY, 27, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rightEyeX, eyeY, 27, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(leftEyeX + 27, eyeY - 2);
      ctx.lineTo(rightEyeX - 27, eyeY - 2);
      ctx.stroke();
    } else if (spec.glasses === 'rectangular') {
      ctx.fillStyle = 'rgba(235, 245, 255, 0.14)';
      ctx.beginPath();
      ctx.roundRect(leftEyeX - 28, eyeY - 19, 56, 38, 6);
      ctx.roundRect(rightEyeX - 28, eyeY - 19, 56, 38, 6);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(leftEyeX + 28, eyeY - 2);
      ctx.lineTo(rightEyeX - 28, eyeY - 2);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  facialTextureCache.set(key, tex);
  return tex;
}

const BeardMesh3D: React.FC<{
  beard?: FacialSpec['beard'];
  color: string;
}> = ({ beard, color }) => {
  if (!beard || beard === 'none') return null;

  if (beard === 'short') {
    return (
      <OutlinedRoundedBox
        args={[0.46, 0.15, 0.14]}
        radius={0.05}
        color={color}
        position={[0, -0.22, 0.2]}
        outlineThickness={0.012}
      />
    );
  }
  if (beard === 'trimmed') {
    return (
      <group>
        <OutlinedRoundedBox
          args={[0.5, 0.22, 0.2]}
          radius={0.06}
          color={color}
          position={[0, -0.22, 0.18]}
          outlineThickness={0.013}
        />
      </group>
    );
  }
  // full historical scholar/elder beard
  return (
    <group>
      <OutlinedRoundedBox
        args={[0.52, 0.34, 0.22]}
        radius={0.08}
        color={color}
        position={[0, -0.28, 0.19]}
        outlineThickness={0.014}
      />
      <OutlinedRoundedBox
        args={[0.38, 0.18, 0.16]}
        radius={0.06}
        color={color}
        position={[0, -0.44, 0.18]}
        outlineThickness={0.012}
      />
    </group>
  );
};

const HeadgearMesh: React.FC<{
  type: HeadgearType;
  color: string;
  accentColor?: string;
}> = ({ type, color, accentColor = '#3A281D' }) => {
  switch (type) {
    case 'turban-arabian':
      return (
        <group position={[0, 0.2, 0]}>
          <OutlinedRoundedBox args={[0.66, 0.27, 0.64]} radius={0.11} color={color} surfaceTexture="fabric" outlineThickness={0.014} />
          <OutlinedRoundedBox args={[0.68, 0.11, 0.66]} radius={0.05} color={accentColor} surfaceTexture="fabric" position={[0, -0.05, 0.01]} rotation={[0, 0, 0.08]} outlineThickness={0.012} />
          <OutlinedRoundedBox args={[0.52, 0.12, 0.52]} radius={0.06} color={color} surfaceTexture="fabric" position={[0, 0.14, 0]} outlineThickness={0.012} />
          <OutlinedRoundedBox args={[0.26, 0.36, 0.08]} radius={0.03} color={color} surfaceTexture="fabric" position={[0, -0.22, -0.29]} rotation={[0.14, 0, 0]} outlineThickness={0.012} />
        </group>
      );

    case 'headwrap-desert':
      return (
        <group position={[0, 0.18, -0.02]}>
          <OutlinedRoundedBox args={[0.62, 0.2, 0.62]} radius={0.08} color={color} surfaceTexture="fabric" outlineThickness={0.014} />
          <OutlinedRoundedBox args={[0.65, 0.07, 0.65]} radius={0.03} color={accentColor} surfaceTexture="fabric" position={[0, 0.03, 0]} outlineThickness={0.012} />
          <OutlinedRoundedBox args={[0.1, 0.44, 0.42]} radius={0.03} color={color} surfaceTexture="fabric" position={[-0.29, -0.2, -0.05]} rotation={[0, 0, 0.08]} outlineThickness={0.012} />
          <OutlinedRoundedBox args={[0.1, 0.44, 0.42]} radius={0.03} color={color} surfaceTexture="fabric" position={[0.29, -0.2, -0.05]} rotation={[0, 0, -0.08]} outlineThickness={0.012} />
          <OutlinedRoundedBox args={[0.52, 0.46, 0.1]} radius={0.03} color={color} surfaceTexture="fabric" position={[0, -0.22, -0.28]} rotation={[0.1, 0, 0]} outlineThickness={0.012} />
        </group>
      );

    case 'helmet-iron-early':
      return (
        <group position={[0, 0.21, 0]}>
          <OutlinedRoundedBox args={[0.62, 0.26, 0.62]} radius={0.12} color={color} surfaceTexture="metal" outlineThickness={0.014} />
          <OutlinedRoundedBox args={[0.66, 0.07, 0.66]} radius={0.03} color={accentColor} surfaceTexture="metal" position={[0, -0.09, 0]} outlineThickness={0.012} />
          <OutlinedRoundedBox args={[0.48, 0.24, 0.1]} radius={0.03} color={accentColor} surfaceTexture="metal" position={[0, -0.2, -0.27]} outlineThickness={0.012} />
        </group>
      );

    case 'bicorne-napoleon':
      return (
        <group position={[0, 0.26, -0.02]}>
          <OutlinedRoundedBox args={[0.56, 0.14, 0.54]} radius={0.05} color="#281E19" position={[0, -0.06, -0.01]} outlineThickness={0.012} />
          <OutlinedRoundedBox args={[0.96, 0.34, 0.32]} radius={0.09} color={color} surfaceTexture="fabric" position={[0, 0.1, 0]} outlineThickness={0.015} />
          <OutlinedRoundedBox args={[0.13, 0.13, 0.06]} radius={0.05} color={accentColor} position={[0.1, 0.12, 0.16]} outlineThickness={0.011} />
        </group>
      );

    case 'hair-short-blocky':
      return (
        <group position={[0, 0.24, -0.02]}>
          <OutlinedRoundedBox args={[0.6, 0.22, 0.58]} radius={0.07} color={color} outlineThickness={0.014} />
          <OutlinedRoundedBox args={[0.58, 0.24, 0.12]} radius={0.04} color={color} position={[0, -0.14, -0.24]} outlineThickness={0.013} />
        </group>
      );

    case 'hair-parted-classic':
      return (
        <group position={[0, 0.23, -0.02]}>
          <OutlinedRoundedBox args={[0.42, 0.22, 0.58]} radius={0.06} color={color} position={[-0.1, 0.02, 0]} rotation={[0, 0, 0.08]} outlineThickness={0.013} />
          <OutlinedRoundedBox args={[0.24, 0.18, 0.56]} radius={0.06} color={color} position={[0.2, -0.01, 0]} rotation={[0, 0, -0.1]} outlineThickness={0.013} />
          <OutlinedRoundedBox args={[0.58, 0.28, 0.12]} radius={0.04} color={color} position={[0, -0.16, -0.24]} outlineThickness={0.013} />
        </group>
      );

    case 'hair-swept-back':
      return (
        <group position={[0, 0.24, -0.04]}>
          <OutlinedRoundedBox args={[0.58, 0.24, 0.62]} radius={0.08} color={color} rotation={[-0.12, 0, 0]} outlineThickness={0.014} />
          <OutlinedRoundedBox args={[0.1, 0.26, 0.24]} radius={0.03} color={color} position={[-0.27, -0.14, -0.08]} outlineThickness={0.012} />
          <OutlinedRoundedBox args={[0.1, 0.26, 0.24]} radius={0.03} color={color} position={[0.27, -0.14, -0.08]} outlineThickness={0.012} />
        </group>
      );

    case 'hair-wild-einstein':
      return (
        <group position={[0, 0.2, -0.04]}>
          <OutlinedRoundedBox args={[0.76, 0.28, 0.64]} radius={0.1} color={color} outlineThickness={0.014} />
          <OutlinedRoundedBox args={[0.2, 0.34, 0.36]} radius={0.07} color={color} position={[-0.34, -0.12, -0.04]} rotation={[0, 0, 0.18]} outlineThickness={0.013} />
          <OutlinedRoundedBox args={[0.2, 0.34, 0.36]} radius={0.07} color={color} position={[0.34, -0.12, -0.04]} rotation={[0, 0, -0.18]} outlineThickness={0.013} />
          <OutlinedRoundedBox args={[0.62, 0.34, 0.16]} radius={0.06} color={color} position={[0, -0.16, -0.26]} outlineThickness={0.013} />
        </group>
      );

    case 'scholar-cap':
      return (
        <group position={[0, 0.24, 0]}>
          <OutlinedRoundedBox args={[0.6, 0.22, 0.6]} radius={0.07} color={color} surfaceTexture="fabric" outlineThickness={0.014} />
          <OutlinedRoundedBox args={[0.68, 0.08, 0.68]} radius={0.03} color={accentColor} surfaceTexture="fabric" position={[0, -0.08, 0]} outlineThickness={0.012} />
        </group>
      );

    case 'headscarf-draped':
      return (
        <group position={[0, 0.04, -0.04]}>
          <OutlinedRoundedBox args={[0.64, 0.58, 0.58]} radius={0.12} color={color} surfaceTexture="fabric" outlineThickness={0.015} />
          <OutlinedRoundedBox args={[0.66, 0.26, 0.44]} radius={0.08} color={accentColor} surfaceTexture="fabric" position={[0, -0.32, 0.02]} outlineThickness={0.014} />
        </group>
      );

    default:
      return null;
  }
};

const HandPropMesh: React.FC<{ prop: PropType; timeSec: number }> = ({ prop, timeSec }) => {
  switch (prop) {
    case 'spear':
      return (
        <group position={[0.04, -0.06, 0.14]} rotation={[Math.PI * 0.46, 0, -0.08]}>
          <OutlinedCylinder args={[0.028, 0.032, 2.25, 8]} color="#6E472B" surfaceTexture="wood" outlineThickness={0.01} />
          <OutlinedRoundedBox args={[0.09, 0.32, 0.035]} radius={0.015} color="#A6AEB6" surfaceTexture="metal" position={[0, 1.24, 0]} outlineThickness={0.011} />
          <OutlinedCylinder args={[0.036, 0.036, 0.24, 8]} color="#3A2418" surfaceTexture="leather" position={[0, -0.1, 0]} outlineThickness={0.01} />
        </group>
      );

    case 'shield-round':
      return (
        <group position={[0.08, -0.04, 0.15]} rotation={[0, Math.PI * 0.5, 0]}>
          <OutlinedCylinder args={[0.38, 0.38, 0.06, 16]} color="#6E4A2C" surfaceTexture="leather" rotation={[Math.PI * 0.5, 0, 0]} outlineThickness={0.013} />
          <OutlinedCylinder args={[0.39, 0.39, 0.03, 16]} color="#402819" surfaceTexture="leather" position={[0, 0, 0.02]} rotation={[Math.PI * 0.5, 0, 0]} outlineThickness={0.01} />
          <OutlinedRoundedBox args={[0.14, 0.14, 0.08]} radius={0.05} color="#929BA3" surfaceTexture="metal" position={[0, 0, 0.04]} outlineThickness={0.01} />
        </group>
      );

    case 'sword-curved':
      // Angled cleanly outward & forward so blade never clips character head or hat
      return (
        <group position={[0.07, -0.04, 0.15]} rotation={[Math.PI * 0.35, 0.12, -0.28]}>
          <OutlinedCylinder args={[0.026, 0.026, 0.22, 8]} color="#3A251A" surfaceTexture="leather" outlineThickness={0.01} />
          <OutlinedRoundedBox args={[0.18, 0.04, 0.05]} radius={0.015} color="#C49A4A" surfaceTexture="metal" position={[0, 0.12, 0]} outlineThickness={0.01} />
          <OutlinedRoundedBox args={[0.058, 0.86, 0.024]} radius={0.01} color="#B8C1C9" surfaceTexture="metal" position={[0, 0.56, 0]} outlineThickness={0.01} />
        </group>
      );

    case 'supply-bundle':
      return (
        <group position={[0, -0.1, 0.26]}>
          <OutlinedRoundedBox args={[0.52, 0.34, 0.36]} radius={0.08} color="#9B774D" surfaceTexture="fabric" outlineThickness={0.013} />
          <OutlinedRoundedBox args={[0.54, 0.06, 0.38]} radius={0.02} color="#4B311E" surfaceTexture="leather" position={[0, 0.04, 0]} outlineThickness={0.01} />
          <OutlinedRoundedBox args={[0.08, 0.36, 0.38]} radius={0.02} color="#4B311E" surfaceTexture="leather" position={[-0.12, 0, 0]} outlineThickness={0.01} />
          <OutlinedRoundedBox args={[0.08, 0.36, 0.38]} radius={0.02} color="#4B311E" surfaceTexture="leather" position={[0.12, 0, 0]} outlineThickness={0.01} />
        </group>
      );

    case 'torch': {
      const flicker = 1 + Math.sin(timeSec * 18) * 0.12;
      const tall = 1 + Math.cos(timeSec * 23) * 0.16;
      return (
        <group position={[0.03, -0.02, 0.12]} rotation={[0.35, 0, -0.1]}>
          <OutlinedCylinder args={[0.032, 0.026, 0.65, 8]} color="#4B2F1D" surfaceTexture="wood" position={[0, 0.2, 0]} outlineThickness={0.01} />
          <mesh position={[0, 0.56, 0]} scale={[flicker, tall, flicker]}>
            <coneGeometry args={[0.11, 0.3, 6]} />
            <meshBasicMaterial color="#F26C1D" />
          </mesh>
          <mesh position={[0, 0.52, 0]} scale={[flicker * 0.65, tall * 0.72, flicker * 0.65]}>
            <octahedronGeometry args={[0.09, 0]} />
            <meshBasicMaterial color="#FFDF78" />
          </mesh>
          <pointLight position={[0, 0.65, 0]} color="#FF9A3C" intensity={4.0} distance={7.5} decay={2} />
        </group>
      );
    }

    case 'scroll':
      return (
        <group position={[0.02, -0.02, 0.14]} rotation={[0.4, 0.2, 0.4]}>
          <OutlinedCylinder args={[0.045, 0.045, 0.34, 10]} color="#E6D2AE" outlineThickness={0.01} />
          <OutlinedCylinder args={[0.052, 0.052, 0.05, 10]} color="#8C3B2B" outlineThickness={0.009} />
        </group>
      );

    case 'waterskin':
      return (
        <group position={[0, -0.14, 0.1]}>
          <OutlinedRoundedBox args={[0.24, 0.3, 0.16]} radius={0.07} color="#6C4328" surfaceTexture="leather" outlineThickness={0.012} />
          <OutlinedCylinder args={[0.03, 0.04, 0.1, 8]} color="#422616" surfaceTexture="wood" position={[0, 0.18, 0]} outlineThickness={0.009} />
        </group>
      );

    case 'staff':
      return (
        <group position={[0.03, -0.04, 0.12]} rotation={[Math.PI * 0.48, 0, -0.06]}>
          <OutlinedCylinder args={[0.03, 0.034, 1.85, 8]} color="#624028" surfaceTexture="wood" outlineThickness={0.01} />
        </group>
      );

    default:
      return null;
  }
};

export interface CharacterRigProps {
  character: CharacterReference3D;
  action: CharacterActionType;
  /** Optional upper-body action layered on top of locomotion (`walk` + `point`, etc.) */
  upperBodyAction?: CharacterActionType;
  /** Optional previous action blended smoothly into `action` */
  transitionFromAction?: CharacterActionType;
  transitionWeight?: number; // 0..1
  timeSec: number;
  phaseOffset?: number;
  /** World distance traveled so far (locks stride cycle to ground speed) */
  distanceTraveled?: number;
  position?: [number, number, number];
  rotationY?: number;
  /** World-space point that the character's head & upper torso look toward */
  lookAtTarget?: [number, number, number];
  rightProp?: PropType;
  leftProp?: PropType;
  expressionOverride?: FacialExpression;
  speakingOverride?: boolean;
  /** Show soft grounded contact shadow disc (set false when mounted) */
  showContactShadow?: boolean;
}

/**
 * Modular Blocky-Beveled 3D Character Rig v2:
 * - Mode A (`faceless`): clean planar 3D head with zero facial features
 * - Mode B (`facial`): 512x512 lit toon decal on planar front face (8 expressions + blink + speaking)
 * - Supports pose blending, upper/lower body layering, foot-synced locomotion, world lookAt tracking,
 *   2-segment cloak secondary motion, procedural textures, and grounded contact shadows.
 */
export const CharacterRig: React.FC<CharacterRigProps> = ({
  character,
  action,
  upperBodyAction,
  transitionFromAction,
  transitionWeight = 1,
  timeSec,
  phaseOffset = 0,
  distanceTraveled,
  position = [0, 0, 0],
  rotationY = 0,
  lookAtTarget,
  rightProp,
  leftProp,
  expressionOverride,
  speakingOverride,
  showContactShadow = true,
}) => {
  const locoTime = computeFootSyncedTime(action, distanceTraveled, timeSec);
  let pose = computeCharacterPose(action, locoTime, phaseOffset);

  if (transitionFromAction && transitionWeight < 1) {
    const prevPose = computeCharacterPose(transitionFromAction, timeSec, phaseOffset);
    pose = blendPoses(prevPose, pose, transitionWeight);
  }

  if (upperBodyAction) {
    const upperPose = computeCharacterPose(upperBodyAction, timeSec, phaseOffset);
    pose = layerPoses(pose, upperPose);
  }

  if (lookAtTarget) {
    const look = computeLookAtAngles(position, rotationY, lookAtTarget);
    pose = {
      ...pose,
      torsoYaw: pose.torsoYaw * 0.35 + look.torsoYaw,
      headYaw: pose.headYaw * 0.25 + look.headYaw,
      headPitch: pose.headPitch * 0.3 + look.headPitch,
    };
  }

  const scale = character.scale ?? 1.0;
  const shoulderW = character.shoulderWidthScale ?? 1.0;

  const activeRightProp = rightProp ?? character.defaultRightProp ?? 'none';
  const activeLeftProp = leftProp ?? character.defaultLeftProp ?? 'none';

  const effectiveFacialSpec: FacialSpec | undefined = character.facialSpec
    ? {
        ...character.facialSpec,
        expression: expressionOverride ?? character.facialSpec.expression,
        speaking: speakingOverride ?? character.facialSpec.speaking,
      }
    : undefined;

  // Deterministic eye blink (brief 0.14s blink every 3.4s) & talking mouth cadence
  const blinkCycle = (timeSec + phaseOffset * 0.7) % 3.4;
  const isBlinking =
    character.headMode === 'facial' &&
    Boolean(effectiveFacialSpec?.blinkEnabled ?? true) &&
    blinkCycle > 3.24;

  let mouthState: 0 | 1 | 2 = 0;
  if (character.headMode === 'facial' && effectiveFacialSpec?.speaking) {
    const wave = Math.sin((timeSec + phaseOffset) * 14.5);
    mouthState = wave > 0.35 ? 2 : wave > -0.25 ? 1 : 0;
  }

  const faceTexture =
    character.headMode === 'facial' && effectiveFacialSpec
      ? getFacialDecalTexture(effectiveFacialSpec, isBlinking, mouthState)
      : null;

  const gradientMap = useMemo(() => getToonGradientMap(), []);

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={[scale, scale, scale]}>
      {showContactShadow && action !== 'rideMount' ? (
        <ContactShadowDisc position={[0, 0.018, 0]} radiusX={0.48} radiusZ={0.42} opacity={0.68} />
      ) : null}

      {/* Articulated Character Root */}
      <group position={[0, pose.rootOffsetY, 0]}>
        {/* PELVIS / LOWER ROBE BASE */}
        <group position={[0, 0.78, 0]}>
          <OutlinedRoundedBox
            args={[0.58 * shoulderW, 0.24, 0.36]}
            radius={0.05}
            color={character.tunicColor}
            surfaceTexture="fabric"
            outlineThickness={0.014}
          />

          {/* LEFT LEG (supports hip pitch + Z abduction for clean saddle straddling) */}
          <group position={[-0.16, -0.08, 0]} rotation={[pose.leftHip, 0, pose.leftHipZ]}>
            <OutlinedRoundedBox args={[0.21, 0.38, 0.23]} radius={0.045} color={character.trouserColor} surfaceTexture="fabric" position={[0, -0.18, 0]} outlineThickness={0.013} />
            <group position={[0, -0.36, 0]} rotation={[pose.leftKnee, 0, 0]}>
              <OutlinedRoundedBox args={[0.19, 0.34, 0.21]} radius={0.04} color={character.trouserColor} surfaceTexture="fabric" position={[0, -0.16, 0]} outlineThickness={0.012} />
              <OutlinedRoundedBox args={[0.21, 0.14, 0.3]} radius={0.04} color={character.bootColor} surfaceTexture="leather" position={[0, -0.34, 0.04]} outlineThickness={0.012} />
            </group>
          </group>

          {/* RIGHT LEG */}
          <group position={[0.16, -0.08, 0]} rotation={[pose.rightHip, 0, pose.rightHipZ]}>
            <OutlinedRoundedBox args={[0.21, 0.38, 0.23]} radius={0.045} color={character.trouserColor} surfaceTexture="fabric" position={[0, -0.18, 0]} outlineThickness={0.013} />
            <group position={[0, -0.36, 0]} rotation={[pose.rightKnee, 0, 0]}>
              <OutlinedRoundedBox args={[0.19, 0.34, 0.21]} radius={0.04} color={character.trouserColor} surfaceTexture="fabric" position={[0, -0.16, 0]} outlineThickness={0.012} />
              <OutlinedRoundedBox args={[0.21, 0.14, 0.3]} radius={0.04} color={character.bootColor} surfaceTexture="leather" position={[0, -0.34, 0.04]} outlineThickness={0.012} />
            </group>
          </group>

          {/* UPPER TORSO / CHEST */}
          <group position={[0, 0.12, 0]} rotation={[pose.torsoPitch, pose.torsoYaw, 0]}>
            <OutlinedRoundedBox args={[0.64 * shoulderW, 0.58, 0.38]} radius={0.065} color={character.tunicColor} surfaceTexture="fabric" position={[0, 0.28, 0]} outlineThickness={0.015} />
            <OutlinedRoundedBox args={[0.67 * shoulderW, 0.12, 0.41]} radius={0.03} color={character.sashColor} surfaceTexture="leather" position={[0, 0.03, 0]} outlineThickness={0.012} />
            <OutlinedRoundedBox args={[0.11, 0.62, 0.42]} radius={0.025} color={character.sashColor} surfaceTexture="leather" position={[0, 0.28, 0]} rotation={[0, 0, 0.52]} outlineThickness={0.01} />

            {/* Two-Segment Articulated Cloak (with secondary delayed hem sway) */}
            {character.cloakColor ? (
              <group position={[0, 0.54, -0.18]} rotation={[pose.cloakSway, 0, 0]}>
                <OutlinedRoundedBox args={[0.72 * shoulderW, 0.16, 0.46]} radius={0.05} color={character.cloakColor} surfaceTexture="fabric" position={[0, 0, 0.18]} outlineThickness={0.013} />
                <OutlinedRoundedBox args={[0.66 * shoulderW, 0.48, 0.09]} radius={0.04} color={character.cloakColor} surfaceTexture="fabric" position={[0, -0.24, -0.02]} rotation={[0.06, 0, 0]} outlineThickness={0.013} />
                <group position={[0, -0.46, -0.04]} rotation={[pose.cloakLowerSway, 0, 0]}>
                  <OutlinedRoundedBox args={[0.68 * shoulderW, 0.44, 0.085]} radius={0.035} color={character.cloakColor} surfaceTexture="fabric" position={[0, -0.2, 0]} rotation={[0.05, 0, 0]} outlineThickness={0.013} />
                </group>
              </group>
            ) : null}

            {/* NECK & PLANAR-FRONT BLOCKY HEAD */}
            <group position={[0, 0.62, 0]} rotation={[pose.headPitch, pose.headYaw, pose.headRoll]}>
              <OutlinedCylinder args={[0.11, 0.13, 0.14, 10]} color={character.skinColor} position={[0, 0.04, 0]} outlineThickness={0.01} />
              <group position={[0, 0.34, 0]}>
                <OutlinedRoundedBox
                  args={[0.54, 0.52, 0.5]}
                  radius={0.09}
                  smoothness={4}
                  color={character.skinColor}
                  outlineThickness={0.015}
                  outlineColor={OUTLINE_DARK_COLOR}
                />

                {/* Mode B (Facial): Lit 512x512 Toon Decal on Planar Front Face + Optional 3D Beard */}
                {character.headMode === 'facial' && faceTexture ? (
                  <>
                    <mesh position={[0, 0, 0.256]}>
                      <planeGeometry args={[0.44, 0.44]} />
                      <meshToonMaterial
                        map={faceTexture}
                        gradientMap={gradientMap}
                        transparent
                        alphaTest={0.04}
                        depthWrite={false}
                        polygonOffset
                        polygonOffsetFactor={-2}
                      />
                    </mesh>
                    <BeardMesh3D
                      beard={effectiveFacialSpec?.beard}
                      color={effectiveFacialSpec?.beardColor ?? effectiveFacialSpec?.eyebrowColor ?? '#2A201B'}
                    />
                  </>
                ) : null}

                <HeadgearMesh
                  type={character.headgear}
                  color={character.headgearColor}
                  accentColor={character.headgearAccentColor}
                />
              </group>
            </group>

            {/* LEFT ARM + PROP SOCKET */}
            <group position={[-0.41 * shoulderW, 0.48, 0]} rotation={pose.leftShoulder}>
              <OutlinedRoundedBox args={[0.2, 0.36, 0.21]} radius={0.055} color={character.cloakColor ?? character.tunicColor} surfaceTexture="fabric" position={[0, -0.14, 0]} outlineThickness={0.013} />
              <group position={[0, -0.32, 0]} rotation={[pose.leftElbow, 0, 0]}>
                <OutlinedRoundedBox args={[0.17, 0.3, 0.18]} radius={0.045} color={character.tunicColor} surfaceTexture="fabric" position={[0, -0.13, 0]} outlineThickness={0.012} />
                <group position={[0, -0.3, 0.02]}>
                  <OutlinedRoundedBox args={[0.16, 0.16, 0.17]} radius={0.055} color={character.skinColor} outlineThickness={0.012} />
                  {activeLeftProp !== 'none' ? <HandPropMesh prop={activeLeftProp} timeSec={timeSec} /> : null}
                </group>
              </group>
            </group>

            {/* RIGHT ARM + PROP SOCKET */}
            <group position={[0.41 * shoulderW, 0.48, 0]} rotation={pose.rightShoulder}>
              <OutlinedRoundedBox args={[0.2, 0.36, 0.21]} radius={0.055} color={character.cloakColor ?? character.tunicColor} surfaceTexture="fabric" position={[0, -0.14, 0]} outlineThickness={0.013} />
              <group position={[0, -0.32, 0]} rotation={[pose.rightElbow, 0, 0]}>
                <OutlinedRoundedBox args={[0.17, 0.3, 0.18]} radius={0.045} color={character.tunicColor} surfaceTexture="fabric" position={[0, -0.13, 0]} outlineThickness={0.012} />
                <group position={[0, -0.3, 0.02]}>
                  <OutlinedRoundedBox args={[0.16, 0.16, 0.17]} radius={0.055} color={character.skinColor} outlineThickness={0.012} />
                  {activeRightProp !== 'none' ? <HandPropMesh prop={activeRightProp} timeSec={timeSec} /> : null}
                </group>
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
};
