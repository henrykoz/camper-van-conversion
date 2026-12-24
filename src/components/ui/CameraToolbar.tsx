import { useEffect, useRef, useState } from 'react';
import {
  Box,
  Camera,
  Check,
  Download,
  Eye,
  EyeOff,
  Grid3X3,
  Ruler,
} from 'lucide-react';
import { ESPRINTER_L2H2_SPECS } from '../../data/vanSpecs';
import { CameraPreset, useVanStore } from '../../store/useVanStore';
import { getFloorHeightMm } from '../scene/CargoFloor';

const PRESET_BUTTONS: { id: CameraPreset; label: string; key: string }[] = [
  { id: 'perspective', label: '3/4 View', key: '1' },
  { id: 'top', label: 'Top', key: '2' },
  { id: 'left', label: 'Left', key: '3' },
  { id: 'right', label: 'Right', key: '4' },
  { id: 'rear', label: 'Rear', key: '5' },
  { id: 'interior', label: 'Interior', key: '6' },
];

export function CameraToolbar() {
  const {
    floorVariant,
    showFloor,
    subfloorThickness,
    floorMaterial,
    cameraPreset,
    setCameraPreset,
    screenshotRequestCount,
    requestScreenshot,
    showGrid,
    setShowGrid,
    showDimensions,
    setShowDimensions,
    uiHidden,
    setUiHidden,
  } = useVanStore();

  const [justSaved, setJustSaved] = useState(false);
  const lastSavedCountRef = useRef(screenshotRequestCount);
  const savedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (screenshotRequestCount === lastSavedCountRef.current) return;
    lastSavedCountRef.current = screenshotRequestCount;
    setJustSaved(true);
    if (savedTimerRef.current !== null) {
      window.clearTimeout(savedTimerRef.current);
    }
    savedTimerRef.current = window.setTimeout(() => {
      setJustSaved(false);
      savedTimerRef.current = null;
    }, 1500);
  }, [screenshotRequestCount]);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current !== null) {
        window.clearTimeout(savedTimerRef.current);
      }
    };
  }, []);

  if (uiHidden) {
    return (
      <div className="fixed right-3 top-3 z-30 flex items-center gap-1 rounded-xl border border-slate-700/90 bg-slate-900/85 p-1 shadow-lg backdrop-blur-md">
        <button
          type="button"
          onClick={requestScreenshot}
          className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
            justSaved
              ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40'
              : 'text-slate-200 hover:bg-slate-800 hover:text-sky-300'
          }`}
          title="Save current view as PNG (P)"
        >
          {justSaved ? (
            <Check className="h-3.5 w-3.5" />
          ) : (
            <Download className="h-3.5 w-3.5 text-sky-400" />
          )}
          <span>{justSaved ? 'Saved' : 'PNG'}</span>
        </button>
        <div className="mx-0.5 h-4 w-px bg-slate-700/80" />
        <button
          type="button"
          onClick={() => setUiHidden(false)}
          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 hover:text-sky-300"
          title="Show UI (H or Esc)"
        >
          <Eye className="h-3.5 w-3.5 text-sky-400" />
          <span>Show UI (H)</span>
        </button>
      </div>
    );
  }

  const specs = ESPRINTER_L2H2_SPECS[floorVariant];
  const floorMm = getFloorHeightMm(showFloor, subfloorThickness, floorMaterial);
  const clearHeadroomMm = specs.interiorHeight - floorMm;

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-3 p-3">
      {/* Vehicle Identity Badge */}
      <div className="pointer-events-auto flex items-center gap-2.5 rounded-xl border border-slate-800/90 bg-slate-900/85 px-3 py-1.5 shadow-lg backdrop-blur-md">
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
          <p className="font-mono text-[10px] text-slate-400">
            {specs.cargoLength} × {specs.maxWidth} × {specs.interiorHeight} mm
            {showFloor && (
              <span className="ml-1.5 text-sky-300/90">
                ({clearHeadroomMm.toLocaleString()} clear)
              </span>
            )}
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
              title={`${btn.label} (${btn.key})`}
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
      <div className="pointer-events-auto flex items-center gap-1 rounded-xl border border-slate-800/90 bg-slate-900/85 p-1 shadow-lg backdrop-blur-md">
        <button
          type="button"
          onClick={() => setShowGrid(!showGrid)}
          className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
            showGrid
              ? 'bg-slate-800 text-sky-300 ring-1 ring-sky-500/30'
              : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
          }`}
          title="Toggle floor grid (G)"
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
          title="Toggle cargo dimension callouts (D)"
        >
          <Ruler className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Dims</span>
        </button>
        <div className="mx-0.5 h-5 w-px bg-slate-800" />
        <button
          type="button"
          onClick={requestScreenshot}
          className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
            justSaved
              ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40'
              : 'text-slate-300 hover:bg-slate-800/70 hover:text-sky-300'
          }`}
          title="Save current view as PNG (P)"
        >
          {justSaved ? (
            <Check className="h-3.5 w-3.5" />
          ) : (
            <Download className="h-3.5 w-3.5" />
          )}
          <span className="hidden md:inline">{justSaved ? 'Saved' : 'PNG'}</span>
        </button>
        <button
          type="button"
          onClick={() => setUiHidden(true)}
          className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-400 transition-colors hover:bg-slate-800/70 hover:text-slate-200"
          title="Hide UI (H)"
        >
          <EyeOff className="h-3.5 w-3.5" />
        </button>
      </div>
    </header>
  );
}
