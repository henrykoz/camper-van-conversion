import * as THREE from 'three';
import { Edges, RoundedBox } from '@react-three/drei';
import { ESPRINTER_L2H2_SPECS, mm, wallInwardAt } from '../../data/vanSpecs';
import { useVanStore } from '../../store/useVanStore';
import { WORKTOP_FINISH_META } from './PlyLining';

/**
 * Additional 3-adult livability & ergonomic features rendered inside the
 * floorY-shifted interior components group:
 * 1. Flip-up galley worktop prep extension
 * 2. Removable front cab swivel table (Zone 1 coffee/work spot)
 * 3. Rear-door outdoor shower wand, telescopic curtain bar, privacy curtain & duckboard mat
 * 4. Entry wet-gear 3-hook coat rail & slim 3-pocket shoe organizer (clear of sliding door)
 * 5. Lower bedside reading lights, USB-C ports & stash pockets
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
    cabSeparation,
    components,
    worktopFinish,
    tableFinish,
    galleyExtensionOpen,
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
  const fridgeUnit = components.find((c) => c.visible && c.visualType === 'fridgeUnit');

  // Door/passenger side in the cab (where the slim coat rail & shoe organizer fit behind the bench)
  const entrySideSign: 1 | -1 = driveSide === 'RHD' ? -1 : 1;
  const galleySideSign: 1 | -1 = galley
    ? galley.position.x < 0
      ? -1
      : 1
    : entrySideSign === 1
      ? -1
      : 1;

  // Bedside lamp material
  const lampMat = {
    color: lightsSofas ? '#ffe0a3' : '#475569',
    emissive: lightsSofas ? '#ffb84d' : '#000000',
    emissiveIntensity: lightsSofas ? 1.5 : 0,
    roughness: 0.25,
  };

  return (
    <group name="three-adult-features">
      {/* 1. Flip-up Galley Worktop Extension */}
      {(() => {
        if (layoutPreset === 'lengthwise-twin' && fridgeUnit) {
          const fw = mm(fridgeUnit.dimensions.width);
          const fd = mm(fridgeUnit.dimensions.depth);
          const fh = mm(fridgeUnit.dimensions.height);
          const fx = mm(fridgeUnit.position.x);
          const fz = mm(fridgeUnit.position.z) + fd / 2;
          const inwardSign = fx < 0 ? 1 : -1;
          const edgeX = fx + inwardSign * (fw / 2);
          const leafReach = 0.32;
          const leafLen = Math.min(0.44, fd - 0.04);
          const leafT = 0.028;

          return (
            <group name="galley-flip-extension-twin" position={[edgeX, fh - leafT / 2, fz]}>
              {/* Stainless piano hinge bar */}
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.008, 0.008, leafLen, 10]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.25} />
              </mesh>
              {galleyExtensionOpen ? (
                <>
                  <RoundedBox
                    position={[inwardSign * (leafReach / 2 + 0.004), 0, 0]}
                    args={[leafReach, leafT, leafLen]}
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
                  {/* Two angled stainless folding brackets */}
                  {[-leafLen * 0.34, leafLen * 0.34].map((dz) => (
                    <mesh
                      key={`brkt-${dz}`}
                      position={[inwardSign * 0.12, -0.09, dz]}
                      rotation={[0, 0, inwardSign * 0.65]}
                      castShadow
                    >
                      <boxGeometry args={[0.014, 0.22, 0.018]} />
                      <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.3} />
                    </mesh>
                  ))}
                </>
              ) : (
                <RoundedBox
                  position={[inwardSign * (leafT / 2 + 0.006), -leafReach / 2 - 0.01, 0]}
                  args={[leafT, leafReach, leafLen]}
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

        if (galley && (layoutPreset === 'transverse' || layoutPreset === 'front-lounge')) {
          const gw = mm(galley.dimensions.width);
          const gh = mm(galley.dimensions.height);
          const gx = mm(galley.position.x);
          const frontZ = mm(galley.position.z);
          const leafReach = layoutPreset === 'front-lounge' ? 0.3 : 0.32;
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

      {/* 4. Entry Wet-Gear Coat Hooks & Slim 3-Pocket Shoe Organizer */}
      {cabSeparation !== 'open' && (
        <group name="entry-wet-gear-zone">
          {/* 3-hook matte black coat rail (on passenger/entry side of cab partition, clear of sliding door) */}
          <group position={[entrySideSign * 0.56, 1.38, 0.02]}>
            <mesh castShadow>
              <boxGeometry args={[0.34, 0.045, 0.018]} />
              <meshStandardMaterial color="#181c22" roughness={0.5} metalness={0.6} />
            </mesh>
            {[-0.12, 0, 0.12].map((hx) => (
              <group key={`hook-${hx}`} position={[hx, -0.008, 0.022]}>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.005, 0.005, 0.036, 8]} />
                  <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.25} />
                </mesh>
                <mesh position={[0, -0.018, 0.014]}>
                  <boxGeometry args={[0.01, 0.032, 0.008]} />
                  <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.25} />
                </mesh>
              </group>
            ))}
          </group>

          {/* Slim wall-mounted 3-pocket shoe cubby strictly forward of sliding door (z = 0..0.11 m) */}
          <group position={[entrySideSign * 0.58, 0.25, 0.055]}>
            <RoundedBox args={[0.42, 0.46, 0.11]} radius={0.01} smoothness={2} castShadow receiveShadow>
              <meshStandardMaterial color="#1e293b" roughness={0.72} metalness={0.15} />
              <Edges color="#475569" threshold={20} />
            </RoundedBox>
            {[-0.13, 0.01, 0.15].map((py) => (
              <mesh key={`shoe-pocket-${py}`} position={[0, py, 0.056]}>
                <boxGeometry args={[0.36, 0.1, 0.008]} />
                <meshStandardMaterial color="#334155" roughness={0.82} />
              </mesh>
            ))}
          </group>
        </group>
      )}

      {/* 5. Personal Lower Bedside Reading Lights, USB-C Ports & Stash Pockets */}
      {(layoutPreset === 'lengthwise-twin' || layoutPreset === 'front-lounge') &&
        ([-1, 1] as const).map((side) => {
          const nookY = 0.78;
          const nookZ = layoutPreset === 'lengthwise-twin' ? 3.12 : 0.26;
          const wallX = side * (halfW - wallInwardAt(nookY + floorY, H, taper) - wallInset - 0.012);
          return (
            <group
              key={`lower-nook-${side}`}
              name={`lower-bedside-nook-${side}`}
              position={[wallX, nookY, nookZ]}
            >
              <mesh castShadow>
                <boxGeometry args={[0.022, 0.11, 0.2]} />
                <meshStandardMaterial color="#1e293b" roughness={0.68} metalness={0.18} />
              </mesh>
              <mesh position={[-side * 0.016, -0.024, 0]}>
                <boxGeometry args={[0.008, 0.058, 0.18]} />
                <meshStandardMaterial color="#334155" roughness={0.75} />
              </mesh>
              {/* USB-C port indicator */}
              <mesh position={[-side * 0.013, 0.028, -0.05]}>
                <boxGeometry args={[0.004, 0.014, 0.02]} />
                <meshStandardMaterial
                  color="#38bdf8"
                  emissive="#0ea5e9"
                  emissiveIntensity={lightsSofas ? 0.9 : 0.15}
                />
              </mesh>
              {/* Warm reading light */}
              <mesh position={[-side * 0.028, 0.036, 0.045]}>
                <sphereGeometry args={[0.016, 12, 10]} />
                <meshStandardMaterial {...lampMat} />
              </mesh>
            </group>
          );
        })}
    </group>
  );
}
