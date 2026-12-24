import { useMemo, useRef, useState } from 'react';
import { Edges, RoundedBox } from '@react-three/drei';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CamperComponent } from '../../data/starterComponents';
import { ESPRINTER_L2H2_SPECS, mm, wallInwardAt } from '../../data/vanSpecs';
import { useVanStore } from '../../store/useVanStore';
import { FrontLounge, LagunTable, PedestalTable, TwinLoungeBench } from './LoungeFurniture';
import {
  CUSHION_MATERIAL_META,
  KITCHEN_FINISH_META,
  LINING_MATERIAL_META,
  PLY_FINISH_META,
  useMarinePlyTexture,
  useSlattedTexture,
  useUpholsteryTexture,
  WORKTOP_FINISH_META,
} from './PlyLining';
import { getFloorHeightM } from './CargoFloor';
import { HangingBunk } from './HangingBunk';
import { SleepAreaDivider } from './SleepAreaDivider';
import { ScalePeople } from './ScalePeople';
import { InteriorLighting } from './InteriorLighting';
import { ThreeAdultFeatures } from './ThreeAdultFeatures';

interface ItemProps {
  item: CamperComponent;
  selected: boolean;
  hovered: boolean;
  floorY: number;
  hideWorktop?: boolean;
  plyTexture: THREE.CanvasTexture;
  onSelect: (e: ThreeEvent<MouseEvent>) => void;
  onHover: (hovered: boolean) => void;
}

/** Rounded L-rail: straight runs on the kitchen and rear openings, with a curved corner. */
function WetRoomRoundedRail({
  kitchenX,
  rearDoorZ,
  kitchenOpenZ0,
  kitchenOpenZ1,
  rearOpenX0,
  rearOpenX1,
  rodY,
  inwardSign,
}: {
  kitchenX: number;
  rearDoorZ: number;
  kitchenOpenZ0: number;
  kitchenOpenZ1: number;
  rearOpenX0: number;
  rearOpenX1: number;
  rodY: number;
  inwardSign: 1 | -1;
}) {
  const geom = useMemo(() => {
    const inset = 0.018;
    const bend = 0.08;
    const xRail = kitchenX - inwardSign * inset;
    const zRail = rearDoorZ - inset;
    const zBend0 = Math.min(kitchenOpenZ1, rearDoorZ) - bend;
    const pts: THREE.Vector3[] = [
      new THREE.Vector3(xRail, rodY, kitchenOpenZ0 + 0.015),
      new THREE.Vector3(xRail, rodY, zBend0),
    ];
    for (let i = 1; i <= 10; i++) {
      const t = (i / 10) * (Math.PI / 2);
      pts.push(
        new THREE.Vector3(
          kitchenX - inwardSign * (inset + bend * (1 - Math.cos(t))),
          rodY,
          rearDoorZ - bend + bend * Math.sin(t) - inset * Math.sin(t),
        ),
      );
    }
    pts.push(new THREE.Vector3(rearOpenX0 + inwardSign * 0.015, rodY, zRail));
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.15);
    return new THREE.TubeGeometry(curve, 64, 0.01, 12, false);
  }, [
    kitchenX,
    rearDoorZ,
    kitchenOpenZ0,
    kitchenOpenZ1,
    rearOpenX0,
    rearOpenX1,
    rodY,
    inwardSign,
  ]);

  return (
    <mesh geometry={geom} castShadow>
      <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.25} />
    </mesh>
  );
}

function extrudeWetRoomProfile(shape: THREE.Shape, zCenter: number, thickness: number) {
  const geom = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
  geom.translate(0, 0, zCenter - thickness / 2);
  geom.computeVertexNormals();
  return geom;
}

/** Rear-door lip whose van-wall edge follows the Sprinter tumblehome. */
function WetRoomRearLip({
  y0,
  y1,
  floorOuterX,
  lip,
  cy,
  ceilingH,
  wallTaper,
  inwardSign,
  z,
  thickness,
  material,
  edgeColor,
}: {
  y0: number;
  y1: number;
  floorOuterX: number;
  lip: number;
  cy: number;
  ceilingH: number;
  wallTaper: number;
  inwardSign: 1 | -1;
  z: number;
  thickness: number;
  material: { color: string; roughness: number; emissive: string; emissiveIntensity: number };
  edgeColor: string;
}) {
  const geom = useMemo(() => {
    const steps = 18;
    const outerX = (y: number) =>
      floorOuterX + inwardSign * wallInwardAt(Math.max(0, cy + y), ceilingH, wallTaper);
    const innerX = (y: number) => outerX(y) + inwardSign * lip;
    const shape = new THREE.Shape();
    shape.moveTo(outerX(y0), y0);
    for (let i = 1; i <= steps; i++) {
      const y = y0 + ((y1 - y0) * i) / steps;
      shape.lineTo(outerX(y), y);
    }
    shape.lineTo(innerX(y1), y1);
    for (let i = steps - 1; i >= 0; i--) {
      const y = y0 + ((y1 - y0) * i) / steps;
      shape.lineTo(innerX(y), y);
    }
    shape.closePath();
    return extrudeWetRoomProfile(shape, z, thickness);
  }, [y0, y1, floorOuterX, lip, cy, ceilingH, wallTaper, inwardSign, z, thickness]);

  return (
    <mesh geometry={geom} castShadow receiveShadow>
      <meshStandardMaterial {...material} />
      <Edges color={edgeColor} threshold={20} />
    </mesh>
  );
}

/** Rear top band: van end follows the wall taper, top follows the ceiling camber. */
function WetRoomRearTopBand({
  kitchenX,
  floorOuterX,
  lip,
  band,
  cy,
  ceilingH,
  wallTaper,
  inwardSign,
  ceilingLocalAt,
  z,
  thickness,
  material,
  edgeColor,
}: {
  kitchenX: number;
  floorOuterX: number;
  lip: number;
  band: number;
  cy: number;
  ceilingH: number;
  wallTaper: number;
  inwardSign: 1 | -1;
  ceilingLocalAt: (localX: number) => number;
  z: number;
  thickness: number;
  material: { color: string; roughness: number; emissive: string; emissiveIntensity: number };
  edgeColor: string;
}) {
  const geom = useMemo(() => {
    const innerX = (y: number) =>
      floorOuterX +
      inwardSign * (lip + wallInwardAt(Math.max(0, cy + y), ceilingH, wallTaper));
    let leftTop = ceilingLocalAt(innerX(ceilingLocalAt(floorOuterX + inwardSign * lip)));
    for (let i = 0; i < 4; i++) leftTop = ceilingLocalAt(innerX(leftTop));
    const leftBot = leftTop - band;
    const rightTop = ceilingLocalAt(kitchenX);
    const rightBot = rightTop - band;
    const steps = 14;
    const shape = new THREE.Shape();
    shape.moveTo(innerX(leftBot), leftBot);
    shape.lineTo(kitchenX, rightBot);
    shape.lineTo(kitchenX, rightTop);
    for (let i = 1; i <= steps; i++) {
      const x = kitchenX + ((innerX(leftTop) - kitchenX) * i) / steps;
      shape.lineTo(x, ceilingLocalAt(x));
    }
    for (let i = steps - 1; i >= 0; i--) {
      const y = leftBot + ((leftTop - leftBot) * i) / steps;
      shape.lineTo(innerX(y), y);
    }
    shape.closePath();
    return extrudeWetRoomProfile(shape, z, thickness);
  }, [
    kitchenX,
    floorOuterX,
    lip,
    band,
    cy,
    ceilingH,
    wallTaper,
    inwardSign,
    ceilingLocalAt,
    z,
    thickness,
  ]);

  return (
    <mesh geometry={geom} castShadow receiveShadow>
      <meshStandardMaterial {...material} />
      <Edges color={edgeColor} threshold={20} />
    </mesh>
  );
}

/** Horizontal slab in XZ centered at (0, 0, 0) extruded vertically by `thickness` with an optional rounded hole. */
function createSlabWithHoleGeometry(
  width: number,
  depth: number,
  thickness: number,
  hole?: { x: number; z: number; w: number; d: number; r?: number },
): THREE.BufferGeometry {
  const hw = width / 2;
  const hd = depth / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hd);
  shape.lineTo(hw, -hd);
  shape.lineTo(hw, hd);
  shape.lineTo(-hw, hd);
  shape.closePath();

  if (hole) {
    // After rotateX(-π/2), shape (x, y) maps to local (x, -y)
    const hx = hole.x;
    const hy = -hole.z;
    const hhw = hole.w / 2;
    const hhd = hole.d / 2;
    const r = Math.min(hole.r ?? 0.02, hhw * 0.8, hhd * 0.8);
    const p = new THREE.Path();
    p.moveTo(hx - hhw + r, hy - hhd);
    p.lineTo(hx + hhw - r, hy - hhd);
    p.quadraticCurveTo(hx + hhw, hy - hhd, hx + hhw, hy - hhd + r);
    p.lineTo(hx + hhw, hy + hhd - r);
    p.quadraticCurveTo(hx + hhw, hy + hhd, hx + hhw - r, hy + hhd);
    p.lineTo(hx - hhw + r, hy + hhd);
    p.quadraticCurveTo(hx - hhw, hy + hhd, hx - hhw, hy + hhd - r);
    p.lineTo(hx - hhw, hy - hhd + r);
    p.quadraticCurveTo(hx - hhw, hy - hhd, hx - hhw + r, hy - hhd);
    shape.holes.push(p);
  }

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
    curveSegments: 8,
  });
  geom.rotateX(-Math.PI / 2);
  geom.translate(0, -thickness / 2, 0);
  geom.computeVertexNormals();
  return geom;
}

const SINK_OUTER_W = 0.34;
const SINK_OUTER_D = 0.38;
const SINK_INNER_W = 0.295;
const SINK_INNER_D = 0.335;
const SINK_DEPTH = 0.16;

/** Recessed stainless steel sink basin (local Y = 0 is the worktop surface). */
function RecessedSink({ inwardSign }: { inwardSign: number }) {
  const rimGeom = useMemo(
    () =>
      createSlabWithHoleGeometry(SINK_OUTER_W, SINK_OUTER_D, 0.008, {
        x: 0,
        z: 0,
        w: SINK_INNER_W,
        d: SINK_INNER_D,
        r: 0.018,
      }),
    [],
  );

  const wallT = 0.006;
  const sideMat = { color: '#7d8a9a', roughness: 0.28, metalness: 0.82 };
  const floorMat = { color: '#647282', roughness: 0.32, metalness: 0.82 };

  return (
    <group name="recessed-stainless-sink">
      {/* Outer brushed stainless rim resting flush on the worktop */}
      <mesh geometry={rimGeom} position={[0, 0.002, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#a8b4c2" roughness={0.26} metalness={0.85} />
      </mesh>
      {/* 4 recessed basin walls dropping 160 mm inside the galley */}
      <mesh position={[-SINK_INNER_W / 2 - wallT / 2, -SINK_DEPTH / 2, 0]} receiveShadow>
        <boxGeometry args={[wallT, SINK_DEPTH, SINK_INNER_D + wallT * 2]} />
        <meshStandardMaterial {...sideMat} />
      </mesh>
      <mesh position={[SINK_INNER_W / 2 + wallT / 2, -SINK_DEPTH / 2, 0]} receiveShadow>
        <boxGeometry args={[wallT, SINK_DEPTH, SINK_INNER_D + wallT * 2]} />
        <meshStandardMaterial {...sideMat} />
      </mesh>
      <mesh position={[0, -SINK_DEPTH / 2, -SINK_INNER_D / 2 - wallT / 2]} receiveShadow>
        <boxGeometry args={[SINK_INNER_W, SINK_DEPTH, wallT]} />
        <meshStandardMaterial {...sideMat} />
      </mesh>
      <mesh position={[0, -SINK_DEPTH / 2, SINK_INNER_D / 2 + wallT / 2]} receiveShadow>
        <boxGeometry args={[SINK_INNER_W, SINK_DEPTH, wallT]} />
        <meshStandardMaterial {...sideMat} />
      </mesh>
      {/* Recessed basin bottom floor */}
      <mesh position={[0, -SINK_DEPTH + wallT / 2, 0]} receiveShadow>
        <boxGeometry args={[SINK_INNER_W, wallT, SINK_INNER_D]} />
        <meshStandardMaterial {...floorMat} />
      </mesh>
      {/* Central stainless drain strainer ring + dark plug hole */}
      <mesh position={[0, -SINK_DEPTH + wallT + 0.001, 0]}>
        <cylinderGeometry args={[0.028, 0.028, 0.004, 24]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.22} metalness={0.9} />
      </mesh>
      <mesh position={[0, -SINK_DEPTH + wallT + 0.003, 0]}>
        <cylinderGeometry args={[0.017, 0.017, 0.002, 20]} />
        <meshStandardMaterial color="#0f172a" roughness={0.85} metalness={0.2} />
      </mesh>
      {/* Small overflow slot on the back wall (facing away from aisle) */}
      <mesh position={[-inwardSign * (SINK_INNER_W / 2 - 0.001), -0.042, 0]}>
        <boxGeometry args={[0.004, 0.012, 0.044]} />
        <meshStandardMaterial color="#0f172a" roughness={0.8} metalness={0.3} />
      </mesh>
    </group>
  );
}

/** Full front face panel for a multi-bay bungee cargo rack with rounded-rectangle cutouts. */
function BungeeRackFrontFace({
  depth,
  height,
  thickness,
  bayCentres,
  holeW,
  holeH,
  holeCenterY,
  holeR,
  frontX,
  material,
  edgeColor,
}: {
  depth: number;
  height: number;
  thickness: number;
  bayCentres: number[];
  holeW: number;
  holeH: number;
  holeCenterY: number;
  holeR: number;
  frontX: number;
  material: {
    map?: THREE.CanvasTexture;
    color: string;
    roughness: number;
    metalness: number;
    transparent?: boolean;
    opacity?: number;
    depthWrite?: boolean;
    emissive: string;
    emissiveIntensity: number;
  };
  edgeColor: string;
}) {
  const geom = useMemo(() => {
    const hd = depth / 2;
    const hh = height / 2;
    const s = new THREE.Shape();
    s.moveTo(-hd, -hh);
    s.lineTo(hd, -hh);
    s.lineTo(hd, hh);
    s.lineTo(-hd, hh);
    s.closePath();

    const hw = holeW / 2;
    const hhh = holeH / 2;
    const r = Math.min(holeR, hw * 0.85, hhh * 0.85);
    for (const bz of bayCentres) {
      // rotateY(+π/2) maps shape X -> local -Z
      const cx = -bz;
      const cy = holeCenterY;
      const p = new THREE.Path();
      p.moveTo(cx - hw + r, cy - hhh);
      p.lineTo(cx + hw - r, cy - hhh);
      p.quadraticCurveTo(cx + hw, cy - hhh, cx + hw, cy - hhh + r);
      p.lineTo(cx + hw, cy + hhh - r);
      p.quadraticCurveTo(cx + hw, cy + hhh, cx + hw - r, cy + hhh);
      p.lineTo(cx - hw + r, cy + hhh);
      p.quadraticCurveTo(cx - hw, cy + hhh, cx - hw, cy + hhh - r);
      p.lineTo(cx - hw, cy - hhh + r);
      p.quadraticCurveTo(cx - hw, cy - hhh, cx - hw + r, cy - hhh);
      s.holes.push(p);
    }

    const g = new THREE.ExtrudeGeometry(s, {
      depth: thickness,
      bevelEnabled: false,
      curveSegments: 10,
    });
    g.rotateY(Math.PI / 2);
    g.translate(-thickness / 2, 0, 0);
    g.computeVertexNormals();
    return g;
  }, [depth, height, thickness, bayCentres, holeW, holeH, holeCenterY, holeR]);

  return (
    <mesh geometry={geom} position={[frontX, 0, 0]} castShadow receiveShadow>
      <meshStandardMaterial {...material} />
      <Edges color={edgeColor} threshold={20} />
    </mesh>
  );
}

/** Local Y = 0 is the oak surface; the controls face the aisle (+Z). */
function SingleZoneHob() {
  const print = '#cbd5e1';
  return (
    <group name="single-zone-induction-hob">
      <RoundedBox args={[0.304, 0.006, 0.354]} radius={0.003} smoothness={2} position={[0, -0.001, 0]}>
        <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.32} />
      </RoundedBox>
      <RoundedBox args={[0.3, 0.006, 0.35]} radius={0.003} smoothness={2} position={[0, 0.001, 0]}>
        <meshStandardMaterial color="#10151d" roughness={0.12} metalness={0.15} />
      </RoundedBox>

      {/* Screen-printed 210 mm cooking zone and touch strip on the glass. */}
      <group position={[0, 0.0045, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <mesh position={[0, 0.025, 0]}>
          <ringGeometry args={[0.103, 0.105, 80]} />
          <meshBasicMaterial color="#94a3b8" />
        </mesh>
        <mesh position={[0, -0.1, 0]}>
          <planeGeometry args={[0.246, 0.0015]} />
          <meshBasicMaterial color="#475569" />
        </mesh>
        <group position={[0, -0.136, 0]}>
          <mesh position={[-0.087, 0, 0]}>
            <ringGeometry args={[0.011, 0.014, 32, 1, Math.PI / 2 + 0.45, 2 * Math.PI - 0.9]} />
            <meshBasicMaterial color={print} />
          </mesh>
          <mesh position={[-0.087, 0.01, 0]}>
            <planeGeometry args={[0.003, 0.015]} />
            <meshBasicMaterial color={print} />
          </mesh>
          {[-0.026, 0.092].map((x) => (
            <mesh key={x} position={[x, 0, 0]}>
              <planeGeometry args={[0.022, 0.003]} />
              <meshBasicMaterial color={print} />
            </mesh>
          ))}
          <mesh position={[0.092, 0, 0]}>
            <planeGeometry args={[0.003, 0.022]} />
            <meshBasicMaterial color={print} />
          </mesh>
          <mesh position={[0.033, 0, 0]}>
            <planeGeometry args={[0.052, 0.024]} />
            <meshBasicMaterial color="#05070a" />
          </mesh>
          <mesh position={[0.033, 0, 0.0002]}>
            <planeGeometry args={[0.014, 0.003]} />
            <meshBasicMaterial color="#ef4444" />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/**
 * Trapezoidal side/carcass profile following the angled upper Sprinter wall.
 * Front (aisle-facing) face stays vertical; back (wall-facing) face leans outward at the bottom
 * by `wallLean` so it hugs the angled wall lining with zero gap.
 */
function createTaperedCabinetGeometry(
  w: number,
  h: number,
  wallLean: number,
  depthZ: number,
  inwardSign: 1 | -1,
): THREE.BufferGeometry {
  const frontX = inwardSign * (w / 2);
  const backTopX = -inwardSign * (w / 2);
  const backBotX = -inwardSign * (w / 2 + wallLean);
  const shape = new THREE.Shape();
  shape.moveTo(backBotX, -h / 2);
  shape.lineTo(frontX, -h / 2);
  shape.lineTo(frontX, h / 2);
  shape.lineTo(backTopX, h / 2);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, { depth: depthZ, bevelEnabled: false });
  geom.translate(0, 0, -depthZ / 2);
  return geom;
}

/**
 * Authentic 1:1 3D model of the BOXIO Urine Diverting Toilet (400 × 300 × 280 mm Eurobox).
 * When `isSlideOutDrawer` is true (Long Twin layout), renders inside a flush marine-ply drawer
 * with heavy-duty stainless telescopic runners that smoothly glide 475 mm forward out of the
 * sliding-door-side sofa into the internal front cargo bay, automatically hinging the lid open.
 */
function BoxioToiletUnit({
  w,
  h,
  d,
  isSlideOutDrawer,
  slidOut,
  xray,
  benchPlyMat,
  edgeColor,
  emissive,
  emissiveIntensity,
}: {
  w: number;
  h: number;
  d: number;
  isSlideOutDrawer: boolean;
  slidOut: boolean;
  xray: boolean;
  benchPlyMat: Record<string, unknown>;
  edgeColor: string;
  emissive: string;
  emissiveIntensity: number;
}) {
  const slideGroupRef = useRef<THREE.Group>(null);
  const midRunnerRef = useRef<THREE.Group>(null);
  const lidPivotRef = useRef<THREE.Group>(null);
  const progressRef = useRef(isSlideOutDrawer && slidOut ? 1 : 0);

  const SLIDE_TRAVEL = 0.475; // 475 mm forward (-Z) into the internal front cargo space
  const lidH = 0.018;
  const bodyH = h - lidH;

  useFrame((_, delta) => {
    const target = isSlideOutDrawer && slidOut ? 1 : 0;
    progressRef.current = THREE.MathUtils.damp(
      progressRef.current,
      target,
      6.5,
      Math.min(delta, 0.05),
    );
    const p = progressRef.current;

    if (slideGroupRef.current) {
      slideGroupRef.current.position.z = isSlideOutDrawer ? -p * SLIDE_TRAVEL : 0;
    }
    if (midRunnerRef.current) {
      midRunnerRef.current.position.z = isSlideOutDrawer ? -p * SLIDE_TRAVEL * 0.5 : 0;
    }
    if (lidPivotRef.current) {
      // Hinge the Eurobox lid smoothly open (up to 94°) once the box clears the sofa cushion overhang
      const lidOpen = isSlideOutDrawer
        ? THREE.MathUtils.smoothstep(p, 0.88, 1.0)
        : 0;
      lidPivotRef.current.rotation.x = lidOpen * ((94 * Math.PI) / 180);
    }
  });

  const xrayProps = xray ? { transparent: true, opacity: 0.22, depthWrite: false } : {};
  const boxBlack = {
    color: '#1c2128',
    roughness: 0.65,
    metalness: 0.08,
    emissive,
    emissiveIntensity,
    ...xrayProps,
  };
  const rimDark = {
    color: '#12161c',
    roughness: 0.58,
    metalness: 0.1,
    emissive,
    emissiveIntensity,
    ...xrayProps,
  };
  const insertLight = {
    color: '#e2e8f0',
    roughness: 0.35,
    metalness: 0.05,
    ...xrayProps,
  };
  const runnerSteel = {
    color: '#cbd5e1',
    roughness: 0.28,
    metalness: 0.82,
    ...xrayProps,
  };

  return (
    <group name="boxio-urine-diverting-toilet">
      {/* Fixed outer telescopic stainless steel runner channels inside Bench B */}
      {isSlideOutDrawer &&
        ([-1, 1] as const).map((s) => (
          <mesh key={`outer-rail-${s}`} position={[s * (w / 2 + 0.014), -h / 2 + 0.016, 0.01]}>
            <boxGeometry args={[0.008, 0.036, d + 0.02]} />
            <meshStandardMaterial {...runnerSteel} color="#64748b" />
          </mesh>
        ))}

      {/* Intermediate telescopic runner stage (travels 50% of stroke) */}
      {isSlideOutDrawer && (
        <group ref={midRunnerRef}>
          {([-1, 1] as const).map((s) => (
            <mesh key={`mid-rail-${s}`} position={[s * (w / 2 + 0.01), -h / 2 + 0.016, 0]}>
              <boxGeometry args={[0.006, 0.028, d]} />
              <meshStandardMaterial {...runnerSteel} color="#94a3b8" />
            </mesh>
          ))}
        </group>
      )}

      {/* Full-extension pull-out drawer tray + BOXIO toilet */}
      <group ref={slideGroupRef}>
        {isSlideOutDrawer && (
          <group name="boxio-slide-tray">
            {/* Inner runner bars */}
            {([-1, 1] as const).map((s) => (
              <mesh key={`inner-rail-${s}`} position={[s * (w / 2 + 0.006), -h / 2 + 0.016, -0.005]}>
                <boxGeometry args={[0.006, 0.02, d]} />
                <meshStandardMaterial {...runnerSteel} />
              </mesh>
            ))}
            {/* 12 mm marine-ply slide-out base tray */}
            <mesh position={[0, -h / 2 - 0.004, 0]} castShadow={!xray} receiveShadow={!xray}>
              <boxGeometry args={[w + 0.018, 0.012, d + 0.02]} />
              <meshStandardMaterial {...benchPlyMat} />
              <Edges color={xray ? '#38bdf8' : edgeColor} threshold={20} />
            </mesh>
            {/* Low rear retaining lip on tray */}
            <mesh position={[0, -h / 2 + 0.018, d / 2 + 0.006]}>
              <boxGeometry args={[w + 0.018, 0.032, 0.012]} />
              <meshStandardMaterial {...benchPlyMat} />
            </mesh>
            {/* Flush 18 mm marine-ply drawer front door closing Bench B's front cubby */}
            <mesh
              position={[0, -h / 2 + 0.151, -d / 2 - 0.018]}
              castShadow={!xray}
              receiveShadow={!xray}
            >
              <boxGeometry args={[0.334, 0.318, 0.018]} />
              <meshStandardMaterial {...benchPlyMat} />
              <Edges color={xray ? '#38bdf8' : edgeColor} threshold={20} />
            </mesh>
            {/* Recessed brushed-aluminium push-latch pull handle on drawer front */}
            <mesh position={[0, -h / 2 + 0.255, -d / 2 - 0.028]}>
              <boxGeometry args={[0.096, 0.024, 0.006]} />
              <meshStandardMaterial {...runnerSteel} />
            </mesh>
            <mesh position={[0, -h / 2 + 0.255, -d / 2 - 0.031]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.007, 0.007, 0.006, 14]} />
              <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} {...xrayProps} />
            </mesh>
          </group>
        )}

        {/* Main recycled-PP Eurobox body (300 × 400 × 262 mm) */}
        <RoundedBox
          position={[0, -lidH / 2, 0]}
          args={[w - 0.008, bodyH, d - 0.008]}
          radius={0.012}
          smoothness={3}
          castShadow={!xray}
          receiveShadow={!xray}
        >
          <meshStandardMaterial {...boxBlack} />
        </RoundedBox>

        {/* Eurobox upper & lower reinforced stacking collars */}
        <mesh position={[0, bodyH / 2 - lidH / 2 - 0.016, 0]}>
          <boxGeometry args={[w, 0.028, d]} />
          <meshStandardMaterial {...rimDark} />
          <Edges color={xray ? '#38bdf8' : edgeColor} threshold={25} />
        </mesh>
        <mesh position={[0, -h / 2 + 0.012, 0]}>
          <boxGeometry args={[w, 0.024, d]} />
          <meshStandardMaterial {...rimDark} />
        </mesh>

        {/* 4 vertical Eurobox corner reinforcing ribs */}
        {([-1, 1] as const).map((sx) =>
          ([-1, 1] as const).map((sz) => (
            <mesh
              key={`rib-${sx}-${sz}`}
              position={[sx * (w / 2 - 0.014), -lidH / 2, sz * (d / 2 - 0.014)]}
            >
              <boxGeometry args={[0.024, bodyH - 0.02, 0.024]} />
              <meshStandardMaterial {...rimDark} />
            </mesh>
          )),
        )}

        {/* Recessed Eurobox hand-grip slots on front & rear 300 mm faces */}
        {([-1, 1] as const).map((sz) => (
          <mesh key={`grip-${sz}`} position={[0, bodyH * 0.22 - lidH / 2, sz * (d / 2 - 0.002)]}>
            <boxGeometry args={[0.11, 0.026, 0.008]} />
            <meshStandardMaterial color="#0b0e13" roughness={0.8} {...xrayProps} />
          </mesh>
        ))}

        {/* Mint-teal BOXIO front brand badge */}
        <mesh position={[0, 0.01, -d / 2 - 0.001]}>
          <boxGeometry args={[0.078, 0.024, 0.003]} />
          <meshStandardMaterial color="#2dd4bf" roughness={0.35} {...xrayProps} />
        </mesh>

        {/* Interior contoured urine-diverting hygiene seat & dual-zone bowl (visible when lid opens) */}
        <group position={[0, h / 2 - lidH - 0.004, 0]}>
          {/* Light-grey separator deck */}
          <RoundedBox args={[w - 0.022, 0.016, d - 0.022]} radius={0.008} smoothness={2}>
            <meshStandardMaterial {...insertLight} />
          </RoundedBox>
          {/* Dark recessed solids & urine bowl interior */}
          <mesh position={[0, 0.006, 0.01]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.82, 1.08, 1]}>
            <circleGeometry args={[0.105, 24]} />
            <meshStandardMaterial color="#0f1318" roughness={0.75} {...xrayProps} />
          </mesh>
          {/* Separating divider ridge between front urine funnel (-Z) & rear solids drop (+Z) */}
          <mesh position={[0, 0.007, -0.028]}>
            <boxGeometry args={[0.15, 0.008, 0.018]} />
            <meshStandardMaterial {...insertLight} />
          </mesh>
          {/* Ergonomic contoured oval toilet seat ring */}
          <mesh position={[0, 0.012, 0.01]} rotation={[Math.PI / 2, 0, 0]} scale={[0.84, 1.1, 0.55]}>
            <torusGeometry args={[0.112, 0.022, 12, 28]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.28} {...xrayProps} />
          </mesh>
        </group>

        {/* Removable / rear-hinged black Eurobox lid (pivots open smoothly when slid out) */}
        <group ref={lidPivotRef} position={[0, h / 2 - lidH, d / 2 - 0.006]}>
          <RoundedBox
            position={[0, lidH / 2, -(d / 2 - 0.006)]}
            args={[w + 0.004, lidH, d + 0.004]}
            radius={0.006}
            smoothness={2}
            castShadow={!xray}
            receiveShadow={!xray}
          >
            <meshStandardMaterial {...rimDark} color="#171c23" />
          </RoundedBox>
        </group>
      </group>
    </group>
  );
}

function ComponentMesh({ item, selected, hovered, floorY, hideWorktop, plyTexture, onSelect, onHover }: ItemProps) {
  const w = mm(item.dimensions.width);
  const d = mm(item.dimensions.depth);

  // Position: x = center, y = bottom off floor, z = front edge from bulkhead
  const cx = mm(item.position.x);
  const cz = mm(item.position.z) + d / 2;
  // Direction facing the central aisle (+1 when item is on left -X, -1 when on right +X)
  const inwardSign = cx < 0 ? 1 : -1;
  const floorVariant = useVanStore((s) => s.floorVariant);
  const showCeilingLining = useVanStore((s) => s.showCeilingLining);
  const specs = ESPRINTER_L2H2_SPECS[floorVariant];
  const wallTaper = mm(specs.maxWidth - specs.roofWidth) / 2;

  // Stretch overhead cabinets & bungee racks upward so they meet the lined ceiling underside cleanly
  const isUpperCab = item.visualType === 'overheadCabinet' || item.visualType === 'bungeeRack';
  const h = useMemo(() => {
    const baseH = mm(item.dimensions.height);
    if (!isUpperCab) return baseH;
    const H = mm(specs.interiorHeight);
    const panelHalf = (mm(specs.roofWidth) - 0.02) / 2;
    const frontWorldX = cx + inwardSign * (w / 2);
    const uCab = Math.max(-1, Math.min(1, frontWorldX / panelHalf));
    const archYCab = 0.035 * (1 - 0.35 * uCab * uCab);
    const ceilingAtCab = H + 0.02 + archYCab - (showCeilingLining ? 0.04 : 0.008);
    const yBotWorld = mm(item.position.y) + floorY;
    return Math.max(baseH, ceilingAtCab - yBotWorld);
  }, [isUpperCab, item.dimensions.height, item.position.y, specs.interiorHeight, specs.roofWidth, cx, inwardSign, w, showCeilingLining, floorY]);

  const cy = mm(item.position.y) + h / 2;
  const bedExpanded = useVanStore((s) => s.bedExpanded);
  const tableExpanded = useVanStore((s) => s.tableExpanded);
  const toiletSlidOut = useVanStore((s) => s.toiletSlidOut);
  const layoutPreset = useVanStore((s) => s.layoutPreset);
  const driveSide = useVanStore((s) => s.driveSide);
  const plyFinish = useVanStore((s) => s.plyFinish);
  const benchPlyFinish = useVanStore((s) => s.benchPlyFinish);
  const kitchenFinish = useVanStore((s) => s.kitchenFinish);
  const worktopFinish = useVanStore((s) => s.worktopFinish);
  const tableFinish = useVanStore((s) => s.tableFinish);
  const itemMode = useVanStore((s) => s.itemModes[item.id] ?? 'solid');
  const openContextMenu = useVanStore((s) => s.openContextMenu);
  const itemXray = itemMode === 'xray';
  const cushionMaterial = useVanStore((s) => s.cushionMaterial);
  const wallMaterial = useVanStore((s) => s.wallMaterial);
  const cushionMeta = CUSHION_MATERIAL_META[cushionMaterial];
  const fabricTex = useUpholsteryTexture();
  const slatTex = useSlattedTexture();
  const sofaCushionsMode = useVanStore((s) => s.sofaCushionsMode);
  const sofaBoxesMode = useVanStore((s) => s.sofaBoxesMode);
  const rearPod =
    layoutPreset === 'front-lounge' &&
    (item.visualType === 'galley' ||
      item.visualType === 'storagePod' ||
      item.visualType === 'fridgeUnit');
  const arch = ESPRINTER_L2H2_SPECS.FWD_LOW.wheelArch;
  // The shell bevel adds 20 mm to both the height and inward depth of the arch.
  const plinthHeight = rearPod ? mm(arch.height + 30) : 0;
  const plinthWidth = Math.min(w - 0.02, mm(arch.betweenWidth) / 2 - Math.abs(cx) + w / 2 - 0.04);

  const upperWallLean = useMemo(() => {
    if (!isUpperCab) return 0;
    const yBot = mm(item.position.y) + floorY;
    const yTop = yBot + h;
    const H = mm(specs.interiorHeight);
    return Math.max(0, wallInwardAt(yTop, H, wallTaper) - wallInwardAt(yBot, H, wallTaper));
  }, [isUpperCab, item.position.y, floorY, h, specs.interiorHeight, wallTaper]);
  const taperedCarcassGeom = useMemo(
    () =>
      item.visualType === 'overheadCabinet'
        ? createTaperedCabinetGeometry(w, h, upperWallLean, d, inwardSign)
        : null,
    [item.visualType, w, h, d, upperWallLean, inwardSign],
  );
  const taperedSideGeom = useMemo(
    () =>
      item.visualType === 'bungeeRack'
        ? createTaperedCabinetGeometry(w, h - 0.018, upperWallLean, 0.018, inwardSign)
        : null,
    [item.visualType, w, h, upperWallLean, inwardSign],
  );

  const edgeColor = selected ? '#38bdf8' : hovered ? '#93c5fd' : '#1e293b';
  const emissive = selected ? '#0284c7' : hovered ? '#0369a1' : '#000000';
  const emissiveIntensity = selected ? 0.22 : hovered ? 0.1 : 0;
  const plyMeta = PLY_FINISH_META[plyFinish];
  const benchPlyMeta = PLY_FINISH_META[benchPlyFinish];
  const kitchenMeta = KITCHEN_FINISH_META[kitchenFinish];
  const worktopMeta = WORKTOP_FINISH_META[worktopFinish];
  const tableMeta = WORKTOP_FINISH_META[tableFinish];
  const xrayProps = itemXray ? { transparent: true, opacity: 0.2, depthWrite: false } : {};
  const shellMat = {
    map: itemXray ? undefined : plyTexture,
    color: plyMeta.tint,
    roughness: plyMeta.roughness,
    metalness: 0.02,
    emissive,
    emissiveIntensity,
    ...xrayProps,
  };
  const benchPlyMat = {
    map: itemXray ? undefined : plyTexture,
    color: benchPlyMeta.tint,
    roughness: benchPlyMeta.roughness,
    metalness: 0.02,
    emissive,
    emissiveIntensity,
    ...xrayProps,
  };
  const kitchenMat = {
    map: kitchenMeta.textured && !itemXray ? plyTexture : undefined,
    color: kitchenMeta.tint,
    roughness: kitchenMeta.roughness,
    metalness: kitchenMeta.textured ? 0.02 : 0.08,
    emissive,
    emissiveIntensity,
    ...xrayProps,
  };
  const worktopMat = {
    map: worktopMeta.textured && !itemXray ? plyTexture : undefined,
    color: worktopMeta.color,
    roughness: worktopMeta.roughness,
    metalness: 0.02,
    emissive,
    emissiveIntensity,
    ...xrayProps,
  };
  const finish = { edgeColor, emissive, emissiveIntensity, plyMat: benchPlyMat };
  const panel = 0.018;

  return (
    <group
      name={`component-${item.id}`}
      position={[cx, cy, cz]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(e);
      }}
      onContextMenu={(e) => {
        e.stopPropagation();
        e.nativeEvent.preventDefault();
        openContextMenu(item.id, e.nativeEvent.clientX, e.nativeEvent.clientY);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHover(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        onHover(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {item.visualType === 'bed' && (
        <>
          {/* Structural plywood platform base */}
          <mesh position={[0, -h * 0.34, 0]} castShadow receiveShadow>
            <boxGeometry args={[w, h * 0.32, d]} />
            <meshStandardMaterial {...shellMat} />
            <Edges color={edgeColor} threshold={20} />
          </mesh>
          {/* Mattress */}
          <mesh position={[0, h * 0.16, 0]} castShadow receiveShadow>
            <boxGeometry args={[w - 0.03, h * 0.68, d - 0.03]} />
            <meshStandardMaterial
              color="#e2e8f0"
              roughness={0.9}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
            <Edges color={edgeColor} threshold={20} />
          </mesh>
          {[-0.32, 0.32].map((pz) => (
            <mesh key={pz} position={[-w * 0.34, h * 0.56, pz]} castShadow>
              <boxGeometry args={[0.36, 0.1, 0.52]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.95} />
            </mesh>
          ))}
        </>
      )}

      {(item.visualType === 'galley' || item.visualType === 'storagePod') && (() => {
        const sinkLocalX = -inwardSign * 0.02;
        const sinkLocalZ = -d * 0.24;
        const isGalley = item.visualType === 'galley';
        const lowerCarcassH = h - plinthHeight - SINK_DEPTH;
        const upperCollarH = SINK_DEPTH - 0.04;
        return (
          <>
            {/* Rear pods step in below the wheel-arch crown. */}
            {rearPod && (
              <mesh position={[inwardSign * ((w - plinthWidth) / 2 - 0.01), (plinthHeight - h) / 2, 0]}>
                <boxGeometry args={[plinthWidth, plinthHeight, d - 0.01]} />
                <meshStandardMaterial {...kitchenMat} />
              </mesh>
            )}
            {isGalley ? (
              <>
                {/* Lower solid galley carcass below the 160 mm sink basin */}
                <mesh
                  position={[0, -h / 2 + plinthHeight + lowerCarcassH / 2, 0]}
                  castShadow
                  receiveShadow
                >
                  <boxGeometry args={[w - 0.02, lowerCarcassH, d - 0.01]} />
                  <meshStandardMaterial {...kitchenMat} />
                  <Edges color={edgeColor} threshold={20} />
                </mesh>
                {/* Upper carcass collar hollowed around the sink basin so the sink has real depth */}
                <mesh
                  geometry={createSlabWithHoleGeometry(w - 0.02, d - 0.01, upperCollarH, {
                    x: sinkLocalX,
                    z: sinkLocalZ,
                    w: SINK_INNER_W + 0.014,
                    d: SINK_INNER_D + 0.014,
                    r: 0.018,
                  })}
                  position={[0, h / 2 - 0.04 - upperCollarH / 2, 0]}
                  castShadow
                  receiveShadow
                >
                  <meshStandardMaterial {...kitchenMat} />
                  <Edges color={edgeColor} threshold={20} />
                </mesh>
              </>
            ) : (
              <mesh position={[0, plinthHeight / 2 - 0.02, 0]} castShadow receiveShadow>
                <boxGeometry args={[w - 0.02, h - plinthHeight - 0.04, d - 0.01]} />
                <meshStandardMaterial {...kitchenMat} />
                <Edges color={edgeColor} threshold={20} />
              </mesh>
            )}
            {/* Butcher-block oak / laminate countertop (skipped when merged into one-piece run) */}
            {!hideWorktop && (
              <mesh
                geometry={
                  isGalley
                    ? createSlabWithHoleGeometry(w, d, 0.04, {
                        x: sinkLocalX,
                        z: sinkLocalZ,
                        w: SINK_INNER_W,
                        d: SINK_INNER_D,
                        r: 0.018,
                      })
                    : undefined
                }
                position={[0, h / 2 - 0.02, 0]}
                castShadow={!itemXray}
                receiveShadow={!itemXray}
              >
                {!isGalley && <boxGeometry args={[w, 0.04, d]} />}
                <meshStandardMaterial {...worktopMat} />
                <Edges color={itemXray ? '#38bdf8' : edgeColor} threshold={20} />
              </mesh>
            )}
            {[-0.25, 0.05, 0.32].map((offset) => (
              <mesh key={offset} position={[inwardSign * (w / 2 - 0.003), 0.15, item.visualType === 'storagePod' ? offset * d / 0.88 : offset]}>
                <boxGeometry args={[0.015, 0.02, 0.14]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.7} roughness={0.3} />
              </mesh>
            ))}
          </>
        );
      })()}

      {item.visualType === 'galley' && (
        <>
          {/* Recessed 3D stainless steel sink basin (160 mm deep with drain & overflow) */}
          <group position={[-inwardSign * 0.02, h / 2, -d * 0.24]}>
            <RecessedSink inwardSign={inwardSign} />
          </group>
          {/* Faucet mounted on the wall/back side of the sink, spout arching over the basin */}
          <group position={[-inwardSign * 0.19, h / 2, -d * 0.24]}>
            {/* Vertical riser */}
            <mesh position={[0, 0.11, 0]}>
              <cylinderGeometry args={[0.014, 0.018, 0.22, 12]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.25} metalness={0.85} />
            </mesh>
            {/* Horizontal spout reaching inward over the sink */}
            <mesh position={[inwardSign * 0.075, 0.215, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.011, 0.012, 0.15, 12]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.25} metalness={0.85} />
            </mesh>
            {/* Downward aerator tip */}
            <mesh position={[inwardSign * 0.145, 0.19, 0]}>
              <cylinderGeometry args={[0.011, 0.01, 0.045, 12]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.25} metalness={0.85} />
            </mesh>
            {/* Mixer lever handle */}
            <mesh position={[inwardSign * 0.025, 0.06, 0.032]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.006, 0.006, 0.055, 8]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.25} metalness={0.85} />
            </mesh>
          </group>
          <group position={[-inwardSign * 0.02, h / 2, d * 0.22]} rotation={[0, inwardSign * Math.PI / 2, 0]}>
            <SingleZoneHob />
          </group>
        </>
      )}

      {item.visualType === 'fridge' && (
        <>
          {/* Main fridge body */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[w, h, d]} />
            <meshStandardMaterial
              color={item.color}
              roughness={0.4}
              metalness={0.35}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
            <Edges color={edgeColor} threshold={20} />
          </mesh>
          {/* Door front panel facing the central aisle */}
          <mesh position={[inwardSign * (w / 2 + 0.006), 0, 0]}>
            <boxGeometry args={[0.014, h - 0.04, d - 0.04]} />
            <meshStandardMaterial color="#1e293b" roughness={0.3} metalness={0.5} />
          </mesh>
          {/* Brushed handle */}
          <mesh position={[inwardSign * (w / 2 + 0.02), h * 0.12, -d * 0.36]}>
            <boxGeometry args={[0.015, 0.22, 0.02]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.25} metalness={0.85} />
          </mesh>
        </>
      )}

      {item.visualType === 'fridgeUnit' && (
        <>
          {/* Cabinet carcass, same finish as the galley */}
          <mesh position={[0, -0.02, 0]} castShadow receiveShadow>
            <boxGeometry args={[w - 0.02, h - 0.04, d - 0.01]} />
            <meshStandardMaterial {...kitchenMat} />
            <Edges color={edgeColor} threshold={20} />
          </mesh>
          {/* Continuous worktop matching the galley (skipped when merged into one-piece run) */}
          {!hideWorktop && (
            <mesh position={[0, h / 2 - 0.02, 0]} castShadow={!itemXray} receiveShadow={!itemXray}>
              <boxGeometry args={[w, 0.04, d]} />
              <meshStandardMaterial {...worktopMat} />
              <Edges color={itemXray ? '#38bdf8' : edgeColor} threshold={20} />
            </mesh>
          )}
          {/* LIKEEM 59L fridge door (630 mm tall) set into upper bay of the 880 mm cabinet */}
          <mesh position={[inwardSign * (w / 2 + 0.004), h / 2 - 0.055 - 0.315, 0]}>
            <boxGeometry args={[0.012, 0.63, Math.min(0.47, d - 0.03)]} />
            <meshStandardMaterial color="#1e293b" roughness={0.3} metalness={0.5} />
          </mesh>
          {/* Vertical handle */}
          <mesh position={[inwardSign * (w / 2 + 0.02), h / 2 - 0.28, -Math.min(0.47, d - 0.03) * 0.38]}>
            <boxGeometry args={[0.015, 0.22, 0.02]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.25} metalness={0.85} />
          </mesh>
          {/* Lower under-fridge storage drawer front (fills remaining ~195 mm below the 630 mm fridge) */}
          <mesh position={[inwardSign * (w / 2 + 0.004), -h / 2 + 0.105, 0]}>
            <boxGeometry args={[0.012, 0.17, d - 0.05]} />
            <meshStandardMaterial {...kitchenMat} />
            <Edges color={edgeColor} threshold={20} />
          </mesh>
          {/* Lower drawer pull */}
          <mesh position={[inwardSign * (w / 2 + 0.016), -h / 2 + 0.135, 0]}>
            <boxGeometry args={[0.012, 0.018, 0.14]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.7} roughness={0.3} />
          </mesh>
        </>
      )}

      {item.visualType === 'electrical' && (
        <>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[w, h, d]} />
            <meshStandardMaterial
              color={item.color}
              roughness={0.7}
              metalness={0.2}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
            <Edges color={edgeColor} threshold={20} />
          </mesh>
          {/* Amber electrical stripe */}
          <mesh position={[inwardSign * (w / 2 + 0.003), h * 0.28, 0]}>
            <boxGeometry args={[0.006, 0.04, d * 0.85]} />
            <meshStandardMaterial color="#f59e0b" roughness={0.4} />
          </mesh>
          {/* Inverter unit detail */}
          <mesh position={[inwardSign * (w / 2 + 0.006), -0.02, -d * 0.22]}>
            <boxGeometry args={[0.012, 0.22, 0.32]} />
            <meshStandardMaterial color="#0284c7" roughness={0.4} metalness={0.3} />
          </mesh>
        </>
      )}

      {item.visualType === 'waterTank' && (
        <>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[w, h, d]} />
            <meshStandardMaterial
              color={item.color}
              transparent
              opacity={0.72}
              roughness={0.35}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
            <Edges color={edgeColor} threshold={20} />
          </mesh>
          {/* Top inspection / fill cap */}
          <mesh position={[0, h / 2 + 0.02, -d * 0.3]}>
            <cylinderGeometry args={[0.06, 0.06, 0.04, 16]} />
            <meshStandardMaterial color="#0369a1" roughness={0.5} />
          </mesh>
        </>
      )}

      {item.visualType === 'waterPump' && (
        <>
          {/* Rubber anti-vibration base plate */}
          <mesh position={[0, -h / 2 + 0.01, 0]}>
            <boxGeometry args={[w, 0.02, d]} />
            <meshStandardMaterial color="#1e293b" roughness={0.85} />
          </mesh>
          {/* Cylindrical 12V motor housing */}
          <mesh position={[0, 0.005, -d * 0.14]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[w * 0.36, w * 0.36, d * 0.56, 16]} />
            <meshStandardMaterial
              color="#0f172a"
              roughness={0.45}
              metalness={0.5}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>
          {/* Diaphragm pump head */}
          <mesh position={[0, 0.005, d * 0.28]} castShadow>
            <boxGeometry args={[w * 0.72, h * 0.72, d * 0.32]} />
            <meshStandardMaterial color={item.color} roughness={0.4} metalness={0.25} />
            <Edges color={edgeColor} threshold={20} />
          </mesh>
          {/* Inlet / outlet hose barbs */}
          {[-1, 1].map((s) => (
            <mesh
              key={s}
              position={[s * (w * 0.44), 0.005, d * 0.28]}
              rotation={[0, 0, Math.PI / 2]}
            >
              <cylinderGeometry args={[0.011, 0.011, 0.036, 10]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.35} metalness={0.7} />
            </mesh>
          ))}
        </>
      )}

      {item.visualType === 'waterHeater' && (
        <>
          {/* Insulated outer boiler housing */}
          <mesh position={[0, 0.015, 0]} castShadow receiveShadow>
            <boxGeometry args={[w, h - 0.03, d]} />
            <meshStandardMaterial
              color="#1e293b"
              roughness={0.55}
              metalness={0.3}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
            <Edges color={edgeColor} threshold={20} />
          </mesh>
          {/* Steel mounting brackets at the base */}
          {[-w * 0.38, w * 0.38].map((bx, i) => (
            <mesh key={i} position={[bx, -h / 2 + 0.015, 0]}>
              <boxGeometry args={[0.04, 0.03, d + 0.03]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.4} metalness={0.75} />
            </mesh>
          ))}
          {/* Cold (blue) & Hot (red) water inlet/outlet fittings */}
          <mesh
            position={[inwardSign * (w / 2 + 0.025), -h * 0.18, -d * 0.22]}
            rotation={[0, 0, Math.PI / 2]}
          >
            <cylinderGeometry args={[0.014, 0.014, 0.05, 12]} />
            <meshStandardMaterial color="#38bdf8" roughness={0.35} metalness={0.4} />
          </mesh>
          <mesh
            position={[inwardSign * (w / 2 + 0.025), h * 0.18, -d * 0.22]}
            rotation={[0, 0, Math.PI / 2]}
          >
            <cylinderGeometry args={[0.014, 0.014, 0.05, 12]} />
            <meshStandardMaterial color="#ef4444" roughness={0.35} metalness={0.4} />
          </mesh>
          {/* Front control/junction faceplate */}
          <mesh position={[inwardSign * (w / 2 + 0.005), 0, d * 0.18]}>
            <boxGeometry args={[0.01, h * 0.45, d * 0.34]} />
            <meshStandardMaterial color="#0f172a" roughness={0.3} metalness={0.5} />
          </mesh>
          {/* Power / heating status LED */}
          <mesh position={[inwardSign * (w / 2 + 0.012), h * 0.1, d * 0.18]}>
            <boxGeometry args={[0.004, 0.02, 0.05]} />
            <meshStandardMaterial
              color="#f97316"
              emissive="#ea580c"
              emissiveIntensity={0.8}
            />
          </mesh>
        </>
      )}

      {item.visualType === 'overheadCabinet' && taperedCarcassGeom && (
        <>
          {/* Tapered marine-ply carcass following the angled upper wall */}
          <mesh geometry={taperedCarcassGeom} castShadow receiveShadow>
            <meshStandardMaterial {...shellMat} />
            <Edges color={edgeColor} threshold={20} />
          </mesh>
          {/* 4-door extended locker (front-lounge 1,925 mm) vs standard 2-door */}
          {d > 1.6 ? (
            <>
              {[-0.25, 0, 0.25].map((f) => (
                <mesh key={`seam-${f}`} position={[inwardSign * (w / 2 + 0.002), 0, f * d]}>
                  <boxGeometry args={[0.004, h - 0.02, 0.004]} />
                  <meshStandardMaterial color="#4a3820" roughness={0.8} />
                </mesh>
              ))}
              {[-0.375, -0.125, 0.125, 0.375].map((f) => (
                <mesh key={`latch-${f}`} position={[inwardSign * (w / 2 + 0.006), -h * 0.26, f * d]}>
                  <boxGeometry args={[0.012, 0.025, 0.09]} />
                  <meshStandardMaterial color="#64748b" metalness={0.6} roughness={0.3} />
                </mesh>
              ))}
            </>
          ) : (
            [-d * 0.26, d * 0.26].map((lz) => (
              <mesh key={lz} position={[inwardSign * (w / 2 + 0.006), -h * 0.26, lz]}>
                <boxGeometry args={[0.012, 0.025, 0.09]} />
                <meshStandardMaterial color="#64748b" metalness={0.6} roughness={0.3} />
              </mesh>
            ))
          )}
        </>
      )}

      {item.visualType === 'wardrobe' && (() => {
        const ceilingH = mm(specs.interiorHeight);
        const panelHalf = (mm(specs.roofWidth) - 0.02) / 2;
        const ceilingUndersideAt = (worldX: number) => {
          const u = Math.max(-1, Math.min(1, worldX / panelHalf));
          const archY = 0.035 * (1 - 0.35 * u * u);
          return ceilingH + 0.02 + archY - (showCeilingLining ? 0.04 : 0.008);
        };
        const yBot = -h / 2;
        const aisleX = inwardSign * (w / 2);
        const outerBaseX = -inwardSign * (w / 2);
        const plinthH = Math.max(0, mm(arch.height + 30) - floorY);
        const plinthTopLocalY = yBot + plinthH;
        const archStep = 0.21; // clears rear wheel arch + bevel
        const outerPlinthX = outerBaseX + inwardSign * archStep;
        const outerXAt = (localY: number) => {
          const worldY = Math.max(0, floorY + (localY + h / 2));
          return outerBaseX + inwardSign * wallInwardAt(worldY, ceilingH, wallTaper);
        };
        const aisleTop = ceilingUndersideAt(cx + aisleX) - cy - floorY - 0.002;
        let outerTop = ceilingUndersideAt(cx + outerBaseX + inwardSign * wallTaper) - cy - floorY - 0.002;
        for (let i = 0; i < 4; i++) {
          outerTop = ceilingUndersideAt(cx + outerXAt(outerTop)) - cy - floorY - 0.002;
        }
        const steps = 14;
        const shape = new THREE.Shape();
        if (inwardSign === 1) {
          shape.moveTo(outerPlinthX, yBot);
          shape.lineTo(aisleX, yBot);
          shape.lineTo(aisleX, aisleTop);
          shape.lineTo(outerXAt(outerTop), outerTop);
          for (let i = steps - 1; i >= 0; i--) {
            const ly = plinthTopLocalY + ((outerTop - plinthTopLocalY) * i) / steps;
            shape.lineTo(outerXAt(ly), ly);
          }
          shape.lineTo(outerPlinthX, plinthTopLocalY);
        } else {
          shape.moveTo(aisleX, yBot);
          shape.lineTo(outerPlinthX, yBot);
          shape.lineTo(outerPlinthX, plinthTopLocalY);
          for (let i = 0; i <= steps; i++) {
            const ly = plinthTopLocalY + ((outerTop - plinthTopLocalY) * i) / steps;
            shape.lineTo(outerXAt(ly), ly);
          }
          shape.lineTo(aisleX, aisleTop);
        }
        shape.closePath();

        const geom = new THREE.ExtrudeGeometry(shape, {
          depth: d - 0.008,
          bevelEnabled: false,
        });
        geom.translate(0, 0, -(d - 0.008) / 2);
        geom.computeVertexNormals();

        const upperDoorH = Math.max(0.5, aisleTop - yBot - 0.43);
        const upperDoorY = yBot + 0.4 + upperDoorH / 2;
        const lowerDoorH = 0.36;
        const lowerDoorY = yBot + 0.02 + lowerDoorH / 2;
        const doorX = aisleX + inwardSign * 0.005;

        return (
          <group name="wardrobe-closet">
            {/* Contoured floor-to-ceiling marine-ply carcass */}
            <mesh geometry={geom} castShadow={!itemXray} receiveShadow={!itemXray}>
              <meshStandardMaterial {...shellMat} />
              <Edges color={itemXray ? '#38bdf8' : edgeColor} threshold={20} />
            </mesh>
            {/* Upper hanging wardrobe door + vertical brushed handle */}
            <mesh position={[doorX, upperDoorY, 0]} castShadow={!itemXray} receiveShadow={!itemXray}>
              <boxGeometry args={[0.014, upperDoorH, d - 0.036]} />
              <meshStandardMaterial {...shellMat} />
              <Edges color={itemXray ? '#38bdf8' : edgeColor} threshold={20} />
            </mesh>
            <mesh position={[doorX + inwardSign * 0.016, yBot + 0.96, -d * 0.32]}>
              <boxGeometry args={[0.016, 0.18, 0.02]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.28} />
            </mesh>
            {/* Lower ventilated utility access door (houses water heater) */}
            <mesh position={[doorX, lowerDoorY, 0]} castShadow={!itemXray} receiveShadow={!itemXray}>
              <boxGeometry args={[0.014, lowerDoorH, d - 0.036]} />
              <meshStandardMaterial {...shellMat} />
              <Edges color={itemXray ? '#38bdf8' : edgeColor} threshold={20} />
            </mesh>
            {[-0.08, 0, 0.08].map((ly) => (
              <mesh key={`louver-${ly}`} position={[doorX + inwardSign * 0.01, lowerDoorY + ly, 0]}>
                <boxGeometry args={[0.005, 0.016, d * 0.56]} />
                <meshStandardMaterial color="#1e293b" roughness={0.6} />
              </mesh>
            ))}
            {/* Internal shelf above utility bay & chrome clothes rail (visible in X-Ray) */}
            <mesh position={[inwardSign * (archStep / 2), yBot + 0.39, 0]}>
              <boxGeometry args={[w - archStep - 0.03, 0.018, d - 0.03]} />
              <meshStandardMaterial {...shellMat} />
            </mesh>
            <mesh position={[inwardSign * 0.06, yBot + 1.48, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.013, 0.013, d - 0.06, 12]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.22} />
            </mesh>
          </group>
        );
      })()}

      {item.visualType === 'bungeeRack' && taperedSideGeom && (() => {
        // Three equal bays with a proper full ply front panel & rounded-rectangle cutouts
        // fitted with taut black bungee cords & grommets (matching the over-cab head storage).
        const bayLen = (d - 4 * panel) / 3;
        const frameLipX = 0.045;
        const bottomLip = 0.11; // taller 110 mm front retaining wall so gear won't slide out
        const topLip = 0.05;
        const holeW = Math.max(0.12, bayLen - frameLipX * 2);
        const holeH = Math.max(0.12, h - bottomLip - topLip);
        const holeCenterY = (bottomLip - topLip) / 2;
        const holeR = 0.045;
        // 3 evenly spaced bungee cords across each rounded cutout
        const cordYs = [holeCenterY - holeH * 0.28, holeCenterY, holeCenterY + holeH * 0.28];
        const frontX = inwardSign * (w / 2 - panel / 2);
        const cordX = frontX + inwardSign * (panel / 2 + 0.005);
        const bottomW = w + upperWallLean;
        const bottomX = -inwardSign * (upperWallLean / 2);
        const backSlope = inwardSign * Math.atan2(upperWallLean, h);
        const backLen = Math.hypot(upperWallLean, h - panel);
        const backMidX = -inwardSign * (w / 2 + upperWallLean / 2 - panel / 2);
        const bayCentres = [0, 1, 2].map(
          (i) => -d / 2 + panel + bayLen / 2 + i * (bayLen + panel),
        );
        const dividerZ = [0, 1].map(
          (i) => -d / 2 + panel + bayLen + panel / 2 + i * (bayLen + panel),
        );
        return (
          <group name="open-cargo-rack">
            {/* Solid bottom shelf extending back to meet the angled wall */}
            <mesh position={[bottomX, -h / 2 + panel / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[bottomW, panel, d]} />
              <meshStandardMaterial {...shellMat} />
              <Edges color={edgeColor} threshold={20} />
            </mesh>
            {/* Angled solid back flush against the tapered upper wall */}
            <mesh
              position={[backMidX, panel / 2, 0]}
              rotation={[0, 0, backSlope]}
              castShadow
            >
              <boxGeometry args={[panel, backLen, d]} />
              <meshStandardMaterial {...shellMat} />
            </mesh>
            {/* Tapered solid end panels */}
            {([-1, 1] as const).map((end) => (
              <mesh
                key={end}
                geometry={taperedSideGeom}
                position={[0, panel / 2, end * (d / 2 - panel / 2)]}
                castShadow
              >
                <meshStandardMaterial {...shellMat} />
                <Edges color={edgeColor} threshold={20} />
              </mesh>
            ))}
            {/* Full-depth tapered ply dividers */}
            {dividerZ.map((z) => (
              <mesh
                key={z}
                geometry={taperedSideGeom}
                position={[0, panel / 2, z]}
                castShadow
              >
                <meshStandardMaterial {...shellMat} />
                <Edges color={edgeColor} threshold={20} />
              </mesh>
            ))}
            {/* Full marine-ply front panel with 3 rounded-rectangle cutouts */}
            <BungeeRackFrontFace
              depth={d}
              height={h}
              thickness={panel}
              bayCentres={bayCentres}
              holeW={holeW}
              holeH={holeH}
              holeCenterY={holeCenterY}
              holeR={holeR}
              frontX={frontX}
              material={shellMat}
              edgeColor={edgeColor}
            />
            {/* Taut black bungee cords & grommet tie-off caps across each rounded cutout */}
            {!itemXray &&
              bayCentres.map((bz) =>
                cordYs.map((cy, ci) => (
                  <group key={`${bz}-${ci}`} position={[cordX, cy, bz]}>
                    <mesh rotation={[Math.PI / 2, 0, 0]}>
                      <cylinderGeometry args={[0.005, 0.005, holeW + 0.036, 10]} />
                      <meshStandardMaterial color="#14181f" roughness={0.85} />
                    </mesh>
                    {([-1, 1] as const).map((sign) => (
                      <mesh
                        key={sign}
                        position={[-inwardSign * 0.002, 0, sign * (holeW / 2 + 0.02)]}
                        rotation={[0, 0, Math.PI / 2]}
                      >
                        <cylinderGeometry args={[0.01, 0.01, 0.008, 12]} />
                        <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.6} />
                      </mesh>
                    ))}
                  </group>
                )),
              )}
          </group>
        );
      })()}

      {item.visualType === 'bench' &&
        (item.id.startsWith('bed-twin') ? (
          <TwinLoungeBench item={item} {...finish} />
        ) : (
          <>
            {/* Storage base */}
            <mesh position={[0, -h * 0.12, 0]} castShadow receiveShadow>
              <boxGeometry args={[w - 0.02, h * 0.76, d - 0.02]} />
              <meshStandardMaterial {...benchPlyMat} />
              <Edges color={edgeColor} threshold={20} />
            </mesh>
            {/* Seat cushion */}
            <mesh position={[0, h * 0.38, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, h * 0.24, d]} />
              <meshStandardMaterial
                color={item.color}
                roughness={0.9}
                emissive={emissive}
                emissiveIntensity={emissiveIntensity}
              />
              <Edges color={edgeColor} threshold={20} />
            </mesh>
          </>
        ))}

      {/* Long Twin middle infill: empty in sofa mode (armrests stay upright on the benches);
          in double-bed mode, pull-out slats span the aisle and Bench A's 467 mm armrest lays flat. */}
      {item.visualType === 'infill' && bedExpanded && (
        <group name="twin-bed-infill">
          {/* Slide-out slatted frame spanning the 446 mm aisle between the benches */}
          {sofaBoxesMode !== 'hidden' &&
            Array.from({ length: 13 }).map((_, i) => (
              <mesh
                key={i}
                position={[0, -h / 2 + 0.01, -d / 2 + 0.07 + (i * (d - 0.14)) / 12]}
              >
                <boxGeometry args={[w + 0.12, 0.02, 0.07]} />
                <meshStandardMaterial
                  {...benchPlyMat}
                  transparent={sofaBoxesMode === 'xray'}
                  opacity={sofaBoxesMode === 'xray' ? 0.18 : 1}
                  depthWrite={sofaBoxesMode !== 'xray'}
                />
              </mesh>
            ))}
          {/* Bench A's 446 mm armrest laid flat flush with the bench cushions (full sofa length d) */}
          {sofaCushionsMode !== 'hidden' && (
            <RoundedBox
              name="infill-armrest-mattress"
              position={[0, 0, 0]}
              args={[w, h, d]}
              radius={0.02}
              smoothness={4}
              castShadow={sofaCushionsMode === 'solid'}
              receiveShadow={sofaCushionsMode === 'solid'}
            >
              <meshStandardMaterial
                map={cushionMeta.textured && sofaCushionsMode !== 'xray' ? fabricTex : undefined}
                color={cushionMeta.color}
                roughness={cushionMeta.roughness}
                emissive={emissive}
                emissiveIntensity={emissiveIntensity}
                transparent={sofaCushionsMode === 'xray'}
                opacity={sofaCushionsMode === 'xray' ? 0.18 : 1}
                depthWrite={sofaCushionsMode !== 'xray'}
              />
            </RoundedBox>
          )}
        </group>
      )}

      {item.visualType === 'wetRoom' && (() => {
        const trayH = 0.08;
        const trayY = -h / 2 + trayH / 2;
        const wallT = 0.04;
        const lip = 0.09 + 0.1;
        const topBand = 0.11;
        // Match the lined ceiling underside (ply group at H+20 mm, 34 mm drop, 6 mm ply, 35 mm crown).
        const ceilingH = mm(specs.interiorHeight);
        const panelHalf = (mm(specs.roofWidth) - 0.02) / 2;
        const ceilingUndersideAt = (worldX: number) => {
          const u = Math.max(-1, Math.min(1, worldX / panelHalf));
          const archY = 0.035 * (1 - 0.35 * u * u);
          return ceilingH + 0.02 + archY - 0.034 - 0.006;
        };
        const kitchenX = inwardSign * (w / 2 - 0.02);
        const wallX = -inwardSign * (w / 2 - 0.015);
        const framedTop =
          Math.min(ceilingUndersideAt(cx + wallX), ceilingUndersideAt(cx + kitchenX)) -
          cy -
          floorY -
          0.001;
        const framedBottom = -h / 2;
        const wallH = framedTop - framedBottom;
        const framedY = (framedTop + framedBottom) / 2;
        const topBandY = framedTop - topBand / 2;
        const rodY = framedTop - topBand - 0.05;
        const curtainH = rodY - (-h / 2 + trayH) - 0.02;
        const curtainTop = -h / 2 + trayH + curtainH / 2;
        /*
          Face map (left-rear cubicle, local space):
            −X / −inward  = van outer wall     → SOLID
            −Z            = toward L-sofa/cab  → SOLID
            +X / +inward  = toward kitchen     → framed wall, L-corner cutout
            +Z            = toward rear doors  → framed wall, L-corner cutout
          The L opening wraps the kitchen × rear-door corner with no corner lip or post.
        */
        const sofaZ = -d / 2 + 0.015;
        const rearDoorZ = d / 2 - 0.02;
        const kitchenLipZ = sofaZ + lip / 2 + 0.01;
        const kitchenOpenZ0 = sofaZ + lip + 0.01;
        const kitchenOpenZ1 = rearDoorZ;
        const kitchenOpenLen = Math.max(0.08, kitchenOpenZ1 - kitchenOpenZ0);
        const kitchenOpenZ = (kitchenOpenZ0 + kitchenOpenZ1) / 2;
        const rearFloorOuterX = wallX + inwardSign * 0.01;
        const rearInnerXAt = (localY: number) =>
          rearFloorOuterX +
          inwardSign * (lip + wallInwardAt(Math.max(0, cy + floorY + localY), ceilingH, wallTaper));
        const ceilingLocalAt = (localX: number) =>
          ceilingUndersideAt(cx + localX) - cy - floorY - 0.001;
        let rearLipTop = ceilingLocalAt(
          rearFloorOuterX + wallInwardAt(ceilingH, ceilingH, wallTaper) * inwardSign,
        );
        for (let i = 0; i < 4; i++) {
          rearLipTop = ceilingLocalAt(
            rearFloorOuterX +
              inwardSign * wallInwardAt(Math.max(0, cy + rearLipTop), ceilingH, wallTaper),
          );
        }
        const rearOpenX0 = rearInnerXAt(rodY);
        const rearOpenX1 = kitchenX;
        const rearCurtainX0 = rearInnerXAt(curtainTop);
        const rearCurtainLen = Math.max(0.08, Math.abs(kitchenX - rearCurtainX0));
        const chrome = { color: '#94a3b8', metalness: 0.85, roughness: 0.25 };
        const fabric = {
          color: '#94a3b8',
          roughness: 0.85,
          transparent: true,
          opacity: 0.55,
          depthWrite: false,
        };
        const wallLiningMeta = LINING_MATERIAL_META[wallMaterial];
        const wallMat =
          wallLiningMeta.kind === 'carpet'
            ? {
                map: fabricTex,
                color: wallLiningMeta.color,
                roughness: 0.96,
                emissive,
                emissiveIntensity,
              }
            : wallLiningMeta.kind === 'slatted'
              ? {
                  map: slatTex,
                  color: plyMeta.tint,
                  roughness: plyMeta.roughness,
                  emissive,
                  emissiveIntensity,
                }
              : {
                  map: plyTexture,
                  color: plyMeta.tint,
                  roughness: plyMeta.roughness,
                  emissive,
                  emissiveIntensity,
                };
        return (
          <group name="wet-room-corner-opening">
            <RoundedBox
              position={[0, trayY, 0]}
              args={[w - 0.04, trayH, d - 0.04]}
              radius={0.02}
              smoothness={4}
              castShadow
              receiveShadow
            >
              <meshStandardMaterial color="#94a3b8" roughness={0.4} metalness={0.3} />
            </RoundedBox>

            {/* SOLID — van wall */}
            <mesh position={[wallX, 0, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.04, h - 0.04, d - 0.04]} />
              <meshStandardMaterial {...wallMat} />
              <Edges color={edgeColor} threshold={20} />
            </mesh>
            {/* SOLID — L-sofa / interior face */}
            <mesh position={[0, 0, sofaZ]} castShadow receiveShadow>
              <boxGeometry args={[w - 0.04, h - 0.04, 0.04]} />
              <meshStandardMaterial {...wallMat} />
              <Edges color={edgeColor} threshold={20} />
            </mesh>

            {/* Kitchen-face wall: sofa-side lip + top band, open through the rear corner */}
            <mesh position={[kitchenX, framedY, kitchenLipZ]} castShadow receiveShadow>
              <boxGeometry args={[wallT, wallH, lip]} />
              <meshStandardMaterial {...wallMat} />
              <Edges color={edgeColor} threshold={20} />
            </mesh>
            <mesh position={[kitchenX, topBandY, kitchenOpenZ]} castShadow receiveShadow>
              <boxGeometry args={[wallT, topBand, kitchenOpenLen]} />
              <meshStandardMaterial {...wallMat} />
              <Edges color={edgeColor} threshold={20} />
            </mesh>

            {/* Rear-door wall: van-side lip follows the body taper; top band joins the ceiling */}
            <WetRoomRearLip
              y0={framedBottom}
              y1={rearLipTop}
              floorOuterX={rearFloorOuterX}
              lip={lip}
              cy={cy + floorY}
              ceilingH={ceilingH}
              wallTaper={wallTaper}
              inwardSign={inwardSign}
              z={rearDoorZ}
              thickness={wallT}
              material={wallMat}
              edgeColor={edgeColor}
            />
            <WetRoomRearTopBand
              kitchenX={kitchenX}
              floorOuterX={rearFloorOuterX}
              lip={lip}
              band={topBand}
              cy={cy + floorY}
              ceilingH={ceilingH}
              wallTaper={wallTaper}
              inwardSign={inwardSign}
              ceilingLocalAt={ceilingLocalAt}
              z={rearDoorZ}
              thickness={wallT}
              material={wallMat}
              edgeColor={edgeColor}
            />

            {/* Rounded curtain rail hanging from the L-shaped top band */}
            <WetRoomRoundedRail
              kitchenX={kitchenX}
              rearDoorZ={rearDoorZ}
              kitchenOpenZ0={kitchenOpenZ0}
              kitchenOpenZ1={kitchenOpenZ1}
              rearOpenX0={rearOpenX0}
              rearOpenX1={rearOpenX1}
              rodY={rodY}
              inwardSign={inwardSign}
            />

            {/* Curtains in the kitchen-face cutout */}
            {Array.from({ length: 6 }).map((_, i) => {
              const t = (i + 0.5) / 6;
              const z = kitchenOpenZ0 + t * kitchenOpenLen;
              const wave = Math.sin(i * 1.1) * 0.012;
              return (
                <mesh
                  key={`kitchen-curtain-${i}`}
                  position={[kitchenX - inwardSign * (0.02 + wave), curtainTop, z]}
                >
                  <boxGeometry args={[0.012, curtainH, kitchenOpenLen / 6 - 0.008]} />
                  <meshStandardMaterial {...fabric} />
                </mesh>
              );
            })}
            {/* Curtains in the rear-door cutout */}
            {Array.from({ length: 6 }).map((_, i) => {
              const t = (i + 0.5) / 6;
              const x = rearCurtainX0 + inwardSign * t * rearCurtainLen;
              const wave = Math.sin(i * 1.1) * 0.012;
              return (
                <mesh
                  key={`rear-curtain-${i}`}
                  position={[x, curtainTop, rearDoorZ - 0.02 - wave]}
                >
                  <boxGeometry args={[rearCurtainLen / 6 - 0.008, curtainH, 0.012]} />
                  <meshStandardMaterial {...fabric} />
                </mesh>
              );
            })}

            {/* Shower on van-wall solid face (main toilet is now the dedicated BOXIO component on the tray) */}
            <mesh position={[wallX + inwardSign * 0.04, 0.15, 0.05]}>
              <boxGeometry args={[0.04, 0.12, 0.08]} />
              <meshStandardMaterial {...chrome} />
            </mesh>
            <mesh position={[wallX + inwardSign * 0.07, 0.55, 0.05]} rotation={[0.4, 0, 0]}>
              <cylinderGeometry args={[0.01, 0.01, 0.35, 8]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
            </mesh>
            <mesh position={[wallX + inwardSign * 0.1, 0.72, 0.15]} rotation={[1.1, 0, 0]}>
              <cylinderGeometry args={[0.055, 0.04, 0.04, 16]} />
              <meshStandardMaterial {...chrome} />
            </mesh>
          </group>
        );
      })()}

      {item.visualType === 'lounge' && <FrontLounge item={item} {...finish} />}
      {item.visualType === 'table' && (
        <group position={[0, -h / 2, 0]}>
          {layoutPreset === 'lengthwise-twin' ? (
            <LagunTable
              width={w}
              depth={d}
              height={bedExpanded ? null : h}
              color={tableMeta.color}
              tableTex={tableMeta.textured && !itemXray ? plyTexture : undefined}
              tableRoughness={tableMeta.roughness}
              xray={itemXray}
              expanded={tableExpanded}
              mountX={driveSide === 'RHD' ? 0.281 : -0.281}
              {...finish}
            />
          ) : (
            <PedestalTable
              width={w}
              depth={d}
              height={bedExpanded ? null : h}
              color={tableMeta.color}
              tableTex={tableMeta.textured && !itemXray ? plyTexture : undefined}
              tableRoughness={tableMeta.roughness}
              xray={itemXray}
              {...finish}
            />
          )}
        </group>
      )}

      {item.visualType === 'boxioToilet' && (
        <BoxioToiletUnit
          w={w}
          h={h}
          d={d}
          isSlideOutDrawer={layoutPreset === 'lengthwise-twin'}
          slidOut={toiletSlidOut}
          xray={itemXray}
          benchPlyMat={benchPlyMat}
          edgeColor={edgeColor}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
        />
      )}

      {item.visualType === 'box' && (
        <mesh castShadow receiveShadow>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial
            color={item.color}
            roughness={0.65}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
          <Edges color={edgeColor} threshold={20} />
        </mesh>
      )}

      {/* Roof shopping-list items are drawn in RoofEquipment (fans / solar / rack / deflectors). */}
      {(item.visualType === 'roofFan' ||
        item.visualType === 'solarPanel' ||
        item.visualType === 'roofRack' ||
        item.visualType === 'windDeflector') &&
        null}

      {/* Victron inverter — compact blue unit in the electrical bay */}
      {item.visualType === 'inverter' && (
        <mesh castShadow receiveShadow>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial
            color={item.color}
            roughness={0.45}
            metalness={0.35}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
          <Edges color={edgeColor} threshold={20} />
        </mesh>
      )}

      {/* Fogstar house battery — teal LiFePO4 block */}
      {item.visualType === 'houseBattery' && (
        <mesh castShadow receiveShadow>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial
            color={item.color}
            roughness={0.55}
            metalness={0.2}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
          <Edges color={edgeColor} threshold={20} />
        </mesh>
      )}

      {/* Under-slung 60 L insulated grey waste water tank with drain valve */}
      {item.visualType === 'greyWaterTank' && (
        <group name="grey-water-tank">
          <RoundedBox args={[w, h, d]} radius={0.025} smoothness={2} castShadow receiveShadow>
            <meshStandardMaterial
              color={item.color}
              roughness={0.78}
              metalness={0.08}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
            <Edges color={edgeColor} threshold={20} />
          </RoundedBox>
          {/* Mounting straps */}
          {[-d * 0.28, d * 0.28].map((sz) => (
            <mesh key={`strap-${sz}`} position={[0, -0.005, sz]}>
              <boxGeometry args={[w + 0.016, h + 0.016, 0.032]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.75} roughness={0.35} />
            </mesh>
          ))}
          {/* Top inlet collar from galley sink */}
          <mesh position={[0, h / 2 + 0.025, -d * 0.18]}>
            <cylinderGeometry args={[0.028, 0.03, 0.05, 14]} />
            <meshStandardMaterial color="#1e293b" roughness={0.65} />
          </mesh>
          {/* Bottom drain valve */}
          <mesh position={[inwardSign * (w / 2 - 0.04), -h / 2 - 0.02, d * 0.34]}>
            <cylinderGeometry args={[0.018, 0.022, 0.045, 12]} />
            <meshStandardMaterial color="#ef4444" roughness={0.45} />
          </mesh>
        </group>
      )}

      {/* Autoterm Air 2D 2 kW auxiliary heater housing */}
      {item.visualType === 'auxHeater' && (
        <group name="aux-heater-unit">
          <RoundedBox args={[w, h, d]} radius={0.016} smoothness={2} castShadow receiveShadow>
            <meshStandardMaterial
              color="#334155"
              roughness={0.48}
              metalness={0.55}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
            <Edges color={edgeColor} threshold={20} />
          </RoundedBox>
          {/* Accent amber service cover */}
          <mesh position={[0, h / 2 + 0.003, 0]}>
            <boxGeometry args={[w - 0.018, 0.008, d - 0.06]} />
            <meshStandardMaterial color={item.color} roughness={0.45} metalness={0.25} />
          </mesh>
          {/* Warm air outlet collar & duct nozzle */}
          <mesh position={[0, 0, d / 2 + 0.018]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.032, 0.032, 0.04, 16]} />
            <meshStandardMaterial color="#1e293b" roughness={0.5} metalness={0.4} />
          </mesh>
          {/* Intake grill */}
          <mesh position={[0, 0, -(d / 2 + 0.008)]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 0.018, 16]} />
            <meshStandardMaterial color="#64748b" roughness={0.4} metalness={0.7} />
          </mesh>
        </group>
      )}
    </group>
  );
}

export function InteriorComponents() {
  const {
    components,
    selectedComponentId,
    selectComponent,
    showFloor,
    subfloorThickness,
    floorMaterial,
    worktopFinish,
    itemModes,
  } = useVanStore();
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const plyTexture = useMarinePlyTexture();
  const floorY = getFloorHeightM(showFloor, subfloorThickness, floorMaterial);

  const visibleComponents = components.filter((item) => item.visible);
  const galley = visibleComponents.find((c) => c.visualType === 'galley');

  // Merge galley + contiguous aligned kitchen drawer pods / fridge unit into one seamless countertop slab
  const mergedWorktop = useMemo(() => {
    if (!galley) return null;
    const aligned = visibleComponents
      .filter(
        (c) =>
          (c.visualType === 'galley' ||
            c.visualType === 'storagePod' ||
            c.visualType === 'fridgeUnit') &&
          Math.abs(c.position.x - galley.position.x) <= 5 &&
          Math.abs(c.position.y - galley.position.y) <= 5 &&
          Math.abs(c.dimensions.width - galley.dimensions.width) <= 5 &&
          Math.abs(c.dimensions.height - galley.dimensions.height) <= 5,
      )
      .sort((a, b) => a.position.z - b.position.z);

    if (aligned.length < 2) return null;
    // Keep only the contiguous run that contains `galley` (gap <= 20 mm)
    const galleyIdx = aligned.findIndex((c) => c.id === galley.id);
    if (galleyIdx === -1) return null;
    let startIdx = galleyIdx;
    while (startIdx > 0) {
      const prev = aligned[startIdx - 1];
      const curr = aligned[startIdx];
      if (curr.position.z - (prev.position.z + prev.dimensions.depth) <= 20) {
        startIdx--;
      } else {
        break;
      }
    }
    let endIdx = galleyIdx;
    while (endIdx < aligned.length - 1) {
      const curr = aligned[endIdx];
      const next = aligned[endIdx + 1];
      if (next.position.z - (curr.position.z + curr.dimensions.depth) <= 20) {
        endIdx++;
      } else {
        break;
      }
    }
    const run = aligned.slice(startIdx, endIdx + 1);
    if (run.length < 2) return null;

    const minZ = run[0].position.z;
    const maxZ = Math.max(...run.map((c) => c.position.z + c.dimensions.depth));
    const mergedCenterZ = (minZ + maxZ) / 2;
    const gInwardSign = galley.position.x < 0 ? 1 : -1;
    const sinkWorldZ = galley.position.z + galley.dimensions.depth * 0.26; // gCenterZ - d * 0.24
    return {
      ids: new Set(run.map((c) => c.id)),
      x: mm(galley.position.x),
      y: mm(galley.position.y + galley.dimensions.height) - 0.02,
      z: mm(mergedCenterZ),
      width: mm(galley.dimensions.width),
      depth: mm(maxZ - minZ),
      sinkHole: {
        x: -gInwardSign * 0.02,
        z: mm(sinkWorldZ - mergedCenterZ),
        w: SINK_INNER_W,
        d: SINK_INNER_D,
        r: 0.018,
      },
      xray: run.every((c) => (itemModes[c.id] ?? 'solid') === 'xray'),
    };
  }, [galley, visibleComponents, itemModes]);

  const mergedWorktopGeom = useMemo(() => {
    if (!mergedWorktop) return null;
    return createSlabWithHoleGeometry(
      mergedWorktop.width,
      mergedWorktop.depth,
      0.04,
      mergedWorktop.sinkHole,
    );
  }, [mergedWorktop]);

  const worktopMeta = WORKTOP_FINISH_META[worktopFinish];

  return (
    <group name="camper-interior-components" position={[0, floorY, 0]}>
      {visibleComponents.map((item) => (
        <ComponentMesh
          key={item.id}
          item={item}
          selected={selectedComponentId === item.id}
          hovered={hoveredId === item.id}
          floorY={floorY}
          hideWorktop={mergedWorktop ? mergedWorktop.ids.has(item.id) : false}
          plyTexture={plyTexture}
          onSelect={() => selectComponent(item.id)}
          onHover={(isHovered) =>
            setHoveredId(isHovered ? item.id : hoveredId === item.id ? null : hoveredId)
          }
        />
      ))}
      {mergedWorktop && mergedWorktopGeom && (
        <mesh
          name="kitchen-one-piece-worktop"
          geometry={mergedWorktopGeom}
          position={[mergedWorktop.x, mergedWorktop.y, mergedWorktop.z]}
          castShadow={!mergedWorktop.xray}
          receiveShadow={!mergedWorktop.xray}
        >
          <meshStandardMaterial
            map={worktopMeta.textured && !mergedWorktop.xray ? plyTexture : undefined}
            color={mergedWorktop.xray ? '#38bdf8' : worktopMeta.color}
            roughness={worktopMeta.roughness}
            transparent={mergedWorktop.xray}
            opacity={mergedWorktop.xray ? 0.25 : 1}
            depthWrite={!mergedWorktop.xray}
          />
          <Edges color={mergedWorktop.xray ? '#38bdf8' : '#1e293b'} threshold={20} />
        </mesh>
      )}
      <HangingBunk floorY={floorY} />
      <SleepAreaDivider floorY={floorY} />
      <ScalePeople floorY={floorY} />
      <InteriorLighting floorY={floorY} />
      <ThreeAdultFeatures floorY={floorY} plyTexture={plyTexture} />
    </group>
  );
}
