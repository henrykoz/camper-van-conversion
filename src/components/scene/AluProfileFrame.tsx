import * as THREE from 'three';
import { Edges } from '@react-three/drei';
import { CamperComponent, LayoutPresetId } from '../../data/starterComponents';

export type AluProfileSize = '2020' | '3030';
export type AluFrameFinish = 'silver' | 'black';
export type ConstructionMode = 'alu' | 'ply';
export type AluFrameReveal = 'skinned' | 'skeleton';

export const ALU_FINISH_META: Record<
  AluFrameFinish,
  {
    label: string;
    color: string;
    slotColor: string;
    bracketColor: string;
    edgeColor: string;
    metalness: number;
    roughness: number;
  }
> = {
  silver: {
    label: 'Anodized Silver',
    color: '#cbd5e1',
    slotColor: '#64748b',
    bracketColor: '#94a3b8',
    edgeColor: '#475569',
    metalness: 0.78,
    roughness: 0.3,
  },
  black: {
    label: 'Anodized Black',
    color: '#262d38',
    slotColor: '#0f172a',
    bracketColor: '#3f4959',
    edgeColor: '#64748b',
    metalness: 0.52,
    roughness: 0.42,
  },
};

export interface AluFrameProps {
  /** Outer bounding box in meters (local origin at center of box) */
  width: number;
  height: number;
  depth: number;
  profile?: AluProfileSize;
  finish?: AluFrameFinish;
  /** Number of intermediate vertical/top cross-bearers along Z (auto if omitted) */
  baysZ?: number;
  /** Render diagonal corner triangulation braces on the sides/back */
  diagonalBraces?: boolean;
  /** Render 90° cast corner gusset brackets + socket bolts */
  brackets?: boolean;
  /** Skip top front rail (e.g., around recessed sink cutout) */
  openTop?: boolean;
  /** Optional horizontal shelf rails at local Y positions (meters) */
  shelfYs?: number[];
  /** Optional highlight emissive from parent selection */
  emissive?: string;
  emissiveIntensity?: number;
}

/** Single extruded T-slot aluminium bar aligned along X, Y, or Z. */
function ExtrusionBar({
  pos,
  size,
  length,
  axis,
  mat,
  slotColor,
  edgeColor,
}: {
  pos: [number, number, number];
  size: number;
  length: number;
  axis: 'x' | 'y' | 'z';
  mat: {
    color: string;
    metalness: number;
    roughness: number;
    emissive: string;
    emissiveIntensity: number;
  };
  slotColor: string;
  edgeColor: string;
}) {
  if (length <= 0.005) return null;
  const args: [number, number, number] =
    axis === 'x'
      ? [length, size, size]
      : axis === 'y'
        ? [size, length, size]
        : [size, size, length];

  // Subtle recessed T-slot channel strips along two perpendicular faces
  const slotW = size * 0.27;
  const slotOut = size / 2 + 0.0005;
  const slotArgsA: [number, number, number] =
    axis === 'x'
      ? [length - 0.004, slotW, 0.0012]
      : axis === 'y'
        ? [slotW, length - 0.004, 0.0012]
        : [0.0012, slotW, length - 0.004];
  const slotArgsB: [number, number, number] =
    axis === 'x'
      ? [length - 0.004, 0.0012, slotW]
      : axis === 'y'
        ? [0.0012, length - 0.004, slotW]
        : [slotW, 0.0012, length - 0.004];

  const offA: [number, number, number] =
    axis === 'z' ? [slotOut, 0, 0] : [0, 0, slotOut];
  const offB: [number, number, number] =
    axis === 'y' ? [slotOut, 0, 0] : [0, slotOut, 0];

  return (
    <group position={pos}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={args} />
        <meshStandardMaterial {...mat} />
        <Edges color={edgeColor} threshold={25} />
      </mesh>
      <mesh position={offA}>
        <boxGeometry args={slotArgsA} />
        <meshStandardMaterial color={slotColor} roughness={0.75} metalness={0.2} />
      </mesh>
      <mesh position={offB}>
        <boxGeometry args={slotArgsB} />
        <meshStandardMaterial color={slotColor} roughness={0.75} metalness={0.2} />
      </mesh>
    </group>
  );
}

/** Cast-aluminium 90° corner gusset bracket + dark M6/M8 socket bolt heads. */
function CornerGusset({
  pos,
  size,
  bracketColor,
}: {
  pos: [number, number, number];
  size: number;
  bracketColor: string;
}) {
  const g = size * 0.95;
  return (
    <group position={pos}>
      <mesh castShadow>
        <boxGeometry args={[g, g, g]} />
        <meshStandardMaterial color={bracketColor} metalness={0.72} roughness={0.35} />
      </mesh>
      {/* Socket-head M6/M8 fastener dot */}
      <mesh position={[0, 0, g * 0.52]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[size * 0.16, size * 0.16, 0.003, 8]} />
        <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.28} />
      </mesh>
    </group>
  );
}

/** Angled diagonal brace strut connecting two 3D points for torsional stiffness. */
function DiagonalStrut({
  from,
  to,
  thickness,
  mat,
}: {
  from: [number, number, number];
  to: [number, number, number];
  thickness: number;
  mat: {
    color: string;
    metalness: number;
    roughness: number;
    emissive: string;
    emissiveIntensity: number;
  };
}) {
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  if (len < 0.04) return null;
  const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
  const quat = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    dir.normalize(),
  );
  return (
    <mesh position={[mid.x, mid.y, mid.z]} quaternion={quat} castShadow>
      <boxGeometry args={[thickness, len, thickness * 0.7]} />
      <meshStandardMaterial {...mat} />
    </mesh>
  );
}

/**
 * Reusable 3D T-slot aluminium extrusion skeleton (2020 or 3030) with
 * intermediate cross-bearers, 90° cast corner gusset brackets, and diagonal braces.
 */
export function AluProfileFrame({
  width,
  height,
  depth,
  profile = '3030',
  finish = 'silver',
  baysZ,
  diagonalBraces = true,
  brackets = true,
  openTop = false,
  shelfYs = [],
  emissive = '#000000',
  emissiveIntensity = 0,
}: AluFrameProps) {
  const p = profile === '2020' ? 0.02 : 0.03;
  const meta = ALU_FINISH_META[finish];
  const mat = {
    color: meta.color,
    metalness: meta.metalness,
    roughness: meta.roughness,
    emissive,
    emissiveIntensity,
  };

  const hx = Math.max(p, width / 2 - p / 2);
  const hy = Math.max(p, height / 2 - p / 2);
  const hz = Math.max(p, depth / 2 - p / 2);

  const innerX = Math.max(0.01, width - 2 * p);
  const innerY = Math.max(0.01, height - 2 * p);
  const innerZ = Math.max(0.01, depth - 2 * p);

  const numBays = baysZ ?? Math.max(1, Math.round(depth / 0.62));
  const midZs: number[] = [];
  for (let i = 1; i < numBays; i++) {
    midZs.push(-hz + (i * (2 * hz)) / numBays);
  }

  const gOff = p * 0.92;

  return (
    <group name={`alu-frame-${profile}`}>
      {/* 4 vertical corner posts */}
      {([-1, 1] as const).map((sx) =>
        ([-1, 1] as const).map((sz) => (
          <ExtrusionBar
            key={`v-${sx}-${sz}`}
            pos={[sx * hx, 0, sz * hz]}
            size={p}
            length={height}
            axis="y"
            mat={mat}
            slotColor={meta.slotColor}
            edgeColor={meta.edgeColor}
          />
        )),
      )}

      {/* 4 longitudinal Z rails (top & bottom, left & right) */}
      {([-1, 1] as const).map((sx) =>
        ([-1, 1] as const).map((sy) => (
          <ExtrusionBar
            key={`z-${sx}-${sy}`}
            pos={[sx * hx, sy * hy, 0]}
            size={p}
            length={innerZ}
            axis="z"
            mat={mat}
            slotColor={meta.slotColor}
            edgeColor={meta.edgeColor}
          />
        )),
      )}

      {/* 4 transverse X end rails (top & bottom, front & back) */}
      {([-1, 1] as const).map((sy) =>
        ([-1, 1] as const).map((sz) => (
          <ExtrusionBar
            key={`x-${sy}-${sz}`}
            pos={[0, sy * hy, sz * hz]}
            size={p}
            length={innerX}
            axis="x"
            mat={mat}
            slotColor={meta.slotColor}
            edgeColor={meta.edgeColor}
          />
        )),
      )}

      {/* Intermediate vertical mullions & cross-bearers on long spans */}
      {midZs.map((mz, idx) => (
        <group key={`mid-${idx}`}>
          {!openTop && (
            <ExtrusionBar
              pos={[0, hy, mz]}
              size={p}
              length={innerX}
              axis="x"
              mat={mat}
              slotColor={meta.slotColor}
              edgeColor={meta.edgeColor}
            />
          )}
          <ExtrusionBar
            pos={[0, -hy, mz]}
            size={p}
            length={innerX}
            axis="x"
            mat={mat}
            slotColor={meta.slotColor}
            edgeColor={meta.edgeColor}
          />
          {([-1, 1] as const).map((sx) => (
            <ExtrusionBar
              key={`mv-${sx}`}
              pos={[sx * hx, 0, mz]}
              size={p}
              length={innerY}
              axis="y"
              mat={mat}
              slotColor={meta.slotColor}
              edgeColor={meta.edgeColor}
            />
          ))}
        </group>
      ))}

      {/* Optional horizontal shelf rails (e.g. wardrobe fridge shelf) */}
      {shelfYs.map((sy, idx) => (
        <group key={`shelf-${idx}`}>
          {([-1, 1] as const).map((sx) => (
            <ExtrusionBar
              key={`sz-${sx}`}
              pos={[sx * hx, sy, 0]}
              size={p}
              length={innerZ}
              axis="z"
              mat={mat}
              slotColor={meta.slotColor}
              edgeColor={meta.edgeColor}
            />
          ))}
          {([-1, 1] as const).map((sz) => (
            <ExtrusionBar
              key={`sx-${sz}`}
              pos={[0, sy, sz * hz]}
              size={p}
              length={innerX}
              axis="x"
              mat={mat}
              slotColor={meta.slotColor}
              edgeColor={meta.edgeColor}
            />
          ))}
        </group>
      ))}

      {/* 90° cast-aluminium corner gusset brackets at all 8 corners */}
      {brackets &&
        ([-1, 1] as const).map((sx) =>
          ([-1, 1] as const).map((sy) =>
            ([-1, 1] as const).map((sz) => (
              <CornerGusset
                key={`g-${sx}-${sy}-${sz}`}
                pos={[sx * (hx - gOff), sy * (hy - gOff), sz * (hz - gOff)]}
                size={p}
                bracketColor={meta.bracketColor}
              />
            )),
          ),
        )}

      {/* Diagonal triangulation braces on end faces (anti-racking under road shock) */}
      {diagonalBraces && height >= 0.28 && width >= 0.24 && (
        <>
          <DiagonalStrut
            from={[-hx + p, -hy + p, -hz]}
            to={[hx - p, hy - p, -hz]}
            thickness={p * 0.65}
            mat={mat}
          />
          <DiagonalStrut
            from={[-hx + p, -hy + p, hz]}
            to={[hx - p, hy - p, hz]}
            thickness={p * 0.65}
            mat={mat}
          />
        </>
      )}
    </group>
  );
}

export interface AluFrameBom {
  meters3030: number;
  meters2020: number;
  bracketsCount: number;
  bracesCount: number;
  frameKg: number;
  estimatedCostGbp: number;
}

/**
 * Estimates total 3030/2020 aluminium profile meters, 90° corner brackets,
 * diagonal braces, hardware weight, and approximate UK material cost for visible furniture.
 */
export function estimateAluFrameBom(
  components: CamperComponent[],
  layoutPreset: LayoutPresetId,
): AluFrameBom {
  let m3030 = 0;
  let m2020 = 0;
  let brackets = 0;
  let braces = 0;

  for (const c of components) {
    if (!c.visible) continue;
    const w = c.dimensions.width / 1000;
    const d = c.dimensions.depth / 1000;
    const h = c.dimensions.height / 1000;

    switch (c.visualType) {
      case 'galley':
      case 'storagePod':
      case 'fridgeUnit': {
        const bays = Math.max(1, Math.round(d / 0.62));
        m3030 += 4 * (w + d + h) + (bays - 1) * (2 * h + 2 * w) + 1.1;
        brackets += 8 + (bays - 1) * 4;
        braces += 2;
        break;
      }
      case 'wardrobe': {
        m3030 += 4 * (w + d + h) + 2 * (2 * w + 2 * d) + 1.4;
        brackets += 16;
        braces += 3;
        break;
      }
      case 'bench': {
        const bh = h * 0.76;
        const bays = Math.max(1, Math.round(d / 0.62));
        m3030 += 4 * (w + d + bh) + (bays - 1) * (2 * bh + 2 * w) + 0.9;
        brackets += 8 + (bays - 1) * 4;
        braces += 2;
        break;
      }
      case 'lounge': {
        // L-sofa (short arm + long arm) + pull-out bed support frame
        m3030 += 18.5;
        m2020 += 3.2;
        brackets += 28;
        braces += 4;
        break;
      }
      case 'infill': {
        // Lightweight aluminium slatted bridge
        m2020 += 6.2;
        brackets += 8;
        break;
      }
      case 'overheadCabinet':
      case 'bungeeRack': {
        const bays = Math.max(1, Math.round(d / 0.65));
        m2020 += 4 * (w + d + h) + (bays - 1) * (2 * h + 2 * w);
        brackets += 8 + (bays - 1) * 4;
        break;
      }
      case 'wetRoom': {
        m3030 += 4 * h + 4 * (w + d);
        m2020 += 2 * h + 2 * (w + d);
        brackets += 16;
        braces += 2;
        break;
      }
      case 'bed': {
        if (layoutPreset === 'transverse') {
          m3030 += 4 * (w + d) + 4 * 0.78 + 3 * w;
          brackets += 16;
          braces += 4;
        }
        break;
      }
      default:
        break;
    }
  }

  // 3030 light ~0.95 kg/m, 2020 ~0.50 kg/m, cast bracket + T-nuts/bolts ~0.045 kg each
  const frameKg = m3030 * 0.95 + m2020 * 0.5 + brackets * 0.045 + braces * 0.22;
  // UK pricing est.: 3030 ~£9.50/m, 2020 ~£5.50/m, brackets + fasteners ~£1.40 ea
  const estimatedCostGbp = Math.round(m3030 * 9.5 + m2020 * 5.5 + brackets * 1.4 + braces * 4);

  return {
    meters3030: Number(m3030.toFixed(1)),
    meters2020: Number(m2020.toFixed(1)),
    bracketsCount: brackets,
    bracesCount: braces,
    frameKg: Number(frameKg.toFixed(1)),
    estimatedCostGbp,
  };
}
