import { ESPRINTER_L2H2_SPECS, mm } from '../../data/vanSpecs';
import { useVanStore } from '../../store/useVanStore';

const WARM_LED_COLOR = '#ffe0a3';
const WARM_EMISSIVE = '#ffb84d';

/**
 * Ambient campervan interior lighting:
 * - Continuous warm LED strip lights underneath all overhead cabinets & bungee racks
 * - 6 recessed brushed-bezel ceiling LED puck lights (clear of both Le Mans roof fans & L-tracks)
 * - Soft warm point lights for realistic interior glow when switched On
 */
export function InteriorLighting({ floorY }: { floorY: number }) {
  const { lightsCeiling, lightsCabinets, components, floorVariant, showCeilingLining } =
    useVanStore();

  const specs = ESPRINTER_L2H2_SPECS[floorVariant];
  const H = mm(specs.interiorHeight);
  const roofW = mm(specs.roofWidth);
  const panelHalf = (roofW - 0.02) / 2;
  const crownH = 0.035;
  const liningDrop = showCeilingLining ? 0.04 : 0.008;

  const ceilingYAt = (x: number) => {
    const u = Math.max(-1, Math.min(1, x / panelHalf));
    const archY = crownH * (1 - 0.35 * u * u);
    return H + 0.02 + archY - liningDrop - floorY;
  };

  // All visible upper cabinets & bungee racks get an under-cabinet LED strip
  const upperCabinets = components.filter(
    (c) =>
      c.visible && (c.visualType === 'overheadCabinet' || c.visualType === 'bungeeRack'),
  );

  // 2 rows × 3 columns of recessed ceiling downlights (clear of fans at z=0.78 & 2.75 and tracks at ±0.45)
  const puckXs = [-0.26, 0.26];
  const puckZs = [0.42, 1.46, 2.38];

  const makeMat = (on: boolean) =>
    on
      ? {
          color: WARM_LED_COLOR,
          emissive: WARM_EMISSIVE,
          emissiveIntensity: 1.6,
          roughness: 0.2,
        }
      : {
          color: '#475569',
          emissive: '#000000',
          emissiveIntensity: 0,
          roughness: 0.55,
        };

  const cabStripMat = makeMat(lightsCabinets);
  const ceilingPuckMat = makeMat(lightsCeiling);

  return (
    <group name="interior-led-lighting">
      {/* Under-cabinet continuous LED strip channels */}
      {upperCabinets.map((cab) => {
        const w = mm(cab.dimensions.width);
        const d = mm(cab.dimensions.depth);
        const cx = mm(cab.position.x);
        const cz = mm(cab.position.z) + d / 2;
        const inwardSign = cx < 0 ? 1 : -1;
        // Tuck strip slightly inside the front underside edge of the cabinet
        const stripX = cx + inwardSign * (w / 2 - 0.045);
        const stripY = mm(cab.position.y) - 0.004;

        return (
          <group key={`cab-led-${cab.id}`} position={[stripX, stripY, cz]}>
            {/* Anodised aluminium diffuser profile */}
            <mesh>
              <boxGeometry args={[0.018, 0.008, d - 0.04]} />
              <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.65} />
            </mesh>
            {/* Warm LED emitter face */}
            <mesh position={[0, -0.0045, 0]}>
              <boxGeometry args={[0.012, 0.002, d - 0.05]} />
              <meshStandardMaterial {...cabStripMat} />
            </mesh>
            {lightsCabinets && (
              <pointLight
                position={[inwardSign * 0.06, -0.06, 0]}
                color={WARM_LED_COLOR}
                intensity={0.45}
                distance={2.2}
                decay={2}
              />
            )}
          </group>
        );
      })}

      {/* Recessed ceiling LED puck lights */}
      {puckXs.map((px) =>
        puckZs.map((pz) => (
          <group key={`puck-${px}-${pz}`} position={[px, ceilingYAt(px) - 0.003, pz]}>
            {/* Brushed outer bezel */}
            <mesh>
              <cylinderGeometry args={[0.036, 0.036, 0.006, 20]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.35} metalness={0.7} />
            </mesh>
            {/* Frosted warm LED lens */}
            <mesh position={[0, -0.0035, 0]}>
              <cylinderGeometry args={[0.026, 0.026, 0.002, 20]} />
              <meshStandardMaterial {...ceilingPuckMat} />
            </mesh>
          </group>
        )),
      )}

      {/* Soft warm overhead cabin fill lights when ceiling lights are On */}
      {lightsCeiling && (
        <>
          <pointLight
            position={[0, ceilingYAt(0) - 0.12, 0.95]}
            color={WARM_LED_COLOR}
            intensity={0.85}
            distance={3.6}
            decay={2}
          />
          <pointLight
            position={[0, ceilingYAt(0) - 0.12, 2.35]}
            color={WARM_LED_COLOR}
            intensity={0.85}
            distance={3.6}
            decay={2}
          />
        </>
      )}
    </group>
  );
}
