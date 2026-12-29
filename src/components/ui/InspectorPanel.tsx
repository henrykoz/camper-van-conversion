import { RotateCcw, X } from 'lucide-react';
import { CATEGORY_LABELS } from '../../data/starterComponents';
import { formatGbp, getEstimatedSpecs } from '../../data/componentSpecs';
import { ShellVisibilityMode, useVanStore } from '../../store/useVanStore';
import {
  CUSHION_MATERIAL_META,
  CushionMaterial,
  KITCHEN_FINISH_META,
  KitchenFinish,
  PLY_FINISH_META,
  PlyFinish,
  WORKTOP_FINISH_META,
  WorktopFinish,
} from '../scene/PlyLining';
import { SegmentedControl, SwatchGrid, VISIBILITY_MODES } from './controls';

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

const PLY_OPTIONS: { id: PlyFinish; label: string; color: string }[] = (
  ['natural', 'clearCoat', 'lightWash'] as PlyFinish[]
).map((f) => ({
  id: f,
  label: PLY_FINISH_META[f].label,
  color: PLY_FINISH_META[f].color,
}));

const CUSHION_OPTIONS: { id: CushionMaterial; label: string; color: string }[] = (
  ['slate', 'graphite', 'olive', 'tan'] as CushionMaterial[]
).map((m) => ({
  id: m,
  label: CUSHION_MATERIAL_META[m].label,
  color: CUSHION_MATERIAL_META[m].color,
}));

export function InspectorPanel() {
  const {
    uiHidden,
    components,
    selectedComponentId,
    selectComponent,
    itemModes,
    setItemMode,
    updateComponentPosition,
    resetComponentPosition,
    layoutPreset,
    bedExpanded,
    setBedExpanded,
    tableExpanded,
    setTableExpanded,
    galleyExtensionOpen,
    setGalleyExtensionOpen,
    sinkCoverOn,
    setSinkCoverOn,
    toiletSlidOut,
    setToiletSlidOut,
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
    constructionMode,
  } = useVanStore();

  if (uiHidden || !selectedComponentId) return null;

  const selected = components.find((c) => c.id === selectedComponentId);
  if (!selected) return null;

  const est = getEstimatedSpecs(selected, constructionMode);
  const activeMode: ShellVisibilityMode = !selected.visible
    ? 'hidden'
    : itemModes[selected.id] ?? 'solid';

  const hasWorktop =
    selected.visualType === 'galley' ||
    selected.visualType === 'storagePod' ||
    selected.visualType === 'fridgeUnit';
  const hasBench =
    selected.visualType === 'bench' ||
    selected.visualType === 'lounge' ||
    selected.visualType === 'infill';
  const hasGeneralPly =
    selected.visualType === 'overheadCabinet' ||
    selected.visualType === 'bungeeRack' ||
    selected.visualType === 'wardrobe' ||
    selected.visualType === 'bed';
  const isToiletInLongTwin =
    selected.visualType === 'boxioToilet' && layoutPreset === 'lengthwise-twin';
  const isBedTransformable =
    (selected.visualType === 'infill' || selected.visualType === 'lounge') &&
    (layoutPreset === 'lengthwise-twin' || layoutPreset === 'front-lounge');

  return (
    <aside className="fixed right-3 top-[4.5rem] z-20 flex max-h-[calc(100vh-8.5rem)] w-72 flex-col overflow-hidden rounded-xl border border-slate-800/90 bg-slate-900/90 shadow-2xl backdrop-blur-md">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 border-b border-slate-800/80 bg-slate-950/60 px-3.5 py-2.5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-medium text-sky-300">
              {CATEGORY_LABELS[selected.category]}
            </span>
            {selected.priceGbp !== undefined && (
              <span
                className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-medium text-emerald-300 ring-1 ring-emerald-500/30"
                title={selected.priceEstimate ? 'Estimated UK price' : 'Listed UK price'}
              >
                {formatGbp(selected.priceGbp, selected.priceEstimate)}
              </span>
            )}
          </div>
          <h2 className="mt-1 text-xs font-semibold leading-snug text-slate-100">
            {selected.name}
          </h2>
          {selected.productUrl && (
            <a
              href={selected.productUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-0.5 inline-block text-[10px] text-sky-400 underline-offset-2 hover:underline"
            >
              {selected.productUrl.includes('amazon.')
                ? 'View on Amazon UK ↗'
                : selected.productUrl.includes('boxio.uk')
                  ? 'View on BOXIO UK ↗'
                  : 'View product ↗'}
            </a>
          )}
        </div>
        <button
          type="button"
          onClick={() => selectComponent(null)}
          className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100"
          title="Close inspector (Esc)"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 space-y-3 overflow-y-auto p-3.5">
        {/* Display Mode */}
        <SegmentedControl<ShellVisibilityMode>
          label="Display"
          options={VISIBILITY_MODES}
          value={activeMode}
          onChange={(mode) => setItemMode(selected.id, mode)}
        />

        {/* Contextual Quick Action */}
        {isToiletInLongTwin && (
          <SegmentedControl
            label="Sofa Drawer"
            options={[
              { id: 'stowed', label: 'Stowed' },
              { id: 'out', label: 'Slide Out' },
            ]}
            value={toiletSlidOut ? 'out' : 'stowed'}
            onChange={(v) => setToiletSlidOut(v === 'out')}
            accent="amber"
          />
        )}

        {isBedTransformable && (
          <SegmentedControl
            label={layoutPreset === 'front-lounge' ? 'Front Lounge Mode' : 'Middle Section Mode'}
            options={[
              { id: 'sofa', label: 'Sofa' },
              { id: 'bed', label: 'Double Bed' },
            ]}
            value={bedExpanded ? 'bed' : 'sofa'}
            onChange={(v) => setBedExpanded(v === 'bed')}
            accent="amber"
          />
        )}

        {selected.visualType === 'table' && layoutPreset === 'lengthwise-twin' && (
          <SegmentedControl
            label="Table Leaf"
            options={[
              { id: 'compact', label: 'Compact 450' },
              { id: 'bifold', label: 'Bi-Fold 680' },
            ]}
            value={tableExpanded ? 'bifold' : 'compact'}
            onChange={(v) => setTableExpanded(v === 'bifold')}
            accent="amber"
          />
        )}

        {(selected.visualType === 'galley' ||
          (selected.visualType === 'fridgeUnit' &&
            layoutPreset === 'transverse')) && (
          <SegmentedControl
            label={
              layoutPreset === 'transverse'
                ? 'Galley Prep Extension'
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
        )}

        {selected.visualType === 'galley' && (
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
        )}

        {/* Dimensions & Estimated Specs */}
        <div className="space-y-2 rounded-lg border border-slate-800/80 bg-slate-950/55 p-2.5">
          <div className="grid grid-cols-3 gap-1.5 font-mono text-[10px]">
            <div>
              <div className="text-[9px] uppercase text-slate-500">W (X)</div>
              <div className="text-slate-200">{selected.dimensions.width} mm</div>
            </div>
            <div>
              <div className="text-[9px] uppercase text-slate-500">D (Z)</div>
              <div className="text-slate-200">{selected.dimensions.depth} mm</div>
            </div>
            <div>
              <div className="text-[9px] uppercase text-slate-500">H (Y)</div>
              <div className="text-slate-200">{selected.dimensions.height} mm</div>
            </div>
          </div>

          <div className="space-y-1 border-t border-slate-800/70 pt-2 text-[10px]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500">Thickness</span>
              <span className="font-mono text-right text-slate-200">{est.thickness}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500">Est. Weight</span>
              <span className="font-mono text-right text-amber-300">{est.weightKg}</span>
            </div>
            <p className="pt-0.5 leading-relaxed text-slate-400">{est.materialNote}</p>
          </div>

          <p className="border-t border-slate-800/70 pt-2 text-[10px] leading-relaxed text-slate-400">
            {selected.notes}
          </p>
        </div>

        {/* Contextual Finishes */}
        {(hasWorktop ||
          selected.visualType === 'table' ||
          hasBench ||
          hasGeneralPly ||
          isToiletInLongTwin) && (
          <div className="space-y-2 border-t border-slate-800/80 pt-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Finishes
            </div>
            {hasWorktop && (
              <>
                <SwatchGrid
                  label="Countertop"
                  options={WORKTOP_OPTIONS}
                  value={worktopFinish}
                  onChange={setWorktopFinish}
                  columns={3}
                />
                <SwatchGrid
                  label="Cabinet Finish"
                  options={KITCHEN_OPTIONS}
                  value={kitchenFinish}
                  onChange={setKitchenFinish}
                  columns={2}
                />
              </>
            )}
            {selected.visualType === 'table' && (
              <SwatchGrid
                label="Tabletop Finish"
                options={WORKTOP_OPTIONS}
                value={tableFinish}
                onChange={setTableFinish}
                columns={3}
              />
            )}
            {hasBench && (
              <>
                <SwatchGrid
                  label="Upholstery"
                  options={CUSHION_OPTIONS}
                  value={cushionMaterial}
                  onChange={setCushionMaterial}
                  columns={2}
                />
                <SwatchGrid
                  label="Lounge Bench Ply"
                  options={PLY_OPTIONS}
                  value={benchPlyFinish}
                  onChange={setBenchPlyFinish}
                  columns={3}
                />
              </>
            )}
            {hasGeneralPly && (
              <SwatchGrid
                label="Wood Coat"
                options={PLY_OPTIONS}
                value={plyFinish}
                onChange={setPlyFinish}
                columns={3}
              />
            )}
            {isToiletInLongTwin && (
              <SwatchGrid
                label="Drawer Front Ply"
                options={PLY_OPTIONS}
                value={benchPlyFinish}
                onChange={setBenchPlyFinish}
                columns={3}
              />
            )}
          </div>
        )}

        {/* Position Sliders */}
        <div className="space-y-2 border-t border-slate-800/80 pt-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Position (mm)
            </span>
            <button
              type="button"
              onClick={() => resetComponentPosition(selected.id)}
              className="flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-200"
              title="Reset only this item's position"
            >
              <RotateCcw className="h-3 w-3" />
              Reset Item
            </button>
          </div>
          {(
            [
              { axis: 'x', label: 'Left / Right (X)', min: -850, max: 850 },
              { axis: 'z', label: 'Front / Rear (Z)', min: 0, max: 3200 },
              {
                axis: 'y',
                label: 'Height off Floor (Y)',
                min: selected.position.y < 0 ? -350 : 0,
                max: 1950,
              },
            ] as const
          ).map(({ axis, label, min, max }) => (
            <label key={axis} className="block">
              <div className="mb-0.5 flex items-center justify-between text-[10px]">
                <span className="text-slate-400">{label}</span>
                <span className="font-mono text-sky-300">
                  {selected.position[axis]} mm
                </span>
              </div>
              <input
                type="range"
                min={min}
                max={max}
                step={10}
                value={selected.position[axis]}
                onChange={(e) =>
                  updateComponentPosition(selected.id, axis, Number(e.target.value))
                }
                className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-800 accent-sky-400"
              />
            </label>
          ))}
        </div>
      </div>
    </aside>
  );
}
