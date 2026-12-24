export type ComponentCategory =
  | 'sleeping'
  | 'kitchen'
  | 'cooling'
  | 'utilities'
  | 'storage'
  | 'seating'
  | 'bathroom';

export type ComponentVisualType =
  | 'bed'
  | 'galley'
  | 'fridge'
  | 'fridgeUnit'
  | 'electrical'
  | 'waterTank'
  | 'waterPump'
  | 'waterHeater'
  | 'roofFan'
  | 'solarPanel'
  | 'roofRack'
  | 'windDeflector'
  | 'inverter'
  | 'houseBattery'
  | 'overheadCabinet'
  | 'bungeeRack'
  | 'bench'
  | 'lounge'
  | 'storagePod'
  | 'foldingBunk'
  | 'infill'
  | 'table'
  | 'wetRoom'
  | 'wardrobe'
  | 'boxioToilet'
  | 'greyWaterTank'
  | 'auxHeater'
  | 'box';

export type LayoutPresetId =
  | 'transverse'
  | 'lengthwise-twin'
  | 'front-lounge';

export interface CamperComponent {
  id: string;
  name: string;
  category: ComponentCategory;
  visualType: ComponentVisualType;
  /** Dimensions in mm: width (X), depth (Z), height (Y) */
  dimensions: {
    width: number;
    depth: number;
    height: number;
  };
  /** Position in mm: x = center offset from van centerline, y = bottom height off floor, z = front edge from bulkhead */
  position: {
    x: number;
    y: number;
    z: number;
  };
  color: string;
  visible: boolean;
  notes: string;
  priceGbp?: number;
  priceEstimate?: boolean;
  productUrl?: string;
}

export interface LayoutPreset {
  id: LayoutPresetId;
  label: string;
  shortLabel: string;
  description: string;
  components: CamperComponent[];
}

export const CATEGORY_LABELS: Record<ComponentCategory, string> = {
  sleeping: 'Sleeping',
  kitchen: 'Kitchen',
  cooling: 'Cooling',
  utilities: 'Utilities',
  storage: 'Storage',
  seating: 'Seating',
  bathroom: 'Bathroom',
};

export const TRANSVERSE_COMPONENTS: CamperComponent[] = [
  {
    id: 'bed-platform',
    name: 'Rear Transverse Bed',
    category: 'sleeping',
    visualType: 'bed',
    dimensions: { width: 1680, depth: 1400, height: 180 },
    position: { x: 0, y: 780, z: 1960 },
    color: '#cbd5e1',
    visible: true,
    notes:
      'Elevated 1,680 × 1,400 mm transverse bed sized to fit flush between the lined ply walls (1,787 mm bare − 2 × 50 mm ribs/ply).',
  },
  {
    id: 'kitchen-galley',
    name: 'Kitchen Galley Unit',
    category: 'kitchen',
    visualType: 'galley',
    dimensions: { width: 500, depth: 1300, height: 880 },
    position: { x: -593, y: 0, z: 580 },
    color: '#d6b98c',
    visible: true,
    notes:
      'Offside oak-top galley with recessed stainless sink and single-zone induction hob, flush to the lined wall.',
  },
  {
    id: 'compressor-fridge',
    name: 'LIKEEM 59L 12V Fridge',
    category: 'cooling',
    visualType: 'fridge',
    dimensions: { width: 450, depth: 470, height: 630 },
    position: { x: 615, y: 0, z: 1440 },
    color: '#334155',
    visible: true,
    notes:
      'LIKEEM 59L 12V/24V dual-zone compressor fridge/freezer (Amazon B0HF7WSLRW: 470 W × 450 D × 630 H mm) placed by the sliding door for inside/outside access.',
    priceGbp: 203.99,
    productUrl: 'https://www.amazon.co.uk/dp/B0HF7WSLRW',
  },
  {
    id: 'electrical-box',
    name: 'Electrical & Battery Box',
    category: 'utilities',
    visualType: 'electrical',
    dimensions: { width: 320, depth: 1100, height: 520 },
    position: { x: 680, y: 0, z: 1960 },
    color: '#475569',
    visible: true,
    notes:
      'Wheel-arch housing for LiFePO4 house battery bank, MPPT solar charger, and inverter — kept dry on the side opposite the water system.',
  },
  {
    id: 'water-tank',
    name: 'Fresh Water Tank (100L)',
    category: 'utilities',
    visualType: 'waterTank',
    dimensions: { width: 300, depth: 1050, height: 460 },
    position: { x: -690, y: 0, z: 1960 },
    color: '#38bdf8',
    visible: true,
    notes:
      '100L wheel-arch fresh water tank on the kitchen side for short plumbing runs.',
  },
  {
    id: 'water-pump',
    name: '12V Water Pump (Shurflo-class)',
    category: 'utilities',
    visualType: 'waterPump',
    dimensions: { width: 125, depth: 210, height: 115 },
    position: { x: -450, y: 0, z: 2660 },
    color: '#0284c7',
    visible: true,
    notes:
      'Compact 12V diaphragm fresh water pump mounted right beside the water tank on the kitchen side.',
  },
  {
    id: 'water-heater',
    name: 'FVSTR 10L Water Heater (12V/230V)',
    category: 'utilities',
    visualType: 'waterHeater',
    dimensions: { width: 366, depth: 400, height: 300 },
    position: { x: -360, y: 0, z: 2900 },
    color: '#ef4444',
    visible: true,
    notes:
      'FVSTR 10L Dual Power (12V DC / 230V AC) RV water heater with remote controller (Amazon B0FFXW63MQ, ~366 × 400 × 300 mm). Placed in the rear garage next to the 100L water tank and pump on the kitchen side.',
    priceGbp: 249,
    priceEstimate: true,
    productUrl: 'https://www.amazon.co.uk/dp/B0FFXW63MQ',
  },
  {
    id: 'roof-fan-front',
    name: 'G&C Le Mans 12V Roof Fan (Front)',
    category: 'utilities',
    visualType: 'roofFan',
    dimensions: { width: 312, depth: 385, height: 64 },
    position: { x: 0, y: 1945, z: 780 },
    color: '#1e293b',
    visible: true,
    notes:
      'G&C Le Mans 12V roof fan on the 2nd structural rib from the bulkhead (z = 780 mm; ribs at 100 / 780 / 1460 / 2150 / 2750 / 3295 mm). 312 × 385 × 64 mm, cut-out 230–245 mm. Solar rack stands off ~74 mm so panels sit above this fan.',
    priceGbp: 129.99,
    productUrl:
      'https://www.vanventilation.co.uk/products/low-profile-motorised-roof-ventilator-for-vans-black-with-grey-inner-valve',
  },
  {
    id: 'roof-fan-rear',
    name: 'G&C Le Mans 12V Roof Fan (Rear)',
    category: 'utilities',
    visualType: 'roofFan',
    dimensions: { width: 312, depth: 385, height: 64 },
    position: { x: 0, y: 1945, z: 2750 },
    color: '#1e293b',
    visible: true,
    notes:
      'Matching rear Le Mans on the 2nd structural rib from the rear doors (z = 2750 mm). Same 64 mm height; solar array runs continuously over both fans.',
    priceGbp: 129.99,
    productUrl:
      'https://www.vanventilation.co.uk/products/low-profile-motorised-roof-ventilator-for-vans-black-with-grey-inner-valve',
  },
  {
    id: 'overhead-cabinet',
    name: 'Overhead Storage Cabinet',
    category: 'storage',
    visualType: 'overheadCabinet',
    dimensions: { width: 280, depth: 1400, height: 340 },
    position: { x: -589, y: 1540, z: 480 },
    color: '#c8a878',
    visible: true,
    notes:
      'Marine-ply upper locker cleared for the tapered upper wall, steel ribs, and 6 mm ply lining.',
  },
  {
    id: 'dinette-bench',
    name: 'Dinette Storage Bench',
    category: 'seating',
    visualType: 'bench',
    dimensions: { width: 480, depth: 500, height: 450 },
    position: { x: -600, y: 0, z: 40 },
    color: '#64748b',
    visible: true,
    notes:
      'Single-seat storage bench behind the front seat with under-seat storage.',
  },
  {
    id: 'boxio-toilet',
    name: 'BOXIO Urine Diverting Toilet',
    category: 'bathroom',
    visualType: 'boxioToilet',
    dimensions: { width: 300, depth: 400, height: 280 },
    position: { x: 0, y: 0, z: 1980 },
    color: '#1c2128',
    visible: true,
    notes:
      'BOXIO Urine Diverting Toilet Starter Set (400 × 300 × 280 mm Eurobox, 5 L urine canister + 5.7 L solids container, waterless & chemical-free). Tucked in the accessible center cubby under the front of the transverse bed.',
    priceGbp: 189.99,
    productUrl: 'https://boxio.uk/products/urine-diverting-toilet-starter-set',
  },
  {
    id: 'grey-water-tank',
    name: 'Under-Slung Grey Water Tank (60L)',
    category: 'utilities',
    visualType: 'greyWaterTank',
    dimensions: { width: 420, depth: 780, height: 170 },
    position: { x: -520, y: -210, z: 620 },
    color: '#475569',
    visible: true,
    notes:
      'Insulated 60 L under-chassis Sprinter grey waste tank slung directly below the kitchen galley sink for short vertical drain runs and frost protection.',
    priceGbp: 145,
    priceEstimate: true,
  },
  {
    id: 'aux-heater',
    name: 'Autoterm Air 2D 2kW Space Heater',
    category: 'utilities',
    visualType: 'auxHeater',
    dimensions: { width: 120, depth: 310, height: 145 },
    position: { x: -580, y: 0, z: 130 },
    color: '#b45309',
    visible: true,
    notes:
      'Dedicated compact 2 kW auxiliary air heater preserving eSprinter HV driving range during cold nights, ducted toward both living and sleeping zones.',
    priceGbp: 485,
    priceEstimate: true,
  },
];

export const LENGTHWISE_TWIN_COMPONENTS: CamperComponent[] = [
  {
    id: 'bed-twin-offside',
    name: 'Lounge Bench / Single Bed (A)',
    category: 'seating',
    visualType: 'bench',
    dimensions: { width: 620, depth: 1915, height: 500 },
    position: { x: -533, y: 0, z: 1410 },
    color: '#64748b',
    visible: true,
    notes:
      '1,915 × 620 mm lengthwise bench flush against the lined wall with 50 mm clearance to the rear doors. 380 mm storage base + 120 mm cushion = 500 mm ergonomic seat height.',
  },
  {
    id: 'bed-twin-nearside',
    name: 'Lounge Bench / Single Bed (B)',
    category: 'seating',
    visualType: 'bench',
    dimensions: { width: 620, depth: 1915, height: 500 },
    position: { x: 533, y: 0, z: 1410 },
    color: '#64748b',
    visible: true,
    notes:
      'Opposite 1,915 × 620 mm lengthwise bench next to the sliding door (380 mm base + 120 mm cushion = 500 mm), housing the front slide-out BOXIO toilet drawer and rear electrical bay.',
  },
  {
    id: 'middle-infill',
    name: 'Middle Infill (Sofa ↔ Double Bed)',
    category: 'sleeping',
    visualType: 'infill',
    dimensions: { width: 446, depth: 1915, height: 120 },
    position: { x: 0, y: 380, z: 1410 },
    color: '#64748b',
    visible: true,
    notes:
      'Sofa mode: the 446 mm armrests sit upright along each bench wall, leaving a clear aisle to the rear doors. Double-bed mode: Bench A’s armrest lays flat across the 446 mm aisle to form a full-width 1,686 × 1,915 mm double bed (50 mm clear of rear doors).',
  },
  {
    id: 'lounge-table',
    name: 'Lagun Swivel Lounge Table (Bi-Fold)',
    category: 'seating',
    visualType: 'table',
    dimensions: { width: 450, depth: 750, height: 730 },
    position: { x: 0, y: 0, z: 1992 },
    color: '#d6b98c',
    visible: true,
    notes:
      'Bi-fold oak tabletop on a Lagun swivel arm mounted to the aisle face of bench A (top 730 mm high, 230 mm knee clearance above 500 mm seats). Compact 450 × 750 mm folded; opens to 680 × 750 mm for 3-adult dining. Lifts out in bed mode.',
  },
  {
    id: 'kitchen-galley',
    name: 'Compact Kitchen Galley',
    category: 'kitchen',
    visualType: 'galley',
    dimensions: { width: 500, depth: 880, height: 880 },
    position: { x: -593, y: 0, z: 530 },
    color: '#d6b98c',
    visible: true,
    notes:
      '880 mm galley run (sink + hob) flush against the lined wall (ribs + 6 mm ply accounted for).',
  },
  {
    id: 'compressor-fridge',
    name: 'LIKEEM 59L Fridge Unit (built-in)',
    category: 'cooling',
    visualType: 'fridgeUnit',
    dimensions: { width: 500, depth: 480, height: 880 },
    position: { x: -593, y: 0, z: 50 },
    color: '#334155',
    visible: true,
    notes:
      'LIKEEM 59L 12V/24V dual-zone fridge (Amazon B0HF7WSLRW: 470 W × 450 D × 630 H mm) built into a 500 × 480 × 880 mm cabinet flush against the lined wall.',
    priceGbp: 203.99,
    productUrl: 'https://www.amazon.co.uk/dp/B0HF7WSLRW',
  },
  {
    id: 'overhead-cabinet',
    name: 'Kitchen Overhead Cabinet',
    category: 'storage',
    visualType: 'overheadCabinet',
    dimensions: { width: 280, depth: 1360, height: 340 },
    position: { x: -589, y: 1540, z: 50 },
    color: '#c8a878',
    visible: true,
    notes: 'Closed marine-ply locker cleared for the tapered upper wall, steel ribs, and 6 mm ply lining.',
  },
  {
    id: 'sofa-rack-a',
    name: 'Bungee Rack (A)',
    category: 'storage',
    visualType: 'bungeeRack',
    dimensions: { width: 280, depth: 1915, height: 340 },
    position: { x: -589, y: 1540, z: 1410 },
    color: '#c8a878',
    visible: true,
    notes:
      '1,915 mm marine-ply cargo rack aligned with the kitchen overhead cabinet, clear of the upper ribs, ply, and rear doors (50 mm gap).',
  },
  {
    id: 'boxio-toilet',
    name: 'BOXIO Urine Diverting Toilet (Slide-Out)',
    category: 'bathroom',
    visualType: 'boxioToilet',
    dimensions: { width: 300, depth: 400, height: 280 },
    position: { x: 454, y: 26, z: 1438 },
    color: '#1c2128',
    visible: true,
    notes:
      'BOXIO Urine Diverting Toilet Starter Set (400 × 300 × 280 mm Eurobox, 5 L urine canister + 5.7 L solids container). Mounted on heavy-duty telescopic runners inside the front bay of the sliding-door-side sofa, sliding out into the internal front cargo floor (usable in both Sofa and Double Bed modes).',
    priceGbp: 189.99,
    productUrl: 'https://boxio.uk/products/urine-diverting-toilet-starter-set',
  },
  {
    id: 'electrical-box',
    name: 'Electrical & Battery Box',
    category: 'utilities',
    visualType: 'electrical',
    dimensions: { width: 300, depth: 900, height: 365 },
    position: { x: 480, y: 0, z: 1880 },
    color: '#475569',
    visible: true,
    notes:
      'Hidden inside bench B behind the front BOXIO slide-out bay (opposite the kitchen & water system): LiFePO4 battery bank, MPPT and inverter (sized to clear the 380 mm bench base).',
  },
  {
    id: 'water-tank',
    name: 'Fresh Water Tank (100L)',
    category: 'utilities',
    visualType: 'waterTank',
    dimensions: { width: 300, depth: 700, height: 360 },
    position: { x: -480, y: 0, z: 1900 },
    color: '#38bdf8',
    visible: true,
    notes:
      'Hidden inside bench A on the kitchen cabinetry side: 300 × 700 × 360 mm fresh water tank, cleared inside the narrowed sofa box.',
  },
  {
    id: 'water-pump',
    name: '12V Water Pump (Shurflo-class)',
    category: 'utilities',
    visualType: 'waterPump',
    dimensions: { width: 125, depth: 210, height: 115 },
    position: { x: -520, y: 0, z: 2660 },
    color: '#0284c7',
    visible: true,
    notes:
      'Compact 12V diaphragm fresh water pump mounted inside bench A right beside the water tank on the kitchen side.',
  },
  {
    id: 'water-heater',
    name: 'FVSTR 10L Water Heater (12V/230V)',
    category: 'utilities',
    visualType: 'waterHeater',
    dimensions: { width: 366, depth: 400, height: 300 },
    position: { x: -520, y: 0, z: 1450 },
    color: '#ef4444',
    visible: true,
    notes:
      'FVSTR 10L Dual Power (12V DC / 230V AC) RV water heater (Amazon B0FFXW63MQ, ~366 × 400 × 300 mm). Inside bench A right behind the kitchen cabinetry and ahead of the water tank.',
    priceGbp: 249,
    priceEstimate: true,
    productUrl: 'https://www.amazon.co.uk/dp/B0FFXW63MQ',
  },
  {
    id: 'roof-fan-front',
    name: 'G&C Le Mans 12V Roof Fan (Front)',
    category: 'utilities',
    visualType: 'roofFan',
    dimensions: { width: 312, depth: 385, height: 64 },
    position: { x: 0, y: 1945, z: 780 },
    color: '#1e293b',
    visible: true,
    notes:
      'G&C Le Mans 12V roof fan on the 2nd structural rib from the bulkhead (z = 780 mm). Solar rack stands off ~74 mm so panels sit above both fans.',
    priceGbp: 129.99,
    productUrl:
      'https://www.vanventilation.co.uk/products/low-profile-motorised-roof-ventilator-for-vans-black-with-grey-inner-valve',
  },
  {
    id: 'roof-fan-rear',
    name: 'G&C Le Mans 12V Roof Fan (Rear)',
    category: 'utilities',
    visualType: 'roofFan',
    dimensions: { width: 312, depth: 385, height: 64 },
    position: { x: 0, y: 1945, z: 2750 },
    color: '#1e293b',
    visible: true,
    notes:
      'Matching rear Le Mans on the 2nd structural rib from the rear doors (z = 2750 mm); solar array runs continuously over both fans.',
    priceGbp: 129.99,
    productUrl:
      'https://www.vanventilation.co.uk/products/low-profile-motorised-roof-ventilator-for-vans-black-with-grey-inner-valve',
  },
  {
    id: 'grey-water-tank',
    name: 'Under-Slung Grey Water Tank (60L)',
    category: 'utilities',
    visualType: 'greyWaterTank',
    dimensions: { width: 420, depth: 780, height: 170 },
    position: { x: -520, y: -210, z: 620 },
    color: '#475569',
    visible: true,
    notes:
      'Insulated 60 L under-chassis Sprinter grey waste tank slung directly below the galley sink for short vertical drain runs and frost protection.',
    priceGbp: 145,
    priceEstimate: true,
  },
  {
    id: 'aux-heater',
    name: 'Autoterm Air 2D 2kW Space Heater',
    category: 'utilities',
    visualType: 'auxHeater',
    dimensions: { width: 120, depth: 310, height: 145 },
    position: { x: -580, y: 0, z: 130 },
    color: '#b45309',
    visible: true,
    notes:
      'Dedicated compact 2 kW auxiliary air heater preserving eSprinter HV driving range during cold nights, ducted toward both living and sleeping zones.',
    priceGbp: 485,
    priceEstimate: true,
  },
];

export const FRONT_LOUNGE_COMPONENTS: CamperComponent[] = [
  {
    id: 'front-lounge',
    name: 'L-Sofa / Double Bed',
    category: 'seating',
    visualType: 'lounge',
    dimensions: { width: 1686, depth: 1950, height: 540 },
    position: { x: 0, y: 0, z: 50 },
    color: '#64748b',
    visible: true,
    notes:
      'Dimensions show the expanded bed (1,686 mm flush between lined ply walls, stepping clear of the extended kitchen from z = 1,400 mm).',
  },
  {
    id: 'wardrobe-cabinet',
    name: 'Full-Height Wardrobe & Utility Closet',
    category: 'storage',
    visualType: 'wardrobe',
    dimensions: { width: 660, depth: 435, height: 1950 },
    position: { x: -513, y: 0, z: 2000 },
    color: '#c8a878',
    visible: true,
    notes:
      'Contoured floor-to-ceiling marine-ply wardrobe filling the 435 mm gap between the L-sofa (z = 2,000 mm) and the corner wet room (z = 2,435 mm). Upper hanging clothes locker + ventilated lower utility bay housing the water heater.',
    priceGbp: 210,
    priceEstimate: true,
  },
  {
    id: 'wet-room',
    name: 'Corner Wet Room (Shower + BOXIO Toilet)',
    category: 'bathroom',
    visualType: 'wetRoom',
    dimensions: { width: 740, depth: 840, height: 1850 },
    position: { x: -473, y: 0, z: 2435 },
    color: '#e2e8f0',
    visible: true,
    notes:
      'Wet room in the rear corner behind the wardrobe (740 × 840 × 1,850 mm) around an 800 × 700 × 80 mm tray, flush to the lined wall and 100 mm forward of the rear doors, housing the shower and portable BOXIO separating toilet.',
  },
  {
    id: 'boxio-toilet',
    name: 'BOXIO Urine Diverting Toilet',
    category: 'bathroom',
    visualType: 'boxioToilet',
    dimensions: { width: 300, depth: 400, height: 280 },
    position: { x: -620, y: 80, z: 2490 },
    color: '#1c2128',
    visible: true,
    notes:
      'BOXIO Urine Diverting Toilet Starter Set (400 × 300 × 280 mm Eurobox, 5 L urine canister + 5.7 L solids container). Seated on the wet-room shower tray so it can easily lift out during showering.',
    priceGbp: 189.99,
    productUrl: 'https://boxio.uk/products/urine-diverting-toilet-starter-set',
  },
  {
    id: 'kitchen-drawer-pod',
    name: 'Front Kitchen Drawer Unit',
    category: 'kitchen',
    visualType: 'storagePod',
    dimensions: { width: 500, depth: 610, height: 880 },
    position: { x: 593, y: 0, z: 1400 },
    color: '#d6b98c',
    visible: true,
    notes:
      '610 mm 3-drawer kitchen extension meeting the rear edge of the sliding side door opening (z = 1,400 mm) under one continuous 1,950 mm worktop.',
  },
  {
    id: 'kitchen-galley',
    name: 'Kitchen Galley Unit',
    category: 'kitchen',
    visualType: 'galley',
    dimensions: { width: 500, depth: 820, height: 880 },
    position: { x: 593, y: 0, z: 2010 },
    color: '#d6b98c',
    visible: true,
    notes:
      'Continuous oak worktop with recessed sink, tap, single induction hob, and under-hob telescopic pull-out prep board.',
  },
  {
    id: 'compressor-fridge',
    name: 'Built-In Fridge Unit (LIKEEM 59L)',
    category: 'cooling',
    visualType: 'fridgeUnit',
    dimensions: { width: 500, depth: 520, height: 880 },
    position: { x: 593, y: 0, z: 2830 },
    color: '#334155',
    visible: true,
    notes:
      'LIKEEM 59L 12V/24V dual-zone fridge (Amazon B0HF7WSLRW: 470 W × 450 D × 630 H mm) built under the rear kitchen worktop flush to the lined wall.',
    priceGbp: 203.99,
    productUrl: 'https://www.amazon.co.uk/dp/B0HF7WSLRW',
  },
  {
    id: 'overhead-cabinet',
    name: 'Extended Kitchen Overhead Cabinets',
    category: 'storage',
    visualType: 'overheadCabinet',
    dimensions: { width: 280, depth: 1925, height: 340 },
    position: { x: 589, y: 1540, z: 1400 },
    color: '#c8a878',
    visible: true,
    notes:
      'Full-length 1,925 mm 4-door marine-ply upper locker spanning from the sliding side door (z = 1,400 mm) to 50 mm clear of the rear doors (z = 3,325 mm), cleared for the tapered upper wall and 6 mm ply lining.',
  },
  {
    id: 'water-heater',
    name: 'FVSTR 10L Water Heater (12V/230V)',
    category: 'utilities',
    visualType: 'waterHeater',
    dimensions: { width: 366, depth: 400, height: 300 },
    position: { x: -400, y: 0, z: 2018 },
    color: '#ef4444',
    visible: true,
    notes:
      'FVSTR 10L Dual Power (12V DC / 230V AC) RV water heater (Amazon B0FFXW63MQ, ~366 × 400 × 300 mm). Enclosed cleanly inside the lower utility bay of the wardrobe, right next to the wet room.',
    priceGbp: 249,
    priceEstimate: true,
    productUrl: 'https://www.amazon.co.uk/dp/B0FFXW63MQ',
  },
  {
    id: 'roof-fan-front',
    name: 'G&C Le Mans 12V Roof Fan (Front)',
    category: 'utilities',
    visualType: 'roofFan',
    dimensions: { width: 312, depth: 385, height: 64 },
    position: { x: 0, y: 1945, z: 780 },
    color: '#1e293b',
    visible: true,
    notes:
      'G&C Le Mans 12V roof fan on the 2nd structural rib from the bulkhead (z = 780 mm). Solar rack stands off ~74 mm so panels sit above both fans.',
    priceGbp: 129.99,
    productUrl:
      'https://www.vanventilation.co.uk/products/low-profile-motorised-roof-ventilator-for-vans-black-with-grey-inner-valve',
  },
  {
    id: 'roof-fan-rear',
    name: 'G&C Le Mans 12V Roof Fan (Rear)',
    category: 'utilities',
    visualType: 'roofFan',
    dimensions: { width: 312, depth: 385, height: 64 },
    position: { x: 0, y: 1945, z: 2750 },
    color: '#1e293b',
    visible: true,
    notes:
      'Matching rear Le Mans on the 2nd structural rib from the rear doors (z = 2750 mm); solar array runs continuously over both fans.',
    priceGbp: 129.99,
    productUrl:
      'https://www.vanventilation.co.uk/products/low-profile-motorised-roof-ventilator-for-vans-black-with-grey-inner-valve',
  },
  {
    id: 'grey-water-tank',
    name: 'Under-Slung Grey Water Tank (60L)',
    category: 'utilities',
    visualType: 'greyWaterTank',
    dimensions: { width: 420, depth: 780, height: 170 },
    position: { x: 520, y: -210, z: 2050 },
    color: '#475569',
    visible: true,
    notes:
      'Insulated 60 L under-chassis Sprinter grey waste tank slung beneath the kitchen galley.',
    priceGbp: 145,
    priceEstimate: true,
  },
  {
    id: 'aux-heater',
    name: 'Autoterm Air 2D 2kW Space Heater',
    category: 'utilities',
    visualType: 'auxHeater',
    dimensions: { width: 120, depth: 310, height: 145 },
    position: { x: -430, y: 0, z: 1675 },
    color: '#b45309',
    visible: true,
    notes:
      'Dedicated compact 2 kW auxiliary air heater preserving eSprinter HV driving range during cold nights, tucked inside the rear L-sofa storage bay.',
    priceGbp: 485,
    priceEstimate: true,
  },
];

/**
 * Roof array + power electronics priced for the shopping list (emerald tags).
 * Drawn in RoofEquipment / electrical bay — list entries use null / box meshes.
 * Shared across all interior layout presets.
 */
export const ROOF_SOLAR_AND_POWER_COMPONENTS: CamperComponent[] = [
  {
    id: 'solar-panel-200-a',
    name: 'Renogy 200W Rigid Solar Panel',
    category: 'utilities',
    visualType: 'solarPanel',
    dimensions: { width: 1480, depth: 670, height: 35 },
    position: { x: 0, y: 2050, z: 200 },
    color: '#0f1d3a',
    visible: true,
    notes:
      'Four-panel array (1/4): Renogy 200 W rigid mono ~1,480 × 670 × 35 mm. Total array 800 W — no fifth panel.',
    priceGbp: 132.99,
    productUrl: 'https://www.pfjones.co.uk/renogy-200w-rigid-mono-solar-panel.html',
  },
  {
    id: 'solar-panel-200-b',
    name: 'Renogy 200W Rigid Solar Panel',
    category: 'utilities',
    visualType: 'solarPanel',
    dimensions: { width: 1480, depth: 670, height: 35 },
    position: { x: 0, y: 2050, z: 900 },
    color: '#0f1d3a',
    visible: true,
    notes: 'Four-panel array (2/4): Renogy 200 W. Total array 800 W — no fifth panel.',
    priceGbp: 132.99,
    productUrl: 'https://www.pfjones.co.uk/renogy-200w-rigid-mono-solar-panel.html',
  },
  {
    id: 'solar-panel-200-c',
    name: 'Renogy 200W Rigid Solar Panel',
    category: 'utilities',
    visualType: 'solarPanel',
    dimensions: { width: 1480, depth: 670, height: 35 },
    position: { x: 0, y: 2050, z: 1600 },
    color: '#0f1d3a',
    visible: true,
    notes: 'Four-panel array (3/4): Renogy 200 W. Total array 800 W — no fifth panel.',
    priceGbp: 132.99,
    productUrl: 'https://www.pfjones.co.uk/renogy-200w-rigid-mono-solar-panel.html',
  },
  {
    id: 'solar-panel-200-d',
    name: 'Renogy 200W Rigid Solar Panel',
    category: 'utilities',
    visualType: 'solarPanel',
    dimensions: { width: 1480, depth: 670, height: 35 },
    position: { x: 0, y: 2050, z: 2300 },
    color: '#0f1d3a',
    visible: true,
    notes: 'Four-panel array (4/4): Renogy 200 W. Total array 800 W — no fifth panel.',
    priceGbp: 132.99,
    productUrl: 'https://www.pfjones.co.uk/renogy-200w-rigid-mono-solar-panel.html',
  },
  {
    id: 'roof-rack-alu',
    name: 'Aluminium Roof Rack Frame',
    category: 'utilities',
    visualType: 'roofRack',
    dimensions: { width: 1480, depth: 3275, height: 74 },
    position: { x: 0, y: 1980, z: 50 },
    color: '#b8c0cc',
    visible: true,
    notes:
      'Raised aluminium rails + feet + crossbars bolted into factory Sprinter C-tracks. ~74 mm standoff clears both Le Mans fans (64 mm + 10 mm airflow).',
    priceGbp: 220,
    priceEstimate: true,
    productUrl: 'https://highpeakconversions.co.uk/product/streamlined-solar-brackets-silver',
  },
  {
    id: 'wind-deflectors',
    name: 'Roof Wind Deflectors (full perimeter)',
    category: 'utilities',
    visualType: 'windDeflector',
    dimensions: { width: 1520, depth: 3300, height: 90 },
    position: { x: 0, y: 1960, z: 40 },
    color: '#0b1220',
    visible: true,
    notes:
      'Black aero trim around the full aluminium rack perimeter (~12 mm off the roof). Front skirt raked ~12°. Estimate for a full perimeter fairing kit.',
    priceGbp: 140,
    priceEstimate: true,
    productUrl: 'https://www.amazon.co.uk/dp/B0D59KL283',
  },
  {
    id: 'victron-inverter',
    name: 'Victron MultiPlus 12/2000 (2 kVA)',
    category: 'utilities',
    visualType: 'inverter',
    dimensions: { width: 506, depth: 236, height: 147 },
    position: { x: -710, y: 80, z: 2200 },
    color: '#1e3a5f',
    visible: true,
    notes:
      'Victron MultiPlus 12/2000/80-32 pure-sine inverter/charger (PMP122200000): 2000 VA / 1600 W continuous, 80 A charger. Housed with the house electrics.',
    priceGbp: 660.99,
    productUrl:
      'https://www.wiredcampers.co.uk/products/victron-energy-multiplus-12-2000-80-2000va-1600w-230v-inverter-charger-ve-bus',
  },
  {
    id: 'fogstar-battery',
    name: 'Fogstar Drift 300Ah 12V LiFePO4',
    category: 'utilities',
    visualType: 'houseBattery',
    dimensions: { width: 193, depth: 383, height: 250 },
    position: { x: -710, y: 40, z: 2500 },
    color: '#0f766e',
    visible: true,
    notes:
      'Fogstar Drift Gen2 12V 300Ah LiFePO4 (3,840 Wh), Bluetooth BMS, heater, Victron plug-and-play. House bank under the bench / electrical bay.',
    priceGbp: 649.99,
    productUrl: 'https://www.fogstar.co.uk/products/fogstar-drift-gen2-12v-300ah-lithium-leisure-battery',
  },
];

export const LAYOUT_PRESETS: Record<LayoutPresetId, LayoutPreset> = {
  transverse: {
    id: 'transverse',
    label: 'Transverse Bed',
    shortLabel: 'Transverse',
    description: '1,740 × 1,400 mm cross-van bed with larger front galley & bench',
    components: [...TRANSVERSE_COMPONENTS, ...ROOF_SOLAR_AND_POWER_COMPONENTS],
  },
  'lengthwise-twin': {
    id: 'lengthwise-twin',
    label: 'Lengthwise Twin Lounge',
    shortLabel: 'Long Twin',
    description:
      'Two 1,915 × 620 mm benches over the wheel arches (storage hidden below). Middle infill: sofa ↔ full-width 1,686 × 1,915 mm double bed.',
    components: [...LENGTHWISE_TWIN_COMPONENTS, ...ROOF_SOLAR_AND_POWER_COMPONENTS],
  },
  'front-lounge': {
    id: 'front-lounge',
    label: 'Front L-Lounge',
    shortLabel: 'Front L-Lounge',
    description:
      'Convertible front L-sofa; full-height wardrobe between sofa and corner wet room; extended kitchen run to the sliding side door with full-length overhead cabinets.',
    components: [
      ...FRONT_LOUNGE_COMPONENTS,
      ...ROOF_SOLAR_AND_POWER_COMPONENTS.map((c) => {
        if (c.id === 'victron-inverter') {
          return {
            ...c,
            dimensions: { width: 236, depth: 506, height: 147 },
            position: { x: -430, y: 40, z: 760 },
            notes:
              'Victron MultiPlus 12/2000/80-32 pure-sine inverter/charger tucked dry inside the L-sofa under-seat storage bay.',
          };
        }
        if (c.id === 'fogstar-battery') {
          return {
            ...c,
            position: { x: -430, y: 40, z: 1280 },
            notes:
              'Fogstar Drift Gen2 12V 300Ah LiFePO4 house bank tucked dry inside the L-sofa under-seat storage bay.',
          };
        }
        return c;
      }),
    ],
  },
};

export const STARTER_COMPONENTS = TRANSVERSE_COMPONENTS;
