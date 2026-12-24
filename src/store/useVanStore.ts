import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { DriveSide, FloorVariant } from '../data/vanSpecs';
import type { FanPosition, SolarLayoutId } from '../components/scene/RoofEquipment';
import type {
  CushionMaterial,
  KitchenFinish,
  LiningMaterial,
  PlyFinish,
  WorktopFinish,
} from '../components/scene/PlyLining';
import type {
  FloorMaterial,
  SubfloorThickness,
} from '../components/scene/CargoFloor';
import type { LTrackFinish } from '../components/scene/LTrackSystem';
import type { BunkFrameFinish } from '../components/scene/HangingBunk';
import type { PeoplePose } from '../components/scene/ScalePeople';
import {
  CamperComponent,
  LAYOUT_PRESETS,
  LayoutPresetId,
} from '../data/starterComponents';

export type ShellVisibilityMode = 'solid' | 'xray' | 'hidden';
export type RearDoorAngle = 0 | 90 | 180 | 270;
export type CabSeat = 'driver' | 'bench';
export type CabSeparation = 'open' | 'bulkhead' | 'curtains' | 'divider';
export type WorkbenchTab = 'layout' | 'build' | 'style' | 'parts';

export type CameraPreset =
  | 'perspective'
  | 'top'
  | 'left'
  | 'right'
  | 'rear'
  | 'interior';

export interface ShellVisibility {
  roof: ShellVisibilityMode;
  leftWall: ShellVisibilityMode;
  rightWall: ShellVisibilityMode;
  rearDoors: ShellVisibilityMode;
  cab: ShellVisibilityMode;
}

/**
 * Mirrors preset component X positions when switching between UK (RHD, left sliding door)
 * and EU/US (LHD, right sliding door) so furniture stays against the solid wall
 * and the sliding door entry stays clear.
 */
function getComponentsForPreset(
  presetId: LayoutPresetId,
  driveSide: DriveSide,
): CamperComponent[] {
  const flip = driveSide === 'RHD' ? -1 : 1;
  return LAYOUT_PRESETS[presetId].components.map((c) => ({
    ...c,
    position: {
      ...c.position,
      x: c.position.x * flip,
    },
  }));
}

export interface ContextMenuState {
  componentId: string;
  x: number;
  y: number;
}

interface ComponentOverride {
  position: { x: number; y: number; z: number };
  visible: boolean;
}

const DEFAULT_PERSISTED_SETTINGS = {
  // Default to UK version (RHD: steering wheel on right, sliding door on left/nearside)
  driveSide: 'RHD' as DriveSide,
  floorVariant: 'FWD_LOW' as FloorVariant,
  cabSeparation: 'divider' as CabSeparation,
  cabDividerMode: 'solid' as ShellVisibilityMode,
  cabCurtainsOpen: true,
  slidingDoorOpen: false,
  rearDoorAngle: 0 as RearDoorAngle,
  rearFacing: { driver: false, bench: false } as Record<CabSeat, boolean>,
  bedExpanded: false,
  toiletSlidOut: false,
  tableExpanded: false,
  showCabTable: false,
  galleyExtensionOpen: false,
  sinkCoverOn: false,
  rearShowerOpen: false,
  payloadWetWater: true,
  payloadAdults: 3 as 1 | 2 | 3,
  payloadLimitKg: 950 as 750 | 950 | 1100,
  fanPosition: 'front' as FanPosition,
  solarRackMode: 'solid' as ShellVisibilityMode,
  solarPanelsMode: 'solid' as ShellVisibilityMode,
  solarLayoutId: 'fourPack' as SolarLayoutId,
  showWallLining: true,
  showCeilingLining: true,
  showInsulation: true,
  showFloor: true,
  subfloorThickness: 12 as SubfloorThickness,
  floorMaterial: 'lvt' as FloorMaterial,
  showLTrack: true,
  lTrackFinish: 'black' as LTrackFinish,
  lTrackFloor: true,
  lTrackWalls: true,
  lTrackCeiling: true,
  showHangingBunk: true,
  hangingBunkFolded: false,
  bunkFrameFinish: 'black' as BunkFrameFinish,
  showSleepDivider: true,
  showSleepCurtains: true,
  sleepCurtainsOpen: true,
  lightsCeiling: true,
  lightsCabinets: true,
  lightsSofas: true,
  peoplePose: 'off' as PeoplePose,
  plyFinish: 'natural' as PlyFinish,
  benchPlyFinish: 'natural' as PlyFinish,
  wallMaterial: 'ply' as LiningMaterial,
  ceilingMaterial: 'ply' as LiningMaterial,
  cushionMaterial: 'slate' as CushionMaterial,
  kitchenFinish: 'darkSlate' as KitchenFinish,
  worktopFinish: 'oak' as WorktopFinish,
  tableFinish: 'oak' as WorktopFinish,
  shell: {
    roof: 'xray',
    leftWall: 'solid',
    rightWall: 'solid',
    rearDoors: 'solid',
    cab: 'solid',
  } as ShellVisibility,
  sofaCushionsMode: 'solid' as ShellVisibilityMode,
  sofaBoxesMode: 'solid' as ShellVisibilityMode,
  itemModes: {} as Record<string, ShellVisibilityMode>,
  showGrid: true,
  showDimensions: false,
  cameraPreset: 'perspective' as CameraPreset,
  layoutPreset: 'lengthwise-twin' as LayoutPresetId,
  activeTab: 'layout' as WorkbenchTab,
  workbenchCollapsed: false,
};

type PersistedVanState = typeof DEFAULT_PERSISTED_SETTINGS & {
  componentOverrides?: Record<string, ComponentOverride>;
};

const PERSIST_KEYS = Object.keys(
  DEFAULT_PERSISTED_SETTINGS,
) as (keyof typeof DEFAULT_PERSISTED_SETTINGS)[];

interface VanState {
  // Vehicle configuration
  driveSide: DriveSide;
  floorVariant: FloorVariant;
  cabSeparation: CabSeparation;
  cabDividerMode: ShellVisibilityMode;
  cabCurtainsOpen: boolean;
  slidingDoorOpen: boolean;
  rearDoorAngle: RearDoorAngle;
  rearFacing: Record<CabSeat, boolean>;
  /** Lounge layouts: false = sofa mode, true = middle infill expanded into a double bed */
  bedExpanded: boolean;
  /** Long Twin layout: slides the BOXIO toilet drawer out from the sliding-door-side sofa into the front cargo bay */
  toiletSlidOut: boolean;
  /** Long Twin layout: unfolds bi-fold Lagun dining table (450 -> 680 mm) */
  tableExpanded: boolean;
  /** Removable pedestal table between swiveled front cab seats */
  showCabTable: boolean;
  /** Flip-up worktop extension leaf on kitchen galley / under-hob pull-out prep board in Long Twin */
  galleyExtensionOpen: boolean;
  /** Flush drop-in hardwood cutting board covering the recessed galley sink */
  sinkCoverOn: boolean;
  /** Rear-door outdoor shower wand, curtain frame & teak mat */
  rearShowerOpen: boolean;
  /** Payload calculator settings */
  payloadWetWater: boolean;
  payloadAdults: 1 | 2 | 3;
  payloadLimitKg: 750 | 950 | 1100;
  fanPosition: FanPosition;
  solarRackMode: ShellVisibilityMode;
  solarPanelsMode: ShellVisibilityMode;
  /** Roof solar packing — default four 200 W Renogy-class panels */
  solarLayoutId: SolarLayoutId;
  showWallLining: boolean;
  showCeilingLining: boolean;
  showInsulation: boolean;
  showFloor: boolean;
  subfloorThickness: SubfloorThickness;
  floorMaterial: FloorMaterial;
  showLTrack: boolean;
  lTrackFinish: LTrackFinish;
  lTrackFloor: boolean;
  lTrackWalls: boolean;
  lTrackCeiling: boolean;
  showHangingBunk: boolean;
  hangingBunkFolded: boolean;
  bunkFrameFinish: BunkFrameFinish;
  showSleepDivider: boolean;
  showSleepCurtains: boolean;
  sleepCurtainsOpen: boolean;
  lightsCeiling: boolean;
  lightsCabinets: boolean;
  lightsSofas: boolean;
  peoplePose: PeoplePose;
  plyFinish: PlyFinish;
  benchPlyFinish: PlyFinish;
  wallMaterial: LiningMaterial;
  ceilingMaterial: LiningMaterial;
  cushionMaterial: CushionMaterial;
  kitchenFinish: KitchenFinish;
  worktopFinish: WorktopFinish;
  tableFinish: WorktopFinish;

  // Shell visibility & visual aids
  shell: ShellVisibility;
  sofaCushionsMode: ShellVisibilityMode;
  sofaBoxesMode: ShellVisibilityMode;
  /** Per-item display overrides (Solid / X-Ray / Hide) set via right-click menu */
  itemModes: Record<string, ShellVisibilityMode>;
  contextMenu: ContextMenuState | null;
  detailsComponentId: string | null;
  showGrid: boolean;
  showDimensions: boolean;
  uiHidden: boolean;
  activeTab: WorkbenchTab;
  workbenchCollapsed: boolean;

  // Camera
  cameraPreset: CameraPreset;
  cameraRequestCount: number;
  screenshotRequestCount: number;

  // Interior components & layout preset
  layoutPreset: LayoutPresetId;
  components: CamperComponent[];
  selectedComponentId: string | null;

  // Actions
  setDriveSide: (side: DriveSide) => void;
  setFloorVariant: (variant: FloorVariant) => void;
  setCabSeparation: (cabSeparation: CabSeparation) => void;
  setCabDividerMode: (mode: ShellVisibilityMode) => void;
  setCabCurtainsOpen: (open: boolean) => void;
  setSlidingDoorOpen: (open: boolean) => void;
  setRearDoorAngle: (angle: RearDoorAngle) => void;
  setRearFacing: (seat: CabSeat, rear: boolean) => void;
  setBedExpanded: (expanded: boolean) => void;
  setToiletSlidOut: (slidOut: boolean) => void;
  setTableExpanded: (expanded: boolean) => void;
  setShowCabTable: (show: boolean) => void;
  setGalleyExtensionOpen: (open: boolean) => void;
  setSinkCoverOn: (on: boolean) => void;
  setRearShowerOpen: (open: boolean) => void;
  setPayloadWetWater: (wet: boolean) => void;
  setPayloadAdults: (adults: 1 | 2 | 3) => void;
  setPayloadLimitKg: (limit: 750 | 950 | 1100) => void;
  setFanPosition: (pos: FanPosition) => void;
  setSolarRackMode: (mode: ShellVisibilityMode) => void;
  setSolarPanelsMode: (mode: ShellVisibilityMode) => void;
  setSolarLayoutId: (id: SolarLayoutId) => void;
  setShowWallLining: (show: boolean) => void;
  setShowCeilingLining: (show: boolean) => void;
  setShowInsulation: (show: boolean) => void;
  setShowFloor: (show: boolean) => void;
  setSubfloorThickness: (thickness: SubfloorThickness) => void;
  setFloorMaterial: (material: FloorMaterial) => void;
  setShowLTrack: (show: boolean) => void;
  setLTrackFinish: (finish: LTrackFinish) => void;
  setLTrackFloor: (show: boolean) => void;
  setLTrackWalls: (show: boolean) => void;
  setLTrackCeiling: (show: boolean) => void;
  setShowHangingBunk: (show: boolean) => void;
  setHangingBunkFolded: (folded: boolean) => void;
  setBunkFrameFinish: (finish: BunkFrameFinish) => void;
  setShowSleepDivider: (show: boolean) => void;
  setShowSleepCurtains: (show: boolean) => void;
  setSleepCurtainsOpen: (open: boolean) => void;
  setLightsCeiling: (on: boolean) => void;
  setLightsCabinets: (on: boolean) => void;
  setLightsSofas: (on: boolean) => void;
  setAllLights: (on: boolean) => void;
  setPeoplePose: (pose: PeoplePose) => void;
  setPlyFinish: (finish: PlyFinish) => void;
  setBenchPlyFinish: (finish: PlyFinish) => void;
  setWallMaterial: (mat: LiningMaterial) => void;
  setCeilingMaterial: (mat: LiningMaterial) => void;
  setCushionMaterial: (mat: CushionMaterial) => void;
  setKitchenFinish: (finish: KitchenFinish) => void;
  setWorktopFinish: (finish: WorktopFinish) => void;
  setTableFinish: (finish: WorktopFinish) => void;
  setItemMode: (id: string, mode: ShellVisibilityMode) => void;
  openContextMenu: (componentId: string, x: number, y: number) => void;
  closeContextMenu: () => void;
  setDetailsComponentId: (id: string | null) => void;
  setShellPart: (part: keyof ShellVisibility, mode: ShellVisibilityMode) => void;
  setSofaCushionsMode: (mode: ShellVisibilityMode) => void;
  setSofaBoxesMode: (mode: ShellVisibilityMode) => void;
  applyCutawayPreset: (preset: 'open' | 'xray' | 'full') => void;
  setShowGrid: (show: boolean) => void;
  setShowDimensions: (show: boolean) => void;
  setUiHidden: (hidden: boolean) => void;
  setActiveTab: (tab: WorkbenchTab) => void;
  setWorkbenchCollapsed: (collapsed: boolean) => void;
  setCameraPreset: (preset: CameraPreset) => void;
  requestScreenshot: () => void;
  setLayoutPreset: (presetId: LayoutPresetId) => void;
  toggleComponentVisibility: (id: string) => void;
  setAllComponentsVisible: (visible: boolean) => void;
  selectComponent: (id: string | null) => void;
  updateComponentPosition: (
    id: string,
    axis: 'x' | 'y' | 'z',
    value: number,
  ) => void;
  resetComponentPosition: (id: string) => void;
  resetLayout: () => void;
  resetAllSettings: () => void;
}

function getFreshDefaults() {
  return {
    ...DEFAULT_PERSISTED_SETTINGS,
    rearFacing: { ...DEFAULT_PERSISTED_SETTINGS.rearFacing },
    shell: { ...DEFAULT_PERSISTED_SETTINGS.shell },
    itemModes: {},
  };
}

export const useVanStore = create<VanState>()(
  persist(
    (set) => ({
      ...getFreshDefaults(),

      contextMenu: null,
      detailsComponentId: null,
      uiHidden: false,

      cameraRequestCount: 0,
      screenshotRequestCount: 0,

      components: getComponentsForPreset(
        DEFAULT_PERSISTED_SETTINGS.layoutPreset,
        DEFAULT_PERSISTED_SETTINGS.driveSide,
      ),
      selectedComponentId: null,

  setDriveSide: (driveSide) =>
    set((state) => {
      if (state.driveSide === driveSide) return state;
      return {
        driveSide,
        components: state.components.map((c) => ({
          ...c,
          position: { ...c.position, x: -c.position.x },
        })),
      };
    }),

  setFloorVariant: (floorVariant) => set({ floorVariant }),
  setCabSeparation: (cabSeparation) => set({ cabSeparation }),
  setCabDividerMode: (cabDividerMode) => set({ cabDividerMode }),
  setCabCurtainsOpen: (cabCurtainsOpen) => set({ cabCurtainsOpen }),
  setSlidingDoorOpen: (slidingDoorOpen) => set({ slidingDoorOpen }),
  setRearDoorAngle: (rearDoorAngle) =>
    set((state) => ({
      rearDoorAngle,
      // Automatically show the rear doors if the user picks an opening angle while hidden
      shell:
        state.shell.rearDoors === 'hidden'
          ? { ...state.shell, rearDoors: 'solid' }
          : state.shell,
    })),
  setRearFacing: (seat, rear) =>
    set((state) => ({ rearFacing: { ...state.rearFacing, [seat]: rear } })),
  setBedExpanded: (bedExpanded) => set({ bedExpanded }),
  setToiletSlidOut: (toiletSlidOut) => set({ toiletSlidOut }),
  setTableExpanded: (tableExpanded) => set({ tableExpanded }),
  setShowCabTable: (showCabTable) => set({ showCabTable }),
  setGalleyExtensionOpen: (galleyExtensionOpen) => set({ galleyExtensionOpen }),
  setSinkCoverOn: (sinkCoverOn) => set({ sinkCoverOn }),
  setRearShowerOpen: (rearShowerOpen) =>
    set((state) => {
      if (!rearShowerOpen) return { rearShowerOpen: false };
      return {
        rearShowerOpen: true,
        rearDoorAngle: state.rearDoorAngle === 0 ? 90 : state.rearDoorAngle,
        shell:
          state.shell.rearDoors === 'hidden'
            ? { ...state.shell, rearDoors: 'solid' }
            : state.shell,
      };
    }),
  setPayloadWetWater: (payloadWetWater) => set({ payloadWetWater }),
  setPayloadAdults: (payloadAdults) => set({ payloadAdults }),
  setPayloadLimitKg: (payloadLimitKg) => set({ payloadLimitKg }),
  setFanPosition: (fanPosition) => set({ fanPosition }),
  setSolarRackMode: (solarRackMode) => set({ solarRackMode }),
  setSolarPanelsMode: (solarPanelsMode) => set({ solarPanelsMode }),
  setSolarLayoutId: (solarLayoutId) => set({ solarLayoutId }),
  setShowWallLining: (showWallLining) => set({ showWallLining }),
  setShowCeilingLining: (showCeilingLining) => set({ showCeilingLining }),
  setShowInsulation: (showInsulation) => set({ showInsulation }),
  setShowFloor: (showFloor) => set({ showFloor }),
  setSubfloorThickness: (subfloorThickness) => set({ subfloorThickness }),
  setFloorMaterial: (floorMaterial) => set({ floorMaterial }),
  setShowLTrack: (showLTrack) => set({ showLTrack }),
  setLTrackFinish: (lTrackFinish) => set({ lTrackFinish }),
  setLTrackFloor: (lTrackFloor) => set({ lTrackFloor }),
  setLTrackWalls: (lTrackWalls) => set({ lTrackWalls }),
  setLTrackCeiling: (lTrackCeiling) => set({ lTrackCeiling }),
  setShowHangingBunk: (showHangingBunk) => set({ showHangingBunk }),
  setHangingBunkFolded: (hangingBunkFolded) => set({ hangingBunkFolded }),
  setBunkFrameFinish: (bunkFrameFinish) => set({ bunkFrameFinish }),
  setShowSleepDivider: (showSleepDivider) => set({ showSleepDivider }),
  setShowSleepCurtains: (showSleepCurtains) => set({ showSleepCurtains }),
  setSleepCurtainsOpen: (sleepCurtainsOpen) => set({ sleepCurtainsOpen }),
  setLightsCeiling: (lightsCeiling) => set({ lightsCeiling }),
  setLightsCabinets: (lightsCabinets) => set({ lightsCabinets }),
  setLightsSofas: (lightsSofas) => set({ lightsSofas }),
  setAllLights: (on) =>
    set({ lightsCeiling: on, lightsCabinets: on, lightsSofas: on }),
  setPeoplePose: (peoplePose) => set({ peoplePose }),
  setPlyFinish: (plyFinish) => set({ plyFinish }),
  setBenchPlyFinish: (benchPlyFinish) => set({ benchPlyFinish }),
  setWallMaterial: (wallMaterial) => set({ wallMaterial }),
  setCeilingMaterial: (ceilingMaterial) => set({ ceilingMaterial }),
  setCushionMaterial: (cushionMaterial) => set({ cushionMaterial }),
  setKitchenFinish: (kitchenFinish) => set({ kitchenFinish }),
  setWorktopFinish: (worktopFinish) => set({ worktopFinish }),
  setTableFinish: (tableFinish) => set({ tableFinish }),
  setItemMode: (id, mode) =>
    set((state) => ({
      itemModes: { ...state.itemModes, [id]: mode },
      components: state.components.map((c) =>
        c.id === id ? { ...c, visible: mode !== 'hidden' } : c,
      ),
    })),
  openContextMenu: (componentId, x, y) =>
    set({
      selectedComponentId: componentId,
      contextMenu: { componentId, x, y },
    }),
  closeContextMenu: () => set({ contextMenu: null }),
  setDetailsComponentId: (detailsComponentId) =>
    set({ detailsComponentId, contextMenu: null }),

  setShellPart: (part, mode) =>
    set((state) => ({
      shell: { ...state.shell, [part]: mode },
    })),
  setSofaCushionsMode: (sofaCushionsMode) => set({ sofaCushionsMode }),
  setSofaBoxesMode: (sofaBoxesMode) => set({ sofaBoxesMode }),

  applyCutawayPreset: (preset) =>
    set(() => {
      if (preset === 'open') {
        return {
          shell: {
            roof: 'hidden',
            leftWall: 'solid',
            rightWall: 'solid',
            rearDoors: 'hidden',
            cab: 'solid',
          },
        };
      }
      if (preset === 'xray') {
        return {
          shell: {
            roof: 'xray',
            leftWall: 'xray',
            rightWall: 'xray',
            rearDoors: 'xray',
            cab: 'xray',
          },
        };
      }
      return {
        slidingDoorOpen: false,
        rearDoorAngle: 0,
        shell: {
          roof: 'solid',
          leftWall: 'solid',
          rightWall: 'solid',
          rearDoors: 'solid',
          cab: 'solid',
        },
      };
    }),

  setShowGrid: (showGrid) => set({ showGrid }),
  setShowDimensions: (showDimensions) => set({ showDimensions }),
  setUiHidden: (uiHidden) => set({ uiHidden, contextMenu: null }),
  setActiveTab: (activeTab) => set({ activeTab }),
  setWorkbenchCollapsed: (workbenchCollapsed) => set({ workbenchCollapsed }),

  setCameraPreset: (cameraPreset) =>
    set((state) => ({
      cameraPreset,
      cameraRequestCount: state.cameraRequestCount + 1,
    })),

  requestScreenshot: () =>
    set((state) => ({
      screenshotRequestCount: state.screenshotRequestCount + 1,
    })),

  setLayoutPreset: (layoutPreset) =>
    set((state) => ({
      layoutPreset,
      bedExpanded: false,
      toiletSlidOut: false,
      tableExpanded: false,
      galleyExtensionOpen: false,
      sinkCoverOn: false,
      rearShowerOpen: false,
      components: getComponentsForPreset(layoutPreset, state.driveSide),
      selectedComponentId: null,
    })),

  toggleComponentVisibility: (id) =>
    set((state) => ({
      components: state.components.map((c) =>
        c.id === id ? { ...c, visible: !c.visible } : c,
      ),
    })),

  setAllComponentsVisible: (visible) =>
    set((state) => ({
      components: state.components.map((c) => ({ ...c, visible })),
    })),

  selectComponent: (selectedComponentId) => set({ selectedComponentId }),

  updateComponentPosition: (id, axis, value) =>
    set((state) => ({
      components: state.components.map((c) =>
        c.id === id
          ? { ...c, position: { ...c.position, [axis]: Math.round(value) } }
          : c,
      ),
    })),

  resetComponentPosition: (id) =>
    set((state) => {
      const defaults = getComponentsForPreset(state.layoutPreset, state.driveSide);
      const target = defaults.find((c) => c.id === id);
      if (!target) return state;
      return {
        components: state.components.map((c) =>
          c.id === id ? { ...c, position: { ...target.position } } : c,
        ),
      };
    }),

  resetLayout: () =>
    set((state) => ({
      bedExpanded: false,
      toiletSlidOut: false,
      tableExpanded: false,
      galleyExtensionOpen: false,
      sinkCoverOn: false,
      rearShowerOpen: false,
      itemModes: {},
      components: getComponentsForPreset(state.layoutPreset, state.driveSide),
      selectedComponentId: null,
    })),

  resetAllSettings: () => {
    set((state) => ({
      ...getFreshDefaults(),
      components: getComponentsForPreset(
        DEFAULT_PERSISTED_SETTINGS.layoutPreset,
        DEFAULT_PERSISTED_SETTINGS.driveSide,
      ),
      selectedComponentId: null,
      contextMenu: null,
      detailsComponentId: null,
      uiHidden: false,
      cameraRequestCount: state.cameraRequestCount + 1,
    }));
    try {
      useVanStore.persist.clearStorage();
    } catch {
      // Ignore storage errors (e.g., restricted browsing modes)
    }
  },
    }),
    {
      name: 'esprinter-camper-visualizer-settings',
      version: 4,
      migrate: (persistedState, version) => {
        const state = (persistedState ?? {}) as Partial<PersistedVanState>;
        if (version < 2 && state.componentOverrides) {
          const next = { ...state.componentOverrides };
          delete next['middle-infill'];
          delete next['electrical-box'];
          state.componentOverrides = next;
        }
        if (version < 4 && state.layoutPreset === 'front-lounge') {
          delete state.componentOverrides;
        }
        return state;
      },
      storage: createJSONStorage(() => localStorage),
      partialize: (state): PersistedVanState => {
        const picked = {} as Record<string, unknown>;
        for (const key of PERSIST_KEYS) {
          picked[key] = state[key];
        }
        const componentOverrides: Record<string, ComponentOverride> = {};
        for (const c of state.components) {
          componentOverrides[c.id] = {
            position: { x: c.position.x, y: c.position.y, z: c.position.z },
            visible: c.visible,
          };
        }
        return {
          ...(picked as typeof DEFAULT_PERSISTED_SETTINGS),
          componentOverrides,
        };
      },
      merge: (persistedState, currentState): VanState => {
        const persisted = (persistedState ?? {}) as Partial<PersistedVanState>;
        const {
          componentOverrides,
          shell: persistedShell,
          rearFacing: persistedRearFacing,
          layoutPreset: persistedPreset,
          driveSide: persistedDriveSide,
          ...rest
        } = persisted;

        const layoutPreset: LayoutPresetId =
          persistedPreset && persistedPreset in LAYOUT_PRESETS
            ? persistedPreset
            : currentState.layoutPreset;

        const driveSide: DriveSide =
          persistedDriveSide === 'LHD' || persistedDriveSide === 'RHD'
            ? persistedDriveSide
            : currentState.driveSide;

        const mergedComponents = getComponentsForPreset(layoutPreset, driveSide).map((c) => {
          const override = componentOverrides?.[c.id];
          if (!override) return c;
          const pos = override.position;
          const validPos =
            pos &&
            typeof pos.x === 'number' &&
            Number.isFinite(pos.x) &&
            typeof pos.y === 'number' &&
            Number.isFinite(pos.y) &&
            typeof pos.z === 'number' &&
            Number.isFinite(pos.z);
          return {
            ...c,
            position: validPos ? { x: pos.x, y: pos.y, z: pos.z } : c.position,
            visible:
              typeof override.visible === 'boolean' ? override.visible : c.visible,
          };
        });

        const safeRest: Partial<VanState> = {};
        for (const key of PERSIST_KEYS) {
          if (key === 'shell' || key === 'rearFacing' || key === 'layoutPreset' || key === 'driveSide') {
            continue;
          }
          if (key in rest && rest[key as keyof typeof rest] !== undefined) {
            (safeRest as Record<string, unknown>)[key] = rest[key as keyof typeof rest];
          }
        }

        return {
          ...currentState,
          ...safeRest,
          driveSide,
          layoutPreset,
          shell: {
            ...currentState.shell,
            ...(persistedShell ?? {}),
          },
          rearFacing: {
            ...currentState.rearFacing,
            ...(persistedRearFacing ?? {}),
          },
          itemModes:
            rest.itemModes && typeof rest.itemModes === 'object'
              ? { ...rest.itemModes }
              : currentState.itemModes,
          components: mergedComponents,
        };
      },
    },
  ),
);
