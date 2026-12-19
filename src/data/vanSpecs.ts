/**
 * Mercedes-Benz eSprinter L2H2 (VS30 Medium Wheelbase, High Roof)
 * All dimensions are in millimeters (mm).
 * In Three.js scene space, 1 unit = 1 meter (mm / 1000).
 */

export type DriveSide = 'LHD' | 'RHD';
export type FloorVariant = 'FWD_LOW' | 'RWD_HIGH';

export interface VanDimensions {
  cargoLength: number; // Floor length from bulkhead to rear doors
  maxWidth: number; // Max interior width at waist/floor level
  roofWidth: number; // Interior width at ceiling level (Sprinter wall taper)
  interiorHeight: number; // Floor to ceiling height
  wallThickness: number; // Structural wall thickness for visualization
  wheelArch: {
    betweenWidth: number; // Clear width between wheel arches
    length: number; // Longitudinal length of arch housing
    height: number; // Height above cargo floor
    centerFromBulkhead: number; // Distance from bulkhead (z=0) to arch center
  };
  slidingDoor: {
    width: number;
    height: number;
    startFromBulkhead: number; // Distance from bulkhead to front edge of door
  };
  rearDoor: {
    width: number;
    height: number;
  };
  cab: {
    length: number; // Front cab + hood reference length
  };
}

export const ESPRINTER_L2H2_SPECS: Record<FloorVariant, VanDimensions> = {
  FWD_LOW: {
    cargoLength: 3375,
    maxWidth: 1787,
    roofWidth: 1520,
    interiorHeight: 2009,
    wallThickness: 45,
    wheelArch: {
      betweenWidth: 1350,
      length: 960,
      height: 345,
      centerFromBulkhead: 2150,
    },
    slidingDoor: {
      width: 1260,
      height: 1818,
      startFromBulkhead: 140,
    },
    rearDoor: {
      width: 1555,
      height: 1846,
    },
    cab: {
      length: 2240,
    },
  },
  RWD_HIGH: {
    cargoLength: 3375,
    maxWidth: 1787,
    roofWidth: 1520,
    interiorHeight: 1918,
    wallThickness: 45,
    wheelArch: {
      betweenWidth: 1350,
      length: 960,
      height: 345,
      centerFromBulkhead: 2150,
    },
    slidingDoor: {
      width: 1260,
      height: 1740,
      startFromBulkhead: 140,
    },
    rearDoor: {
      width: 1555,
      height: 1760,
    },
    cab: {
      length: 2240,
    },
  },
};

export const MM_TO_M = 0.001;
export const mm = (value: number): number => value * MM_TO_M;

/** Shared inner wall profile for the shell and side-wall fixings. */
export function wallInwardAt(y: number, height: number, maxTaper: number): number {
  const beltY = height * 0.4;
  if (y <= beltY) return 0;
  const t = Math.min(1, (y - beltY) / (height - beltY));
  const s = t * t * (3 - 2 * t);
  return maxTaper * (0.15 * t + 0.85 * s);
}
