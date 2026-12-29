import * as THREE from 'three';
import { Edges, RoundedBox } from '@react-three/drei';
import { CamperComponent } from '../../data/starterComponents';
import { mm } from '../../data/vanSpecs';
import { useVanStore } from '../../store/useVanStore';
import { ALU_FINISH_META, AluProfileFrame } from './AluProfileFrame';
import { CUSHION_MATERIAL_META, useUpholsteryTexture } from './PlyLining';

interface Finish {
  edgeColor: string;
  emissive: string;
  emissiveIntensity: number;
  plyMat?: {
    map?: THREE.CanvasTexture;
    color: string;
    roughness: number;
    metalness?: number;
    emissive: string;
    emissiveIntensity: number;
  };
}

interface FurnitureProps extends Finish {
  item: CamperComponent;
}

/** Floor origin; null height leaves only the removable table's floor socket. */
export function PedestalTable({
  width,
  depth,
  height,
  color,
  tableTex,
  tableRoughness = 0.55,
  xray = false,
  edgeColor,
  ...highlight
}: Finish & {
  width: number;
  depth: number;
  height: number | null;
  color: string;
  tableTex?: THREE.CanvasTexture;
  tableRoughness?: number;
  xray?: boolean;
}) {
  return (
    <group name="pedestal-table">
      <mesh position={[0, 0.004, 0]}>
        <cylinderGeometry args={[0.07, 0.07, 0.008, 24]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.3} metalness={0.85} />
      </mesh>
      {height !== null && (
        <>
          <mesh position={[0, (height - 0.029) / 2, 0]} castShadow={!xray}>
            <cylinderGeometry args={[0.03, 0.03, height - 0.045, 20]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.25} metalness={0.85} {...highlight} />
          </mesh>
          <mesh position={[0, height - 0.031, 0]}>
            <cylinderGeometry args={[0.09, 0.09, 0.012, 24]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.3} metalness={0.85} />
          </mesh>
          <mesh name="oak-tabletop" position={[0, height - 0.0125, 0]} castShadow={!xray} receiveShadow={!xray}>
            <boxGeometry args={[width, 0.025, depth]} />
            <meshStandardMaterial
              map={tableTex}
              color={color}
              roughness={tableRoughness}
              transparent={xray}
              opacity={xray ? 0.22 : 1}
              depthWrite={!xray}
              {...highlight}
            />
            <Edges color={xray ? '#38bdf8' : edgeColor} threshold={20} />
          </mesh>
        </>
      )}
    </group>
  );
}

/**
 * Lagun-style swivel table mounted to the aisle face of one twin bench.
 * Floor origin at x=0 (centre of the aisle); mountSign indicates which bench holds the bracket.
 * Null height leaves only the slim aluminium mounting plate on the bench face (stowed for bed mode).
 */
export function LagunTable({
  width,
  depth,
  height,
  color,
  tableTex,
  tableRoughness = 0.55,
  xray = false,
  expanded = false,
  mountX,
  edgeColor,
  ...highlight
}: Finish & {
  width: number;
  depth: number;
  height: number | null;
  color: string;
  tableTex?: THREE.CanvasTexture;
  tableRoughness?: number;
  xray?: boolean;
  /** Bi-fold leaf open: expands width from 450 mm to 680 mm for 3-adult dining */
  expanded?: boolean;
  /** Signed X offset from aisle centre to the bench face carrying the Lagun bracket (m) */
  mountX: number;
}) {
  const sign = mountX < 0 ? -1 : 1;
  const alu = { color: '#cbd5e1', roughness: 0.28, metalness: 0.82, ...highlight };
  const knob = { color: '#1e293b', roughness: 0.55, metalness: 0.2 };
  // Spacer block clears the 58 mm overhanging sofa cushion so the Lagun pillar stays clear of the mattress
  const spacerD = 0.062;
  const plateX = mountX - sign * spacerD;
  const legX = plateX - sign * 0.036;
  const armLen = Math.abs(legX);

  return (
    <group name="lagun-table">
      {/* Backing reinforcement spacer block bridging from narrowed sofa box face past the cushion overhang */}
      <mesh position={[mountX - sign * (spacerD / 2), 0.24, 0]} castShadow receiveShadow>
        <boxGeometry args={[spacerD, 0.21, 0.14]} />
        <meshStandardMaterial color="#334155" roughness={0.62} metalness={0.22} />
      </mesh>
      {/* Slim aluminium Lagun wall mounting plate bolted to the front of the spacer block */}
      <mesh position={[plateX - sign * 0.008, 0.24, 0]}>
        <boxGeometry args={[0.016, 0.17, 0.1]} />
        <meshStandardMaterial {...alu} />
      </mesh>
      <mesh position={[plateX - sign * 0.022, 0.24, 0]}>
        <boxGeometry args={[0.024, 0.13, 0.055]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.35} metalness={0.8} />
      </mesh>

      {height !== null && (
        <>
          {/* Vertical Lagun anodized leg */}
          <mesh position={[legX, (0.14 + (height - 0.07)) / 2, 0]} castShadow>
            <boxGeometry args={[0.036, height - 0.21, 0.036]} />
            <meshStandardMaterial {...alu} />
          </mesh>
          {/* Black height-lock handle at mounting bracket */}
          <mesh position={[legX, 0.24, 0.042]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.05, 12]} />
            <meshStandardMaterial {...knob} />
          </mesh>
          {/* Horizontal Lagun swivel arm reaching from bench-mounted leg to table centre */}
          <mesh position={[legX / 2, height - 0.06, 0]} castShadow>
            <boxGeometry args={[armLen + 0.04, 0.036, 0.045]} />
            <meshStandardMaterial {...alu} />
          </mesh>
          {/* Swivel pivot hub & lock knob under tabletop */}
          <mesh position={[0, height - 0.042, 0]}>
            <cylinderGeometry args={[0.055, 0.055, 0.024, 20]} />
            <meshStandardMaterial {...alu} />
          </mesh>
          <mesh position={[0, height - 0.068, 0.04]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.011, 0.011, 0.045, 12]} />
            <meshStandardMaterial {...knob} />
          </mesh>
          {/* Oak / laminate tabletop — compact single slab or bi-fold 680 mm 3-adult dining mode */}
          {expanded ? (
            <group name="oak-tabletop-bifold" position={[0, height - 0.0125, 0]}>
              {(() => {
                const expandedWidth = 0.68;
                const halfW = expandedWidth / 2 - 0.002;
                const matProps = {
                  map: tableTex,
                  color,
                  roughness: tableRoughness,
                  transparent: xray,
                  opacity: xray ? 0.22 : 1,
                  depthWrite: !xray,
                  ...highlight,
                };
                return (
                  <>
                    {/* Left & right bi-fold leaves with crisp center seam */}
                    <RoundedBox
                      position={[-(halfW / 2 + 0.002), 0, 0]}
                      args={[halfW, 0.025, depth]}
                      radius={0.008}
                      smoothness={4}
                      castShadow={!xray}
                      receiveShadow={!xray}
                    >
                      <meshStandardMaterial {...matProps} />
                    </RoundedBox>
                    <RoundedBox
                      position={[halfW / 2 + 0.002, 0, 0]}
                      args={[halfW, 0.025, depth]}
                      radius={0.008}
                      smoothness={4}
                      castShadow={!xray}
                      receiveShadow={!xray}
                    >
                      <meshStandardMaterial {...matProps} />
                    </RoundedBox>
                    {/* Flush brass/stainless fold hinges along the seam */}
                    {[-depth * 0.3, depth * 0.3].map((hz) => (
                      <mesh key={`hinge-${hz}`} position={[0, 0.013, hz]}>
                        <boxGeometry args={[0.022, 0.0025, 0.05]} />
                        <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.28} />
                      </mesh>
                    ))}
                    {/* Fold-leaf support bar under center seam */}
                    <mesh position={[0, -0.022, 0]}>
                      <boxGeometry args={[0.42, 0.018, 0.04]} />
                      <meshStandardMaterial color="#475569" metalness={0.65} roughness={0.38} />
                    </mesh>
                  </>
                );
              })()}
            </group>
          ) : (
            <RoundedBox
              name="oak-tabletop"
              position={[0, height - 0.0125, 0]}
              args={[width, 0.025, depth]}
              radius={0.01}
              smoothness={4}
              castShadow={!xray}
              receiveShadow={!xray}
            >
              <meshStandardMaterial
                map={tableTex}
                color={color}
                roughness={tableRoughness}
                transparent={xray}
                opacity={xray ? 0.22 : 1}
                depthWrite={!xray}
                {...highlight}
              />
            </RoundedBox>
          )}
        </>
      )}
    </group>
  );
}

export function FrontLounge({ item, edgeColor, plyMat, ...highlight }: FurnitureProps) {
  const expanded = useVanStore((s) => s.bedExpanded);
  const mirror = useVanStore((s) => s.driveSide === 'RHD' ? -1 : 1);
  const frontLoungeConfig = useVanStore((s) => s.frontLoungeConfig);
  const constructionMode = useVanStore((s) => s.constructionMode);
  const aluFrameFinish = useVanStore((s) => s.aluFrameFinish);
  const aluFrameReveal = useVanStore((s) => s.aluFrameReveal);
  const isAlu = constructionMode === 'alu';
  const showSkin = !isAlu || aluFrameReveal === 'skinned';
  const aluMeta = ALU_FINISH_META[aluFrameFinish];
  const sofaCushionsMode = useVanStore((s) => s.sofaCushionsMode);
  const sofaBoxesMode = useVanStore((s) => s.sofaBoxesMode);
  const cushionMaterial = useVanStore((s) => s.cushionMaterial);
  const cushionMeta = CUSHION_MATERIAL_META[cushionMaterial];
  const fabricTex = useUpholsteryTexture();
  const cushionXray = sofaCushionsMode === 'xray';
  const boxXray = sofaBoxesMode === 'xray';
  const rawBaseMat = plyMat ?? { color: '#c8a878', roughness: 0.75, ...highlight };
  const baseMat = boxXray
    ? { ...rawBaseMat, transparent: true, opacity: 0.18, depthWrite: false }
    : rawBaseMat;
  const w = mm(item.dimensions.width);
  const d = mm(item.dimensions.depth);
  const h = mm(item.dimensions.height);
  const pad = 0.13;
  const base = h - pad;
  // Measure from the solid wall towards the sliding door, and from the cab back.
  const seat = 0.66; // long arm depth into the aisle (unchanged)
  const front = 0.63; // short-arm (front return) thickness along Z
  // Full-width return vs trimmed return clearing the 1,260 mm sliding door opening.
  const span = frontLoungeConfig.sofaArm === 'trimmed' ? 1.18 : w - 0.02;
  const isLagun = frontLoungeConfig.tableStyle === 'lagun';
  const table = { width: 0.45, depth: 0.65, z: front + 0.05 };
  // Pedestal sits in the L crook (aisle side of the long arm), not past a truncated return.
  const tableX = seat + 0.08;
  const tableEnd = table.z + table.depth;
  const fabric = cushionXray
    ? { ...highlight, color: cushionMeta.color, roughness: cushionMeta.roughness, transparent: true, opacity: 0.18, depthWrite: false }
    : { ...highlight, map: cushionMeta.textured ? fabricTex : undefined, color: cushionMeta.color, roughness: cushionMeta.roughness };

  function cushion(x: number, z: number, width: number, depth: number) {
    if (sofaCushionsMode === 'hidden') return null;
    return (
      <RoundedBox name="seat-pad" position={[x + width / 2, base + pad / 2, z + depth / 2]}
        args={[width, pad, depth]} radius={0.025} smoothness={2} castShadow={!cushionXray} receiveShadow={!cushionXray}>
        <meshStandardMaterial {...fabric} />
      </RoundedBox>
    );
  }

  function ply(x: number, z: number, width: number, depth: number, height: number) {
    if (sofaBoxesMode === 'hidden') return null;
    if (!showSkin && height > 0.05) return null;
    const inset = isAlu && height > 0.05 ? 0.012 : 0;
    return (
      <mesh position={[x + width / 2, base - height / 2, z + depth / 2]} castShadow={!boxXray} receiveShadow={!boxXray}>
        <boxGeometry args={[Math.max(0.01, width - inset), Math.max(0.01, height - inset), Math.max(0.01, depth - inset)]} />
        <meshStandardMaterial {...baseMat} />
        <Edges color={boxXray ? '#38bdf8' : edgeColor} threshold={20} />
      </mesh>
    );
  }

  return (
    <group scale={[mirror, 1, 1]}>
      <group position={[-w / 2, -h / 2, -d / 2]}>
        {/* 3030 aluminium T-slot extrusion skeleton with 90° corner brackets & diagonal braces */}
        {isAlu && sofaBoxesMode !== 'hidden' && (
          <group name="lounge-alu-3030-skeleton">
            {/* Short-arm 3030 frame */}
            <group position={[0.01 + (span - 0.02) / 2, base / 2, 0.01 + (front - 0.01) / 2]}>
              <AluProfileFrame
                width={span - 0.02}
                height={base}
                depth={front - 0.01}
                profile="3030"
                finish={aluFrameFinish}
                baysZ={1}
                diagonalBraces
                brackets
                emissive={highlight.emissive}
                emissiveIntensity={highlight.emissiveIntensity}
              />
            </group>
            {/* Long-arm 3030 frame */}
            <group position={[0.25 + (seat - 0.26) / 2, base / 2, front + (d - front - 0.01) / 2]}>
              <AluProfileFrame
                width={seat - 0.26}
                height={base}
                depth={d - front - 0.01}
                profile="3030"
                finish={aluFrameFinish}
                baysZ={2}
                diagonalBraces
                brackets
                emissive={highlight.emissive}
                emissiveIntensity={highlight.emissiveIntensity}
              />
            </group>
          </group>
        )}
        {/* Storage plinth steps in at the rear wheel housing. */}
        {ply(0.01, 0.01, span - 0.02, front - 0.01, base)}
        {ply(0.25, front, seat - 0.26, d - front - 0.01, base)}
        {ply(0.01, front, 0.24, d - front - 0.01, 0.035)}
        {cushion(0, 0, span, front)}
        {cushion(0, front, seat, tableEnd - front)}
        {cushion(0, tableEnd, seat, d - tableEnd)}

        {/* Partial-height bulkhead / splashback along the short arm (cab face).
            Spans the short-arm width; top sits ~60 mm above the backrest/armrest
            crest (backrest top ≈ seat + 455 mm) and well below the H2 ceiling. */}
        {(() => {
          const backrestTop = h + 0.455;
          const bulkheadTop = backrestTop + 0.06; // slightly above armrests
          const bulkheadH = bulkheadTop - h; // rises from cushion top
          const bulkheadT = 0.028;
          return (
            <mesh
              name="lounge-short-arm-bulkhead"
              position={[span / 2, h + bulkheadH / 2, bulkheadT / 2 + 0.012]}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[span - 0.04, bulkheadH, bulkheadT]} />
              <meshStandardMaterial {...baseMat} />
              <Edges color={edgeColor} threshold={20} />
            </mesh>
          );
        })()}

        <group position={[tableX + table.width / 2, 0, table.z + table.depth / 2]}>
          {isLagun ? (
            <LagunTable
              width={table.width}
              depth={table.depth}
              height={expanded ? null : 0.72}
              color="#d6b98c"
              mountX={seat - (tableX + table.width / 2)}
              edgeColor={edgeColor}
              {...highlight}
            />
          ) : (
            <PedestalTable
              width={table.width}
              depth={table.depth}
              height={expanded ? base : 0.72}
              color="#d6b98c"
              edgeColor={edgeColor}
              {...highlight}
            />
          )}
        </group>
        {expanded ? (
          <group name="bed-infill">
            {/* Full-width rectangular 1,686 × 1,950 mm bed (3-unit kitchen starts flush at z = 2,000 mm) */}
            {ply(span, 0, w - span, d, 0.025)}
            {isLagun ? (
              ply(seat, front, span - seat, d - front, 0.025)
            ) : (
              <>
                {ply(seat, front, span - seat, table.z - front, 0.025)}
                {ply(seat, table.z, tableX - seat, table.depth, 0.025)}
                {ply(seat, tableEnd, span - seat, d - tableEnd, 0.025)}
              </>
            )}
            {[0.08, d / 2, d - 0.08].map((z) => (
              <mesh key={`leg-full-${z}`} position={[w - 0.22, (base - 0.025) / 2, z]}>
                <boxGeometry args={[0.03, base - 0.025, 0.03]} />
                <meshStandardMaterial
                  color={isAlu ? aluMeta.color : '#475569'}
                  metalness={isAlu ? aluMeta.metalness : 0.6}
                  roughness={isAlu ? aluMeta.roughness : 0.4}
                />
              </mesh>
            ))}
            {cushion(seat, front, span - seat, d - front)}
            {cushion(span, 0, w - span, d)}
          </group>
        ) : (
          <group name="l-backrests">
            <RoundedBox position={[span / 2, h + 0.23, 0.09]} rotation={[-0.1, 0, 0]}
              args={[span - 0.02, 0.45, pad]} radius={0.035} smoothness={2} castShadow>
              <meshStandardMaterial {...fabric} />
            </RoundedBox>
            <RoundedBox position={[0.09, h + 0.23, d / 2 + 0.09]} rotation={[0, 0, 0.1]}
              args={[pad, 0.45, d - 0.2]} radius={0.035} smoothness={2} castShadow>
              <meshStandardMaterial {...fabric} />
            </RoundedBox>
          </group>
        )}
      </group>
    </group>
  );
}

/** Soft fillet for twin lounge seat cushions / outer armrests (~8 mm). */
const TWIN_FILLET = 0.008;
/** Clear gap between the twin sofas after accounting for ribs + 6 mm ply lining (446 mm). */
const TWIN_SEAT_GAP = 0.446;
const OUTER_ARMREST_H = TWIN_SEAT_GAP; // 446 mm tall above the cushion (= width between the two sofas)

/**
 * Lengthwise twin lounge bench (620 × 1950).
 * Wall-side backrest/armrest on each outer edge: height = gap between the two sofas (446 mm),
 * thickness = seat cushion thickness (~130 mm) so full seat depth remains usable.
 * In double-bed mode, Bench A's armrest moves into the centre aisle as the infill mattress.
 */
export function TwinLoungeBench({ item, edgeColor, plyMat, ...highlight }: FurnitureProps) {
  const bedExpanded = useVanStore((s) => s.bedExpanded);
  const lightsSofas = useVanStore((s) => s.lightsSofas);
  const constructionMode = useVanStore((s) => s.constructionMode);
  const aluFrameFinish = useVanStore((s) => s.aluFrameFinish);
  const aluFrameReveal = useVanStore((s) => s.aluFrameReveal);
  const isAlu = constructionMode === 'alu';
  const showSkin = !isAlu || aluFrameReveal === 'skinned';
  const sofaCushionsMode = useVanStore((s) => s.sofaCushionsMode);
  const sofaBoxesMode = useVanStore((s) => s.sofaBoxesMode);
  const cushionMaterial = useVanStore((s) => s.cushionMaterial);
  const cushionMeta = CUSHION_MATERIAL_META[cushionMaterial];
  const fabricTex = useUpholsteryTexture();
  const cushionXray = sofaCushionsMode === 'xray';
  const boxXray = sofaBoxesMode === 'xray';
  const rawBaseMat = plyMat ?? { color: '#c8a878', roughness: 0.75, ...highlight };
  const baseMat = boxXray
    ? { ...rawBaseMat, transparent: true, opacity: 0.18, depthWrite: false }
    : rawBaseMat;
  const isDoorBench = item.id === 'bed-twin-nearside';
  const armrestRemoved = !isDoorBench && bedExpanded;

  const w = mm(item.dimensions.width);
  const d = mm(item.dimensions.depth);
  const h = mm(item.dimensions.height);
  const baseH = h * 0.76;
  const padH = h * 0.24;
  // +1 = aisle toward +X (left/offside bench); outer/wall edge toward −X
  const aisleSign = item.position.x < 0 ? 1 : -1;
  const outerSign = -aisleSign;
  const fabric = cushionXray
    ? { ...highlight, color: cushionMeta.color, roughness: cushionMeta.roughness, transparent: true, opacity: 0.18, depthWrite: false }
    : { ...highlight, map: cushionMeta.textured ? fabricTex : undefined, color: cushionMeta.color, roughness: cushionMeta.roughness };
  // Wall-edge armrest: cushion-thick (~130 mm) × 446 mm tall (matches gap between the two sofas)
  const armrestT = padH;
  const armrestX = outerSign * (w / 2 - armrestT / 2);
  const cushionTop = h * 0.38 + padH / 2;
  const armrestY = cushionTop + OUTER_ARMREST_H / 2;

  // Shorten the sofa box slightly on the aisle side so the mattress overhangs (~58 mm)
  const boxW = w - 0.068;
  const boxOffsetX = outerSign * 0.024;
  const boxD = d - 0.02;
  const boxCenterY = -h * 0.12;
  const yFloor = boxCenterY - baseH / 2;
  const yBaseTop = boxCenterY + baseH / 2;
  const ledLipH = 0.026;
  const ledLipX = aisleSign * (w / 2 - 0.012);
  const ledStripX = aisleSign * (w / 2 - 0.028);

  // Flip-open hinged secondary top lid on Bench A forming the middle bed bridge (446 mm aisle gap)
  const bridgeW = 0.446;
  const bridgeT = 0.018;
  const hingeX = aisleSign * (w / 2);

  return (
    <group name="twin-lounge-bench">
      {sofaBoxesMode !== 'hidden' && (
        <group position={[boxOffsetX, 0, 0]}>
          {/* 3030 aluminium T-slot extrusion skeleton with cross-bearers, 90° brackets & diagonal braces */}
          {isAlu && (
            <group position={[0, boxCenterY, 0]}>
              <AluProfileFrame
                width={boxW}
                height={baseH}
                depth={boxD}
                profile="3030"
                finish={aluFrameFinish}
                baysZ={3}
                diagonalBraces
                brackets
                emissive={highlight.emissive}
                emissiveIntensity={highlight.emissiveIntensity}
              />
            </group>
          )}
          {showSkin && (isDoorBench ? (
          (() => {
            // Front slide-out drawer cubby on the sliding-door-side sofa for the BOXIO toilet
            const cubbyW = 0.34;
            const cubbyD = 0.45;
            const cubbyX = aisleSign * 0.103;
            const cMinX = cubbyX - cubbyW / 2;
            const cMaxX = cubbyX + cubbyW / 2;
            const leftW = cMinX - -boxW / 2;
            const rightW = boxW / 2 - cMaxX;
            const frontZ = -boxD / 2 + cubbyD / 2;
            const rearD = boxD - cubbyD;
            const rearZ = cubbyD / 2;
            const bottomRailH = 0.018;
            const openH = 0.324;
            const topRailH = Math.max(0.02, baseH - bottomRailH - openH);
            const edge = boxXray ? '#38bdf8' : edgeColor;

            return (
              <group name="seat-base-with-toilet-cubby">
                {/* Rear solid storage section */}
                <mesh position={[0, boxCenterY, rearZ]} castShadow={!boxXray} receiveShadow={!boxXray}>
                  <boxGeometry args={[boxW, baseH, rearD]} />
                  <meshStandardMaterial {...baseMat} />
                  <Edges color={edge} threshold={20} />
                </mesh>
                {/* Left & right front stiles framing the slide-out drawer bay */}
                <mesh
                  position={[(-boxW / 2 + cMinX) / 2, boxCenterY, frontZ]}
                  castShadow={!boxXray}
                  receiveShadow={!boxXray}
                >
                  <boxGeometry args={[leftW, baseH, cubbyD]} />
                  <meshStandardMaterial {...baseMat} />
                  <Edges color={edge} threshold={20} />
                </mesh>
                <mesh
                  position={[(cMaxX + boxW / 2) / 2, boxCenterY, frontZ]}
                  castShadow={!boxXray}
                  receiveShadow={!boxXray}
                >
                  <boxGeometry args={[rightW, baseH, cubbyD]} />
                  <meshStandardMaterial {...baseMat} />
                  <Edges color={edge} threshold={20} />
                </mesh>
                {/* Bottom cubby floor rail */}
                <mesh
                  position={[cubbyX, yFloor + bottomRailH / 2, frontZ]}
                  castShadow={!boxXray}
                  receiveShadow={!boxXray}
                >
                  <boxGeometry args={[cubbyW, bottomRailH, cubbyD]} />
                  <meshStandardMaterial {...baseMat} />
                  <Edges color={edge} threshold={20} />
                </mesh>
                {/* Top header rail above drawer opening */}
                <mesh
                  position={[cubbyX, yBaseTop - topRailH / 2, frontZ]}
                  castShadow={!boxXray}
                  receiveShadow={!boxXray}
                >
                  <boxGeometry args={[cubbyW, topRailH, cubbyD]} />
                  <meshStandardMaterial {...baseMat} />
                  <Edges color={edge} threshold={20} />
                </mesh>
              </group>
            );
          })()
        ) : (
          <mesh name="seat-base" position={[0, boxCenterY, 0]} castShadow={!boxXray} receiveShadow={!boxXray}>
            <boxGeometry
              args={[
                isAlu ? boxW - 0.012 : boxW,
                isAlu ? baseH - 0.012 : baseH,
                isAlu ? boxD - 0.012 : boxD,
              ]}
            />
            <meshStandardMaterial {...baseMat} />
            <Edges color={boxXray ? '#38bdf8' : edgeColor} threshold={20} />
          </mesh>
        ))}
        </group>
      )}

      {/* Recessed ply lip + warm LED strip tucked beneath the overhanging mattress edge */}
      {sofaBoxesMode !== 'hidden' && (
        <group name="sofa-under-overhang-led">
          {/* Protective front retaining lip hiding the LED strip */}
          <mesh position={[ledLipX, yBaseTop - ledLipH / 2, 0]} castShadow={!boxXray}>
            <boxGeometry args={[0.012, ledLipH, boxD]} />
            <meshStandardMaterial {...baseMat} />
          </mesh>
          {/* Warm LED diffuser strip recessed right inside the overhang lip */}
          <mesh position={[ledStripX, yBaseTop - 0.004, 0]}>
            <boxGeometry args={[0.012, 0.006, boxD - 0.04]} />
            <meshStandardMaterial
              color={lightsSofas ? '#ffe0a3' : '#475569'}
              emissive={lightsSofas ? '#ffb84d' : '#000000'}
              emissiveIntensity={lightsSofas ? 1.5 : 0}
              roughness={0.25}
            />
          </mesh>
          {lightsSofas && (
            <pointLight
              position={[aisleSign * (w / 2 - 0.02), yBaseTop - 0.08, 0]}
              color="#ffe0a3"
              intensity={0.35}
              distance={1.6}
              decay={2}
            />
          )}
        </group>
      )}

      {/* Hinged secondary top lid on Bench A: folded under cushion in sofa mode,
          flips open across the 446 mm aisle in bed mode to support the middle infill mattress */}
      {!isDoorBench && sofaBoxesMode !== 'hidden' && (
        <group name="sofa-flip-bed-bridge">
          {/* Piano hinge rail along the aisle edge of Bench A */}
          <mesh position={[hingeX, yBaseTop + bridgeT / 2, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.007, 0.007, boxD - 0.06, 10]} />
            <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.3} />
          </mesh>
          {/* Hinged plywood bridge deck */}
          <mesh
            position={[
              bedExpanded ? hingeX + aisleSign * (bridgeW / 2) : hingeX - aisleSign * (bridgeW / 2),
              yBaseTop + bridgeT / 2,
              0,
            ]}
            castShadow={!boxXray}
            receiveShadow={!boxXray}
          >
            <boxGeometry args={[bridgeW, bridgeT, boxD]} />
            <meshStandardMaterial {...baseMat} />
            <Edges color={boxXray ? '#38bdf8' : edgeColor} threshold={20} />
          </mesh>
          {/* Folded drop-down support batten along the outer bridge edge in bed mode */}
          {bedExpanded && (
            <mesh
              position={[hingeX + aisleSign * (bridgeW - 0.015), yBaseTop - 0.016, 0]}
              castShadow={!boxXray}
            >
              <boxGeometry args={[0.022, 0.022, boxD - 0.06]} />
              <meshStandardMaterial {...baseMat} />
            </mesh>
          )}
        </group>
      )}

      {sofaCushionsMode !== 'hidden' && (
        <RoundedBox
          name="seat-cushion"
          position={[0, h * 0.38, 0]}
          args={[w, padH, d]}
          radius={TWIN_FILLET}
          smoothness={4}
          castShadow={!cushionXray}
          receiveShadow={!cushionXray}
        >
          <meshStandardMaterial {...fabric} />
        </RoundedBox>
      )}

      {/* Upright wall armrest — full sofa length (d) × 446 mm tall (= gap between the two sofas) */}
      {!armrestRemoved && sofaCushionsMode !== 'hidden' && (
        <RoundedBox
          name="outer-armrest"
          position={[armrestX, armrestY, 0]}
          args={[armrestT, OUTER_ARMREST_H, d]}
          radius={0.02}
          smoothness={4}
          castShadow={!cushionXray}
          receiveShadow={!cushionXray}
        >
          <meshStandardMaterial {...fabric} />
        </RoundedBox>
      )}
    </group>
  );
}
