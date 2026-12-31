import type React from 'react';
import type { FacialSpec, HeadgearType } from '../../schema/rig';
import {
  OutlinedCapsule,
  OutlinedCylinder,
  OutlinedRoundedBox,
  OutlinedSphere,
} from '../core/materials';

/**
 * Modular 3D Beard geometry sculpted to hug the softly tapered soft-oval chin.
 */
export const BeardMesh3D: React.FC<{
  beard?: FacialSpec['beard'];
  color: string;
}> = ({ beard, color }) => {
  if (!beard || beard === 'none') return null;

  if (beard === 'short') {
    return (
      <OutlinedRoundedBox
        args={[0.42, 0.15, 0.14]}
        radius={0.055}
        color={color}
        position={[0, -0.24, 0.18]}
        outlineThickness={0.012}
      />
    );
  }
  if (beard === 'trimmed') {
    return (
      <OutlinedRoundedBox
        args={[0.45, 0.21, 0.19]}
        radius={0.065}
        color={color}
        position={[0, -0.265, 0.16]}
        outlineThickness={0.013}
      />
    );
  }
  return (
    <group>
      <OutlinedRoundedBox
        args={[0.47, 0.3, 0.2]}
        radius={0.085}
        color={color}
        position={[0, -0.32, 0.17]}
        outlineThickness={0.013}
      />
      <OutlinedRoundedBox
        args={[0.34, 0.18, 0.15]}
        radius={0.065}
        color={color}
        position={[0, -0.47, 0.16]}
        outlineThickness={0.012}
      />
    </group>
  );
};

/**
 * 22 modular 3D headgear & hairstyle meshes contoured for the Soft-Oval Head (0.50 x 0.60 x 0.48)
 * and automatically rescaled via `HEAD_PROPORTION_SCALE` inside `HeadAndFace`.
 */
export const HeadgearMesh: React.FC<{
  type: HeadgearType;
  color: string;
  accentColor?: string;
}> = ({ type, color, accentColor = '#3A281D' }) => {
  switch (type) {
    case 'turban-arabian':
      return (
        <group position={[0, 0.24, 0]}>
          <OutlinedRoundedBox args={[0.63, 0.27, 0.61]} radius={0.11} color={color} surfaceTexture="fabric" outlineThickness={0.014} />
          <OutlinedRoundedBox args={[0.65, 0.11, 0.63]} radius={0.05} color={accentColor} surfaceTexture="fabric" position={[0, -0.05, 0.01]} rotation={[0, 0, 0.08]} outlineThickness={0.012} />
          <OutlinedRoundedBox args={[0.49, 0.12, 0.49]} radius={0.06} color={color} surfaceTexture="fabric" position={[0, 0.14, 0]} outlineThickness={0.012} />
          <OutlinedRoundedBox args={[0.25, 0.38, 0.08]} radius={0.03} color={color} surfaceTexture="fabric" position={[0, -0.23, -0.27]} rotation={[0.14, 0, 0]} outlineThickness={0.012} />
        </group>
      );

    case 'headwrap-desert':
      return (
        <group position={[0, 0.22, -0.02]}>
          <OutlinedRoundedBox args={[0.59, 0.2, 0.59]} radius={0.09} color={color} surfaceTexture="fabric" outlineThickness={0.014} />
          <OutlinedRoundedBox args={[0.62, 0.07, 0.62]} radius={0.03} color={accentColor} surfaceTexture="fabric" position={[0, 0.03, 0]} outlineThickness={0.012} />
          <OutlinedRoundedBox args={[0.1, 0.48, 0.4]} radius={0.03} color={color} surfaceTexture="fabric" position={[-0.27, -0.22, -0.05]} rotation={[0, 0, 0.08]} outlineThickness={0.012} />
          <OutlinedRoundedBox args={[0.1, 0.48, 0.4]} radius={0.03} color={color} surfaceTexture="fabric" position={[0.27, -0.22, -0.05]} rotation={[0, 0, -0.08]} outlineThickness={0.012} />
          <OutlinedRoundedBox args={[0.49, 0.5, 0.1]} radius={0.03} color={color} surfaceTexture="fabric" position={[0, -0.24, -0.26]} rotation={[0.1, 0, 0]} outlineThickness={0.012} />
        </group>
      );

    case 'helmet-iron-early':
      return (
        <group position={[0, 0.25, 0]}>
          <OutlinedRoundedBox args={[0.59, 0.27, 0.59]} radius={0.12} color={color} surfaceTexture="metal" outlineThickness={0.014} />
          <OutlinedRoundedBox args={[0.63, 0.07, 0.63]} radius={0.03} color={accentColor} surfaceTexture="metal" position={[0, -0.09, 0]} outlineThickness={0.012} />
          <OutlinedRoundedBox args={[0.45, 0.25, 0.1]} radius={0.03} color={accentColor} surfaceTexture="metal" position={[0, -0.22, -0.25]} outlineThickness={0.012} />
        </group>
      );

    case 'hard-hat':
      return (
        <group position={[0, 0.305, 0.01]}>
          <OutlinedRoundedBox args={[0.58, 0.24, 0.58]} radius={0.11} color={color} outlineThickness={0.014} />
          <OutlinedRoundedBox args={[0.12, 0.27, 0.52]} radius={0.04} color={accentColor} position={[0, 0.04, 0]} outlineThickness={0.011} />
          <OutlinedRoundedBox args={[0.56, 0.05, 0.26]} radius={0.02} color={color} position={[0, -0.1, 0.24]} rotation={[0.08, 0, 0]} outlineThickness={0.011} />
        </group>
      );

    case 'bicorne-napoleon':
      return (
        <group position={[0, 0.29, -0.01]}>
          <OutlinedRoundedBox args={[0.53, 0.14, 0.51]} radius={0.055} color="#281E19" position={[0, -0.06, -0.01]} outlineThickness={0.012} />
          <OutlinedRoundedBox args={[0.92, 0.34, 0.31]} radius={0.09} color={color} surfaceTexture="fabric" position={[0, 0.1, 0]} outlineThickness={0.014} />
          <OutlinedRoundedBox args={[0.13, 0.13, 0.06]} radius={0.05} color={accentColor} position={[0.1, 0.12, 0.155]} outlineThickness={0.011} />
        </group>
      );

    case 'hair-short-blocky':
      return (
        <group position={[0, 0.27, -0.02]}>
          <OutlinedRoundedBox args={[0.56, 0.23, 0.55]} radius={0.085} color={color} outlineThickness={0.014} />
          <OutlinedRoundedBox args={[0.54, 0.28, 0.12]} radius={0.045} color={color} position={[0, -0.16, -0.22]} outlineThickness={0.013} />
        </group>
      );

    case 'hair-parted-classic':
      return (
        <group position={[0, 0.26, -0.02]}>
          <OutlinedRoundedBox args={[0.4, 0.23, 0.55]} radius={0.075} color={color} position={[-0.09, 0.02, 0]} rotation={[0, 0, 0.08]} outlineThickness={0.013} />
          <OutlinedRoundedBox args={[0.23, 0.19, 0.53]} radius={0.07} color={color} position={[0.18, -0.01, 0]} rotation={[0, 0, -0.1]} outlineThickness={0.013} />
          <OutlinedRoundedBox args={[0.54, 0.32, 0.12]} radius={0.045} color={color} position={[0, -0.18, -0.22]} outlineThickness={0.013} />
        </group>
      );

    case 'hair-swept-back':
      return (
        <group position={[0, 0.27, -0.04]}>
          <OutlinedRoundedBox args={[0.55, 0.25, 0.59]} radius={0.09} color={color} rotation={[-0.12, 0, 0]} outlineThickness={0.014} />
          <OutlinedRoundedBox args={[0.1, 0.28, 0.22]} radius={0.035} color={color} position={[-0.25, -0.16, -0.08]} outlineThickness={0.012} />
          <OutlinedRoundedBox args={[0.1, 0.28, 0.22]} radius={0.035} color={color} position={[0.25, -0.16, -0.08]} outlineThickness={0.012} />
        </group>
      );

    case 'hair-wild-einstein':
      return (
        <group position={[0, 0.24, -0.03]}>
          <OutlinedRoundedBox args={[0.72, 0.28, 0.6]} radius={0.11} color={color} outlineThickness={0.014} />
          <OutlinedRoundedBox args={[0.19, 0.36, 0.34]} radius={0.075} color={color} position={[-0.31, -0.14, -0.04]} rotation={[0, 0, 0.16]} outlineThickness={0.013} />
          <OutlinedRoundedBox args={[0.19, 0.36, 0.34]} radius={0.075} color={color} position={[0.31, -0.14, -0.04]} rotation={[0, 0, -0.16]} outlineThickness={0.013} />
          <OutlinedRoundedBox args={[0.58, 0.36, 0.15]} radius={0.06} color={color} position={[0, -0.18, -0.24]} outlineThickness={0.013} />
        </group>
      );

    case 'scholar-cap':
      return (
        <group position={[0, 0.27, 0]}>
          <OutlinedRoundedBox args={[0.56, 0.22, 0.56]} radius={0.08} color={color} surfaceTexture="fabric" outlineThickness={0.014} />
          <OutlinedRoundedBox args={[0.64, 0.08, 0.64]} radius={0.03} color={accentColor} surfaceTexture="fabric" position={[0, -0.08, 0]} outlineThickness={0.012} />
        </group>
      );

    case 'headscarf-draped':
      return (
        <group position={[0, 0.04, -0.04]}>
          <OutlinedRoundedBox args={[0.6, 0.64, 0.56]} radius={0.13} color={color} surfaceTexture="fabric" outlineThickness={0.015} />
          <OutlinedRoundedBox args={[0.62, 0.26, 0.42]} radius={0.08} color={accentColor} surfaceTexture="fabric" position={[0, -0.35, 0.02]} outlineThickness={0.014} />
        </group>
      );

    case 'javanese-udheng-13c':
      // Late 13th-century Singhasari / early Majapahit tied cloth headband & hair bun
      return (
        <group position={[0, 0.22, -0.01]}>
          <OutlinedRoundedBox args={[0.55, 0.22, 0.54]} radius={0.09} color="#1E1815" position={[0, 0.03, -0.02]} outlineThickness={0.013} />
          <OutlinedRoundedBox args={[0.24, 0.22, 0.2]} radius={0.08} color="#1B1512" position={[0, -0.06, -0.3]} outlineThickness={0.012} />
          <OutlinedRoundedBox args={[0.59, 0.13, 0.58]} radius={0.045} color={color} surfaceTexture="fabric" position={[0, -0.01, 0]} outlineThickness={0.013} />
          <OutlinedRoundedBox args={[0.6, 0.035, 0.59]} radius={0.015} color={accentColor} surfaceTexture="fabric" position={[0, -0.055, 0.005]} outlineThickness={0.009} />
          <OutlinedRoundedBox args={[0.14, 0.26, 0.06]} radius={0.02} color={color} surfaceTexture="fabric" position={[-0.07, -0.18, -0.28]} rotation={[0.18, 0, 0.14]} outlineThickness={0.01} />
          <OutlinedRoundedBox args={[0.12, 0.22, 0.06]} radius={0.02} color={accentColor} surfaceTexture="fabric" position={[0.07, -0.16, -0.28]} rotation={[0.16, 0, -0.14]} outlineThickness={0.01} />
        </group>
      );

    case 'javanese-crown-13c':
      // Archaeological 13th-century Singhasari / Kediri tiered royal makuta & jamang
      return (
        <group position={[0, 0.24, -0.01]}>
          <OutlinedRoundedBox args={[0.54, 0.22, 0.53]} radius={0.09} color="#1E1815" position={[0, -0.02, -0.02]} outlineThickness={0.012} />
          <OutlinedRoundedBox args={[0.6, 0.12, 0.59]} radius={0.035} color={color} surfaceTexture="metal" position={[0, -0.02, 0]} outlineThickness={0.013} />
          <OutlinedRoundedBox args={[0.56, 0.06, 0.55]} radius={0.02} color={accentColor} surfaceTexture="fabric" position={[0, 0.06, 0]} outlineThickness={0.011} />
          <OutlinedRoundedBox args={[0.42, 0.15, 0.42]} radius={0.05} color={color} surfaceTexture="metal" position={[0, 0.14, -0.01]} outlineThickness={0.013} />
          <OutlinedRoundedBox args={[0.26, 0.14, 0.26]} radius={0.04} color={color} surfaceTexture="metal" position={[0, 0.26, -0.01]} outlineThickness={0.012} />
          <OutlinedRoundedBox args={[0.12, 0.12, 0.12]} radius={0.03} color={accentColor} surfaceTexture="metal" position={[0, 0.36, -0.01]} outlineThickness={0.01} />
        </group>
      );

    case 'yuan-helmet-13c':
      // 13th-century Yuan Dynasty conical iron-lamellar helmet with ear/neck guards & top plume
      return (
        <group position={[0, 0.25, 0]}>
          <OutlinedRoundedBox args={[0.6, 0.22, 0.6]} radius={0.1} color={color} surfaceTexture="metal" outlineThickness={0.014} />
          <OutlinedRoundedBox args={[0.65, 0.065, 0.65]} radius={0.025} color={accentColor} surfaceTexture="metal" position={[0, -0.08, 0.01]} outlineThickness={0.012} />
          <OutlinedRoundedBox args={[0.42, 0.14, 0.42]} radius={0.06} color={color} surfaceTexture="metal" position={[0, 0.14, 0]} outlineThickness={0.013} />
          <OutlinedRoundedBox args={[0.1, 0.14, 0.1]} radius={0.03} color={accentColor} surfaceTexture="fabric" position={[0, 0.25, 0]} outlineThickness={0.01} />
          <OutlinedRoundedBox args={[0.09, 0.3, 0.32]} radius={0.03} color={accentColor} surfaceTexture="leather" position={[-0.29, -0.22, -0.06]} rotation={[0, 0, 0.1]} outlineThickness={0.011} />
          <OutlinedRoundedBox args={[0.09, 0.3, 0.32]} radius={0.03} color={accentColor} surfaceTexture="leather" position={[0.29, -0.22, -0.06]} rotation={[0, 0, -0.1]} outlineThickness={0.011} />
          <OutlinedRoundedBox args={[0.48, 0.3, 0.09]} radius={0.03} color={accentColor} surfaceTexture="leather" position={[0, -0.22, -0.26]} rotation={[0.12, 0, 0]} outlineThickness={0.011} />
        </group>
      );

    // === v3.5 Theme-Authentic Headgear (+8 styles) ===
    case 'alpine-beanie':
      // Snug ribbed knit expedition beanie with folded cuff and pom-pom
      return (
        <group position={[0, 0.25, -0.01]}>
          <OutlinedSphere
            args={[0.31, 16, 12]}
            color={color}
            surfaceTexture="fabric"
            scale={[1.0, 0.78, 0.96]}
            position={[0, 0.05, 0]}
            outlineThickness={0.014}
          />
          {/* Folded knit cuff */}
          <OutlinedRoundedBox
            args={[0.6, 0.13, 0.58]}
            radius={0.055}
            color={accentColor}
            surfaceTexture="fabric"
            position={[0, -0.07, 0.01]}
            outlineThickness={0.013}
          />
          {/* Top knit pom-pom */}
          <OutlinedSphere
            args={[0.088, 12, 10]}
            color={accentColor}
            surfaceTexture="fabric"
            position={[0, 0.31, -0.02]}
            outlineThickness={0.011}
          />
        </group>
      );

    case 'alpine-hood-goggles':
      // Insulated down parka hood with fur trim + wrap-around snow goggles resting on brow
      return (
        <group position={[0, 0.06, -0.03]}>
          {/* Outer quilted parka hood framing crown, sides & back */}
          <OutlinedRoundedBox
            args={[0.66, 0.68, 0.58]}
            radius={0.16}
            color={color}
            surfaceTexture="quilted-down"
            position={[0, 0.02, -0.04]}
            outlineThickness={0.015}
          />
          {/* Plush fleece/fur front hood trim collar */}
          <OutlinedRoundedBox
            args={[0.64, 0.11, 0.14]}
            radius={0.045}
            color={accentColor}
            surfaceTexture="fabric"
            position={[0, 0.33, 0.2]}
            outlineThickness={0.011}
          />
          <OutlinedRoundedBox
            args={[0.11, 0.58, 0.14]}
            radius={0.045}
            color={accentColor}
            surfaceTexture="fabric"
            position={[-0.29, 0.02, 0.2]}
            outlineThickness={0.011}
          />
          <OutlinedRoundedBox
            args={[0.11, 0.58, 0.14]}
            radius={0.045}
            color={accentColor}
            surfaceTexture="fabric"
            position={[0.29, 0.02, 0.2]}
            outlineThickness={0.011}
          />
          {/* Elastic goggle band */}
          <OutlinedRoundedBox
            args={[0.68, 0.065, 0.56]}
            radius={0.02}
            color="#202630"
            position={[0, 0.22, 0]}
            outlineThickness={0.008}
          />
          {/* Wrap-around glacier goggles perched on forehead */}
          <OutlinedRoundedBox
            args={[0.46, 0.15, 0.12]}
            radius={0.045}
            color="#1F252F"
            position={[0, 0.22, 0.275]}
            outlineThickness={0.01}
          />
          {/* Reflective glacier tint lens */}
          <OutlinedRoundedBox
            args={[0.39, 0.1, 0.04]}
            radius={0.025}
            color="#D9984A"
            position={[0, 0.22, 0.325]}
            outlineLayer="none"
          />
        </group>
      );

    case 'peaked-officer-cap':
      // Structured military/naval officer visor cap with crown, band, metallic emblem & peak
      return (
        <group position={[0, 0.27, 0]}>
          {/* Dark cap band */}
          <OutlinedCylinder
            args={[0.285, 0.285, 0.12, 18]}
            color={accentColor}
            surfaceTexture="fabric"
            position={[0, -0.05, 0]}
            outlineThickness={0.012}
          />
          {/* Flared structured flat crown tilted slightly back */}
          <OutlinedCylinder
            args={[0.35, 0.285, 0.15, 18]}
            color={color}
            surfaceTexture="fabric"
            position={[0, 0.08, -0.02]}
            rotation={[-0.08, 0, 0]}
            outlineThickness={0.014}
          />
          {/* Gold chin-cord & metallic front badge */}
          <OutlinedRoundedBox
            args={[0.38, 0.028, 0.04]}
            radius={0.01}
            color="#D4AF37"
            surfaceTexture="metal"
            position={[0, -0.085, 0.265]}
            outlineLayer="none"
          />
          <OutlinedSphere
            args={[0.045, 10, 8]}
            color="#D4AF37"
            surfaceTexture="metal"
            position={[0, 0.02, 0.295]}
            outlineThickness={0.007}
          />
          {/* Glossy dark peak visor projecting forward */}
          <OutlinedRoundedBox
            args={[0.48, 0.042, 0.26]}
            radius={0.018}
            color="#191D24"
            position={[0, -0.11, 0.25]}
            rotation={[0.22, 0, 0]}
            outlineThickness={0.01}
          />
        </group>
      );

    case 'ww2-helmet-brodie':
      // Iconic shallow wide-brimmed steel Brodie helmet
      return (
        <group position={[0, 0.26, 0]}>
          {/* Wide shallow steel brim */}
          <OutlinedCylinder
            args={[0.44, 0.45, 0.036, 22]}
            color={color}
            surfaceTexture="metal"
            position={[0, -0.075, 0]}
            outlineThickness={0.013}
          />
          {/* Shallow rounded dome bowl */}
          <OutlinedSphere
            args={[0.31, 18, 12]}
            color={color}
            surfaceTexture="metal"
            scale={[1.04, 0.62, 1.04]}
            position={[0, 0.02, 0]}
            outlineThickness={0.014}
          />
          {/* Subtle chinstrap lugs */}
          <OutlinedRoundedBox
            args={[0.04, 0.22, 0.04]}
            radius={0.01}
            color={accentColor}
            surfaceTexture="leather"
            position={[-0.27, -0.22, 0.04]}
            outlineThickness={0.008}
          />
          <OutlinedRoundedBox
            args={[0.04, 0.22, 0.04]}
            radius={0.01}
            color={accentColor}
            surfaceTexture="leather"
            position={[0.27, -0.22, 0.04]}
            outlineThickness={0.008}
          />
        </group>
      );

    case 'mughal-pagri':
      // Aristocratic layered Mughal / South-Asian court turban with gold band & jeweled sarpech plume
      return (
        <group position={[0, 0.25, -0.01]}>
          {/* Base wrapped oval folds */}
          <OutlinedRoundedBox
            args={[0.64, 0.26, 0.62]}
            radius={0.12}
            color={color}
            surfaceTexture="fabric"
            outlineThickness={0.014}
          />
          <OutlinedRoundedBox
            args={[0.54, 0.16, 0.54]}
            radius={0.08}
            color={color}
            surfaceTexture="fabric"
            position={[0, 0.14, -0.02]}
            rotation={[-0.08, 0, 0.05]}
            outlineThickness={0.013}
          />
          {/* Diagonal gold brocade band */}
          <OutlinedRoundedBox
            args={[0.66, 0.085, 0.64]}
            radius={0.035}
            color={accentColor}
            surfaceTexture="fabric"
            position={[0, 0.02, 0.01]}
            rotation={[0.08, 0, -0.14]}
            outlineThickness={0.011}
          />
          {/* Jeweled sarpech brooch + upright feathered kalgi plume */}
          <OutlinedRoundedBox
            args={[0.1, 0.14, 0.05]}
            radius={0.025}
            color="#D4AF37"
            surfaceTexture="metal"
            position={[0.06, 0.12, 0.31]}
            outlineThickness={0.009}
          />
          <OutlinedSphere
            args={[0.032, 10, 8]}
            color="#B52B36"
            position={[0.06, 0.11, 0.34]}
            outlineLayer="none"
          />
          <OutlinedCapsule
            args={[0.03, 0.18, 6, 10]}
            color="#F2ECE0"
            position={[0.07, 0.28, 0.28]}
            rotation={[-0.22, 0, -0.12]}
            outlineThickness={0.008}
          />
        </group>
      );

    case 'headset-comms':
      // Modern aviation / control-room communications headset with padded ear-cups & boom mic
      return (
        <group position={[0, 0.04, 0]}>
          {/* Neat dark hair crown base so head isn't bald under headset */}
          <OutlinedRoundedBox
            args={[0.54, 0.2, 0.53]}
            radius={0.08}
            color="#2B231F"
            position={[0, 0.22, -0.02]}
            outlineThickness={0.012}
          />
          {/* Padded over-head arch band */}
          <OutlinedRoundedBox
            args={[0.62, 0.065, 0.11]}
            radius={0.028}
            color={color}
            position={[0, 0.34, 0]}
            outlineThickness={0.01}
          />
          <OutlinedRoundedBox
            args={[0.055, 0.34, 0.08]}
            radius={0.02}
            color={color}
            position={[-0.3, 0.16, 0]}
            outlineThickness={0.009}
          />
          <OutlinedRoundedBox
            args={[0.055, 0.34, 0.08]}
            radius={0.02}
            color={color}
            position={[0.3, 0.16, 0]}
            outlineThickness={0.009}
          />
          {/* Twin padded ear-cups */}
          <OutlinedCylinder
            args={[0.115, 0.115, 0.09, 16]}
            color={color}
            surfaceTexture="metal"
            position={[-0.295, -0.02, -0.01]}
            rotation={[0, 0, Math.PI / 2]}
            outlineThickness={0.011}
          />
          <OutlinedCylinder
            args={[0.115, 0.115, 0.09, 16]}
            color={color}
            surfaceTexture="metal"
            position={[0.295, -0.02, -0.01]}
            rotation={[0, 0, Math.PI / 2]}
            outlineThickness={0.011}
          />
          <OutlinedCylinder
            args={[0.085, 0.085, 0.03, 14]}
            color={accentColor}
            position={[-0.34, -0.02, -0.01]}
            rotation={[0, 0, Math.PI / 2]}
            outlineLayer="none"
          />
          <OutlinedCylinder
            args={[0.085, 0.085, 0.03, 14]}
            color={accentColor}
            position={[0.34, -0.02, -0.01]}
            rotation={[0, 0, Math.PI / 2]}
            outlineLayer="none"
          />
          {/* Curved boom microphone extending forward toward cheek */}
          <OutlinedCapsule
            args={[0.014, 0.24, 6, 8]}
            color="#20252C"
            position={[0.23, -0.1, 0.14]}
            rotation={[1.25, -0.35, 0.3]}
            outlineThickness={0.006}
          />
          <OutlinedSphere
            args={[0.028, 8, 8]}
            color="#181C22"
            position={[0.14, -0.14, 0.27]}
            outlineThickness={0.006}
          />
        </group>
      );

    case 'fedora-classic':
      // Classic mid-century documentary fedora with pinched crown, hatband & subtle brim
      return (
        <group position={[0, 0.27, 0]}>
          {/* All-around subtly dipped brim */}
          <OutlinedCylinder
            args={[0.45, 0.46, 0.032, 22]}
            color={color}
            surfaceTexture="fabric"
            position={[0, -0.08, 0.01]}
            rotation={[0.06, 0, 0]}
            outlineThickness={0.013}
          />
          {/* Crown body */}
          <OutlinedRoundedBox
            args={[0.5, 0.24, 0.56]}
            radius={0.08}
            color={color}
            surfaceTexture="fabric"
            position={[0, 0.04, -0.01]}
            outlineThickness={0.014}
          />
          {/* Subtle top pinch ridges */}
          <OutlinedRoundedBox
            args={[0.14, 0.05, 0.42]}
            radius={0.02}
            color={color}
            position={[-0.12, 0.16, -0.01]}
            outlineThickness={0.008}
          />
          <OutlinedRoundedBox
            args={[0.14, 0.05, 0.42]}
            radius={0.02}
            color={color}
            position={[0.12, 0.16, -0.01]}
            outlineThickness={0.008}
          />
          {/* Ribbon hatband */}
          <OutlinedRoundedBox
            args={[0.52, 0.065, 0.58]}
            radius={0.025}
            color={accentColor}
            surfaceTexture="fabric"
            position={[0, -0.035, -0.01]}
            outlineThickness={0.01}
          />
        </group>
      );

    case 'ushanka-winter':
      // Cold-weather fur trapper hat with thick front visor & plush ear-flaps
      return (
        <group position={[0, 0.24, -0.01]}>
          {/* Rounded insulated crown */}
          <OutlinedRoundedBox
            args={[0.58, 0.28, 0.56]}
            radius={0.11}
            color={color}
            surfaceTexture="quilted-down"
            position={[0, 0.04, -0.01]}
            outlineThickness={0.014}
          />
          {/* Thick plush fur front panel */}
          <OutlinedRoundedBox
            args={[0.56, 0.24, 0.14]}
            radius={0.055}
            color={accentColor}
            surfaceTexture="fabric"
            position={[0, 0.01, 0.24]}
            outlineThickness={0.013}
          />
          {/* Twin fur ear-flaps hugging sides of head */}
          <OutlinedRoundedBox
            args={[0.13, 0.42, 0.3]}
            radius={0.05}
            color={accentColor}
            surfaceTexture="fabric"
            position={[-0.29, -0.18, -0.02]}
            rotation={[0, 0, 0.08]}
            outlineThickness={0.012}
          />
          <OutlinedRoundedBox
            args={[0.13, 0.42, 0.3]}
            radius={0.05}
            color={accentColor}
            surfaceTexture="fabric"
            position={[0.29, -0.18, -0.02]}
            rotation={[0, 0, -0.08]}
            outlineThickness={0.012}
          />
          {/* Back fur neck guard */}
          <OutlinedRoundedBox
            args={[0.52, 0.28, 0.12]}
            radius={0.045}
            color={accentColor}
            surfaceTexture="fabric"
            position={[0, -0.14, -0.25]}
            outlineThickness={0.011}
          />
        </group>
      );

    default:
      return null;
  }
};
