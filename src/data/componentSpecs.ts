import { CamperComponent } from './starterComponents';

export interface EstimatedComponentSpecs {
  thickness: string;
  weightKg: string;
  weightKgNum: number;
  materialNote: string;
}

/** Returns estimated thickness, formatted weight string, numeric dry weight (kg), and material note. */
export function getEstimatedSpecs(item: CamperComponent): EstimatedComponentSpecs {
  const { width, depth, height } = item.dimensions;
  const volLiters = (width * depth * height) / 1_000_000;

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
      const w = Math.round(volLiters * 0.065 + 10);
      return {
        thickness: '40 mm worktop · 18 mm carcass',
        weightKg: `~${w} kg`,
        weightKgNum: w,
        materialNote: 'Marine-ply / slate carcass with hardwood or laminate top',
      };
    }
    case 'fridgeUnit':
      return {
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
      const w = Number((volLiters * 0.06 + 3.5).toFixed(1));
      return {
        thickness: '18 mm marine ply',
        weightKg: `~${w.toFixed(1)} kg`,
        weightKgNum: w,
        materialNote: 'Tapered upper locker contoured to eSprinter H2 wall',
      };
    }
    case 'wardrobe':
      return {
        thickness: '15 mm lightweight ply',
        weightKg: '~26 kg',
        weightKgNum: 26,
        materialNote: 'Floor-to-ceiling contoured wardrobe with hanging rail & utility plinth',
      };
    case 'bench': {
      const w = Math.round(volLiters * 0.048 + 6);
      return {
        thickness: '15 mm ply base · 120 mm foam',
        weightKg: `~${w} kg`,
        weightKgNum: w,
        materialNote: '15 mm lightweight poplar ply base · 120 mm foam',
      };
    }
    case 'lounge':
      return {
        thickness: '18 mm ply base · 130 mm foam',
        weightKg: '~62 kg (incl. table & infill)',
        weightKgNum: 62,
        materialNote: 'Convertible L-sofa with high-density foam & ply storage',
      };
    case 'infill':
      return {
        thickness: '120 mm mattress · 18 mm slats',
        weightKg: '~11 kg',
        weightKgNum: 11,
        materialNote: 'Removable wall armrest laid flat over slatted frame',
      };
    case 'bed':
      return {
        thickness: '18 mm ply deck · 120 mm mattress',
        weightKg: '~38 kg',
        weightKgNum: 38,
        materialNote: 'Elevated transverse platform + foam mattress',
      };
    case 'waterTank':
      return {
        thickness: '6 mm MDPE tank wall',
        weightKg: '~8 kg empty · ~104 kg full',
        weightKgNum: 8,
        materialNote: 'Food-grade baffled fresh water tank',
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
        thickness: '15 mm ply enclosure',
        weightKg: '~36 kg (est. w/ LiFePO4 bank)',
        weightKgNum: 36,
        materialNote: 'Battery bank, MPPT solar controller & inverter bay',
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
        thickness: 'Aluminium extrusions & brackets',
        weightKg: '~22 kg',
        weightKgNum: 22,
        materialNote: 'C-track raised aluminium frame with crossbars',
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
      return {
        thickness: '80 mm tray · 12 mm lined walls',
        weightKg: '~32 kg (est.)',
        weightKgNum: 32,
        materialNote: 'Waterproof corner shower enclosure with curtain rail',
      };
    case 'greyWaterTank':
      return {
        thickness: '6 mm insulated MDPE',
        weightKg: '~6.5 kg empty · ~66.5 kg full',
        weightKgNum: 6.5,
        materialNote: 'Under-chassis 60 L baffled grey waste water tank with drain valve',
      };
    case 'auxHeater':
      return {
        thickness: 'Cast alu burner housing',
        weightKg: '~5.5 kg (incl. ducting & tank)',
        weightKgNum: 5.5,
        materialNote: 'Autoterm Air 2D 2 kW auxiliary heater preserving eSprinter HV range',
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
