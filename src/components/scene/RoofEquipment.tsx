import { Edges } from '@react-three/drei';
import { ShellVisibilityMode, useVanStore } from '../../store/useVanStore';
import { ALU_FINISH_META } from './AluProfileFrame';

export type FanPosition = 'front' | 'rear';

/**
 * Default is fourPack (4× 200 W Renogy-class ≈ 800 W).
 * longTwin / fourPlusFifth kept as alternate packs.
 */
export type SolarLayoutId = 'fourPack' | 'longTwin' | 'fourPlusFifth';

/** Renogy / Victron / PV Logic–class 200 W rigid mono: 1,480 × 670 × 35 mm */
export const SOLAR_PANEL = { width: 1.48, length: 0.67, thickness: 0.035, watts: 200 };

/**
 * Closest UK rigid panel that fits the leftover ~515 mm bay:
 * PV Logic MHD 100 W — 1,150 × 460 × 35 mm (depth along van length).
 */
export const SOLAR_PANEL_FIFTH = {
  width: 1.15,
  length: 0.46,
  thickness: 0.035,
  watts: 100,
};

/**
 * Home / residential-format rigid module (e.g. LONGi Hi-MO X10 475 W):
 * 1,800 × 1,134 × 30 mm — long edge along the van. Kept for layout experiments.
 */
export const SOLAR_PANEL_LONG = {
  width: 1.134,
  length: 1.8,
  thickness: 0.03,
  watts: 475,
};

/** G&C Le Mans 12V roof ventilator: 312 × 385 × 64 mm above roof */
export const LE_MANS_FAN = {
  width: 0.312,
  length: 0.385,
  height: 0.064,
  cutOut: 0.24,
};

const RACK_EDGE_MARGIN = 0.05; // rack inset from front/rear roof edges (m)
const PANEL_GAP = 0.02; // gap between panels (m)
/** Small airflow gap above the fixed 64 mm Le Mans cover under the panel/rack */
const FAN_AIRFLOW_GAP = 0.01;
/** Rack rail underside sits on fan height + airflow gap so panels clear both fans */
export const RACK_STAND_OFF = LE_MANS_FAN.height + FAN_AIRFLOW_GAP; // 74 mm

/**
 * Structural cargo-bay rib Z positions (m from bulkhead), matching the eSprinter
 * side-wall / roof framing. Last rib sits just forward of the rear doors.
 */
export function cargoRibZs(cargoLength: number): number[] {
  return [0.1, 0.78, 1.46, 2.15, 2.75, cargoLength - 0.08];
}

export interface RoofPanelPlacement {
  z: number;
  width: number;
  length: number;
  thickness: number;
  watts: number;
  kind: 'leisure200' | 'leisure100' | 'residential';
}

export interface RoofLayout {
  rackStart: number;
  rackEnd: number;
  /** @deprecated Prefer fanZFront / fanZRear — kept for any single-fan callers */
  fanZ: number;
  fanZFront: number;
  fanZRear: number;
  /** Rib indices the fans sit on (0-based into cargoRibZs) */
  fanRibFront: number;
  fanRibRear: number;
  solarLayoutId: SolarLayoutId;
  panels: RoofPanelPlacement[];
  /** @deprecated Prefer panels[].z — centres for callers that only need Z */
  panelCenters: number[];
  totalWatts: number;
  /** Widest panel across (m) — used for deflector / rail span */
  maxPanelWidth: number;
  summaryLabel: string;
}

function fanPlacement(cargoLength: number) {
  const ribs = cargoRibZs(cargoLength);
  const fanRibFront = 1; // next rib inward from outermost front
  const fanRibRear = ribs.length - 2; // next rib inward from outermost rear
  return {
    fanRibFront,
    fanRibRear,
    fanZFront: ribs[fanRibFront],
    fanZRear: ribs[fanRibRear],
  };
}

function packFromSpecs(
  rackStart: number,
  rackEnd: number,
  specs: Omit<RoofPanelPlacement, 'z'>[],
): RoofPanelPlacement[] {
  const used =
    specs.reduce((sum, p) => sum + p.length, 0) + (specs.length - 1) * PANEL_GAP;
  const span = rackEnd - rackStart;
  const inset = Math.max(0, (span - used) / 2);
  let cursor = rackStart + inset;
  return specs.map((spec) => {
    const z = cursor + spec.length / 2;
    cursor += spec.length + PANEL_GAP;
    return { ...spec, z };
  });
}

const LEISURE_200: Omit<RoofPanelPlacement, 'z'> = {
  width: SOLAR_PANEL.width,
  length: SOLAR_PANEL.length,
  thickness: SOLAR_PANEL.thickness,
  watts: SOLAR_PANEL.watts,
  kind: 'leisure200',
};

/** 4× 200 W + 1× 100 W (460 mm deep) — fills leftover bay; total 900 W. */
function packFourPlusFifth(rackStart: number, rackEnd: number): RoofPanelPlacement[] {
  return packFromSpecs(rackStart, rackEnd, [
    LEISURE_200,
    LEISURE_200,
    {
      width: SOLAR_PANEL_FIFTH.width,
      length: SOLAR_PANEL_FIFTH.length,
      thickness: SOLAR_PANEL_FIFTH.thickness,
      watts: SOLAR_PANEL_FIFTH.watts,
      kind: 'leisure100',
    },
    LEISURE_200,
    LEISURE_200,
  ]);
}

/** 1× 475 W @ 1800×1134 + 2× 200 W @ 1480×670 (~875 W). */
function packLongTwin(rackStart: number, rackEnd: number): RoofPanelPlacement[] {
  return packFromSpecs(rackStart, rackEnd, [
    {
      width: SOLAR_PANEL_LONG.width,
      length: SOLAR_PANEL_LONG.length,
      thickness: SOLAR_PANEL_LONG.thickness,
      watts: SOLAR_PANEL_LONG.watts,
      kind: 'residential',
    },
    LEISURE_200,
    LEISURE_200,
  ]);
}

/** As many identical 200 W leisure panels as fit (typically four). */
function packFourPack(rackStart: number, rackEnd: number): RoofPanelPlacement[] {
  const pitch = SOLAR_PANEL.length + PANEL_GAP;
  const span = rackEnd - rackStart;
  const count = Math.max(1, Math.floor((span + PANEL_GAP) / pitch));
  return packFromSpecs(
    rackStart,
    rackEnd,
    Array.from({ length: count }, () => ({ ...LEISURE_200 })),
  );
}

/**
 * Default: four 200 W leisure panels equally spaced on the rack (~800 W).
 * Fans on 2nd-front / 2nd-rear ribs; panels over them (74 mm rack standoff).
 * `fanPosition` unused (both fans always fitted) — kept for store API compat.
 * Pass `solarLayoutId` from useVanStore so the scene tracks store state.
 */
export function computeRoofLayout(
  cargoLength: number,
  _fanPosition: FanPosition = 'front',
  solarLayoutId: SolarLayoutId = 'fourPack',
): RoofLayout {
  const rackStart = RACK_EDGE_MARGIN;
  const rackEnd = cargoLength - RACK_EDGE_MARGIN;
  const fans = fanPlacement(cargoLength);

  const panels =
    solarLayoutId === 'longTwin'
      ? packLongTwin(rackStart, rackEnd)
      : solarLayoutId === 'fourPack'
        ? packFourPack(rackStart, rackEnd)
        : packFourPlusFifth(rackStart, rackEnd);

  const totalWatts = panels.reduce((sum, p) => sum + p.watts, 0);
  const maxPanelWidth = panels.reduce((w, p) => Math.max(w, p.width), 0);
  const summaryLabel =
    solarLayoutId === 'longTwin'
      ? `1× ${SOLAR_PANEL_LONG.watts} W + 2× ${SOLAR_PANEL.watts} W = ${totalWatts} W`
      : solarLayoutId === 'fourPlusFifth'
        ? `4× ${SOLAR_PANEL.watts} W + 1× ${SOLAR_PANEL_FIFTH.watts} W = ${totalWatts} W`
        : `${panels.length} × ${SOLAR_PANEL.watts} W = ${totalWatts} W`;

  return {
    rackStart,
    rackEnd,
    fanZ: fans.fanZFront,
    fanZFront: fans.fanZFront,
    fanZRear: fans.fanZRear,
    fanRibFront: fans.fanRibFront,
    fanRibRear: fans.fanRibRear,
    solarLayoutId,
    panels,
    panelCenters: panels.map((p) => p.z),
    totalWatts,
    maxPanelWidth,
    summaryLabel,
  };
}

function LeMansFan({
  z,
  crownTopY,
  roofThickness,
}: {
  z: number;
  crownTopY: number;
  roofThickness: number;
}) {
  const { width: w, length: d, height: h } = LE_MANS_FAN;
  return (
    <group position={[0, crownTopY, z]} name="le-mans-fan">
      {/* Exterior mounting flange / seal footprint */}
      <mesh position={[0, 0.008, 0]}>
        <boxGeometry args={[w + 0.02, 0.016, d + 0.02]} />
        <meshStandardMaterial color="#1e293b" roughness={0.55} />
      </mesh>
      {/* Fixed streamlined cover — 64 mm above roof, does not lift open */}
      <mesh position={[0, h / 2, 0]} castShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial color="#0f172a" roughness={0.4} metalness={0.15} />
        <Edges color="#334155" threshold={20} />
      </mesh>
      {/* Slightly domed centre ridge for the low-profile look */}
      <mesh position={[0, h * 0.85, 0]}>
        <boxGeometry args={[w * 0.55, h * 0.12, d * 0.7]} />
        <meshStandardMaterial color="#1e293b" roughness={0.35} />
      </mesh>
      {/* Interior ceiling garnish & grille */}
      <mesh position={[0, -roofThickness - 0.012, 0]}>
        <boxGeometry args={[0.29, 0.015, 0.29]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.6} />
      </mesh>
      <mesh position={[0, -roofThickness - 0.021, 0]}>
        <cylinderGeometry args={[0.1, 0.1, 0.004, 24]} />
        <meshStandardMaterial color="#1e293b" roughness={0.7} />
      </mesh>
    </group>
  );
}

interface RoofEquipmentProps {
  layout: RoofLayout;
  /** Interior ceiling height at the side walls (top of wall) */
  wallTopY: number;
  /** Extra height of the roof arch at the centreline */
  crownH: number;
  roofThickness: number;
  roofWidth: number;
  roofMode: ShellVisibilityMode;
  solarRackMode: ShellVisibilityMode;
  windDeflectorsMode: ShellVisibilityMode;
  solarPanelsMode: ShellVisibilityMode;
}

/**
 * Two G&C Le Mans 12V roof fans on the 2nd-front / 2nd-rear structural ribs,
 * with independently toggleable aluminium rack/deflectors and solar panels.
 */
export function RoofEquipment({
  layout,
  wallTopY,
  crownH,
  roofThickness,
  roofWidth,
  roofMode,
  solarRackMode,
  windDeflectorsMode,
  solarPanelsMode,
}: RoofEquipmentProps) {
  const aluFrameFinish = useVanStore((s) => s.aluFrameFinish);
  if (roofMode === 'hidden') return null;

  const aluMeta = ALU_FINISH_META[aluFrameFinish];
  const rackXray = solarRackMode === 'xray';
  const deflectorXray = windDeflectorsMode === 'xray';
  const panelXray = solarPanelsMode === 'xray';
  const crownTopY = wallTopY + crownH + roofThickness;
  // Rails clear the 64 mm Le Mans covers (+ 10 mm airflow)
  const railY = crownTopY + RACK_STAND_OFF + 0.02;
  const railX = roofWidth / 2 - 0.11; // bolted into factory Sprinter roof C-tracks (1,300 mm c/c)
  const rackLen = layout.rackEnd - layout.rackStart;
  const rackMidZ = (layout.rackStart + layout.rackEnd) / 2;
  const footCount = 6;
  const footBaseY = wallTopY + crownH * 0.72 + roofThickness;

  // Shared 3030 panel crossbars: outer front/rear edges + mid-clamp seams between adjacent panels
  const panelBarZs: number[] = [];
  if (layout.panels.length > 0) {
    const first = layout.panels[0];
    panelBarZs.push(first.z - first.length / 2 + 0.04);
    for (let i = 0; i < layout.panels.length - 1; i++) {
      const a = layout.panels[i];
      const b = layout.panels[i + 1];
      panelBarZs.push((a.z + a.length / 2 + (b.z - b.length / 2)) / 2);
    }
    const last = layout.panels[layout.panels.length - 1];
    panelBarZs.push(last.z + last.length / 2 - 0.04);
  }
  const crossbarSpan = railX * 2 - 0.04; // flush between 4040 side rails (1,260 mm)

  const rackAlu = {
    color: aluMeta.color,
    roughness: aluMeta.roughness,
    metalness: aluMeta.metalness,
    transparent: rackXray,
    opacity: rackXray ? 0.3 : 1,
    depthWrite: !rackXray,
  };
  const slotMat = {
    color: aluMeta.slotColor,
    roughness: 0.75,
    metalness: 0.2,
    transparent: rackXray,
    opacity: rackXray ? 0.25 : 1,
    depthWrite: !rackXray,
  };
  const bracketMat = {
    color: aluMeta.bracketColor,
    roughness: 0.35,
    metalness: 0.75,
    transparent: rackXray,
    opacity: rackXray ? 0.3 : 1,
    depthWrite: !rackXray,
  };
  const panelAlu = {
    color: '#b8c0cc',
    roughness: 0.35,
    metalness: 0.85,
    transparent: panelXray,
    opacity: panelXray ? 0.3 : 1,
    depthWrite: !panelXray,
  };

  return (
    <group name="roof-equipment">
      {/* ===== G&C LE MANS 12V — front & rear (64 mm, under solar) ===== */}
      <LeMansFan z={layout.fanZFront} crownTopY={crownTopY} roofThickness={roofThickness} />
      <LeMansFan z={layout.fanZRear} crownTopY={crownTopY} roofThickness={roofThickness} />

      {/* ===== ALUMINIUM 4040 / 3030 T-SLOT ROOF RACK ===== */}
      {solarRackMode !== 'hidden' && (
        <group name="roof-rack">
          {/* 2× 4040 longitudinal side rails + C-track riser towers + EPDM pads + splice plates */}
          {([-1, 1] as const).map((sign) => (
            <group key={sign}>
              {/* Factory Sprinter roof C-track channel */}
              <mesh position={[sign * railX, footBaseY - 0.004, rackMidZ]}>
                <boxGeometry args={[0.044, 0.008, rackLen + 0.06]} />
                <meshStandardMaterial color="#1e293b" roughness={0.5} metalness={0.4} />
              </mesh>
              {/* 4040 T-slot side rail (40 × 40 mm) */}
              <mesh position={[sign * railX, railY, rackMidZ]} castShadow={!rackXray}>
                <boxGeometry args={[0.04, 0.04, rackLen]} />
                <meshStandardMaterial {...rackAlu} />
                <Edges color={rackXray ? '#38bdf8' : aluMeta.edgeColor} threshold={25} />
              </mesh>
              {/* Recessed T-slot groove lines on outer & top faces */}
              <mesh position={[sign * (railX + 0.0206), railY, rackMidZ]}>
                <boxGeometry args={[0.0012, 0.01, rackLen - 0.02]} />
                <meshStandardMaterial {...slotMat} />
              </mesh>
              <mesh position={[sign * railX, railY + 0.0206, rackMidZ]}>
                <boxGeometry args={[0.01, 0.0012, rackLen - 0.02]} />
                <meshStandardMaterial {...slotMat} />
              </mesh>
              {/* Linear splice plate at midpoint (joins two 1,637 mm courier-friendly 4040 halves) */}
              <mesh position={[sign * (railX - 0.022), railY, rackMidZ]}>
                <boxGeometry args={[0.005, 0.032, 0.16]} />
                <meshStandardMaterial {...bracketMat} />
              </mesh>
              {/* 6× VS30 Sprinter C-track riser towers per side (12 total) */}
              {Array.from({ length: footCount }).map((_, i) => {
                const z = layout.rackStart + 0.05 + (i * (rackLen - 0.1)) / (footCount - 1);
                const footH = railY - 0.02 - footBaseY;
                return (
                  <group key={i} position={[sign * railX, footBaseY, z]}>
                    {/* 3 mm EPDM rubber isolation pad */}
                    <mesh position={[0, 0.0015, 0]}>
                      <boxGeometry args={[0.046, 0.003, 0.072]} />
                      <meshStandardMaterial color="#0f172a" roughness={0.95} />
                    </mesh>
                    {/* Base C-track foot flange + M8 T-bolt heads */}
                    <mesh position={[0, 0.006, 0]}>
                      <boxGeometry args={[0.042, 0.006, 0.068]} />
                      <meshStandardMaterial {...bracketMat} />
                    </mesh>
                    {([-0.022, 0.022] as const).map((bz) => (
                      <mesh key={bz} position={[0, 0.011, bz]}>
                        <cylinderGeometry args={[0.005, 0.005, 0.005, 8]} />
                        <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.25} />
                      </mesh>
                    ))}
                    {/* Laser-cut riser tower clearing 64 mm Le Mans fans */}
                    <mesh position={[0, footH / 2 + 0.003, 0]} castShadow={!rackXray}>
                      <boxGeometry args={[0.012, footH, 0.052]} />
                      <meshStandardMaterial {...bracketMat} />
                      <Edges color={rackXray ? '#38bdf8' : '#334155'} threshold={25} />
                    </mesh>
                    {/* Top M8 clamping flange bolted to underside of 4040 rail */}
                    <mesh position={[0, footH - 0.002, 0]}>
                      <boxGeometry args={[0.038, 0.006, 0.058]} />
                      <meshStandardMaterial {...bracketMat} />
                    </mesh>
                  </group>
                );
              })}
            </group>
          ))}

          {/* 2× 3030 perimeter end crossbars (flush between 4040 side rails) + 90° corner gussets */}
          {[layout.rackStart, layout.rackEnd].map((z, i) => (
            <group key={`end-bar-${i}`} position={[0, railY, z]}>
              <mesh castShadow={!rackXray}>
                <boxGeometry args={[crossbarSpan, 0.03, 0.03]} />
                <meshStandardMaterial {...rackAlu} />
                <Edges color={rackXray ? '#38bdf8' : aluMeta.edgeColor} threshold={25} />
              </mesh>
              <mesh position={[0, 0.0156, 0]}>
                <boxGeometry args={[crossbarSpan - 0.02, 0.0012, 0.008]} />
                <meshStandardMaterial {...slotMat} />
              </mesh>
              {([-1, 1] as const).map((s) => (
                <mesh key={`end-gusset-${s}`} position={[s * (crossbarSpan / 2 - 0.018), 0, i === 0 ? 0.024 : -0.024]}>
                  <boxGeometry args={[0.032, 0.028, 0.028]} />
                  <meshStandardMaterial {...bracketMat} />
                </mesh>
              ))}
            </group>
          ))}

          {/* 5× shared 3030 solar crossbars + 90° corner gussets + 35 mm solar clamps */}
          {panelBarZs.map((bz, idx) => (
            <group key={`panel-bar-${idx}`} position={[0, railY + 0.035, bz]}>
              <mesh castShadow={!rackXray}>
                <boxGeometry args={[railX * 2 + 0.04, 0.03, 0.03]} />
                <meshStandardMaterial {...rackAlu} />
                <Edges color={rackXray ? '#38bdf8' : aluMeta.edgeColor} threshold={25} />
              </mesh>
              <mesh position={[0, 0.0156, 0]}>
                <boxGeometry args={[railX * 2 + 0.02, 0.0012, 0.008]} />
                <meshStandardMaterial {...slotMat} />
              </mesh>
              {/* 90° L-brackets joining crossbar to 4040 side rails */}
              {([-1, 1] as const).map((s) => (
                <mesh key={`bar-brkt-${s}`} position={[s * (railX - 0.022), -0.018, 0]}>
                  <boxGeometry args={[0.028, 0.028, 0.028]} />
                  <meshStandardMaterial {...bracketMat} />
                </mesh>
              ))}
              {/* Solar mid/end clamp pads on top of crossbar */}
              {([-1, 1] as const).map((s) => (
                <mesh key={`clamp-${s}`} position={[s * (railX - 0.06), 0.034, 0]}>
                  <boxGeometry args={[0.04, 0.038, 0.024]} />
                  <meshStandardMaterial color="#1e293b" metalness={0.65} roughness={0.35} />
                </mesh>
              ))}
            </group>
          ))}
        </group>
      )}

      {/* ===== SOLAR PANELS ===== */}
      {solarPanelsMode !== 'hidden' && (
        <group name="solar-panels">
          {layout.panels.map((panel, i) => (
            <group key={i} position={[0, railY, panel.z]}>
              <mesh position={[0, 0.068, 0]} castShadow={!panelXray}>
                <boxGeometry args={[panel.width, panel.thickness, panel.length]} />
                <meshStandardMaterial {...panelAlu} />
              </mesh>
              <mesh position={[0, 0.068 + panel.thickness / 2 + 0.002, 0]}>
                <boxGeometry
                  args={[panel.width - 0.03, 0.004, panel.length - 0.03]}
                />
                <meshStandardMaterial
                  color="#0f1d3a"
                  roughness={0.15}
                  metalness={0.6}
                  transparent={panelXray}
                  opacity={panelXray ? 0.25 : 1}
                  depthWrite={!panelXray}
                />
              </mesh>
              {!panelXray &&
                Array.from({ length: panel.kind === 'residential' ? 12 : 9 }).map(
                  (_, k) => {
                    const n = panel.kind === 'residential' ? 12 : 9;
                    return (
                      <mesh
                        key={k}
                        position={[
                          -panel.width / 2 +
                            0.015 +
                            ((k + 1) * (panel.width - 0.03)) / (n + 1),
                          0.068 + panel.thickness / 2 + 0.004,
                          0,
                        ]}
                      >
                        <boxGeometry args={[0.004, 0.001, panel.length - 0.04]} />
                        <meshStandardMaterial color="#64748b" roughness={0.4} />
                      </mesh>
                    );
                  },
                )}
            </group>
          ))}
        </group>
      )}

      {/* ===== AERO WIND DEFLECTORS — shortened perimeter skirt clearing solar panels ===== */}
      {windDeflectorsMode !== 'hidden' && (
        <group name="roof-rack-deflectors">
          {(() => {
            const roofGap = 0.012;
            // Stop 2.5 mm below the overhanging 1,480 mm solar panel underside
            // (panel underside = railY + 0.068 - 0.035/2 = railY + 0.0505)
            // so the perimeter skirt shrouds the C-track feet & 4040 rails with zero panel interference.
            const deflectorBottom = crownTopY + roofGap;
            const deflectorTop = railY + 0.048;
            const deflectorH = Math.max(0.04, deflectorTop - deflectorBottom);
            const deflectorMidY = deflectorBottom + deflectorH / 2;
            const wallT = 0.01; // trim thickness
            const overhang = 0.018; // past outer aluminium profile face
            // Longitudinal rail: 40 mm box centred at ±railX → outer face at railX + 0.02
            const railHalf = 0.02;
            const railOuterX = railX + railHalf;
            // Front/rear crossbars: 30 mm deep, centred on rackStart / rackEnd
            const crossHalf = 0.015;
            const rackFrontFace = layout.rackStart - crossHalf;
            const rackRearFace = layout.rackEnd + crossHalf;
            const sideX = railOuterX + overhang;
            const frontZ = rackFrontFace - overhang;
            const rearZ = rackRearFace + overhang;
            const sideLen = rearZ - frontZ + wallT;
            const sideMidZ = (frontZ + rearZ) / 2;
            const endWidth = sideX * 2 - wallT;
            // Top return lip tucks cleanly under the panel underside against the 4040 rail
            const lipSideX = railOuterX + wallT / 2;
            // Front windscreen rake: pivot at roof-gap base, top leans aft (~12°)
            const frontRakeRad = (12 * Math.PI) / 180;

            const trim = {
              color: '#0b1220',
              roughness: 0.45,
              metalness: 0.05,
              transparent: deflectorXray,
              opacity: deflectorXray ? 0.35 : 1,
              depthWrite: !deflectorXray,
            };

            return (
              <group name="wind-deflectors">
                {([-1, 1] as const).map((sign) => (
                  <mesh
                    key={sign}
                    position={[sign * sideX, deflectorMidY, sideMidZ]}
                    castShadow={!deflectorXray}
                  >
                    <boxGeometry args={[wallT, deflectorH, sideLen]} />
                    <meshStandardMaterial {...trim} />
                  </mesh>
                ))}
                {/* Front: raked like a windscreen — base stays ~12 mm off the roof */}
                <group
                  position={[0, deflectorBottom, frontZ]}
                  rotation={[frontRakeRad, 0, 0]}
                >
                  <mesh position={[0, deflectorH / 2, 0]} castShadow={!deflectorXray}>
                    <boxGeometry args={[endWidth, deflectorH, wallT]} />
                    <meshStandardMaterial {...trim} />
                  </mesh>
                  <mesh position={[0, deflectorH - 0.004, 0]}>
                    <boxGeometry args={[endWidth, 0.008, overhang + wallT + crossHalf]} />
                    <meshStandardMaterial {...trim} />
                  </mesh>
                </group>
                {/* Rear: remains vertical */}
                <mesh position={[0, deflectorMidY, rearZ]} castShadow={!deflectorXray}>
                  <boxGeometry args={[endWidth, deflectorH, wallT]} />
                  <meshStandardMaterial {...trim} />
                </mesh>
                {([-1, 1] as const).map((sign) => (
                  <mesh
                    key={`lip-side-${sign}`}
                    position={[sign * lipSideX, deflectorTop - 0.004, sideMidZ]}
                  >
                    <boxGeometry args={[overhang + wallT + railHalf, 0.008, sideLen]} />
                    <meshStandardMaterial {...trim} />
                  </mesh>
                ))}
                <mesh position={[0, deflectorTop - 0.004, rearZ]}>
                  <boxGeometry args={[endWidth, 0.008, overhang + wallT + crossHalf]} />
                  <meshStandardMaterial {...trim} />
                </mesh>
              </group>
            );
          })()}
        </group>
      )}
    </group>
  );
}
