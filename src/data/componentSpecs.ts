import { CamperComponent } from './starterComponents';
import type { ConstructionMode } from '../components/scene/AluProfileFrame';

export interface EstimatedComponentSpecs {
  thickness: string;
  weightKg: string;
  weightKgNum: number;
  materialNote: string;
}

/** Returns estimated thickness, formatted weight string, numeric dry weight (kg), and material note. */
export function getEstimatedSpecs(
  item: CamperComponent,
  constructionMode: ConstructionMode = 'alu',
): EstimatedComponentSpecs {
  const { width, depth, height } = item.dimensions;
  const volLiters = (width * depth * height) / 1_000_000;
  const isAlu = constructionMode === 'alu';

  switch (item.visualType) {
    case 'table': {
      const w = Number((width * depth * 0.000018 + 3.2).toFixed(1));
      return {
        thickness: '25 mm tabletop',
        weightKg: `~${w.toFixed(1)} kg (incl. arm)`,
        weightKgNum: w,
        materialNote: 'Solid oak / laminate top with anodized aluminium Lagun arm',
      };
    }
    case 'galley':
    case 'storagePod': {
      const plyW = Math.round(volLiters * 0.065 + 10);
      const w = isAlu ? Math.max(8, Math.round(plyW * 0.66)) : plyW;
      return isAlu
        ? {
            thickness: '3030 alu frame · 6 mm ply · 28 mm top',
            weightKg: `~${w} kg (−${plyW - w} kg vs ply)`,
            weightKgNum: w,
            materialNote: '3030 T-slot aluminium frame + 90° gussets + 6 mm poplar ply skin',
          }
        : {
            thickness: '40 mm worktop · 18 mm carcass',
            weightKg: `~${w} kg`,
            weightKgNum: w,
            materialNote: 'Marine-ply / slate carcass with hardwood or laminate top',
          };
    }
    case 'fridgeUnit':
      return isAlu
        ? {
            thickness: '3030 alu frame · 6 mm ply · 28 mm top',
            weightKg: '~23.0 kg (incl. 16.5 kg fridge)',
            weightKgNum: 23.0,
            materialNote: 'LIKEEM 59L fridge in 3030 T-slot aluminium housing (−5.5 kg vs ply)',
          }
        : {
            thickness: '40 mm worktop · 18 mm housing',
            weightKg: '~28.5 kg (incl. 16.5 kg fridge)',
            weightKgNum: 28.5,
            materialNote: 'LIKEEM 59L compressor fridge built into 880 mm cabinet',
          };
    case 'fridge':
      return {
        thickness: 'Insulated cabinet walls (~40 mm)',
        weightKg: '~16.5 kg (empty)',
        weightKgNum: 16.5,
        materialNote: 'LIKEEM 59L 12V/24V dual-zone compressor fridge/freezer',
      };
    case 'overheadCabinet':
    case 'bungeeRack': {
      const plyW = Number((volLiters * 0.06 + 3.5).toFixed(1));
      const w = isAlu ? Number((plyW * 0.68).toFixed(1)) : plyW;
      return isAlu
        ? {
            thickness: '2020 alu frame · 6 mm ply',
            weightKg: `~${w.toFixed(1)} kg`,
            weightKgNum: w,
            materialNote: '2020 T-slot aluminium skeleton + 6 mm lightweight ply panels',
          }
        : {
            thickness: '18 mm marine ply',
            weightKg: `~${w.toFixed(1)} kg`,
            weightKgNum: w,
            materialNote: 'Tapered upper locker contoured to eSprinter H2 wall',
          };
    }
    case 'wardrobe':
      return isAlu
        ? {
            thickness: '3030 alu frame · 6 mm ply · bungee cords',
            weightKg: '~15 kg (−9 kg vs ply)',
            weightKgNum: 15,
            materialNote: '3030 T-slot aluminium tower with contoured shelves & retaining bungee cords',
          }
        : {
            thickness: '15 mm lightweight ply · bungee cords',
            weightKg: '~24 kg',
            weightKgNum: 24,
            materialNote: 'Floor-to-ceiling contoured open shelves with bungee cords & utility plinth',
          };
    case 'bench': {
      const plyW = Math.round(volLiters * 0.048 + 6);
      const w = isAlu ? Math.max(8, Math.round(plyW * 0.65)) : plyW;
      return isAlu
        ? {
            thickness: '3030 alu frame · 6 mm ply · 120 mm foam',
            weightKg: `~${w} kg (−${plyW - w} kg vs ply)`,
            weightKgNum: w,
            materialNote: '3030 T-slot aluminium bench base + brackets + 6 mm poplar ply & foam',
          }
        : {
            thickness: '15 mm ply base · 120 mm foam',
            weightKg: `~${w} kg`,
            weightKgNum: w,
            materialNote: '15 mm lightweight poplar ply base · 120 mm foam',
          };
    }
    case 'lounge':
      return isAlu
        ? {
            thickness: '3030 alu frame · 6 mm ply · 130 mm foam',
            weightKg: '~58 kg (incl. table & infill)',
            weightKgNum: 58,
            materialNote: '3030 T-slot aluminium L-sofa frame + corner gussets + 6 mm ply (−20 kg vs ply)',
          }
        : {
            thickness: '18 mm ply base · 130 mm foam',
            weightKg: '~78 kg (incl. table & infill)',
            weightKgNum: 78,
            materialNote: 'Convertible L-sofa with high-density foam & ply storage',
          };
    case 'infill':
      return isAlu
        ? {
            thickness: '120 mm mattress · 2020 alu slats',
            weightKg: '~7.5 kg',
            weightKgNum: 7.5,
            materialNote: 'Removable armrest over lightweight 2020 aluminium slatted bridge',
          }
        : {
            thickness: '120 mm mattress · 18 mm slats',
            weightKg: '~11 kg',
            weightKgNum: 11,
            materialNote: 'Removable wall armrest laid flat over slatted frame',
          };
    case 'bed':
      return isAlu
        ? {
            thickness: '3030 alu frame · 6 mm deck · 120 mm foam',
            weightKg: '~27 kg (−11 kg vs ply)',
            weightKgNum: 27,
            materialNote: '3030 T-slot aluminium platform + lightweight deck & mattress',
          }
        : {
            thickness: '18 mm ply deck · 120 mm mattress',
            weightKg: '~38 kg',
            weightKgNum: 38,
            materialNote: 'Elevated transverse platform + foam mattress',
          };
    case 'waterTank':
      return {
        thickness: 'HDPE removable jerrycan (25 L)',
        weightKg: '~1.5 kg empty · ~26.5 kg full',
        weightKgNum: 1.5,
        materialNote: 'Food-grade 25 L under-sink fresh water jerrycan (−81.5 kg wet vs 100 L tank)',
      };
    case 'waterPump':
      return {
        thickness: 'Compact 12V diaphragm body',
        weightKg: '~1.8 kg',
        weightKgNum: 1.8,
        materialNote: 'Shurflo / Seaflo-class pressurized fresh water pump',
      };
    case 'waterHeater':
      return {
        thickness: 'Insulated steel casing',
        weightKg: '~3.5 kg dry · ~13.5 kg full',
        weightKgNum: 3.5,
        materialNote: 'FVSTR 10L 12V DC / 230V AC dual-power water heater',
      };
    case 'electrical':
      return {
        thickness: '12 mm ply enclosure (empty)',
        weightKg: '~5 kg (battery & inverter listed separately)',
        weightKgNum: 5,
        materialNote: 'Dry enclosure housing the separately listed Fogstar 300Ah battery & Victron inverter',
      };
    case 'boxioToilet':
      return {
        thickness: 'Recycled PP Eurobox (400 × 300 × 280 mm)',
        weightKg: '~3.9 kg empty',
        weightKgNum: 3.9,
        materialNote:
          'BOXIO Urine Diverting Toilet Starter Set (5 L urine canister + 5.7 L solids container, hemp litter & bio-bags)',
      };
    case 'solarPanel':
      return {
        thickness: '35 mm anodized alu frame',
        weightKg: '~11.5 kg each',
        weightKgNum: 11.5,
        materialNote: 'Renogy 200W rigid monocrystalline solar module',
      };
    case 'roofFan':
      return {
        thickness: '64 mm low-profile dome',
        weightKg: '~2.8 kg',
        weightKgNum: 2.8,
        materialNote: 'G&C Le Mans 12V motorised roof ventilator',
      };
    case 'roofRack':
      return {
        thickness: '4040 side rails · 3030 crossbars · 12× C-track feet',
        weightKg: '~25.3 kg (incl. A4 hardware)',
        weightKgNum: 25.3,
        materialNote: '6.55 m of 4040 + 8.82 m of 3030 extrusion bolted to VS30 roof C-tracks',
      };
    case 'windDeflector':
      return {
        thickness: '3 mm powder-coated alu',
        weightKg: '~6 kg',
        weightKgNum: 6,
        materialNote: 'Full perimeter aerodynamic fairing trim',
      };
    case 'inverter':
      return {
        thickness: 'Steel / alu chassis',
        weightKg: '~15.5 kg',
        weightKgNum: 15.5,
        materialNote: 'Victron MultiPlus 12/2000/80-32 pure-sine inverter/charger',
      };
    case 'houseBattery':
      return {
        thickness: 'ABS case w/ internal heater',
        weightKg: '~29.5 kg',
        weightKgNum: 29.5,
        materialNote: 'Fogstar Drift Gen2 12V 300Ah LiFePO4 battery bank',
      };
    case 'wetRoom':
      return isAlu
        ? {
            thickness: '3030/2020 alu frame · 4 mm composite',
            weightKg: '~23 kg (−9 kg vs ply)',
            weightKgNum: 23,
            materialNote: '3030/2020 aluminium corner frame + waterproof composite panels',
          }
        : {
            thickness: '80 mm tray · 12 mm lined walls',
            weightKg: '~32 kg (est.)',
            weightKgNum: 32,
            materialNote: 'Waterproof corner shower enclosure with curtain rail',
          };
    case 'greyWaterTank': {
      const isInternalSmall = item.position.y >= 0 && volLiters < 35;
      return isInternalSmall
        ? {
            thickness: 'HDPE removable jerrycan (~25 L)',
            weightKg: '~2.2 kg empty · ~27 kg full',
            weightKgNum: 2.2,
            materialNote: 'Internal 25 L under-sink grey water tank (freeze-proof, clears eSprinter HV battery)',
          }
        : {
            thickness: '6 mm insulated MDPE (spare-wheel bay)',
            weightKg: '~6.5 kg empty · ~66.5 kg full',
            weightKgNum: 6.5,
            materialNote: 'Rear-overhang 60 L baffled grey waste tank behind eSprinter rear axle',
          };
    }
    case 'auxHeater':
      return {
        thickness: 'Cast alu burner housing',
        weightKg: '~5.5 kg (incl. ducting & tank)',
        weightKgNum: 5.5,
        materialNote: 'Autoterm Air 2D 2 kW auxiliary heater preserving eSprinter HV range',
      };
    case 'retractableStep':
      return {
        thickness: '68 mm slim cassette · ribbed alu tread',
        weightKg: '~5.8 kg (incl. sill brackets)',
        weightKgNum: 5.8,
        materialNote: 'Thule Slide-Out 400 manual cassette step mounted to outer sill clear of eSprinter HV battery',
      };
    case 'rearLadderWheel':
      return {
        thickness: '32 mm tubular alu · 235/65 R16C spare',
        weightKg: '~39 kg (~11 kg carrier + ~28 kg wheel)',
        weightKgNum: 39,
        materialNote: 'Mule Overland Sprinter 907 black powder-coated aluminium ladder & hinge-mounted spare wheel carrier',
      };
    default: {
      const w = Math.max(1, Math.round(volLiters * 0.05));
      return {
        thickness: '—',
        weightKg: `~${w} kg`,
        weightKgNum: w,
        materialNote: 'Camper conversion component',
      };
    }
  }
}

/** Formats GBP price consistently (omits .00 for whole pounds). */
export function formatGbp(price: number, estimate?: boolean): string {
  const formatted = price.toLocaleString('en-GB', {
    minimumFractionDigits: price % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return `${estimate ? '~' : ''}£${formatted}`;
}
