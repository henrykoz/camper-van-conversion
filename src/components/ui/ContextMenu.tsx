import { useEffect } from 'react';
import { Eye, Info, Palette, X } from 'lucide-react';
import {
  CamperComponent,
  CATEGORY_LABELS,
} from '../../data/starterComponents';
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

/** Returns estimated thickness & weight (kg) for any camper component. */
function getEstimatedSpecs(item: CamperComponent): {
  thickness: string;
  weightKg: string;
  materialNote: string;
} {
  const { width, depth, height } = item.dimensions;
  const volLiters = (width * depth * height) / 1_000_000;

  switch (item.visualType) {
    case 'table':
      return {
        thickness: '25 mm tabletop',
        weightKg: `~${(width * depth * 0.000018 + 3.2).toFixed(1)} kg (incl. arm)`,
        materialNote: 'Solid oak / laminate top with anodized aluminium Lagun arm',
      };
    case 'galley':
    case 'storagePod':
      return {
        thickness: '40 mm worktop · 18 mm carcass',
        weightKg: `~${Math.round(volLiters * 0.065 + 10)} kg`,
        materialNote: 'Marine-ply / slate carcass with hardwood or laminate top',
      };
    case 'fridgeUnit':
      return {
        thickness: '40 mm worktop · 18 mm housing',
        weightKg: '~28.5 kg (incl. 16.5 kg fridge)',
        materialNote: 'LIKEEM 59L compressor fridge built into 880 mm cabinet',
      };
    case 'fridge':
      return {
        thickness: 'Insulated cabinet walls (~40 mm)',
        weightKg: '~16.5 kg (empty)',
        materialNote: 'LIKEEM 59L 12V/24V dual-zone compressor fridge/freezer',
      };
    case 'overheadCabinet':
    case 'bungeeRack':
      return {
        thickness: '18 mm marine ply',
        weightKg: `~${(volLiters * 0.06 + 3.5).toFixed(1)} kg`,
        materialNote: 'Tapered upper locker contoured to eSprinter H2 wall',
      };
    case 'bench':
      return {
        thickness: '18 mm ply base · 130 mm foam',
        weightKg: `~${Math.round(volLiters * 0.048 + 6)} kg`,
        materialNote: 'Marine-ply storage box + high-density upholstered foam',
      };
    case 'lounge':
      return {
        thickness: '18 mm ply base · 130 mm foam',
        weightKg: '~62 kg (incl. table & infill)',
        materialNote: 'Convertible L-sofa with high-density foam & ply storage',
      };
    case 'infill':
      return {
        thickness: '130 mm mattress · 20 mm slats',
        weightKg: '~11 kg',
        materialNote: 'Removable wall armrest laid flat over slatted frame',
      };
    case 'bed':
      return {
        thickness: '18 mm ply deck · 120 mm mattress',
        weightKg: '~38 kg',
        materialNote: 'Elevated transverse platform + foam mattress',
      };
    case 'waterTank':
      return {
        thickness: '6 mm MDPE tank wall',
        weightKg: '~8 kg empty · ~104 kg full',
        materialNote: 'Food-grade baffled fresh water tank',
      };
    case 'waterPump':
      return {
        thickness: 'Compact 12V diaphragm body',
        weightKg: '~1.8 kg',
        materialNote: 'Shurflo / Seaflo-class pressurized fresh water pump',
      };
    case 'waterHeater':
      return {
        thickness: 'Insulated steel casing',
        weightKg: '~3.5 kg dry · ~13.5 kg full',
        materialNote: 'FVSTR 10L 12V DC / 230V AC dual-power water heater',
      };
    case 'electrical':
      return {
        thickness: '15 mm ply enclosure',
        weightKg: '~36 kg (est. w/ LiFePO4 bank)',
        materialNote: 'Battery bank, MPPT solar controller & inverter bay',
      };
    case 'boxioToilet':
      return {
        thickness: 'Recycled PP Eurobox (400 × 300 × 280 mm)',
        weightKg: '~3.9 kg empty',
        materialNote:
          'BOXIO Urine Diverting Toilet Starter Set (5 L urine canister + 5.7 L solids container, hemp litter & bio-bags)',
      };
    default:
      return {
        thickness: '—',
        weightKg: `~${Math.max(1, Math.round(volLiters * 0.05))} kg`,
        materialNote: 'Camper conversion component',
      };
  }
}

function SwatchGroup<T extends string>({
  title,
  options,
  value,
  onChange,
}: {
  title: string;
  options: { id: T; label: string; color: string }[];
  value: T;
  onChange: (val: T) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-slate-400">
        <Palette className="h-3 w-3" />
        {title}
      </div>
      <div className="flex flex-wrap gap-1">
        {options.map((opt) => {
          const active = value === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChange(opt.id)}
              className={`flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-medium transition-colors ${
                active
                  ? 'bg-sky-500/20 text-sky-200 ring-1 ring-sky-400/50'
                  : 'bg-slate-800/70 text-slate-300 hover:bg-slate-700/80'
              }`}
            >
              <span
                className="h-2.5 w-2.5 rounded-full ring-1 ring-white/25"
                style={{ backgroundColor: opt.color }}
              />
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function ContextMenu() {
  const {
    components,
    contextMenu,
    closeContextMenu,
    detailsComponentId,
    setDetailsComponentId,
    itemModes,
    setItemMode,
    plyFinish,
    setPlyFinish,
    cabDividerMode,
    setCabDividerMode,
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
    layoutPreset,
    toiletSlidOut,
    setToiletSlidOut,
  } = useVanStore();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeContextMenu();
        setDetailsComponentId(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [closeContextMenu, setDetailsComponentId]);

  const isDivider = contextMenu?.componentId === 'cab-divider';
  const menuItem = contextMenu && !isDivider
    ? components.find((c) => c.id === contextMenu.componentId) ?? null
    : null;
  const detailsItem = detailsComponentId
    ? components.find((c) => c.id === detailsComponentId) ?? null
    : null;

  const activeMode: ShellVisibilityMode = menuItem
    ? !menuItem.visible
      ? 'hidden'
      : itemModes[menuItem.id] ?? 'solid'
    : 'solid';

  // Clamp right-click menu cleanly inside the viewport
  const menuW = 248;
  const menuLeft = contextMenu
    ? Math.min(contextMenu.x, window.innerWidth - menuW - 12)
    : 0;
  const menuTop = contextMenu
    ? Math.min(contextMenu.y, window.innerHeight - 320)
    : 0;

  return (
    <>
      {/* Click-away backdrop for right-click menu on the Cab Divider & Over-Cab Shelf */}
      {contextMenu && isDivider && (
        <div
          className="fixed inset-0 z-40"
          onClick={closeContextMenu}
          onContextMenu={(e) => {
            e.preventDefault();
            closeContextMenu();
          }}
        >
          <div
            style={{ left: Math.max(8, menuLeft), top: Math.max(8, menuTop), width: menuW }}
            className="fixed space-y-2.5 rounded-xl border border-slate-700/90 bg-slate-900/95 p-3 shadow-2xl backdrop-blur-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-2">
              <div className="min-w-0">
                <div className="text-[10px] font-medium uppercase tracking-wider text-sky-400">
                  Cab Partition
                </div>
                <div className="truncate text-xs font-semibold text-slate-100">
                  Divider &amp; Over-Cab Shelf
                </div>
              </div>
              <button
                type="button"
                onClick={closeContextMenu}
                className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-slate-400">
                <Eye className="h-3 w-3" />
                Display
              </div>
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-950/70 p-0.5 ring-1 ring-slate-800">
                {(['solid', 'xray', 'hidden'] as ShellVisibilityMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setCabDividerMode(m)}
                    className={`rounded-md py-1 text-[10px] font-medium capitalize transition-colors ${
                      cabDividerMode === m
                        ? 'bg-sky-500/20 text-sky-300'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {m === 'xray' ? 'X-Ray' : m === 'hidden' ? 'Hide' : 'Solid'}
                  </button>
                ))}
              </div>
            </div>
            <SwatchGroup<PlyFinish>
              title="Wood Coat"
              options={(['natural', 'clearCoat', 'lightWash'] as PlyFinish[]).map((f) => ({
                id: f,
                label: PLY_FINISH_META[f].label,
                color: PLY_FINISH_META[f].color,
              }))}
              value={plyFinish}
              onChange={setPlyFinish}
            />
          </div>
        </div>
      )}

      {/* Click-away backdrop for right-click menu */}
      {contextMenu && menuItem && (
        <div
          className="fixed inset-0 z-40"
          onClick={closeContextMenu}
          onContextMenu={(e) => {
            e.preventDefault();
            closeContextMenu();
          }}
        >
          <div
            style={{ left: Math.max(8, menuLeft), top: Math.max(8, menuTop), width: menuW }}
            className="fixed space-y-2.5 rounded-xl border border-slate-700/90 bg-slate-900/95 p-3 shadow-2xl backdrop-blur-md"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-2">
              <div className="min-w-0">
                <div className="text-[10px] font-medium uppercase tracking-wider text-sky-400">
                  {CATEGORY_LABELS[menuItem.category]}
                </div>
                <div className="truncate text-xs font-semibold text-slate-100">
                  {menuItem.name}
                </div>
              </div>
              <button
                type="button"
                onClick={closeContextMenu}
                className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Per-Item Visibility / X-Ray */}
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-slate-400">
                <Eye className="h-3 w-3" />
                Display
              </div>
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-950/70 p-0.5 ring-1 ring-slate-800">
                {(['solid', 'xray', 'hidden'] as ShellVisibilityMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setItemMode(menuItem.id, m)}
                    className={`rounded-md py-1 text-[10px] font-medium capitalize transition-colors ${
                      activeMode === m
                        ? 'bg-sky-500/20 text-sky-300'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {m === 'xray' ? 'X-Ray' : m === 'hidden' ? 'Hide' : 'Solid'}
                  </button>
                ))}
              </div>
            </div>

            {/* Contextual Material Pickers */}
            {(menuItem.visualType === 'galley' || menuItem.visualType === 'storagePod') && (
              <>
                <SwatchGroup<WorktopFinish>
                  title="Countertop"
                  options={(['oak', 'walnut', 'birch', 'slate', 'white'] as WorktopFinish[]).map(
                    (f) => ({ id: f, label: WORKTOP_FINISH_META[f].label, color: WORKTOP_FINISH_META[f].color }),
                  )}
                  value={worktopFinish}
                  onChange={setWorktopFinish}
                />
                <SwatchGroup<KitchenFinish>
                  title="Cabinet Finish"
                  options={(['darkSlate', 'natural', 'clearCoat', 'lightWash'] as KitchenFinish[]).map(
                    (f) => ({ id: f, label: KITCHEN_FINISH_META[f].label, color: KITCHEN_FINISH_META[f].color }),
                  )}
                  value={kitchenFinish}
                  onChange={setKitchenFinish}
                />
              </>
            )}

            {menuItem.visualType === 'fridgeUnit' && (
              <>
                <SwatchGroup<WorktopFinish>
                  title="Countertop"
                  options={(['oak', 'walnut', 'birch', 'slate', 'white'] as WorktopFinish[]).map(
                    (f) => ({ id: f, label: WORKTOP_FINISH_META[f].label, color: WORKTOP_FINISH_META[f].color }),
                  )}
                  value={worktopFinish}
                  onChange={setWorktopFinish}
                />
                <SwatchGroup<KitchenFinish>
                  title="Cabinet Finish"
                  options={(['darkSlate', 'natural', 'clearCoat', 'lightWash'] as KitchenFinish[]).map(
                    (f) => ({ id: f, label: KITCHEN_FINISH_META[f].label, color: KITCHEN_FINISH_META[f].color }),
                  )}
                  value={kitchenFinish}
                  onChange={setKitchenFinish}
                />
              </>
            )}

            {menuItem.visualType === 'table' && (
              <SwatchGroup<WorktopFinish>
                title="Tabletop Finish"
                options={(['oak', 'walnut', 'birch', 'slate', 'white'] as WorktopFinish[]).map(
                  (f) => ({ id: f, label: WORKTOP_FINISH_META[f].label, color: WORKTOP_FINISH_META[f].color }),
                )}
                value={tableFinish}
                onChange={setTableFinish}
              />
            )}

            {(menuItem.visualType === 'bench' ||
              menuItem.visualType === 'lounge' ||
              menuItem.visualType === 'infill') && (
              <>
                <SwatchGroup<CushionMaterial>
                  title="Upholstery"
                  options={(['slate', 'graphite', 'olive', 'tan'] as CushionMaterial[]).map(
                    (m) => ({
                      id: m,
                      label: CUSHION_MATERIAL_META[m].label,
                      color: CUSHION_MATERIAL_META[m].color,
                    }),
                  )}
                  value={cushionMaterial}
                  onChange={setCushionMaterial}
                />
                <SwatchGroup<PlyFinish>
                  title="Lounge Bench Ply"
                  options={(['natural', 'clearCoat', 'lightWash'] as PlyFinish[]).map((f) => ({
                    id: f,
                    label: PLY_FINISH_META[f].label,
                    color: PLY_FINISH_META[f].color,
                  }))}
                  value={benchPlyFinish}
                  onChange={setBenchPlyFinish}
                />
              </>
            )}

            {(menuItem.visualType === 'overheadCabinet' ||
              menuItem.visualType === 'bungeeRack' ||
              menuItem.visualType === 'bed') && (
              <SwatchGroup<PlyFinish>
                title="Wood Coat"
                options={(['natural', 'clearCoat', 'lightWash'] as PlyFinish[]).map((f) => ({
                  id: f,
                  label: PLY_FINISH_META[f].label,
                  color: PLY_FINISH_META[f].color,
                }))}
                value={plyFinish}
                onChange={setPlyFinish}
              />
            )}

            {menuItem.visualType === 'boxioToilet' && layoutPreset === 'lengthwise-twin' && (
              <>
                <div className="space-y-1">
                  <div className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                    Sofa Drawer
                  </div>
                  <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-950/70 p-0.5 ring-1 ring-slate-800">
                    {(
                      [
                        { out: false, label: 'Stowed' },
                        { out: true, label: 'Slide Out' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => setToiletSlidOut(opt.out)}
                        className={`rounded-md py-1 text-[10px] font-medium transition-colors ${
                          toiletSlidOut === opt.out
                            ? 'bg-sky-500/20 text-sky-300'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
                <SwatchGroup<PlyFinish>
                  title="Drawer Front Ply"
                  options={(['natural', 'clearCoat', 'lightWash'] as PlyFinish[]).map((f) => ({
                    id: f,
                    label: PLY_FINISH_META[f].label,
                    color: PLY_FINISH_META[f].color,
                  }))}
                  value={benchPlyFinish}
                  onChange={setBenchPlyFinish}
                />
              </>
            )}

            {/* Show Product Details */}
            <button
              type="button"
              onClick={() => setDetailsComponentId(menuItem.id)}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-800/70 py-1.5 text-[11px] font-medium text-slate-200 transition-colors hover:border-sky-500/50 hover:text-sky-300"
            >
              <Info className="h-3.5 w-3.5" />
              Show Product Details
            </button>
          </div>
        </div>
      )}

      {/* Floating Product Details Card */}
      {detailsItem && (() => {
        const est = getEstimatedSpecs(detailsItem);
        return (
          <div className="fixed bottom-12 left-1/2 z-50 w-80 -translate-x-1/2 rounded-xl border border-slate-700/90 bg-slate-900/95 p-4 shadow-2xl backdrop-blur-md">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-medium text-sky-300">
                    {CATEGORY_LABELS[detailsItem.category]}
                  </span>
                  {detailsItem.priceGbp !== undefined && (
                    <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-medium text-emerald-300 ring-1 ring-emerald-500/30">
                      {detailsItem.priceEstimate ? '~' : ''}£
                      {detailsItem.priceGbp.toFixed(detailsItem.priceGbp % 1 === 0 ? 0 : 2)}
                    </span>
                  )}
                </div>
                <h3 className="mt-1 text-sm font-semibold text-slate-100">
                  {detailsItem.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDetailsComponentId(null)}
                className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-lg bg-slate-950/70 p-2 font-mono text-[11px]">
              <div>
                <div className="text-[9px] text-slate-500">WIDTH</div>
                <div className="text-slate-100">{detailsItem.dimensions.width} mm</div>
              </div>
              <div>
                <div className="text-[9px] text-slate-500">DEPTH</div>
                <div className="text-slate-100">{detailsItem.dimensions.depth} mm</div>
              </div>
              <div>
                <div className="text-[9px] text-slate-500">HEIGHT</div>
                <div className="text-slate-100">{detailsItem.dimensions.height} mm</div>
              </div>
            </div>

            <div className="mt-2.5 space-y-1.5 text-[11px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400">Thickness</span>
                <span className="font-mono text-slate-200">{est.thickness}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400">Est. Weight</span>
                <span className="font-mono text-amber-300">{est.weightKg}</span>
              </div>
              <div className="text-[10px] leading-relaxed text-slate-400">
                {est.materialNote}
              </div>
              <div className="border-t border-slate-800 pt-1.5 text-[10px] leading-relaxed text-slate-400">
                {detailsItem.notes}
              </div>
              {detailsItem.productUrl && (
                <a
                  href={detailsItem.productUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block pt-1 text-[11px] text-sky-400 underline-offset-2 hover:underline"
                >
                  {detailsItem.productUrl.includes('amazon.')
                    ? 'View on Amazon UK ↗'
                    : detailsItem.productUrl.includes('boxio.uk')
                      ? 'View on BOXIO UK ↗'
                      : 'View product ↗'}
                </a>
              )}
            </div>
          </div>
        );
      })()}
    </>
  );
}
