import { useState } from 'react';
import { ChevronLeft, ChevronRight, Layers } from 'lucide-react';
import {
  CabSeat,
  CabSeparation,
  RearDoorAngle,
  ShellVisibility,
  ShellVisibilityMode,
  useVanStore,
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
import { PEOPLE_POSE_OPTIONS, PeoplePose } from '../scene/ScalePeople';
import { ESPRINTER_L2H2_SPECS } from '../../data/vanSpecs';

const LINING_OPTIONS: { id: LiningMaterial; label: string }[] = (
  ['ply', 'grey', 'silver', 'cream', 'slatted'] as LiningMaterial[]
).map((m) => ({ id: m, label: LINING_MATERIAL_META[m].label }));

const SHELL_PARTS: { key: keyof ShellVisibility; label: string }[] = [
  { key: 'roof', label: 'Roof' },
  { key: 'leftWall', label: 'Left Wall' },
  { key: 'rightWall', label: 'Right Wall' },
  { key: 'rearDoors', label: 'Rear Doors' },
  { key: 'cab', label: 'Front Cab' },
];

const MODES: { id: ShellVisibilityMode; label: string }[] = [
  { id: 'solid', label: 'Solid' },
  { id: 'xray', label: 'X-Ray' },
  { id: 'hidden', label: 'Hide' },
];

function SegmentedRow<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { id: T; label: string }[];
  value: T;
  onChange: (val: T) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="text-[11px] text-slate-300">{label}</div>
      <div
        className="grid gap-1 rounded-lg bg-slate-950/60 p-0.5 ring-1 ring-slate-800"
        style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
      >
        {options.map((opt) => {
          const active = value === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChange(opt.id)}
              className={`rounded-md py-1 text-[10px] font-medium transition-colors ${
                active
                  ? 'bg-slate-800 text-sky-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function LeftSidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const {
    shell,
    setShellPart,
    sofaCushionsMode,
    setSofaCushionsMode,
    sofaBoxesMode,
    setSofaBoxesMode,
    layoutPreset,
    toiletSlidOut,
    setToiletSlidOut,
    applyCutawayPreset,
    driveSide,
    setDriveSide,
    cabSeparation,
    setCabSeparation,
    cabDividerMode,
    setCabDividerMode,
    cabCurtainsOpen,
    setCabCurtainsOpen,
    slidingDoorOpen,
    setSlidingDoorOpen,
    rearDoorAngle,
    setRearDoorAngle,
    rearFacing,
    setRearFacing,
    solarRackMode,
    setSolarRackMode,
    solarPanelsMode,
    setSolarPanelsMode,
    showWallLining,
    setShowWallLining,
    showCeilingLining,
    setShowCeilingLining,
    showInsulation,
    setShowInsulation,
    showFloor,
    setShowFloor,
    subfloorThickness,
    setSubfloorThickness,
    floorMaterial,
    setFloorMaterial,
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
    showHangingBunk,
    setShowHangingBunk,
    hangingBunkFolded,
    setHangingBunkFolded,
    bunkFrameFinish,
    setBunkFrameFinish,
    showSleepDivider,
    setShowSleepDivider,
    showSleepCurtains,
    setShowSleepCurtains,
    sleepCurtainsOpen,
    setSleepCurtainsOpen,
    lightsCeiling,
    setLightsCeiling,
    lightsCabinets,
    setLightsCabinets,
    lightsSofas,
    setLightsSofas,
    peoplePose,
    setPeoplePose,
    floorVariant,
    plyFinish,
    setPlyFinish,
    wallMaterial,
    setWallMaterial,
    ceilingMaterial,
    setCeilingMaterial,
    cushionMaterial,
    setCushionMaterial,
    kitchenFinish,
    setKitchenFinish,
  } = useVanStore();

  if (collapsed) {
    return (
      <button
        type="button"
        onClick={() => setCollapsed(false)}
        className="fixed left-3 top-20 z-20 flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/85 px-3 py-2 text-xs font-medium text-slate-200 shadow-lg backdrop-blur-md hover:bg-slate-800"
      >
        <Layers className="h-3.5 w-3.5 text-sky-400" />
        <span>Van Controls</span>
        <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
      </button>
    );
  }

  return (
    <aside className="fixed left-3 top-20 z-20 flex max-h-[calc(100vh-6.5rem)] w-60 flex-col overflow-hidden rounded-xl border border-slate-800/90 bg-slate-900/85 shadow-xl backdrop-blur-md">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800/80 px-3 py-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
          <Layers className="h-3.5 w-3.5 text-sky-400" />
          Controls
        </div>
        <button
          type="button"
          onClick={() => setCollapsed(true)}
          className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
          title="Collapse panel"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-3">
        {/* Cutaway Presets */}
        <div className="grid grid-cols-3 gap-1">
          {(['open', 'xray', 'full'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => applyCutawayPreset(p)}
              className="rounded-lg border border-slate-700/70 bg-slate-800/60 py-1 text-[11px] font-medium capitalize text-slate-200 transition-colors hover:border-sky-500/50 hover:text-sky-300"
            >
              {p === 'xray' ? 'X-Ray' : p}
            </button>
          ))}
        </div>

        {/* Van Shell */}
        <section className="space-y-1.5">
          {SHELL_PARTS.map(({ key, label }) => (
            <div key={key} className="space-y-1">
              <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-950/50 px-2 py-1">
                <span className="text-[11px] text-slate-300">{label}</span>
                <div className="flex rounded-md bg-slate-900 p-0.5 ring-1 ring-slate-800">
                  {MODES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setShellPart(key, m.id)}
                      className={`rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
                        shell[key] === m.id
                          ? 'bg-sky-500/20 text-sky-300'
                          : 'text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
              {key === 'rearDoors' && (
                <div className="flex items-center justify-between gap-1.5 rounded-lg bg-slate-950/35 px-2 py-1">
                  <span className="text-[10px] text-slate-400">Door Swing</span>
                  <div className="flex rounded-md bg-slate-900 p-0.5 ring-1 ring-slate-800">
                    {(
                      [
                        { angle: 0, label: 'Closed' },
                        { angle: 90, label: '90°' },
                        { angle: 180, label: '180°' },
                        { angle: 270, label: '270°' },
                      ] as { angle: RearDoorAngle; label: string }[]
                    ).map((opt) => {
                      const active =
                        shell.rearDoors !== 'hidden' && rearDoorAngle === opt.angle;
                      return (
                        <button
                          key={opt.angle}
                          type="button"
                          onClick={() => setRearDoorAngle(opt.angle)}
                          className={`rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
                            active
                              ? 'bg-sky-500/20 text-sky-300'
                              : 'text-slate-500 hover:text-slate-300'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ))}
        </section>

        {/* Sofa Cushions & Support Boxes */}
        <section className="space-y-1.5 border-t border-slate-800/80 pt-2.5">
          {[
            { label: 'Sofa Cushions', value: sofaCushionsMode, onChange: setSofaCushionsMode },
            { label: 'Sofa Boxes', value: sofaBoxesMode, onChange: setSofaBoxesMode },
          ].map(({ label, value, onChange }) => (
            <div
              key={label}
              className="flex items-center justify-between gap-2 rounded-lg bg-slate-950/50 px-2 py-1"
            >
              <span className="text-[11px] text-slate-300">{label}</span>
              <div className="flex rounded-md bg-slate-900 p-0.5 ring-1 ring-slate-800">
                {MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onChange(m.id)}
                    className={`rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
                      value === m.id
                        ? 'bg-sky-500/20 text-sky-300'
                        : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
          {layoutPreset === 'lengthwise-twin' && (
            <SegmentedRow
              label="Toilet Drawer (Door Sofa)"
              options={[
                { id: 'stowed', label: 'Stowed' },
                { id: 'out', label: 'Slide Out' },
              ]}
              value={toiletSlidOut ? 'out' : 'stowed'}
              onChange={(v) => setToiletSlidOut(v === 'out')}
            />
          )}
        </section>

        {/* Doors, Roof & Seats */}
        <section className="space-y-2 border-t border-slate-800/80 pt-2.5">
          <SegmentedRow
            label="Sliding Door"
            options={[
              { id: 'open', label: 'Open' },
              { id: 'closed', label: 'Closed' },
            ]}
            value={slidingDoorOpen ? 'open' : 'closed'}
            onChange={(v) => setSlidingDoorOpen(v === 'open')}
          />
          {[
            { label: 'Solar Rack', value: solarRackMode, onChange: setSolarRackMode },
            { label: 'Solar Panels', value: solarPanelsMode, onChange: setSolarPanelsMode },
          ].map(({ label, value, onChange }) => (
            <div
              key={label}
              className="flex items-center justify-between gap-2 rounded-lg bg-slate-950/50 px-2 py-1"
            >
              <span className="text-[11px] text-slate-300">{label}</span>
              <div className="flex rounded-md bg-slate-900 p-0.5 ring-1 ring-slate-800">
                {MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onChange(m.id)}
                    className={`rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
                      value === m.id
                        ? 'bg-sky-500/20 text-sky-300'
                        : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
          {(
            [
              ['driver', 'Driver Seat'],
              ['bench', 'Passenger Bench'],
            ] as [CabSeat, string][]
          ).map(([seat, label]) => (
            <SegmentedRow
              key={seat}
              label={label}
              options={[
                { id: 'fwd', label: 'Forward' },
                { id: 'rear', label: 'Rear' },
              ]}
              value={rearFacing[seat] ? 'rear' : 'fwd'}
              onChange={(v) => setRearFacing(seat, v === 'rear')}
            />
          ))}
        </section>

        {/* Materials & Finishes */}
        <section className="space-y-2 border-t border-slate-800/80 pt-2.5">
          <SegmentedRow
            label="Wall Lining"
            options={[
              { id: 'on', label: 'On' },
              { id: 'off', label: 'Off' },
            ]}
            value={showWallLining ? 'on' : 'off'}
            onChange={(v) => setShowWallLining(v === 'on')}
          />
          {showWallLining && (
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-950/60 p-0.5 ring-1 ring-slate-800">
              {LINING_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setWallMaterial(opt.id)}
                  className={`rounded-md py-1 text-[10px] font-medium transition-colors ${
                    wallMaterial === opt.id
                      ? 'bg-slate-800 text-sky-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          <SegmentedRow
            label="Ceiling Lining"
            options={[
              { id: 'on', label: 'On' },
              { id: 'off', label: 'Off' },
            ]}
            value={showCeilingLining ? 'on' : 'off'}
            onChange={(v) => setShowCeilingLining(v === 'on')}
          />
          {showCeilingLining && (
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-950/60 p-0.5 ring-1 ring-slate-800">
              {LINING_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCeilingMaterial(opt.id)}
                  className={`rounded-md py-1 text-[10px] font-medium transition-colors ${
                    ceilingMaterial === opt.id
                      ? 'bg-slate-800 text-sky-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          <SegmentedRow
            label="Insulation"
            options={[
              { id: 'on', label: 'On' },
              { id: 'off', label: 'Off' },
            ]}
            value={showInsulation ? 'on' : 'off'}
            onChange={(v) => setShowInsulation(v === 'on')}
          />

          <SegmentedRow
            label="Cargo Floor"
            options={[
              { id: 'on', label: 'On' },
              { id: 'off', label: 'Off' },
            ]}
            value={showFloor ? 'on' : 'off'}
            onChange={(v) => setShowFloor(v === 'on')}
          />
          {showFloor && (
            <div className="space-y-1.5 rounded-lg bg-slate-950/40 p-2 ring-1 ring-slate-800/80">
              <SegmentedRow
                label="Subfloor Ply"
                options={[
                  { id: '6', label: '6 mm' },
                  { id: '12', label: '12 mm' },
                ]}
                value={String(subfloorThickness)}
                onChange={(v) => setSubfloorThickness(Number(v) as SubfloorThickness)}
              />
              <div className="space-y-1">
                <div className="text-[11px] text-slate-300">Floor Finish</div>
                <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-950/60 p-0.5 ring-1 ring-slate-800">
                  {FLOOR_MATERIAL_ORDER.map((m: FloorMaterial) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setFloorMaterial(m)}
                      title={FLOOR_MATERIAL_META[m].description}
                      className={`flex items-center justify-center gap-1 rounded-md py-1 text-[10px] font-medium transition-colors ${
                        floorMaterial === m
                          ? 'bg-slate-800 text-sky-300'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-white/20"
                        style={{ backgroundColor: FLOOR_MATERIAL_META[m].swatch }}
                      />
                      <span>{FLOOR_MATERIAL_META[m].shortLabel}</span>
                    </button>
                  ))}
                </div>
              </div>
              {(() => {
                const floorMm = getFloorHeightMm(showFloor, subfloorThickness, floorMaterial);
                const coverMm = FLOOR_MATERIAL_META[floorMaterial].thicknessMm;
                const headroomMm = ESPRINTER_L2H2_SPECS[floorVariant].interiorHeight - floorMm;
                return (
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span>
                      {subfloorThickness} + {coverMm} ={' '}
                      <span className="font-medium text-sky-300">{floorMm} mm</span>
                    </span>
                    <span>{headroomMm.toLocaleString()} mm clear</span>
                  </div>
                );
              })()}
            </div>
          )}
          <SegmentedRow
            label="L-Track System"
            options={[
              { id: 'on', label: 'On' },
              { id: 'off', label: 'Off' },
            ]}
            value={showLTrack ? 'on' : 'off'}
            onChange={(v) => setShowLTrack(v === 'on')}
          />
          {showLTrack && (
            <div className="space-y-1.5 rounded-lg bg-slate-950/40 p-2 ring-1 ring-slate-800/80">
              <div className="space-y-1">
                <div className="text-[11px] text-slate-300">Track Finish</div>
                <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-950/60 p-0.5 ring-1 ring-slate-800">
                  {(['aluminium', 'black'] as LTrackFinish[]).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setLTrackFinish(f)}
                      className={`flex items-center justify-center gap-1.5 rounded-md py-1 text-[10px] font-medium transition-colors ${
                        lTrackFinish === f
                          ? 'bg-slate-800 text-sky-300'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-white/25"
                        style={{ backgroundColor: LTRACK_FINISH_META[f].color }}
                      />
                      <span>{LTRACK_FINISH_META[f].label}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {[
                  { label: 'Floor', active: lTrackFloor, toggle: () => setLTrackFloor(!lTrackFloor) },
                  { label: 'Walls', active: lTrackWalls, toggle: () => setLTrackWalls(!lTrackWalls) },
                  {
                    label: 'Ceiling',
                    active: lTrackCeiling,
                    toggle: () => setLTrackCeiling(!lTrackCeiling),
                  },
                ].map((z) => (
                  <button
                    key={z.label}
                    type="button"
                    onClick={z.toggle}
                    className={`rounded-md py-1 text-[10px] font-medium ring-1 transition-colors ${
                      z.active
                        ? 'bg-sky-500/20 text-sky-300 ring-sky-500/40'
                        : 'bg-slate-900/60 text-slate-500 ring-slate-800 hover:text-slate-300'
                    }`}
                  >
                    {z.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {layoutPreset !== 'transverse' && (
            <>
              <SegmentedRow
                label="Hanging Bunk Bed"
                options={[
                  { id: 'show', label: 'Show' },
                  { id: 'hide', label: 'Hide' },
                ]}
                value={showHangingBunk ? 'show' : 'hide'}
                onChange={(v) => setShowHangingBunk(v === 'show')}
              />
              {showHangingBunk && (
                <div className="space-y-1.5 rounded-lg bg-slate-950/40 p-2 ring-1 ring-slate-800/80">
                  <SegmentedRow
                    label="Bunk Position"
                    options={[
                      { id: 'open', label: 'Open' },
                      { id: 'folded', label: 'Folded' },
                      { id: 'hide', label: 'Hide' },
                    ]}
                    value={hangingBunkFolded ? 'folded' : 'open'}
                    onChange={(v) => {
                      if (v === 'hide') {
                        setShowHangingBunk(false);
                      } else {
                        setHangingBunkFolded(v === 'folded');
                      }
                    }}
                  />
                  <div className="space-y-1">
                    <div className="text-[11px] text-slate-300">Bunk Frame</div>
                    <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-950/60 p-0.5 ring-1 ring-slate-800">
                      {(['black', 'aluminium', 'lime', 'ply'] as BunkFrameFinish[]).map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setBunkFrameFinish(f)}
                          className={`flex items-center justify-center gap-1.5 rounded-md py-1 text-[10px] font-medium transition-colors ${
                            bunkFrameFinish === f
                              ? 'bg-slate-800 text-sky-300'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-white/25"
                            style={{ backgroundColor: BUNK_FRAME_META[f].color }}
                          />
                          <span>{BUNK_FRAME_META[f].label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          <SegmentedRow<PlyFinish>
            label="Ply & Sofa Coat"
            options={(['natural', 'clearCoat', 'lightWash'] as PlyFinish[]).map((f) => ({
              id: f,
              label: PLY_FINISH_META[f].label,
            }))}
            value={plyFinish}
            onChange={setPlyFinish}
          />
          <div className="space-y-1">
            <div className="text-[11px] text-slate-300">Cushion Upholstery</div>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-950/60 p-0.5 ring-1 ring-slate-800">
              {(['slate', 'graphite', 'olive', 'tan'] as CushionMaterial[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setCushionMaterial(m)}
                  className={`flex items-center justify-center gap-1.5 rounded-md py-1 text-[10px] font-medium transition-colors ${
                    cushionMaterial === m
                      ? 'bg-slate-800 text-sky-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full ring-1 ring-white/20"
                    style={{ backgroundColor: CUSHION_MATERIAL_META[m].color }}
                  />
                  {CUSHION_MATERIAL_META[m].label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-[11px] text-slate-300">Kitchen Finish</div>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-950/60 p-0.5 ring-1 ring-slate-800">
              {(['darkSlate', 'natural', 'clearCoat', 'lightWash'] as KitchenFinish[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setKitchenFinish(f)}
                  className={`rounded-md py-1 text-[10px] font-medium transition-colors ${
                    kitchenFinish === f
                      ? 'bg-slate-800 text-sky-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {KITCHEN_FINISH_META[f].label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Cab & Side */}
        <section className="space-y-2 border-t border-slate-800/80 pt-2.5">
          <SegmentedRow<CabSeparation>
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
            <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-950/50 px-2 py-1">
              <span className="text-[11px] text-slate-300">Divider &amp; Shelf</span>
              <div className="flex rounded-md bg-slate-900 p-0.5 ring-1 ring-slate-800">
                {MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setCabDividerMode(m.id)}
                    className={`rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
                      cabDividerMode === m.id
                        ? 'bg-sky-500/20 text-sky-300'
                        : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          )}
          {cabSeparation === 'curtains' && (
            <SegmentedRow
              label="Curtains"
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
              <SegmentedRow
                label="Area Divider"
                options={[
                  { id: 'show', label: 'Show' },
                  { id: 'hide', label: 'Hide' },
                ]}
                value={showSleepDivider ? 'show' : 'hide'}
                onChange={(v) => setShowSleepDivider(v === 'show')}
              />
              <SegmentedRow
                label="Area Curtains"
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

          <div className="space-y-1">
            <div className="text-[11px] text-slate-300">Interior Lights</div>
            <div className="grid grid-cols-3 gap-1">
              {[
                { label: 'Ceiling', active: lightsCeiling, toggle: () => setLightsCeiling(!lightsCeiling) },
                { label: 'Cabinets', active: lightsCabinets, toggle: () => setLightsCabinets(!lightsCabinets) },
                { label: 'Sofas', active: lightsSofas, toggle: () => setLightsSofas(!lightsSofas) },
              ].map((l) => (
                <button
                  key={l.label}
                  type="button"
                  onClick={l.toggle}
                  className={`rounded-md py-1 text-[10px] font-medium ring-1 transition-colors ${
                    l.active
                      ? 'bg-amber-500/20 text-amber-200 ring-amber-400/40'
                      : 'bg-slate-900/60 text-slate-500 ring-slate-800 hover:text-slate-300'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>

          {(layoutPreset === 'lengthwise-twin' || layoutPreset === 'front-lounge') && (
            <SegmentedRow<PeoplePose>
              label="People (Scale)"
              options={PEOPLE_POSE_OPTIONS}
              value={peoplePose}
              onChange={setPeoplePose}
            />
          )}

          <SegmentedRow
            label="Drive Side"
            options={[
              { id: 'RHD', label: 'UK' },
              { id: 'LHD', label: 'EU/US' },
            ]}
            value={driveSide}
            onChange={setDriveSide}
          />
        </section>
      </div>
    </aside>
  );
}
