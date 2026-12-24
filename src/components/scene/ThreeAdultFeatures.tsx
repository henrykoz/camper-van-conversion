import { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Edges, RoundedBox } from '@react-three/drei';
import { ESPRINTER_L2H2_SPECS, mm, wallInwardAt } from '../../data/vanSpecs';
import { useVanStore } from '../../store/useVanStore';
import { WORKTOP_FINISH_META } from './PlyLining';

/**
 * Telescopic under-hob pull-out prep board for Long Twin.
 * Slides cleanly out of the rear half of kitchen-galley — zero brackets,
 * completely clear of the LIKEEM 59L fridge door and the recessed sink basin.
 */
function SlideOutPrepBoard({
  gx,
  gw,
  gh,
  hobZ,
  inwardSign,
  open,
  plyTexture,
  worktopColor,
  worktopRoughness,
  worktopTextured,
}: {
  gx: number;
  gw: number;
  gh: number;
  hobZ: number;
  inwardSign: 1 | -1;
  open: boolean;
  plyTexture: THREE.CanvasTexture;
  worktopColor: string;
  worktopRoughness: number;
  worktopTextured: boolean;
}) {
  const slideRef = useRef<THREE.Group>(null);
  const boardDepthX = 0.38;
  const boardLenZ = 0.4;
  const boardThick = 0.026;
  const boardY = gh - 0.095; // 785 mm — clears shallow induction hob & sits above lower cabinet doors
  const slideTravel = 0.34;
  const flushX = gx + inwardSign * (gw / 2 - boardDepthX / 2 - 0.008);
  const targetX = open ? flushX + inwardSign * slideTravel : flushX;

  useFrame((_, delta) => {
    if (!slideRef.current) return;
    slideRef.current.position.x = THREE.MathUtils.lerp(
      slideRef.current.position.x,
      targetX,
      Math.min(1, delta * 9),
    );
  });

  return (
    <group name="galley-slide-out-prep-board">
      {/* Fixed side telescopic runner outer channels anchored inside the galley carcass */}
      {([-1, 1] as const).map((sz) => (
        <mesh
          key={`outer-rail-${sz}`}
          position={[
            gx + inwardSign * 0.04,
            boardY,
            hobZ + sz * (boardLenZ / 2 + 0.008),
          ]}
        >
          <boxGeometry args={[0.38, 0.016, 0.01]} />
          <meshStandardMaterial color="#475569" metalness={0.78} roughness={0.35} />
        </mesh>
      ))}

      {/* Sliding butcher-block prep board + inner drawer runners + pull handle */}
      <group ref={slideRef} position={[targetX, boardY, hobZ]}>
        <RoundedBox
          args={[boardDepthX, boardThick, boardLenZ]}
          radius={0.005}
          smoothness={3}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial
            map={worktopTextured ? plyTexture : undefined}
            color={worktopColor}
            roughness={worktopRoughness}
          />
          <Edges color="#475569" threshold={25} />
        </RoundedBox>
        {/* Inner stainless telescopic runner rails moving with the board */}
        {([-1, 1] as const).map((sz) => (
          <mesh
            key={`inner-rail-${sz}`}
            position={[0, 0, sz * (boardLenZ / 2 + 0.004)]}
          >
            <boxGeometry args={[boardDepthX - 0.02, 0.012, 0.008]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.25} />
          </mesh>
        ))}
        {/* Slim brushed-steel pull handle on the aisle-facing front edge */}
        <mesh position={[inwardSign * (boardDepthX / 2 + 0.012), 0, 0]}>
          <boxGeometry args={[0.012, 0.014, 0.14]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.25} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Additional 3-adult livability & ergonomic features rendered inside the
 * floorY-shifted interior components group:
 * 1. Under-hob telescopic slide-out prep board (Long Twin) or flip-up galley extension (other layouts)
 * 2. Flush drop-in sink cover / cutting board
 * 3. Removable front cab swivel table (Zone 1 coffee/work spot)
 * 4. Rear-door outdoor shower wand, telescopic curtain bar, privacy curtain & duckboard mat
 * 5. Lower bedside reading lights, USB-C ports & stash pockets (linked to wall visibility)
 */
export function ThreeAdultFeatures({
  floorY,
  plyTexture,
}: {
  floorY: number;
  plyTexture: THREE.CanvasTexture;
}) {
  const {
    layoutPreset,
    driveSide,
    floorVariant,
    showWallLining,
    shell,
    components,
    worktopFinish,
    tableFinish,
    galleyExtensionOpen,
    sinkCoverOn,
    showCabTable,
    rearShowerOpen,
    lightsSofas,
  } = useVanStore();

  const specs = ESPRINTER_L2H2_SPECS[floorVariant];
  const W = mm(specs.maxWidth);
  const halfW = W / 2;
  const H = mm(specs.interiorHeight);
  const roofW = mm(specs.roofWidth);
  const taper = (W - roofW) / 2;
  const wallInset = showWallLining ? 0.056 : 0.044;

  const worktopMeta = WORKTOP_FINISH_META[worktopFinish];
  const tableMeta = WORKTOP_FINISH_META[tableFinish];

  const galley = components.find((c) => c.visible && c.visualType === 'galley');

  const galleySideSign: 1 | -1 = galley
    ? galley.position.x < 0
      ? -1
      : 1
    : driveSide === 'RHD'
      ? 1
      : -1;

  // Bedside lamp material
  const lampMat = {
    color: lightsSofas ? '#ffe0a3' : '#475569',
    emissive: lightsSofas ? '#ffb84d' : '#000000',
    emissiveIntensity: lightsSofas ? 1.5 : 0,
    roughness: 0.25,
  };

  return (
    <group name="three-adult-features">
      {/* 1. Under-hob Slide-Out Prep Board (Long Twin / Front L-Lounge) or Flip-up Galley End Extension (Transverse) */}
      {(() => {
        if (
          (layoutPreset === 'lengthwise-twin' || layoutPreset === 'front-lounge') &&
          galley
        ) {
          const gw = mm(galley.dimensions.width);
          const gd = mm(galley.dimensions.depth);
          const gh = mm(galley.position.y + galley.dimensions.height);
          const gx = mm(galley.position.x);
          const gz = mm(galley.position.z) + gd / 2;
          const inwardSign: 1 | -1 = gx < 0 ? 1 : -1;
          const hobZ = gz + gd * 0.22;

          return (
            <SlideOutPrepBoard
              gx={gx}
              gw={gw}
              gh={gh}
              hobZ={hobZ}
              inwardSign={inwardSign}
              open={galleyExtensionOpen}
              plyTexture={plyTexture}
              worktopColor={worktopMeta.color}
              worktopRoughness={worktopMeta.roughness}
              worktopTextured={worktopMeta.textured}
            />
          );
        }

        if (galley && layoutPreset === 'transverse') {
          const gw = mm(galley.dimensions.width);
          const gh = mm(galley.dimensions.height);
          const gx = mm(galley.position.x);
          const frontZ = mm(galley.position.z);
          const leafReach = 0.32;
          const leafW = Math.max(0.32, gw - 0.04);
          const leafT = 0.028;

          return (
            <group name="galley-flip-extension-end" position={[gx, gh - leafT / 2, frontZ]}>
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.008, 0.008, leafW, 10]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.25} />
              </mesh>
              {galleyExtensionOpen ? (
                <>
                  <RoundedBox
                    position={[0, 0, -(leafReach / 2 + 0.004)]}
                    args={[leafW, leafT, leafReach]}
                    radius={0.006}
                    smoothness={3}
                    castShadow
                    receiveShadow
                  >
                    <meshStandardMaterial
                      map={worktopMeta.textured ? plyTexture : undefined}
                      color={worktopMeta.color}
                      roughness={worktopMeta.roughness}
                    />
                  </RoundedBox>
                  {[-leafW * 0.32, leafW * 0.32].map((dx) => (
                    <mesh
                      key={`end-brkt-${dx}`}
                      position={[dx, -0.09, -0.12]}
                      rotation={[0.65, 0, 0]}
                      castShadow
                    >
                      <boxGeometry args={[0.018, 0.22, 0.014]} />
                      <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.3} />
                    </mesh>
                  ))}
                </>
              ) : (
                <RoundedBox
                  position={[0, -leafReach / 2 - 0.01, -(leafT / 2 + 0.006)]}
                  args={[leafW, leafReach, leafT]}
                  radius={0.006}
                  smoothness={3}
                  castShadow
                  receiveShadow
                >
                  <meshStandardMaterial
                    map={worktopMeta.textured ? plyTexture : undefined}
                    color={worktopMeta.color}
                    roughness={worktopMeta.roughness}
                  />
                </RoundedBox>
              )}
            </group>
          );
        }

        return null;
      })()}

      {/* 1b. Flush Drop-In Sink Cover / Cutting Board */}
      {sinkCoverOn && galley && (() => {
        const gd = mm(galley.dimensions.depth);
        const gh = mm(galley.position.y + galley.dimensions.height);
        const gx = mm(galley.position.x);
        const gz = mm(galley.position.z) + gd / 2;
        const inwardSign: 1 | -1 = gx < 0 ? 1 : -1;
        const sinkX = gx - inwardSign * 0.02;
        const sinkZ = gz - gd * 0.24;
        const boardW = 0.315;
        const boardD = 0.355;

        return (
          <group name="galley-sink-cover-board" position={[sinkX, gh, sinkZ]}>
            {/* Top butcher-block slab resting flush on the stainless sink lip */}
            <RoundedBox
              position={[0, 0.009, 0]}
              args={[boardW, 0.018, boardD]}
              radius={0.005}
              smoothness={3}
              castShadow
              receiveShadow
            >
              <meshStandardMaterial
                map={worktopMeta.textured ? plyTexture : undefined}
                color={worktopMeta.color}
                roughness={worktopMeta.roughness}
              />
            </RoundedBox>
            {/* Lower inner locator step nesting inside the 295 × 335 mm sink cutout */}
            <mesh position={[0, -0.007, 0]}>
              <boxGeometry args={[0.289, 0.014, 0.329]} />
              <meshStandardMaterial
                map={worktopMeta.textured ? plyTexture : undefined}
                color={worktopMeta.color}
                roughness={0.72}
              />
            </mesh>
            {/* Subtle perimeter juice-groove accent */}
            {([-1, 1] as const).map((s) => (
              <mesh key={`groove-x-${s}`} position={[s * (boardW / 2 - 0.02), 0.0183, 0]}>
                <boxGeometry args={[0.004, 0.001, boardD - 0.04]} />
                <meshStandardMaterial color="#5c3e1f" roughness={0.85} />
              </mesh>
            ))}
            {([-1, 1] as const).map((s) => (
              <mesh key={`groove-z-${s}`} position={[0, 0.0183, s * (boardD / 2 - 0.02)]}>
                <boxGeometry args={[boardW - 0.04, 0.001, 0.004]} />
                <meshStandardMaterial color="#5c3e1f" roughness={0.85} />
              </mesh>
            ))}
            {/* Routed finger-lift slot near the aisle edge */}
            <mesh position={[inwardSign * 0.115, 0.0185, 0]}>
              <boxGeometry args={[0.016, 0.002, 0.075]} />
              <meshStandardMaterial color="#271c12" roughness={0.9} />
            </mesh>
          </group>
        );
      })()}

      {/* 2. Removable Front Cab Swivel Table (Zone 1 coffee/work spot) */}
      {showCabTable && (
        <group name="cab-swivel-table">
          {/* Floor socket */}
          <mesh position={[0, 0.005, 0.02]}>
            <cylinderGeometry args={[0.068, 0.068, 0.01, 24]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.3} metalness={0.85} />
          </mesh>
          {/* Vertical pedestal leg */}
          <mesh position={[0, 0.34, 0.02]} castShadow>
            <cylinderGeometry args={[0.026, 0.026, 0.68, 18]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.28} metalness={0.82} />
          </mesh>
          {/* Forward-offset swing arm into cab between swiveled driver seat & passenger bench */}
          <mesh position={[0, 0.67, -0.04]} castShadow>
            <boxGeometry args={[0.045, 0.032, 0.16]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.3} metalness={0.82} />
          </mesh>
          {/* Rounded oak/laminate tabletop */}
          <RoundedBox
            position={[0, 0.7, -0.1]}
            args={[0.62, 0.024, 0.38]}
            radius={0.014}
            smoothness={4}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              map={tableMeta.textured ? plyTexture : undefined}
              color={tableMeta.color}
              roughness={tableMeta.roughness}
            />
          </RoundedBox>
        </group>
      )}

      {/* 3. Rear-Door Outdoor Shower & Privacy Curtain (Long Twin / Transverse) */}
      {rearShowerOpen && layoutPreset !== 'front-lounge' && (
        <group name="rear-door-outdoor-shower">
          {/* Hot/cold chrome mixer & pull-out wand on rear end of water-side bench */}
          <group position={[galleySideSign * 0.44, 0.44, 3.31]}>
            <mesh castShadow>
              <boxGeometry args={[0.12, 0.09, 0.04]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.22} />
            </mesh>
            <mesh position={[0, 0.015, 0.035]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.018, 0.014, 0.05, 14]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.25} />
            </mesh>
            {/* Hanging flexible shower hose */}
            <mesh position={[0.04, -0.12, 0.035]}>
              <cylinderGeometry args={[0.008, 0.008, 0.24, 10]} />
              <meshStandardMaterial color="#64748b" metalness={0.75} roughness={0.35} />
            </mesh>
          </group>

          {/* Telescopic black aluminium shower curtain rod between open 90° rear doors */}
          <mesh position={[0, 1.78, 4.08]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.012, 0.012, 1.54, 16]} />
            <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.35} />
          </mesh>
          {/* Side tie-in rails attaching rod to open rear door tops */}
          {([-0.76, 0.76] as const).map((rx) => (
            <mesh
              key={`shower-arm-${rx}`}
              position={[rx, 1.78, 3.73]}
              rotation={[Math.PI / 2, 0, 0]}
              castShadow
            >
              <cylinderGeometry args={[0.01, 0.01, 0.7, 12]} />
              <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.35} />
            </mesh>
          ))}

          {/* Waterproof charcoal privacy curtain wrapping around the rear bay */}
          <mesh position={[0, 1.005, 4.08]} castShadow>
            <boxGeometry args={[1.52, 1.51, 0.012]} />
            <meshStandardMaterial
              color="#334155"
              roughness={0.88}
              transparent
              opacity={0.76}
              side={THREE.DoubleSide}
            />
          </mesh>
          {([-0.76, 0.76] as const).map((cx) => (
            <mesh key={`shower-side-${cx}`} position={[cx, 1.005, 3.75]} castShadow>
              <boxGeometry args={[0.012, 1.51, 0.66]} />
              <meshStandardMaterial
                color="#334155"
                roughness={0.88}
                transparent
                opacity={0.62}
                side={THREE.DoubleSide}
              />
            </mesh>
          ))}

          {/* Folding slatted teak/bamboo outdoor shower duckboard mat on ground */}
          <group position={[0, -0.68 - floorY + 0.014, 3.75]}>
            {Array.from({ length: 7 }).map((_, i) => (
              <mesh key={`slat-${i}`} position={[0, 0, -0.24 + i * 0.08]} castShadow receiveShadow>
                <boxGeometry args={[0.72, 0.024, 0.062]} />
                <meshStandardMaterial color="#a47544" roughness={0.72} />
                <Edges color="#5c3e1f" threshold={25} />
              </mesh>
            ))}
          </group>
        </group>
      )}

      {/* 4. Personal Lower Bedside Reading Lights, USB-C Ports & Stash Pockets (tied to wall visibility) */}
      {(layoutPreset === 'lengthwise-twin' || layoutPreset === 'front-lounge') &&
        ([-1, 1] as const).map((side) => {
          // Skip the sliding-door wall in Front L-Lounge so no pocket floats in the door opening
          if (layoutPreset === 'front-lounge' && side !== (driveSide === 'RHD' ? 1 : -1)) {
            return null;
          }
          const wallMode = side < 0 ? shell.leftWall : shell.rightWall;
          if (wallMode === 'hidden') return null;
          const xray = wallMode === 'xray';
          const xrayMat = xray
            ? { transparent: true, opacity: 0.22, depthWrite: false }
            : {};

          const nookY = 0.78;
          const nookZ = layoutPreset === 'lengthwise-twin' ? 3.12 : 0.26;
          const wallX = side * (halfW - wallInwardAt(nookY + floorY, H, taper) - wallInset - 0.012);
          return (
            <group
              key={`lower-nook-${side}`}
              name={`lower-bedside-nook-${side}`}
              position={[wallX, nookY, nookZ]}
            >
              <mesh castShadow={!xray}>
                <boxGeometry args={[0.022, 0.11, 0.2]} />
                <meshStandardMaterial color="#1e293b" roughness={0.68} metalness={0.18} {...xrayMat} />
              </mesh>
              <mesh position={[-side * 0.016, -0.024, 0]}>
                <boxGeometry args={[0.008, 0.058, 0.18]} />
                <meshStandardMaterial color="#334155" roughness={0.75} {...xrayMat} />
              </mesh>
              {/* USB-C port indicator */}
              <mesh position={[-side * 0.013, 0.028, -0.05]}>
                <boxGeometry args={[0.004, 0.014, 0.02]} />
                <meshStandardMaterial
                  color="#38bdf8"
                  emissive="#0ea5e9"
                  emissiveIntensity={lightsSofas ? 0.9 : 0.15}
                  {...xrayMat}
                />
              </mesh>
              {/* Warm reading light */}
              <mesh position={[-side * 0.028, 0.036, 0.045]}>
                <sphereGeometry args={[0.016, 12, 10]} />
                <meshStandardMaterial {...lampMat} {...xrayMat} />
              </mesh>
            </group>
          );
        })}
    </group>
  );
}
