import type React from 'react';
import { useMemo } from 'react';
import * as THREE from 'three';
import type { AviationPresetId, ScaleComparisonSpec } from '../../schema/tech';
import { AIRCRAFT_SPECS, AircraftFactory } from '../vehicles/aviation';
import { GroundTechFactory } from '../vehicles/ground';
import { NavalVesselFactory } from '../vehicles/maritime';

const AVIATION_SET = new Set<string>(['f22', 'f35', 'j20', 'su57', 'b2', 'b777', 'a380']);
const NAVAL_SET = new Set<string>(['destroyer', 'aircraft-carrier', 'nuclear-submarine']);

/**
 * Pure scale layout calculator for `ScaleComparisonRig` (unit-testable).
 * Normalizes each vehicle's model span to exact real-world meter proportions (`realMeters`)
 * and spaces them cleanly along the X or Z blueprint grid without overlapping wingtips.
 */
export function computeScaleComparisonLayout(spec: ScaleComparisonSpec): Array<{
  entityId: string;
  preset: ScaleComparisonSpec['items'][number]['preset'];
  label: string;
  realMeters: number;
  worldScale: number;
  worldSpan: number;
  position: [number, number, number];
}> {
  const maxMeters = Math.max(10, ...spec.items.map((it) => it.realMeters));
  // Normalize largest vehicle to ~5.4 world units unless custom metersPerUnit is supplied
  const metersPerUnit = spec.metersPerUnit ?? maxMeters / 5.4;

  const sized = spec.items.map((item) => {
    const baseSpanUnits = AVIATION_SET.has(item.preset)
      ? AIRCRAFT_SPECS[item.preset as AviationPresetId].modelSpanUnits
      : 4.5;
    const targetWorldSpan = item.realMeters / metersPerUnit;
    const worldScale = targetWorldSpan / baseSpanUnits;
    return {
      ...item,
      worldScale,
      worldSpan: targetWorldSpan,
    };
  });

  // Arrange stacked cleanly along Z (top-down / isometric vertical-friendly layout for 9:16!)
  const gap = 0.88;
  const totalDepth =
    sized.reduce((acc, s) => acc + Math.max(1.15, s.worldSpan * 0.58), 0) +
    Math.max(0, sized.length - 1) * gap;

  let cursorZ = -totalDepth * 0.52;
  return sized.map((s) => {
    const depthFootprint = Math.max(1.15, s.worldSpan * 0.58);
    const z = cursorZ + depthFootprint * 0.5;
    cursorZ += depthFootprint + gap;
    return {
      entityId: s.entityId,
      preset: s.preset,
      label: s.label,
      realMeters: s.realMeters,
      worldScale: s.worldScale,
      worldSpan: s.worldSpan,
      position: [0, 0.35, z] as [number, number, number],
    };
  });
}

/**
 * Precision 3D Scale Comparison Stage (v3.2):
 * Places multiple aircraft/vehicles side-by-side at exact proportional real-world sizes
 * (e.g. Airbus A380 79.8m vs Boeing 777 64.8m vs B-2 Spirit 52.4m vs F-22 Raptor 13.6m)
 * with glowing blueprint span ruler bars under each silhouette.
 */
export const ScaleComparisonRig: React.FC<{
  spec: ScaleComparisonSpec;
  progress?: number;
  timeSec?: number;
}> = ({ spec, progress = 0, timeSec = 0 }) => {
  const layout = useMemo(() => computeScaleComparisonLayout(spec), [spec]);
  const tickGeo = useMemo(() => new THREE.BoxGeometry(0.05, 0.04, 0.36), []);

  return (
    <group>
      {layout.map((entry, idx) => {
        const item = spec.items[idx];
        const barGeo = new THREE.BoxGeometry(entry.worldSpan, 0.03, 0.05);
        return (
          <group key={entry.entityId} position={entry.position}>
            <group scale={entry.worldScale}>
              {AVIATION_SET.has(entry.preset) ? (
                <AircraftFactory
                  preset={entry.preset as AviationPresetId}
                  livery={item.livery}
                  progress={progress}
                  timeSec={timeSec}
                />
              ) : NAVAL_SET.has(entry.preset) ? (
                <NavalVesselFactory
                  preset={entry.preset as 'destroyer' | 'aircraft-carrier' | 'nuclear-submarine'}
                  livery={item.livery}
                  progress={progress}
                  timeSec={timeSec}
                  showWake={false}
                />
              ) : (
                <GroundTechFactory
                  preset={entry.preset as 'mbt-tank' | 'sam-launcher' | 'radar-station' | 'uav-drone'}
                  livery={item.livery}
                  progress={progress}
                  timeSec={timeSec}
                />
              )}
            </group>

            {/* Glowing Blueprint Wingspan Dimension Ruler Bar */}
            {spec.showRulers !== false ? (
              <group position={[0, -0.28, entry.worldSpan * 0.32 + 0.55]}>
                <mesh geometry={barGeo}>
                  <meshBasicMaterial color="#48C8FF" transparent opacity={0.85} />
                </mesh>
                <mesh geometry={tickGeo} position={[-entry.worldSpan * 0.5, 0, 0]}>
                  <meshBasicMaterial color="#F5B44C" />
                </mesh>
                <mesh geometry={tickGeo} position={[entry.worldSpan * 0.5, 0, 0]}>
                  <meshBasicMaterial color="#F5B44C" />
                </mesh>
              </group>
            ) : null}
          </group>
        );
      })}
    </group>
  );
};
