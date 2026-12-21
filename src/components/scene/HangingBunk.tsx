import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Edges, RoundedBox } from '@react-three/drei';
import { ESPRINTER_L2H2_SPECS, mm, wallInwardAt } from '../../data/vanSpecs';
import { useVanStore } from '../../store/useVanStore';
import { CEILING_LTRACK_X } from './LTrackSystem';
import { CUSHION_MATERIAL_META, useUpholsteryTexture } from './PlyLining';

/** Angled heavy-duty webbing strap connecting a bunk corner bracket to a ceiling L-track ring. */
function SuspensionStrap({
  from,
  to,
}: {
  from: [number, number, number];
  to: [number, number, number];
}) {
  const { mid, quat, len, bucklePos } = useMemo(() => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const dir = new THREE.Vector3().subVectors(b, a);
    const length = dir.length();
    const midpoint = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir.clone().normalize(),
    );
    const buckle = new THREE.Vector3().lerpVectors(a, b, 0.72);
    return { mid: midpoint, quat: q, len: length, bucklePos: buckle };
  }, [from, to]);

  return (
    <group>
      {/* Flat black polyester webbing strap */}
      <mesh position={mid} quaternion={quat} castShadow>
        <boxGeometry args={[0.004, len, 0.032]} />
        <meshStandardMaterial color="#14181e" roughness={0.85} metalness={0.05} />
      </mesh>
      {/* Ratchet / cam buckle adjuster */}
      <mesh position={bucklePos} quaternion={quat}>
        <boxGeometry args={[0.016, 0.055, 0.038]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.35} metalness={0.8} />
      </mesh>
      {/* Ceiling L-track double-stud pear ring */}
      <mesh position={to}>
        <torusGeometry args={[0.016, 0.0035, 8, 16]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.3} metalness={0.85} />
      </mesh>
      {/* Bunk corner anchor loop */}
      <mesh position={from}>
        <torusGeometry args={[0.014, 0.0035, 8, 16]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.3} metalness={0.85} />
      </mesh>
    </group>
  );
}

export type BunkFrameFinish = 'black' | 'aluminium' | 'lime' | 'ply';

export const BUNK_FRAME_META: Record<
  BunkFrameFinish,
  { label: string; color: string; metalness: number; roughness: number; edgeColor: string }
> = {
  black: {
    label: 'Black',
    color: '#1b2028',
    metalness: 0.45,
    roughness: 0.48,
    edgeColor: '#475569',
  },
  aluminium: {
    label: 'Aluminium',
    color: '#c4cdd8',
    metalness: 0.78,
    roughness: 0.32,
    edgeColor: '#64748b',
  },
  lime: {
    label: 'Lime',
    color: '#84cc16',
    metalness: 0.25,
    roughness: 0.42,
    edgeColor: '#4d7c0f',
  },
  ply: {
    label: 'Ply',
    color: '#c9a675',
    metalness: 0.02,
    roughness: 0.75,
    edgeColor: '#7c5d35',
  },
};

/**
 * Suspended modular hanging bunk bed mounted between the rear wall L-track
 * and the ceiling L-track via angled webbing straps (VAN|concept style).
 * Rendered inside the floorY-shifted interior components group so y is above the finished floor.
 */
export function HangingBunk({ floorY }: { floorY: number }) {
  const {
    layoutPreset,
    driveSide,
    showHangingBunk,
    hangingBunkFolded,
    bunkFrameFinish,
    floorVariant,
    cushionMaterial,
    showCeilingLining,
    showWallLining,
  } = useVanStore();
  const carpetTex = useUpholsteryTexture();
  const pivotRef = useRef<THREE.Group>(null);

  const specs = ESPRINTER_L2H2_SPECS[floorVariant];
  const W = mm(specs.maxWidth);
  const halfW = W / 2;
  const H = mm(specs.interiorHeight);
  const roofW = mm(specs.roofWidth);
  const taper = (W - roofW) / 2;
  const crownH = 0.035;

  // Layout placement:
  // - transverse: hidden completely
  // - front-lounge: above the main L-sofa side wall (opposite the sliding door), z = 80..1,930 mm
  // - lengthwise-twin: left rear wall (side without rear cargo window), z = 1,475..3,325 mm
  const isFrontLounge = layoutPreset === 'front-lounge';
  const sideSign: 1 | -1 = isFrontLounge ? (driveSide === 'RHD' ? 1 : -1) : -1;
  const wallInwardOffset = showWallLining ? 0.056 : 0.044;

  // Bunk dimensions: 1,850 mm long × 660 mm wide, slim 46 mm frame + 90 mm mattress
  const bunkLen = 1.85;
  const bunkW = 0.66;
  const frameH = 0.046;
  const mattressH = 0.09;
  const bunkY = 1.0; // bottom of bunk frame above finished floor
  const bunkCenterZ = isFrontLounge ? 1.005 : 2.4;

  // Slight inward angle so folded bunk hugs the upper Sprinter wall tumblehome cleanly
  const hingeY = bunkY + frameH / 2;
  const wallInAtHinge = wallInwardAt(hingeY + floorY, H, taper);
  const wallInAtFoldedTop = wallInwardAt(Math.min(H, hingeY + bunkW + floorY), H, taper);
  const wallLeanRad = Math.atan2(wallInAtFoldedTop - wallInAtHinge, bunkW);
  const foldedAngle = -sideSign * (Math.PI / 2 - wallLeanRad);
  const targetAngle = hangingBunkFolded ? foldedAngle : 0;

  // On left wall (sideSign = -1), hinge sits just inside the wall face; bunk extends +X into aisle
  const wallFaceX = sideSign * (halfW - wallInAtHinge - wallInwardOffset);
  // Shift the pivot inward when folded so the 90 mm mattress stays strictly inside the van wall
  const foldedPivotX = wallFaceX - sideSign * (mattressH + frameH / 2 + 0.016);
  const targetPivotX = hangingBunkFolded ? foldedPivotX : wallFaceX;

  useFrame((_, delta) => {
    if (!pivotRef.current) return;
    const speed = Math.min(1, delta * 8);
    pivotRef.current.rotation.z = THREE.MathUtils.lerp(
      pivotRef.current.rotation.z,
      targetAngle,
      speed,
    );
    pivotRef.current.position.x = THREE.MathUtils.lerp(
      pivotRef.current.position.x,
      targetPivotX,
      speed,
    );
  });

  if (layoutPreset === 'transverse' || !showHangingBunk) return null;

  const localFrameCenterX = -sideSign * (bunkW / 2 + 0.008);
  const aisleEdgeX = wallFaceX - sideSign * (bunkW - 0.02);

  // Ceiling L-track anchor height (shifted into floorY-relative local coordinates)
  const panelHalf = (roofW - 0.02) / 2;
  const ceilTrackX = sideSign * CEILING_LTRACK_X;
  const u = Math.max(-1, Math.min(1, ceilTrackX / panelHalf));
  const archY = crownH * (1 - 0.35 * u * u);
  const ceilingAnchorY = H + 0.02 + archY - (showCeilingLining ? 0.04 : 0.008) - 0.012 - floorY;

  const frameMeta = BUNK_FRAME_META[bunkFrameFinish];
  const cushionMeta = CUSHION_MATERIAL_META[cushionMaterial];

  const strapZs = [bunkCenterZ - bunkLen * 0.36, bunkCenterZ + bunkLen * 0.38];

  return (
    <group name="hanging-bunk-bed">
      {/* Wall-side hinge pivot: smoothly folds bunk UP flush inside the van wall */}
      <group
        ref={pivotRef}
        position={[targetPivotX, hingeY, 0]}
        rotation={[0, 0, targetAngle]}
      >
        {/* Rigid modular perimeter frame */}
        <RoundedBox
          args={[bunkW, frameH, bunkLen]}
          radius={0.012}
          smoothness={2}
          position={[localFrameCenterX, 0, bunkCenterZ]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial
            color={frameMeta.color}
            metalness={frameMeta.metalness}
            roughness={frameMeta.roughness}
          />
          <Edges threshold={25} color={frameMeta.edgeColor} />
        </RoundedBox>

        {/* High-density mattress (faces the wall when folded up so only the sleek frame shows) */}
        <RoundedBox
          args={[bunkW - 0.024, mattressH, bunkLen - 0.024]}
          radius={0.02}
          smoothness={3}
          position={[localFrameCenterX, frameH / 2 + mattressH / 2, bunkCenterZ]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial
            map={cushionMeta.textured ? carpetTex : undefined}
            color={cushionMeta.color}
            roughness={cushionMeta.roughness}
          />
        </RoundedBox>
      </group>

      {/* Wall L-track mounting hinge cleats */}
      {[bunkCenterZ - bunkLen * 0.38, bunkCenterZ, bunkCenterZ + bunkLen * 0.38].map((kz, i) => (
        <mesh
          key={`cleat-${i}`}
          position={[wallFaceX - sideSign * 0.018, hingeY, kz]}
          castShadow
        >
          <boxGeometry args={[0.036, frameH + 0.02, 0.08]} />
          <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.7} />
        </mesh>
      ))}

      {/* Angled ceiling suspension straps hooked into the ceiling L-track (hidden when folded) */}
      {!hangingBunkFolded &&
        strapZs.map((sz, i) => (
          <SuspensionStrap
            key={`strap-${i}`}
            from={[aisleEdgeX, bunkY + frameH + 0.01, sz]}
            to={[ceilTrackX, ceilingAnchorY, sz]}
          />
        ))}
    </group>
  );
}
