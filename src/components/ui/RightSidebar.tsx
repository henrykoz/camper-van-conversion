import { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Package,
  RotateCcw,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  LAYOUT_PRESETS,
  LayoutPresetId,
} from '../../data/starterComponents';
import { useVanStore } from '../../store/useVanStore';

const PRESET_ORDER: LayoutPresetId[] = [
  'transverse',
  'lengthwise-twin',
  'front-lounge',
];

function ModeSwitch({ labels, active, onChange }: {
  labels: [string, string];
  active: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-950/70 p-1 ring-1 ring-slate-800">
      {labels.map((label, index) => (
        <button
          key={label}
          type="button"
          aria-pressed={active === Boolean(index)}
          onClick={() => onChange(Boolean(index))}
          className="rounded-md py-1.5 text-[11px] font-medium text-slate-400 transition-colors hover:bg-slate-800/70 aria-pressed:bg-amber-400 aria-pressed:text-slate-950"
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function RightSidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const {
    layoutPreset,
    setLayoutPreset,
    bedExpanded,
    setBedExpanded,
    toiletSlidOut,
    setToiletSlidOut,
    components,
    selectedComponentId,
    selectComponent,
    toggleComponentVisibility,
    setAllComponentsVisible,
    updateComponentPosition,
    resetLayout,
  } = useVanStore();

  const selected = components.find((c) => c.id === selectedComponentId) ?? null;
  const anyVisible = components.some((c) => c.visible);

  if (collapsed) {
    return (
      <button
        type="button"
        onClick={() => setCollapsed(false)}
        className="fixed right-3 top-20 z-20 flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/85 px-3 py-2 text-xs font-medium text-slate-200 shadow-lg backdrop-blur-md hover:bg-slate-800"
      >
        <ChevronLeft className="h-3.5 w-3.5 text-slate-400" />
        <Package className="h-3.5 w-3.5 text-sky-400" />
        <span>Components ({components.filter((c) => c.visible).length})</span>
      </button>
    );
  }

  return (
    <aside className="fixed right-3 top-20 z-20 flex max-h-[calc(100vh-6.5rem)] w-72 flex-col overflow-hidden rounded-xl border border-slate-800/90 bg-slate-900/85 shadow-xl backdrop-blur-md">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800/80 px-3.5 py-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
          <Package className="h-3.5 w-3.5 text-sky-400" />
          Interior Layout
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setAllComponentsVisible(!anyVisible)}
            className="rounded-md px-2 py-1 text-[11px] font-medium text-slate-400 hover:bg-slate-800 hover:text-slate-200"
          >
            {anyVisible ? 'Hide all' : 'Show all'}
          </button>
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
            title="Collapse panel"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Bed Layout Preset Switcher */}
      <div className="border-b border-slate-800/80 bg-slate-950/40 px-3 py-2.5">
        <div className="mb-1.5 text-[10px] font-medium uppercase tracking-wider text-slate-400">
          Bed Layout Preset
        </div>
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-950/70 p-1 ring-1 ring-slate-800">
          {PRESET_ORDER.map((id) => {
            const preset = LAYOUT_PRESETS[id];
            const active = layoutPreset === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setLayoutPreset(id)}
                className={`rounded-md px-1.5 py-1.5 text-[11px] font-medium transition-colors ${
                  active
                    ? 'bg-sky-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
                }`}
              >
                {preset.shortLabel}
              </button>
            );
          })}
        </div>
        <p className="mt-1.5 text-[10px] leading-snug text-slate-400">
          {LAYOUT_PRESETS[layoutPreset].description}
        </p>

        {(layoutPreset === 'lengthwise-twin' || layoutPreset === 'front-lounge') && (
          <div className="mt-2">
            <div className="mb-1 text-[10px] font-medium uppercase tracking-wider text-slate-400">
              {layoutPreset === 'front-lounge' ? 'Front Lounge' : 'Middle Section'}
            </div>
            <ModeSwitch labels={['Sofa', 'Double Bed']} active={bedExpanded} onChange={setBedExpanded} />
            <p className="mt-1 text-[10px] leading-snug text-slate-500">
              {bedExpanded
                ? layoutPreset === 'front-lounge'
                  ? 'Full-width 1,686 × 1,950 mm double bed at 540 mm height.'
                  : 'Full-width 1,686 × 1,915 mm double bed (50 mm clear of rear doors).'
                : layoutPreset === 'front-lounge'
                  ? 'The oak table lowers under the infill cushions in bed mode.'
                  : 'Facing lounge benches with backrests; 446 mm aisle to the rear doors.'}
            </p>
          </div>
        )}

        {layoutPreset === 'lengthwise-twin' && (
          <div className="mt-2 border-t border-slate-800/70 pt-2">
            <div className="mb-1 text-[10px] font-medium uppercase tracking-wider text-slate-400">
              BOXIO Toilet (Door-Side Sofa)
            </div>
            <ModeSwitch
              labels={['Stowed', 'Slide Out']}
              active={toiletSlidOut}
              onChange={setToiletSlidOut}
            />
            <p className="mt-1 text-[10px] leading-snug text-slate-500">
              {toiletSlidOut
                ? 'Slid out 475 mm on telescopic runners into the internal front cargo bay.'
                : 'Tucked flush inside the front bay of the sliding-door-side sofa.'}
            </p>
          </div>
        )}
      </div>

      {/* Component List */}
      <div className="flex-1 space-y-1.5 overflow-y-auto p-3">
        {components.map((item) => {
          const isSelected = item.id === selectedComponentId;
          return (
            <div
              key={item.id}
              onClick={() => selectComponent(isSelected ? null : item.id)}
              className={`group flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-2 transition-colors ${
                isSelected
                  ? 'border-sky-500/60 bg-sky-500/10'
                  : 'border-slate-800/70 bg-slate-950/40 hover:border-slate-700 hover:bg-slate-800/60'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-sm ring-1 ring-white/20"
                    style={{ backgroundColor: item.color }}
                  />
                  <span
                    className={`truncate text-xs font-medium ${
                      item.visible ? 'text-slate-200' : 'text-slate-500 line-through'
                    }`}
                  >
                    {item.name}
                  </span>
                </div>
                <div className="mt-0.5 flex items-center gap-2 pl-4 font-mono text-[10px] text-slate-400">
                  <span>
                    {item.dimensions.width} × {item.dimensions.depth} ×{' '}
                    {item.dimensions.height} mm
                  </span>
                  {item.priceGbp !== undefined && (
                    <span
                      className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-medium text-emerald-300 ring-1 ring-emerald-500/30"
                      title={
                        item.priceEstimate
                          ? 'Estimated UK price'
                          : 'Amazon UK listed price'
                      }
                    >
                      {item.priceEstimate ? '~' : ''}£
                      {item.priceGbp.toFixed(item.priceGbp % 1 === 0 ? 0 : 2)}
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleComponentVisibility(item.id);
                }}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                title={item.visible ? 'Hide component' : 'Show component'}
              >
                {item.visible ? (
                  <Eye className="h-3.5 w-3.5" />
                ) : (
                  <EyeOff className="h-3.5 w-3.5 text-slate-600" />
                )}
              </button>
            </div>
          );
        })}
      </div>

      {/* Selected Component Inspector */}
      {selected ? (
        <div className="border-t border-slate-800/90 bg-slate-950/75 p-3.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-medium text-sky-300">
                  {CATEGORY_LABELS[selected.category]}
                </span>
                {selected.priceGbp !== undefined && (
                  <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-medium text-emerald-300 ring-1 ring-emerald-500/30">
                    {selected.priceEstimate ? '~' : ''}£
                    {selected.priceGbp.toFixed(
                      selected.priceGbp % 1 === 0 ? 0 : 2,
                    )}
                  </span>
                )}
              </div>
              <h2 className="mt-1 text-xs font-semibold text-slate-100">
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
              onClick={resetLayout}
              className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[10px] text-slate-400 hover:bg-slate-800 hover:text-slate-200"
              title="Reset all positions"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          </div>

          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
            {selected.notes}
          </p>

          {/* Dimensions grid */}
          <div className="mt-2.5 grid grid-cols-3 gap-1.5 rounded-lg bg-slate-900/90 p-2 font-mono text-[10px]">
            <div>
              <div className="text-slate-500">W (X)</div>
              <div className="text-slate-200">{selected.dimensions.width} mm</div>
            </div>
            <div>
              <div className="text-slate-500">D (Z)</div>
              <div className="text-slate-200">{selected.dimensions.depth} mm</div>
            </div>
            <div>
              <div className="text-slate-500">H (Y)</div>
              <div className="text-slate-200">{selected.dimensions.height} mm</div>
            </div>
          </div>

          {/* Position Sliders */}
          <div className="mt-2.5 space-y-2">
            <div className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
              Position (mm)
            </div>
            {([
              { axis: 'x', label: 'Left / Right (X)', min: -850, max: 850 },
              { axis: 'z', label: 'Front / Rear (Z)', min: 0, max: 3200 },
              { axis: 'y', label: 'Height off Floor (Y)', min: 0, max: 1650 },
            ] as const).map(({ axis, label, min, max }) => (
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
      ) : (
        <div className="border-t border-slate-800/80 bg-slate-950/50 px-3.5 py-2.5 text-[11px] text-slate-400">
          Click any item in the 3D van or list above to inspect its dimensions and adjust its position.
        </div>
      )}
    </aside>
  );
}
