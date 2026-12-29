import { type ReactNode, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Edges } from '@react-three/drei';
import { TessellateModifier } from 'three/examples/jsm/modifiers/TessellateModifier.js';
import { ESPRINTER_L2H2_SPECS, mm, wallInwardAt } from '../../data/vanSpecs';
import {
  type CabSeat,
  type RearDoorAngle,
  ShellVisibilityMode,
  useVanStore,
} from '../../store/useVanStore';
import { SIDE_GLASS, TINTED_GLASS, VanWindow } from './VanWindow';
import { cargoRibZs, computeRoofLayout, RoofEquipment } from './RoofEquipment';
import {
  CeilingPlyLining,
  DoorPlyCard,
  LiningMaterial,
  PlyFinish,
  RearDoorInteriorTrim,
  SlidingDoorUpperLining,
  traceRearDoorWindowPath,
  useMarinePlyTexture,
  WallPlyLining,
} from './PlyLining';
import { CabDividerShelf } from './CabDividerShelf';
import { CargoFloor, getFloorHeightM } from './CargoFloor';
import { LTrackSystem } from './LTrackSystem';

// Factory stamped cargo opening (front) + VanPimps 800×270 universal opening window (rear behind sofa).
// VanPimps URL: https://www.vanpimps.co.uk/product/universal-conversion-window-opening/
// Overall glass: 800 × 270 mm, sliding opening cutout: 355 × 151 mm, 82–86% privacy tint.
type WindowStamp = {
  z: number;
  y: number;
  length: number;
  height: number;
  slider?: { length: number; height: number };
};

const LARGE_STAMP: WindowStamp = { z: 0.78, y: 1.32, length: 1.05, height: 0.52 };
const SMALL_STAMP: WindowStamp = {
  z: 2.75,
  y: 1.36,
  length: 0.8,
  height: 0.27,
  slider: { length: 0.355, height: 0.151 },
};

// Paint & trim palette matching the UK Blue-Grey eSprinter L2H2 reference photos
const BODY_PAINT = '#5a6d82';
const DOOR_PAINT = '#607486';
const TRIM_DARK = '#1a1f27';
const RUBBER_BLACK = '#0c0e12';
const PLASTIC_GREY = '#2a3038';
const FRONT_AXLE = 1.52; // forward from the B-pillar (world -Z) — 1.52 + 2.15 = 3.67 m L2 wheelbase
const WHEEL_Y = -0.34;
const ARCH_RADIUS = 0.42;
const ARCH_LIP = 0.045;
const ARCH_BEVEL = 0.012;
const CAB_WALL_STEPS = 14;
const CAB_SHOULDER_STEPS = 10;
const CAB_BELLY_STEPS = 6;

function getMaterialProps(mode: ShellVisibilityMode, baseColor: string) {
  if (mode === 'xray') {
    return {
      color: '#38bdf8',
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      roughness: 0.35,
      metalness: 0.1,
      side: THREE.DoubleSide as THREE.Side,
    };
  }
  return {
    color: baseColor,
    transparent: false,
    opacity: 1,
    depthWrite: true,
    roughness: 0.32,
    metalness: 0.28,
    side: THREE.DoubleSide as THREE.Side,
  };
}

/** Pressed metal lip around a cargo window opening (open centre for the glass). */
function PanelStampLip({
  position,
  angle,
  length,
  height,
  sideSign,
  color,
}: {
  position: [number, number, number];
  angle: number;
  length: number;
  height: number;
  sideSign: 1 | -1;
  color: string;
}) {
  const lip = 0.028;
  const x = sideSign * 0.003;
  const mat = { color, roughness: 0.38, metalness: 0.26 };
  return (
    <group position={position} rotation={[0, 0, angle]}>
      <mesh position={[x, (height + lip) / 2, 0]}>
        <boxGeometry args={[0.01, lip, length + lip * 2]} />
        <meshStandardMaterial {...mat} />
      </mesh>
      <mesh position={[x, -(height + lip) / 2, 0]}>
        <boxGeometry args={[0.01, lip, length + lip * 2]} />
        <meshStandardMaterial {...mat} />
      </mesh>
      <mesh position={[x, 0, (length + lip) / 2]}>
        <boxGeometry args={[0.01, height, lip]} />
        <meshStandardMaterial {...mat} />
      </mesh>
      <mesh position={[x, 0, -(length + lip) / 2]}>
        <boxGeometry args={[0.01, height, lip]} />
        <meshStandardMaterial {...mat} />
      </mesh>
    </group>
  );
}

/** Stamped opening + bonded cargo side glass. */
function CargoSideWindow({
  position,
  angle,
  length,
  height,
  depth,
  sideSign,
  color,
  mode,
  slider,
}: {
  position: [number, number, number];
  angle: number;
  length: number;
  height: number;
  depth: number;
  sideSign: 1 | -1;
  color: string;
  mode: ShellVisibilityMode;
  slider?: { length: number; height: number };
}) {
  return (
    <group>
      <PanelStampLip
        position={position}
        angle={angle}
        length={length}
        height={height}
        sideSign={sideSign}
        color={color}
      />
      <VanWindow
        position={position}
        angle={angle}
        length={length - 0.04}
        height={height - 0.04}
        depth={depth}
        mode={mode}
        glass="tinted"
        slider={slider}
      />
    </group>
  );
}

/**
 * Extruded multi-segment curved Sprinter side-wall profile.
 */
function createCurvedWallGeometry(
  length: number,
  yBottom: number,
  yTop: number,
  fullHeight: number,
  maxTaper: number,
  thickness: number,
  sideSign: 1 | -1,
): THREE.BufferGeometry {
  const steps = 12;
  const shape = new THREE.Shape();

  const innerPts: [number, number][] = [];
  const outerPts: [number, number][] = [];

  for (let i = 0; i <= steps; i++) {
    const y = yBottom + ((yTop - yBottom) * i) / steps;
    const inward = wallInwardAt(Math.max(0, y), fullHeight, maxTaper);
    const rockerTuck = y < 0 ? Math.abs(y) * 0.22 : 0;
    const inX = -sideSign * (inward + rockerTuck);
    const outX = sideSign * thickness - sideSign * (inward + rockerTuck);
    innerPts.push([inX, y]);
    outerPts.push([outX, y]);
  }

  shape.moveTo(innerPts[0][0], innerPts[0][1]);
  for (let i = 1; i < innerPts.length; i++) {
    shape.lineTo(innerPts[i][0], innerPts[i][1]);
  }
  for (let i = outerPts.length - 1; i >= 0; i--) {
    shape.lineTo(outerPts[i][0], outerPts[i][1]);
  }
  shape.closePath();

  return new THREE.ExtrudeGeometry(shape, {
    depth: length,
    bevelEnabled: false,
  });
}

/**
 * Contoured internal structural rib hugging the curved Sprinter inner wall skin.
 * Protrudes inward by `depth` (into the cargo area) between `yBottom` and `yTop`.
 */
function createInteriorRibGeometry(
  ribWidthZ: number,
  yBottom: number,
  yTop: number,
  fullHeight: number,
  maxTaper: number,
  ribDepth: number,
  sideSign: 1 | -1,
): THREE.BufferGeometry {
  const steps = Math.max(4, Math.ceil(((yTop - yBottom) / fullHeight) * 14));
  const shape = new THREE.Shape();

  const outerPts: [number, number][] = [];
  const innerPts: [number, number][] = [];

  for (let i = 0; i <= steps; i++) {
    const y = yBottom + ((yTop - yBottom) * i) / steps;
    const inward = wallInwardAt(Math.max(0, y), fullHeight, maxTaper);
    // Flush against the inner wall skin
    outerPts.push([-sideSign * inward, y]);
    // Protruding inward into the cargo bay
    innerPts.push([-sideSign * (inward + ribDepth), y]);
  }

  shape.moveTo(outerPts[0][0], outerPts[0][1]);
  for (let i = 1; i < outerPts.length; i++) {
    shape.lineTo(outerPts[i][0], outerPts[i][1]);
  }
  for (let i = innerPts.length - 1; i >= 0; i--) {
    shape.lineTo(innerPts[i][0], innerPts[i][1]);
  }
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: ribWidthZ,
    bevelEnabled: false,
  });
  // Center along Z so placing at `z = rz` centers the rib on the station
  geom.translate(0, 0, -ribWidthZ / 2);
  return geom;
}

/**
 * Realistic Mercedes-Benz Sprinter H2 roof cross-section:
 * Smoothly rounded cant-rail shoulders transitioning into a nearly flat top deck
 * (only ~30 mm water-shedding camber, matching the real VS30 H2 photos).
 */
function createSprinterRoofGeometry(
  length: number,
  roofWidth: number,
  crownHeight: number,
  thickness: number,
): THREE.BufferGeometry {
  const halfRW = roofWidth / 2;
  const shoulderW = 0.13; // 130 mm smooth shoulder radius on each side
  const flatHalfW = halfRW - shoulderW;
  const segments = 28;
  const shape = new THREE.Shape();

  const innerPts: [number, number][] = [];
  const outerPts: [number, number][] = [];

  for (let i = 0; i <= segments; i++) {
    const u = -1 + (2 * i) / segments; // -1 to +1
    const absU = Math.abs(u);
    const sign = u < 0 ? -1 : 1;

    let x: number;
    let y: number;

    const shoulderFrac = shoulderW / halfRW;
    if (absU > 1 - shoulderFrac) {
      // Rounded cant-rail shoulder curve (quarter-ellipse from wall top up to flat deck)
      const t = (absU - (1 - shoulderFrac)) / shoulderFrac; // 0 at flat deck edge, 1 at outer wall
      const angle = (t * Math.PI) / 2;
      x = sign * (flatHalfW + Math.sin(angle) * shoulderW);
      // Slight gentle curve up from wall top (y = -0.02) to deck edge (y = crownHeight * 0.65)
      const deckEdgeY = crownHeight * 0.65;
      y = -0.02 + Math.cos(angle) * (deckEdgeY + 0.02);
    } else {
      // Very flat Sprinter top deck with minimal 10 mm center water-shedding camber
      const flatU = absU / (1 - shoulderFrac); // 0 at center, 1 at deck edge
      x = u * halfRW;
      y = crownHeight * (1 - 0.35 * flatU * flatU);
    }

    // Offset outer surface along approximate outward normal
    const outX = x + sign * (absU > 1 - shoulderFrac ? thickness * 0.65 : 0);
    const outY = y + thickness;
    innerPts.push([x, y]);
    outerPts.push([outX, outY]);
  }

  shape.moveTo(innerPts[0][0], innerPts[0][1]);
  for (let i = 1; i < innerPts.length; i++) {
    shape.lineTo(innerPts[i][0], innerPts[i][1]);
  }
  for (let i = outerPts.length - 1; i >= 0; i--) {
    shape.lineTo(outerPts[i][0], outerPts[i][1]);
  }
  shape.closePath();

  return new THREE.ExtrudeGeometry(shape, {
    depth: length,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.008,
    bevelSegments: 3,
  });
}

/**
 * Contoured Sprinter rear door half (left or right) following the exact curved
 * side-wall tumblehome and rounded H2 roof shoulder so zero gaps remain at the corners.
 */
function createRearDoorHalfGeometry(
  sideSign: 1 | -1,
  halfW: number,
  height: number,
  taper: number,
  crownH: number,
  thickness: number,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const seamX = sideSign * 0.004;
  const yBottom = -0.14;
  const wallSteps = 14;
  const shoulderSteps = 10;
  const halfRW = halfW - taper;
  const shoulderW = 0.13;
  const flatHalfW = halfRW - shoulderW;

  const pts: [number, number][] = [];
  pts.push([seamX, yBottom]);

  // Trace up the outer side-wall profile
  for (let i = 0; i <= wallSteps; i++) {
    const y = yBottom + ((height - 0.02 - yBottom) * i) / wallSteps;
    const inward = wallInwardAt(Math.max(0, y), height, taper);
    const rockerTuck = y < 0 ? Math.abs(y) * 0.22 : 0;
    const x = sideSign * (halfW + thickness - inward - rockerTuck);
    pts.push([x, y]);
  }

  // Trace smoothly around the rounded H2 roof shoulder to the flat top deck
  const deckEdgeY = height + crownH * 0.65 + thickness;
  for (let i = 1; i <= shoulderSteps; i++) {
    const t = 1 - i / shoulderSteps; // 1 (outer wall) -> 0 (flat deck edge)
    const angle = (t * Math.PI) / 2;
    const x = sideSign * (flatHalfW + Math.sin(angle) * shoulderW + thickness * 0.65);
    const y = height - 0.02 + Math.cos(angle) * (deckEdgeY - (height - 0.02));
    pts.push([x, y]);
  }

  // Gentle top camber back to center vertical door seam
  pts.push([sideSign * (flatHalfW * 0.5), height + crownH * 0.92 + thickness]);
  pts.push([seamX, height + crownH + thickness]);

  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    shape.lineTo(pts[i][0], pts[i][1]);
  }
  shape.closePath();

  // Punch the contoured VS30 upper rear-window opening right through the door leaf
  const winHole = new THREE.Path();
  traceRearDoorWindowPath(winHole, sideSign, halfW, height, taper, thickness, 0);
  shape.holes.push(winHole);

  return new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.01,
    bevelSegments: 3,
    curveSegments: 14,
  });
}

/**
 * Flush-bonded black ceramic frit border + dark privacy-tinted glass pane
 * matching the contoured VS30 Sprinter rear door window cutout.
 */
function createRearDoorWindowGeometries(
  sideSign: 1 | -1,
  halfW: number,
  height: number,
  taper: number,
  thickness: number,
): { fritGeom: THREE.BufferGeometry; glassGeom: THREE.BufferGeometry } {
  const fritOuter = new THREE.Shape();
  traceRearDoorWindowPath(fritOuter, sideSign, halfW, height, taper, thickness, -0.022);
  const fritInner = new THREE.Path();
  traceRearDoorWindowPath(fritInner, sideSign, halfW, height, taper, thickness, 0.018);
  fritOuter.holes.push(fritInner);

  const fritDepth = thickness + 0.011;
  const fritGeom = new THREE.ExtrudeGeometry(fritOuter, {
    depth: fritDepth,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 2,
    curveSegments: 14,
  });
  fritGeom.translate(0, 0, 0.008);

  const glassShape = new THREE.Shape();
  traceRearDoorWindowPath(glassShape, sideSign, halfW, height, taper, thickness, 0.016);
  const glassGeom = new THREE.ExtrudeGeometry(glassShape, {
    depth: 0.01,
    bevelEnabled: false,
    curveSegments: 14,
  });
  glassGeom.translate(0, 0, thickness * 0.62);

  return { fritGeom, glassGeom };
}

function roundedPanelShape(w: number, h: number, r: number) {
  const hw = w / 2;
  const hh = h / 2;
  const cr = Math.min(r, hw, hh);
  const s = new THREE.Shape();
  s.moveTo(-hw + cr, -hh);
  s.lineTo(hw - cr, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + cr);
  s.lineTo(hw, hh - cr);
  s.quadraticCurveTo(hw, hh, hw - cr, hh);
  s.lineTo(-hw + cr, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - cr);
  s.lineTo(-hw, -hh + cr);
  s.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
  return s;
}

/**
 * Build one VS30 outer body ring in X-Y at a given cab station.
 * Height-aware morphing: lower flanks stay wide (Sprinter box section),
 * A-pillar / roof pull in, and the top deck drops into windshield then hood.
 */
function buildCabStationRing(
  halfW: number,
  height: number,
  taper: number,
  crownH: number,
  thickness: number,
  yBot: number,
  yTop: number,
  lowerW: number,
  upperW: number,
  roofCamber: number,
  shoulderScale: number,
): [number, number][] {
  const wallSteps = CAB_WALL_STEPS;
  const shoulderSteps = CAB_SHOULDER_STEPS;
  const halfRW = Math.max(0.2, upperW - taper * (upperW / halfW) * 0.55);
  const shoulderW = 0.13 * shoulderScale;
  const flatHalfW = Math.max(0.08, halfRW - shoulderW);
  const deckEdgeY = yTop - crownH * 0.35 * roofCamber;
  const ring: [number, number][] = [];

  const widthAt = (y: number) => {
    const t = THREE.MathUtils.clamp((y - yBot) / Math.max(0.01, yTop - yBot), 0, 1);
    // Keep cargo-like width through the door belt, then pull in for A-pillar / glass
    const belt = THREE.MathUtils.smoothstep(t, 0.42, 0.78);
    return THREE.MathUtils.lerp(lowerW, upperW, belt);
  };

  // Right wall bottom -> top
  for (let i = 0; i <= wallSteps; i++) {
    const y = yBot + ((Math.min(yTop - 0.04, height - 0.02) - yBot) * i) / wallSteps;
    const w = widthAt(y);
    const inward = wallInwardAt(Math.max(0, y), height, taper) * (w / halfW);
    const rockerTuck = y < 0 ? Math.abs(y) * 0.35 : 0;
    ring.push([w + thickness - inward - rockerTuck, y]);
  }

  // Right roof shoulder
  for (let i = 1; i <= shoulderSteps; i++) {
    const t = 1 - i / shoulderSteps;
    const angle = (t * Math.PI) / 2;
    const x = flatHalfW + Math.sin(angle) * shoulderW + thickness * 0.55;
    const y = Math.min(yTop - 0.04, height - 0.02) + Math.cos(angle) * (deckEdgeY - Math.min(yTop - 0.04, height - 0.02));
    ring.push([x, Math.min(y, yTop)]);
  }

  // Top deck
  ring.push([flatHalfW * 0.45, yTop - crownH * 0.15 * roofCamber]);
  ring.push([0, yTop]);
  ring.push([-flatHalfW * 0.45, yTop - crownH * 0.15 * roofCamber]);

  // Mirror the right shoulder and wall so both openings share the same boundaries.
  for (let i = wallSteps + shoulderSteps; i >= 0; i--) {
    const [x, y] = ring[i];
    ring.push([-x, y]);
  }

  // Close under the rocker with a gentle belly curve (not a hard rectangle)
  const bellySteps = CAB_BELLY_STEPS;
  for (let i = 1; i < bellySteps; i++) {
    const t = i / bellySteps;
    const x = THREE.MathUtils.lerp(-(lowerW + thickness), lowerW + thickness, t);
    const belly = Math.sin(t * Math.PI) * 0.025;
    ring.push([x, yBot - belly]);
  }

  return ring;
}

// Pilkington 5447AGS (OE 9106700200): full pane length along the rake.
const WINDSHIELD_LENGTH = mm(1011);
const WINDSHIELD_FRIT = mm(25); // visual inset, included in the full length

/** Preserve the real Sprinter VS30 rake (~39.5°) matching the side profile photo:
 * windshield bottom aligns with the dropped front cab-door sill (~810–829 mm)
 * and top aligns horizontally with the top of the cab side windows (~1,571 mm glass / ~1,590 mm frit),
 * leaving the smooth H2 high-roof brow & over-cab shelf cavity above it. */
function getWindshieldProfile(cabLen: number, _height: number) {
  const cowl = cabLen * 0.647; // ~1.449 m ahead of B-pillar
  const bottom = 0.81;
  const rake = (39.5 * Math.PI) / 180;
  const header = cowl - WINDSHIELD_LENGTH * Math.sin(rake);
  const top = bottom + WINDSHIELD_LENGTH * Math.cos(rake);
  const fritY = WINDSHIELD_FRIT * Math.cos(rake);
  return {
    cowl,
    bottom,
    rake,
    header,
    top,
    glassBottom: bottom + fritY,
    glassTop: top - fritY,
  };
}

function createSeamlessCabGeometry(
  halfW: number,
  height: number,
  taper: number,
  crownH: number,
  thickness: number,
  cabLen: number,
) {
  const yMax0 = height + crownH + thickness;
  const windshield = getWindshieldProfile(cabLen, height);
  const { header, top, cowl, bottom, rake } = windshield;

  // Station recipe tuned to the real VS30 H2 side silhouette (2.24 m cab-to-bumper):
  // level high-roof continuation curving smoothly down the H2 forehead brow into the ~39.5° windshield,
  // followed by the sloped VS30 bonnet, upright grille face, and wrap-around front bumper apron.
  const stations = [
    { z: 0.0, yBot: -0.18, yTop: yMax0, lowerW: halfW, upperW: halfW, roofCamber: 1, shoulder: 1 },
    { z: -cabLen * 0.1, yBot: -0.18, yTop: yMax0 - 0.016, lowerW: halfW, upperW: halfW * 0.995, roofCamber: 0.98, shoulder: 0.98 },
    { z: -cabLen * 0.2, yBot: -0.18, yTop: yMax0 - 0.088, lowerW: halfW * 0.996, upperW: halfW * 0.975, roofCamber: 0.88, shoulder: 0.9 },
    { z: -cabLen * 0.285, yBot: -0.178, yTop: Math.max(top + 0.21, yMax0 - 0.24), lowerW: halfW * 0.992, upperW: halfW * 0.945, roofCamber: 0.72, shoulder: 0.8 },
    // A-pillar / windshield header (painted roof header brow right above the windshield frit)
    { z: -header, yBot: -0.175, yTop: top + 0.095, lowerW: halfW * 0.988, upperW: halfW * 0.91, roofCamber: 0.45, shoulder: 0.68 },
    // Keep the A-pillars on the same rake as the pane.
    { z: -(header + cowl) / 2, yBot: -0.17, yTop: (top + bottom) / 2 + 0.005, lowerW: halfW * 0.98, upperW: halfW * 0.86, roofCamber: 0.2, shoulder: 0.45 },
    // Leave a small joint between the painted cowl and the pane perimeter.
    { z: -cowl, yBot: -0.165, yTop: bottom - mm(4), lowerW: halfW * 0.97, upperW: halfW * 0.9, roofCamber: 0.06, shoulder: 0.26 },
    // Hood mid (above front axle)
    { z: -cabLen * 0.76, yBot: -0.155, yTop: 0.735, lowerW: halfW * 0.95, upperW: halfW * 0.87, roofCamber: 0.03, shoulder: 0.2 },
    // Hood leading edge / outer headlight corner
    { z: -cabLen * 0.87, yBot: -0.135, yTop: 0.64, lowerW: halfW * 0.9, upperW: halfW * 0.81, roofCamber: 0.02, shoulder: 0.15 },
    // Grille & inner headlight face
    { z: -cabLen * 0.955, yBot: -0.1, yTop: 0.52, lowerW: halfW * 0.83, upperW: halfW * 0.74, roofCamber: 0.01, shoulder: 0.11 },
    // Lower bumper nose
    { z: -cabLen * 1.0, yBot: -0.04, yTop: 0.34, lowerW: halfW * 0.74, upperW: halfW * 0.65, roofCamber: 0, shoulder: 0.08 },
  ];

  const rings = stations.map((st) =>
    buildCabStationRing(
      halfW,
      height,
      taper,
      crownH,
      thickness,
      st.yBot,
      st.yTop,
      st.lowerW,
      st.upperW,
      st.roofCamber,
      st.shoulder,
    ),
  );

  // Leave the fitted door panels and windshield free of opaque bodywork.
  const cowlIndex = stations.findIndex((st) => st.z === -windshield.cowl);
  const headerIndex = stations.findIndex((st) => st.z === -windshield.header);
  const ringLen = rings[0].length;
  const leftBottom = ringLen - CAB_BELLY_STEPS;
  const deckStart = CAB_WALL_STEPS + CAB_SHOULDER_STEPS;
  const deckEnd = leftBottom - deckStart;
  const positions: number[] = [];
  const indices: number[] = [];

  for (let s = 0; s < rings.length; s++) {
    const ring = rings[s];
    const z = stations[s].z;
    for (let i = 0; i < ringLen; i++) {
      const src = ring[i];
      positions.push(src[0], src[1], z);
    }
  }

  for (let s = 0; s < stations.length - 1; s++) {
    const rowA = s * ringLen;
    const rowB = (s + 1) * ringLen;
    for (let i = 0; i < ringLen; i++) {
      const onWall = i < CAB_WALL_STEPS || (i >= leftBottom - CAB_WALL_STEPS && i < leftBottom);
      if (s < cowlIndex && onWall) continue;
      if (s >= headerIndex && s < cowlIndex && i >= deckStart && i < deckEnd) continue;
      const next = (i + 1) % ringLen;
      const a0 = rowA + i;
      const a1 = rowA + next;
      const b0 = rowB + i;
      const b1 = rowB + next;
      indices.push(a0, a1, b1, a0, b1, b0);
    }
  }

  // Soft rounded nose cap
  const last = stations[stations.length - 1];
  const noseCenterIdx = positions.length / 3;
  positions.push(0, (last.yBot + last.yTop) * 0.52, last.z - 0.04);
  const lastRow = (stations.length - 1) * ringLen;
  for (let i = 0; i < ringLen; i++) {
    const next = (i + 1) % ringLen;
    indices.push(lastRow + i, lastRow + next, noseCenterIdx);
  }

  // The ceramic band and clear aperture share an edge, with no overlapping
  // faces. Span cleanly between the sculpted VS30 A-pillars.
  const glassWidth = (halfW - taper) * 2 * 0.75;
  const aperture = roundedPanelShape(glassWidth, WINDSHIELD_LENGTH - 2 * WINDSHIELD_FRIT, 0.1);
  const perimeter = roundedPanelShape(
    glassWidth + 2 * WINDSHIELD_FRIT, WINDSHIELD_LENGTH, 0.1 + WINDSHIELD_FRIT,
  );
  perimeter.holes.push(aperture);
  const placement = new THREE.Matrix4().makeRotationX(rake);
  placement.setPosition(0, (top + bottom) / 2, -(cowl + header) / 2);
  const pane = new THREE.ShapeGeometry(aperture, 6).applyMatrix4(placement);
  const frit = new THREE.ShapeGeometry(perimeter, 6).applyMatrix4(placement);

  // Stitch the painted cab to the outside of the band, not to the glass.
  const rim: number[] = [];
  for (let i = deckStart; i <= deckEnd; i++) rim.push(headerIndex * ringLen + i);
  for (let s = headerIndex + 1; s < cowlIndex; s++) rim.push(s * ringLen + deckEnd);
  for (let i = deckEnd; i >= deckStart; i--) rim.push(cowlIndex * ringLen + i);
  for (let s = cowlIndex - 1; s > headerIndex; s--) rim.push(s * ringLen + deckStart);
  const xy = (i: number) => new THREE.Vector2(positions[i * 3], positions[i * 3 + 1]);
  const inner = perimeter.getPoints(6).slice(0, -1).map(({ x, y }) => {
    const point = new THREE.Vector3(x, y, 0).applyMatrix4(placement);
    positions.push(point.x, point.y, point.z);
    return positions.length / 3 - 1;
  });
  const border = [...rim, ...inner];
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(rim.map(xy), [inner.map(xy)])) {
    indices.push(border[a], border[b], border[c]);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  const sections = stations.slice(0, cowlIndex + 1).map((st, i) => ({
    forward: -st.z,
    wall: rings[i].slice(0, CAB_WALL_STEPS + 1),
  }));
  return { body: geom, pane, frit, door: createCabFrontDoorGeometry(sections, windshield, thickness) };
}

/**
 * VS30 swept headlight: taper from grille toward the wing. Local XY is the
 * lens face; extrusion is shallow so the unit can sit flush in the front face.
 */
function createHeadlightGeometry(sideSign: 1 | -1): THREE.BufferGeometry {
  const s = new THREE.Shape();
  const sx = sideSign;
  // Inboard (grille) → outboard (wing), bottom → top.
  s.moveTo(sx * 0.01, -0.065);
  s.bezierCurveTo(sx * 0.1, -0.07, sx * 0.2, -0.05, sx * 0.26, -0.008);
  s.bezierCurveTo(sx * 0.275, 0.03, sx * 0.22, 0.065, sx * 0.1, 0.072);
  s.bezierCurveTo(sx * 0.02, 0.074, sx * -0.04, 0.05, sx * -0.055, 0.008);
  s.bezierCurveTo(sx * -0.06, -0.022, sx * -0.04, -0.05, sx * 0.01, -0.065);
  const geom = new THREE.ExtrudeGeometry(s, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.005,
    bevelSegments: 2,
    curveSegments: 14,
  });
  // Keep most of the lens volume on the body side of the face plane (local +Z).
  geom.translate(0, 0, -0.032);
  return geom;
}

/** Tall twin-lens Sprinter wing mirror housing. */
function createWingMirrorGeometry(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  const hw = 0.055;
  const hh = 0.155;
  const r = 0.035;
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return new THREE.ExtrudeGeometry(s, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 6,
  });
}

/** Contoured rear step bumper following the body width with rounded ends. */
function createRearBumperGeometry(width: number): THREE.BufferGeometry {
  const hw = width / 2;
  const s = new THREE.Shape();
  s.moveTo(-hw + 0.08, -0.07);
  s.lineTo(hw - 0.08, -0.07);
  s.quadraticCurveTo(hw, -0.07, hw, 0.0);
  s.lineTo(hw - 0.02, 0.07);
  s.quadraticCurveTo(hw - 0.08, 0.09, hw - 0.14, 0.09);
  s.lineTo(-hw + 0.14, 0.09);
  s.quadraticCurveTo(-hw + 0.08, 0.09, -hw + 0.02, 0.07);
  s.lineTo(-hw, 0.0);
  s.quadraticCurveTo(-hw, -0.07, -hw + 0.08, -0.07);
  return new THREE.ExtrudeGeometry(s, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.015,
    bevelSegments: 2,
    curveSegments: 8,
  });
}

/** Soft front bumper bar with rounded plan and face. */
function createFrontBumperBarGeometry(width: number): THREE.BufferGeometry {
  const hw = width / 2;
  const s = new THREE.Shape();
  s.moveTo(-hw + 0.06, -0.1);
  s.lineTo(hw - 0.06, -0.1);
  s.quadraticCurveTo(hw, -0.1, hw - 0.02, 0.0);
  s.quadraticCurveTo(hw - 0.05, 0.11, hw - 0.14, 0.12);
  s.lineTo(-hw + 0.14, 0.12);
  s.quadraticCurveTo(-hw + 0.05, 0.11, -hw + 0.02, 0.0);
  s.quadraticCurveTo(-hw, -0.1, -hw + 0.06, -0.1);
  return new THREE.ExtrudeGeometry(s, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.014,
    bevelSegments: 3,
    curveSegments: 8,
  });
}

/** Exterior plastic wheel-arch cladding (semi-circle flare in the Y-Z plane). */
function createExteriorWheelArchGeometry(
  radius: number,
  thickness: number,
): THREE.BufferGeometry {
  const s = new THREE.Shape();
  const outer = radius + ARCH_LIP;
  s.moveTo(-outer, 0);
  s.absarc(0, 0, outer, Math.PI, 0, true);
  s.lineTo(radius, 0);
  s.absarc(0, 0, radius, 0, Math.PI, false);
  s.closePath();
  const geom = new THREE.ExtrudeGeometry(s, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: ARCH_BEVEL,
    bevelSegments: 2,
    curveSegments: 22,
  });
  // Shape is in X-Y; rotate so the arc sits in Z-Y and thickness points outward in X
  geom.rotateY(Math.PI / 2);
  geom.translate(-thickness / 2, 0, 0);
  return geom;
}

/** Rounded seat cushion footprint in X–Z (extruded upward along Y). */
function createSeatCushionGeometry(
  width: number,
  depth: number,
  height: number,
  frontRadius = 0.06,
): THREE.BufferGeometry {
  const hw = width / 2;
  const hd = depth / 2;
  const r = Math.min(frontRadius, hw * 0.45, hd * 0.4);
  const s = new THREE.Shape();
  // Plan view: +X right, +Y = forward (+Z after rotate)
  s.moveTo(-hw + r, -hd);
  s.lineTo(hw - r, -hd);
  s.quadraticCurveTo(hw, -hd, hw, -hd + r);
  s.lineTo(hw, hd - r);
  s.quadraticCurveTo(hw, hd, hw - r, hd);
  s.lineTo(-hw + r, hd);
  s.quadraticCurveTo(-hw, hd, -hw, hd - r);
  s.lineTo(-hw, -hd + r);
  s.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
  const geom = new THREE.ExtrudeGeometry(s, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: Math.min(0.02, height * 0.35),
    bevelSize: 0.018,
    bevelSegments: 2,
    curveSegments: 8,
  });
  // Extrude is along +Z → tip up so cushion sits in XZ with thickness in Y
  geom.rotateX(-Math.PI / 2);
  geom.translate(0, 0, 0);
  return geom;
}

/** Contoured seatback slab (local: width X, height Y, thin Z) with side bolsters. */
function createSeatbackGeometry(
  width: number,
  height: number,
  thickness: number,
): THREE.BufferGeometry {
  const hw = width / 2;
  const hh = height / 2;
  const s = new THREE.Shape();
  s.moveTo(-hw, -hh);
  s.lineTo(hw, -hh);
  s.lineTo(hw * 0.92, hh * 0.55);
  s.quadraticCurveTo(hw * 0.75, hh, 0, hh);
  s.quadraticCurveTo(-hw * 0.75, hh, -hw * 0.92, hh * 0.55);
  s.closePath();
  const geom = new THREE.ExtrudeGeometry(s, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geom.translate(0, 0, -thickness / 2);
  return geom;
}

// Front-only step above the cargo datum. Keep the cushion height relative
// to the footwell, so the headrest centres sit cleanly within the door glass.
const CAB_FLOOR_Y = mm(160);
// Finished dimensions include the cushion's 18 mm edge and 20 mm vertical bevels.
const CUSHION_DEPTH = 0.46;
const CUSHION_TOP = 0.46;
const CUSHION_THICKNESS = 0.13;
const PLATE_TOP = CUSHION_TOP - CUSHION_THICKNESS;
const PEDESTAL_HEIGHT = PLATE_TOP - 0.06; // 30 mm bearing + 30 mm plate
const BACK_HINGE = CUSHION_DEPTH / 2 - 0.07;

function createSeatPad(width: number) {
  return createSeatCushionGeometry(width - 0.036, CUSHION_DEPTH - 0.036, CUSHION_THICKNESS - 0.04, 0.07);
}

/** Fixed pedestal, centred turntable and sliding top plate. Both cushions on
 * the bench turn together. Show the two locked positions, not a swept path. */
function SwivelSeat({ seat, x, width, children }: {
  seat: CabSeat;
  x: number;
  width: number;
  children: ReactNode;
}) {
  const rear = useVanStore((state) => state.rearFacing[seat]);
  const bench = seat === 'bench';
  const pedestal = useMemo(
    () => createSeatCushionGeometry(width - 0.12, CUSHION_DEPTH - 0.1, PEDESTAL_HEIGHT - 0.04),
    [width],
  );
  // Slide slightly toward the cargo bay when swiveled 180° to clear the B-pillar & wheel.
  const travel = rear ? (bench ? 0.15 : 0.16) : 0;
  const radius = bench ? 0.17 : 0.14;
  return (
    // Keep the forward-facing back hinge at Z = -0.31 so seat fronts sit at Z = -0.70,
    // leaving a realistic ~380 mm legroom gap behind the dashboard fascia (Z = -1.08).
    <group name={`${seat}-base`} position={[x, 0, -0.31 - BACK_HINGE]}>
      <mesh geometry={pedestal} position={[0, 0.02, 0]} castShadow>
        <meshStandardMaterial color="#1a2029" roughness={0.55} metalness={0.35} />
      </mesh>
      <mesh position={[0, PEDESTAL_HEIGHT + 0.015, 0]} castShadow>
        <cylinderGeometry args={[radius, radius, 0.03, 32]} />
        <meshStandardMaterial color="#475569" roughness={0.45} metalness={0.65} />
      </mesh>
      <group name={`${seat}-swivel`} rotation={[0, rear ? Math.PI : 0, 0]}>
        <mesh position={[0, PLATE_TOP - 0.015, -travel / 2]} castShadow>
          <boxGeometry args={[width - 0.1, 0.03, CUSHION_DEPTH - 0.06]} />
          <meshStandardMaterial color="#1a2029" roughness={0.5} metalness={0.4} />
        </mesh>
        <group position={[0, PLATE_TOP, -travel]}>{children}</group>
      </group>
    </group>
  );
}

function CaptainsChair({ aisleSign }: { aisleSign: 1 | -1 }) {
  const cushionGeom = useMemo(() => createSeatPad(0.496), []);
  const backGeom = useMemo(() => createSeatbackGeometry(0.44, 0.58, 0.09), []);
  const headrestGeom = useMemo(() => createSeatCushionGeometry(0.26, 0.12, 0.14, 0.05), []);

  const fabric = '#2a3340';
  const fabricSoft = '#333c4a';
  const plastic = '#1a2029';
  const rear = useVanStore((state) => state.rearFacing.driver);
  const rake = rear ? 0.15 : 0.22;

  return (
    <SwivelSeat seat="driver" x={-aisleSign * 0.45} width={0.46}>
      {/* Horizontal base cushion (thickness along Y) */}
      <mesh position={[0, 0.02, 0]} geometry={cushionGeom} castShadow>
        <meshStandardMaterial color={fabricSoft} roughness={0.88} />
      </mesh>
      {/* Thigh bolster lip at front edge */}
      <mesh position={[0, 0.105, -CUSHION_DEPTH / 2 + 0.05]} rotation={[0.35, 0, 0]} castShadow>
        <boxGeometry args={[0.4, 0.05, 0.08]} />
        <meshStandardMaterial color={fabric} roughness={0.88} />
      </mesh>

      {/* Seatback: upright in Y, thin in Z, hinged at rear of cushion with rake */}
      <group position={[0, 0.08, BACK_HINGE]} rotation={[rake, 0, 0]}>
        <mesh position={[0, 0.3, 0]} geometry={backGeom} castShadow>
          <meshStandardMaterial color={fabricSoft} roughness={0.88} />
        </mesh>
        {/* Lumbar pad */}
        <mesh position={[0, 0.12, -0.04]}>
          <boxGeometry args={[0.3, 0.16, 0.04]} />
          <meshStandardMaterial color={fabric} roughness={0.9} />
        </mesh>
        {/* Headrest stalks + cushion */}
        <mesh position={[-0.05, 0.62, 0]}>
          <cylinderGeometry args={[0.01, 0.01, 0.1, 8]} />
          <meshStandardMaterial color={plastic} roughness={0.45} metalness={0.4} />
        </mesh>
        <mesh position={[0.05, 0.62, 0]}>
          <cylinderGeometry args={[0.01, 0.01, 0.1, 8]} />
          <meshStandardMaterial color={plastic} roughness={0.45} metalness={0.4} />
        </mesh>
        <mesh position={[0, 0.72, -0.01]} geometry={headrestGeom} castShadow>
          <meshStandardMaterial color={fabric} roughness={0.88} />
        </mesh>
      </group>

      {/* Aisle-side fold-down armrest */}
      <group position={[aisleSign * 0.24, 0.2, BACK_HINGE - 0.16]}>
        <mesh position={[0, 0, 0.02]} rotation={[0.08, 0, 0]}>
          <boxGeometry args={[0.05, 0.04, 0.28]} />
          <meshStandardMaterial color={fabric} roughness={0.85} />
        </mesh>
        <mesh position={[0, -0.06, 0.12]}>
          <cylinderGeometry args={[0.012, 0.012, 0.1, 8]} />
          <meshStandardMaterial color={plastic} roughness={0.5} metalness={0.35} />
        </mesh>
      </group>
      {/* Door-side fixed armrest stub */}
      <mesh position={[-aisleSign * 0.23, 0.18, BACK_HINGE - 0.14]} rotation={[0.08, 0, 0]}>
        <boxGeometry args={[0.045, 0.035, 0.22]} />
        <meshStandardMaterial color={fabric} roughness={0.85} />
      </mesh>
    </SwivelSeat>
  );
}

/** Two-place bench, mirrored across the cab when the driving side changes. */
function PassengerBench({ side, halfWidth }: { side: 1 | -1; halfWidth: number }) {
  // Allow for the door trim and stop 55 mm short of the driver's inboard armrest.
  const outerEdge = halfWidth - 0.105;
  const innerEdge = 0.13; // distance past the centreline toward the driver
  const width = outerEdge + innerEdge;
  const cushionGap = 0.01;
  const pitch = (width + cushionGap) / 2;
  const centres = [-pitch / 2, pitch / 2];

  const cushion = useMemo(() => createSeatPad(pitch - cushionGap), [pitch]);
  const back = useMemo(() => createSeatbackGeometry(width - 0.028, 0.58, 0.09), [width]);
  const headrest = useMemo(() => createSeatCushionGeometry(0.26, 0.12, 0.14, 0.05), []);

  return (
    <SwivelSeat seat="bench" x={side * (outerEdge - innerEdge) / 2} width={width}>
      {centres.map((x) => (
        <mesh key={x} geometry={cushion} position={[x, 0.02, 0]} castShadow>
          <meshStandardMaterial color="#333c4a" roughness={0.88} />
        </mesh>
      ))}

      {/* A single raked back carries both lumbar pads and headrests. */}
      <group position={[0, 0.08, BACK_HINGE]} rotation={[0.22, 0, 0]}>
        <mesh geometry={back} position={[0, 0.3, 0]} castShadow>
          <meshStandardMaterial color="#333c4a" roughness={0.88} />
        </mesh>
        {centres.map((x) => (
          <group key={x} position={[x, 0, 0]}>
            <mesh position={[0, 0.12, -0.04]}>
              <boxGeometry args={[0.3, 0.16, 0.04]} />
              <meshStandardMaterial color="#2a3340" roughness={0.9} />
            </mesh>
            {[-0.05, 0.05].map((offset) => (
              <mesh key={offset} position={[offset, 0.6, 0]}>
                <cylinderGeometry args={[0.01, 0.01, 0.17, 8]} />
                <meshStandardMaterial color="#1a2029" roughness={0.45} metalness={0.4} />
              </mesh>
            ))}
            <mesh geometry={headrest} position={[0, 0.68, -0.01]} castShadow>
              <meshStandardMaterial color="#2a3340" roughness={0.88} />
            </mesh>
          </group>
        ))}
      </group>
    </SwivelSeat>
  );
}

/**
 * Tall VS30 corner tail-light: slightly wraps the D-pillar, red upper / clear mid.
 * Shape in X–Y (width × height), extruded in Z.
 */
function createTailLightGeometry(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  const hw = 0.042;
  const hh = 0.32;
  s.moveTo(-hw, -hh);
  s.lineTo(hw * 0.55, -hh);
  s.quadraticCurveTo(hw, -hh + 0.04, hw, -hh + 0.1);
  s.lineTo(hw * 0.85, hh - 0.08);
  s.quadraticCurveTo(hw * 0.7, hh, hw * 0.35, hh);
  s.lineTo(-hw + 0.01, hh);
  s.quadraticCurveTo(-hw, hh - 0.04, -hw, hh - 0.1);
  s.lineTo(-hw, -hh + 0.06);
  s.quadraticCurveTo(-hw, -hh, -hw + 0.02, -hh);
  return new THREE.ExtrudeGeometry(s, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 3,
    curveSegments: 10,
  });
}

/** VS30 Sprinter cab dashboard, instrument binnacle, turbine vents, lower cupholder tray,
 * footwell pedals, and angled steering column + 3-spoke steering wheel.
 * Positioned forward under the cowl so a full ~380 mm legroom walkway remains ahead of the seats. */
function CabDashboard({
  driverSign,
  halfWidth,
  cabDepth,
}: {
  driverSign: 1 | -1;
  halfWidth: number;
  cabDepth: number;
}) {
  // Firewall sits near -cabDepth (~-1.42 m); main fascia rear face sits at ~-1.08 m,
  // well ahead of the seat cushion front edge (-0.70 m).
  const dashZ = -cabDepth + 0.23; // ~-1.19 m (fascia spans -1.30 .. -1.08 m)
  const dashY = 0.5;
  const dashW = halfWidth * 1.66;
  const clusterX = driverSign * 0.44;
  const wheelY = 0.71;
  const wheelZ = dashZ + 0.32; // ~-0.87 m

  return (
    <group name="cab-dashboard">
      {/* Front footwell firewall bulkhead */}
      <mesh position={[0, 0.32, -cabDepth + 0.02]} receiveShadow>
        <boxGeometry args={[dashW, 0.64, 0.04]} />
        <meshStandardMaterial color="#151a21" roughness={0.85} />
      </mesh>

      {/* Textured dark rubber cab walk-across floor mat */}
      <mesh position={[0, 0.003, -cabDepth * 0.52]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[dashW - 0.06, cabDepth * 0.92]} />
        <meshStandardMaterial color="#181d24" roughness={0.92} />
      </mesh>

      {/* Deep defroster / upper dash shelf reaching forward to the base of the windscreen */}
      <mesh position={[0, dashY + 0.125, -cabDepth + 0.18]} castShadow receiveShadow>
        <boxGeometry args={[dashW * 0.94, 0.04, 0.32]} />
        <meshStandardMaterial color="#161b22" roughness={0.78} />
      </mesh>

      {/* Main sculpted VS30 dash fascia */}
      <mesh position={[0, dashY, dashZ]} castShadow receiveShadow>
        <boxGeometry args={[dashW, 0.26, 0.22]} />
        <meshStandardMaterial color={PLASTIC_GREY} roughness={0.55} />
      </mesh>

      {/* Soft upper crash pad crowning the fascia */}
      <mesh position={[0, dashY + 0.14, dashZ - 0.01]} castShadow>
        <boxGeometry args={[dashW * 0.98, 0.055, 0.24]} />
        <meshStandardMaterial color="#1e242c" roughness={0.75} />
      </mesh>

      {/* Recessed lower knee panel (angled forward toward firewall for extra shin clearance) */}
      <mesh position={[0, 0.29, dashZ - 0.06]} rotation={[-0.22, 0, 0]} receiveShadow>
        <boxGeometry args={[dashW * 0.95, 0.18, 0.14]} />
        <meshStandardMaterial color="#1d232b" roughness={0.68} />
      </mesh>

      {/* Instrument cluster binnacle hood ahead of the driver (+Z screen facing driver) */}
      <group position={[clusterX, dashY + 0.16, dashZ + 0.02]}>
        <mesh castShadow>
          <boxGeometry args={[0.38, 0.15, 0.16]} />
          <meshStandardMaterial color="#14181f" roughness={0.52} />
        </mesh>
        <mesh position={[0, -0.005, 0.082]}>
          <boxGeometry args={[0.31, 0.1, 0.008]} />
          <meshStandardMaterial
            color="#0ea5e9"
            emissive="#0284c7"
            emissiveIntensity={0.35}
            roughness={0.25}
          />
        </mesh>
      </group>

      {/* Center MBUX / radio & HVAC bezel (+Z cabin-facing screen & rotary controls) */}
      <group position={[0, dashY + 0.04, dashZ + 0.07]}>
        <mesh castShadow>
          <boxGeometry args={[0.32, 0.21, 0.1]} />
          <meshStandardMaterial color="#151920" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.03, 0.052]}>
          <boxGeometry args={[0.22, 0.1, 0.008]} />
          <meshStandardMaterial
            color="#0f172a"
            emissive="#1e3a5f"
            emissiveIntensity={0.25}
            roughness={0.25}
            metalness={0.25}
          />
        </mesh>
        {[-0.065, 0, 0.065].map((x) => (
          <mesh key={x} position={[x, -0.06, 0.054]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.016, 0.016, 0.016, 16]} />
            <meshStandardMaterial color="#475569" metalness={0.55} roughness={0.32} />
          </mesh>
        ))}
      </group>

      {/* 4 signature round Mercedes VS30 turbine air vents across the fascia */}
      {[-0.64, -0.22, 0.22, 0.64].map((vx) => (
        <mesh key={vx} position={[vx, dashY + 0.05, dashZ + 0.112]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.036, 0.036, 0.016, 18]} />
          <meshStandardMaterial color="#11151b" roughness={0.4} metalness={0.35} />
        </mesh>
      ))}

      {/* Lower-dash center dual-cupholder & storage tray (matching interior photo #5 — no floor tunnel!) */}
      <group position={[0, 0.25, dashZ + 0.17]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.34, 0.11, 0.16]} />
          <meshStandardMaterial color="#20262f" roughness={0.62} />
        </mesh>
        {[-0.085, 0.085].map((cx) => (
          <mesh key={cx} position={[cx, 0.056, 0.01]}>
            <cylinderGeometry args={[0.044, 0.038, 0.012, 18]} />
            <meshStandardMaterial color="#0f1318" roughness={0.8} />
          </mesh>
        ))}
      </group>

      {/* Passenger-side lower glovebox & open dash storage cubby */}
      <mesh position={[-driverSign * 0.46, dashY - 0.03, dashZ + 0.075]}>
        <boxGeometry args={[0.46, 0.17, 0.08]} />
        <meshStandardMaterial color="#1c222b" roughness={0.55} />
      </mesh>

      {/* Driver footwell brake & accelerator pedals */}
      <group position={[clusterX, 0.11, -cabDepth + 0.13]}>
        <mesh position={[-0.05, 0.01, 0]} rotation={[-0.55, 0, 0]}>
          <boxGeometry args={[0.075, 0.055, 0.014]} />
          <meshStandardMaterial color="#11151c" roughness={0.85} />
        </mesh>
        <mesh position={[0.055, 0, 0.01]} rotation={[-0.45, 0, 0]}>
          <boxGeometry args={[0.045, 0.11, 0.014]} />
          <meshStandardMaterial color="#11151c" roughness={0.85} />
        </mesh>
      </group>

      {/* Steering column angled perpendicular to the steering wheel plane */}
      <group
        position={[clusterX, (dashY + 0.07 + wheelY) / 2, (dashZ + 0.12 + wheelZ) / 2]}
        rotation={[0.89, 0, 0]}
      >
        <mesh castShadow>
          <cylinderGeometry args={[0.032, 0.042, 0.25, 16]} />
          <meshStandardMaterial color="#1e242d" roughness={0.5} />
        </mesh>
        <mesh position={[0, -0.04, 0]}>
          <boxGeometry args={[0.14, 0.11, 0.11]} />
          <meshStandardMaterial color="#151920" roughness={0.55} />
        </mesh>
      </group>

      {/* 3-spoke Mercedes Sprinter steering wheel — top tilted forward (-Z), facing up & back toward driver */}
      <group position={[clusterX, wheelY, wheelZ]} rotation={[-0.68, 0, 0]}>
        <mesh castShadow>
          <torusGeometry args={[0.185, 0.017, 12, 32]} />
          <meshStandardMaterial color="#181c23" roughness={0.42} metalness={0.25} />
        </mesh>
        {/* Central airbag hub + chrome ring */}
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.058, 0.064, 0.045, 20]} />
          <meshStandardMaterial color="#1f252e" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0, 0.024]}>
          <torusGeometry args={[0.022, 0.003, 8, 20]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
        </mesh>
        {/* Left, right & bottom spokes */}
        <mesh position={[-0.11, -0.01, 0]} rotation={[0, 0, 0.12]}>
          <boxGeometry args={[0.12, 0.028, 0.018]} />
          <meshStandardMaterial color="#232a34" roughness={0.45} metalness={0.3} />
        </mesh>
        <mesh position={[0.11, -0.01, 0]} rotation={[0, 0, -0.12]}>
          <boxGeometry args={[0.12, 0.028, 0.018]} />
          <meshStandardMaterial color="#232a34" roughness={0.45} metalness={0.3} />
        </mesh>
        <mesh position={[0, -0.11, 0]}>
          <boxGeometry args={[0.032, 0.12, 0.018]} />
          <meshStandardMaterial color="#232a34" roughness={0.45} metalness={0.3} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Smooth rounded dome-shaped interior wheel arch (matching photo #7)
 */
function createRoundedWheelArchGeometry(
  depthX: number,
  lengthZ: number,
  heightY: number,
): THREE.BufferGeometry {
  const halfL = lengthZ / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-halfL, 0);
  shape.bezierCurveTo(-halfL, heightY * 0.95, -halfL * 0.45, heightY, 0, heightY);
  shape.bezierCurveTo(halfL * 0.45, heightY, halfL, heightY * 0.95, halfL, 0);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: depthX,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 3,
  });
  geom.rotateY(Math.PI / 2);
  geom.translate(-depthX / 2, 0, 0);
  return geom;
}

/** Draw in (forward, height), then wrap each extrusion onto the same rings as the cab. */
function createCabFrontDoorGeometry(
  sections: { forward: number; wall: [number, number][] }[],
  windshield: ReturnType<typeof getWindshieldProfile>,
  thickness: number,
) {
  const { lerp, clamp } = THREE.MathUtils;
  const { cowl, bottom, rake, glassTop, glassBottom } = windshield;
  const rear = sections[0].forward + 0.055;
  const sill = Math.max(...sections.map(({ wall }) => wall[0][1])) + thickness;
  const glassInset = thickness + 0.018;
  // Set door top (`rail`) so the cab side-window glass top (`rail - glassInset`)
  // sits at the EXACT same horizontal level as the front windscreen glass top (`glassTop`),
  // while solid H2 high-roof bodywork (`surround`) continues smoothly above the door.
  const rail = glassTop + glassInset;
  // Reserve painted A-pillar bodywork between the door seam and the windshield rake.
  const frontAt = (y: number) =>
    cowl - Math.max(0, y - bottom) * Math.tan(rake) - 2 * thickness;
  const radius = ARCH_RADIUS + ARCH_LIP + ARCH_BEVEL + thickness;
  const archAt = (y: number) => FRONT_AXLE - Math.sqrt(radius ** 2 - (y - WHEEL_Y) ** 2);
  const front = frontAt(bottom);
  const archEnd = WHEEL_Y + Math.sqrt(radius ** 2 - (FRONT_AXLE - front) ** 2);

  const outline = new THREE.Shape();
  outline.moveTo(rear, sill);
  outline.lineTo(archAt(sill), sill);
  outline.absarc(FRONT_AXLE, WHEEL_Y, radius, Math.PI - Math.asin((sill - WHEEL_Y) / radius),
    Math.acos((front - FRONT_AXLE) / radius), true);
  outline.lineTo(front, bottom);
  outline.lineTo(frontAt(rail - thickness), rail - thickness);
  outline.quadraticCurveTo(frontAt(rail), rail, frontAt(rail) - thickness, rail);
  outline.lineTo(rear + thickness, rail);
  outline.quadraticCurveTo(rear, rail, rear, rail - thickness);
  outline.closePath();

  // Both edges of the rubber surround follow the rake, matching the windscreen top & bottom levels.
  function windowPath(inset: number) {
    const path = new THREE.Shape();
    const back = rear + inset;
    const high = rail - inset; // equals `glassTop` when `inset === glassInset`
    const low = glassBottom + (inset - glassInset); // equals `glassBottom` when `inset === glassInset`
    const rearRise = 0.11;
    path.moveTo(back, low + rearRise + thickness);
    path.quadraticCurveTo(back, low + rearRise, back + thickness, low + rearRise - 0.012);
    path.lineTo(frontAt(low) - inset - thickness, low);
    path.quadraticCurveTo(frontAt(low) - inset, low, frontAt(low + thickness) - inset, low + thickness);
    path.lineTo(frontAt(high - thickness) - inset, high - thickness);
    path.quadraticCurveTo(frontAt(high) - inset, high, frontAt(high) - inset - thickness, high);
    path.lineTo(back + thickness, high);
    path.quadraticCurveTo(back, high, back, high - thickness);
    path.closePath();
    return path;
  }
  const frame = windowPath(thickness);
  const glass = windowPath(glassInset);
  const surround = new THREE.Shape();
  sections.forEach(({ forward, wall }, i) => {
    if (i === 0) surround.moveTo(forward, wall[0][1]);
    else surround.lineTo(forward, wall[0][1]);
  });
  for (const { forward, wall } of [...sections].reverse()) {
    surround.lineTo(forward, wall[CAB_WALL_STEPS][1]);
  }
  surround.closePath();
  surround.holes.push(outline);
  outline.holes.push(frame);
  frame.holes.push(glass);

  // Interpolate between adjacent loft stations, then along their height samples.
  function widthAt(forward: number, y: number) {
    const i = Math.max(1, sections.findIndex((s) => s.forward >= forward - 1e-6));
    const a = sections[i - 1];
    const b = sections[i];
    const t = (forward - a.forward) / (b.forward - a.forward);
    const floor = lerp(a.wall[0][1], b.wall[0][1], t);
    const roof = lerp(a.wall[CAB_WALL_STEPS][1], b.wall[CAB_WALL_STEPS][1], t);
    const row = CAB_WALL_STEPS * clamp((y - floor) / (roof - floor), 0, 1);
    const j = Math.min(Math.floor(row), CAB_WALL_STEPS - 1);
    const x = (k: number) => lerp(a.wall[k][0], b.wall[k][0], t);
    return lerp(x(j), x(j + 1), row - j);
  }

  // Subdivide the flat faces before bending them. Extrude only in X so no
  // bevel can grow beyond the sill, arch or A-pillar in the side elevation.
  const subdivide = new TessellateModifier(0.075, 12);
  function panel(shape: THREE.Shape, depth: number, offset: number) {
    const flat = depth > 0
      ? new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 8 })
      : new THREE.ShapeGeometry(shape, 8);
    const geom = subdivide.modify(flat);
    const p = geom.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const forward = p.getX(i);
      const y = p.getY(i);
      p.setXYZ(i, widthAt(forward, y) + offset + p.getZ(i) - depth, y, -forward);
    }
    geom.computeVertexNormals();
    return geom;
  }

  const trim = new THREE.Shape();
  const trimBottom = 0.06 - 0.22 / 2;
  const trimTop = Math.min(0.06 + 0.22 / 2, archEnd);
  trim.moveTo(rear, trimBottom);
  trim.lineTo(archAt(trimBottom), trimBottom);
  trim.absarc(FRONT_AXLE, WHEEL_Y, radius, Math.PI - Math.asin((trimBottom - WHEEL_Y) / radius),
    Math.PI - Math.asin((trimTop - WHEEL_Y) / radius), true);
  trim.lineTo(rear, trimTop);
  trim.closePath();

  // Quarter-light vertical divider mullion behind the front mirror triangle (per photos #1 & #5)
  const qForward = frontAt(glassBottom) - glassInset - 0.25;
  const qSpan = Math.max(0.1, frontAt(glassBottom) - glassInset - (rear + glassInset));
  const qSillFrac = clamp((frontAt(glassBottom) - glassInset - qForward) / qSpan, 0, 1);
  const qBottomY = glassBottom + 0.1 * qSillFrac;
  const qTopY = Math.min(
    glassTop,
    bottom + (cowl - 2 * thickness - glassInset - qForward) / Math.tan(rake),
  );
  const qMidY = (qBottomY + qTopY) / 2;
  const qTopX = widthAt(qForward, qTopY) + 0.006;
  const qBotX = widthAt(qForward, qBottomY) + 0.006;
  const qHeight = Math.hypot(qTopY - qBottomY, qTopX - qBotX);
  const qTiltZ = Math.atan2(-(qTopX - qBotX), qTopY - qBottomY);

  const handleY = 0.75;
  const handleF = rear + 0.16;
  const mirrorY = glassBottom + 0.07;
  const mirrorF = frontAt(mirrorY) - thickness * 0.6;
  return {
    surround: panel(surround, 0, 0),
    skin: panel(outline, thickness, 0.004),
    frame: panel(frame, thickness, 0.008),
    glass: panel(glass, 0, 0),
    trim: panel(trim, 0.014, 0.016),
    handle: new THREE.Vector3(widthAt(handleF, handleY) + 0.012, handleY, -handleF),
    mirror: new THREE.Vector3(widthAt(mirrorF, mirrorY), mirrorY, -mirrorF),
    quarterBar: {
      pos: new THREE.Vector3((qTopX + qBotX) / 2, qMidY, -qForward),
      height: qHeight,
      tiltZ: qTiltZ,
    },
  };
}

/**
 * Contoured interior bulkhead matching the Sprinter's tapered inner side walls
 */
function createBulkheadGeometry(
  halfW: number,
  height: number,
  taper: number,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const steps = 10;
  shape.moveTo(-halfW + 0.01, 0);
  shape.lineTo(halfW - 0.01, 0);
  for (let i = 1; i <= steps; i++) {
    const y = ((height - 0.02) * i) / steps;
    const x = halfW - 0.01 - wallInwardAt(y, height, taper);
    shape.lineTo(x, y);
  }
  for (let i = steps; i >= 1; i--) {
    const y = ((height - 0.02) * i) / steps;
    const x = -(halfW - 0.01 - wallInwardAt(y, height, taper));
    shape.lineTo(x, y);
  }
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, { depth: 0.03, bevelEnabled: false });
}

/**
 * Two full drape panels that meet at the centreline, each built from soft
 * vertical folds so they read as fabric rather than hanging strips.
 */
function CabCurtains({
  halfW,
  height,
  taper,
  open,
}: {
  halfW: number;
  height: number;
  taper: number;
  open: boolean;
}) {
  const trackY = height - 0.06;
  const halfTrack = halfW - wallInwardAt(trackY, height, taper) - 0.05;
  const trackW = halfTrack * 2;
  const drop = height - 0.16;
  const foldsPerPanel = 7;
  const fabric = '#6b7c8d';
  const fabricDeep = '#556473';

  function DrapePanel({ side }: { side: 1 | -1 }) {
    // Open: gathered snugly against each side wall (~220 mm wide) with a tie-back strap.
    // Closed: spans from the wall toward centre with a small centre overlap.
    const panelW = open ? 0.22 : halfTrack + 0.03;
    const panelX = open
      ? side * (halfTrack - panelW / 2)
      : side * (panelW / 2 - 0.015);
    const foldPitch = panelW / foldsPerPanel;
    return (
      <group position={[panelX, 0, 0]}>
        {/* Continuous backing sheet */}
        <mesh position={[0, drop / 2 + 0.02, 0.008]} castShadow>
          <boxGeometry args={[panelW, drop, 0.008]} />
          <meshStandardMaterial color={fabricDeep} roughness={0.95} side={THREE.DoubleSide} />
        </mesh>
        {/* Vertical soft folds across the panel */}
        {Array.from({ length: foldsPerPanel }, (_, i) => {
          const localX = -panelW / 2 + (i + 0.5) * foldPitch;
          const towardWall = side > 0 ? localX / (panelW / 2) : -localX / (panelW / 2);
          const depth = open ? 0.032 : 0.012 + Math.max(0, towardWall) * 0.02;
          const z = Math.sin((i + 0.35) * Math.PI) * depth;
          return (
            <mesh
              key={i}
              position={[localX, drop / 2 + 0.02, 0.014 + z]}
              castShadow
            >
              <boxGeometry args={[foldPitch * 0.78, drop - 0.02, open ? 0.022 : 0.014]} />
              <meshStandardMaterial
                color={i % 2 === 0 ? fabric : fabricDeep}
                roughness={0.93}
                side={THREE.DoubleSide}
              />
            </mesh>
          );
        })}
        {/* Weighted hem */}
        <mesh position={[0, 0.04, 0.02]}>
          <boxGeometry args={[panelW - 0.02, 0.05, 0.02]} />
          <meshStandardMaterial color={fabricDeep} roughness={0.9} />
        </mesh>
        {/* Tie-back strap holding each gathered curtain to the side when open */}
        {open && (
          <mesh position={[0, 0.92, 0.016]}>
            <boxGeometry args={[panelW + 0.018, 0.055, 0.072]} />
            <meshStandardMaterial color="#1e242d" roughness={0.75} />
          </mesh>
        )}
      </group>
    );
  }

  return (
    <group name="cab-curtains" position={[0, 0, -0.02]}>
      {/* Ceiling track with end stops */}
      <mesh position={[0, trackY, 0]}>
        <boxGeometry args={[trackW + 0.06, 0.022, 0.036]} />
        <meshStandardMaterial color="#1e242d" roughness={0.45} metalness={0.55} />
      </mesh>
      {([-1, 1] as const).map((side) => (
        <mesh key={side} position={[side * (halfTrack + 0.01), trackY, 0]}>
          <boxGeometry args={[0.03, 0.04, 0.05]} />
          <meshStandardMaterial color="#111827" roughness={0.5} metalness={0.4} />
        </mesh>
      ))}
      <DrapePanel side={-1} />
      <DrapePanel side={1} />
    </group>
  );
}

interface SideWallProps {
  side: 'left' | 'right';
  mode: ShellVisibilityMode;
  hasSlidingDoor: boolean;
  slidingDoorOpen: boolean;
  onToggleSlidingDoor: () => void;
  length: number;
  halfWidth: number;
  height: number;
  taper: number;
  thickness: number;
  doorStart: number;
  doorWidth: number;
  doorHeight: number;
  archZ: number;
  showPlyLining: boolean;
  showInsulation: boolean;
  plyFinish: PlyFinish;
  wallMaterial: LiningMaterial;
  plyTexture: THREE.CanvasTexture;
  /** Rear-quarter cargo glass. Off on the shower wall so the panel stays closed. */
  showRearCargoWindow: boolean;
}

function SideWall({
  side,
  mode,
  hasSlidingDoor,
  slidingDoorOpen,
  onToggleSlidingDoor,
  length,
  halfWidth,
  height,
  taper,
  thickness,
  doorStart,
  doorWidth,
  doorHeight,
  archZ,
  showPlyLining,
  showInsulation,
  plyFinish,
  wallMaterial,
  plyTexture,
  showRearCargoWindow,
}: SideWallProps) {
  const sideSign: 1 | -1 = side === 'right' ? 1 : -1;
  const wallX = sideSign * halfWidth;
  const doorGroupRef = useRef<THREE.Group>(null);
  const openProgress = useRef(slidingDoorOpen ? 1 : 0);

  useFrame((_, delta) => {
    const target = slidingDoorOpen ? 1 : 0;
    openProgress.current = THREE.MathUtils.lerp(
      openProgress.current,
      target,
      Math.min(1, delta * 7),
    );
    if (doorGroupRef.current) {
      const p = openProgress.current;
      const popOut = Math.min(1, p * 4) * 0.085;
      const slideBack = Math.max(0, (p - 0.12) / 0.88) * (doorWidth * 0.9);
      doorGroupRef.current.position.x = wallX + sideSign * popOut;
      doorGroupRef.current.position.z = doorStart + slideBack;
    }
  });

  const geometries = useMemo(() => {
    const rockerBottom = -0.18;
    if (!hasSlidingDoor) {
      return {
        full: createCurvedWallGeometry(
          length,
          rockerBottom,
          height,
          height,
          taper,
          thickness,
          sideSign,
        ),
      };
    }

    const frontLen = doorStart;
    const rearStart = doorStart + doorWidth;
    const rearLen = Math.max(0.05, length - rearStart);

    return {
      front: createCurvedWallGeometry(
        frontLen,
        rockerBottom,
        height,
        height,
        taper,
        thickness,
        sideSign,
      ),
      rear: createCurvedWallGeometry(
        rearLen,
        rockerBottom,
        height,
        height,
        taper,
        thickness,
        sideSign,
      ),
      header: createCurvedWallGeometry(
        doorWidth,
        doorHeight,
        height,
        height,
        taper,
        thickness,
        sideSign,
      ),
      slidingDoorPanel: createCurvedWallGeometry(
        doorWidth - 0.012,
        -0.14,
        doorHeight - 0.01,
        height,
        taper,
        thickness * 0.9,
        sideSign,
      ),
      rearStart,
      rearLen,
    };
  }, [
    hasSlidingDoor,
    length,
    height,
    taper,
    thickness,
    sideSign,
    doorStart,
    doorWidth,
    doorHeight,
  ]);

  if (mode === 'hidden') return null;

  const matProps = getMaterialProps(mode, BODY_PAINT);
  const edgeColor = mode === 'xray' ? '#38bdf8' : '#334155';
  const ribPositions = cargoRibZs(length);

  // Stamp helpers: centre X within the wall at height y, lean with tumblehome.
  const stampX = (y: number, t = thickness) =>
    sideSign * (t / 2 - wallInwardAt(y, height, taper));
  const stampAngle = (y: number, h: number) =>
    sideSign *
    Math.atan(
      (wallInwardAt(y + h / 2, height, taper) - wallInwardAt(y - h / 2, height, taper)) / h,
    );
  const stampSpans = [
    [LARGE_STAMP.z - LARGE_STAMP.length / 2 - 0.05, LARGE_STAMP.z + LARGE_STAMP.length / 2 + 0.05],
    ...(showRearCargoWindow
      ? ([[SMALL_STAMP.z - SMALL_STAMP.length / 2 - 0.05, SMALL_STAMP.z + SMALL_STAMP.length / 2 + 0.05]] as [number, number][])
      : []),
  ] as [number, number][];

  const ribGeometries = useMemo(
    () => ({
      full: createInteriorRibGeometry(0.056, 0.01, height - 0.01, height, taper, 0.042, sideSign),
      lower: createInteriorRibGeometry(0.056, 0.01, 0.9, height, taper, 0.042, sideSign),
      upper: createInteriorRibGeometry(0.056, 1.6, height - 0.01, height, taper, 0.042, sideSign),
    }),
    [height, taper, sideSign],
  );

  // 3 amber side marker lights along lower black cladding (exact Sprinter positions)
  const markerPositionsZ = [0.26, archZ - 0.68, length - 0.25];

  return (
    <group>
      {!hasSlidingDoor && geometries.full ? (
        <group>
          <mesh
            geometry={geometries.full}
            position={[wallX, 0, 0]}
            castShadow={mode === 'solid'}
            receiveShadow={mode === 'solid'}
          >
            <meshStandardMaterial {...matProps} />
            <Edges threshold={32} color={edgeColor} />
          </mesh>

          {/* Cargo side glass in stamped openings */}
          {(showRearCargoWindow ? [LARGE_STAMP, SMALL_STAMP] : [LARGE_STAMP]).map((stamp, i) => (
            <CargoSideWindow
              key={i}
              position={[wallX + stampX(stamp.y), stamp.y, stamp.z]}
              angle={stampAngle(stamp.y, stamp.height)}
              length={stamp.length}
              height={stamp.height}
              depth={thickness}
              sideSign={sideSign}
              color={BODY_PAINT}
              mode={mode}
              slider={stamp.slider}
            />
          ))}

          {mode === 'solid' && (
            <>
              {/* Matte charcoal lower side rubbing strip */}
              <mesh position={[wallX + sideSign * (thickness + 0.005), 0.06, length / 2]}>
                <boxGeometry args={[0.016, 0.2, length - 0.04]} />
                <meshStandardMaterial color={TRIM_DARK} roughness={0.88} />
              </mesh>
              {/* Subtle belt-line crease */}
              <mesh position={[wallX + sideSign * (thickness + 0.003), 0.95, length / 2]}>
                <boxGeometry args={[0.006, 0.012, length - 0.06]} />
                <meshStandardMaterial color="#4a5c70" roughness={0.4} metalness={0.25} />
              </mesh>

              {/* Amber side marker lights */}
              {markerPositionsZ.map((mz, i) => (
                <mesh
                  key={i}
                  position={[wallX + sideSign * (thickness + 0.014), 0.06, mz]}
                >
                  <boxGeometry args={[0.012, 0.042, 0.085]} />
                  <meshStandardMaterial
                    color="#f59e0b"
                    emissive="#d97706"
                    emissiveIntensity={0.65}
                    roughness={0.2}
                  />
                </mesh>
              ))}
            </>
          )}
        </group>
      ) : (
        <>
          {geometries.front && (
            <mesh
              geometry={geometries.front}
              position={[wallX, 0, 0]}
              castShadow={mode === 'solid'}
              receiveShadow={mode === 'solid'}
            >
              <meshStandardMaterial {...matProps} />
              <Edges threshold={32} color={edgeColor} />
            </mesh>
          )}
          {geometries.rear && geometries.rearStart !== undefined && (
            <group>
              <mesh
                geometry={geometries.rear}
                position={[wallX, 0, geometries.rearStart]}
                castShadow={mode === 'solid'}
                receiveShadow={mode === 'solid'}
              >
                <meshStandardMaterial {...matProps} />
                <Edges threshold={32} color={edgeColor} />
              </mesh>

              {/* Exterior horizontal sliding-door track rail (black metal channel) */}
              <mesh
                position={[
                  wallX + sideSign * (thickness + 0.008),
                  height * 0.45,
                  geometries.rearStart + (geometries.rearLen ?? 1) / 2,
                ]}
              >
                <boxGeometry args={[0.022, 0.045, (geometries.rearLen ?? 1) - 0.08]} />
                <meshStandardMaterial color="#171c23" roughness={0.35} metalness={0.65} />
              </mesh>

              {/* Rear-quarter cargo window in stamped opening */}
              {showRearCargoWindow && (
                <CargoSideWindow
                  position={[wallX + stampX(SMALL_STAMP.y), SMALL_STAMP.y, SMALL_STAMP.z]}
                  angle={stampAngle(SMALL_STAMP.y, SMALL_STAMP.height)}
                  length={SMALL_STAMP.length}
                  height={SMALL_STAMP.height}
                  depth={thickness}
                  sideSign={sideSign}
                  color={BODY_PAINT}
                  mode={mode}
                  slider={SMALL_STAMP.slider}
                />
              )}

              {mode === 'solid' && (
                <>
                  {/* Rear quarter lower black cladding */}
                  <mesh
                    position={[
                      wallX + sideSign * (thickness + 0.005),
                      0.06,
                      geometries.rearStart + (geometries.rearLen ?? 1) / 2,
                    ]}
                  >
                    <boxGeometry args={[0.014, 0.22, (geometries.rearLen ?? 1) - 0.04]} />
                    <meshStandardMaterial color={TRIM_DARK} roughness={0.82} />
                  </mesh>

                  {/* Amber side markers on rear quarter */}
                  {[archZ - 0.52, length - 0.25].map((mz, i) => (
                    <mesh
                      key={i}
                      position={[wallX + sideSign * (thickness + 0.014), 0.06, mz]}
                    >
                      <boxGeometry args={[0.012, 0.042, 0.085]} />
                      <meshStandardMaterial
                        color="#f59e0b"
                        emissive="#d97706"
                        emissiveIntensity={0.65}
                        roughness={0.2}
                      />
                    </mesh>
                  ))}
                </>
              )}
            </group>
          )}
          {geometries.header && (
            <mesh
              geometry={geometries.header}
              position={[wallX, 0, doorStart]}
              castShadow={mode === 'solid'}
            >
              <meshStandardMaterial {...matProps} />
              <Edges threshold={32} color={edgeColor} />
            </mesh>
          )}

          {/* PHYSICAL ANIMATED PANEL-VAN SLIDING DOOR */}
          {geometries.slidingDoorPanel && (
            <group
              ref={doorGroupRef}
              position={[wallX, 0, doorStart]}
              onClick={(e) => {
                e.stopPropagation();
                onToggleSlidingDoor();
              }}
              onPointerOver={(e) => {
                e.stopPropagation();
                document.body.style.cursor = 'pointer';
              }}
              onPointerOut={() => {
                document.body.style.cursor = 'auto';
              }}
            >
              <mesh
                geometry={geometries.slidingDoorPanel}
                position={[0, 0, 0.006]}
                castShadow={mode === 'solid'}
                receiveShadow={mode === 'solid'}
              >
                <meshStandardMaterial {...getMaterialProps(mode, DOOR_PAINT)} />
                <Edges
                  threshold={32}
                  color={mode === 'xray' ? '#38bdf8' : '#334155'}
                />
              </mesh>

              {/* Sliding-door cargo glass in stamped opening */}
              <CargoSideWindow
                position={[
                  stampX(LARGE_STAMP.y, thickness * 0.9),
                  LARGE_STAMP.y,
                  doorWidth / 2,
                ]}
                angle={stampAngle(LARGE_STAMP.y, LARGE_STAMP.height)}
                length={doorWidth - 0.28}
                height={LARGE_STAMP.height}
                depth={thickness * 0.9}
                sideSign={sideSign}
                color={DOOR_PAINT}
                mode={mode}
              />

              {mode === 'solid' && (
                <>
                  {/* Lower charcoal cladding strip on sliding door */}
                  <mesh position={[sideSign * (thickness + 0.003), 0.06, doorWidth / 2]}>
                    <boxGeometry args={[0.016, 0.2, doorWidth - 0.03]} />
                    <meshStandardMaterial color={TRIM_DARK} roughness={0.88} />
                  </mesh>

                  {/* Amber side marker on front bottom of sliding door */}
                  <mesh position={[sideSign * (thickness + 0.012), 0.06, 0.16]}>
                    <boxGeometry args={[0.012, 0.042, 0.085]} />
                    <meshStandardMaterial
                      color="#f59e0b"
                      emissive="#d97706"
                      emissiveIntensity={0.65}
                      roughness={0.2}
                    />
                  </mesh>

                  {/* Horizontal black Sprinter sliding-door handle (aligned with cab door handle) */}
                  <mesh position={[sideSign * (thickness + 0.02), 0.75, 0.14]}>
                    <boxGeometry args={[0.026, 0.042, 0.15]} />
                    <meshStandardMaterial color="#111827" roughness={0.4} metalness={0.3} />
                  </mesh>
                </>
              )}

              {/* Removable 6 mm inner lining on the sliding door (lower card + upper window surround) */}
              {showPlyLining && (
                <>
                  <DoorPlyCard
                    width={doorWidth - 0.14}
                    height={0.78}
                    position={[-sideSign * 0.012, 0.45, doorWidth / 2]}
                    rotation={[0, -sideSign * (Math.PI / 2), 0]}
                    finish={plyFinish}
                    wallMaterial={wallMaterial}
                    mode={mode}
                    texture={plyTexture}
                  />
                  <SlidingDoorUpperLining
                    sideSign={sideSign}
                    doorWidth={doorWidth}
                    doorHeight={doorHeight}
                    fullHeight={height}
                    taper={taper}
                    win={{
                      z: doorWidth / 2,
                      y: LARGE_STAMP.y,
                      length: doorWidth - 0.34,
                      height: LARGE_STAMP.height - 0.06,
                    }}
                    finish={plyFinish}
                    wallMaterial={wallMaterial}
                    mode={mode}
                    texture={plyTexture}
                  />
                </>
              )}
            </group>
          )}
        </>
      )}

      {/* Factory Sprinter internal cargo-area structural ribbing */}
      {(() => {
        const ribMat =
          mode === 'xray'
            ? {
                color: '#38bdf8',
                transparent: true,
                opacity: 0.2,
                depthWrite: false,
                roughness: 0.5,
                metalness: 0.2,
              }
            : {
                color: '#3d4859',
                roughness: 0.62,
                metalness: 0.35,
              };
        const ribEdge = mode === 'xray' ? '#38bdf8' : '#262f3b';

        // Longitudinal horizontal stringer rails (sill, waist, upper belt, cant-rail)
        const rails = [
          { y: 0.045, h: 0.06, d: 0.036 },
          { y: 0.9, h: 0.075, d: 0.046 }, // iconic heavy Sprinter waist box beam
          { y: 1.6, h: 0.055, d: 0.04 }, // upper window-bay header beam
          { y: height - 0.045, h: 0.065, d: 0.044 }, // roof cant-rail beam
        ];
        const railSegments = hasSlidingDoor
          ? [
              { start: 0.02, end: Math.max(0.02, doorStart - 0.01) },
              { start: doorStart + doorWidth + 0.01, end: length - 0.02 },
            ]
          : [{ start: 0.02, end: length - 0.02 }];

        return (
          <group name={`interior-ribbing-${side}`}>
            {/* Full-height & framed vertical ribs following the curved tumblehome */}
            {ribPositions.map((rz, idx) => {
              const inDoorZone =
                hasSlidingDoor && rz > doorStart - 0.04 && rz < doorStart + doorWidth + 0.04;
              if (inDoorZone) return null;
              const inStampBay = stampSpans.some(([a, b]) => rz > a && rz < b);

              if (inStampBay) {
                return (
                  <group key={idx} position={[wallX, 0, rz]}>
                    <mesh geometry={ribGeometries.lower}>
                      <meshStandardMaterial {...ribMat} />
                      {mode === 'solid' && <Edges threshold={28} color={ribEdge} />}
                    </mesh>
                    <mesh geometry={ribGeometries.upper}>
                      <meshStandardMaterial {...ribMat} />
                      {mode === 'solid' && <Edges threshold={28} color={ribEdge} />}
                    </mesh>
                  </group>
                );
              }

              return (
                <mesh key={idx} geometry={ribGeometries.full} position={[wallX, 0, rz]}>
                  <meshStandardMaterial {...ribMat} />
                  {mode === 'solid' && <Edges threshold={28} color={ribEdge} />}
                </mesh>
              );
            })}

            {/* Horizontal longitudinal structural stringers */}
            {railSegments.map((seg, sIdx) => {
              const segLen = seg.end - seg.start;
              if (segLen < 0.06) return null;
              const segMid = (seg.start + seg.end) / 2;
              return rails.map((rail, rIdx) => {
                const inward = wallInwardAt(rail.y, height, taper);
                const rx = wallX - sideSign * (inward + rail.d / 2);
                const angle = stampAngle(rail.y, rail.h);
                return (
                  <mesh
                    key={`${sIdx}-${rIdx}`}
                    position={[rx, rail.y, segMid]}
                    rotation={[0, 0, angle]}
                  >
                    <boxGeometry args={[rail.d, rail.h, segLen]} />
                    <meshStandardMaterial {...ribMat} />
                    {mode === 'solid' && <Edges threshold={28} color={ribEdge} />}
                  </mesh>
                );
              });
            })}
          </group>
        );
      })()}

      {/* Removable 6 mm marine ply wall panels + 37 mm insulation.
          Exterior glass keeps LARGE_STAMP/SMALL_STAMP; interior kitchen opening is framed smaller
          (y = 1,040–1,480 mm) to sit cleanly above the 880 mm worktop and below the 1,540 mm upper cabinet. */}
      {(showPlyLining || showInsulation) && (
        <WallPlyLining
          sideSign={sideSign}
          wallX={wallX}
          length={length}
          height={height}
          taper={taper}
          hasSlidingDoor={hasSlidingDoor}
          doorStart={doorStart}
          doorWidth={doorWidth}
          doorHeight={doorHeight}
          windows={[
            { z: LARGE_STAMP.z, y: 1.26, length: 0.98, height: 0.44 },
            ...(showRearCargoWindow ? [SMALL_STAMP] : []),
          ]}
          showPlyLining={showPlyLining}
          showInsulation={showInsulation}
          finish={plyFinish}
          wallMaterial={wallMaterial}
          mode={mode}
          texture={plyTexture}
        />
      )}
    </group>
  );
}

const NEXT_REAR_DOOR_ANGLE: Record<RearDoorAngle, RearDoorAngle> = {
  0: 90,
  90: 180,
  180: 270,
  270: 0,
};

/**
 * Animated Mercedes-Benz VS30 Sprinter double-wing rear barn doors with
 * realistic external W54 270° dual-pivot articulated gooseneck hinges (Photo #3).
 * - Coaxial vertical hinge pins (upper bracket projects further from tapered D-pillar).
 * - Smoothly swings between Closed (0°), 90° check-strap detent, 180°, and 270° (folded flat along body sides).
 */
/**
 * Mule Overland / Vanconcept style Sprinter VS30 (907) rear-door ladder + integrated
 * spare wheel carrier, mounted directly to the left-hand rear door leaf & hinge straps
 * so it swings smoothly with the door and clears the UK number plate.
 */
function RearDoorLadderWheel({
  height,
  wallT,
  pin2AbsX,
  hingeHeights,
  mode,
}: {
  height: number;
  wallT: number;
  pin2AbsX: number;
  hingeHeights: readonly [number, number];
  mode: ShellVisibilityMode;
}) {
  if (mode === 'hidden') return null;
  const xray = mode === 'xray';
  const frameMat = xray
    ? { color: '#38bdf8', roughness: 0.35, metalness: 0.2, transparent: true, opacity: 0.28, depthWrite: false }
    : { color: '#181c22', roughness: 0.42, metalness: 0.48 };
  const rubberMat = xray
    ? { color: '#38bdf8', roughness: 0.5, metalness: 0.1, transparent: true, opacity: 0.22, depthWrite: false }
    : { color: '#15181e', roughness: 0.88, metalness: 0.05 };
  const rimMat = xray
    ? { color: '#38bdf8', roughness: 0.35, metalness: 0.3, transparent: true, opacity: 0.26, depthWrite: false }
    : { color: '#202630', roughness: 0.38, metalness: 0.65 };
  const stainlessMat = xray
    ? { color: '#7dd3fc', roughness: 0.3, metalness: 0.4, transparent: true, opacity: 0.35, depthWrite: false }
    : { color: '#cbd5e1', roughness: 0.25, metalness: 0.85 };

  // Ladder centered at x = -0.42 m on the left rear door (clear of center seam & hinges)
  const ladderX = -0.42;
  const railHalfSpan = 0.155; // 310 mm center-to-center rails
  const railLeftX = ladderX - railHalfSpan; // -0.575 m
  const railRightX = ladderX + railHalfSpan; // -0.265 m
  const railBotY = 0.14;
  const railTopY = height + 0.025;
  const railH = railTopY - railBotY;
  const railMidY = (railBotY + railTopY) / 2;
  const railZ = wallT + 0.095;
  const doorSkinZ = wallT + 0.016;
  const standoffLen = railZ - doorSkinZ;

  // Climbing rungs below & above the spare wheel (wheel occupies y ≈ 0.60..1.32 m)
  const rungYs = [0.24, 0.49, 1.4, 1.64, 1.88];

  // Spare wheel hub center: y = 0.96 m -> tire bottom 0.60 m (160 mm clear above UK plate)
  const wheelX = ladderX;
  const wheelY = 0.96;
  const hubZ = wallT + 0.255;

  return (
    <group name="rear-door-ladder-wheel">
      {/* 1. TWO VERTICAL TUBULAR ALUMINIUM LADDER RAILS (Ø 32 mm) */}
      {[railLeftX, railRightX].map((rx, ri) => (
        <group key={`rail-${ri}`}>
          <mesh position={[rx, railMidY, railZ]} castShadow={!xray}>
            <cylinderGeometry args={[0.016, 0.016, railH, 14]} />
            <meshStandardMaterial {...frameMat} />
          </mesh>
          {/* Top over-door hook clamp wrapping onto the top edge of the rear door */}
          <mesh position={[rx, railTopY - 0.01, doorSkinZ + standoffLen / 2]} castShadow={!xray}>
            <boxGeometry args={[0.036, 0.024, standoffLen + 0.03]} />
            <meshStandardMaterial {...frameMat} />
          </mesh>
          <mesh position={[rx, railTopY - 0.035, doorSkinZ - 0.008]}>
            <boxGeometry args={[0.036, 0.042, 0.014]} />
            <meshStandardMaterial {...frameMat} />
          </mesh>
          {/* Bottom standoff foot & rubber door-skin pad */}
          <mesh position={[rx, railBotY + 0.012, doorSkinZ + standoffLen / 2]} castShadow={!xray}>
            <boxGeometry args={[0.036, 0.028, standoffLen + 0.01]} />
            <meshStandardMaterial {...frameMat} />
          </mesh>
          <mesh position={[rx, railBotY + 0.012, doorSkinZ + 0.004]}>
            <boxGeometry args={[0.044, 0.042, 0.01]} />
            <meshStandardMaterial {...rubberMat} />
          </mesh>
        </group>
      ))}

      {/* 2. HORIZONTAL ANTI-SLIP SERRATED CLIMBING RUNGS */}
      {rungYs.map((ry, idx) => (
        <mesh key={`rung-${idx}`} position={[ladderX, ry, railZ]} castShadow={!xray}>
          <boxGeometry args={[railHalfSpan * 2, 0.024, 0.034]} />
          <meshStandardMaterial {...frameMat} />
        </mesh>
      ))}

      {/* 3. HINGE-MOUNT LOAD-BEARING TIE ARMS TO LEFT DOOR HINGES (y = 0.22 m & 1.24 m) */}
      {hingeHeights.map((hy, hi) => {
        const hingeTargetX = -pin2AbsX + 0.045;
        const hingeTargetZ = wallT + 0.028;
        const dx = hingeTargetX - railLeftX;
        const dz = hingeTargetZ - railZ;
        const armLen = Math.hypot(dx, dz);
        const yaw = Math.atan2(dx, dz);
        return (
          <group key={`hinge-tie-${hi}`}>
            <mesh
              position={[(railLeftX + hingeTargetX) / 2, hy, (railZ + hingeTargetZ) / 2]}
              rotation={[0, yaw, 0]}
              castShadow={!xray}
            >
              <boxGeometry args={[0.028, 0.036, armLen]} />
              <meshStandardMaterial {...frameMat} />
            </mesh>
            {/* Gusset collar at left ladder rail */}
            <mesh position={[railLeftX, hy, railZ]}>
              <boxGeometry args={[0.042, 0.048, 0.042]} />
              <meshStandardMaterial {...frameMat} />
            </mesh>
          </group>
        );
      })}

      {/* 4. INTEGRATED SPARE WHEEL CARRIER CRADLE & LOCKING HUB */}
      <group name="spare-wheel-carrier">
        {/* Upper & lower carrier crossbars bridging the ladder rails */}
        {[wheelY - 0.14, wheelY + 0.14].map((cy, ci) => (
          <mesh key={`carrier-bar-${ci}`} position={[ladderX, cy, railZ]} castShadow={!xray}>
            <boxGeometry args={[railHalfSpan * 2 + 0.02, 0.036, 0.036]} />
            <meshStandardMaterial {...frameMat} />
          </mesh>
        ))}
        {/* Standoff A-frame arms projecting from ladder rails to wheel hub flange */}
        {[-0.1, 0.1].map((ox, oi) => (
          <mesh
            key={`carrier-arm-${oi}`}
            position={[wheelX + ox * 0.65, wheelY, (railZ + hubZ) / 2 - 0.015]}
            rotation={[0, -ox * 0.9, 0]}
            castShadow={!xray}
          >
            <boxGeometry args={[0.032, 0.18, hubZ - railZ - 0.02]} />
            <meshStandardMaterial {...frameMat} />
          </mesh>
        ))}
        {/* Circular 6-lug wheel mounting flange */}
        <mesh position={[wheelX, wheelY, hubZ - 0.025]} rotation={[Math.PI / 2, 0, 0]} castShadow={!xray}>
          <cylinderGeometry args={[0.105, 0.11, 0.018, 24]} />
          <meshStandardMaterial {...frameMat} />
        </mesh>
      </group>

      {/* 5. FULL-SIZE eSPRINTER 235/65 R16C SPARE WHEEL (Ø 714 mm × 233 mm) */}
      <group name="rear-door-spare-wheel" position={[wheelX, wheelY, hubZ]}>
        {/* All-terrain rubber tire casing */}
        <mesh scale={[1, 1, 1.42]} castShadow={!xray} receiveShadow={!xray}>
          <torusGeometry args={[0.275, 0.082, 18, 36]} />
          <meshStandardMaterial {...rubberMat} />
        </mesh>
        {/* Outer tread band cylinder for crisp shoulder profile */}
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow={!xray}>
          <cylinderGeometry args={[0.354, 0.354, 0.175, 36, 1, true]} />
          <meshStandardMaterial {...rubberMat} side={THREE.DoubleSide} />
        </mesh>
        {/* Subtle circumferential tread shoulder lugs */}
        {!xray &&
          Array.from({ length: 24 }, (_, ti) => {
            const ang = (ti / 24) * Math.PI * 2;
            return (
              <mesh
                key={`lug-${ti}`}
                position={[Math.cos(ang) * 0.355, Math.sin(ang) * 0.355, 0]}
                rotation={[0, 0, ang]}
              >
                <boxGeometry args={[0.012, 0.036, 0.2]} />
                <meshStandardMaterial color="#101318" roughness={0.92} />
              </mesh>
            );
          })}
        {/* 16" matte black Sprinter wheel rim barrel & outer lip */}
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow={!xray}>
          <cylinderGeometry args={[0.205, 0.205, 0.16, 28]} />
          <meshStandardMaterial {...rimMat} />
        </mesh>
        <mesh position={[0, 0, 0.075]}>
          <torusGeometry args={[0.198, 0.012, 10, 28]} />
          <meshStandardMaterial {...rimMat} />
        </mesh>
        {/* 6 alloy spokes radiating from hub */}
        {Array.from({ length: 6 }, (_, si) => {
          const ang = (si / 6) * Math.PI * 2;
          return (
            <mesh
              key={`spoke-${si}`}
              position={[Math.cos(ang) * 0.11, Math.sin(ang) * 0.11, 0.068]}
              rotation={[0, 0, ang]}
            >
              <boxGeometry args={[0.155, 0.032, 0.016]} />
              <meshStandardMaterial {...rimMat} />
            </mesh>
          );
        })}
        {/* Central hub cap & 6×130 mm stainless Sprinter lug nuts */}
        <mesh position={[0, 0, 0.082]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.052, 0.058, 0.028, 20]} />
          <meshStandardMaterial {...frameMat} />
        </mesh>
        <mesh position={[0, 0, 0.1]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.016, 0.016, 0.018, 12]} />
          <meshStandardMaterial {...stainlessMat} />
        </mesh>
        {Array.from({ length: 6 }, (_, li) => {
          const ang = (li / 6) * Math.PI * 2 + Math.PI / 6;
          return (
            <mesh
              key={`bolt-${li}`}
              position={[Math.cos(ang) * 0.065, Math.sin(ang) * 0.065, 0.084]}
              rotation={[Math.PI / 2, 0, 0]}
            >
              <cylinderGeometry args={[0.0085, 0.0085, 0.018, 6]} />
              <meshStandardMaterial {...stainlessMat} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

function RearBarnDoors({
  halfW,
  roofW,
  height,
  taper,
  wallT,
  mode,
  rearDoorAngle,
  onCycleAngle,
  rearDoorLeftGeom,
  rearDoorRightGeom,
  rearWinLeft,
  rearWinRight,
  showWallLining,
  wallMaterial,
  rearLadderMode,
}: {
  halfW: number;
  roofW: number;
  height: number;
  taper: number;
  wallT: number;
  mode: ShellVisibilityMode;
  rearDoorAngle: RearDoorAngle;
  onCycleAngle: () => void;
  rearDoorLeftGeom: THREE.BufferGeometry;
  rearDoorRightGeom: THREE.BufferGeometry;
  rearWinLeft: { fritGeom: THREE.BufferGeometry; glassGeom: THREE.BufferGeometry };
  rearWinRight: { fritGeom: THREE.BufferGeometry; glassGeom: THREE.BufferGeometry };
  showWallLining: boolean;
  wallMaterial: LiningMaterial;
  rearLadderMode: ShellVisibilityMode;
}) {
  const leftArmRef = useRef<THREE.Group>(null);
  const leftDoorPivotRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const rightDoorPivotRef = useRef<THREE.Group>(null);
  const currentRadRef = useRef((rearDoorAngle * Math.PI) / 180);

  // Coaxial vertical hinge pin coordinates (local to z = L rear plane):
  // Pin 1 sits on the outer D-pillar bracket; Pin 2 sits on the door-leaf strap.
  const pin1AbsX = halfW + wallT - 0.004;
  const pin1Z = wallT * 0.58;
  const pin2AbsX = halfW + wallT - 0.058;
  const pin2Z = wallT + 0.025;
  const linkDx = pin1AbsX - pin2AbsX; // 0.054 m inboard when closed
  const linkDz = pin2Z - pin1Z; // 0.044 m rearward when closed
  const linkLen = Math.hypot(linkDx, linkDz);
  // Local yaw angle of the link vector (-sign * linkDx, +linkDz) when closed
  const HingeHeights = [0.22, 1.24] as const;

  useFrame((_, delta) => {
    const targetRad = (rearDoorAngle * Math.PI) / 180;
    currentRadRef.current = THREE.MathUtils.damp(
      currentRadRef.current,
      targetRad,
      6.5,
      Math.min(delta, 0.05),
    );
    const total = currentRadRef.current;
    // Articulated gooseneck link unfolds up to 150° as the door reaches 270°,
    // carrying the door cleanly around the D-pillar & tail light without clipping the side wall.
    const arm = total * (150 / 270);
    const leaf = total - arm;

    if (leftArmRef.current) leftArmRef.current.rotation.y = -arm;
    if (leftDoorPivotRef.current) leftDoorPivotRef.current.rotation.y = -leaf;
    if (rightArmRef.current) rightArmRef.current.rotation.y = arm;
    if (rightDoorPivotRef.current) rightDoorPivotRef.current.rotation.y = leaf;
  });

  const hingeMetal = getMaterialProps(mode, '#181c22');
  const hingeBracketMat = getMaterialProps(mode, '#2a3340');
  const doorMat = getMaterialProps(mode, BODY_PAINT);

  return (
    <group name="rear-barn-doors">
      {/* Black rubber doorway perimeter weatherseal & center latch striker plates */}
      <group position={[0, 0, 0.004]}>
        <mesh position={[0, 0.008, 0]}>
          <boxGeometry args={[halfW * 2 - 0.04, 0.016, 0.022]} />
          <meshStandardMaterial color={RUBBER_BLACK} roughness={0.85} />
        </mesh>
        <mesh position={[0, height - 0.008, 0]}>
          <boxGeometry args={[roofW - 0.06, 0.016, 0.022]} />
          <meshStandardMaterial color={RUBBER_BLACK} roughness={0.85} />
        </mesh>
        {/* Top & bottom stainless latch striker plates */}
        {[0.018, height - 0.018].map((sy, idx) => (
          <mesh key={idx} position={[0, sy, 0.008]}>
            <boxGeometry args={[0.07, 0.012, 0.024]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.75} roughness={0.3} />
          </mesh>
        ))}
      </group>

      {(
        [
          {
            sign: -1 as const,
            geom: rearDoorLeftGeom,
            winGeom: rearWinLeft,
            armRef: leftArmRef,
            doorPivotRef: leftDoorPivotRef,
          },
          {
            sign: 1 as const,
            geom: rearDoorRightGeom,
            winGeom: rearWinRight,
            armRef: rightArmRef,
            doorPivotRef: rightDoorPivotRef,
          },
        ] as const
      ).map(({ sign, geom, winGeom, armRef, doorPivotRef }) => {
        const x1 = sign * pin1AbsX;
        const x2 = sign * pin2AbsX;
        const relX = x2 - x1; // -sign * linkDx
        const relZ = pin2Z - pin1Z; // +linkDz
        const linkAngleY = Math.atan2(relX, relZ);

        return (
          <group key={sign} name={`rear-door-wing-${sign < 0 ? 'left' : 'right'}`}>
            {/* 1. FIXED D-PILLAR HINGE CHEEK BRACKETS (bolted to van rear corner pillars)
                Upper bracket projects further out to meet the coaxial vertical Pin 1 axis, matching Photo #3! */}
            {HingeHeights.map((hy, hi) => {
              const pillarOuterX = halfW + wallT - wallInwardAt(hy, height, taper);
              const reach = Math.max(0.032, pin1AbsX - (pillarOuterX - 0.026));
              const centerAbsX = pin1AbsX - reach / 2 + 0.008;
              return (
                <group key={`pillar-hinge-${hi}`} position={[sign * centerAbsX, hy, pin1Z - 0.004]}>
                  {/* Cast cheek pedestal anchored to D-pillar */}
                  <mesh castShadow={mode === 'solid'}>
                    <boxGeometry args={[reach + 0.016, 0.056, 0.036]} />
                    <meshStandardMaterial {...hingeBracketMat} roughness={0.48} metalness={0.38} />
                  </mesh>
                  {/* Upper & lower clevis ears + vertical stainless hinge pin at Pin 1 */}
                  {[-0.024, 0.024].map((ey, ei) => (
                    <mesh
                      key={ei}
                      position={[sign * (pin1AbsX - centerAbsX), ey, 0.004]}
                    >
                      <cylinderGeometry args={[0.013, 0.013, 0.012, 14]} />
                      <meshStandardMaterial {...hingeMetal} roughness={0.45} metalness={0.45} />
                    </mesh>
                  ))}
                  <mesh position={[sign * (pin1AbsX - centerAbsX), 0, 0.004]}>
                    <cylinderGeometry args={[0.006, 0.006, 0.064, 12]} />
                    <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.25} />
                  </mesh>
                </group>
              );
            })}

            {/* 2. PIVOT 1: ARTICULATED 270° GOOSENECK SWING ARMS */}
            <group ref={armRef} position={[x1, 0, pin1Z]}>
              {HingeHeights.map((hy, hi) => (
                <group
                  key={`gooseneck-${hi}`}
                  position={[relX / 2, hy, relZ / 2]}
                  rotation={[0, linkAngleY, 0]}
                >
                  {/* Ribbed cast double-knuckle swing link connecting Pin 1 -> Pin 2 */}
                  <mesh castShadow={mode === 'solid'}>
                    <boxGeometry args={[0.02, 0.038, linkLen + 0.012]} />
                    <meshStandardMaterial {...hingeMetal} roughness={0.45} metalness={0.45} />
                  </mesh>
                  {/* Top & bottom reinforcing ribs along the cast gooseneck */}
                  {[-0.014, 0.014].map((ry, ri) => (
                    <mesh key={ri} position={[0, ry, 0]}>
                      <boxGeometry args={[0.026, 0.007, linkLen + 0.006]} />
                      <meshStandardMaterial {...hingeMetal} roughness={0.42} metalness={0.5} />
                    </mesh>
                  ))}
                  {/* Pin 1 & Pin 2 knuckle barrels */}
                  {[-linkLen / 2, linkLen / 2].map((bz, bi) => (
                    <mesh key={bi} position={[0, 0, bz]}>
                      <cylinderGeometry args={[0.012, 0.012, 0.044, 14]} />
                      <meshStandardMaterial {...hingeMetal} roughness={0.42} metalness={0.5} />
                    </mesh>
                  ))}
                </group>
              ))}

              {/* 3. PIVOT 2: REAR DOOR LEAF + DOOR HINGE STRAPS + TRIM */}
              <group ref={doorPivotRef} position={[relX, 0, relZ]}>
                <group
                  position={[-x2, 0, -pin2Z]}
                  onClick={(e) => {
                    e.stopPropagation();
                    onCycleAngle();
                  }}
                  onPointerOver={(e) => {
                    e.stopPropagation();
                    document.body.style.cursor = 'pointer';
                  }}
                  onPointerOut={() => {
                    document.body.style.cursor = 'auto';
                  }}
                >
                  {/* Contoured door panel */}
                  <mesh geometry={geom} castShadow={mode === 'solid'} receiveShadow={mode === 'solid'}>
                    <meshStandardMaterial {...doorMat} />
                    <Edges
                      threshold={32}
                      color={mode === 'xray' ? '#38bdf8' : '#334155'}
                    />
                  </mesh>

                  {/* Door-mounted hinge straps bolted to outer door face, meeting Pin 2 */}
                  {HingeHeights.map((hy, hi) => {
                    const doorOuterX = halfW + wallT - wallInwardAt(hy, height, taper);
                    const strapInboardX = doorOuterX - 0.112;
                    const strapW = Math.max(0.068, pin2AbsX - strapInboardX);
                    const strapCenterX = pin2AbsX - strapW / 2;
                    return (
                      <group
                        key={`door-strap-${hi}`}
                        position={[sign * strapCenterX, hy, wallT + 0.021]}
                      >
                        <mesh castShadow={mode === 'solid'}>
                          <boxGeometry args={[strapW, 0.048, 0.016]} />
                          <meshStandardMaterial {...hingeMetal} roughness={0.46} metalness={0.42} />
                        </mesh>
                        {/* Rounded inboard strap end + Torx bolt heads */}
                        <mesh
                          position={[-sign * (strapW / 2), 0, 0]}
                          rotation={[Math.PI / 2, 0, 0]}
                        >
                          <cylinderGeometry args={[0.024, 0.024, 0.016, 14]} />
                          <meshStandardMaterial {...hingeMetal} roughness={0.46} metalness={0.42} />
                        </mesh>
                        {mode === 'solid' &&
                          [-0.018, 0.014].map((bx, bi) => (
                            <mesh
                              key={bi}
                              position={[sign * bx, 0, 0.009]}
                              rotation={[Math.PI / 2, 0, 0]}
                            >
                              <cylinderGeometry args={[0.0055, 0.0055, 0.004, 10]} />
                              <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.35} />
                            </mesh>
                          ))}
                      </group>
                    );
                  })}

                  {/* Bonded rear privacy window: black ceramic frit surround + dark tinted glass */}
                  <mesh geometry={winGeom.fritGeom}>
                    <meshStandardMaterial
                      color="#0b0f14"
                      roughness={0.48}
                      transparent={mode === 'xray'}
                      opacity={mode === 'xray' ? 0.35 : 1}
                      depthWrite={mode !== 'xray'}
                    />
                  </mesh>
                  <mesh geometry={winGeom.glassGeom} renderOrder={2}>
                    {mode === 'xray' ? (
                      <meshStandardMaterial
                        {...SIDE_GLASS}
                        color="#7dd3fc"
                        opacity={0.18}
                        metalness={0.1}
                      />
                    ) : (
                      <meshStandardMaterial {...SIDE_GLASS} />
                    )}
                  </mesh>

                  {mode === 'solid' && (
                    <>
                      {/* Round black magnetic 270° retainer buffer puck below outer window corner */}
                      <mesh
                        position={[sign * (roofW * 0.44), 0.92, wallT + 0.02]}
                        rotation={[Math.PI / 2, 0, 0]}
                      >
                        <cylinderGeometry args={[0.022, 0.025, 0.016, 16]} />
                        <meshStandardMaterial color={RUBBER_BLACK} roughness={0.75} />
                      </mesh>

                      {sign === -1 ? (
                        <>
                          {/* Center vertical rubber shutline seal on left door */}
                          <mesh position={[-0.002, height * 0.48, wallT * 0.55]}>
                            <boxGeometry args={[0.01, height * 0.96, wallT + 0.02]} />
                            <meshStandardMaterial color={RUBBER_BLACK} roughness={0.88} />
                          </mesh>
                          {/* Chrome SPRINTER lettering strip */}
                          <mesh position={[-0.5, 0.72, wallT + 0.018]}>
                            <boxGeometry args={[0.19, 0.018, 0.006]} />
                            <meshStandardMaterial color="#dbe4ee" metalness={0.88} roughness={0.2} />
                          </mesh>
                          {/* UK Yellow Rear Number Plate + black lamp hood plinth */}
                          <group position={[-0.38, 0.36, wallT + 0.018]}>
                            <mesh position={[0, 0.068, 0.008]}>
                              <boxGeometry args={[0.26, 0.026, 0.022]} />
                              <meshStandardMaterial color="#14181f" roughness={0.6} />
                            </mesh>
                            <mesh>
                              <boxGeometry args={[0.44, 0.112, 0.008]} />
                              <meshStandardMaterial color="#111827" roughness={0.65} />
                            </mesh>
                            <mesh position={[0, 0, 0.005]}>
                              <boxGeometry args={[0.42, 0.098, 0.006]} />
                              <meshStandardMaterial color="#facc15" roughness={0.35} />
                            </mesh>
                          </group>
                        </>
                      ) : (
                        <>
                          {/* 3-pointed Mercedes-Benz chrome star emblem on primary right door leaf */}
                          <group position={[0.02, 0.85, wallT + 0.021]}>
                            <mesh rotation={[Math.PI / 2, 0, 0]}>
                              <cylinderGeometry args={[0.068, 0.072, 0.008, 24]} />
                              <meshStandardMaterial color="#1e2530" roughness={0.5} />
                            </mesh>
                            <mesh position={[0, 0, 0.005]}>
                              <torusGeometry args={[0.064, 0.007, 10, 28]} />
                              <meshStandardMaterial color="#e8eef5" metalness={0.92} roughness={0.14} />
                            </mesh>
                            {[0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].map((ang, si) => (
                              <mesh
                                key={si}
                                position={[Math.sin(ang) * 0.028, Math.cos(ang) * 0.028, 0.006]}
                                rotation={[0, 0, -ang]}
                              >
                                <boxGeometry args={[0.008, 0.058, 0.006]} />
                                <meshStandardMaterial color="#e8eef5" metalness={0.92} roughness={0.14} />
                              </mesh>
                            ))}
                          </group>

                          {/* Horizontal black Sprinter rear door pull handle + bezel */}
                          <group position={[0.17, 0.67, wallT + 0.02]}>
                            <mesh>
                              <boxGeometry args={[0.16, 0.048, 0.012]} />
                              <meshStandardMaterial color="#14181f" roughness={0.65} />
                            </mesh>
                            <mesh position={[0, 0, 0.014]}>
                              <boxGeometry args={[0.145, 0.032, 0.02]} />
                              <meshStandardMaterial color="#0f1319" roughness={0.42} metalness={0.25} />
                            </mesh>
                          </group>

                          {/* Interior rear-door release lever on upholstered waist rail between lower ply & window */}
                          <mesh position={[0.13, 0.91, -0.036]}>
                            <boxGeometry args={[0.1, 0.028, 0.016]} />
                            <meshStandardMaterial color="#111827" roughness={0.45} />
                          </mesh>
                        </>
                      )}
                    </>
                  )}

                  {/* Rear-door ladder + integrated spare wheel carrier on left-hand door leaf */}
                  {sign === -1 && (
                    <RearDoorLadderWheel
                      height={height}
                      wallT={wallT}
                      pin2AbsX={pin2AbsX}
                      hingeHeights={HingeHeights}
                      mode={rearLadderMode}
                    />
                  )}

                  {/* Upholstered upper window surround + upholstered rounded recessed lower insert */}
                  {showWallLining && (
                    <RearDoorInteriorTrim
                      sideSign={sign}
                      halfW={halfW}
                      height={height}
                      taper={taper}
                      wallT={wallT}
                      wallMaterial={wallMaterial}
                      mode={mode}
                    />
                  )}
                </group>
              </group>
            </group>
          </group>
        );
      })}
    </group>
  );
}
/**
 * Matte-black 5-spoke Sprinter wheel & chunky tire (matching photos #1, #2, #4)
 */
function Wheel({ position }: { position: [number, number, number] }) {
  return (
    <group position={position} rotation={[0, 0, Math.PI / 2]}>
      {/* Tire */}
      <mesh castShadow>
        <cylinderGeometry args={[0.37, 0.37, 0.24, 32]} />
        <meshStandardMaterial color="#181c22" roughness={0.92} metalness={0.04} />
      </mesh>
      {/* Matte black alloy rim dish */}
      <mesh>
        <cylinderGeometry args={[0.225, 0.225, 0.248, 24]} />
        <meshStandardMaterial color="#111419" roughness={0.45} metalness={0.5} />
      </mesh>
      {/* 5 matte-black spokes */}
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} rotation={[0, (i * Math.PI * 2) / 5, 0]}>
          <boxGeometry args={[0.048, 0.252, 0.39]} />
          <meshStandardMaterial color="#1e242d" roughness={0.38} metalness={0.55} />
        </mesh>
      ))}
      {/* Center hubcap */}
      <mesh>
        <cylinderGeometry args={[0.06, 0.06, 0.258, 16]} />
        <meshStandardMaterial color="#2c3440" roughness={0.35} metalness={0.65} />
      </mesh>
    </group>
  );
}

export function ESprinterShell() {
  const {
    driveSide,
    floorVariant,
    cabSeparation,
    cabCurtainsOpen,
    slidingDoorOpen,
    setSlidingDoorOpen,
    rearDoorAngle,
    setRearDoorAngle,
    shell,
    fanPosition,
    solarRackMode,
    windDeflectorsMode,
    solarPanelsMode,
    solarLayoutId,
    showWallLining,
    showCeilingLining,
    showInsulation,
    showFloor,
    subfloorThickness,
    floorMaterial,
    showLTrack,
    lTrackFinish,
    lTrackFloor,
    lTrackWalls,
    lTrackCeiling,
    plyFinish,
    wallMaterial,
    ceilingMaterial,
    components,
    itemModes,
  } = useVanStore();
  const ladderItem = components.find((c) => c.id === 'rear-ladder-wheel');
  const rearLadderMode: ShellVisibilityMode =
    !ladderItem || !ladderItem.visible
      ? 'hidden'
      : (itemModes['rear-ladder-wheel'] ?? 'solid');
  const plyTexture = useMarinePlyTexture();
  const specs = ESPRINTER_L2H2_SPECS[floorVariant];

  const L = mm(specs.cargoLength);
  const W = mm(specs.maxWidth);
  const halfW = W / 2;
  const roofW = mm(specs.roofWidth);
  const H = mm(specs.interiorHeight);
  const crownH = 0.035;
  const taper = (W - roofW) / 2;
  const wallT = mm(specs.wallThickness);

  const archDepth = mm((specs.maxWidth - specs.wheelArch.betweenWidth) / 2);
  const archLen = mm(specs.wheelArch.length);
  const archH = mm(specs.wheelArch.height);
  const archZ = mm(specs.wheelArch.centerFromBulkhead);

  const doorStart = mm(specs.slidingDoor.startFromBulkhead);
  const doorW = mm(specs.slidingDoor.width);
  const doorH = mm(specs.slidingDoor.height);

  const cabLen = mm(specs.cab.length);
  const cabFloorLength = getWindshieldProfile(cabLen, H).cowl - 0.03;

  // UK (RHD): driver right (+X), sliding door left/passenger (-X)
  const slidingDoorSide: 'left' | 'right' = driveSide === 'RHD' ? 'left' : 'right';
  const driverSign = driveSide === 'RHD' ? 1 : -1;
  const passengerSign = driveSide === 'RHD' ? -1 : 1;

  const wheelArchGeom = useMemo(
    () => createRoundedWheelArchGeometry(archDepth, archLen, archH),
    [archDepth, archLen, archH],
  );

  const archedRoofGeom = useMemo(
    () => createSprinterRoofGeometry(L, roofW, crownH, wallT),
    [L, roofW, crownH, wallT],
  );

  const { body: cabProfileGeom, pane, frit, door } = useMemo(
    () => createSeamlessCabGeometry(halfW, H, taper, crownH, wallT, cabLen),
    [halfW, H, taper, crownH, wallT, cabLen],
  );

  const rearDoorLeftGeom = useMemo(
    () => createRearDoorHalfGeometry(-1, halfW, H, taper, crownH, wallT),
    [halfW, H, taper, crownH, wallT],
  );
  const rearDoorRightGeom = useMemo(
    () => createRearDoorHalfGeometry(1, halfW, H, taper, crownH, wallT),
    [halfW, H, taper, crownH, wallT],
  );
  const rearWinLeft = useMemo(
    () => createRearDoorWindowGeometries(-1, halfW, H, taper, wallT),
    [halfW, H, taper, wallT],
  );
  const rearWinRight = useMemo(
    () => createRearDoorWindowGeometries(1, halfW, H, taper, wallT),
    [halfW, H, taper, wallT],
  );
  const bulkheadGeom = useMemo(
    () => createBulkheadGeometry(halfW, H, taper),
    [halfW, H, taper],
  );
  const frontBumperGeom = useMemo(() => createFrontBumperBarGeometry(W * 0.92), [W]);
  const rearBumperGeom = useMemo(
    () => createRearBumperGeometry(W + wallT * 2),
    [W, wallT],
  );
  const headlightLeftGeom = useMemo(() => createHeadlightGeometry(-1), []);
  const headlightRightGeom = useMemo(() => createHeadlightGeometry(1), []);
  const wingMirrorGeom = useMemo(() => createWingMirrorGeometry(), []);
  const tailLightGeom = useMemo(() => createTailLightGeometry(), []);
  const exteriorArchGeom = useMemo(
    () => createExteriorWheelArchGeometry(ARCH_RADIUS, 0.055),
    [],
  );

  const roofLayout = useMemo(
    () => computeRoofLayout(L, fanPosition, solarLayoutId),
    [L, fanPosition, solarLayoutId],
  );

  // Roof bows: keep clear of both Le Mans cut-outs (230–245 mm), with framing either side
  const fanHalf = 0.22;
  const roofBows = [0.35, 1.05, 1.75, 2.45, 3.1]
    .filter(
      (z) =>
        Math.abs(z - roofLayout.fanZFront) > fanHalf &&
        Math.abs(z - roofLayout.fanZRear) > fanHalf,
    )
    .concat([
      roofLayout.fanZFront - fanHalf,
      roofLayout.fanZFront + fanHalf,
      roofLayout.fanZRear - fanHalf,
      roofLayout.fanZRear + fanHalf,
    ])
    .filter((z) => z > 0.05 && z < L - 0.05)
    .sort((a, b) => a - b);

  return (
    <group name="esprinter-l2h2-shell">
      {/* Camper conversion floor build-up + factory sliding-door stepwell (replaces flat solid slab) */}
      <CargoFloor
        width={W}
        length={L}
        archDepth={archDepth}
        archLen={archLen}
        archZ={archZ}
        slidingDoorSide={slidingDoorSide}
        doorStart={doorStart}
        doorWidth={doorW}
        showFloor={showFloor}
        subfloorThickness={subfloorThickness}
        floorMaterial={floorMaterial}
      />

      {/* Modular Airline / L-Track System (floor, walls & ceiling) */}
      {showLTrack && (
        <LTrackSystem
          width={W}
          length={L}
          height={H}
          roofWidth={roofW}
          crownH={crownH}
          taper={taper}
          floorY={getFloorHeightM(showFloor, subfloorThickness, floorMaterial)}
          showWallLining={showWallLining}
          showCeilingLining={showCeilingLining}
          slidingDoorSide={slidingDoorSide}
          doorStart={doorStart}
          doorWidth={doorW}
          windows={[
            { z: LARGE_STAMP.z, y: 1.26, length: 0.98, height: 0.44 },
            SMALL_STAMP,
          ]}
          rearWindowSide="both"
          finish={lTrackFinish}
          showFloor={lTrackFloor}
          showWalls={lTrackWalls}
          showCeiling={lTrackCeiling}
        />
      )}

      {/* eSprinter Underbody EV Battery Pack Housing */}
      <mesh position={[0, -0.15, L * 0.42]} castShadow>
        <boxGeometry args={[W * 0.72, 0.16, L * 0.64]} />
        <meshStandardMaterial color="#181e27" roughness={0.78} metalness={0.28} />
      </mesh>

      {/* ROUNDED INTERIOR WHEEL ARCHES */}
      {([-1, 1] as const).map((sign) => (
        <mesh
          key={sign}
          geometry={wheelArchGeom}
          position={[sign * (halfW - archDepth / 2), 0, archZ]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color={BODY_PAINT} roughness={0.5} metalness={0.2} />
          <Edges threshold={28} color="#3b4b5c" />
        </mesh>
      ))}

      {/* Exterior plastic wheel-arch flares (front + rear) */}
      {([-1, 1] as const).map((sign) =>
        ([-FRONT_AXLE, archZ] as const).map((z, i) => (
          <mesh
            key={`${sign}-${i}`}
            geometry={exteriorArchGeom}
            position={[sign * (halfW + wallT + 0.012), WHEEL_Y, z]}
            scale={[sign < 0 ? -1 : 1, 1, 1]}
            castShadow
          >
            <meshStandardMaterial color={TRIM_DARK} roughness={0.78} metalness={0.12} />
          </mesh>
        )),
      )}

      {/* LEFT SIDE WALL */}
      <SideWall
        side="left"
        mode={shell.leftWall}
        hasSlidingDoor={slidingDoorSide === 'left'}
        slidingDoorOpen={slidingDoorOpen}
        onToggleSlidingDoor={() => setSlidingDoorOpen(!slidingDoorOpen)}
        length={L}
        halfWidth={halfW}
        height={H}
        taper={taper}
        thickness={wallT}
        doorStart={doorStart}
        doorWidth={doorW}
        doorHeight={doorH}
        archZ={archZ}
        showPlyLining={showWallLining}
        showInsulation={showInsulation}
        plyFinish={plyFinish}
        wallMaterial={wallMaterial}
        plyTexture={plyTexture}
        showRearCargoWindow={true}
      />

      {/* RIGHT SIDE WALL */}
      <SideWall
        side="right"
        mode={shell.rightWall}
        hasSlidingDoor={slidingDoorSide === 'right'}
        slidingDoorOpen={slidingDoorOpen}
        onToggleSlidingDoor={() => setSlidingDoorOpen(!slidingDoorOpen)}
        length={L}
        halfWidth={halfW}
        height={H}
        taper={taper}
        thickness={wallT}
        doorStart={doorStart}
        doorWidth={doorW}
        doorHeight={doorH}
        archZ={archZ}
        showPlyLining={showWallLining}
        showInsulation={showInsulation}
        plyFinish={plyFinish}
        wallMaterial={wallMaterial}
        plyTexture={plyTexture}
        showRearCargoWindow={true}
      />

      {/* ARCHED H2 HIGH ROOF */}
      {shell.roof !== 'hidden' && (
        <group>
          <mesh
            geometry={archedRoofGeom}
            position={[0, H, 0]}
            castShadow={shell.roof === 'solid'}
          >
            <meshStandardMaterial {...getMaterialProps(shell.roof, BODY_PAINT)} />
            <Edges
              threshold={32}
              color={shell.roof === 'xray' ? '#38bdf8' : '#3b4b5c'}
            />
          </mesh>
          {/* Roof transverse ribs (hidden behind the ceiling lining when Ceiling Lining is On) */}
          {!showCeilingLining &&
            roofBows.map((z, i) => (
              <mesh key={i} position={[0, H + 0.036, z]}>
                <boxGeometry args={[roofW - 0.12, 0.025, 0.04]} />
                <meshStandardMaterial {...getMaterialProps(shell.roof, '#3b4b5c')} />
              </mesh>
            ))}
          {/* Factory longitudinal roof C-track mounting channels */}
          {shell.roof === 'solid' &&
            ([-1, 1] as const).map((sign) => (
              <mesh
                key={sign}
                position={[sign * (roofW / 2 - 0.11), H + crownH * 0.72 + wallT + 0.004, L / 2]}
              >
                <boxGeometry args={[0.04, 0.012, L - 0.12]} />
                <meshStandardMaterial color="#181e27" roughness={0.5} metalness={0.5} />
              </mesh>
            ))}
          {/* Top-center rear reversing camera & 3rd brake light pod (Photo #3) */}
          {shell.roof === 'solid' && (
            <group position={[0, H + crownH + 0.055, L - 0.04]}>
              <mesh>
                <boxGeometry args={[0.18, 0.055, 0.12]} />
                <meshStandardMaterial color="#181c22" roughness={0.5} />
              </mesh>
              <mesh position={[0, -0.02, 0.06]}>
                <boxGeometry args={[0.24, 0.028, 0.015]} />
                <meshStandardMaterial
                  color="#dc2626"
                  emissive="#b91c1c"
                  emissiveIntensity={0.6}
                />
              </mesh>
            </group>
          )}
          <RoofEquipment
            layout={roofLayout}
            wallTopY={H}
            crownH={crownH}
            roofThickness={wallT}
            roofWidth={roofW}
            roofMode={shell.roof}
            solarRackMode={solarRackMode}
            windDeflectorsMode={windDeflectorsMode}
            solarPanelsMode={solarPanelsMode}
          />
          {/* Removable 6 mm ceiling lining panels + insulation */}
          {(showCeilingLining || showInsulation) && (
            <CeilingPlyLining
              length={L}
              roofWidth={roofW}
              ceilingY={H}
              crownH={crownH}
              fanZs={[roofLayout.fanZFront, roofLayout.fanZRear]}
              showPlyLining={showCeilingLining}
              showInsulation={showInsulation}
              finish={plyFinish}
              ceilingMaterial={ceilingMaterial}
              mode={shell.roof}
              texture={plyTexture}
            />
          )}
        </group>
      )}

      {/* REAR DOORS, TAIL LIGHTS, UK PLATE & STEP BUMPER */}
      <group position={[0, 0, L]}>
        {/* Contoured black rear step bumper */}
        <mesh
          geometry={rearBumperGeom}
          position={[0, -0.08, 0.02]}
          castShadow
        >
          <meshStandardMaterial color={TRIM_DARK} roughness={0.8} metalness={0.18} />
        </mesh>

        {/* Tall VS30 corner tail lights — red lens + clear reverse band */}
        {([-1, 1] as const).map((sign) => (
          <group
            key={sign}
            position={[sign * (halfW + wallT * 0.35), 0.58, wallT + 0.01]}
            rotation={[0, sign * -0.18, 0]}
          >
            <mesh position={[0, 0, 0.01]}>
              <boxGeometry args={[0.1, 0.68, 0.04]} />
              <meshStandardMaterial color={RUBBER_BLACK} roughness={0.75} />
            </mesh>
            <mesh geometry={tailLightGeom}>
              <meshStandardMaterial
                color="#b91c1c"
                emissive="#7f1d1d"
                emissiveIntensity={0.45}
                roughness={0.12}
                metalness={0.2}
                transparent
                opacity={0.92}
              />
            </mesh>
            <mesh position={[0.005, -0.02, 0.04]}>
              <boxGeometry args={[0.055, 0.12, 0.02]} />
              <meshStandardMaterial
                color="#f1f5f9"
                roughness={0.1}
                transparent
                opacity={0.85}
                depthWrite={false}
              />
            </mesh>
            <mesh position={[0.005, 0.18, 0.038]}>
              <boxGeometry args={[0.05, 0.1, 0.015]} />
              <meshStandardMaterial
                color="#dc2626"
                emissive="#991b1b"
                emissiveIntensity={0.55}
                roughness={0.15}
              />
            </mesh>
          </group>
        ))}

        {shell.rearDoors !== 'hidden' && (
          <RearBarnDoors
            halfW={halfW}
            roofW={roofW}
            height={H}
            taper={taper}
            wallT={wallT}
            mode={shell.rearDoors}
            rearDoorAngle={rearDoorAngle}
            onCycleAngle={() => setRearDoorAngle(NEXT_REAR_DOOR_ANGLE[rearDoorAngle])}
            rearDoorLeftGeom={rearDoorLeftGeom}
            rearDoorRightGeom={rearDoorRightGeom}
            rearWinLeft={rearWinLeft}
            rearWinRight={rearWinRight}
            showWallLining={showWallLining}
            wallMaterial={wallMaterial}
            rearLadderMode={rearLadderMode}
          />
        )}

        {/* Outer rear-quarter magnetic 270° door-stop retainer pucks on left & right walls */}
        {([-1, 1] as const).map((sign) => {
          const wallMode = sign < 0 ? shell.leftWall : shell.rightWall;
          if (wallMode !== 'solid') return null;
          const my = 0.92;
          const mx = sign * (halfW + wallT - wallInwardAt(my, H, taper) + 0.008);
          return (
            <mesh
              key={`mag-catch-${sign}`}
              position={[mx, my, -0.78]}
              rotation={[0, 0, Math.PI / 2]}
            >
              <cylinderGeometry args={[0.024, 0.026, 0.018, 16]} />
              <meshStandardMaterial color={RUBBER_BLACK} roughness={0.75} />
            </mesh>
          );
        })}
      </group>

      {/* Cab partition: open frame, solid bulkhead, curtains, or seamless one-piece ply divider + over-cab shelf */}
      {cabSeparation === 'bulkhead' ? (
        <mesh geometry={bulkheadGeom} position={[0, 0, -0.03]} receiveShadow>
          <meshStandardMaterial color="#cbd5e1" roughness={0.65} metalness={0.25} />
          <Edges threshold={25} color="#64748b" />
        </mesh>
      ) : cabSeparation === 'divider' ? (
        <CabDividerShelf halfW={halfW} height={H} taper={taper} />
      ) : (
        <group position={[0, 0, 0]}>
          {/* Lower B-pillar posts (below waist, safely inside straight lower walls) */}
          {([-1, 1] as const).map((sign) => (
            <mesh key={sign} position={[sign * (halfW - 0.045), H * 0.22, -0.03]}>
              <boxGeometry args={[0.07, H * 0.44, 0.05]} />
              <meshStandardMaterial color="#475569" roughness={0.7} metalness={0.2} />
            </mesh>
          ))}
          {/* Overhead cab header (narrower than roofW so it never pokes through) */}
          <mesh position={[0, H - 0.13, -0.03]}>
            <boxGeometry args={[roofW - 0.14, 0.22, 0.05]} />
            <meshStandardMaterial color="#475569" roughness={0.7} metalness={0.2} />
          </mesh>
          {cabSeparation === 'curtains' && (
            <CabCurtains halfW={halfW} height={H} taper={taper} open={cabCurtainsOpen} />
          )}
        </group>
      )}

      {/* SCULPTED SPRINTER VS30 FRONT CAB (Matching Photos #1, #2, #5) */}
      {shell.cab !== 'hidden' && (
        <group position={[0, 0, 0]}>
          {/* Main sculpted cab body */}
          <mesh
            geometry={cabProfileGeom}
            castShadow={shell.cab === 'solid'}
            receiveShadow={shell.cab === 'solid'}
          >
            <meshStandardMaterial {...getMaterialProps(shell.cab, BODY_PAINT)} />
            <Edges
              threshold={32}
              color={shell.cab === 'xray' ? '#38bdf8' : '#334155'}
            />
          </mesh>

          {/* Contoured matte charcoal front bumper + wrap-around lower wing aprons */}
          <mesh
            geometry={frontBumperGeom}
            position={[0, 0.04, -cabLen - 0.03]}
            castShadow={shell.cab === 'solid'}
          >
            <meshStandardMaterial
              {...getMaterialProps(shell.cab, TRIM_DARK)}
              roughness={0.78}
            />
          </mesh>
          {shell.cab === 'solid' &&
            ([-1, 1] as const).map((sign) => (
              <mesh
                key={`bumper-wing-${sign}`}
                position={[sign * (halfW * 0.83), 0.06, -cabLen * 0.91]}
                rotation={[0, sign * 0.24, 0]}
                castShadow
              >
                <boxGeometry args={[0.14, 0.28, 0.34]} />
                <meshStandardMaterial color={TRIM_DARK} roughness={0.8} />
              </mesh>
            ))}

          {/* Mercedes front grille & 3-slat emblem */}
          {shell.cab === 'solid' && (
            <group position={[0, 0.42, -cabLen * 0.96]} rotation={[0.16, 0, 0]}>
              <mesh>
                <boxGeometry args={[0.84, 0.25, 0.05]} />
                <meshStandardMaterial color={RUBBER_BLACK} roughness={0.55} metalness={0.35} />
              </mesh>
              {/* Fine panel gap around grille opening */}
              <mesh position={[0, 0, -0.014]}>
                <boxGeometry args={[0.8, 0.21, 0.008]} />
                <meshStandardMaterial color="#0a0c10" roughness={0.9} />
              </mesh>
              {[-0.065, 0, 0.065].map((sy, i) => (
                <mesh key={i} position={[0, sy, -0.024]}>
                  <boxGeometry args={[0.74, 0.016, 0.012]} />
                  <meshStandardMaterial color="#5b6573" metalness={0.75} roughness={0.28} />
                </mesh>
              ))}
              <mesh position={[0, 0, -0.032]}>
                <torusGeometry args={[0.072, 0.012, 10, 28]} />
                <meshStandardMaterial color="#e8eef5" metalness={0.92} roughness={0.12} />
              </mesh>
            </group>
          )}
          {/* B-pillar panel gaps (cab ↔ cargo) */}
          {shell.cab === 'solid' &&
            ([-1, 1] as const).map((sign) => (
              <mesh
                key={`bpillar-gap-${sign}`}
                position={[sign * (halfW + wallT * 0.5 - wallInwardAt(H * 0.45, H, taper)), H * 0.45, 0.008]}
              >
                <boxGeometry args={[0.008, H * 0.85, 0.006]} />
                <meshStandardMaterial color={RUBBER_BLACK} roughness={0.9} />
              </mesh>
            ))}

          {/* Swept VS30 headlights — flush below the bonnet corner (housing + reflector + lens) */}
          {shell.cab === 'solid' &&
            (
              [
                [-1, headlightLeftGeom],
                [1, headlightRightGeom],
              ] as const
            ).map(([sign, geom]) => (
              <group
                key={sign}
                position={[sign * 0.58, 0.48, -cabLen * 0.9]}
                rotation={[0.14, sign * 0.34, sign * 0.04]}
              >
                {/* Pocket / housing sunk behind the body face */}
                <mesh position={[0, 0, 0.028]}>
                  <boxGeometry args={[0.3, 0.17, 0.06]} />
                  <meshStandardMaterial color={RUBBER_BLACK} roughness={0.75} />
                </mesh>
                <mesh position={[sign * 0.015, 0, 0.018]}>
                  <sphereGeometry args={[0.048, 16, 12, 0, Math.PI]} />
                  <meshStandardMaterial color="#c0c8d4" metalness={0.85} roughness={0.2} />
                </mesh>
                <mesh geometry={geom}>
                  <meshStandardMaterial
                    color="#e8eef5"
                    emissive="#fef3c7"
                    emissiveIntensity={0.22}
                    roughness={0.06}
                    metalness={0.15}
                    transparent
                    opacity={0.55}
                    depthWrite={false}
                  />
                </mesh>
              </group>
            ))}

          <mesh name="windshield-border" geometry={frit}>
            <meshStandardMaterial {...getMaterialProps(shell.cab, '#10151a')} />
          </mesh>
          <mesh name="windshield-glass" geometry={pane} renderOrder={2}>
            {shell.cab === 'xray' ? (
              <meshStandardMaterial {...TINTED_GLASS} color="#7dd3fc" opacity={0.2} metalness={0.1} />
            ) : (
              <meshStandardMaterial {...TINTED_GLASS} opacity={0.38} color="#3d4f63" metalness={0.22} />
            )}
          </mesh>

          {/* Mirror the entire fitted assembly, including the mirror stem and housing. */}
          {([-1, 1] as const).map((sign) => (
              <group key={sign} scale={[sign, 1, 1]} name={`cab-door-${sign}`}>
                <mesh geometry={door.surround} castShadow={shell.cab === 'solid'} receiveShadow>
                  <meshStandardMaterial {...getMaterialProps(shell.cab, BODY_PAINT)} />
                </mesh>
                <mesh
                  geometry={door.skin}
                  castShadow={shell.cab === 'solid'}
                  receiveShadow={shell.cab === 'solid'}
                >
                  <meshStandardMaterial
                    {...getMaterialProps(shell.cab, DOOR_PAINT)}
                  />
                  <Edges
                    threshold={32}
                    color={shell.cab === 'xray' ? '#38bdf8' : '#334155'}
                  />
                </mesh>

                {/* Cab door glass always renders — cargo sides stay solid stampings. */}
                <mesh geometry={door.frame}>
                  <meshStandardMaterial
                    color={RUBBER_BLACK}
                    roughness={0.75}
                    transparent={shell.cab === 'xray'}
                    opacity={shell.cab === 'xray' ? 0.45 : 1}
                    depthWrite={shell.cab !== 'xray'}
                  />
                </mesh>
                <mesh geometry={door.glass} position={[0.008, 0, 0]}>
                  {shell.cab === 'xray' ? (
                    <meshStandardMaterial {...TINTED_GLASS} color="#7dd3fc" opacity={0.22} metalness={0.1} />
                  ) : (
                    <meshStandardMaterial {...TINTED_GLASS} opacity={0.35} metalness={0.2} color="#475569" />
                  )}
                </mesh>
                {/* Vertical Sprinter front quarter-window mullion bar behind mirror */}
                <mesh
                  position={door.quarterBar.pos}
                  rotation={[0, 0, door.quarterBar.tiltZ]}
                >
                  <boxGeometry args={[0.014, door.quarterBar.height, 0.022]} />
                  <meshStandardMaterial
                    color={RUBBER_BLACK}
                    roughness={0.75}
                    transparent={shell.cab === 'xray'}
                    opacity={shell.cab === 'xray' ? 0.45 : 1}
                  />
                </mesh>

                {shell.cab === 'solid' && (
                  <>
                    <mesh geometry={door.trim}>
                      <meshStandardMaterial color={TRIM_DARK} roughness={0.88} />
                    </mesh>
                    <mesh position={door.handle}>
                      <boxGeometry args={[0.02, 0.036, 0.13]} />
                      <meshStandardMaterial color="#111827" roughness={0.4} />
                    </mesh>

                    {/* Mirror on front of door at A-pillar / window corner */}
                    <group position={door.mirror}>
                      <mesh position={[0.07, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                        <cylinderGeometry args={[0.014, 0.014, 0.15, 10]} />
                        <meshStandardMaterial color={TRIM_DARK} roughness={0.6} />
                      </mesh>
                      <mesh geometry={wingMirrorGeom} position={[0.17, 0, 0.04]}>
                        <meshStandardMaterial
                          color="#1a2029"
                          roughness={0.42}
                          metalness={0.35}
                        />
                      </mesh>
                    </group>
                  </>
                )}
              </group>
          ))}

          {/* Amber fender repeater — ahead of the cab door seam above the front wheel arch (per photos) */}
          {shell.cab === 'solid' &&
            ([-1, 1] as const).map((sign) => (
              <mesh
                key={`repeater-${sign}`}
                position={[
                  sign * (halfW * 0.965 + wallT - 0.01),
                  0.47,
                  -1.49,
                ]}
              >
                <boxGeometry args={[0.014, 0.04, 0.09]} />
                <meshStandardMaterial
                  color="#f59e0b"
                  emissive="#d97706"
                  emissiveIntensity={0.6}
                />
              </mesh>
            ))}

          {/* The cargo floor starts at Z=0. Only the cab has a raised footwell. */}
          <group name="cab-interior" position={[0, CAB_FLOOR_Y, 0]}>
            <mesh name="cab-floor" position={[0, -CAB_FLOOR_Y / 2, -cabFloorLength / 2]} receiveShadow>
              <boxGeometry args={[W - 2 * wallT, CAB_FLOOR_Y, cabFloorLength]} />
              <meshStandardMaterial color="#273244" roughness={0.85} metalness={0.05} />
            </mesh>
            <CabDashboard
              driverSign={driverSign}
              halfWidth={halfW}
              cabDepth={cabFloorLength}
            />
            <CaptainsChair aisleSign={passengerSign} />
            <PassengerBench side={passengerSign} halfWidth={halfW} />
          </group>
        </group>
      )}

      {/* GROUNDED MATTE-BLACK 5-SPOKE WHEELS */}
      <Wheel position={[-halfW + 0.04, WHEEL_Y, -FRONT_AXLE]} />
      <Wheel position={[halfW - 0.04, WHEEL_Y, -FRONT_AXLE]} />
      <Wheel position={[-halfW + 0.04, WHEEL_Y, archZ]} />
      <Wheel position={[halfW - 0.04, WHEEL_Y, archZ]} />
    </group>
  );
}
