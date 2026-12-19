# eSprinter L2H2 — 3D Camper Van Conversion Visualizer

An interactive 3D camper van layout visualizer built for the **Mercedes-Benz eSprinter L2H2** (VS30 medium wheelbase, high roof) at 1:1 millimeter scale.

## Tech Stack

- **Vite + React + TypeScript**
- **Three.js** (`@react-three/fiber` & `@react-three/drei`) — WebGL 3D rendering, OrbitControls, and future `.stl` export via `STLExporter`
- **Zustand** — state management
- **Tailwind CSS** — UI styling

## Prerequisites

- **Node.js** v20+ and **npm**

## Getting Started

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Start the development server:**

   ```bash
   npm run dev
   ```

3. **Open in your browser:**

   Visit [http://localhost:5173/](http://localhost:5173/)

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local Vite development server |
| `npm run build` | Typecheck with TypeScript and build for production (`dist/`) |
| `npm run preview` | Locally preview the production build |

## Controls & Features

- **3D Navigation:** Left-drag to orbit, right-drag to pan, scroll to zoom.
- **Camera Presets:** Switch between `3/4 View`, `Top`, `Left`, `Right`, `Rear`, and `Interior` views from the top toolbar.
- **Van Shell & Specs (Left Panel):** Toggle `Solid` / `X-Ray` / `Hide` for the roof, walls, rear doors, and front cab; switch between `LHD` / `RHD`, `2,009 mm` / `1,918 mm` H2 ceiling height, and `Open Cab` / `Bulkhead`.
- **Interior Layout (Right Panel):** Toggle starter camper components (bed, kitchen galley, 12V fridge, electrical box, water tank, overhead cabinet, bench) and click any item to inspect its dimensions (`mm`) and adjust its `X / Y / Z` position.
