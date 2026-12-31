import type React from 'react';
import type { PropType } from '../../schema/rig';
import {
  OutlinedCapsule,
  OutlinedCylinder,
  OutlinedRoundedBox,
  OutlinedSphere,
} from '../core/materials';
import { VolumetricLightCone } from '../environment/VolumetricLightCone';

/**
 * Modular 3D Hand Prop Socket items (21 historical, expedition & modern documentary props)
 * with sharp composite sub-details and clean grip offsets to prevent clipping.
 */
export const HandPropMesh: React.FC<{ prop: PropType; timeSec: number }> = ({ prop, timeSec }) => {
  switch (prop) {
    case 'spear':
      return (
        <group position={[0.04, -0.06, 0.14]} rotation={[Math.PI * 0.46, 0, -0.08]}>
          <OutlinedCylinder args={[0.028, 0.032, 2.25, 12]} color="#6E472B" surfaceTexture="wood" outlineThickness={0.01} />
          <OutlinedRoundedBox args={[0.09, 0.32, 0.035]} radius={0.012} color="#A6AEB6" surfaceTexture="metal" position={[0, 1.24, 0]} outlineThickness={0.011} />
          <OutlinedCylinder args={[0.038, 0.038, 0.24, 12]} color="#3A2418" surfaceTexture="leather" position={[0, -0.1, 0]} outlineThickness={0.01} />
        </group>
      );

    case 'shield-round':
      return (
        <group position={[0.08, -0.04, 0.15]} rotation={[0, Math.PI * 0.5, 0]}>
          <OutlinedCylinder args={[0.38, 0.38, 0.06, 24]} color="#6E4A2C" surfaceTexture="leather" rotation={[Math.PI * 0.5, 0, 0]} outlineThickness={0.013} />
          <OutlinedCylinder args={[0.39, 0.39, 0.03, 24]} color="#402819" surfaceTexture="leather" position={[0, 0, 0.02]} rotation={[Math.PI * 0.5, 0, 0]} outlineThickness={0.01} />
          <OutlinedRoundedBox args={[0.14, 0.14, 0.08]} radius={0.04} color="#929BA3" surfaceTexture="metal" position={[0, 0, 0.04]} outlineThickness={0.01} />
        </group>
      );

    case 'sword-curved':
      return (
        <group position={[0.07, -0.04, 0.15]} rotation={[Math.PI * 0.35, 0.12, -0.28]}>
          <OutlinedCylinder args={[0.026, 0.026, 0.22, 12]} color="#3A251A" surfaceTexture="leather" outlineThickness={0.01} />
          <OutlinedRoundedBox args={[0.19, 0.042, 0.052]} radius={0.01} color="#C49A4A" surfaceTexture="metal" position={[0, 0.12, 0]} outlineThickness={0.01} />
          <OutlinedRoundedBox args={[0.058, 0.86, 0.022]} radius={0.008} color="#B8C1C9" surfaceTexture="metal" position={[0, 0.56, 0]} outlineThickness={0.01} />
        </group>
      );

    case 'keris-early':
      return (
        <group position={[0.05, -0.04, 0.14]} rotation={[Math.PI * 0.4, 0.08, -0.18]}>
          <OutlinedCylinder args={[0.024, 0.028, 0.15, 10]} color="#4B2E1B" surfaceTexture="wood" outlineThickness={0.009} />
          <OutlinedRoundedBox args={[0.13, 0.036, 0.042]} radius={0.01} color="#C49A45" surfaceTexture="metal" position={[0, 0.09, 0]} outlineThickness={0.009} />
          <OutlinedRoundedBox args={[0.044, 0.22, 0.018]} radius={0.006} color="#8D969E" surfaceTexture="metal" position={[0.008, 0.22, 0]} rotation={[0, 0, -0.08]} outlineThickness={0.009} />
          <OutlinedRoundedBox args={[0.036, 0.22, 0.016]} radius={0.006} color="#A4ADB5" surfaceTexture="metal" position={[-0.006, 0.41, 0]} rotation={[0, 0, 0.09]} outlineThickness={0.008} />
          <OutlinedRoundedBox args={[0.024, 0.16, 0.014]} radius={0.005} color="#B7C0C8" surfaceTexture="metal" position={[0.004, 0.57, 0]} rotation={[0, 0, -0.05]} outlineThickness={0.008} />
        </group>
      );

    case 'composite-bow':
      return (
        <group position={[0.04, -0.04, 0.16]} rotation={[0.1, 0.2, 0.05]}>
          <OutlinedRoundedBox args={[0.045, 0.24, 0.055]} radius={0.012} color="#4A2E1B" surfaceTexture="leather" outlineThickness={0.009} />
          <OutlinedRoundedBox args={[0.04, 0.46, 0.04]} radius={0.012} color="#7A5230" surfaceTexture="wood" position={[0, 0.3, -0.08]} rotation={[-0.38, 0, 0]} outlineThickness={0.009} />
          <OutlinedRoundedBox args={[0.036, 0.26, 0.036]} radius={0.01} color="#C4A05C" surfaceTexture="wood" position={[0, 0.56, -0.13]} rotation={[0.25, 0, 0]} outlineThickness={0.008} />
          <OutlinedRoundedBox args={[0.04, 0.46, 0.04]} radius={0.012} color="#7A5230" surfaceTexture="wood" position={[0, -0.3, -0.08]} rotation={[0.38, 0, 0]} outlineThickness={0.009} />
          <OutlinedRoundedBox args={[0.036, 0.26, 0.036]} radius={0.01} color="#C4A05C" surfaceTexture="wood" position={[0, -0.56, -0.13]} rotation={[-0.25, 0, 0]} outlineThickness={0.008} />
          <OutlinedCylinder args={[0.006, 0.006, 1.24, 6]} color="#E6D6B8" position={[0, 0, -0.16]} outlineLayer="none" />
        </group>
      );

    case 'banner-pole': {
      const wave = Math.sin(timeSec * 4.5) * 0.12;
      return (
        <group position={[0.04, -0.05, 0.14]} rotation={[Math.PI * 0.45, 0, -0.05]}>
          <OutlinedCylinder args={[0.028, 0.032, 2.55, 10]} color="#5C3B22" surfaceTexture="wood" outlineThickness={0.01} />
          <OutlinedCylinder args={[0.01, 0.042, 0.24, 8]} color="#C89B48" surfaceTexture="metal" position={[0, 1.38, 0]} outlineThickness={0.009} />
          <group position={[0, 0.92, -0.04]} rotation={[0, wave, 0]}>
            <OutlinedRoundedBox args={[0.03, 0.62, 0.52]} radius={0.01} color="#8E2822" surfaceTexture="fabric" position={[0, 0, -0.26]} outlineThickness={0.01} />
            <OutlinedRoundedBox args={[0.034, 0.2, 0.52]} radius={0.008} color="#EFE3CA" surfaceTexture="fabric" position={[0, 0, -0.26]} outlineLayer="none" />
          </group>
        </group>
      );
    }

    case 'supply-bundle':
      return (
        <group position={[0, -0.1, 0.26]}>
          <OutlinedRoundedBox args={[0.52, 0.34, 0.36]} radius={0.06} color="#9B774D" surfaceTexture="fabric" outlineThickness={0.013} />
          <OutlinedRoundedBox args={[0.54, 0.06, 0.38]} radius={0.015} color="#4B311E" surfaceTexture="leather" position={[0, 0.04, 0]} outlineThickness={0.01} />
          <OutlinedRoundedBox args={[0.08, 0.36, 0.38]} radius={0.015} color="#4B311E" surfaceTexture="leather" position={[-0.12, 0, 0]} outlineThickness={0.01} />
          <OutlinedRoundedBox args={[0.08, 0.36, 0.38]} radius={0.015} color="#4B311E" surfaceTexture="leather" position={[0.12, 0, 0]} outlineThickness={0.01} />
        </group>
      );

    case 'torch': {
      const flicker = 1 + Math.sin(timeSec * 18) * 0.12;
      const tall = 1 + Math.cos(timeSec * 23) * 0.16;
      return (
        <group position={[0.03, -0.02, 0.12]} rotation={[0.35, 0, -0.1]}>
          <OutlinedCylinder args={[0.032, 0.026, 0.65, 10]} color="#4B2F1D" surfaceTexture="wood" position={[0, 0.2, 0]} outlineThickness={0.01} />
          <mesh position={[0, 0.56, 0]} scale={[flicker, tall, flicker]}>
            <coneGeometry args={[0.11, 0.3, 7]} />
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

    case 'flashlight':
      // Composite sharp industrial flashlight: knurled grip, metal bezel, glowing lens & fake volumetric beam
      return (
        <group position={[0.03, -0.04, 0.16]} rotation={[Math.PI * 0.72, 0.12, -0.14]}>
          {/* Body & rubber grip ring */}
          <OutlinedCylinder args={[0.038, 0.036, 0.28, 16]} color="#2B313B" surfaceTexture="metal" outlineThickness={0.01} />
          <OutlinedCylinder args={[0.043, 0.043, 0.11, 16]} color="#1D2229" position={[0, -0.03, 0]} outlineThickness={0.008} />
          {/* Flared front bezel */}
          <OutlinedCylinder args={[0.062, 0.042, 0.085, 18]} color="#4A5462" surfaceTexture="metal" position={[0, 0.17, 0]} outlineThickness={0.01} />
          {/* Switch nub */}
          <OutlinedRoundedBox args={[0.022, 0.04, 0.022]} radius={0.005} color="#D85B36" position={[0, 0.06, 0.042]} outlineThickness={0.006} />
          {/* Glowing glass lens */}
          <mesh position={[0, 0.215, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.052, 16]} />
            <meshBasicMaterial color="#FFF3C8" />
          </mesh>
          {/* Subtle volumetric light beam extending forward (+Y in local cylinder space -> flip PI) */}
          <VolumetricLightCone
            position={[0, 0.22, 0]}
            rotation={[Math.PI, 0, 0]}
            length={1.65}
            radius={0.42}
            color="#FFEAB8"
            opacityMultiplier={0.62}
          />
          <pointLight position={[0, 0.35, 0]} color="#FFE5AA" intensity={2.2} distance={5.5} decay={2} />
        </group>
      );

    case 'clipboard':
      // Composite editorial clipboard: sharp beveled board, metallic clip, crisp paper sheet & ink lines
      return (
        <group position={[0.02, -0.01, 0.18]} rotation={[0.68, -0.18, 0.12]}>
          <OutlinedRoundedBox args={[0.28, 0.36, 0.022]} radius={0.006} color="#6D4B32" surfaceTexture="wood" outlineThickness={0.009} />
          <OutlinedRoundedBox args={[0.24, 0.31, 0.008]} radius={0.002} color="#F2ECE0" position={[0, -0.01, 0.014]} outlineLayer="none" />
          {/* Metallic binder clip */}
          <OutlinedRoundedBox args={[0.11, 0.042, 0.026]} radius={0.006} color="#9BA5AE" surfaceTexture="metal" position={[0, 0.155, 0.018]} outlineThickness={0.007} />
          {/* Crisp printed lines on page */}
          {[-0.08, -0.03, 0.02, 0.07].map((ly, idx) => (
            <mesh key={idx} position={[0, ly, 0.02]}>
              <planeGeometry args={[idx === 3 ? 0.14 : 0.18, 0.012]} />
              <meshBasicMaterial color={idx === 3 ? '#B54534' : '#4A433C'} />
            </mesh>
          ))}
        </group>
      );

    case 'scroll':
      return (
        <group position={[0.02, -0.02, 0.14]} rotation={[0.4, 0.2, 0.4]}>
          <OutlinedCylinder args={[0.045, 0.045, 0.34, 14]} color="#E6D2AE" outlineThickness={0.01} />
          <OutlinedCylinder args={[0.052, 0.052, 0.05, 14]} color="#8C3B2B" outlineThickness={0.009} />
        </group>
      );

    case 'waterskin':
      return (
        <group position={[0, -0.14, 0.1]}>
          <OutlinedRoundedBox args={[0.24, 0.3, 0.16]} radius={0.06} color="#6C4328" surfaceTexture="leather" outlineThickness={0.012} />
          <OutlinedCylinder args={[0.03, 0.04, 0.1, 10]} color="#422616" surfaceTexture="wood" position={[0, 0.18, 0]} outlineThickness={0.009} />
        </group>
      );

    case 'staff':
      return (
        <group position={[0.03, -0.04, 0.12]} rotation={[Math.PI * 0.48, 0, -0.06]}>
          <OutlinedCylinder args={[0.03, 0.034, 1.85, 12]} color="#624028" surfaceTexture="wood" outlineThickness={0.01} />
        </group>
      );

    // === v3.5 Expedition, Industrial & Documentary Hand Props (+8 styles) ===
    case 'ice-axe':
      // Mountaineering ice axe with anodized shaft, rubber grip, forged steel pick, adze & spike
      return (
        <group position={[0.03, -0.05, 0.14]} rotation={[Math.PI * 0.46, 0, -0.08]}>
          {/* Main slim shaft */}
          <OutlinedCylinder
            args={[0.02, 0.022, 0.92, 12]}
            color="#3B4958"
            surfaceTexture="metal"
            position={[0, -0.08, 0]}
            outlineThickness={0.009}
          />
          {/* Rubberized lower grip */}
          <OutlinedCylinder
            args={[0.026, 0.026, 0.24, 12]}
            color="#1E232B"
            position={[0, -0.34, 0]}
            outlineThickness={0.008}
          />
          {/* Bottom steel ferrule spike */}
          <OutlinedCylinder
            args={[0.022, 0.006, 0.12, 10]}
            color="#B0B8C2"
            surfaceTexture="metal"
            position={[0, -0.58, 0]}
            outlineThickness={0.008}
          />
          {/* Forged steel head collar */}
          <OutlinedRoundedBox
            args={[0.055, 0.065, 0.1]}
            radius={0.014}
            color="#9EA8B4"
            surfaceTexture="metal"
            position={[0, 0.39, 0]}
            outlineThickness={0.009}
          />
          {/* Curved front steel pick */}
          <OutlinedRoundedBox
            args={[0.026, 0.044, 0.22]}
            radius={0.008}
            color="#B5BFC9"
            surfaceTexture="metal"
            position={[0, 0.37, 0.14]}
            rotation={[0.24, 0, 0]}
            outlineThickness={0.008}
          />
          {/* Rear flat adze shovel */}
          <OutlinedRoundedBox
            args={[0.085, 0.028, 0.12]}
            radius={0.008}
            color="#949FA9"
            surfaceTexture="metal"
            position={[0, 0.4, -0.09]}
            rotation={[-0.14, 0, 0]}
            outlineThickness={0.008}
          />
        </group>
      );

    case 'trekking-pole':
      // Telescoping alpine trekking pole with ergonomic grip & circular snow basket
      return (
        <group position={[0.03, -0.05, 0.13]} rotation={[Math.PI * 0.47, 0, -0.06]}>
          {/* Upper shaft */}
          <OutlinedCylinder
            args={[0.018, 0.018, 0.72, 10]}
            color="#2E4369"
            surfaceTexture="metal"
            position={[0, -0.22, 0]}
            outlineThickness={0.008}
          />
          {/* Lower telescoping shaft */}
          <OutlinedCylinder
            args={[0.014, 0.013, 0.62, 10]}
            color="#8D99A8"
            surfaceTexture="metal"
            position={[0, -0.82, 0]}
            outlineThickness={0.007}
          />
          {/* Ergonomic cork/foam handle */}
          <OutlinedCapsule
            args={[0.026, 0.14, 6, 10]}
            color="#302A26"
            position={[0, 0.14, 0]}
            outlineThickness={0.008}
          />
          {/* Circular alpine snow basket */}
          <OutlinedCylinder
            args={[0.085, 0.085, 0.016, 16]}
            color="#232830"
            position={[0, -1.04, 0]}
            outlineThickness={0.007}
          />
          {/* Carbide tip */}
          <OutlinedCylinder
            args={[0.013, 0.004, 0.07, 8]}
            color="#B8C0C8"
            surfaceTexture="metal"
            position={[0, -1.14, 0]}
            outlineLayer="none"
          />
        </group>
      );

    case 'briefcase':
      // Executive / diplomatic hard-shell leather briefcase hanging cleanly from hand grip
      return (
        <group position={[0.02, -0.22, 0.04]} rotation={[0.08, Math.PI * 0.5, 0]}>
          {/* Top carry handle */}
          <OutlinedRoundedBox
            args={[0.16, 0.05, 0.03]}
            radius={0.014}
            color="#2A1D16"
            surfaceTexture="leather"
            position={[0, 0.21, 0]}
            outlineThickness={0.008}
          />
          {/* Main hard-shell body */}
          <OutlinedRoundedBox
            args={[0.48, 0.34, 0.13]}
            radius={0.028}
            color="#462F22"
            surfaceTexture="leather"
            outlineThickness={0.012}
          />
          {/* Twin brass latches */}
          <OutlinedRoundedBox
            args={[0.055, 0.042, 0.024]}
            radius={0.006}
            color="#D4AF37"
            surfaceTexture="metal"
            position={[-0.13, 0.14, 0.068]}
            outlineThickness={0.006}
          />
          <OutlinedRoundedBox
            args={[0.055, 0.042, 0.024]}
            radius={0.006}
            color="#D4AF37"
            surfaceTexture="metal"
            position={[0.13, 0.14, 0.068]}
            outlineThickness={0.006}
          />
        </group>
      );

    case 'dossier-folder':
      // Archival manila documentary dossier folder with stacked documents & red classification band
      return (
        <group position={[0.02, -0.02, 0.18]} rotation={[0.62, -0.15, 0.1]}>
          {/* Manila cover */}
          <OutlinedRoundedBox
            args={[0.29, 0.38, 0.028]}
            radius={0.008}
            color="#C9A875"
            surfaceTexture="fabric"
            outlineThickness={0.009}
          />
          {/* Top folder index tab */}
          <OutlinedRoundedBox
            args={[0.11, 0.04, 0.018]}
            radius={0.005}
            color="#C9A875"
            position={[-0.08, 0.2, -0.004]}
            outlineThickness={0.007}
          />
          {/* Stacked inner document pages peeking at edge */}
          <OutlinedRoundedBox
            args={[0.26, 0.35, 0.018]}
            radius={0.003}
            color="#F5F1E6"
            position={[0.012, 0, 0.008]}
            outlineLayer="none"
          />
          {/* Red classification stripe */}
          <OutlinedRoundedBox
            args={[0.2, 0.036, 0.01]}
            radius={0.004}
            color="#B53830"
            position={[0, 0.08, 0.016]}
            outlineLayer="none"
          />
        </group>
      );

    case 'blueprint-tube':
      // Cylindrical engineering/architectural blueprint storage tube with peeking blueprint roll
      return (
        <group position={[0.03, -0.03, 0.15]} rotation={[0.55, 0.12, -0.22]}>
          {/* Outer protective storage cylinder */}
          <OutlinedCylinder
            args={[0.052, 0.052, 0.62, 16]}
            color="#2C3E55"
            surfaceTexture="fabric"
            outlineThickness={0.01}
          />
          {/* Bottom end cap */}
          <OutlinedCylinder
            args={[0.058, 0.058, 0.06, 16]}
            color="#1C2533"
            position={[0, -0.3, 0]}
            outlineThickness={0.008}
          />
          {/* Rolled cyan-and-white blueprint peeking out top */}
          <OutlinedCylinder
            args={[0.04, 0.04, 0.16, 14]}
            color="#E8F1FA"
            position={[0, 0.36, 0]}
            outlineThickness={0.008}
          />
          <OutlinedCylinder
            args={[0.042, 0.042, 0.05, 14]}
            color="#3D78B2"
            position={[0, 0.39, 0]}
            outlineLayer="none"
          />
        </group>
      );

    case 'welding-torch': {
      // Industrial welding torch with deterministic flickering blue-white arc tip
      const arcScale = 0.88 + Math.sin(timeSec * 34) * 0.18 + Math.cos(timeSec * 47) * 0.09;
      return (
        <group position={[0.03, -0.03, 0.15]} rotation={[Math.PI * 0.62, 0.1, -0.14]}>
          {/* Knurled handle */}
          <OutlinedCylinder
            args={[0.03, 0.032, 0.24, 12]}
            color="#2F3842"
            surfaceTexture="metal"
            outlineThickness={0.009}
          />
          {/* Brass regulator collar */}
          <OutlinedCylinder
            args={[0.028, 0.034, 0.06, 12]}
            color="#C89B45"
            surfaceTexture="metal"
            position={[0, 0.14, 0]}
            outlineThickness={0.008}
          />
          {/* Angled swan-neck copper/brass nozzle */}
          <OutlinedCylinder
            args={[0.013, 0.016, 0.2, 10]}
            color="#B87A44"
            surfaceTexture="metal"
            position={[0, 0.24, 0.04]}
            rotation={[0.45, 0, 0]}
            outlineThickness={0.007}
          />
          {/* Deterministic flickering plasma arc flame */}
          <mesh position={[0, 0.34, 0.095]} scale={[arcScale, arcScale * 1.2, arcScale]}>
            <octahedronGeometry args={[0.052, 0]} />
            <meshBasicMaterial color="#9BE6FF" />
          </mesh>
          <mesh position={[0, 0.33, 0.09]} scale={[arcScale * 0.58, arcScale * 0.68, arcScale * 0.58]}>
            <octahedronGeometry args={[0.048, 0]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>
          <pointLight position={[0, 0.38, 0.12]} color="#7AD8FF" intensity={3.2} distance={5.0} decay={2} />
        </group>
      );
    }

    case 'radio-handset':
      // Field expedition / military walkie-talkie handset with speaker grille, LED & whip antenna
      return (
        <group position={[0.02, -0.02, 0.11]} rotation={[0.18, -0.25, 0.12]}>
          {/* Rugged transceiver body */}
          <OutlinedRoundedBox
            args={[0.09, 0.22, 0.058]}
            radius={0.016}
            color="#2B333C"
            surfaceTexture="metal"
            outlineThickness={0.009}
          />
          {/* Speaker grille faceplate */}
          <OutlinedRoundedBox
            args={[0.068, 0.08, 0.014]}
            radius={0.005}
            color="#1B2026"
            position={[0, 0.04, 0.028]}
            outlineLayer="none"
          />
          {/* Red PTT side key */}
          <OutlinedRoundedBox
            args={[0.018, 0.05, 0.026]}
            radius={0.005}
            color="#C94638"
            position={[-0.048, 0.02, 0]}
            outlineLayer="none"
          />
          {/* Status indicator LED */}
          <OutlinedSphere
            args={[0.01, 8, 8]}
            color="#4FD178"
            position={[0.022, 0.092, 0.028]}
            outlineLayer="none"
          />
          {/* Vertical whip antenna */}
          <OutlinedCylinder
            args={[0.006, 0.01, 0.34, 8]}
            color="#1E2329"
            position={[-0.025, 0.27, 0]}
            outlineThickness={0.005}
          />
        </group>
      );

    case 'binoculars':
      // Twin-barrel field binoculars with focus bridge & tinted objective lenses
      return (
        <group position={[0.02, -0.02, 0.15]} rotation={[Math.PI * 0.48, 0.08, 0]}>
          {/* Left barrel */}
          <OutlinedCylinder
            args={[0.048, 0.036, 0.22, 14]}
            color="#282E36"
            surfaceTexture="metal"
            position={[-0.056, 0, 0]}
            outlineThickness={0.009}
          />
          {/* Right barrel */}
          <OutlinedCylinder
            args={[0.048, 0.036, 0.22, 14]}
            color="#282E36"
            surfaceTexture="metal"
            position={[0.056, 0, 0]}
            outlineThickness={0.009}
          />
          {/* Center focus bridge & wheel */}
          <OutlinedRoundedBox
            args={[0.075, 0.08, 0.042]}
            radius={0.01}
            color="#3D4652"
            surfaceTexture="metal"
            position={[0, -0.01, 0]}
            outlineThickness={0.007}
          />
          {/* Tinted glass objective lenses */}
          <mesh position={[-0.056, 0.112, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.04, 14]} />
            <meshBasicMaterial color="#3A6B82" />
          </mesh>
          <mesh position={[0.056, 0.112, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.04, 14]} />
            <meshBasicMaterial color="#3A6B82" />
          </mesh>
        </group>
      );

    default:
      return null;
  }
};
