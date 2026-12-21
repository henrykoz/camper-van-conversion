import { useMemo } from 'react';
import * as THREE from 'three';
import { Edges } from '@react-three/drei';
import { wallInwardAt } from '../../data/vanSpecs';
import { ShellVisibilityMode } from '../../store/useVanStore';
import { cargoRibZs } from './RoofEquipment';

export type PlyFinish = 'natural' | 'clearCoat' | 'lightWash';
export type KitchenFinish = PlyFinish | 'darkSlate';
/** Wall & ceiling panel material: matches ply coat, stretch carpet upholstery, or slatted acoustic panels. */
export type LiningMaterial = 'ply' | 'grey' | 'silver' | 'cream' | 'slatted';
/** Countertop & Lagun/pedestal tabletop finish options. */
export type WorktopFinish = 'oak' | 'walnut' | 'birch' | 'slate' | 'white';

export const WORKTOP_FINISH_META: Record<
  WorktopFinish,
  { label: string; color: string; roughness: number; textured: boolean }
> = {
  oak: { label: 'Oak', color: '#d6b98c', roughness: 0.58, textured: true },
  walnut: { label: 'Walnut', color: '#7a5438', roughness: 0.52, textured: true },
  birch: { label: 'Birch', color: '#e2d2b0', roughness: 0.62, textured: true },
  slate: { label: 'Slate', color: '#334155', roughness: 0.65, textured: false },
  white: { label: 'White', color: '#e8e4dc', roughness: 0.55, textured: false },
};

/** Easy-clean, stain-resistant campervan cushion upholstery choices. */
export type CushionMaterial = 'slate' | 'graphite' | 'olive' | 'tan';

export const CUSHION_MATERIAL_META: Record<
  CushionMaterial,
  { label: string; color: string; roughness: number; textured: boolean }
> = {
  slate: { label: 'Slate', color: '#64748b', roughness: 0.9, textured: true },
  graphite: { label: 'Graphite', color: '#474e58', roughness: 0.92, textured: true },
  olive: { label: 'Olive', color: '#5c6652', roughness: 0.91, textured: true },
  tan: { label: 'Tan Vinyl', color: '#8b6546', roughness: 0.55, textured: false },
};

export const PLY_FINISH_META: Record<
  PlyFinish,
  { label: string; color: string; roughness: number; tint: string }
> = {
  natural: {
    label: 'Natural',
    color: '#d7b889',
    roughness: 0.78,
    tint: '#e2c598',
  },
  clearCoat: {
    label: 'Clear Coat',
    color: '#c89e64',
    roughness: 0.42,
    tint: '#d9b075',
  },
  lightWash: {
    label: 'Light Wash',
    color: '#e0d6c5',
    roughness: 0.72,
    tint: '#ece4d6',
  },
};

export const LINING_MATERIAL_META: Record<
  LiningMaterial,
  { label: string; color: string; edge: string; kind: 'ply' | 'carpet' | 'slatted' }
> = {
  ply: { label: 'Ply', color: '#d7b889', edge: '#785a32', kind: 'ply' },
  grey: { label: 'Grey', color: '#6b7280', edge: '#464d59', kind: 'carpet' },
  silver: { label: 'Silver', color: '#adb5c0', edge: '#7a838f', kind: 'carpet' },
  cream: { label: 'Cream', color: '#dcd5c7', edge: '#9e9585', kind: 'carpet' },
  slatted: { label: 'Slatted', color: '#d8b98a', edge: '#181c22', kind: 'slatted' },
};

export const KITCHEN_FINISH_META: Record<
  KitchenFinish,
  { label: string; color: string; roughness: number; tint: string; textured: boolean }
> = {
  natural: { ...PLY_FINISH_META.natural, textured: true },
  clearCoat: { ...PLY_FINISH_META.clearCoat, textured: true },
  lightWash: { ...PLY_FINISH_META.lightWash, textured: true },
  darkSlate: {
    label: 'Dark Slate',
    color: '#334155',
    roughness: 0.7,
    tint: '#334155',
    textured: false,
  },
};

export interface WindowOpening {
  z: number; // center Z (m)
  y: number; // center Y (m)
  length: number; // along Z (m)
  height: number; // along Y (m)
}

const PLY_T = 0.006; // 6 mm marine plywood
const RIB_DEPTH = 0.042; // 42 mm internal steel ribs in ESprinterShell
const PLY_OFFSET = RIB_DEPTH + 0.006; // 48 mm -> guaranteed zero rib bleed-through on curved walls
const INSULATION_T = RIB_DEPTH - 0.005; // 37 mm (rib depth minus 5 mm air gap)
const SEAM_GAP = 0.003; // crisp 3 mm shadow seam between large removable panels

// G&C Le Mans roof fan cutout dimensions (312 W × 385 D mm)
const FAN_CUTOUT = { width: 0.312, length: 0.385, radius: 0.03 };
const CEILING_PLY_DROP = 0.034; // sits cleanly below ceiling insulation (28 mm) + 6 mm ply
const CEILING_INSULATION_T = 0.028; // 28 mm roof insulation strictly above the 6 mm ply

/**
 * Procedural marine-plywood wood grain texture (no external assets).
 */
export function useMarinePlyTexture(): THREE.CanvasTexture {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#f2e8d5';
    ctx.fillRect(0, 0, 512, 512);

    let seed = 42;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let y = 0; y < 512; y += 2) {
      const wave = Math.sin(y * 0.045) * 0.5 + Math.sin(y * 0.13) * 0.3;
      const alpha = 0.03 + Math.abs(wave) * 0.055 + rand() * 0.025;
      ctx.fillStyle = wave > 0 ? `rgba(140, 96, 48, ${alpha})` : `rgba(255, 248, 232, ${alpha})`;
      ctx.fillRect(0, y, 512, 2 + Math.floor(rand() * 2));
    }

    for (let i = 0; i < 420; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const len = 30 + rand() * 110;
      const alpha = 0.04 + rand() * 0.07;
      ctx.strokeStyle = `rgba(110, 74, 38, ${alpha})`;
      ctx.lineWidth = 0.6 + rand() * 1.1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(
        x + len * 0.33,
        y + (rand() - 0.5) * 4,
        x + len * 0.66,
        y + (rand() - 0.5) * 4,
        x + len,
        y + (rand() - 0.5) * 3,
      );
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1.2, 1.2);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);
}

/**
 * Procedural 4-way stretch needle-punch carpet / upholstery felt texture.
 */
export function useUpholsteryTexture(): THREE.CanvasTexture {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#dcdcdc';
    ctx.fillRect(0, 0, 256, 256);

    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    // Subtle speckled felt / carpet pile
    for (let i = 0; i < 6500; i++) {
      const x = rand() * 256;
      const y = rand() * 256;
      const light = rand() > 0.5;
      ctx.fillStyle = light ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.14)';
      ctx.fillRect(x, y, 2, 1 + Math.floor(rand() * 2));
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);
}

/**
 * Procedural acoustic wood-slat panel texture with deep matte black felt gaps between slats.
 * Pass `vertical = true` for textures mapped where shape X runs crosswise (e.g. ceiling panels)
 * so the slats run lengthwise front-to-back along Z.
 */
export function useSlattedTexture(vertical = false): THREE.CanvasTexture {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    // Deep matte black acoustic felt backing
    ctx.fillStyle = '#12151a';
    ctx.fillRect(0, 0, 512, 512);

    const slatCount = 12;
    const pitch = 512 / slatCount;
    const gap = pitch * 0.28; // crisp black gap (~12 mm black reveal between slats)
    const slatW = pitch - gap;

    let seed = 99;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < slatCount; i++) {
      const pos = i * pitch + gap / 2;
      const shade = 212 + Math.floor((rand() - 0.5) * 24);
      ctx.fillStyle = `rgb(${shade}, ${Math.floor(shade * 0.85)}, ${Math.floor(shade * 0.65)})`;
      if (vertical) {
        ctx.fillRect(pos, 0, slatW, 512);
      } else {
        ctx.fillRect(0, pos, 512, slatW);
      }

      // Subtle wood grain lines along each slat
      for (let g = 0; g < 18; g++) {
        const gp = pos + rand() * slatW;
        ctx.fillStyle = `rgba(110, 74, 38, ${0.04 + rand() * 0.08})`;
        if (vertical) {
          ctx.fillRect(gp, 0, 1 + rand(), 512);
        } else {
          ctx.fillRect(0, gp, 512, 1 + rand());
        }
      }

      // Soft bevel shadow along both edges of each slat
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      if (vertical) {
        ctx.fillRect(pos, 0, 1.5, 512);
        ctx.fillRect(pos + slatW - 1.5, 0, 1.5, 512);
      } else {
        ctx.fillRect(0, pos, 512, 1.5);
        ctx.fillRect(0, pos + slatW - 1.5, 512, 1.5);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1.5, 1.5);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [vertical]);
}

/** Shared material builder for both walls and ceiling lining panels. */
function buildLiningMatProps(
  material: LiningMaterial,
  finish: PlyFinish,
  xray: boolean,
  plyTex: THREE.CanvasTexture,
  carpetTex: THREE.CanvasTexture,
  slatTex: THREE.CanvasTexture,
) {
  const plyMeta = PLY_FINISH_META[finish];
  const matMeta = LINING_MATERIAL_META[material];

  if (xray) {
    return {
      edgeColor: '#38bdf8',
      props: {
        color: matMeta.kind === 'ply' ? plyMeta.color : matMeta.color,
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
        roughness: matMeta.kind === 'carpet' ? 0.96 : plyMeta.roughness,
        metalness: 0.0,
        side: THREE.DoubleSide as THREE.Side,
      },
    };
  }

  if (matMeta.kind === 'carpet') {
    return {
      edgeColor: matMeta.edge,
      props: {
        map: carpetTex,
        color: matMeta.color,
        roughness: 0.96,
        metalness: 0.0,
        side: THREE.DoubleSide as THREE.Side,
      },
    };
  }

  if (matMeta.kind === 'slatted') {
    return {
      edgeColor: matMeta.edge,
      props: {
        map: slatTex,
        color: plyMeta.tint,
        roughness: plyMeta.roughness,
        metalness: 0.02,
        side: THREE.DoubleSide as THREE.Side,
      },
    };
  }

  return {
    edgeColor: matMeta.edge,
    props: {
      map: plyTex,
      color: plyMeta.tint,
      roughness: plyMeta.roughness,
      metalness: 0.02,
      side: THREE.DoubleSide as THREE.Side,
    },
  };
}

/** Adds a rounded rectangle path (centered at cx, cy) to a Shape or Path. */
function traceRoundedRect(
  path: THREE.Shape | THREE.Path,
  cx: number,
  cy: number,
  w: number,
  h: number,
  r: number,
) {
  const hw = w / 2;
  const hh = h / 2;
  const cr = Math.min(r, hw * 0.9, hh * 0.9);
  path.moveTo(cx - hw + cr, cy - hh);
  path.lineTo(cx + hw - cr, cy - hh);
  path.quadraticCurveTo(cx + hw, cy - hh, cx + hw, cy - hh + cr);
  path.lineTo(cx + hw, cy + hh - cr);
  path.quadraticCurveTo(cx + hw, cy + hh, cx + hw - cr, cy + hh);
  path.lineTo(cx - hw + cr, cy + hh);
  path.quadraticCurveTo(cx - hw, cy + hh, cx - hw, cy + hh - cr);
  path.lineTo(cx - hw, cy - hh + cr);
  path.quadraticCurveTo(cx - hw, cy - hh, cx - hw + cr, cy - hh);
}

/** Linear chord inward offset between yBottom and yTop (strictly parallel for ply & insulation). */
function tierInwardLinear(
  y: number,
  yBottom: number,
  yTop: number,
  fullHeight: number,
  maxTaper: number,
): number {
  const inBot = wallInwardAt(Math.max(0, yBottom), fullHeight, maxTaper);
  const inTop = wallInwardAt(Math.max(0, yTop), fullHeight, maxTaper);
  const t = (y - yBottom) / Math.max(0.0001, yTop - yBottom);
  return inBot + t * (inTop - inBot);
}

/** Slope angle (radians) of the linear chord for a given wall tier. */
function tierSlopeAngle(
  yBottom: number,
  yTop: number,
  fullHeight: number,
  maxTaper: number,
): number {
  const inBot = wallInwardAt(Math.max(0, yBottom), fullHeight, maxTaper);
  const inTop = wallInwardAt(Math.max(0, yTop), fullHeight, maxTaper);
  return Math.atan2(inTop - inBot, yTop - yBottom);
}

/** Reverses triangle winding order for a non-indexed or indexed BufferGeometry. */
function flipTriangleWinding(geom: THREE.BufferGeometry) {
  const index = geom.getIndex();
  if (index) {
    for (let i = 0; i < index.count; i += 3) {
      const b = index.getX(i + 1);
      const c = index.getX(i + 2);
      index.setX(i + 1, c);
      index.setX(i + 2, b);
    }
    index.needsUpdate = true;
  } else {
    const pos = geom.getAttribute('position');
    const uv = geom.getAttribute('uv');
    for (let i = 0; i < pos.count; i += 3) {
      const bx = pos.getX(i + 1), by = pos.getY(i + 1), bz = pos.getZ(i + 1);
      const cx = pos.getX(i + 2), cy = pos.getY(i + 2), cz = pos.getZ(i + 2);
      pos.setXYZ(i + 1, cx, cy, cz);
      pos.setXYZ(i + 2, bx, by, bz);
      if (uv) {
        const bu = uv.getX(i + 1), bv = uv.getY(i + 1);
        const cu = uv.getX(i + 2), cv = uv.getY(i + 2);
        uv.setXY(i + 1, cu, cv);
        uv.setXY(i + 2, bu, bv);
      }
    }
    pos.needsUpdate = true;
    if (uv) uv.needsUpdate = true;
  }
}

/**
 * Clean planar-sloped wall sheet (Z = along wall, Y = height, X = linear tier slope).
 */
function createTierWallSheet(
  zStart: number,
  zEnd: number,
  yBottom: number,
  yTop: number,
  fullHeight: number,
  maxTaper: number,
  offsetFromSkin: number,
  thickness: number,
  sideSign: 1 | -1,
  cutouts: WindowOpening[] = [],
): THREE.BufferGeometry {
  const lenZ = zEnd - zStart;
  const heightY = yTop - yBottom;
  const zMid = (zStart + zEnd) / 2;
  const yMid = (yBottom + yTop) / 2;

  const shape = new THREE.Shape();
  shape.moveTo(-lenZ / 2, -heightY / 2);
  shape.lineTo(lenZ / 2, -heightY / 2);
  shape.lineTo(lenZ / 2, heightY / 2);
  shape.lineTo(-lenZ / 2, heightY / 2);
  shape.closePath();

  for (const win of cutouts) {
    const hole = new THREE.Path();
    // rotateY(+π/2) maps shape +X -> local -Z, so negate to place hole at exact world win.z
    const u = -(win.z - zMid);
    const v = win.y - yMid;
    const r = Math.min(0.08, win.height * 0.22);
    traceRoundedRect(hole, u, v, win.length, win.height, r);
    shape.holes.push(hole);
  }

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
    curveSegments: 12,
  });

  geom.rotateY(Math.PI / 2);

  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const rawX = pos.getX(i);
    const localY = pos.getY(i);
    const localZ = pos.getZ(i);
    const worldY = yMid + localY;
    const inward = tierInwardLinear(worldY, yBottom, yTop, fullHeight, maxTaper);
    const finalX = -sideSign * (inward + offsetFromSkin + rawX);
    pos.setXYZ(i, finalX, worldY, zMid + localZ);
  }
  pos.needsUpdate = true;

  if (sideSign === 1) {
    flipTriangleWinding(geom);
  }
  geom.computeVertexNormals();
  return geom;
}

/**
 * Rounded 6 mm window reveal / trim bezel bridging from glass skin to inner lining face.
 */
function createWindowTrimGeometry(
  win: WindowOpening,
  revealDepth: number,
): THREE.BufferGeometry {
  const outerShape = new THREE.Shape();
  const rOuter = Math.min(0.095, win.height * 0.24);
  traceRoundedRect(outerShape, 0, 0, win.length + 0.048, win.height + 0.048, rOuter);

  const innerHole = new THREE.Path();
  const rInner = Math.min(0.075, win.height * 0.21);
  traceRoundedRect(innerHole, 0, 0, win.length - 0.004, win.height - 0.004, rInner);
  outerShape.holes.push(innerHole);

  const geom = new THREE.ExtrudeGeometry(outerShape, {
    depth: revealDepth,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 14,
  });
  geom.rotateY(Math.PI / 2);
  geom.translate(-revealDepth / 2, 0, 0);
  return geom;
}

/**
 * Full-coverage ceiling sheet (6 mm ply or 28 mm insulation) with exact rounded cutouts
 * for roof fans and gentle H2 roof camber along X.
 */
function createCeilingSheetWithFanHoles(
  widthX: number,
  zStart: number,
  zEnd: number,
  crownH: number,
  offsetFromRoof: number,
  thickness: number,
  fanZs: number[],
): THREE.BufferGeometry {
  const lenZ = zEnd - zStart;
  const zMid = (zStart + zEnd) / 2;

  const shape = new THREE.Shape();
  shape.moveTo(-widthX / 2, -lenZ / 2);
  shape.lineTo(widthX / 2, -lenZ / 2);
  shape.lineTo(widthX / 2, lenZ / 2);
  shape.lineTo(-widthX / 2, lenZ / 2);
  shape.closePath();

  // Punch rounded cutouts for every fan sitting inside this ceiling panel
  for (const fz of fanZs) {
    if (fz + FAN_CUTOUT.length / 2 > zStart && fz - FAN_CUTOUT.length / 2 < zEnd) {
      const hole = new THREE.Path();
      traceRoundedRect(
        hole,
        0,
        fz - zMid,
        FAN_CUTOUT.width,
        FAN_CUTOUT.length,
        FAN_CUTOUT.radius,
      );
      shape.holes.push(hole);
    }
  }

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
    curveSegments: 8,
  });

  // Rotate from (X, Y) plane to horizontal (X, Z) plane; extrusion runs along -Y (downward)
  geom.rotateX(Math.PI / 2);

  // Apply gentle H2 roof camber across X
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i); // 0 .. -thickness
    const z = pos.getZ(i);
    const u = Math.max(-1, Math.min(1, x / (widthX / 2)));
    const archY = crownH * (1 - 0.35 * u * u);
    pos.setXYZ(i, x, archY - offsetFromRoof + y, zMid + z);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

/**
 * Rounded 6 mm ply ceiling fan trim bezel bridging the full gap from the roof fan base
 * down through the insulation layer to the visible face of the ceiling ply.
 */
function createFanTrimGeometry(revealDepth: number): THREE.BufferGeometry {
  const outer = new THREE.Shape();
  traceRoundedRect(
    outer,
    0,
    0,
    FAN_CUTOUT.width + 0.056,
    FAN_CUTOUT.length + 0.056,
    FAN_CUTOUT.radius + 0.015,
  );
  const inner = new THREE.Path();
  traceRoundedRect(
    inner,
    0,
    0,
    FAN_CUTOUT.width - 0.004,
    FAN_CUTOUT.length - 0.004,
    FAN_CUTOUT.radius,
  );
  outer.holes.push(inner);

  const geom = new THREE.ExtrudeGeometry(outer, {
    depth: revealDepth,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geom.rotateX(Math.PI / 2);
  return geom;
}

/** Shared M6 stainless button-head bolt + dark rivnut collar rendered on the front face of a ply panel */
function RivnutBolt({
  position,
  rotation,
  xray,
}: {
  position: [number, number, number];
  rotation: [number, number, number];
  xray: boolean;
}) {
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0.0008, 0]}>
        <cylinderGeometry args={[0.0085, 0.0085, 0.0016, 10]} />
        <meshStandardMaterial
          color="#1e293b"
          roughness={0.5}
          metalness={0.6}
          transparent={xray}
          opacity={xray ? 0.35 : 1}
        />
      </mesh>
      <mesh position={[0, 0.0028, 0]}>
        <cylinderGeometry args={[0.0055, 0.0062, 0.0032, 10]} />
        <meshStandardMaterial
          color="#cbd5e1"
          roughness={0.28}
          metalness={0.85}
          transparent={xray}
          opacity={xray ? 0.45 : 1}
        />
      </mesh>
    </group>
  );
}

interface WallPlyLiningProps {
  sideSign: 1 | -1;
  wallX: number;
  length: number;
  height: number;
  taper: number;
  hasSlidingDoor: boolean;
  doorStart: number;
  doorWidth: number;
  doorHeight?: number;
  windows: WindowOpening[];
  showPlyLining: boolean;
  showInsulation: boolean;
  finish: PlyFinish;
  wallMaterial: LiningMaterial;
  mode: ShellVisibilityMode;
  texture: THREE.CanvasTexture;
}

export function WallPlyLining({
  sideSign,
  wallX,
  length,
  height,
  taper,
  hasSlidingDoor,
  doorStart,
  doorWidth,
  doorHeight = 1.818,
  windows,
  showPlyLining,
  showInsulation,
  finish,
  wallMaterial,
  mode,
  texture,
}: WallPlyLiningProps) {
  const xray = mode === 'xray';
  const carpetTex = useUpholsteryTexture();
  const slatTex = useSlattedTexture();
  const ribs = useMemo(() => cargoRibZs(length), [length]);

  const panelSpans = useMemo(() => {
    if (hasSlidingDoor) {
      return [{ zStart: doorStart + doorWidth + 0.005, zEnd: length }];
    }
    return [
      { zStart: 0.0, zEnd: ribs[2] - SEAM_GAP / 2 },
      { zStart: ribs[2] + SEAM_GAP / 2, zEnd: length },
    ];
  }, [hasSlidingDoor, doorStart, doorWidth, length, ribs]);

  const tiers = useMemo(
    () => [
      { name: 'bottom', yBot: 0.0, yTop: 0.9 - SEAM_GAP / 2, bolts: [0.12, 0.48, 0.82] },
      { name: 'middle', yBot: 0.9 + SEAM_GAP / 2, yTop: 1.56 - SEAM_GAP / 2, bolts: [1.02, 1.44] },
      { name: 'top', yBot: 1.56 + SEAM_GAP / 2, yTop: height, bolts: [1.68, height - 0.1] },
    ],
    [height],
  );

  const plyPanels = useMemo(() => {
    if (!showPlyLining) return [];
    const out: {
      key: string;
      yBot: number;
      yTop: number;
      boltYs: number[];
      ribZsInside: number[];
      geom: THREE.BufferGeometry;
    }[] = [];

    for (let sIdx = 0; sIdx < panelSpans.length; sIdx++) {
      const span = panelSpans[sIdx];
      const ribZsInside = ribs.filter((rz) => rz >= span.zStart - 0.02 && rz <= span.zEnd + 0.02);

      // Split cleanly around any window whose interior opening falls in this tier
      for (const tier of tiers) {
        const overlappingWins = windows.filter(
          (w) =>
            w.z + w.length / 2 > span.zStart &&
            w.z - w.length / 2 < span.zEnd &&
            w.y + w.height / 2 > tier.yBot &&
            w.y - w.height / 2 < tier.yTop,
        );

        out.push({
          key: `${tier.name}-${sIdx}`,
          yBot: tier.yBot,
          yTop: tier.yTop,
          boltYs: tier.bolts,
          ribZsInside,
          geom: createTierWallSheet(
            span.zStart,
            span.zEnd,
            tier.yBot,
            tier.yTop,
            height,
            taper,
            PLY_OFFSET,
            PLY_T,
            sideSign,
            overlappingWins,
          ),
        });
      }
    }

    // Header strip above the sliding door opening so the upper side wall has no gap
    if (hasSlidingDoor && doorHeight < height - 0.01) {
      out.push({
        key: 'sliding-door-header',
        yBot: doorHeight,
        yTop: height,
        boltYs: [],
        ribZsInside: [],
        geom: createTierWallSheet(
          0.0,
          doorStart + doorWidth + 0.005,
          doorHeight,
          height,
          height,
          taper,
          PLY_OFFSET,
          PLY_T,
          sideSign,
          [],
        ),
      });
    }
    return out;
  }, [showPlyLining, panelSpans, tiers, ribs, windows, height, taper, sideSign, hasSlidingDoor, doorStart, doorWidth, doorHeight]);

  const insulationPanels = useMemo(() => {
    if (!showInsulation) return [];
    const out: { key: string; geom: THREE.BufferGeometry }[] = [];

    for (let sIdx = 0; sIdx < panelSpans.length; sIdx++) {
      const span = panelSpans[sIdx];
      // Split cleanly around any window whose interior opening falls in this tier
      for (const tier of tiers) {
        const overlappingWins = windows.filter(
          (w) =>
            w.z + w.length / 2 > span.zStart &&
            w.z - w.length / 2 < span.zEnd &&
            w.y + w.height / 2 > tier.yBot &&
            w.y - w.height / 2 < tier.yTop,
        );
        out.push({
          key: `ins-${tier.name}-${sIdx}`,
          geom: createTierWallSheet(
            span.zStart + 0.01,
            span.zEnd - 0.01,
            tier.yBot + 0.01,
            tier.yTop - 0.01,
            height,
            taper,
            0.0,
            INSULATION_T,
            sideSign,
            overlappingWins,
          ),
        });
      }
    }
    // Header insulation strip above the sliding door opening
    if (hasSlidingDoor && doorHeight < height - 0.02) {
      out.push({
        key: 'ins-sliding-door-header',
        geom: createTierWallSheet(
          0.01,
          doorStart + doorWidth - 0.005,
          doorHeight + 0.005,
          height - 0.01,
          height,
          taper,
          0.0,
          INSULATION_T,
          sideSign,
          [],
        ),
      });
    }
    return out;
  }, [showInsulation, panelSpans, tiers, windows, height, taper, sideSign, hasSlidingDoor, doorStart, doorWidth, doorHeight]);

  const midTier = tiers[1];
  const windowTrims = useMemo(
    () =>
      windows
        .filter(
          (w) =>
            !hasSlidingDoor ||
            w.z > doorStart + doorWidth + 0.02 ||
            w.z < doorStart - 0.02,
        )
        .map((win, idx) => ({
          key: `trim-${idx}`,
          win,
          geom: createWindowTrimGeometry(win, PLY_OFFSET + PLY_T),
        })),
    [windows, hasSlidingDoor, doorStart, doorWidth],
  );

  const { edgeColor: wallEdge, props: wallMatProps } = buildLiningMatProps(
    wallMaterial,
    finish,
    xray,
    texture,
    carpetTex,
    slatTex,
  );

  const boltRotZ = sideSign === 1 ? Math.PI / 2 : -Math.PI / 2;

  return (
    <group name={`ply-wall-${sideSign === 1 ? 'right' : 'left'}`} position={[wallX, 0, 0]}>
      {/* 37 mm Insulation (rib depth 42 mm minus 5 mm air gap) */}
      {insulationPanels.map((ins) => (
        <mesh key={ins.key} geometry={ins.geom}>
          <meshStandardMaterial
            color="#c7b99b"
            roughness={0.92}
            metalness={0.05}
            transparent={xray}
            opacity={xray ? 0.14 : 1}
            depthWrite={!xray}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}

      {/* Large full-coverage wall panels (Marine Ply or Carpet Upholstery) */}
      {showPlyLining && (
        <>
          {plyPanels.map((p) => {
            const slope = tierSlopeAngle(p.yBot, p.yTop, height, taper);
            return (
              <group key={p.key}>
                <mesh geometry={p.geom} castShadow={!xray} receiveShadow={!xray}>
                  <meshStandardMaterial {...wallMatProps} />
                  <Edges threshold={25} color={wallEdge} />
                </mesh>
                {p.ribZsInside.map((rz, rIdx) =>
                  p.boltYs.map((by, bIdx) => {
                    const inWin = windows.some(
                      (w) =>
                        Math.abs(rz - w.z) < w.length / 2 + 0.03 &&
                        Math.abs(by - w.y) < w.height / 2 + 0.03,
                    );
                    if (inWin) return null;
                    const inward = tierInwardLinear(by, p.yBot, p.yTop, height, taper);
                    const bx = -sideSign * (inward + PLY_OFFSET + PLY_T);
                    return (
                      <RivnutBolt
                        key={`${rIdx}-${bIdx}`}
                        position={[bx, by, rz]}
                        rotation={[0, 0, boltRotZ + sideSign * slope]}
                        xray={xray}
                      />
                    );
                  }),
                )}
              </group>
            );
          })}

          {/* Rounded window trim bezels matching the sidewall material */}
          {windowTrims.map(({ key, win, geom }) => {
            const inward = tierInwardLinear(win.y, midTier.yBot, midTier.yTop, height, taper);
            const slope = sideSign * tierSlopeAngle(midTier.yBot, midTier.yTop, height, taper);
            const tx = -sideSign * (inward + (PLY_OFFSET + PLY_T) / 2);
            return (
              <mesh
                key={key}
                geometry={geom}
                position={[tx, win.y, win.z]}
                rotation={[0, 0, slope]}
                castShadow={!xray}
                receiveShadow={!xray}
              >
                <meshStandardMaterial {...wallMatProps} />
                <Edges threshold={32} color={wallEdge} />
              </mesh>
            );
          })}
        </>
      )}
    </group>
  );
}

interface CeilingPlyLiningProps {
  length: number;
  roofWidth: number;
  ceilingY: number;
  crownH: number;
  fanZs: number[];
  showPlyLining: boolean;
  showInsulation: boolean;
  finish: PlyFinish;
  ceilingMaterial: LiningMaterial;
  mode: ShellVisibilityMode;
  texture: THREE.CanvasTexture;
}

export function CeilingPlyLining({
  length,
  roofWidth,
  ceilingY,
  crownH,
  fanZs,
  showPlyLining,
  showInsulation,
  finish,
  ceilingMaterial,
  mode,
  texture,
}: CeilingPlyLiningProps) {
  const xray = mode === 'xray';
  const carpetTex = useUpholsteryTexture();
  const slatTex = useSlattedTexture(true);
  const ribs = useMemo(() => cargoRibZs(length), [length]);
  // Seal fully across the ceiling to meet the upper wall panels
  const panelWidth = roofWidth - 0.02;

  const ceilingSpans = useMemo(
    () => [
      { zStart: 0.0, zEnd: ribs[2] - SEAM_GAP / 2 },
      { zStart: ribs[2] + SEAM_GAP / 2, zEnd: length },
    ],
    [ribs, length],
  );

  // Full-coverage 6 mm ply ceiling panels with exact rounded cutouts punched for each roof fan
  const panels = useMemo(() => {
    if (!showPlyLining) return [];
    return ceilingSpans.map((span, i) => ({
      key: `ceil-${i}`,
      zStart: span.zStart,
      zEnd: span.zEnd,
      ribZsInside: ribs.filter((rz) => rz >= span.zStart - 0.02 && rz <= span.zEnd + 0.02),
      geom: createCeilingSheetWithFanHoles(
        panelWidth,
        span.zStart,
        span.zEnd,
        crownH,
        CEILING_PLY_DROP,
        PLY_T,
        fanZs,
      ),
    }));
  }, [showPlyLining, ceilingSpans, ribs, panelWidth, crownH, fanZs]);

  // Continuous 28 mm ceiling insulation sitting strictly ABOVE the 6 mm ply (with matching fan cutouts)
  const insulationGeom = useMemo(
    () =>
      showInsulation
        ? createCeilingSheetWithFanHoles(
            panelWidth - 0.04,
            0.02,
            length - 0.02,
            crownH,
            0.002,
            CEILING_INSULATION_T,
            fanZs,
          )
        : null,
    [showInsulation, panelWidth, length, crownH, fanZs],
  );

  // Rounded 6 mm ply fan trim bezels covering the full insulation + ply gap around each fan cutout
  const fanTrimGeom = useMemo(
    () => createFanTrimGeometry(CEILING_PLY_DROP + PLY_T),
    [],
  );

  const { edgeColor: ceilingEdge, props: plyMatProps } = buildLiningMatProps(
    ceilingMaterial,
    finish,
    xray,
    texture,
    carpetTex,
    slatTex,
  );

  const boltXs = [-panelWidth * 0.44, -panelWidth * 0.18, panelWidth * 0.18, panelWidth * 0.44];

  return (
    <group name="ply-ceiling" position={[0, ceilingY + 0.02, 0]}>
      {/* Continuous 28 mm roof insulation strictly above the 6 mm ply */}
      {insulationGeom && (
        <mesh geometry={insulationGeom}>
          <meshStandardMaterial
            color="#c7b99b"
            roughness={0.92}
            metalness={0.05}
            transparent={xray}
            opacity={xray ? 0.14 : 1}
            depthWrite={!xray}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {showPlyLining && (
        <>
          {panels.map((p) => (
            <group key={p.key}>
              <mesh geometry={p.geom} castShadow={!xray} receiveShadow={!xray}>
                <meshStandardMaterial {...plyMatProps} />
                <Edges threshold={25} color={ceilingEdge} />
              </mesh>
              {p.ribZsInside.map((rz, rIdx) =>
                boltXs.map((bx, bIdx) => {
                  const inFan = fanZs.some(
                    (fz) =>
                      Math.abs(rz - fz) < FAN_CUTOUT.length / 2 + 0.04 &&
                      Math.abs(bx) < FAN_CUTOUT.width / 2 + 0.04,
                  );
                  if (inFan) return null;
                  const u = bx / (panelWidth / 2);
                  const by = crownH * (1 - 0.35 * u * u) - CEILING_PLY_DROP - PLY_T;
                  return (
                    <RivnutBolt
                      key={`${rIdx}-${bIdx}`}
                      position={[bx, by, rz]}
                      rotation={[Math.PI, 0, 0]}
                      xray={xray}
                    />
                  );
                }),
              )}
            </group>
          ))}

          {/* Rounded 6 mm ply trim frames covering the gap between ceiling panels & roof fans */}
          {fanZs.map((fz, i) => (
            <mesh
              key={`fan-trim-${i}`}
              geometry={fanTrimGeom}
              position={[0, crownH, fz]}
              castShadow={!xray}
              receiveShadow={!xray}
            >
              <meshStandardMaterial {...plyMatProps} />
              <Edges threshold={32} color={ceilingEdge} />
            </mesh>
          ))}
        </>
      )}
    </group>
  );
}

/**
 * Contoured upper lining panel for the sliding door (follows door tumblehome with
 * a rounded window cutout and matching trim bezel, moving seamlessly with the door).
 */
export function SlidingDoorUpperLining({
  sideSign,
  doorWidth,
  doorHeight,
  fullHeight,
  taper,
  win,
  finish,
  wallMaterial,
  mode,
  texture,
}: {
  sideSign: 1 | -1;
  doorWidth: number;
  doorHeight: number;
  fullHeight: number;
  taper: number;
  win: WindowOpening;
  finish: PlyFinish;
  wallMaterial: LiningMaterial;
  mode: ShellVisibilityMode;
  texture: THREE.CanvasTexture;
}) {
  const xray = mode === 'xray';
  const carpetTex = useUpholsteryTexture();
  const slatTex = useSlattedTexture();
  const yBot = 0.9;
  const yTop = doorHeight - 0.04;
  const zStart = 0.04;
  const zEnd = doorWidth - 0.04;
  // Slightly shallower reveal on the sliding door so it clears the door frame & seal
  const doorOffset = 0.024;

  const panelGeom = useMemo(
    () =>
      createTierWallSheet(
        zStart,
        zEnd,
        yBot,
        yTop,
        fullHeight,
        taper,
        doorOffset,
        PLY_T,
        sideSign,
        [win],
      ),
    [zStart, zEnd, yBot, yTop, fullHeight, taper, sideSign, win],
  );

  const trimGeom = useMemo(
    () => createWindowTrimGeometry(win, doorOffset + PLY_T),
    [win],
  );

  const { edgeColor, props: matProps } = buildLiningMatProps(
    wallMaterial,
    finish,
    xray,
    texture,
    carpetTex,
    slatTex,
  );

  const inward = tierInwardLinear(win.y, yBot, yTop, fullHeight, taper);
  const slope = sideSign * tierSlopeAngle(yBot, yTop, fullHeight, taper);
  const tx = -sideSign * (inward + (doorOffset + PLY_T) / 2);

  return (
    <group name="sliding-door-upper-lining">
      <mesh geometry={panelGeom} castShadow={!xray} receiveShadow={!xray}>
        <meshStandardMaterial {...matProps} />
        <Edges threshold={25} color={edgeColor} />
      </mesh>
      <mesh
        geometry={trimGeom}
        position={[tx, win.y, win.z]}
        rotation={[0, 0, slope]}
        castShadow={!xray}
        receiveShadow={!xray}
      >
        <meshStandardMaterial {...matProps} />
        <Edges threshold={32} color={edgeColor} />
      </mesh>
    </group>
  );
}

/**
 * Traces the contoured VS30 Sprinter upper rear-door window opening in (X, Y)
 * for either the left (`sideSign = -1`) or right (`sideSign = 1`) door leaf.
 * Positive `inset` shrinks the loop inward; negative `inset` expands it outward.
 */
export function traceRearDoorWindowPath(
  target: THREE.Shape | THREE.Path,
  sideSign: 1 | -1,
  halfW: number,
  height: number,
  taper: number,
  thickness: number,
  inset = 0,
) {
  const uIn = 0.066 + inset;
  const yBotIn = 1.01 + inset;
  const yBotOut = 1.075 + inset;
  const yTop = height - 0.25 - inset;
  const uOutAt = (y: number) =>
    halfW + thickness - wallInwardAt(Math.max(0, y), height, taper) - 0.165 - inset;

  const uOutTop = uOutAt(yTop);
  const uOutBot = uOutAt(yBotOut);
  const r = Math.max(0.025, Math.min(0.075 - inset * 0.75, (uOutTop - uIn) * 0.32));

  const lenOut = Math.hypot(uOutBot - uOutTop, yBotOut - yTop);
  const tu = (uOutBot - uOutTop) / Math.max(0.01, lenOut);
  const ty = (yBotOut - yTop) / Math.max(0.01, lenOut);
  const yMid = (yTop + yBotOut) / 2;
  const uMid = uOutAt(yMid);

  const px = (u: number) => sideSign * u;

  target.moveTo(px(uIn), yBotIn + r);
  target.lineTo(px(uIn), yTop - r);
  target.quadraticCurveTo(px(uIn), yTop, px(uIn + r), yTop);
  // Subtle roof-matched top camber across to the outer D-pillar corner
  target.quadraticCurveTo(
    px((uIn + uOutTop) / 2),
    yTop + 0.012,
    px(uOutTop - r),
    yTop,
  );
  target.quadraticCurveTo(
    px(uOutTop),
    yTop,
    px(uOutTop + tu * r),
    yTop + ty * r,
  );
  // Tapered outer edge paralleling the curved upper D-pillar
  target.quadraticCurveTo(
    px(uMid),
    yMid,
    px(uOutBot - tu * r),
    yBotOut - ty * r,
  );
  // Sweeping Sprinter lower-outer corner rising smoothly toward the D-pillar
  target.quadraticCurveTo(
    px(uOutBot),
    yBotOut,
    px(uOutBot - r),
    yBotOut - 0.16 * r,
  );
  target.quadraticCurveTo(
    px(uIn + (uOutBot - uIn) * 0.45),
    yBotIn + 0.004,
    px(uIn + r),
    yBotIn,
  );
  target.quadraticCurveTo(px(uIn), yBotIn, px(uIn), yBotIn + r);
}

/**
 * Traces the rounded, sculpted lower inner recess on a VS30 Sprinter rear door leaf.
 */
function traceRearDoorLowerRecessPath(
  target: THREE.Shape | THREE.Path,
  sideSign: 1 | -1,
  halfW: number,
  inset = 0,
): { bolts: [number, number][] } {
  const uIn = 0.074 + inset;
  const uOutBot = halfW - 0.132 - inset;
  const uOutTop = halfW - 0.112 - inset;
  const yBot = 0.095 + inset;
  const yTop = 0.835 - inset;
  const r = Math.max(0.035, 0.095 - inset * 0.85);
  const px = (u: number) => sideSign * u;

  target.moveTo(px(uIn), yBot + r);
  target.lineTo(px(uIn), yTop - r);
  target.quadraticCurveTo(px(uIn), yTop, px(uIn + r), yTop);
  target.quadraticCurveTo(
    px((uIn + uOutTop) / 2),
    yTop + 0.008,
    px(uOutTop - r),
    yTop,
  );
  target.quadraticCurveTo(px(uOutTop), yTop, px(uOutTop), yTop - r);
  target.lineTo(px(uOutBot), yBot + r);
  target.quadraticCurveTo(px(uOutBot), yBot, px(uOutBot - r), yBot);
  target.quadraticCurveTo(
    px((uIn + uOutBot) / 2),
    yBot - 0.006,
    px(uIn + r),
    yBot,
  );
  target.quadraticCurveTo(px(uIn), yBot, px(uIn), yBot + r);

  // Perimeter M6 rivnut bolt stations tucked neatly inside the rounded contour
  const bIn = uIn + 0.036;
  const bOutTop = uOutTop - 0.038;
  const bOutBot = uOutBot - 0.038;
  const bMidU = (uIn + (uOutTop + uOutBot) / 2) / 2;
  const bBot = yBot + 0.034;
  const bTop = yTop - 0.034;
  const bMidY = (yBot + yTop) / 2;

  return {
    bolts: [
      [px(bIn + 0.025), bBot + 0.012],
      [px(bMidU), bBot - 0.002],
      [px(bOutBot - 0.025), bBot + 0.012],
      [px(bIn), bMidY],
      [px((bOutTop + bOutBot) / 2), bMidY],
      [px(bIn + 0.025), bTop - 0.012],
      [px(bMidU), bTop + 0.002],
      [px(bOutTop - 0.025), bTop - 0.012],
    ],
  };
}

/**
 * Interior finishing for one Sprinter rear barn door leaf:
 * - Full-height contoured stretch-carpet upholstery surround wrapping the upper window frame
 *   (no upper wood panel) + molded upholstered window reveal collar bridging to the tinted glass.
 * - Sculpted, rounded-corner lower recessed cavity housing a carpet-upholstered contoured
 *   6 mm removable insert card with perimeter M6 rivnut/trim fixings.
 */
export function RearDoorInteriorTrim({
  sideSign,
  halfW,
  height,
  taper,
  wallT,
  wallMaterial,
  mode,
}: {
  sideSign: 1 | -1;
  halfW: number;
  height: number;
  taper: number;
  wallT: number;
  wallMaterial: LiningMaterial;
  mode: ShellVisibilityMode;
}) {
  const xray = mode === 'xray';
  const carpetTex = useUpholsteryTexture();
  // Always use soft stretch-carpet upholstery on the rear door surround & rounded lower recess
  // (matching Silver/Cream when active, or classic campervan Grey carpet when walls are ply/slatted).
  const carpetChoice: 'grey' | 'silver' | 'cream' =
    wallMaterial === 'silver' || wallMaterial === 'cream' ? wallMaterial : 'grey';
  const carpetMeta = LINING_MATERIAL_META[carpetChoice];

  const {
    upholsteryFrameGeom,
    windowCollarGeom,
    recessDishGeom,
    lowerPlyGeom,
    bolts,
  } = useMemo(() => {
    const px = (u: number) => sideSign * u;
    const uFrameIn = 0.03;
    const yFrameBot = 0.045;
    const yFrameTop = height - 0.055;
    const rF = 0.055;
    const uFrameOutAt = (y: number) =>
      halfW + wallT - wallInwardAt(Math.max(0, y), height, taper) - 0.068;

    const uOutBot = uFrameOutAt(yFrameBot);
    const uOutMid = uFrameOutAt((yFrameBot + yFrameTop) / 2);
    const uOutTop = uFrameOutAt(yFrameTop);

    // 1. Full-height contoured upholstered door frame
    const frameShape = new THREE.Shape();
    frameShape.moveTo(px(uFrameIn), yFrameBot + rF);
    frameShape.lineTo(px(uFrameIn), yFrameTop - rF);
    frameShape.quadraticCurveTo(px(uFrameIn), yFrameTop, px(uFrameIn + rF), yFrameTop);
    frameShape.quadraticCurveTo(
      px((uFrameIn + uOutTop) / 2),
      yFrameTop + 0.015,
      px(uOutTop - rF),
      yFrameTop,
    );
    frameShape.quadraticCurveTo(px(uOutTop), yFrameTop, px(uOutTop), yFrameTop - rF);
    frameShape.quadraticCurveTo(px(uOutMid), (yFrameBot + yFrameTop) / 2, px(uOutBot), yFrameBot + rF);
    frameShape.quadraticCurveTo(px(uOutBot), yFrameBot, px(uOutBot - rF), yFrameBot);
    frameShape.lineTo(px(uFrameIn + rF), yFrameBot);
    frameShape.quadraticCurveTo(px(uFrameIn), yFrameBot, px(uFrameIn), yFrameBot + rF);

    // Cut upper window opening & lower rounded recess opening out of the upholstered frame
    const winHole = new THREE.Path();
    traceRearDoorWindowPath(winHole, sideSign, halfW, height, taper, wallT, -0.002);
    frameShape.holes.push(winHole);

    const recessHole = new THREE.Path();
    traceRearDoorLowerRecessPath(recessHole, sideSign, halfW, 0);
    frameShape.holes.push(recessHole);

    const frameGeom = new THREE.ExtrudeGeometry(frameShape, {
      depth: 0.012,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2,
      curveSegments: 14,
    });
    // Seat flush against inner door face (-0.016) projecting inward to -0.032
    frameGeom.translate(0, 0, -0.028);

    // 2. Molded upholstered window reveal collar bridging from inner trim (-0.032) to glass frit (+0.016)
    const collarOuter = new THREE.Shape();
    traceRearDoorWindowPath(collarOuter, sideSign, halfW, height, taper, wallT, -0.028);
    const collarInner = new THREE.Path();
    traceRearDoorWindowPath(collarInner, sideSign, halfW, height, taper, wallT, 0.003);
    collarOuter.holes.push(collarInner);

    const collarGeom = new THREE.ExtrudeGeometry(collarOuter, {
      depth: 0.044,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2,
      curveSegments: 14,
    });
    collarGeom.translate(0, 0, -0.03);

    // 3. Upholstered recess backing rim behind the lower ply insert so the step-down pocket is sealed
    const dishShape = new THREE.Shape();
    traceRearDoorLowerRecessPath(dishShape, sideSign, halfW, -0.014);
    const dishGeom = new THREE.ExtrudeGeometry(dishShape, {
      depth: 0.004,
      bevelEnabled: false,
      curveSegments: 12,
    });
    dishGeom.translate(0, 0, -0.019);

    // 4. Contoured, rounded 6 mm marine-ply lower cover seated inside the recessed pocket
    const plyShape = new THREE.Shape();
    const { bolts: boltPts } = traceRearDoorLowerRecessPath(plyShape, sideSign, halfW, 0.006);
    const plyGeom = new THREE.ExtrudeGeometry(plyShape, {
      depth: PLY_T,
      bevelEnabled: true,
      bevelThickness: 0.0015,
      bevelSize: 0.0015,
      bevelSegments: 2,
      curveSegments: 14,
    });
    // Recessed ~7 mm inside the outer upholstered bolster face (-0.032 vs -0.025)
    plyGeom.translate(0, 0, -0.024);

    return {
      upholsteryFrameGeom: frameGeom,
      windowCollarGeom: collarGeom,
      recessDishGeom: dishGeom,
      lowerPlyGeom: plyGeom,
      bolts: boltPts,
    };
  }, [sideSign, halfW, height, taper, wallT]);

  const carpetMatProps = xray
    ? {
        color: carpetMeta.color,
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
        roughness: 0.95,
        metalness: 0,
        side: THREE.DoubleSide as THREE.Side,
      }
    : {
        map: carpetTex,
        color: carpetMeta.color,
        roughness: 0.95,
        metalness: 0,
        side: THREE.DoubleSide as THREE.Side,
      };

  // Slightly deeper recessed shade inside the pocket rim so the rounded recess contour reads clearly
  const recessRimColor = useMemo(
    () => new THREE.Color(carpetMeta.color).multiplyScalar(0.78).getStyle(),
    [carpetMeta.color],
  );

  return (
    <group name={`rear-door-interior-trim-${sideSign < 0 ? 'left' : 'right'}`}>
      {/* Upholstered inner door surround + window trim collar + shadowed lower pocket rim */}
      <mesh geometry={upholsteryFrameGeom} castShadow={!xray} receiveShadow={!xray}>
        <meshStandardMaterial {...carpetMatProps} />
        <Edges threshold={34} color={xray ? '#38bdf8' : carpetMeta.edge} />
      </mesh>
      <mesh geometry={windowCollarGeom} castShadow={!xray} receiveShadow={!xray}>
        <meshStandardMaterial {...carpetMatProps} />
        <Edges threshold={36} color={xray ? '#38bdf8' : carpetMeta.edge} />
      </mesh>
      <mesh geometry={recessDishGeom}>
        <meshStandardMaterial {...carpetMatProps} color={recessRimColor} />
      </mesh>

      {/* Rounded 6 mm lower insert panel upholstered in the same stretch-carpet material */}
      <mesh geometry={lowerPlyGeom} castShadow={!xray} receiveShadow={!xray}>
        <meshStandardMaterial {...carpetMatProps} />
        <Edges threshold={28} color={xray ? '#38bdf8' : carpetMeta.edge} />
      </mesh>
      {bolts.map(([bx, by], i) => (
        <RivnutBolt
          key={i}
          position={[bx, by, -0.0255]}
          rotation={[-Math.PI / 2, 0, 0]}
          xray={xray}
        />
      ))}
    </group>
  );
}

/**
 * Removable 6 mm marine-ply inner card for the rear doors or sliding door.
 */
export function DoorPlyCard({
  width,
  height,
  position,
  rotation,
  finish,
  wallMaterial = 'ply',
  mode,
  texture,
}: {
  width: number;
  height: number;
  position: [number, number, number];
  rotation: [number, number, number];
  finish: PlyFinish;
  wallMaterial?: LiningMaterial;
  mode: ShellVisibilityMode;
  texture: THREE.CanvasTexture;
}) {
  const xray = mode === 'xray';
  const carpetTex = useUpholsteryTexture();
  const slatTex = useSlattedTexture();
  const { edgeColor, props: matProps } = buildLiningMatProps(
    wallMaterial,
    finish,
    xray,
    texture,
    carpetTex,
    slatTex,
  );
  const panelGeom = useMemo(() => {
    const s = new THREE.Shape();
    traceRoundedRect(s, 0, 0, width, height, Math.min(0.065, width * 0.12, height * 0.12));
    const g = new THREE.ExtrudeGeometry(s, {
      depth: PLY_T,
      bevelEnabled: true,
      bevelThickness: 0.002,
      bevelSize: 0.002,
      bevelSegments: 2,
      curveSegments: 12,
    });
    g.translate(0, 0, -PLY_T / 2);
    g.computeVertexNormals();
    return g;
  }, [width, height]);
  const insetX = width / 2 - 0.055;
  const insetY = height / 2 - 0.055;
  const bolts: [number, number][] = [
    [-insetX, -insetY],
    [0, -insetY],
    [insetX, -insetY],
    [-insetX, insetY],
    [0, insetY],
    [insetX, insetY],
  ];

  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={panelGeom} castShadow={!xray} receiveShadow={!xray}>
        <meshStandardMaterial {...matProps} />
        <Edges threshold={30} color={edgeColor} />
      </mesh>
      {bolts.map(([bx, by], i) => (
        <RivnutBolt
          key={i}
          position={[bx, by, PLY_T / 2]}
          rotation={[Math.PI / 2, 0, 0]}
          xray={xray}
        />
      ))}
    </group>
  );
}
