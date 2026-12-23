import type React from 'react';
import type { InteriorRoomSpec } from '../../schema/storyboard';
import { BTD_COLORS } from '../core/brandTokens';
import { OutlinedCylinder, OutlinedRoundedBox } from '../core/materials';
import { VolumetricLightCone } from './VolumetricLightCone';

const WINDOW_SKY_COLORS: Record<
  NonNullable<InteriorRoomSpec['timeOfDay']>,
  { sky: string; glow: string; shaftColor: string; shaftMultiplier: number }
> = {
  afternoon: {
    sky: '#EBC897',
    glow: '#FFF0CE',
    shaftColor: '#F7D7A4',
    shaftMultiplier: 1.0,
  },
  fajr: {
    sky: BTD_COLORS.fajrHorizonBlue,
    glow: BTD_COLORS.fajrApricot,
    shaftColor: BTD_COLORS.fajrApricot,
    shaftMultiplier: 0.85,
  },
  night: {
    sky: '#111B33',
    glow: '#3B527A',
    shaftColor: '#7EA2D6',
    shaftMultiplier: 0.55,
  },
};

/**
 * v3.4 Modular Stylized Cel-Shaded Interior Room Kit:
 * Provides instant documentary indoor staging (walls with wainscoting, time-of-day framed window
 * with diagonal VolumetricLightCone shaft, study desk with chair, and archive bookshelf)
 * for diplomacy, manuscript study, science, and historical indoor storytelling.
 */
export const InteriorRoomKit: React.FC<{ spec: InteriorRoomSpec }> = ({ spec }) => {
  const position = spec.position ?? [0, 0, 0];
  const width = spec.width ?? 8.4;
  const depth = spec.depth ?? 7.2;
  const height = spec.height ?? 4.2;
  const timeOfDay = spec.timeOfDay ?? 'afternoon';
  const wallColor =
    spec.wallColor ?? (timeOfDay === 'night' ? '#4C566A' : '#DDD2BF');
  const floorColor =
    spec.floorColor ?? (timeOfDay === 'night' ? '#3B3028' : '#A98A68');
  const trimColor =
    spec.trimColor ?? (timeOfDay === 'night' ? '#2A2320' : '#6A4E37');
  const windowSide = spec.windowSide ?? 'left';
  const withWindow = spec.withWindow ?? true;
  const withWindowLightShaft = spec.withWindowLightShaft ?? true;
  const withDesk = spec.withDesk ?? true;
  const withBookshelf = spec.withBookshelf ?? true;
  const deskPos = spec.deskPosition ?? [0, 0, -0.8];

  const sky = WINDOW_SKY_COLORS[timeOfDay];
  const halfW = width * 0.5;
  const halfD = depth * 0.5;
  const wallThick = 0.22;

  const renderWindowFrame = (
    pos: [number, number, number],
    rotY: number,
    shaftDir: [number, number, number]
  ) => (
    <group position={pos} rotation={[0, rotY, 0]}>
      {/* Luminous time-of-day glass pane */}
      <OutlinedRoundedBox
        args={[1.85, 1.55, 0.06]}
        radius={0.01}
        color={sky.sky}
        emissive={sky.glow}
        emissiveIntensity={timeOfDay === 'night' ? 0.35 : 0.72}
        outlineLayer="none"
        castShadow={false}
        receiveShadow={false}
      />
      {/* Outer window wooden frame */}
      <OutlinedRoundedBox
        args={[2.02, 0.12, 0.14]}
        radius={0.015}
        color={trimColor}
        surfaceTexture="wood"
        position={[0, 0.82, 0.04]}
        outlineLayer="environment"
        creaseThresholdDeg={32}
        creaseOpacity={0.25}
      />
      <OutlinedRoundedBox
        args={[2.06, 0.14, 0.2]}
        radius={0.015}
        color={trimColor}
        surfaceTexture="wood"
        position={[0, -0.82, 0.06]}
        outlineLayer="environment"
        creaseThresholdDeg={32}
        creaseOpacity={0.25}
      />
      <OutlinedRoundedBox
        args={[0.12, 1.62, 0.14]}
        radius={0.015}
        color={trimColor}
        surfaceTexture="wood"
        position={[-0.95, 0, 0.04]}
        outlineLayer="environment"
      />
      <OutlinedRoundedBox
        args={[0.12, 1.62, 0.14]}
        radius={0.015}
        color={trimColor}
        surfaceTexture="wood"
        position={[0.95, 0, 0.04]}
        outlineLayer="environment"
      />
      {/* Mullion crossbars */}
      <OutlinedRoundedBox
        args={[0.07, 1.56, 0.1]}
        radius={0.01}
        color={trimColor}
        position={[0, 0, 0.04]}
        outlineLayer="none"
      />
      <OutlinedRoundedBox
        args={[1.86, 0.07, 0.1]}
        radius={0.01}
        color={trimColor}
        position={[0, 0.08, 0.04]}
        outlineLayer="none"
      />
      {/* Diagonal sun / moonlight volumetric shaft entering room */}
      {withWindowLightShaft ? (
        <VolumetricLightCone
          position={[0, 0.1, 0.18]}
          rotation={shaftDir}
          length={4.6}
          radius={1.45}
          color={sky.shaftColor}
          opacityMultiplier={sky.shaftMultiplier}
        />
      ) : null}
    </group>
  );

  return (
    <group position={position}>
      {/* FLOOR SLAB */}
      <OutlinedRoundedBox
        args={[width, 0.12, depth]}
        radius={0.01}
        color={floorColor}
        surfaceTexture="wood"
        textureRepeat={[4, 4]}
        position={[0, -0.06, 0]}
        outlineLayer="none"
        castShadow={false}
      />

      {/* BACK WALL + WAINSCOTING DADO */}
      <group position={[0, height * 0.5, -halfD]}>
        <OutlinedRoundedBox
          args={[width, height, wallThick]}
          radius={0.02}
          color={wallColor}
          surfaceTexture="concrete"
          textureRepeat={[3, 2]}
          outlineLayer="none"
          castShadow={false}
        />
        <OutlinedRoundedBox
          args={[width, 0.92, wallThick + 0.04]}
          radius={0.01}
          color={trimColor}
          surfaceTexture="wood"
          position={[0, -height * 0.5 + 0.46, 0.02]}
          outlineLayer="none"
          castShadow={false}
        />
      </group>

      {/* LEFT WALL */}
      <group position={[-halfW, height * 0.5, 0]}>
        <OutlinedRoundedBox
          args={[wallThick, height, depth]}
          radius={0.02}
          color={wallColor}
          surfaceTexture="concrete"
          textureRepeat={[3, 2]}
          outlineLayer="none"
          castShadow={false}
        />
        <OutlinedRoundedBox
          args={[wallThick + 0.04, 0.92, depth]}
          radius={0.01}
          color={trimColor}
          surfaceTexture="wood"
          position={[0.02, -height * 0.5 + 0.46, 0]}
          outlineLayer="none"
          castShadow={false}
        />
      </group>

      {/* RIGHT WALL */}
      <group position={[halfW, height * 0.5, 0]}>
        <OutlinedRoundedBox
          args={[wallThick, height, depth]}
          radius={0.02}
          color={wallColor}
          surfaceTexture="concrete"
          textureRepeat={[3, 2]}
          outlineLayer="none"
          castShadow={false}
        />
        <OutlinedRoundedBox
          args={[wallThick + 0.04, 0.92, depth]}
          radius={0.01}
          color={trimColor}
          surfaceTexture="wood"
          position={[-0.02, -height * 0.5 + 0.46, 0]}
          outlineLayer="none"
          castShadow={false}
        />
      </group>

      {/* FRAMED WINDOW WITH TIME-OF-DAY SKY & LIGHT SHAFT */}
      {withWindow && windowSide === 'left'
        ? renderWindowFrame([-halfW + 0.14, 2.25, -0.4], Math.PI / 2, [0.48, 0, -0.58])
        : null}
      {withWindow && windowSide === 'right'
        ? renderWindowFrame([halfW - 0.14, 2.25, -0.4], -Math.PI / 2, [0.48, 0, 0.58])
        : null}
      {withWindow && windowSide === 'back'
        ? renderWindowFrame([-1.3, 2.25, -halfD + 0.14], 0, [0.62, 0, 0])
        : null}

      {/* STUDY DESK & STOOL */}
      {withDesk ? (
        <group position={deskPos}>
          {/* Tabletop with subtle internal crease lines */}
          <OutlinedRoundedBox
            args={[1.85, 0.1, 0.96]}
            radius={0.02}
            color="#8A6343"
            surfaceTexture="wood"
            position={[0, 0.76, 0]}
            outlineLayer="prop"
            outlineThickness={0.011}
            creaseThresholdDeg={30}
            creaseOpacity={0.28}
          />
          {/* 4 Desk Legs */}
          {[
            [-0.82, 0.36, -0.38],
            [0.82, 0.36, -0.38],
            [-0.82, 0.36, 0.38],
            [0.82, 0.36, 0.38],
          ].map((leg, i) => (
            <OutlinedRoundedBox
              key={i}
              args={[0.1, 0.72, 0.1]}
              radius={0.015}
              color={trimColor}
              surfaceTexture="wood"
              position={leg as [number, number, number]}
              outlineLayer="prop"
              outlineThickness={0.01}
            />
          ))}
          {/* Warm desk candle / brass oil lamp */}
          <group position={[0.64, 0.81, -0.22]}>
            <OutlinedCylinder
              args={[0.07, 0.09, 0.08, 12]}
              color="#B88948"
              surfaceTexture="metal"
              position={[0, 0.04, 0]}
              outlineLayer="prop"
              outlineThickness={0.008}
            />
            <OutlinedCylinder
              args={[0.032, 0.034, 0.16, 10]}
              color="#F2EAD9"
              position={[0, 0.15, 0]}
              outlineLayer="none"
            />
            <OutlinedRoundedBox
              args={[0.045, 0.07, 0.045]}
              radius={0.018}
              color="#FFD584"
              emissive="#F59B42"
              emissiveIntensity={timeOfDay === 'night' ? 1.8 : 0.65}
              position={[0, 0.27, 0]}
              outlineLayer="none"
              castShadow={false}
            />
          </group>
          {/* Matching wooden chair tucked behind desk */}
          <group position={[0, 0, -0.78]}>
            <OutlinedRoundedBox
              args={[0.56, 0.08, 0.52]}
              radius={0.02}
              color="#7B563A"
              surfaceTexture="wood"
              position={[0, 0.44, 0]}
              outlineLayer="prop"
              creaseThresholdDeg={32}
            />
            <OutlinedRoundedBox
              args={[0.54, 0.62, 0.08]}
              radius={0.02}
              color="#7B563A"
              surfaceTexture="wood"
              position={[0, 0.78, -0.22]}
              outlineLayer="prop"
              creaseThresholdDeg={32}
            />
            {[
              [-0.22, 0.21, -0.2],
              [0.22, 0.21, -0.2],
              [-0.22, 0.21, 0.2],
              [0.22, 0.21, 0.2],
            ].map((leg, i) => (
              <OutlinedRoundedBox
                key={i}
                args={[0.07, 0.42, 0.07]}
                radius={0.01}
                color={trimColor}
                position={leg as [number, number, number]}
                outlineLayer="prop"
                outlineThickness={0.008}
              />
            ))}
          </group>
        </group>
      ) : null}

      {/* ARCHIVE BOOKSHELF / MANUSCRIPT RACK */}
      {withBookshelf ? (
        <group position={[2.25, 0, -halfD + 0.42]}>
          <OutlinedRoundedBox
            args={[1.65, 2.35, 0.42]}
            radius={0.025}
            color={trimColor}
            surfaceTexture="wood"
            position={[0, 1.175, 0]}
            outlineLayer="environment"
            outlineThickness={0.011}
            creaseThresholdDeg={32}
            creaseOpacity={0.26}
          />
          {[0.55, 1.15, 1.75].map((shelfY, idx) => (
            <group key={idx} position={[0, shelfY, 0.04]}>
              <OutlinedRoundedBox
                args={[1.48, 0.06, 0.36]}
                radius={0.01}
                color="#8A6343"
                outlineLayer="none"
              />
              {/* Stylized historical book volumes */}
              {[
                { x: -0.52, w: 0.14, h: 0.34, c: '#8F3E32' },
                { x: -0.36, w: 0.12, h: 0.3, c: '#2E4369' },
                { x: -0.2, w: 0.15, h: 0.36, c: '#9E7840' },
                { x: 0.05, w: 0.16, h: 0.32, c: '#445C4B' },
                { x: 0.24, w: 0.13, h: 0.35, c: '#6B4938' },
                { x: 0.44, w: 0.18, h: 0.28, c: '#C7A97C' },
              ].map((bk, bIdx) => (
                <OutlinedRoundedBox
                  key={bIdx}
                  args={[bk.w, bk.h, 0.26]}
                  radius={0.012}
                  color={bk.c}
                  position={[bk.x, bk.h * 0.5 + 0.03, 0.03]}
                  outlineLayer="environment"
                  outlineThickness={0.008}
                />
              ))}
            </group>
          ))}
        </group>
      ) : null}
    </group>
  );
};
