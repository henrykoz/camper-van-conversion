import { useEffect } from 'react';
import { Eye, Palette, SlidersHorizontal, X } from 'lucide-react';
import { CATEGORY_LABELS } from '../../data/starterComponents';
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

export function ContextMenu() {
  const {
    components,
    contextMenu,
    closeContextMenu,
    selectComponent,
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
    if (!contextMenu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeContextMenu();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [contextMenu, closeContextMenu]);

  if (!contextMenu) return null;

  const isDivider = contextMenu.componentId === 'cab-divider';
  const menuItem = !isDivider
    ? components.find((c) => c.id === contextMenu.componentId) ?? null
    : null;

  if (!isDivider && !menuItem) return null;

  const activeMode: ShellVisibilityMode = menuItem
    ? !menuItem.visible
      ? 'hidden'
      : itemModes[menuItem.id] ?? 'solid'
    : 'solid';

  // Clamp right-click menu cleanly inside the viewport
  const menuW = 248;
  const menuLeft = Math.max(8, Math.min(contextMenu.x, window.innerWidth - menuW - 12));
  const menuTop = Math.max(8, Math.min(contextMenu.y, window.innerHeight - 340));

  return (
    <div
      className="fixed inset-0 z-40"
      onClick={closeContextMenu}
      onContextMenu={(e) => {
        e.preventDefault();
        closeContextMenu();
      }}
    >
      <div
        style={{ left: menuLeft, top: menuTop, width: menuW }}
        className="fixed space-y-2.5 rounded-xl border border-slate-700/90 bg-slate-900/95 p-3 shadow-2xl backdrop-blur-md"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-2">
          <div className="min-w-0">
            <div className="text-[10px] font-medium uppercase tracking-wider text-sky-400">
              {isDivider ? 'Cab Partition' : CATEGORY_LABELS[menuItem!.category]}
            </div>
            <div className="truncate text-xs font-semibold text-slate-100">
              {isDivider ? 'Divider & Over-Cab Shelf' : menuItem!.name}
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

        {/* Display Mode */}
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-slate-400">
            <Eye className="h-3 w-3" />
            Display
          </div>
          <SegmentedControl<ShellVisibilityMode>
            options={VISIBILITY_MODES}
            value={isDivider ? cabDividerMode : activeMode}
            onChange={(m) =>
              isDivider ? setCabDividerMode(m) : setItemMode(menuItem!.id, m)
            }
          />
        </div>

        {/* Cab Divider finish */}
        {isDivider && (
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-slate-400">
              <Palette className="h-3 w-3" />
              Wood Coat
            </div>
            <SwatchGrid
              options={PLY_OPTIONS}
              value={plyFinish}
              onChange={setPlyFinish}
              columns={3}
            />
          </div>
        )}

        {/* Contextual Component Finishes */}
        {menuItem && (
          <>
            {(menuItem.visualType === 'galley' ||
              menuItem.visualType === 'storagePod' ||
              menuItem.visualType === 'fridgeUnit') && (
              <div className="space-y-2">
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
              </div>
            )}

            {menuItem.visualType === 'table' && (
              <SwatchGrid
                label="Tabletop Finish"
                options={WORKTOP_OPTIONS}
                value={tableFinish}
                onChange={setTableFinish}
                columns={3}
              />
            )}

            {(menuItem.visualType === 'bench' ||
              menuItem.visualType === 'lounge' ||
              menuItem.visualType === 'infill') && (
              <div className="space-y-2">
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
              </div>
            )}

            {(menuItem.visualType === 'overheadCabinet' ||
              menuItem.visualType === 'bungeeRack' ||
              menuItem.visualType === 'wardrobe' ||
              menuItem.visualType === 'bed') && (
              <SwatchGrid
                label="Wood Coat"
                options={PLY_OPTIONS}
                value={plyFinish}
                onChange={setPlyFinish}
                columns={3}
              />
            )}

            {menuItem.visualType === 'boxioToilet' && layoutPreset === 'lengthwise-twin' && (
              <div className="space-y-2">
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
                <SwatchGrid
                  label="Drawer Front Ply"
                  options={PLY_OPTIONS}
                  value={benchPlyFinish}
                  onChange={setBenchPlyFinish}
                  columns={3}
                />
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                selectComponent(menuItem.id);
                closeContextMenu();
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-800/70 py-1.5 text-[11px] font-medium text-slate-200 transition-colors hover:border-sky-500/50 hover:text-sky-300"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Open Inspector
            </button>
          </>
        )}
      </div>
    </div>
  );
}
