import { useMemo } from 'react';
import * as THREE from 'three';
import { Edges } from '@react-three/drei';
import { mm } from '../../data/vanSpecs';

/** Structural plywood subfloor thickness options (mm). */
export type SubfloorThickness = 6 | 12;

/** Three most popular camper van floor covering materials. */
export type FloorMaterial = 'lvt' | 'altro' | 'rubber';

export interface FloorMaterialMeta {
  label: string;
  shortLabel: string;
  description: string;
  thicknessMm: number;
  swatch: string;
  color: string;
  edgeColor: string;
  roughness: number;
  metalness: number;
}

export const FLOOR_MATERIAL_META: Record<FloorMaterial, FloorMaterialMeta> = {
  lvt: {
    label: 'Wood LVT Vinyl',
    shortLabel: 'LVT',
    description: 'Waterproof oak-effect luxury vinyl plank — lightweight & warm underfoot.',
    thicknessMm: 4,
    swatch: '#a87d51',
    color: '#ffffff',
    edgeColor: '#6f5133',
    roughness: 0.56,
    metalness: 0.02,
  },
  altro: {
    label: 'Altro Safety Vinyl',
    shortLabel: 'Altro',
    description: 'Commercial non-slip speckled quartz vinyl — UK campervan conversion standard.',
    thicknessMm: 2,
    swatch: '#5b6470',
    color: '#ffffff',
    edgeColor: '#3b424d',
    roughness: 0.78,
    metalness: 0.04,
  },
  rubber: {
    label: 'Rubber Coin Mat',
    shortLabel: 'Rubber',
    description: 'Heavy-duty wipe-clean coin rubber — rugged grip for wet gear & bikes.',
    thicknessMm: 3,
    swatch: '#272b30',
    color: '#ffffff',
    edgeColor: '#14171a',
    roughness: 0.88,
    metalness: 0.05,
  },
};

export const FLOOR_MATERIAL_ORDER: FloorMaterial[] = ['lvt', 'altro', 'rubber'];

/** Total camper floor build-up height in millimeters above bare cargo floor (y = 0). */
export function getFloorHeightMm(
  showFloor: boolean,
  subfloorThickness: SubfloorThickness,
  floorMaterial: FloorMaterial,
): number {
  if (!showFloor) return 0;
  return subfloorThickness + FLOOR_MATERIAL_META[floorMaterial].thicknessMm;
}

/** Total camper floor build-up height in meters (scene units) above bare cargo floor. */
export function getFloorHeightM(
  showFloor: boolean,
  subfloorThickness: SubfloorThickness,
  floorMaterial: FloorMaterial,
): number {
  return mm(getFloorHeightMm(showFloor, subfloorThickness, floorMaterial));
}

function createSeededRandom(seedInit: number) {
  let seed = seedInit;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

/** Procedural oak-plank Luxury Vinyl Tile (LVT) texture (1 × 1 m tile repeat). */
function useLvtTexture(): THREE.CanvasTexture {
  return useMemo(() => {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const rand = createSeededRandom(2025);

    const plankCols = 6;
    const plankW = size / plankCols;
    const tones = ['#a98056', '#9d744b', '#b58d64', '#946c44', '#ae855b', '#a2784e'];

    for (let c = 0; c < plankCols; c++) {
      const x = c * plankW;
      const offset = (c % 2) * (size * 0.45) + Math.floor(rand() * 80);

      for (let seg = -1; seg <= 1; seg++) {
        const yStart = seg * size + offset;
        const base = tones[Math.floor(rand() * tones.length)];
        ctx.fillStyle = base;
        ctx.fillRect(x, yStart, plankW, size);

        // Subtle longitudinal wood grain
        for (let i = 0; i < 42; i++) {
          const gx = x + rand() * plankW;
          const alpha = 0.04 + rand() * 0.08;
          ctx.strokeStyle =
            rand() > 0.35
              ? `rgba(68, 42, 18, ${alpha})`
              : `rgba(240, 218, 186, ${alpha * 0.8})`;
          ctx.lineWidth = 0.7 + rand() * 1.4;
          ctx.beginPath();
          ctx.moveTo(gx, yStart);
          ctx.bezierCurveTo(
            gx + (rand() - 0.5) * 6,
            yStart + size * 0.33,
            gx + (rand() - 0.5) * 6,
            yStart + size * 0.66,
            gx + (rand() - 0.5) * 4,
            yStart + size,
          );
          ctx.stroke();
        }

        // Cross-plank bevel seam
        ctx.fillStyle = 'rgba(42, 26, 12, 0.45)';
        ctx.fillRect(x, yStart, plankW, 2);
      }

      // Vertical plank bevel seam
      ctx.fillStyle = 'rgba(42, 26, 12, 0.5)';
      ctx.fillRect(x, 0, 2, size);
      ctx.fillStyle = 'rgba(255, 240, 215, 0.08)';
      ctx.fillRect(x + 2, 0, 1, size);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1.1, 1.0);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);
}

/** Procedural Altro Walkway speckled quartz commercial safety vinyl texture. */
function useAltroTexture(): THREE.CanvasTexture {
  return useMemo(() => {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const rand = createSeededRandom(4409);

    ctx.fillStyle = '#5a6370';
    ctx.fillRect(0, 0, size, size);

    // Subtle matte noise base
    for (let i = 0; i < 4500; i++) {
      const x = rand() * size;
      const y = rand() * size;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.12)';
      ctx.fillRect(x, y, 2, 2);
    }

    // Multi-tone quartz/carborundum safety flecks
    const flecks = [
      'rgba(226, 232, 240, 0.55)',
      'rgba(148, 163, 184, 0.45)',
      'rgba(30, 41, 59, 0.55)',
      'rgba(15, 23, 42, 0.4)',
    ];
    for (let i = 0; i < 2600; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 1 + rand() * 2.2;
      ctx.fillStyle = flecks[Math.floor(rand() * flecks.length)];
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1.6, 1.6);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);
}

/** Procedural heavy-duty dark rubber coin-mat texture. */
function useRubberCoinTexture(): THREE.CanvasTexture {
  return useMemo(() => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#23272c';
    ctx.fillRect(0, 0, size, size);

    const step = 32;
    const coinR = 10.5;
    for (let row = 0; row < size / step; row++) {
      for (let col = 0; col < size / step; col++) {
        const cx = col * step + step / 2;
        const cy = row * step + step / 2;

        // Soft drop shadow around raised coin
        ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
        ctx.beginPath();
        ctx.arc(cx + 1.5, cy + 1.5, coinR, 0, Math.PI * 2);
        ctx.fill();

        // Raised coin disc
        const grad = ctx.createRadialGradient(cx - 2.5, cy - 2.5, 1, cx, cy, coinR);
        grad.addColorStop(0, '#3a4048');
        grad.addColorStop(0.75, '#2b3036');
        grad.addColorStop(1, '#1d2025');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, coinR, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3.2, 3.2);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);
}

/**
 * Builds the extruded cargo floor plan shape (notched cleanly around both rear wheel arches).
 * After rotateX(-π/2), shape (x, y) maps to world (x, -y) and extrudes upward along +Y.
 */
function createCargoFloorGeometry(
  width: number,
  length: number,
  archDepth: number,
  archLen: number,
  archZ: number,
  thickness: number,
): THREE.BufferGeometry {
  const halfW = width / 2;
  const zFront = Math.max(0, archZ - archLen / 2);
  const zBack = Math.min(length, archZ + archLen / 2);

  const shape = new THREE.Shape();
  // Front-left (bulkhead)
  shape.moveTo(-halfW, 0);
  // Left wall down to front of wheel arch
  shape.lineTo(-halfW, -zFront);
  // Left wheel arch notch
  shape.lineTo(-halfW + archDepth, -zFront);
  shape.lineTo(-halfW + archDepth, -zBack);
  shape.lineTo(-halfW, -zBack);
  // Left wall to rear doors
  shape.lineTo(-halfW, -length);
  // Across rear threshold
  shape.lineTo(halfW, -length);
  // Right wall up to rear of wheel arch
  shape.lineTo(halfW, -zBack);
  // Right wheel arch notch
  shape.lineTo(halfW - archDepth, -zBack);
  shape.lineTo(halfW - archDepth, -zFront);
  shape.lineTo(halfW, -zFront);
  // Right wall up to bulkhead
  shape.lineTo(halfW, 0);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
  });
  geom.rotateX(-Math.PI / 2);
  geom.computeVertexNormals();
  return geom;
}

interface CargoFloorProps {
  width: number;
  length: number;
  archDepth: number;
  archLen: number;
  archZ: number;
  showFloor: boolean;
  subfloorThickness: SubfloorThickness;
  floorMaterial: FloorMaterial;
}

export function CargoFloor({
  width,
  length,
  archDepth,
  archLen,
  archZ,
  showFloor,
  subfloorThickness,
  floorMaterial,
}: CargoFloorProps) {
  const lvtTex = useLvtTexture();
  const altroTex = useAltroTexture();
  const rubberTex = useRubberCoinTexture();

  const subfloorH = mm(subfloorThickness);
  const meta = FLOOR_MATERIAL_META[floorMaterial];
  const coverH = mm(meta.thicknessMm);
  const totalH = subfloorH + coverH;

  const { subfloorGeom, coverGeom } = useMemo(
    () => ({
      subfloorGeom: createCargoFloorGeometry(width, length, archDepth, archLen, archZ, subfloorH),
      coverGeom: createCargoFloorGeometry(width, length, archDepth, archLen, archZ, coverH),
    }),
    [width, length, archDepth, archLen, archZ, subfloorH, coverH],
  );

  if (!showFloor) return null;

  const activeTex =
    floorMaterial === 'lvt' ? lvtTex : floorMaterial === 'altro' ? altroTex : rubberTex;

  return (
    <group name="camper-cargo-floor">
      {/* Plywood subfloor layer (6 mm or 12 mm birch/marine ply) */}
      <mesh name="cargo-subfloor-ply" geometry={subfloorGeom} position={[0, 0, 0]} receiveShadow>
        <meshStandardMaterial color="#cfa978" roughness={0.82} metalness={0.02} />
        <Edges threshold={30} color="#7c5d35" />
      </mesh>

      {/* Finished top floor covering (LVT / Altro / Rubber Coin Mat) */}
      <mesh
        name={`cargo-floor-cover-${floorMaterial}`}
        geometry={coverGeom}
        position={[0, subfloorH, 0]}
        receiveShadow
      >
        <meshStandardMaterial
          map={activeTex}
          color={meta.color}
          roughness={meta.roughness}
          metalness={meta.metalness}
        />
        <Edges threshold={30} color={meta.edgeColor} />
      </mesh>

      {/* Brushed aluminium rear threshold trim strip */}
      <mesh
        name="cargo-floor-rear-trim"
        position={[0, totalH - 0.001, length - 0.012]}
        receiveShadow
      >
        <boxGeometry args={[width, 0.003, 0.024]} />
        <meshStandardMaterial color="#b8c0cc" roughness={0.35} metalness={0.8} />
      </mesh>
    </group>
  );
}
