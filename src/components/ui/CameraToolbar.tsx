import {
  Box,
  Camera,
  DoorClosed,
  DoorOpen,
  Grid3X3,
  Ruler,
} from 'lucide-react';
import { ESPRINTER_L2H2_SPECS } from '../../data/vanSpecs';
import { CameraPreset, useVanStore } from '../../store/useVanStore';

const PRESET_BUTTONS: { id: CameraPreset; label: string }[] = [
  { id: 'perspective', label: '3/4 View' },
  { id: 'top', label: 'Top' },
  { id: 'left', label: 'Left' },
  { id: 'right', label: 'Right' },
  { id: 'rear', label: 'Rear' },
  { id: 'interior', label: 'Interior' },
];

export function CameraToolbar() {
  const {
    floorVariant,
    cameraPreset,
    setCameraPreset,
    showGrid,
    setShowGrid,
    showDimensions,
    setShowDimensions,
    slidingDoorOpen,
    setSlidingDoorOpen,
  } = useVanStore();

  const specs = ESPRINTER_L2H2_SPECS[floorVariant];

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-3 p-3">
      {/* Vehicle Identity Badge */}
      <div className="pointer-events-auto flex items-center gap-2.5 rounded-xl border border-slate-800/90 bg-slate-900/85 px-3.5 py-2 shadow-lg backdrop-blur-md">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400 ring-1 ring-sky-500/30">
          <Box className="h-4 w-4" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-sm font-semibold tracking-tight text-slate-100">
              eSprinter L2H2
            </h1>
            <span className="rounded bg-sky-500/15 px-1.5 py-0.5 font-mono text-[10px] font-medium text-sky-300">
              1:1 mm
            </span>
          </div>
          <p className="font-mono text-[11px] text-slate-400">
            {specs.cargoLength} × {specs.maxWidth} × {specs.interiorHeight} mm
          </p>
        </div>
      </div>

      {/* Camera Preset Switcher */}
      <nav
        aria-label="Camera views"
        className="pointer-events-auto flex items-center gap-1 rounded-xl border border-slate-800/90 bg-slate-900/85 p-1 shadow-lg backdrop-blur-md"
      >
        <span className="hidden items-center gap-1 px-2 text-xs text-slate-400 sm:flex">
          <Camera className="h-3.5 w-3.5" />
        </span>
        {PRESET_BUTTONS.map((btn) => {
          const active = cameraPreset === btn.id;
          return (
            <button
              key={btn.id}
              type="button"
              onClick={() => setCameraPreset(btn.id)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? 'bg-sky-500 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              {btn.label}
            </button>
          );
        })}
      </nav>

      {/* Visual Aid Toggles */}
      <div className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-slate-800/90 bg-slate-900/85 p-1 shadow-lg backdrop-blur-md">
        <button
          type="button"
          onClick={() => setShowGrid(!showGrid)}
          className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
            showGrid
              ? 'bg-slate-800 text-sky-300 ring-1 ring-sky-500/30'
              : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
          }`}
          title="Toggle 100mm / 500mm floor grid"
        >
          <Grid3X3 className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Grid</span>
        </button>
        <button
          type="button"
          onClick={() => setShowDimensions(!showDimensions)}
          className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
            showDimensions
              ? 'bg-slate-800 text-sky-300 ring-1 ring-sky-500/30'
              : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
          }`}
          title="Toggle cargo dimension callouts"
        >
          <Ruler className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Dims</span>
        </button>
        <button
          type="button"
          onClick={() => setSlidingDoorOpen(!slidingDoorOpen)}
          className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
            slidingDoorOpen
              ? 'bg-slate-800 text-amber-300 ring-1 ring-amber-500/30'
              : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
          }`}
          title="Slide side door open or closed (or click the door in 3D)"
        >
          {slidingDoorOpen ? (
            <DoorOpen className="h-3.5 w-3.5" />
          ) : (
            <DoorClosed className="h-3.5 w-3.5" />
          )}
          <span className="hidden md:inline">
            {slidingDoorOpen ? 'Door Open' : 'Door Closed'}
          </span>
        </button>
      </div>
    </header>
  );
}
