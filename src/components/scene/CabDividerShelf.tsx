import { useMemo } from 'react';
import * as THREE from 'three';
import { Edges } from '@react-three/drei';
import { wallInwardAt } from '../../data/vanSpecs';
import { ShellVisibilityMode, useVanStore } from '../../store/useVanStore';
import { PLY_FINISH_META, useMarinePlyTexture } from './PlyLining';

interface CabDividerShelfProps {
  halfW: number;
  height: number;
  taper: number;
}

/**
 * Adds a rounded rectangle path centered at (cx, cy) to a Shape or Path.
 */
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
  const cr = Math.min(r, hw * 0.85, hh * 0.85);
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

/**
 * Seamless 6 mm marine-ply cab divider + over-cab shelf accessed from the cargo area.
 * - Outer contour hugs the tapered Sprinter inner walls cleanly from floor to ceiling.
 * - Lower walk-through cutout runs from floor up to shelf underside with 100 mm side lips.
 * - Upper rounded-corner rectangular shelf opening gives cargo-side access above the cab seats.
 * - Taut black bungee cords keep gear secured on the shelf.
 * - One unified piece supporting Solid / X-Ray / Hide and Ply Coat finishes.
 */
export function CabDividerShelf({ halfW, height, taper }: CabDividerShelfProps) {
  const plyFinish = useVanStore((s) => s.plyFinish);
  const mode: ShellVisibilityMode = useVanStore((s) => s.cabDividerMode);
  const openContextMenu = useVanStore((s) => s.openContextMenu);
  const texture = useMarinePlyTexture();

  const xray = mode === 'xray';
  const meta = PLY_FINISH_META[plyFinish];

  const plyT = 0.006; // 6 mm marine ply face
  const lip = 0.1; // 100 mm side & top lip
  const shelfDepth = 0.5; // extends 500 mm forward into the ~806 mm deep H2 over-cab brow cavity
  const shelfBottomY = Math.max(1.62, height - 0.36); // ~1,649 mm off floor — cleanly above the 1,590 mm windshield top
  const topY = height - 0.015;
  const outerW = halfW - 0.01;
  const steps = 12;

  // Shelf opening (narrowed to 780 mm so bungee cord & grommets clear the kitchen overhead cabinet at ±449 mm)
  const openW = Math.min(0.78, (outerW - wallInwardAt(shelfBottomY + 0.15, height, taper) - lip) * 2 - 0.06);
  const openH = Math.min(0.21, topY - shelfBottomY - 0.08);
  const openCenterY = shelfBottomY + 0.04 + openH / 2;
  const openR = 0.045;

  // Walk-through arch height (reaches right up to the underside of the over-cab shelf)
  const archTopY = shelfBottomY;

  const { faceGeom, shelfFloorGeom } = useMemo(() => {
    // 1. Contoured one-piece front face (outer shape + walk-through arch + rounded shelf opening)
    const shape = new THREE.Shape();
    // Bottom-left -> walk-through opening bottom-left -> up inside left -> across underside of shelf -> down inside right -> bottom-right
    shape.moveTo(-outerW, 0);
    shape.lineTo(-outerW + lip, 0);
    for (let i = 1; i <= steps; i++) {
      const y = (archTopY * i) / steps;
      shape.lineTo(-(outerW - lip - wallInwardAt(y, height, taper)), y);
    }
    for (let i = steps; i >= 1; i--) {
      const y = (archTopY * i) / steps;
      shape.lineTo(outerW - lip - wallInwardAt(y, height, taper), y);
    }
    shape.lineTo(outerW - lip, 0);
    shape.lineTo(outerW, 0);
    // Up outer right wall all the way to the ceiling
    for (let i = 1; i <= steps; i++) {
      const y = (topY * i) / steps;
      shape.lineTo(outerW - wallInwardAt(y, height, taper), y);
    }
    // Across top -> down outer left wall
    for (let i = steps; i >= 1; i--) {
      const y = (topY * i) / steps;
      shape.lineTo(-(outerW - wallInwardAt(y, height, taper)), y);
    }
    shape.closePath();

    // Punch rounded rectangular access opening for the over-cab shelf
    const shelfHole = new THREE.Path();
    traceRoundedRect(shelfHole, 0, openCenterY, openW, openH, openR);
    shape.holes.push(shelfHole);

    const fg = new THREE.ExtrudeGeometry(shape, {
      depth: plyT,
      bevelEnabled: false,
      curveSegments: 12,
    });

    // 2. Shelf deck spanning forward (-Z) into the over-cab cavity
    const wBot = (outerW - wallInwardAt(shelfBottomY, height, taper)) * 2 - 0.02;
    const wTop = (outerW - wallInwardAt(topY, height, taper)) * 2 - 0.02;
    const floorShape = new THREE.Shape();
    floorShape.moveTo(-wBot / 2, 0);
    floorShape.lineTo(wBot / 2, 0);
    floorShape.lineTo(wTop / 2, shelfDepth);
    floorShape.lineTo(-wTop / 2, shelfDepth);
    floorShape.closePath();

    const sfg = new THREE.ExtrudeGeometry(floorShape, {
      depth: 0.012,
      bevelEnabled: false,
    });
    sfg.rotateX(-Math.PI / 2);

    return {
      faceGeom: fg,
      shelfFloorGeom: sfg,
    };
  }, [outerW, lip, archTopY, topY, height, taper, openW, openH, openCenterY, openR, shelfBottomY, shelfDepth, plyT]);

  if (mode === 'hidden') return null;

  const matProps = xray
    ? {
        color: meta.color,
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
        roughness: meta.roughness,
        metalness: 0.02,
        side: THREE.DoubleSide as THREE.Side,
      }
    : {
        map: texture,
        color: meta.tint,
        roughness: meta.roughness,
        metalness: 0.02,
        side: THREE.DoubleSide as THREE.Side,
      };
  const edgeColor = xray ? '#38bdf8' : '#785a32';
  const cordYs = [openCenterY - openH * 0.24, openCenterY + openH * 0.2];

  return (
    <group
      name="cab-divider-shelf"
      position={[0, 0, -0.015]}
      onContextMenu={(e) => {
        e.stopPropagation();
        e.nativeEvent.preventDefault();
        openContextMenu('cab-divider', e.nativeEvent.clientX, e.nativeEvent.clientY);
      }}
    >
      {/* Seamless one-piece contoured 6 mm ply divider + over-cab header */}
      <mesh geometry={faceGeom} castShadow={!xray} receiveShadow={!xray}>
        <meshStandardMaterial {...matProps} />
        <Edges threshold={25} color={edgeColor} />
      </mesh>

      {/* Over-cab shelf bottom deck extending forward above driver & passenger */}
      <mesh
        geometry={shelfFloorGeom}
        position={[0, shelfBottomY, 0]}
        castShadow={!xray}
        receiveShadow={!xray}
      >
        <meshStandardMaterial {...matProps} />
        <Edges threshold={25} color={edgeColor} />
      </mesh>

      {/* Taut black bungee cords across the rounded over-cab shelf opening */}
      {!xray &&
        cordYs.map((cy, i) => (
          <group key={i} position={[0, cy, plyT + 0.006]}>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.005, 0.005, openW + 0.04, 10]} />
              <meshStandardMaterial color="#14181f" roughness={0.85} />
            </mesh>
            {/* Left & right grommet tie-off caps */}
            {([-1, 1] as const).map((sign) => (
              <mesh key={sign} position={[sign * (openW / 2 + 0.022), 0, -0.002]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.01, 0.01, 0.008, 12]} />
                <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.6} />
              </mesh>
            ))}
          </group>
        ))}
    </group>
  );
}
