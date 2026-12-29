import { CamperComponent, LayoutPresetId } from './starterComponents';
import { getEstimatedSpecs } from './componentSpecs';
import type { ConstructionMode } from '../components/scene/AluProfileFrame';
import type { CabSeparation } from '../store/useVanStore';

/** eSprinter L2 wheelbase coordinates relative to bulkhead (z = 0 mm). */
export const FRONT_AXLE_Z = -1520;
export const REAR_AXLE_Z = 2150;
export const WHEELBASE_MM = REAR_AXLE_Z - FRONT_AXLE_Z; // 3,670 mm

/**
 * 1st-gen Mercedes-Benz eSprinter L2H2 FWD (55 kWh gross / 47 kWh usable, UK RHD).
 * 3,500 kg GVW − ~2,769 kg MIRO (which already includes a 75 kg driver) = 731 kg nominal payload.
 */
export const GEN1_55KWH_PAYLOAD_LIMIT_KG = 731;

export interface PayloadParams {
  components: CamperComponent[];
  showFloor: boolean;
  subfloorThickness: 6 | 12;
  showWallLining: boolean;
  showCeilingLining: boolean;
  showInsulation: boolean;
  showLTrack: boolean;
  showHangingBunk: boolean;
  layoutPreset: LayoutPresetId;
  cabSeparation: CabSeparation;
  showSleepDivider: boolean;
  showCabTable: boolean;
  adults: 1 | 2 | 3;
  wetWater: boolean;
  payloadLimitKg: number;
  constructionMode?: ConstructionMode;
}

export interface PayloadBreakdown {
  componentsDryKg: number;
  weightSavedKg: number;
  envelopeKg: number;
  waterKg: number;
  passengersKg: number;
  gearKg: number;
  totalKg: number;
  remainingKg: number;
  utilizationPct: number;
  frontAxlePct: number;
  rearAxlePct: number;
  status: 'ok' | 'warn' | 'over';
}

export function calculatePayload(params: PayloadParams): PayloadBreakdown {
  let momentSum = 0;
  let massSum = 0;

  const addMass = (kg: number, zMm: number) => {
    if (kg <= 0) return;
    massSum += kg;
    momentSum += kg * zMm;
  };

  // 1. Visible conversion components (dry weight)
  const mode: ConstructionMode = params.constructionMode ?? 'alu';
  let componentsDryKg = 0;
  let plyBaselineKg = 0;
  for (const c of params.components) {
    if (!c.visible) continue;
    const w = getEstimatedSpecs(c, mode).weightKgNum;
    const wPly = getEstimatedSpecs(c, 'ply').weightKgNum;
    const zCenter = c.position.z + c.dimensions.depth / 2;
    componentsDryKg += w;
    plyBaselineKg += wPly;
    addMass(w, zCenter);
  }
  const weightSavedKg = Math.max(0, Math.round(plyBaselineKg - componentsDryKg));

  // 2. Shell lining, floor, hardware & structural add-ons
  let envelopeKg = 0;
  const addEnv = (kg: number, zMm: number) => {
    envelopeKg += kg;
    addMass(kg, zMm);
  };

  if (params.showFloor) addEnv(params.subfloorThickness === 12 ? 42 : 28, 1687);
  if (params.showWallLining) addEnv(24, 1687);
  if (params.showCeilingLining) addEnv(14, 1687);
  if (params.showInsulation) addEnv(10, 1687);
  if (params.showLTrack) addEnv(12, 1687);
  if (params.showHangingBunk && params.layoutPreset !== 'transverse') {
    addEnv(18, params.layoutPreset === 'front-lounge' ? 1005 : 2400);
  }
  if (params.cabSeparation === 'divider' || params.cabSeparation === 'bulkhead') {
    addEnv(10, 0);
  }
  if (params.showSleepDivider && params.layoutPreset === 'lengthwise-twin') {
    addEnv(6, 1410);
  }
  if (params.showCabTable) {
    addEnv(7, -100);
  }

  // 3. Water load (25 L fresh under-sink jerrycan + 10 L hot water heater)
  let waterKg = 0;
  if (params.wetWater) {
    const tank = params.components.find((c) => c.visible && c.visualType === 'waterTank');
    const heater = params.components.find((c) => c.visible && c.visualType === 'waterHeater');
    if (tank) {
      waterKg += 25;
      addMass(25, tank.position.z + tank.dimensions.depth / 2);
    }
    if (heater) {
      waterKg += 10;
      addMass(10, heater.position.z + heater.dimensions.depth / 2);
    }
  }

  // 4. Additional passengers beyond the 75 kg driver already included in UK/EU MIRO (2,769 kg),
  //    plus personal gear/food (25 kg per adult, z = 1,900 mm).
  const passengersKg = Math.max(0, params.adults - 1) * 75;
  addMass(passengersKg, -580);

  const gearKg = params.adults * 25;
  addMass(gearKg, 1900);

  const totalKg = Math.round(massSum);
  const remainingKg = Math.round(params.payloadLimitKg - massSum);
  const utilizationPct =
    params.payloadLimitKg > 0 ? (massSum / params.payloadLimitKg) * 100 : 100;

  // Front / Rear axle load share based on combined CG relative to wheelbase
  const cgZ = massSum > 0 ? momentSum / massSum : (FRONT_AXLE_Z + REAR_AXLE_Z) / 2;
  const rawRearShare = ((cgZ - FRONT_AXLE_Z) / WHEELBASE_MM) * 100;
  const rearAxlePct = Math.round(Math.max(0, Math.min(100, rawRearShare)));
  const frontAxlePct = 100 - rearAxlePct;

  const status: PayloadBreakdown['status'] =
    utilizationPct > 95 ? 'over' : utilizationPct >= 80 ? 'warn' : 'ok';

  return {
    componentsDryKg: Math.round(componentsDryKg),
    weightSavedKg,
    envelopeKg: Math.round(envelopeKg),
    waterKg: Math.round(waterKg),
    passengersKg,
    gearKg,
    totalKg,
    remainingKg,
    utilizationPct,
    frontAxlePct,
    rearAxlePct,
    status,
  };
}
