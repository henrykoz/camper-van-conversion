import { useMemo } from 'react';
import * as THREE from 'three';
import { wallInwardAt } from '../../data/vanSpecs';
import { cargoRibZs } from './RoofEquipment';
import type { WindowOpening } from './PlyLining';

export type LTrackFinish = 'aluminium' | 'black';

export const LTRACK_FINISH_META: Record<
  LTrackFinish,
  { label: string; color: string; metalness: number; roughness: number; slotColor: string }
> = {
  aluminium: {
    label: 'Aluminium',
    color: '#c4cdd8',
    metalness: 0.78,
    roughness: 0.32,
    slotColor: '#2a323d',
  },
  black: {
    label: 'Black',
    color: '#1b2028',
    metalness: 0.45,
    roughness: 0.48,
    slotColor: '#050709',
  },
};

export const LTRACK_WIDTH = 0.036; // 36 mm wide standard flanged airline L-track
export const LTRACK_THICK = 0.01; // 10 mm profile depth
export const CEILING_LTRACK_X = 0.36; // ±360 mm — cleanly flanks the 312 mm Le Mans roof fans
export const FLOOR_LTRACK_XS = [-0.52, -0.22, 0.22, 0.52]; // outer furniture + inner aisle rails
export const WALL_H_LTRACK_YS = [0.42, 0.96, 1.52]; // lower, mid (below window), upper rail heights (m)

/**
 * Procedural scalloped / keyhole airline L-track texture.
 * Repeats along the length (U) with dark circular stud cutouts every ~25 mm.
 */
export function useLTrackTexture(finish: LTrackFinish): THREE.CanvasTexture {
  const slotColor = LTRACK_FINISH_META[finish].slotColor;
  const baseColor = LTRACK_FINISH_META[finish].color;

  return useMemo(() => {
    const w = 512;
    const h = 64;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = baseColor;
    ctx.fillRect(0, 0, w, h);

    // Subtle brushed side rails
    ctx.fillStyle = finish === 'black' ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.28)';
    ctx.fillRect(0, 2, w, 5);
    ctx.fillRect(0, h - 7, w, 5);

    // Center recessed slot groove
    ctx.fillStyle = finish === 'black' ? 'rgba(0,0,0,0.45)' : 'rgba(30,41,59,0.28)';
    ctx.fillRect(0, h * 0.31, w, h * 0.38);

    // Scalloped keyhole stud circles (every 64 px)
    const count = 8;
    const step = w / count;
    ctx.fillStyle = slotColor;
    for (let i = 0; i < count; i++) {
      const cx = i * step + step / 2;
      ctx.beginPath();
      ctx.arc(cx, h / 2, h * 0.28, 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [finish, baseColor, slotColor]);
}

function createStraightRailMat(
  baseTex: THREE.CanvasTexture,
  lengthM: number,
  finish: LTrackFinish,
) {
  const tex = baseTex.clone();
  tex.needsUpdate = true;
  tex.repeat.set(Math.max(1, lengthM / 0.2), 1);
  const meta = LTRACK_FINISH_META[finish];
  return {
    map: tex,
    color: '#ffffff',
    metalness: meta.metalness,
    roughness: meta.roughness,
  };
}

/** Single straight L-track rail running along Z (length) centered at `position`. */
function StraightRailZ({
  position,
  length,
  finish,
  baseTex,
  rotation = [0, 0, 0],
}: {
  position: [number, number, number];
  length: number;
  finish: LTrackFinish;
  baseTex: THREE.CanvasTexture;
  rotation?: [number, number, number];
}) {
  const matProps = useMemo(
    () => createStraightRailMat(baseTex, length, finish),
    [baseTex, length, finish],
  );
  if (length < 0.05) return null;

  return (
    <mesh position={position} rotation={rotation} castShadow receiveShadow>
      <boxGeometry args={[LTRACK_WIDTH, LTRACK_THICK, length]} />
      <meshStandardMaterial {...matProps} />
    </mesh>
  );
}

/** Vertical wall L-track rail contoured to follow the Sprinter inner tumblehome wall. */
function ContouredWallRail({
  sideSign,
  wallX,
  z,
  yStart,
  yEnd,
  height,
  taper,
  inwardOffset,
  finish,
  baseTex,
}: {
  sideSign: 1 | -1;
  wallX: number;
  z: number;
  yStart: number;
  yEnd: number;
  height: number;
  taper: number;
  inwardOffset: number;
  finish: LTrackFinish;
  baseTex: THREE.CanvasTexture;
}) {
  const segments = useMemo(() => {
    const segCount = Math.max(2, Math.round((yEnd - yStart) / 0.18));
    const out: {
      pos: [number, number, number];
      rotZ: number;
      len: number;
    }[] = [];
    for (let i = 0; i < segCount; i++) {
      const y0 = yStart + ((yEnd - yStart) * i) / segCount;
      const y1 = yStart + ((yEnd - yStart) * (i + 1)) / segCount;
      const in0 = wallInwardAt(Math.max(0, y0), height, taper);
      const in1 = wallInwardAt(Math.max(0, y1), height, taper);
      const x0 = wallX - sideSign * (in0 + inwardOffset);
      const x1 = wallX - sideSign * (in1 + inwardOffset);
      const dy = y1 - y0;
      const dx = x1 - x0;
      const len = Math.hypot(dx, dy);
      const rotZ = -Math.atan2(dx, dy);
      out.push({
        pos: [(x0 + x1) / 2, (y0 + y1) / 2, z],
        rotZ,
        len: len + 0.002,
      });
    }
    return out;
  }, [sideSign, wallX, z, yStart, yEnd, height, taper, inwardOffset]);

  const meta = LTRACK_FINISH_META[finish];
  const tex = useMemo(() => {
    const t = baseTex.clone();
    t.needsUpdate = true;
    t.repeat.set(1, 1);
    return t;
  }, [baseTex]);

  if (yEnd - yStart < 0.06) return null;

  return (
    <group>
      {segments.map((s, idx) => (
        <mesh key={idx} position={s.pos} rotation={[0, 0, s.rotZ]} castShadow>
          <boxGeometry args={[LTRACK_THICK, s.len, LTRACK_WIDTH]} />
          <meshStandardMaterial
            map={tex}
            color={meta.color}
            metalness={meta.metalness}
            roughness={meta.roughness}
          />
        </mesh>
      ))}
    </group>
  );
}

/** Splits a [start, end] span around any overlapping cutout [c0, c1] intervals. */
function splitSpan(
  start: number,
  end: number,
  cutouts: [number, number][],
): [number, number][] {
  let spans: [number, number][] = [[start, end]];
  for (const [c0, c1] of cutouts) {
    const next: [number, number][] = [];
    for (const [s0, s1] of spans) {
      if (c1 <= s0 || c0 >= s1) {
        next.push([s0, s1]);
      } else {
        if (c0 > s0 + 0.04) next.push([s0, c0]);
        if (c1 < s1 - 0.04) next.push([c1, s1]);
      }
    }
    spans = next;
  }
  return spans;
}

export interface LTrackSystemProps {
  width: number;
  length: number;
  height: number;
  roofWidth: number;
  crownH: number;
  taper: number;
  floorY: number;
  showWallLining: boolean;
  showCeilingLining: boolean;
  slidingDoorSide: 'left' | 'right';
  doorStart: number;
  doorWidth: number;
  windows: WindowOpening[];
  rearWindowSide?: 'left' | 'right';
  finish: LTrackFinish;
  showFloor: boolean;
  showWalls: boolean;
  showCeiling: boolean;
}

export function LTrackSystem({
  width,
  length,
  height,
  roofWidth,
  crownH,
  taper,
  floorY,
  showWallLining,
  showCeilingLining,
  slidingDoorSide,
  doorStart,
  doorWidth,
  windows,
  rearWindowSide = 'right',
  finish,
  showFloor,
  showWalls,
  showCeiling,
}: LTrackSystemProps) {
  const baseTex = useLTrackTexture(finish);
  const ribs = useMemo(() => cargoRibZs(length), [length]);
  const halfW = width / 2;
  const meta = LTRACK_FINISH_META[finish];

  // Sit flush on ply lining face (48 + 6 mm = 54 mm) or bare ribs (42 mm)
  const wallInwardOffset = showWallLining ? 0.056 : 0.044;
  // Ceiling ply underside: H + 0.02 + archY - 0.034 - 0.006
  const panelHalf = (roofWidth - 0.02) / 2;
  const ceilingRailYAt = (x: number) => {
    const u = Math.max(-1, Math.min(1, x / panelHalf));
    const archY = crownH * (1 - 0.35 * u * u);
    const liningDrop = showCeilingLining ? 0.04 : 0.008;
    return height + 0.02 + archY - liningDrop - LTRACK_THICK / 2;
  };

  const ceilingCrossRailZs = useMemo(
    () => [ribs[2], ribs[3], ribs[5]].filter((z) => z > 0.2 && z < length - 0.05),
    [ribs, length],
  );

  const railLen = length - 0.08;

  return (
    <group name={`l-track-system-${finish}`}>
      {/* FLOOR L-TRACKS (lengthwise flush/low-profile rails sitting on finished cargo floor) */}
      {showFloor && (
        <group name="l-track-floor">
          {FLOOR_LTRACK_XS.map((rx) => (
            <StraightRailZ
              key={`floor-rail-${rx}`}
              position={[rx, floorY + LTRACK_THICK * 0.3, length / 2]}
              length={railLen}
              finish={finish}
              baseTex={baseTex}
            />
          ))}
        </group>
      )}

      {/* WALL L-TRACKS (vertical rib tracks + 3 horizontal tiers, contoured to Sprinter wall) */}
      {showWalls && (
        <group name="l-track-walls">
          {([-1, 1] as const).map((sideSign) => {
            const wallX = sideSign * halfW;
            const isDoorSide =
              (slidingDoorSide === 'left' && sideSign === -1) ||
              (slidingDoorSide === 'right' && sideSign === 1);
            const hasRearWindow =
              (rearWindowSide === 'left' && sideSign === -1) ||
              (rearWindowSide === 'right' && sideSign === 1);
            const sideWindows = hasRearWindow ? windows : windows.filter((w) => w.z < 1.8);

            const doorCutout: [number, number][] = isDoorSide
              ? [[doorStart - 0.02, doorStart + doorWidth + 0.02]]
              : [];

            // Vertical tracks along each structural rib
            const activeRibs = ribs.filter(
              (rz) =>
                !isDoorSide || rz < doorStart - 0.03 || rz > doorStart + doorWidth + 0.03,
            );

            return (
              <group key={`wall-tracks-${sideSign}`}>
                {/* Vertical tracks */}
                {activeRibs.map((rz) => {
                  const winCutouts: [number, number][] = sideWindows
                    .filter((w) => Math.abs(w.z - rz) < w.length / 2 + 0.02)
                    .map((w) => [w.y - w.height / 2 - 0.02, w.y + w.height / 2 + 0.02]);
                  const ySpans = splitSpan(floorY + 0.04, height - 0.04, winCutouts);
                  return ySpans.map(([y0, y1], i) => (
                    <ContouredWallRail
                      key={`v-${sideSign}-${rz}-${i}`}
                      sideSign={sideSign}
                      wallX={wallX}
                      z={rz}
                      yStart={y0}
                      yEnd={y1}
                      height={height}
                      taper={taper}
                      inwardOffset={wallInwardOffset}
                      finish={finish}
                      baseTex={baseTex}
                    />
                  ));
                })}

                {/* Horizontal tracks */}
                {WALL_H_LTRACK_YS.map((rawY) => {
                  const y = rawY + (rawY < 0.8 ? floorY : 0);
                  const winCutouts: [number, number][] = sideWindows
                    .filter((w) => Math.abs(w.y - y) < w.height / 2 + 0.03)
                    .map((w) => [w.z - w.length / 2 - 0.02, w.z + w.length / 2 + 0.02]);
                  const zSpans = splitSpan(0.05, length - 0.05, [...doorCutout, ...winCutouts]);
                  const inward = wallInwardAt(Math.max(0, y), height, taper);
                  const x = wallX - sideSign * (inward + wallInwardOffset);
                  return zSpans.map(([z0, z1], i) => (
                    <StraightRailZ
                      key={`h-${sideSign}-${rawY}-${i}`}
                      position={[x, y, (z0 + z1) / 2]}
                      length={z1 - z0}
                      finish={finish}
                      baseTex={baseTex}
                      rotation={[0, 0, Math.PI / 2]}
                    />
                  ));
                })}
              </group>
            );
          })}
        </group>
      )}

      {/* CEILING L-TRACKS (2 lengthwise rails flanking roof fans + optional rib cross-ties) */}
      {showCeiling && (
        <group name="l-track-ceiling">
          {([-CEILING_LTRACK_X, CEILING_LTRACK_X] as const).map((rx) => (
            <StraightRailZ
              key={`ceil-rail-${rx}`}
              position={[rx, ceilingRailYAt(rx), length / 2]}
              length={railLen}
              finish={finish}
              baseTex={baseTex}
            />
          ))}

          {/* Cross-tie rails connecting left & right ceiling tracks at clear ribs */}
          {ceilingCrossRailZs.map((rz) => (
            <mesh
              key={`ceil-cross-${rz}`}
              position={[0, ceilingRailYAt(0) + 0.002, rz]}
              castShadow
            >
              <boxGeometry args={[CEILING_LTRACK_X * 2 - LTRACK_WIDTH, LTRACK_THICK * 0.85, LTRACK_WIDTH]} />
              <meshStandardMaterial
                color={meta.color}
                metalness={meta.metalness}
                roughness={meta.roughness}
              />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}
