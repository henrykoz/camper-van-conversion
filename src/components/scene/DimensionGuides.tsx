import { Html, Line } from '@react-three/drei';
import { ESPRINTER_L2H2_SPECS, mm } from '../../data/vanSpecs';
import { useVanStore } from '../../store/useVanStore';
import { getFloorHeightMm } from './CargoFloor';

interface DimensionLineProps {
  start: [number, number, number];
  end: [number, number, number];
  label: string;
  color?: string;
}

function DimensionLine({
  start,
  end,
  label,
  color = '#38bdf8',
}: DimensionLineProps) {
  const mid: [number, number, number] = [
    (start[0] + end[0]) / 2,
    (start[1] + end[1]) / 2,
    (start[2] + end[2]) / 2,
  ];

  return (
    <group>
      <Line points={[start, end]} color={color} lineWidth={1.5} dashed dashSize={0.06} gapSize={0.03} />
      <Html position={mid} center distanceFactor={6} style={{ pointerEvents: 'none' }}>
        <div className="whitespace-nowrap rounded bg-slate-950/85 px-1.5 py-0.5 font-mono text-[10px] font-medium text-sky-300 ring-1 ring-sky-500/40 backdrop-blur-sm">
          {label}
        </div>
      </Html>
    </group>
  );
}

export function DimensionGuides() {
  const { floorVariant, showDimensions, showFloor, subfloorThickness, floorMaterial } =
    useVanStore();
  if (!showDimensions) return null;

  const specs = ESPRINTER_L2H2_SPECS[floorVariant];
  const floorMm = getFloorHeightMm(showFloor, subfloorThickness, floorMaterial);
  const floorY = mm(floorMm);
  const effectiveHeightMm = specs.interiorHeight - floorMm;
  const L = mm(specs.cargoLength);
  const W = mm(specs.maxWidth);
  const halfW = W / 2;
  const H = mm(specs.interiorHeight);
  const betweenArches = mm(specs.wheelArch.betweenWidth);
  const archZ = mm(specs.wheelArch.centerFromBulkhead);

  return (
    <group name="dimension-guides">
      {/* Cargo Length */}
      <DimensionLine
        start={[halfW + 0.28, 0.02, 0]}
        end={[halfW + 0.28, 0.02, L]}
        label={`${specs.cargoLength.toLocaleString()} mm length`}
      />

      {/* Max Interior Width */}
      <DimensionLine
        start={[-halfW, 0.02, L + 0.26]}
        end={[halfW, 0.02, L + 0.26]}
        label={`${specs.maxWidth.toLocaleString()} mm width`}
      />

      {/* Width Between Wheel Arches */}
      <DimensionLine
        start={[-betweenArches / 2, 0.38, archZ]}
        end={[betweenArches / 2, 0.38, archZ]}
        label={`${specs.wheelArch.betweenWidth.toLocaleString()} mm between arches`}
        color="#f59e0b"
      />

      {/* Interior Height (adjusted for finished floor build-up) */}
      <DimensionLine
        start={[-halfW - 0.24, floorY, L]}
        end={[-halfW - 0.24, H, L]}
        label={
          floorMm > 0
            ? `${effectiveHeightMm.toLocaleString()} mm height (−${floorMm} mm floor)`
            : `${specs.interiorHeight.toLocaleString()} mm height`
        }
      />
    </group>
  );
}
