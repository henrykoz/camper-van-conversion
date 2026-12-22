import { useMemo } from 'react';
import * as THREE from 'three';
import { Edges } from '@react-three/drei';
import { ESPRINTER_L2H2_SPECS, mm, wallInwardAt } from '../../data/vanSpecs';
import { useVanStore } from '../../store/useVanStore';
import {
  CUSHION_MATERIAL_META,
  PLY_FINISH_META,
  useMarinePlyTexture,
  useUpholsteryTexture,
} from './PlyLining';

/** Creates one tapered side-wall divider wing following the Sprinter inner tumblehome curve. */
function createDividerWingGeometry(
  sideSign: 1 | -1,
  outerHalfW: number,
  wingWidth: number,
  topY: number,
  fullHeight: number,
  taper: number,
  thickness: number,
): THREE.BufferGeometry {
  const steps = 14;
  const shape = new THREE.Shape();

  const innerXAt = (y: number) =>
    sideSign * (outerHalfW - wingWidth - wallInwardAt(Math.max(0, y), fullHeight, taper));
  const outerXAt = (y: number) =>
    sideSign * (outerHalfW - wallInwardAt(Math.max(0, y), fullHeight, taper));

  if (sideSign === 1) {
    shape.moveTo(innerXAt(0), 0);
    shape.lineTo(outerXAt(0), 0);
    for (let i = 1; i <= steps; i++) {
      const y = (topY * i) / steps;
      shape.lineTo(outerXAt(y), y);
    }
    shape.lineTo(innerXAt(topY), topY);
    for (let i = steps - 1; i >= 1; i--) {
      const y = (topY * i) / steps;
      shape.lineTo(innerXAt(y), y);
    }
  } else {
    shape.moveTo(outerXAt(0), 0);
    shape.lineTo(innerXAt(0), 0);
    for (let i = 1; i <= steps; i++) {
      const y = (topY * i) / steps;
      shape.lineTo(innerXAt(y), y);
    }
    shape.lineTo(outerXAt(topY), topY);
    for (let i = steps - 1; i >= 1; i--) {
      const y = (topY * i) / steps;
      shape.lineTo(outerXAt(y), y);
    }
  }
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
  geom.translate(0, 0, -thickness / 2);
  geom.computeVertexNormals();
  return geom;
}

/** Pleated fabric curtain panel rendered at a single X span and height. */
function PleatedCurtain({
  xStart,
  xEnd,
  height,
  yCenter,
  z,
  pleats,
  color,
  texture,
}: {
  xStart: number;
  xEnd: number;
  height: number;
  yCenter: number;
  z: number;
  pleats: number;
  color: string;
  texture: THREE.CanvasTexture;
}) {
  const geom = useMemo(() => {
    const segsX = Math.max(12, pleats * 6);
    const g = new THREE.PlaneGeometry(Math.abs(xEnd - xStart), height, segsX, 1);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const u = (pos.getX(i) / Math.abs(xEnd - xStart)) + 0.5;
      const wave = Math.sin(u * pleats * Math.PI * 2) * 0.018;
      pos.setZ(i, wave);
    }
    g.computeVertexNormals();
    return g;
  }, [xStart, xEnd, height, pleats]);

  return (
    <mesh geometry={geom} position={[(xStart + xEnd) / 2, yCenter, z]} castShadow receiveShadow>
      <meshStandardMaterial
        map={texture}
        color={color}
        roughness={0.92}
        metalness={0.0}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

/**
 * Tapered side-wall area divider separating the kitchen from the rear sofa/sleeping area
 * in the Long Twin layout (`z = 1,410 mm`), fitted with an overhead curtain rail and
 * open/close pleated privacy curtains.
 */
export function SleepAreaDivider({ floorY }: { floorY: number }) {
  const {
    layoutPreset,
    showSleepDivider,
    showSleepCurtains,
    sleepCurtainsOpen,
    floorVariant,
    plyFinish,
    cushionMaterial,
    showWallLining,
    showCeilingLining,
  } = useVanStore();
  const plyTex = useMarinePlyTexture();
  const fabricTex = useUpholsteryTexture();

  const specs = ESPRINTER_L2H2_SPECS[floorVariant];
  const W = mm(specs.maxWidth);
  const halfW = W / 2;
  const H = mm(specs.interiorHeight);
  const roofW = mm(specs.roofWidth);
  const taper = (W - roofW) / 2;

  // Match wall lining inner face & ceiling lining underside
  const wallInset = showWallLining ? 0.054 : 0.01;
  const outerHalfW = halfW - wallInset;
  const wingW = 0.115; // 115 mm tapered side framing wings (matches cab divider proportions)
  const wingT = 0.012; // 12 mm marine ply divider
  const dividerZ = 1.41; // exact seam where kitchen ends & twin lounge sofas begin

  // Ceiling underside near the aisle (shifted into floorY-relative local coordinates)
  const topY = Math.max(1.5, H + 0.02 + 0.028 - (showCeilingLining ? 0.04 : 0.008) - floorY);
  const rodY = topY - 0.045;
  const curtainBottomY = 0.02;
  const curtainH = Math.max(0.5, rodY - curtainBottomY);
  const curtainCenterY = curtainBottomY + curtainH / 2;

  // Rod spans between the inner upper faces of the left & right tapered wings
  const rodHalfW = outerHalfW - wallInwardAt(rodY + floorY, H, taper) - 0.015;

  const { leftWingGeom, rightWingGeom } = useMemo(
    () => ({
      leftWingGeom: createDividerWingGeometry(-1, outerHalfW, wingW, topY, H, taper, wingT),
      rightWingGeom: createDividerWingGeometry(1, outerHalfW, wingW, topY, H, taper, wingT),
    }),
    [outerHalfW, wingW, topY, H, taper, wingT],
  );

  if (layoutPreset !== 'lengthwise-twin' || (!showSleepDivider && !showSleepCurtains)) return null;

  const plyMeta = PLY_FINISH_META[plyFinish];
  const cushionMeta = CUSHION_MATERIAL_META[cushionMaterial];

  // Open = gathered neatly beside each tapered wing; Closed = meets across the center
  const openHalfGap = Math.max(0.32, rodHalfW - 0.24);
  const curtainZ = dividerZ + 0.018;

  return (
    <group name="sleep-area-divider">
      {/* Tapered left & right side-wall ply wings */}
      {showSleepDivider && (
        <>
          <mesh geometry={leftWingGeom} position={[0, 0, dividerZ]} castShadow receiveShadow>
            <meshStandardMaterial map={plyTex} color={plyMeta.tint} roughness={plyMeta.roughness} />
            <Edges threshold={25} color="#785a32" />
          </mesh>
          <mesh geometry={rightWingGeom} position={[0, 0, dividerZ]} castShadow receiveShadow>
            <meshStandardMaterial map={plyTex} color={plyMeta.tint} roughness={plyMeta.roughness} />
            <Edges threshold={25} color="#785a32" />
          </mesh>
        </>
      )}

      {/* Overhead brushed curtain rod & pleated privacy curtains (independent toggle) */}
      {showSleepCurtains && (
        <>
          <mesh position={[0, rodY, curtainZ]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.01, 0.01, rodHalfW * 2, 16]} />
            <meshStandardMaterial color="#1e293b" roughness={0.35} metalness={0.75} />
          </mesh>

          {sleepCurtainsOpen ? (
            <>
              <PleatedCurtain
                xStart={-rodHalfW + 0.01}
                xEnd={-openHalfGap}
                height={curtainH}
                yCenter={curtainCenterY}
                z={curtainZ}
                pleats={5}
                color={cushionMeta.color}
                texture={fabricTex}
              />
              <PleatedCurtain
                xStart={openHalfGap}
                xEnd={rodHalfW - 0.01}
                height={curtainH}
                yCenter={curtainCenterY}
                z={curtainZ}
                pleats={5}
                color={cushionMeta.color}
                texture={fabricTex}
              />
            </>
          ) : (
            <>
              <PleatedCurtain
                xStart={-rodHalfW + 0.01}
                xEnd={-0.005}
                height={curtainH}
                yCenter={curtainCenterY}
                z={curtainZ}
                pleats={8}
                color={cushionMeta.color}
                texture={fabricTex}
              />
              <PleatedCurtain
                xStart={0.005}
                xEnd={rodHalfW - 0.01}
                height={curtainH}
                yCenter={curtainCenterY}
                z={curtainZ}
                pleats={8}
                color={cushionMeta.color}
                texture={fabricTex}
              />
            </>
          )}
        </>
      )}
    </group>
  );
}
