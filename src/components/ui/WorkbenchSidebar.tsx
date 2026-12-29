import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Layers,
  LayoutGrid,
  Lightbulb,
  Package,
  Palette,
  RotateCcw,
  Scale,
  Scan,
  Sun,
  Truck,
} from 'lucide-react';
import {
  CamperComponent,
  CATEGORY_LABELS,
  ComponentCategory,
  FRONT_LOUNGE_VARIANTS,
  FrontLoungeAisleMode,
  FrontLoungeKitchenStyle,
  FrontLoungeRearZone,
  FrontLoungeSofaArm,
  FrontLoungeTableStyle,
  FrontLoungeVariantId,
  getFrontLoungeMetrics,
  LAYOUT_PRESETS,
  LayoutPresetId,
  matchFrontLoungeVariant,
} from '../../data/starterComponents';
import { formatGbp, getEstimatedSpecs } from '../../data/componentSpecs';
import { calculatePayload } from '../../data/payloadCalculator';
import { ESPRINTER_L2H2_SPECS, mm } from '../../data/vanSpecs';
import {
  CabSeat,
  CabSeparation,
  ShellVisibility,
  ShellVisibilityMode,
  useVanStore,
  WorkbenchTab,
} from '../../store/useVanStore';
import {
  CUSHION_MATERIAL_META,
  CushionMaterial,
  KITCHEN_FINISH_META,
  KitchenFinish,
  LINING_MATERIAL_META,
  LiningMaterial,
  PLY_FINISH_META,
  PlyFinish,
  WORKTOP_FINISH_META,
  WorktopFinish,
} from '../scene/PlyLining';
import {
  FLOOR_MATERIAL_META,
  FLOOR_MATERIAL_ORDER,
  FloorMaterial,
  getFloorHeightMm,
  SubfloorThickness,
} from '../scene/CargoFloor';
import { LTRACK_FINISH_META, LTrackFinish } from '../scene/LTrackSystem';
import { BUNK_FRAME_META, BunkFrameFinish } from '../scene/HangingBunk';
import {
  AluFrameFinish,
  AluFrameReveal,
  ConstructionMode,
  estimateAluFrameBom,
} from '../scene/AluProfileFrame';
import { computeRoofLayout, SolarLayoutId } from '../scene/RoofEquipment';
import {
  CollapsibleSection,
  SegmentedControl,
  SwatchGrid,
  ToggleChip,
  TriStateRow,
} from './controls';

const TABS: { id: WorkbenchTab; label: string; icon: typeof LayoutGrid }[] = [
  { id: 'layout', label: 'Layout', icon: LayoutGrid },
  { id: 'build', label: 'Build', icon: Layers },
  { id: 'style', label: 'Style', icon: Palette },
  { id: 'parts', label: 'Parts', icon: Package },
];

const PRESET_ORDER: LayoutPresetId[] = [
  'transverse',
  'lengthwise-twin',
  'front-lounge',
];

const SHELL_PARTS: { key: keyof ShellVisibility; label: string }[] = [
  { key: 'roof', label: 'Roof' },
  { key: 'leftWall', label: 'Left Wall' },
  { key: 'rightWall', label: 'Right Wall' },
  { key: 'rearDoors', label: 'Rear Doors' },
  { key: 'cab', label: 'Front Cab' },
];

const CATEGORY_ORDER: ComponentCategory[] = [
  'sleeping',
  'seating',
  'kitchen',
  'cooling',
  'bathroom',
  'storage',
  'utilities',
];

const LINING_OPTIONS: { id: LiningMaterial; label: string; color: string }[] = (
  ['ply', 'grey', 'silver', 'cream', 'slatted'] as LiningMaterial[]
).map((m) => ({
  id: m,
  label: LINING_MATERIAL_META[m].label,
  color: LINING_MATERIAL_META[m].color,
}));

const PLY_OPTIONS: { id: PlyFinish; label: string; color: string }[] = (
  ['natural', 'clearCoat', 'lightWash'] as PlyFinish[]
).map((f) => ({
  id: f,
  label: PLY_FINISH_META[f].label,
  color: PLY_FINISH_META[f].color,
}));

const WORKTOP_OPTIONS: { id: WorktopFinish; label: string; color: string }[] = (
  ['oak', 'walnut', 'birch', 'slate', 'white'] as WorktopFinish[]
).map((f) => ({
  id: f,
  label: WORKTOP_FINISH_META[f].label,
  color: WORKTOP_FINISH_META[f].color,
}));

const KITCHEN_OPTIONS: { id: KitchenFinish; label: string; color: string }[] = (
  ['darkSlate', 'natural', 'clearCoat', 'lightWash'] as KitchenFinish[]
).map((f) => ({
  id: f,
  label: KITCHEN_FINISH_META[f].label,
  color: KITCHEN_FINISH_META[f].color,
}));

const SOLAR_OPTIONS: { id: SolarLayoutId; label: string; title: string }[] = [
  { id: 'fourPack', label: '4×200W', title: 'Four 200 W Renogy-class panels (800 W)' },
  { id: 'fourPlusFifth', label: '4+1 (900W)', title: '4× 200 W + 1× 100 W PV Logic (900 W)' },
  { id: 'longTwin', label: '475+2×200', title: '1× 475 W residential + 2× 200 W (875 W)' },
];

interface GroupedPart {
  key: string;
  name: string;
  items: CamperComponent[];
  representative: CamperComponent;
  count: number;
  allVisible: boolean;
  anyVisible: boolean;
  isXray: boolean;
  isSelected: boolean;
  combinedPrice: number | null;
  priceEstimate: boolean;
}

export function WorkbenchSidebar() {
  const [confirmReset, setConfirmReset] = useState(false);
  const resetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const {
    uiHidden,
    activeTab,
    setActiveTab,
    workbenchCollapsed: collapsed,
    setWorkbenchCollapsed: setCollapsed,
    resetAllSettings,
    floorVariant,
    layoutPreset,
    setLayoutPreset,
    frontLoungeConfig,
    setFrontLoungeConfig,
    applyFrontLoungeVariant,
    cabSeparation,
    setCabSeparation,
    cabDividerMode,
    setCabDividerMode,
    cabCurtainsOpen,
    setCabCurtainsOpen,
    showSleepDivider,
    setShowSleepDivider,
    showSleepCurtains,
    setShowSleepCurtains,
    sleepCurtainsOpen,
    setSleepCurtainsOpen,
    showHangingBunk,
    setShowHangingBunk,
    hangingBunkFolded,
    setHangingBunkFolded,
    tableExpanded,
    setTableExpanded,
    showCabTable,
    setShowCabTable,
    galleyExtensionOpen,
    setGalleyExtensionOpen,
    sinkCoverOn,
    setSinkCoverOn,
    kitchenDoorsOpen,
    setKitchenDoorsOpen,
    fridgeDoorOpen,
    setFridgeDoorOpen,
    rearShowerOpen,
    setRearShowerOpen,
    payloadWetWater,
    setPayloadWetWater,
    payloadAdults,
    setPayloadAdults,
    payloadLimitKg,
    bunkFrameFinish,
    setBunkFrameFinish,
    rearFacing,
    setRearFacing,
    shell,
    setShellPart,
    applyCutawayPreset,
    sofaCushionsMode,
    setSofaCushionsMode,
    sofaBoxesMode,
    setSofaBoxesMode,
    solarRackMode,
    setSolarRackMode,
    windDeflectorsMode,
    setWindDeflectorsMode,
    solarPanelsMode,
    setSolarPanelsMode,
    solarLayoutId,
    setSolarLayoutId,
    fanPosition,
    showFloor,
    setShowFloor,
    subfloorThickness,
    setSubfloorThickness,
    floorMaterial,
    setFloorMaterial,
    showWallLining,
    setShowWallLining,
    showCeilingLining,
    setShowCeilingLining,
    showInsulation,
    setShowInsulation,
    constructionMode,
    setConstructionMode,
    aluFrameFinish,
    setAluFrameFinish,
    aluFrameReveal,
    setAluFrameReveal,
    showLTrack,
    setShowLTrack,
    lTrackFinish,
    setLTrackFinish,
    lTrackFloor,
    setLTrackFloor,
    lTrackWalls,
    setLTrackWalls,
    lTrackCeiling,
    setLTrackCeiling,
    wallMaterial,
    setWallMaterial,
    ceilingMaterial,
    setCeilingMaterial,
    plyFinish,
    setPlyFinish,
    benchPlyFinish,
    setBenchPlyFinish,
    kitchenFinish,
    setKitchenFinish,
    worktopFinish,
    setWorktopFinish,
    tableFinish,
    setTableFinish,
    cushionMaterial,
    setCushionMaterial,
    lightsCeiling,
    setLightsCeiling,
    lightsCabinets,
    setLightsCabinets,
    lightsSofas,
    setLightsSofas,
    setAllLights,
    components,
    itemModes,
    setItemMode,
    selectedComponentId,
    selectComponent,
    setAllComponentsVisible,
    resetLayout,
  } = useVanStore();

  const specs = ESPRINTER_L2H2_SPECS[floorVariant];
  const roofLayout = useMemo(
    () => computeRoofLayout(mm(specs.cargoLength), fanPosition, solarLayoutId),
    [specs.cargoLength, fanPosition, solarLayoutId],
  );

  const floorMm = getFloorHeightMm(showFloor, subfloorThickness, floorMaterial);
  const coverMm = FLOOR_MATERIAL_META[floorMaterial].thicknessMm;
  const headroomMm = specs.interiorHeight - floorMm;
  const anyLightOn = lightsCeiling || lightsCabinets || lightsSofas;
  const anyVisible = components.some((c) => c.visible);
  const visibleCount = components.filter((c) => c.visible).length;

  const { totalCostGbp, totalHasEstimate, totalWeightKg, groupedCategories } = useMemo(() => {
    let cost = 0;
    let hasEst = false;
    let weight = 0;

    for (const c of components) {
      if (!c.visible) continue;
      if (c.priceGbp !== undefined) {
        cost += c.priceGbp;
        if (c.priceEstimate) hasEst = true;
      }
      weight += getEstimatedSpecs(c, constructionMode).weightKgNum;
    }

    const cats = CATEGORY_ORDER.map((cat) => {
      const catItems = components.filter((c) => c.category === cat);
      if (catItems.length === 0) return null;

      // Group identical-name items (e.g. 4× Renogy 200W Rigid Solar Panel)
      const byName = new Map<string, CamperComponent[]>();
      for (const item of catItems) {
        const list = byName.get(item.name);
        if (list) list.push(item);
        else byName.set(item.name, [item]);
      }

      const groups: GroupedPart[] = Array.from(byName.entries()).map(([name, items]) => {
        const rep = items[0];
        const allVis = items.every((i) => i.visible);
        const anyVis = items.some((i) => i.visible);
        const isXray =
          anyVis && items.every((i) => !i.visible || (itemModes[i.id] ?? 'solid') === 'xray');
        const isSel = items.some((i) => i.id === selectedComponentId);
        const hasPrice = items.some((i) => i.priceGbp !== undefined);
        const combined = hasPrice
          ? items.reduce((sum, i) => sum + (i.priceGbp ?? 0), 0)
          : null;
        const est = items.some((i) => i.priceEstimate);
        return {
          key: `${cat}:${name}`,
          name,
          items,
          representative: rep,
          count: items.length,
          allVisible: allVis,
          anyVisible: anyVis,
          isXray,
          isSelected: isSel,
          combinedPrice: combined,
          priceEstimate: est,
        };
      });

      const subtotal = catItems.reduce(
        (sum, i) => (i.visible && i.priceGbp !== undefined ? sum + i.priceGbp : sum),
        0,
      );

      return {
        category: cat,
        label: CATEGORY_LABELS[cat],
        count: catItems.length,
        subtotal,
        groups,
      };
    }).filter((x): x is NonNullable<typeof x> => x !== null);

    return {
      totalCostGbp: cost,
      totalHasEstimate: hasEst,
      totalWeightKg: Math.round(weight),
      groupedCategories: cats,
    };
  }, [components, itemModes, selectedComponentId, constructionMode]);

  const aluBom = useMemo(
    () => estimateAluFrameBom(components, layoutPreset),
    [components, layoutPreset],
  );

  const payload = useMemo(
    () =>
      calculatePayload({
        components,
        showFloor,
        subfloorThickness,
        showWallLining,
        showCeilingLining,
        showInsulation,
        showLTrack,
        showHangingBunk,
        layoutPreset,
        cabSeparation,
        showSleepDivider,
        showCabTable,
        adults: payloadAdults,
        wetWater: payloadWetWater,
        payloadLimitKg,
        constructionMode,
      }),
    [
      components,
      showFloor,
      subfloorThickness,
      showWallLining,
      showCeilingLining,
      showInsulation,
      showLTrack,
      showHangingBunk,
      layoutPreset,
      cabSeparation,
      showSleepDivider,
      showCabTable,
      payloadAdults,
      payloadWetWater,
      payloadLimitKg,
      constructionMode,
    ],
  );

  const payloadBarColor =
    payload.status === 'over'
      ? 'bg-rose-500'
      : payload.status === 'warn'
        ? 'bg-amber-400'
        : 'bg-emerald-400';

  const payloadTextColor =
    payload.status === 'over'
      ? 'text-rose-300'
      : payload.status === 'warn'
        ? 'text-amber-300'
        : 'text-emerald-300';

  if (uiHidden) return null;

  if (collapsed) {
    return (
      <button
        type="button"
        onClick={() => setCollapsed(false)}
        className="fixed left-3 top-[4.5rem] z-20 flex items-center gap-1.5 rounded-xl border border-slate-800/90 bg-slate-900/85 px-3 py-2 text-xs font-medium text-slate-200 shadow-lg backdrop-blur-md transition-colors hover:bg-slate-800"
      >
        <Layers className="h-3.5 w-3.5 text-sky-400" />
        <span>Workbench</span>
        <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
      </button>
    );
  }

  const bunkMode: 'off' | 'open' | 'folded' = !showHangingBunk
    ? 'off'
    : hangingBunkFolded
      ? 'folded'
      : 'open';

  const setGroupMode = (group: GroupedPart, mode: ShellVisibilityMode) => {
    for (const item of group.items) {
      setItemMode(item.id, mode);
    }
  };

  return (
    <aside className="fixed left-3 top-[4.5rem] z-20 flex max-h-[calc(100vh-8.5rem)] w-72 flex-col overflow-hidden rounded-xl border border-slate-800/90 bg-slate-900/88 shadow-2xl backdrop-blur-md">
      {/* 4-Tab Header */}
      <div className="flex items-center gap-1 border-b border-slate-800/80 bg-slate-950/50 p-1.5">
        <div
          role="tablist"
          aria-label="Workbench sections"
          className="grid flex-1 grid-cols-4 gap-0.5 rounded-lg bg-slate-900/80 p-0.5 ring-1 ring-slate-800"
        >
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(id)}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-md px-1 py-1.5 text-[10px] font-medium transition-colors ${
                  active
                    ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-500/35'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => setCollapsed(true)}
          className="shrink-0 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-200"
          title="Collapse workbench"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
      </div>

      {/* Tab Body */}
      <div className="flex-1 space-y-2.5 overflow-y-auto p-2.5">
        {/* ================= TAB 1: LAYOUT ================= */}
        {activeTab === 'layout' && (
          <>
            <CollapsibleSection
              title="Base Vehicle"
              icon={<Truck className="h-3 w-3" />}
              badge="UK · Gen1"
              defaultOpen
            >
              <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-slate-950/70 p-2 text-[10px] ring-1 ring-slate-800/90">
                <div>
                  <div className="text-slate-400">Spec</div>
                  <div className="font-semibold text-slate-200">UK (RHD) · FWD</div>
                </div>
                <div>
                  <div className="text-slate-400">Battery</div>
                  <div className="font-semibold text-sky-300">55 kWh (47 net)</div>
                </div>
                <div>
                  <div className="text-slate-400">GVW / MIRO</div>
                  <div className="font-mono text-slate-200">3,500 / 2,769 kg</div>
                </div>
                <div>
                  <div className="text-slate-400">Payload</div>
                  <div className="font-mono font-semibold text-amber-300">
                    {payloadLimitKg} kg
                  </div>
                </div>
              </div>
              <p className="text-[9px] leading-snug text-slate-400">
                eSprinter L2H2 FWD (85 kW / 295 Nm · 2,009 mm bare height · no towing rating).
              </p>
            </CollapsibleSection>

            <CollapsibleSection
              title="Furniture Construction"
              badge={constructionMode === 'alu' ? `−${payload.weightSavedKg} kg` : 'Ply'}
              defaultOpen
            >
              <SegmentedControl<ConstructionMode>
                label="Carcass System"
                options={[
                  {
                    id: 'alu',
                    label: 'Alu 3030/2020',
                    title: 'Lightweight 3030/2020 T-slot aluminium extrusions + 90° brackets + 6 mm poplar ply skin',
                  },
                  {
                    id: 'ply',
                    label: 'Poplar Ply',
                    title: 'Traditional 15–18 mm lightweight poplar plywood carcasses',
                  },
                ]}
                value={constructionMode}
                onChange={setConstructionMode}
              />
              {constructionMode === 'alu' && (
                <>
                  <SegmentedControl<AluFrameReveal>
                    label="Frame View"
                    options={[
                      { id: 'skinned', label: 'Skinned (6mm Ply)' },
                      { id: 'skeleton', label: 'Skeleton Only' },
                    ]}
                    value={aluFrameReveal}
                    onChange={setAluFrameReveal}
                    accent="amber"
                  />
                  <SegmentedControl<AluFrameFinish>
                    label="Extrusion Finish"
                    options={[
                      { id: 'silver', label: 'Anodized Silver' },
                      { id: 'black', label: 'Anodized Black' },
                    ]}
                    value={aluFrameFinish}
                    onChange={setAluFrameFinish}
                  />
                  <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-slate-950/70 p-2 text-[10px] ring-1 ring-slate-800/90">
                    <div>
                      <div className="text-slate-400">3030 Profile</div>
                      <div className="font-mono font-semibold text-sky-300">
                        {aluBom.meters3030} m
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">2020 Profile</div>
                      <div className="font-mono font-semibold text-sky-300">
                        {aluBom.meters2020} m
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Brackets / Braces</div>
                      <div className="font-mono font-semibold text-slate-200">
                        {aluBom.bracketsCount} / {aluBom.bracesCount}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Saved vs Ply</div>
                      <div className="font-mono font-semibold text-emerald-300">
                        −{payload.weightSavedKg} kg
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span>Frame + hardware: ~{aluBom.frameKg} kg</span>
                    <span className="font-mono text-emerald-300">
                      ~£{aluBom.estimatedCostGbp.toLocaleString()}
                    </span>
                  </div>
                </>
              )}
            </CollapsibleSection>

            <CollapsibleSection title="Floorplan Preset" defaultOpen>
              <SegmentedControl<LayoutPresetId>
                options={PRESET_ORDER.map((id) => ({
                  id,
                  label: LAYOUT_PRESETS[id].shortLabel,
                }))}
                value={layoutPreset}
                onChange={setLayoutPreset}
              />
              <p className="text-[10px] leading-snug text-slate-400">
                {LAYOUT_PRESETS[layoutPreset].description}
              </p>
            </CollapsibleSection>

            {layoutPreset === 'front-lounge' && (() => {
              const activeVariant = matchFrontLoungeVariant(frontLoungeConfig);
              const metrics = getFrontLoungeMetrics(frontLoungeConfig);
              const variantIds: FrontLoungeVariantId[] = [
                'current',
                'optionA',
                'optionB',
                'optionC',
              ];
              return (
                <CollapsibleSection
                  title="Front L-Lounge Configurator"
                  badge={activeVariant ? FRONT_LOUNGE_VARIANTS[activeVariant].shortLabel : 'Custom'}
                  defaultOpen
                >
                  {/* 4 one-click starting presets */}
                  <div className="space-y-1">
                    <div className="text-[10px] font-medium text-slate-400">
                      Quick Presets
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      {variantIds.map((vid) => {
                        const meta = FRONT_LOUNGE_VARIANTS[vid];
                        const isActive = activeVariant === vid;
                        return (
                          <button
                            key={vid}
                            type="button"
                            onClick={() => applyFrontLoungeVariant(vid)}
                            title={meta.summary}
                            className={`rounded-md px-2 py-1.5 text-left text-[10px] font-medium transition-colors ${
                              isActive
                                ? 'bg-sky-500/20 text-sky-200 ring-1 ring-sky-500/45'
                                : 'bg-slate-950/60 text-slate-300 ring-1 ring-slate-800 hover:bg-slate-800/70'
                            }`}
                          >
                            {meta.shortLabel}
                          </button>
                        );
                      })}
                    </div>
                    {activeVariant && (
                      <p className="text-[10px] leading-snug text-slate-400">
                        {FRONT_LOUNGE_VARIANTS[activeVariant].summary}
                      </p>
                    )}
                  </div>

                  {/* Mix-and-match toggles */}
                  <div className="space-y-1.5 border-t border-slate-800/80 pt-2">
                    <SegmentedControl<FrontLoungeKitchenStyle>
                      label="Kitchen Layout (1,350 mm · 3 Units)"
                      options={[
                        { id: 'rear-galley-front', label: 'Galley + Fridge' },
                        { id: 'rear-fridge-front', label: 'Fridge + Galley' },
                        { id: 'compact-tower', label: 'Drawers + Galley' },
                      ]}
                      value={frontLoungeConfig.kitchenStyle}
                      onChange={(kitchenStyle) => setFrontLoungeConfig({ kitchenStyle })}
                    />

                    <SegmentedControl<FrontLoungeRearZone>
                      label="Solid-Wall Rear Zone"
                      options={[
                        { id: 'wardrobe-wetroom', label: 'Wardrobe → Wet' },
                        { id: 'wetroom-mid', label: 'Mid Wet Room' },
                      ]}
                      value={frontLoungeConfig.rearZone}
                      onChange={(rearZone) => setFrontLoungeConfig({ rearZone })}
                    />

                    <SegmentedControl<FrontLoungeSofaArm>
                      label="L-Sofa Short Arm"
                      options={[
                        { id: 'full', label: 'Full-Width' },
                        { id: 'trimmed', label: 'Open Door' },
                      ]}
                      value={frontLoungeConfig.sofaArm}
                      onChange={(sofaArm) => setFrontLoungeConfig({ sofaArm })}
                    />

                    <SegmentedControl<FrontLoungeTableStyle>
                      label="Lounge Table"
                      options={[
                        { id: 'pedestal', label: 'Pedestal' },
                        { id: 'lagun', label: 'Lagun Swivel' },
                      ]}
                      value={frontLoungeConfig.tableStyle}
                      onChange={(tableStyle) => setFrontLoungeConfig({ tableStyle })}
                    />

                    <SegmentedControl<FrontLoungeAisleMode>
                      label="Rear Aisle Width"
                      options={[
                        { id: 'standard', label: 'Std (446 mm)' },
                        { id: 'widened', label: 'Wide (546 mm)' },
                      ]}
                      value={frontLoungeConfig.aisleMode}
                      onChange={(aisleMode) => setFrontLoungeConfig({ aisleMode })}
                    />
                  </div>

                  {/* Live clearance readout */}
                  <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-slate-950/70 p-2 text-[10px] ring-1 ring-slate-800/90">
                    <div>
                      <div className="text-slate-400">Clear Doorway</div>
                      <div
                        className={`font-semibold tabular-nums ${
                          metrics.clearDoorwayMm >= 1200 ? 'text-emerald-300' : 'text-amber-300'
                        }`}
                      >
                        {metrics.clearDoorwayMm.toLocaleString()} mm
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Open Past Door</div>
                      <div
                        className={`font-semibold tabular-nums ${
                          metrics.openPastDoorMm >= 500 ? 'text-emerald-300' : 'text-amber-300'
                        }`}
                      >
                        {metrics.openPastDoorMm.toLocaleString()} mm
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Rear Aisle</div>
                      <div
                        className={`font-semibold tabular-nums ${
                          metrics.rearAisleMm >= 520 ? 'text-emerald-300' : 'text-amber-300'
                        }`}
                      >
                        {metrics.rearAisleMm} mm
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Double Bed</div>
                      <div
                        className={`font-semibold ${
                          metrics.openPastDoorMm > 0 ? 'text-emerald-300' : 'text-amber-300'
                        }`}
                      >
                        {metrics.openPastDoorMm > 0 ? 'Full Rect.' : 'Notched'}
                      </div>
                    </div>
                  </div>
                </CollapsibleSection>
              );
            })()}

            <CollapsibleSection title="Partitions & Sleeping" defaultOpen>
              <SegmentedControl<CabSeparation>
                label="Cab Partition"
                options={[
                  { id: 'open', label: 'Open' },
                  { id: 'bulkhead', label: 'Bulkhead' },
                  { id: 'curtains', label: 'Curtains' },
                  { id: 'divider', label: 'Divider' },
                ]}
                value={cabSeparation}
                onChange={setCabSeparation}
              />
              {cabSeparation === 'divider' && (
                <TriStateRow
                  label="Divider & Shelf"
                  value={cabDividerMode}
                  onChange={setCabDividerMode}
                />
              )}
              {cabSeparation === 'curtains' && (
                <SegmentedControl
                  label="Cab Curtains"
                  options={[
                    { id: 'open', label: 'Open' },
                    { id: 'closed', label: 'Closed' },
                  ]}
                  value={cabCurtainsOpen ? 'open' : 'closed'}
                  onChange={(v) => setCabCurtainsOpen(v === 'open')}
                />
              )}

              {layoutPreset === 'lengthwise-twin' && (
                <>
                  <SegmentedControl
                    label="Sleep Area Divider"
                    options={[
                      { id: 'show', label: 'Show' },
                      { id: 'hide', label: 'Hide' },
                    ]}
                    value={showSleepDivider ? 'show' : 'hide'}
                    onChange={(v) => setShowSleepDivider(v === 'show')}
                  />
                  <SegmentedControl
                    label="Sleep Area Curtains"
                    options={[
                      { id: 'open', label: 'Open' },
                      { id: 'closed', label: 'Closed' },
                      { id: 'hide', label: 'Hide' },
                    ]}
                    value={!showSleepCurtains ? 'hide' : sleepCurtainsOpen ? 'open' : 'closed'}
                    onChange={(v) => {
                      if (v === 'hide') {
                        setShowSleepCurtains(false);
                      } else {
                        setShowSleepCurtains(true);
                        setSleepCurtainsOpen(v === 'open');
                      }
                    }}
                  />
                </>
              )}

              {layoutPreset !== 'transverse' && (
                <SegmentedControl<'off' | 'open' | 'folded'>
                  label="Hanging Bunk Bed"
                  options={[
                    { id: 'off', label: 'Off' },
                    { id: 'open', label: 'Open' },
                    { id: 'folded', label: 'Folded' },
                  ]}
                  value={bunkMode}
                  onChange={(v) => {
                    if (v === 'off') {
                      setShowHangingBunk(false);
                    } else {
                      setShowHangingBunk(true);
                      setHangingBunkFolded(v === 'folded');
                    }
                  }}
                />
              )}
            </CollapsibleSection>

            <CollapsibleSection title="3-Adult Living & Zones" defaultOpen>
              <SegmentedControl
                label="Cab Swivel Table (Zone 1)"
                options={[
                  { id: 'off', label: 'Off' },
                  { id: 'on', label: 'On' },
                ]}
                value={showCabTable ? 'on' : 'off'}
                onChange={(v) => setShowCabTable(v === 'on')}
                accent="amber"
              />
              {layoutPreset === 'lengthwise-twin' && (
                <SegmentedControl
                  label="Lounge Table Leaf"
                  options={[
                    { id: 'compact', label: 'Compact 450' },
                    { id: 'bifold', label: 'Bi-Fold 680' },
                  ]}
                  value={tableExpanded ? 'bifold' : 'compact'}
                  onChange={(v) => setTableExpanded(v === 'bifold')}
                  accent="amber"
                />
              )}
              <SegmentedControl
                label={
                  layoutPreset === 'transverse'
                    ? 'Galley Prep Leaf'
                    : 'Pull-Out Prep Board'
                }
                options={
                  layoutPreset === 'transverse'
                    ? [
                        { id: 'folded', label: 'Folded' },
                        { id: 'open', label: 'Open' },
                      ]
                    : [
                        { id: 'folded', label: 'Stowed' },
                        { id: 'open', label: 'Slide Out' },
                      ]
                }
                value={galleyExtensionOpen ? 'open' : 'folded'}
                onChange={(v) => setGalleyExtensionOpen(v === 'open')}
                accent="amber"
              />
              <SegmentedControl
                label="Sink Cutting Board"
                options={[
                  { id: 'off', label: 'Off' },
                  { id: 'on', label: 'On' },
                ]}
                value={sinkCoverOn ? 'on' : 'off'}
                onChange={(v) => setSinkCoverOn(v === 'on')}
                accent="amber"
              />
              <SegmentedControl
                label="Kitchen Cabinet Doors"
                options={[
                  { id: 'closed', label: 'Closed' },
                  { id: 'open', label: 'Open' },
                ]}
                value={kitchenDoorsOpen ? 'open' : 'closed'}
                onChange={(v) => setKitchenDoorsOpen(v === 'open')}
                accent="amber"
              />
              <SegmentedControl
                label="Fridge Door"
                options={[
                  { id: 'closed', label: 'Closed' },
                  { id: 'open', label: 'Open' },
                ]}
                value={fridgeDoorOpen ? 'open' : 'closed'}
                onChange={(v) => setFridgeDoorOpen(v === 'open')}
              />
              {layoutPreset !== 'front-lounge' && (
                <SegmentedControl
                  label="Rear Outdoor Shower"
                  options={[
                    { id: 'off', label: 'Off' },
                    { id: 'open', label: 'Open (90°)' },
                  ]}
                  value={rearShowerOpen ? 'open' : 'off'}
                  onChange={(v) => setRearShowerOpen(v === 'open')}
                  accent="amber"
                />
              )}
            </CollapsibleSection>

            <CollapsibleSection title="Cab Seating" defaultOpen={false}>
              {(
                [
                  ['driver', 'Driver Seat'],
                  ['bench', 'Passenger Bench'],
                ] as [CabSeat, string][]
              ).map(([seat, label]) => (
                <SegmentedControl
                  key={seat}
                  label={label}
                  options={[
                    { id: 'fwd', label: 'Forward' },
                    { id: 'rear', label: 'Rear Facing' },
                  ]}
                  value={rearFacing[seat] ? 'rear' : 'fwd'}
                  onChange={(v) => setRearFacing(seat, v === 'rear')}
                />
              ))}
            </CollapsibleSection>
          </>
        )}

        {/* ================= TAB 2: BUILD ================= */}
        {activeTab === 'build' && (
          <>
            <CollapsibleSection title="Cutaway & Shell Visibility" defaultOpen>
              <div className="grid grid-cols-3 gap-1">
                {(['open', 'xray', 'full'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => applyCutawayPreset(p)}
                    className="rounded-md border border-slate-700/70 bg-slate-800/60 py-1 text-[10px] font-medium capitalize text-slate-200 transition-colors hover:border-sky-500/50 hover:text-sky-300"
                  >
                    {p === 'xray' ? 'X-Ray All' : p === 'open' ? 'Open Top' : 'Full Solid'}
                  </button>
                ))}
              </div>
              <div className="space-y-1">
                {SHELL_PARTS.map(({ key, label }) => (
                  <TriStateRow
                    key={key}
                    label={label}
                    value={shell[key]}
                    onChange={(mode) => setShellPart(key, mode)}
                  />
                ))}
              </div>
            </CollapsibleSection>

            <CollapsibleSection title="Interior & Roof X-Ray" defaultOpen>
              <div className="space-y-1">
                <TriStateRow
                  label="Sofa Cushions"
                  value={sofaCushionsMode}
                  onChange={setSofaCushionsMode}
                />
                <TriStateRow
                  label="Sofa Boxes"
                  value={sofaBoxesMode}
                  onChange={setSofaBoxesMode}
                />
                <TriStateRow
                  label="Alu Roof Rack"
                  value={solarRackMode}
                  onChange={setSolarRackMode}
                />
                <TriStateRow
                  label="Wind Deflectors"
                  value={windDeflectorsMode}
                  onChange={setWindDeflectorsMode}
                />
                <TriStateRow
                  label="Solar Panels"
                  value={solarPanelsMode}
                  onChange={setSolarPanelsMode}
                />
              </div>
            </CollapsibleSection>

            <CollapsibleSection title="Floor & Envelope" defaultOpen>
              <SegmentedControl
                label="Cargo Floor"
                options={[
                  { id: 'on', label: 'On' },
                  { id: 'off', label: 'Off' },
                ]}
                value={showFloor ? 'on' : 'off'}
                onChange={(v) => setShowFloor(v === 'on')}
              />
              {showFloor && (
                <div className="space-y-1.5 rounded-md bg-slate-950/50 p-2 ring-1 ring-slate-800/80">
                  <SegmentedControl
                    label="Subfloor Ply"
                    options={[
                      { id: '6', label: '6 mm' },
                      { id: '12', label: '12 mm' },
                    ]}
                    value={String(subfloorThickness)}
                    onChange={(v) => setSubfloorThickness(Number(v) as SubfloorThickness)}
                  />
                  <div className="flex items-center justify-between font-mono text-[10px] text-slate-400">
                    <span>
                      {subfloorThickness} + {coverMm} ={' '}
                      <span className="text-sky-300">{floorMm} mm</span>
                    </span>
                    <span>{headroomMm.toLocaleString()} mm clear</span>
                  </div>
                </div>
              )}
              <div className="grid grid-cols-3 gap-1">
                <ToggleChip
                  label="Wall Ply"
                  active={showWallLining}
                  onClick={() => setShowWallLining(!showWallLining)}
                />
                <ToggleChip
                  label="Ceiling"
                  active={showCeilingLining}
                  onClick={() => setShowCeilingLining(!showCeilingLining)}
                />
                <ToggleChip
                  label="Insulation"
                  active={showInsulation}
                  onClick={() => setShowInsulation(!showInsulation)}
                />
              </div>
            </CollapsibleSection>

            <CollapsibleSection
              title="L-Track & Roof Solar"
              icon={<Sun className="h-3 w-3" />}
              defaultOpen={false}
            >
              <SegmentedControl
                label="L-Track System"
                options={[
                  { id: 'on', label: 'On' },
                  { id: 'off', label: 'Off' },
                ]}
                value={showLTrack ? 'on' : 'off'}
                onChange={(v) => setShowLTrack(v === 'on')}
              />
              {showLTrack && (
                <div className="grid grid-cols-3 gap-1">
                  <ToggleChip
                    label="Floor"
                    active={lTrackFloor}
                    onClick={() => setLTrackFloor(!lTrackFloor)}
                  />
                  <ToggleChip
                    label="Walls"
                    active={lTrackWalls}
                    onClick={() => setLTrackWalls(!lTrackWalls)}
                  />
                  <ToggleChip
                    label="Ceiling"
                    active={lTrackCeiling}
                    onClick={() => setLTrackCeiling(!lTrackCeiling)}
                  />
                </div>
              )}

              <div className="border-t border-slate-800/70 pt-2">
                <SegmentedControl<SolarLayoutId>
                  label="Roof Solar Array"
                  options={SOLAR_OPTIONS}
                  value={solarLayoutId}
                  onChange={setSolarLayoutId}
                />
                <div className="mt-1 flex items-center justify-between text-[10px] text-slate-400">
                  <span>{roofLayout.summaryLabel}</span>
                  <span className="font-mono text-sky-300">{roofLayout.totalWatts} W</span>
                </div>
              </div>
            </CollapsibleSection>
          </>
        )}

        {/* ================= TAB 3: STYLE ================= */}
        {activeTab === 'style' && (
          <>
            <CollapsibleSection title="Shell & Floor" defaultOpen>
              <SwatchGrid<LiningMaterial>
                label={`Wall Lining${showWallLining ? '' : ' (hidden)'}`}
                options={LINING_OPTIONS}
                value={wallMaterial}
                onChange={setWallMaterial}
                columns={3}
              />
              <SwatchGrid<LiningMaterial>
                label={`Ceiling Lining${showCeilingLining ? '' : ' (hidden)'}`}
                options={LINING_OPTIONS}
                value={ceilingMaterial}
                onChange={setCeilingMaterial}
                columns={3}
              />
              <SwatchGrid<FloorMaterial>
                label={`Floor Finish${showFloor ? '' : ' (hidden)'}`}
                options={FLOOR_MATERIAL_ORDER.map((m) => ({
                  id: m,
                  label: FLOOR_MATERIAL_META[m].shortLabel,
                  color: FLOOR_MATERIAL_META[m].swatch,
                  title: FLOOR_MATERIAL_META[m].description,
                }))}
                value={floorMaterial}
                onChange={setFloorMaterial}
                columns={3}
              />
            </CollapsibleSection>

            <CollapsibleSection title="Wood & Cabinetry" defaultOpen>
              <SwatchGrid<PlyFinish>
                label="General Ply Coat"
                options={PLY_OPTIONS}
                value={plyFinish}
                onChange={setPlyFinish}
                columns={3}
              />
              <SwatchGrid<PlyFinish>
                label="Lounge Bench Ply"
                options={PLY_OPTIONS}
                value={benchPlyFinish}
                onChange={setBenchPlyFinish}
                columns={3}
              />
              <SwatchGrid<KitchenFinish>
                label="Kitchen Cabinet"
                options={KITCHEN_OPTIONS}
                value={kitchenFinish}
                onChange={setKitchenFinish}
                columns={2}
              />
              <SwatchGrid<WorktopFinish>
                label="Countertop"
                options={WORKTOP_OPTIONS}
                value={worktopFinish}
                onChange={setWorktopFinish}
                columns={3}
              />
              <SwatchGrid<WorktopFinish>
                label="Tabletop"
                options={WORKTOP_OPTIONS}
                value={tableFinish}
                onChange={setTableFinish}
                columns={3}
              />
            </CollapsibleSection>

            <CollapsibleSection title="Upholstery & Hardware" defaultOpen>
              <SwatchGrid<CushionMaterial>
                label="Cushion Upholstery"
                options={(['slate', 'graphite', 'olive', 'tan'] as CushionMaterial[]).map((m) => ({
                  id: m,
                  label: CUSHION_MATERIAL_META[m].label,
                  color: CUSHION_MATERIAL_META[m].color,
                }))}
                value={cushionMaterial}
                onChange={setCushionMaterial}
                columns={2}
              />
              <SwatchGrid<LTrackFinish>
                label="L-Track Finish"
                options={(['aluminium', 'black'] as LTrackFinish[]).map((f) => ({
                  id: f,
                  label: LTRACK_FINISH_META[f].label,
                  color: LTRACK_FINISH_META[f].color,
                }))}
                value={lTrackFinish}
                onChange={setLTrackFinish}
                columns={2}
              />
              {layoutPreset !== 'transverse' && (
                <SwatchGrid<BunkFrameFinish>
                  label="Bunk Frame"
                  options={(['black', 'aluminium', 'lime', 'ply'] as BunkFrameFinish[]).map((f) => ({
                    id: f,
                    label: BUNK_FRAME_META[f].label,
                    color: BUNK_FRAME_META[f].color,
                  }))}
                  value={bunkFrameFinish}
                  onChange={setBunkFrameFinish}
                  columns={2}
                />
              )}
            </CollapsibleSection>

            <CollapsibleSection
              title="Interior Lighting"
              icon={<Lightbulb className="h-3 w-3" />}
              defaultOpen
              action={
                <button
                  type="button"
                  onClick={() => setAllLights(!anyLightOn)}
                  className="rounded px-1.5 py-0.5 text-[10px] font-medium text-amber-300 hover:bg-amber-500/15"
                >
                  {anyLightOn ? 'All Off' : 'All On'}
                </button>
              }
            >
              <div className="grid grid-cols-3 gap-1">
                <ToggleChip
                  label="Ceiling"
                  active={lightsCeiling}
                  onClick={() => setLightsCeiling(!lightsCeiling)}
                  accent="amber"
                />
                <ToggleChip
                  label="Cabinets"
                  active={lightsCabinets}
                  onClick={() => setLightsCabinets(!lightsCabinets)}
                  accent="amber"
                />
                <ToggleChip
                  label="Sofas"
                  active={lightsSofas}
                  onClick={() => setLightsSofas(!lightsSofas)}
                  accent="amber"
                />
              </div>
            </CollapsibleSection>
          </>
        )}

        {/* ================= TAB 4: PARTS ================= */}
        {activeTab === 'parts' && (
          <>
            {/* Live Build Summary */}
            <div className="space-y-2 rounded-lg border border-slate-800/80 bg-slate-950/60 p-2.5">
              <div className="grid grid-cols-3 gap-1.5 font-mono text-[10px]">
                <div>
                  <div className="text-[9px] uppercase text-slate-500">Visible</div>
                  <div className="font-medium text-slate-200">
                    {visibleCount}/{components.length}
                  </div>
                </div>
                <div>
                  <div className="text-[9px] uppercase text-slate-500">Est. Cost</div>
                  <div className="font-medium text-emerald-300">
                    {formatGbp(totalCostGbp, totalHasEstimate)}
                  </div>
                </div>
                <div>
                  <div className="text-[9px] uppercase text-slate-500">Dry Wt.</div>
                  <div className="font-medium text-amber-300">~{totalWeightKg} kg</div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 border-t border-slate-800/80 pt-2">
                <button
                  type="button"
                  onClick={() => setAllComponentsVisible(!anyVisible)}
                  className="flex flex-1 items-center justify-center gap-1 rounded-md border border-slate-700/80 bg-slate-800/60 py-1 text-[10px] font-medium text-slate-200 hover:border-sky-500/40 hover:text-sky-300"
                >
                  {anyVisible ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                  {anyVisible ? 'Hide all' : 'Show all'}
                </button>
                <button
                  type="button"
                  onClick={resetLayout}
                  className="flex flex-1 items-center justify-center gap-1 rounded-md border border-slate-700/80 bg-slate-800/60 py-1 text-[10px] font-medium text-slate-300 hover:border-amber-500/40 hover:text-amber-200"
                  title="Reset all component positions and visibility for this layout"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset layout
                </button>
              </div>
            </div>

            {/* eSprinter Payload & Axle Balance */}
            <CollapsibleSection
              title="Payload & Axle Balance"
              icon={<Scale className="h-3 w-3" />}
              defaultOpen
              badge={
                <span className={`font-mono text-[9px] font-semibold ${payloadTextColor}`}>
                  {Math.round(payload.utilizationPct)}%
                </span>
              }
            >
              <div className="grid grid-cols-2 gap-1.5">
                <SegmentedControl<'1' | '2' | '3'>
                  label="Adults"
                  options={[
                    { id: '1', label: '1' },
                    { id: '2', label: '2' },
                    { id: '3', label: '3' },
                  ]}
                  value={String(payloadAdults) as '1' | '2' | '3'}
                  onChange={(v) => setPayloadAdults(Number(v) as 1 | 2 | 3)}
                />
                <SegmentedControl
                  label="Water"
                  options={[
                    { id: 'dry', label: 'Dry' },
                    { id: 'wet', label: 'Full' },
                  ]}
                  value={payloadWetWater ? 'wet' : 'dry'}
                  onChange={(v) => setPayloadWetWater(v === 'wet')}
                />
              </div>
              <div className="rounded-md bg-slate-950/60 px-2 py-1 text-[9px] text-slate-400 ring-1 ring-slate-800/80">
                Gen1 55 kWh FWD (UK 3,500 kg GVW · 731 kg nominal payload; 75 kg driver included in 2,769 kg MIRO).
              </div>

              {/* Total Payload Progress Bar */}
              <div className="space-y-1">
                <div className="flex items-center justify-between font-mono text-[10px]">
                  <span className={`font-semibold ${payloadTextColor}`}>
                    {payload.totalKg} / {payloadLimitKg} kg
                  </span>
                  <span className="text-slate-400">
                    {payload.remainingKg >= 0
                      ? `${payload.remainingKg} kg left`
                      : `${Math.abs(payload.remainingKg)} kg over`}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all ${payloadBarColor}`}
                    style={{ width: `${Math.min(100, payload.utilizationPct)}%` }}
                  />
                </div>
              </div>

              {/* Itemized Mass Breakdown */}
              <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 rounded-md bg-slate-950/55 px-2 py-1.5 font-mono text-[9px] text-slate-400">
                <div className="flex justify-between">
                  <span>Parts</span>
                  <span className="text-slate-200">{payload.componentsDryKg} kg</span>
                </div>
                <div className="flex justify-between">
                  <span>Shell/Lining</span>
                  <span className="text-slate-200">{payload.envelopeKg} kg</span>
                </div>
                <div className="flex justify-between">
                  <span>Water</span>
                  <span className="text-sky-300">{payload.waterKg} kg</span>
                </div>
                <div className="flex justify-between" title="Additional passengers beyond 75 kg driver in MIRO + 25 kg gear per adult">
                  <span>Pass.+Gear</span>
                  <span className="text-slate-200">
                    {payload.passengersKg + payload.gearKg} kg
                  </span>
                </div>
              </div>

              {/* Front / Rear Axle Balance */}
              <div className="space-y-1">
                <div className="flex items-center justify-between font-mono text-[9px] text-slate-400">
                  <span>Front {payload.frontAxlePct}%</span>
                  <span>Axle Balance</span>
                  <span>Rear {payload.rearAxlePct}%</span>
                </div>
                <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full bg-sky-400 transition-all"
                    style={{ width: `${payload.frontAxlePct}%` }}
                  />
                  <div
                    className="h-full bg-amber-400 transition-all"
                    style={{ width: `${payload.rearAxlePct}%` }}
                  />
                </div>
              </div>
            </CollapsibleSection>

            {/* Category-Grouped BOM */}
            {groupedCategories.map((cat) => (
              <CollapsibleSection
                key={cat.category}
                title={cat.label}
                defaultOpen
                badge={
                  <div className="flex items-center gap-1.5 font-mono text-[9px]">
                    {cat.subtotal > 0 && (
                      <span className="text-emerald-300">{formatGbp(cat.subtotal)}</span>
                    )}
                    <span className="rounded bg-slate-800 px-1 py-0.5 text-slate-400">
                      {cat.count}
                    </span>
                  </div>
                }
              >
                <div className="space-y-1">
                  {cat.groups.map((group) => {
                    const rep = group.representative;
                    return (
                      <div
                        key={group.key}
                        onClick={() =>
                          selectComponent(group.isSelected ? null : rep.id)
                        }
                        className={`flex cursor-pointer items-center justify-between gap-1.5 rounded-md border px-2 py-1.5 transition-colors ${
                          group.isSelected
                            ? 'border-sky-500/60 bg-sky-500/10'
                            : 'border-slate-800/70 bg-slate-950/50 hover:border-slate-700 hover:bg-slate-800/60'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="h-2 w-2 shrink-0 rounded-sm ring-1 ring-white/20"
                              style={{ backgroundColor: rep.color }}
                            />
                            <span
                              className={`truncate text-[11px] font-medium ${
                                group.anyVisible
                                  ? 'text-slate-200'
                                  : 'text-slate-500 line-through'
                              }`}
                            >
                              {group.name}
                            </span>
                            {group.count > 1 && (
                              <span className="shrink-0 rounded bg-sky-500/15 px-1 py-0.5 font-mono text-[9px] font-semibold text-sky-300">
                                ×{group.count}
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 pl-3.5 font-mono text-[9px] text-slate-400">
                            <span>
                              {rep.dimensions.width}×{rep.dimensions.depth}×{rep.dimensions.height}
                            </span>
                            {group.combinedPrice !== null && (
                              <span className="rounded bg-emerald-500/15 px-1 py-0.2 text-emerald-300 ring-1 ring-emerald-500/25">
                                {formatGbp(group.combinedPrice, group.priceEstimate)}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Quick X-Ray + Hide */}
                        <div className="flex shrink-0 items-center gap-0.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setGroupMode(group, group.isXray ? 'solid' : 'xray');
                            }}
                            className={`rounded p-1 transition-colors ${
                              group.isXray
                                ? 'bg-sky-500/20 text-sky-300'
                                : 'text-slate-500 hover:bg-slate-800 hover:text-slate-200'
                            }`}
                            title={group.isXray ? 'Switch to Solid' : 'Switch to X-Ray'}
                          >
                            <Scan className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setGroupMode(group, group.allVisible ? 'hidden' : 'solid');
                            }}
                            className="rounded p-1 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100"
                            title={group.allVisible ? 'Hide' : 'Show'}
                          >
                            {group.anyVisible ? (
                              <Eye className="h-3 w-3" />
                            ) : (
                              <EyeOff className="h-3 w-3 text-slate-600" />
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CollapsibleSection>
            ))}
          </>
        )}
      </div>

      {/* Persistence Footer */}
      <div className="flex items-center justify-between gap-2 border-t border-slate-800/80 bg-slate-950/60 px-2.5 py-1.5">
        <span className="text-[10px] text-slate-500">Settings auto-saved</span>
        <button
          type="button"
          onClick={() => {
            if (!confirmReset) {
              setConfirmReset(true);
              if (resetTimerRef.current !== null) {
                window.clearTimeout(resetTimerRef.current);
              }
              resetTimerRef.current = window.setTimeout(() => {
                setConfirmReset(false);
                resetTimerRef.current = null;
              }, 3000);
              return;
            }
            if (resetTimerRef.current !== null) {
              window.clearTimeout(resetTimerRef.current);
              resetTimerRef.current = null;
            }
            setConfirmReset(false);
            resetAllSettings();
          }}
          className={`flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
            confirmReset
              ? 'bg-rose-500/20 text-rose-300 ring-1 ring-rose-500/40'
              : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
          }`}
          title="Clear saved settings and restore all defaults"
        >
          <RotateCcw className="h-3 w-3" />
          <span>{confirmReset ? 'Confirm reset?' : 'Reset all'}</span>
        </button>
      </div>
    </aside>
  );
}
