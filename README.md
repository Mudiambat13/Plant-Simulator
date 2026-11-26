# CCD Process Simulator — Copper & Cobalt Hydrometallurgical Plant

Interactive SCADA and engineering process simulator for a complete Copper/Cobalt hydrometallurgical plant centered on a **7-Stage Counter-Current Decantation (CCD-01..07)** washing circuit, coupled with real-time mass balance solving, unit operations control, and bilingual (**FR / EN**) instrumentation.

---

## Process Flowsheet Architecture

The plant simulation models 11 coupled process units following industrial hydrometallurgical ordering:

1. **U-010 / U-020 — Mine & Comminution**: ROM ore feed, crushing, and grinding ($P_{80}$ particle sizing).
2. **U-050 — Cu/Co Flotation**: Rougher, scavenger, and cleaner stages producing concentrate split between agitated leaching and concentrate Flash-Leach/SX (`U-300F`).
3. **U-080 — Concentrate Filtration**: Dewatering and cake moisture control ahead of leaching.
4. **U-100 — Agitated Leaching (LT-101..104)**: 4-tank acid attack and $\text{Co}^{3+}$ reduction ($\text{H}_2\text{SO}_4$ + SMBS, temperature, ORP, pH).
5. **U-200 — 7-Stage CCD Washing Circuit (CCD-01..07)**: Counter-current movement of solids underflow (`CCD-01 → CCD-07`) against wash liquor overflow (`CCD-07 → CCD-01`), feeding PLS (`BP-PLS`) and sending washed tailings to neutralization.
6. **U-300 / U-300F / U-510 — Solvent Extraction (SX)**:
   - **U-300 Cu-SX**: Fed from `BP-PLS` (LIX 984N extraction, scrubbing, and stripping to advance electrolyte).
   - **U-300F Flot-SX**: Dedicated concentrate flash-leach SX train feeding Cu electrowinning.
   - **U-510 Co-SX**: Fed from `BP-RAF` bleed after Fe/Mn purification (Cyanex 272 extraction, Mg/Ca scrubbing, and stripping).
7. **U-400 — Copper Electrowinning (EW)**: LME Grade A copper cathode plating, rectifier current density, cell voltage, and specific energy consumption.
8. **U-450 — Iron & Manganese Removal**: Two-stage precipitation/clarification ahead of `U-510` Co-SX with $\text{SO}_2$/air and limestone/lime pH control.
9. **U-500 — Cobalt Purification & Precipitation**: $\text{Co(OH)}_2$ cake production with reagent dosing ($\text{MgO}$ / lime) and pH control.
10. **U-600 — Tailings Neutralization & TSF (TK-201..204)**: 4-tank lime cascade for acid neutralization, metal precipitation, gypsum formation, and environmental compliance verification.
11. **U-700 — Solution Ponds & Water Treatment (WTP)**: Live inventory and pump control for `BP-PLS`, `BP-RAF`, `BP-ORS` (storm), and `BP-EAU` (process water), coupled with clarifier + Reverse Osmosis (RO) reclaim.

---

## Key Capabilities

- **Full Plant Overview (`plant`)**:
  - Live operational diagnostic & bottleneck banner with one-click unit navigation.
  - Clickable end-to-end production KPIs (Cu cathodes, $\text{Co(OH)}_2$ cake, ROM-to-metal recoveries, power & reagent loads).
  - Interactive Cu & Co stage-by-stage recovery waterfall (`ROM → Concentrate → Metal`).
  - Solution pond level gauges (`BP-PLS`, `BP-RAF`, `BP-ORS`, `BP-EAU`) and WTP/TSF water balance strip.
  - Architectural SVG flowsheet with **circuit focus isolation** (`All`, `Copper`, `Cobalt`, `Water & TSF`), **zoom controls** (`75%–150%`), stream color legend, and live animated flow lines.
- **Detailed CCD Synoptic (`synoptic`) & Equipment Views (`equipment`)**: Counter-current liquid/solid phase animations, stage-by-stage `StageComponent` inspector, rake torque/bed level/flocculant controls, and interactive equipment faceplates.
- **Process Engineering Tools**: Real-time ODE simulation engine with play/pause/step/speed controls (`0.5×–3×`), mass balance closure validation, alarm journal (`alarms`), historical trends (`trends`), fault/upset scenarios (`scenarios`), operator training (`training`), KPI analytics (`analytics`), and model settings (`modelSettings`).

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite
- **Styling & Icons**: Tailwind CSS v4, Lucide React
- **Animations**: Motion (`motion/react`) with reduced-motion support (`useReducedMotion`)

---

## Getting Started

```bash
# Install dependencies
npm install

# Start the development server on port 3000
npm run dev

# Type-check with TypeScript
npm run lint

# Build production bundle
npm run build
```

---

## Project Structure

```text
src/
├── components/
│   ├── alarms/        # Active & historical alarm journal
│   ├── analytics/     # Performance & loss analytics
│   ├── faceplates/    # Interactive PID/equipment control modals
│   ├── pfd/           # Animated flowsheet paths & CCD visualizers
│   ├── plant/         # FullPlantView & FullPlantFlowsheetSvg
│   ├── scenarios/     # Process upset & training scenarios
│   ├── sections/      # Individual unit control panels (U-010..U-700)
│   ├── settings/      # Simulation model parameters
│   ├── training/      # Operator training modules
│   └── trends/        # Real-time process trend charts
├── context/           # SimulationContext (state, controls, snapshots)
├── i18n/              # French & English SCADA translations
├── simulation/        # ODE solver engine, mass balance & defaults
└── types/             # TypeScript domain models
```
