import { useEffect, useRef, useState } from 'react';
import {
  BedDouble,
  DoorClosed,
  DoorOpen,
  Droplets,
  HelpCircle,
  Lightbulb,
  LightbulbOff,
  Sofa,
  Users,
} from 'lucide-react';
import { RearDoorAngle, useVanStore } from '../../store/useVanStore';
import { PEOPLE_POSE_OPTIONS } from '../scene/ScalePeople';

type OpenPopover = 'rearDoors' | 'people' | 'help' | null;

const REAR_DOOR_OPTIONS: { angle: RearDoorAngle; label: string }[] = [
  { angle: 0, label: 'Closed' },
  { angle: 90, label: '90°' },
  { angle: 180, label: '180°' },
  { angle: 270, label: '270°' },
];

export function LiveActionDock() {
  const [openPopover, setOpenPopover] = useState<OpenPopover>(null);
  const dockRef = useRef<HTMLDivElement | null>(null);

  const {
    uiHidden,
    layoutPreset,
    bedExpanded,
    setBedExpanded,
    toiletSlidOut,
    setToiletSlidOut,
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
    showHangingBunk,
    hangingBunkFolded,
    setHangingBunkFolded,
    slidingDoorOpen,
    setSlidingDoorOpen,
    shell,
    rearDoorAngle,
    setRearDoorAngle,
    lightsCeiling,
    lightsCabinets,
    lightsSofas,
    setAllLights,
    peoplePose,
    setPeoplePose,
  } = useVanStore();

  useEffect(() => {
    if (!openPopover) return;
    const onDown = (e: MouseEvent) => {
      if (dockRef.current && !dockRef.current.contains(e.target as Node)) {
        setOpenPopover(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenPopover(null);
    };
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [openPopover]);

  if (uiHidden) return null;

  const hasBedToggle =
    layoutPreset === 'lengthwise-twin' || layoutPreset === 'front-lounge';
  const hasToiletToggle = layoutPreset === 'lengthwise-twin';
  const hasTableLeafToggle = layoutPreset === 'lengthwise-twin' && !bedExpanded;
  const hasShowerToggle = layoutPreset !== 'front-lounge';
  const hasBunkToggle = layoutPreset !== 'transverse' && showHangingBunk;
  const anyLightOn = lightsCeiling || lightsCabinets || lightsSofas;
  const activePoseLabel =
    PEOPLE_POSE_OPTIONS.find((p) => p.id === peoplePose)?.label ?? 'Off';
  const rearDoorLabel =
    shell.rearDoors === 'hidden'
      ? 'Hidden'
      : rearDoorAngle === 0
        ? '0°'
        : `${rearDoorAngle}°`;

  const togglePopover = (id: OpenPopover) =>
    setOpenPopover((prev) => (prev === id ? null : id));

  return (
    <div
      ref={dockRef}
      className="fixed bottom-3 left-1/2 z-20 -translate-x-1/2"
    >
      {/* Upward Popovers */}
      {openPopover === 'rearDoors' && (
        <div className="absolute bottom-full left-1/2 mb-2 -translate-x-1/2 rounded-xl border border-slate-700/90 bg-slate-900/95 p-2 shadow-2xl backdrop-blur-md">
          <div className="mb-1.5 text-center text-[10px] font-medium uppercase tracking-wider text-slate-400">
            Rear Door Angle
          </div>
          <div className="flex gap-1">
            {REAR_DOOR_OPTIONS.map((opt) => {
              const active =
                shell.rearDoors !== 'hidden' && rearDoorAngle === opt.angle;
              return (
                <button
                  key={opt.angle}
                  type="button"
                  onClick={() => {
                    setRearDoorAngle(opt.angle);
                    setOpenPopover(null);
                  }}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    active
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {openPopover === 'people' && (
        <div className="absolute bottom-full right-8 mb-2 rounded-xl border border-slate-700/90 bg-slate-900/95 p-2 shadow-2xl backdrop-blur-md">
          <div className="mb-1.5 text-center text-[10px] font-medium uppercase tracking-wider text-slate-400">
            Scale People Pose
          </div>
          <div className="grid grid-cols-3 gap-1">
            {PEOPLE_POSE_OPTIONS.map((opt) => {
              const active = peoplePose === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setPeoplePose(opt.id);
                    setOpenPopover(null);
                  }}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    active
                      ? 'bg-sky-500/25 text-sky-200 ring-1 ring-sky-400/50'
                      : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {openPopover === 'help' && (
        <div className="absolute bottom-full right-0 mb-2 w-72 rounded-xl border border-slate-700/90 bg-slate-900/95 p-3 text-[11px] shadow-2xl backdrop-blur-md">
          <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-300">
            Navigation &amp; Shortcuts
          </div>
          <div className="space-y-1 text-slate-400">
            <div><span className="text-slate-200">Left-drag</span> — Orbit view</div>
            <div><span className="text-slate-200">Right-drag</span> — Pan camera</div>
            <div><span className="text-slate-200">Scroll</span> — Zoom in / out</div>
            <div><span className="text-slate-200">Click door</span> — Toggle side / rear door</div>
            <div><span className="text-slate-200">Right-click item</span> — Quick menu</div>
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-1.5 border-t border-slate-800 pt-2 font-mono text-[10px]">
            <div className="flex items-center justify-between gap-2 text-slate-400">
              <span>Views</span>
              <kbd className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-200">1–6</kbd>
            </div>
            <div className="flex items-center justify-between gap-2 text-slate-400">
              <span>Grid</span>
              <kbd className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-200">G</kbd>
            </div>
            <div className="flex items-center justify-between gap-2 text-slate-400">
              <span>Dims</span>
              <kbd className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-200">D</kbd>
            </div>
            <div className="flex items-center justify-between gap-2 text-slate-400">
              <span>Hide UI</span>
              <kbd className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-200">H</kbd>
            </div>
            <div className="flex items-center justify-between gap-2 text-slate-400">
              <span>Save PNG</span>
              <kbd className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-200">P</kbd>
            </div>
            <div className="flex items-center justify-between gap-2 text-slate-400">
              <span>Reset / UI</span>
              <kbd className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-200">Esc</kbd>
            </div>
          </div>
        </div>
      )}

      {/* Compact Horizontal Pill Bar */}
      <div className="flex max-w-[calc(100vw-1.5rem)] items-center gap-1 overflow-x-auto whitespace-nowrap rounded-2xl border border-slate-800/90 bg-slate-900/90 p-1.5 shadow-2xl backdrop-blur-md">
        {hasBedToggle && (
          <button
            type="button"
            onClick={() => setBedExpanded(!bedExpanded)}
            aria-pressed={bedExpanded}
            className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
              bedExpanded
                ? 'bg-amber-400 text-slate-950 shadow-sm'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
            title="Toggle between sofa and double bed mode"
          >
            {bedExpanded ? (
              <BedDouble className="h-3.5 w-3.5" />
            ) : (
              <Sofa className="h-3.5 w-3.5" />
            )}
            <span>{bedExpanded ? 'Bed' : 'Sofa'}</span>
          </button>
        )}

        {hasTableLeafToggle && (
          <button
            type="button"
            onClick={() => setTableExpanded(!tableExpanded)}
            aria-pressed={tableExpanded}
            className={`flex items-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-medium transition-colors ${
              tableExpanded
                ? 'bg-amber-400 text-slate-950 shadow-sm'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
            title="Unfold bi-fold Lagun table (450 -> 680 mm) for 3 adults"
          >
            <span>Table 3×</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setShowCabTable(!showCabTable)}
          aria-pressed={showCabTable}
          className={`flex items-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-medium transition-colors ${
            showCabTable
              ? 'bg-amber-400/20 text-amber-200 ring-1 ring-amber-400/40'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
          title="Toggle removable front cab swivel table"
        >
          <span>Cab Table</span>
        </button>

        <button
          type="button"
          onClick={() => setGalleyExtensionOpen(!galleyExtensionOpen)}
          aria-pressed={galleyExtensionOpen}
          className={`flex items-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-medium transition-colors ${
            galleyExtensionOpen
              ? 'bg-amber-400/20 text-amber-200 ring-1 ring-amber-400/40'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
          title={
            layoutPreset === 'transverse'
              ? 'Flip up kitchen galley prep worktop extension'
              : 'Slide out under-hob telescopic prep board'
          }
        >
          <span>{layoutPreset === 'transverse' ? 'Prep Leaf' : 'Prep Board'}</span>
        </button>

        <button
          type="button"
          onClick={() => setSinkCoverOn(!sinkCoverOn)}
          aria-pressed={sinkCoverOn}
          className={`flex items-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-medium transition-colors ${
            sinkCoverOn
              ? 'bg-amber-400/20 text-amber-200 ring-1 ring-amber-400/40'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
          title="Place flush hardwood cutting board cover over the sink"
        >
          <span>Sink Cover</span>
        </button>

        <button
          type="button"
          onClick={() => setKitchenDoorsOpen(!kitchenDoorsOpen)}
          aria-pressed={kitchenDoorsOpen}
          className={`flex items-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-medium transition-colors ${
            kitchenDoorsOpen
              ? 'bg-amber-400 text-slate-950 shadow-sm'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
          title="Open kitchen cabinet doors, drawers & overhead locker to inspect inside"
        >
          <span>{kitchenDoorsOpen ? 'Cabinets Open' : 'Cabinets'}</span>
        </button>

        <button
          type="button"
          onClick={() => setFridgeDoorOpen(!fridgeDoorOpen)}
          aria-pressed={fridgeDoorOpen}
          className={`flex items-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-medium transition-colors ${
            fridgeDoorOpen
              ? 'bg-sky-400 text-slate-950 shadow-sm'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
          title="Open LIKEEM 59L fridge door to inspect shelves & door swing"
        >
          <span>{fridgeDoorOpen ? 'Fridge Open' : 'Fridge'}</span>
        </button>

        {hasToiletToggle && (
          <button
            type="button"
            onClick={() => setToiletSlidOut(!toiletSlidOut)}
            aria-pressed={toiletSlidOut}
            className={`flex items-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-medium transition-colors ${
              toiletSlidOut
                ? 'bg-amber-400 text-slate-950 shadow-sm'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
            title="Slide BOXIO toilet drawer out or stow inside door-side sofa"
          >
            <span>{toiletSlidOut ? 'Toilet Out' : 'Toilet'}</span>
          </button>
        )}

        {hasShowerToggle && (
          <button
            type="button"
            onClick={() => setRearShowerOpen(!rearShowerOpen)}
            aria-pressed={rearShowerOpen}
            className={`flex items-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-medium transition-colors ${
              rearShowerOpen
                ? 'bg-sky-500/25 text-sky-200 ring-1 ring-sky-400/45'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
            title="Toggle rear-door outdoor shower, curtain & duckboard (auto-opens rear doors to 90°)"
          >
            <Droplets className="h-3.5 w-3.5" />
            <span>Shower</span>
          </button>
        )}

        {hasBunkToggle && (
          <button
            type="button"
            onClick={() => setHangingBunkFolded(!hangingBunkFolded)}
            aria-pressed={hangingBunkFolded}
            className={`flex items-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-medium transition-colors ${
              hangingBunkFolded
                ? 'bg-slate-800 text-sky-300 ring-1 ring-sky-500/35'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
            title="Fold or open hanging bunk bed"
          >
            <span>{hangingBunkFolded ? 'Bunk Folded' : 'Bunk Open'}</span>
          </button>
        )}

        <div className="mx-0.5 h-5 w-px shrink-0 bg-slate-800" />

        {/* Doors */}
        <button
          type="button"
          onClick={() => setSlidingDoorOpen(!slidingDoorOpen)}
          aria-pressed={slidingDoorOpen}
          className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
            slidingDoorOpen
              ? 'bg-amber-400/20 text-amber-200 ring-1 ring-amber-400/40'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
          title="Open or close sliding side door"
        >
          {slidingDoorOpen ? (
            <DoorOpen className="h-3.5 w-3.5" />
          ) : (
            <DoorClosed className="h-3.5 w-3.5" />
          )}
          <span>Side Door</span>
        </button>

        <button
          type="button"
          onClick={() => togglePopover('rearDoors')}
          aria-expanded={openPopover === 'rearDoors'}
          className={`flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
            rearDoorAngle > 0 && shell.rearDoors !== 'hidden'
              ? 'bg-amber-400/20 text-amber-200 ring-1 ring-amber-400/40'
              : openPopover === 'rearDoors'
                ? 'bg-slate-800 text-sky-300'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
          title="Set rear doors opening angle"
        >
          <span>Rear:</span>
          <span className="font-mono text-[10px]">{rearDoorLabel}</span>
        </button>

        <div className="mx-0.5 h-5 w-px bg-slate-800" />

        {/* Environment */}
        <button
          type="button"
          onClick={() => setAllLights(!anyLightOn)}
          aria-pressed={anyLightOn}
          className={`flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
            anyLightOn
              ? 'bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/40'
              : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
          }`}
          title={anyLightOn ? 'Turn all interior lights off' : 'Turn all interior lights on'}
        >
          {anyLightOn ? (
            <Lightbulb className="h-3.5 w-3.5" />
          ) : (
            <LightbulbOff className="h-3.5 w-3.5" />
          )}
          <span>Lights</span>
        </button>

        {hasBedToggle && (
          <button
            type="button"
            onClick={() => togglePopover('people')}
            aria-expanded={openPopover === 'people'}
            className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
              peoplePose !== 'off'
                ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-500/35'
                : openPopover === 'people'
                  ? 'bg-slate-800 text-sky-300'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
            title="Show 1:1 scale people silhouettes"
          >
            <Users className="h-3.5 w-3.5" />
            <span>{activePoseLabel}</span>
          </button>
        )}

        <div className="mx-0.5 h-5 w-px bg-slate-800" />

        {/* Help / Shortcuts */}
        <button
          type="button"
          onClick={() => togglePopover('help')}
          aria-expanded={openPopover === 'help'}
          className={`flex items-center justify-center rounded-xl p-1.5 transition-colors ${
            openPopover === 'help'
              ? 'bg-slate-800 text-sky-300'
              : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
          }`}
          title="Controls & keyboard shortcuts"
        >
          <HelpCircle className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
