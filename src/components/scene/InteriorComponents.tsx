import { useMemo, useState } from 'react';
import { Edges, RoundedBox } from '@react-three/drei';
import { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { CamperComponent } from '../../data/starterComponents';
import { ESPRINTER_L2H2_SPECS, mm, wallInwardAt } from '../../data/vanSpecs';
import { useVanStore } from '../../store/useVanStore';
import { FrontLounge, LagunTable, PedestalTable, TwinLoungeBench } from './LoungeFurniture';
import {
  CUSHION_MATERIAL_META,
  KITCHEN_FINISH_META,
  PLY_FINISH_META,
  useMarinePlyTexture,
  useUpholsteryTexture,
  WORKTOP_FINISH_META,
} from './PlyLining';

interface ItemProps {
  item: CamperComponent;
  selected: boolean;
  hovered: boolean;
  plyTexture: THREE.CanvasTexture;
  onSelect: (e: ThreeEvent<MouseEvent>) => void;
  onHover: (hovered: boolean) => void;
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

const BUNGEE_R = 0.005;
const HOLE_R = 0.007;
/**
 * Inward depth of the U into the cabinet (100 mm).
 * Side/bottom lip thickness matches rack `panel` (shelf ply) — passed in, not hardcoded.
 */
const BAY_LIP_D = 0.1;
/** Inner bottom corner radius of the U cutout (clamped to lip size). */
const BAY_U_RADIUS = 0.014;

const rubberMat = { color: '#1e293b', roughness: 0.85 };

/**
 * Full-height inward U for one bay opening (sides + bottom rail).
 * `lip` = shelf ply thickness (same as bottom/back/end panels).
 * Extruded by BAY_LIP_D into the cabinet; inner bottom corners radiused.
 */
function createBayUOpeningGeometry(
  bayWidth: number,
  height: number,
  lip: number,
): THREE.BufferGeometry {
  const hw = bayWidth / 2;
  const depth = BAY_LIP_D;
  const r = Math.min(BAY_U_RADIUS, lip * 0.9);
  const s = new THREE.Shape();
  // Outer rectangle, open at the top of the inner U
  s.moveTo(-hw, 0);
  s.lineTo(hw, 0);
  s.lineTo(hw, height);
  s.lineTo(hw - lip, height);
  s.lineTo(hw - lip, lip + r);
  s.quadraticCurveTo(hw - lip, lip, hw - lip - r, lip);
  s.lineTo(-hw + lip + r, lip);
  s.quadraticCurveTo(-hw + lip, lip, -hw + lip, lip + r);
  s.lineTo(-hw + lip, height);
  s.lineTo(-hw, height);
  s.lineTo(-hw, 0);
  const geom = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: false,
    curveSegments: 8,
  });
  geom.translate(0, 0, -depth / 2);
  // Extrude (+Z) → world X; shape X → world Z
  geom.rotateY(-Math.PI / 2);
  return geom;
}

/** Toggle / knot tie-off at a cord end. */
function BungeeTieOff({ position }: { position: [number, number, number] }) {
  return (
    <group name="bungee-tie-off" position={position}>
      <mesh>
        <sphereGeometry args={[0.009, 10, 8]} />
        <meshStandardMaterial {...rubberMat} />
      </mesh>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.0035, 0.0035, 0.018, 8]} />
        <meshStandardMaterial {...rubberMat} />
      </mesh>
    </group>
  );
}

/**
 * Bungees pass through drilled holes in end uprights + dividers;
 * each bay run has tie-offs just outside both holes.
 */
function ThroughPlyBungees({
  bayLen,
  panel,
  cordYs,
  holeX,
  bayCentres,
  uprightZs,
}: {
  bayLen: number;
  panel: number;
  cordYs: number[];
  holeX: number;
  bayCentres: number[];
  /** Z centres of the four uprights (end, div, div, end) along the rack */
  uprightZs: number[];
}) {
  const cordLen = bayLen + panel * 0.85;
  return (
    <group name="through-ply-bungees">
      {/* Drill holes on each upright at each cord height */}
      {uprightZs.map((uz, ui) =>
        cordYs.map((y) => (
          <mesh
            key={`hole-${ui}-${y}`}
            position={[holeX, y, uz]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <cylinderGeometry args={[HOLE_R, HOLE_R, panel + 0.002, 12]} />
            <meshStandardMaterial color="#0f172a" roughness={0.9} />
          </mesh>
        )),
      )}
      {/* Per-bay cord runs through bordering uprights + end tie-offs */}
      {bayCentres.map((cz, bi) => {
        const z0 = uprightZs[bi];
        const z1 = uprightZs[bi + 1];
        return cordYs.map((y) => (
          <group key={`run-${bi}-${y}`}>
            <mesh position={[holeX, y, cz]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[BUNGEE_R, BUNGEE_R, cordLen, 10]} />
              <meshStandardMaterial {...rubberMat} />
            </mesh>
            <BungeeTieOff position={[holeX, y, z0 - panel / 2 - 0.01]} />
            <BungeeTieOff position={[holeX, y, z1 + panel / 2 + 0.01]} />
          </group>
        ));
      })}
    </group>
  );
}

/**
 * Full-height U cutout at a bay opening — extruded into the cabinet
 * (not into the aisle). Side lips + bottom rail, radiused inner corners.
 */
function BayUOpening({
  bayWidth,
  height,
  lip,
  inwardSign,
  frontX,
  bayZ,
  material,
}: {
  bayWidth: number;
  height: number;
  /** Must match rack shelf ply (`panel`). */
  lip: number;
  inwardSign: number;
  frontX: number;
  bayZ: number;
  material: Record<string, unknown>;
}) {
  const geom = useMemo(
    () => createBayUOpeningGeometry(bayWidth, height, lip),
    [bayWidth, height, lip],
  );
  // Centre of the 100 mm depth sits just inside the front face; scale flips so
  // extrusion points into the rack (−aisle).
  return (
    <mesh
      name="bay-u-opening"
      geometry={geom}
      position={[frontX - inwardSign * (BAY_LIP_D / 2), -height / 2, bayZ]}
      scale={[-inwardSign, 1, 1]}
      castShadow
      receiveShadow
    >
      <meshStandardMaterial {...material} />
    </mesh>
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

function ComponentMesh({ item, selected, hovered, plyTexture, onSelect, onHover }: ItemProps) {
  const w = mm(item.dimensions.width);
  const d = mm(item.dimensions.depth);
  const h = mm(item.dimensions.height);

  // Position: x = center, y = bottom off floor, z = front edge from bulkhead
  const cx = mm(item.position.x);
  const cy = mm(item.position.y) + h / 2;
  const cz = mm(item.position.z) + d / 2;
  // Direction facing the central aisle (+1 when item is on left -X, -1 when on right +X)
  const inwardSign = cx < 0 ? 1 : -1;
  const bedExpanded = useVanStore((s) => s.bedExpanded);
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
  const cushionMeta = CUSHION_MATERIAL_META[cushionMaterial];
  const fabricTex = useUpholsteryTexture();
  const sofaCushionsMode = useVanStore((s) => s.sofaCushionsMode);
  const sofaBoxesMode = useVanStore((s) => s.sofaBoxesMode);
  const rearPod =
    layoutPreset === 'front-lounge' &&
    (item.visualType === 'galley' ||
      item.visualType === 'storagePod' ||
      item.visualType === 'fridgeUnit' ||
      item.visualType === 'wetRoom');
  const arch = ESPRINTER_L2H2_SPECS.FWD_LOW.wheelArch;
  // The shell bevel adds 20 mm to both the height and inward depth of the arch.
  const plinthHeight = rearPod ? mm(arch.height + 30) : 0;
  const plinthWidth = Math.min(w - 0.02, mm(arch.betweenWidth) / 2 - Math.abs(cx) + w / 2 - 0.04);

  const floorVariant = useVanStore((s) => s.floorVariant);
  const specs = ESPRINTER_L2H2_SPECS[floorVariant];
  const wallTaper = mm(specs.maxWidth - specs.roofWidth) / 2;
  const upperWallLean = useMemo(() => {
    if (item.visualType !== 'overheadCabinet' && item.visualType !== 'bungeeRack') return 0;
    const yBot = mm(item.position.y);
    const yTop = yBot + mm(item.dimensions.height);
    const H = mm(specs.interiorHeight);
    return Math.max(0, wallInwardAt(yTop, H, wallTaper) - wallInwardAt(yBot, H, wallTaper));
  }, [item.visualType, item.position.y, item.dimensions.height, specs.interiorHeight, wallTaper]);
  const taperedCarcassGeom = useMemo(
    () =>
      item.visualType === 'overheadCabinet'
        ? createTaperedCabinetGeometry(mm(item.dimensions.width), mm(item.dimensions.height), upperWallLean, mm(item.dimensions.depth), inwardSign)
        : null,
    [item.visualType, item.dimensions.width, item.dimensions.height, item.dimensions.depth, upperWallLean, inwardSign],
  );
  const taperedSideGeom = useMemo(
    () =>
      item.visualType === 'bungeeRack'
        ? createTaperedCabinetGeometry(mm(item.dimensions.width), mm(item.dimensions.height) - 0.018, upperWallLean, 0.018, inwardSign)
        : null,
    [item.visualType, item.dimensions.width, item.dimensions.height, upperWallLean, inwardSign],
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

      {(item.visualType === 'galley' || item.visualType === 'storagePod') && (
        <>
          {/* Rear pods step in below the wheel-arch crown. */}
          {rearPod && (
            <mesh position={[inwardSign * ((w - plinthWidth) / 2 - 0.01), (plinthHeight - h) / 2, 0]}>
              <boxGeometry args={[plinthWidth, plinthHeight, d - 0.01]} />
              <meshStandardMaterial {...kitchenMat} />
            </mesh>
          )}
          <mesh position={[0, plinthHeight / 2 - 0.02, 0]} castShadow receiveShadow>
            <boxGeometry args={[w - 0.02, h - plinthHeight - 0.04, d - 0.01]} />
            <meshStandardMaterial {...kitchenMat} />
            <Edges color={edgeColor} threshold={20} />
          </mesh>
          {/* Butcher-block oak / laminate countertop */}
          <mesh position={[0, h / 2 - 0.02, 0]} castShadow={!itemXray} receiveShadow={!itemXray}>
            <boxGeometry args={[w, 0.04, d]} />
            <meshStandardMaterial {...worktopMat} />
            <Edges color={itemXray ? '#38bdf8' : edgeColor} threshold={20} />
          </mesh>
          {[-0.25, 0.05, 0.32].map((offset) => (
            <mesh key={offset} position={[inwardSign * (w / 2 - 0.003), 0.15, item.visualType === 'storagePod' ? offset * d / 0.88 : offset]}>
              <boxGeometry args={[0.015, 0.02, 0.14]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.7} roughness={0.3} />
            </mesh>
          ))}
        </>
      )}

      {item.visualType === 'galley' && (
        <>
          {/* Recessed stainless steel sink */}
          <mesh position={[-inwardSign * 0.02, h / 2 + 0.004, -d * 0.24]}>
            <boxGeometry args={[0.34, 0.012, 0.38]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.3} metalness={0.8} />
          </mesh>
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
          {/* Continuous worktop matching the galley */}
          <mesh position={[0, h / 2 - 0.02, 0]} castShadow={!itemXray} receiveShadow={!itemXray}>
            <boxGeometry args={[w, 0.04, d]} />
            <meshStandardMaterial {...worktopMat} />
            <Edges color={itemXray ? '#38bdf8' : edgeColor} threshold={20} />
          </mesh>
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
          {[-d * 0.26, d * 0.26].map((lz) => (
            <mesh key={lz} position={[inwardSign * (w / 2 + 0.006), -h * 0.26, lz]}>
              <boxGeometry args={[0.012, 0.025, 0.09]} />
              <meshStandardMaterial color="#64748b" metalness={0.6} roughness={0.3} />
            </mesh>
          ))}
        </>
      )}

      {item.visualType === 'bungeeRack' && taperedSideGeom && (() => {
        // Three equal bays, full-depth tapered dividers matching the angled van wall,
        // through-ply bungees, full-height inward U openings (sides + bottom, radiused corners).
        const bayLen = (d - 4 * panel) / 3;
        const cordYs = [-h * 0.12, h * 0.05, h * 0.22];
        const frontX = inwardSign * (w / 2 - panel / 2);
        const holeX = inwardSign * (w / 2 - w * 0.28);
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
        const uprightZs = [
          -(d / 2 - panel / 2),
          dividerZ[0],
          dividerZ[1],
          d / 2 - panel / 2,
        ];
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
            {/* Full-height inward U per bay (30 mm sides + bottom, radiused corners) */}
            {bayCentres.map((z) => (
              <BayUOpening
                key={z}
                bayWidth={bayLen}
                height={h}
                lip={panel}
                inwardSign={inwardSign}
                frontX={frontX}
                bayZ={z}
                material={shellMat}
              />
            ))}
            {/* Through-ply bungees with end tie-offs */}
            <ThroughPlyBungees
              bayLen={bayLen}
              panel={panel}
              cordYs={cordYs}
              holeX={holeX}
              bayCentres={bayCentres}
              uprightZs={uprightZs}
            />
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
        const trayH = Math.max(plinthHeight, 0.05);
        const trayY = -h / 2 + trayH / 2;
        const rodY = h / 2 - 0.08;
        const curtainH = h - trayH - 0.16;
        const curtainTop = -h / 2 + trayH + curtainH / 2;
        /*
          Face map (left-rear cubicle, local space):
            −X / −inward  = van outer wall     → SOLID
            −Z            = toward L-sofa/cab  → SOLID
            +X / +inward  = toward kitchen     → OPEN + curtain
            +Z            = toward rear doors  → OPEN + curtain
        */
        const kitchenX = inwardSign * (w / 2 - 0.02);
        const wallX = -inwardSign * (w / 2 - 0.015);
        const sofaZ = -d / 2 + 0.015;
        const rearDoorZ = d / 2 - 0.02;
        const chrome = { color: '#94a3b8', metalness: 0.85, roughness: 0.25 };
        const fabric = {
          color: '#94a3b8',
          roughness: 0.85,
          transparent: true,
          opacity: 0.55,
          depthWrite: false,
        };
        const wallMat = {
          color: '#f8fafc',
          roughness: 0.5,
          emissive,
          emissiveIntensity,
        };
        return (
          <group name="wet-room-kitchen-rear-open">
            <RoundedBox
              position={[0, trayY, 0]}
              args={[w - 0.04, trayH, d - 0.04]}
              radius={0.06}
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

            {/* Curtain rail — kitchen face (along Z) + rear-door face (along X) */}
            <mesh position={[kitchenX, rodY, 0.04]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.01, 0.01, d - 0.12, 10]} />
              <meshStandardMaterial {...chrome} />
            </mesh>
            <mesh position={[0.04 * inwardSign, rodY, rearDoorZ]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.01, 0.01, w - 0.12, 10]} />
              <meshStandardMaterial {...chrome} />
            </mesh>
            {/* Corner post at kitchen × rear-door open corner */}
            <mesh
              position={[
                kitchenX,
                (rodY + trayY + trayH / 2) / 2,
                rearDoorZ,
              ]}
            >
              <cylinderGeometry args={[0.012, 0.012, rodY - (trayY + trayH / 2), 10]} />
              <meshStandardMaterial {...chrome} />
            </mesh>

            {/* Curtains — kitchen-facing open side only */}
            {Array.from({ length: 7 }).map((_, i) => {
              const t = (i + 0.5) / 7;
              // Keep clear of the solid sofa wall at −Z
              const z = sofaZ + 0.08 + t * (d - 0.2);
              const wave = Math.sin(i * 1.1) * 0.012;
              return (
                <mesh
                  key={`kitchen-curtain-${i}`}
                  position={[kitchenX - inwardSign * (0.02 + wave), curtainTop, z]}
                >
                  <boxGeometry args={[0.012, curtainH, (d - 0.2) / 7 - 0.008]} />
                  <meshStandardMaterial {...fabric} />
                </mesh>
              );
            })}
            {/* Curtains — rear-door open side only */}
            {Array.from({ length: 7 }).map((_, i) => {
              const t = (i + 0.5) / 7;
              // Keep clear of the solid van wall at −inward
              const x = wallX + inwardSign * (0.08 + t * (w - 0.2));
              const wave = Math.sin(i * 1.1) * 0.012;
              return (
                <mesh
                  key={`rear-curtain-${i}`}
                  position={[x, curtainTop, rearDoorZ - 0.02 - wave]}
                >
                  <boxGeometry args={[(w - 0.2) / 7 - 0.008, curtainH, 0.012]} />
                  <meshStandardMaterial {...fabric} />
                </mesh>
              );
            })}

            {/* Toilet in solid corner (van wall × sofa wall) */}
            <mesh position={[-inwardSign * 0.2, -h / 2 + trayH + 0.22, -d * 0.22]}>
              <boxGeometry args={[0.38, 0.42, 0.42]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.4} />
            </mesh>
            <mesh position={[-inwardSign * 0.2, -h / 2 + trayH + 0.44, -d * 0.22]}>
              <cylinderGeometry args={[0.15, 0.16, 0.06, 20]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.35} />
            </mesh>

            {/* Shower on van-wall solid face */}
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
              mountX={driveSide === 'RHD' ? 0.223 : -0.223}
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
    </group>
  );
}

export function InteriorComponents() {
  const { components, selectedComponentId, selectComponent } = useVanStore();
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const plyTexture = useMarinePlyTexture();

  return (
    <group name="camper-interior-components">
      {components
        .filter((item) => item.visible)
        .map((item) => (
          <ComponentMesh
            key={item.id}
            item={item}
            selected={selectedComponentId === item.id}
            hovered={hoveredId === item.id}
            plyTexture={plyTexture}
            onSelect={() => selectComponent(item.id)}
            onHover={(isHovered) =>
              setHoveredId(isHovered ? item.id : hoveredId === item.id ? null : hoveredId)
            }
          />
        ))}
    </group>
  );
}
