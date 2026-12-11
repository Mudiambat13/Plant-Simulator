<div align="center">

![CCD Process Simulator Banner](docs/svg/hero-banner.svg)

# CCD Process Simulator

### Copper & Cobalt Hydrometallurgical Plant Simulation Platform

**Industrial Process Simulation · SCADA Visualization · Mass Balance Engineering · Techno-Economic Analysis**

![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-Latest-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Motion](https://img.shields.io/badge/Motion-Animated_Flows-FF4154?style=flat-square)
![SVG](https://img.shields.io/badge/Schematics-Vector_SVG-F59E0B?style=flat-square)
![Language](https://img.shields.io/badge/Language-FR%20%7C%20EN-10B981?style=flat-square)

An interactive, SCADA-inspired simulation platform modeling an integrated copper and cobalt hydrometallurgical processing plant centered around a **7-stage Counter-Current Decantation (CCD-01 → CCD-07)** washing circuit.

[Overview](#overview) · [Nominal Capacity](#nominal-design-capacity) · [SVG Flowsheets](#process-architecture) · [Screenshots](#screenshots) · [Key Features](#key-features) · [Installation](#installation--setup)

</div>

---

## Overview

**CCD Process Simulator** combines dynamic process engineering, counter-current solid-liquid washing, hydrometallurgical unit operations, real-time conservative mass balance closure, and techno-economic modeling inside a responsive, dark-mode SCADA workspace.

Designed for process engineers, metallurgists, and operators, the simulator visualizes every unit from run-of-mine comminution (`U-010/020`) through agitated leaching (`U-100`), 7-stage counter-current decantation (`U-200`), multi-circuit solvent extraction (`U-300 / U-300F / U-510`), copper electrowinning (`U-400`), cobalt purification, filtration and thermal drying (`U-450 / U-500 / U-520`), tailings neutralization (`U-600`), and water treatment (`U-700`).

---

## Nominal Design Capacity

| Production Parameter | Nominal Design Basis |
| :--- | :--- |
| **Copper cathodes (LME Grade A)** | `400 t/day` |
| **Cobalt metal equivalent** | `85 t/day` |
| **Dried cobalt hydroxide (`Co(OH)₂`, 12% H₂O)** | `~307 t/day` |
| **ROM ore feed (`U-010`)** | `2,041 t/h` |
| **Leach / CCD solids throughput** | `400 t/h` dry |
| **CCD washing stages (`U-200`)** | `7 stages (CCD-01..07)` |
| **Main process units** | `12 interconnected units` |

> *Production figures represent the nominal simulation design basis under standard operating setpoints.*

---

## Screenshots

### 1. Full Plant Overview (`U-010` → `U-700`)

Interactive cutaway SVG schematic showing all 12 process units, live Cu/Co/Power telemetry, circuit isolation toggles (`Tout / Cu / Co / H₂O`), and quick unit navigation.

![Full Plant Overview](docs/screenshots/full-plant-overview.png)

### 2. Synoptic P&ID & Seven-Stage Counter-Current CCD

Full plant P&ID with Fit-to-Screen / Zoom / Drag-to-Pan controls alongside the animated 7-stage CCD circuit displaying counter-current liquid (`7 → 1`) and solids (`1 → 7`) phases, slurry transfer pumps (`P-01..07`), and isolation valves (`XV-01..07`).

![CCD Synoptic & P&ID](docs/screenshots/ccd-synoptic.png)

### 3. Cobalt Hydroxide Filtration, Washing & Thermal Drying (`U-520`)

Dedicated finishing section featuring thickener `EP-520`, filter press & cake washing `FP-520`, rotary thermal dryer `DR-520` (`135 °C`, `5.3 MWth`), and FIBC bagging `BG-520`.

![Cobalt Filtration and Drying](docs/screenshots/cobalt-filtration-drying.png)

### 4. Techno-Economic Analytics & Mass Balance Audit

Real-time financial performance (`$ / h`, C1 cash cost, net operating margin), OPEX breakdown across reagents, power and thermal energy, and interactive price sensitivity sliders.

![Techno-Economic Analytics](docs/screenshots/techno-economic-analytics.png)

---

## Process Architecture

The simulator models **12 interconnected unit operations** across an integrated Cu/Co flowsheet:

![12-Unit Copper & Cobalt Plant Flowsheet SVG](docs/svg/plant-architecture-diagram.svg)

### 7-Stage Counter-Current Decantation Principle (`U-200`)

Clarified wash liquor flows counter-current from `CCD-07 → CCD-01` toward Solvent Extraction (`BP-PLS`), while thickened solids slurry advances from `CCD-01 → CCD-07` via centrifugal pumps (`P-01..07`) and isolation valves (`XV-01..07`) toward Neutralization (`TK-201`).

![7-Stage Counter-Current Decantation Principle SVG](docs/svg/ccd-countercurrent-diagram.svg)

| Unit | Name | Key Equipment & Process Scope |
| :--- | :--- | :--- |
| **U-010 / U-020** | **Mine & Comminution** | ROM ore feeding (`2,041 t/h`), primary crushing, SAG/Ball milling (`M-101`), hydrocyclone classification (`CY-101`), and `P80` grind size monitoring. |
| **U-050** | **Cu/Co Flotation** | Conditioning tank (`TK-50`) and Rougher / Scavenger / Cleaner cells (`FL-51..53`) with Cu/Co recovery tracking and concentrate split control. |
| **U-080** | **Concentrate Filtration** | High-rate thickener (`EP-080`) and hydraulic filter press (`FP-081`), cake moisture monitoring, filtrate water recovery, and split routing to `U-100` & `U-300F`. |
| **U-100** | **Agitated Leaching** | 4-tank stirred cascade (`LT-101..104`) with `H₂SO₄` & `SMBS` dosing, temperature (`52 °C`), stage pH profile, ORP (`mV`), and `Co³⁺ → Co²⁺` reduction. |
| **U-200** | **Counter-Current Decantation** | **Core 7-stage washing train (`CCD-01..07`)** with solids underflow (`1 → 7`), wash liquor overflow (`7 → 1`), interactive slurry pumps (`P-01..07`), actuated valves (`XV-01..07`), torque, bed level, and flocculant dosing. |
| **U-300 / U-300F / U-510** | **Solvent Extraction** | **Cu-SX (`U-300`)** LIX 984N extraction/scrubbing/stripping, **Flash-Leach SX (`U-300F`)** for concentrate finishing, and **Co-SX (`U-510`)** Cyanex 272 purification. |
| **U-400** | **Copper Electrowinning** | 180-cell tankhouse & rectifier (`TR-401`), current density (`A/m²`), cell voltage, current efficiency, and `400 t/day` Grade A cathode plating. |
| **U-450** | **Fe & Mn Removal** | 2-stage impurity precipitation (`SO₂` / air, limestone & lime), clarification, and purified raffinate feeding to Cobalt SX. |
| **U-500** | **Cobalt Precipitation** | `MgO` and lime precipitation cascade targeting `85 t/day` cobalt metal equivalent as `Co(OH)₂` slurry. |
| **U-520** | **Co Filtration & Drying** | Thickener (`EP-520`), filter press & wash (`FP-520`), thermal dryer (`DR-520` at `135 °C`, target `12% H₂O`), and FIBC packaging (`BG-520`, `~307 t/day`). |
| **U-600** | **Neutralization & TSF** | 4-tank tailings cascade (`TK-201..204`) with hydrated lime dosing, gypsum formation, heavy-metal precipitation, pH compliance, and TSF discharge. |
| **U-700** | **Solution Ponds & WTP** | Buffer ponds (`BP-PLS`, `BP-RAF`, `BP-ORS`, `BP-EAU`) and water treatment plant (`CL-701` clarifier, `FT-701` filters, `RO-701` reverse osmosis). |

---

## Key Features

- **Real-Time ODE & TDMA Simulation Engine**: Dynamic solver coupling reaction kinetics, hydraulic balances, and a Tridiagonal Matrix Algorithm (`Thomas TDMA`) across all 7 CCD stages with `0.5×` to `10×` speed control, single-step execution, and live snapshots.
- **Interactive SVG Flowsheets & Faceplates**: Vector SCADA schematics with animated counter-current flow vectors, clickable pipes/tanks for real-time mass balance inspection, and dedicated equipment faceplates (`CCD-01..07`, `TK-101`, `TK-201..204`, `W/Lu` controller).
- **Interactive Slurry Pumps & Valves (`P-01..07` & `XV-01..07`)**: Visual open/closed valve states, pump rotation speed indicators, and blocked-transfer interlock alerts directly on both the P&ID and CCD synoptic diagrams.
- **Mass Balance Audit & Techno-Economics**: Real-time verification of solid, liquid, copper, and cobalt conservation (`% dev`) alongside hourly/daily revenue, OPEX breakdown, C1 cash cost (`$/lb Cu`), and water recycling savings.
- **Alarms, Trends, Scenarios & Operator Training**: ISA-18.2 alarm console with historical logging, live process trend charts, industrial upset scenarios, and guided operator training modules.
- **Responsive PC Layout & Bilingual UI**: Seamless rendering across `1280×720`, `1366×768`, `1440×900`, and `1920×1080` screens in **French (FR)** and **English (EN)**, with dark/light themes and `prefers-reduced-motion` accessibility support.

---

## Technology Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend Framework** | React 19 + TypeScript |
| **Build Tool** | Vite 8 |
| **Styling** | Tailwind CSS v4 |
| **Vector Graphics & Animations** | Custom Industrial SVG + Motion (`motion/react`) |
| **Icons** | Lucide React |
| **Simulation Solver** | Custom TypeScript ODE & Thomas TDMA Mass Balance Engine |
| **Internationalization** | Built-in FR / EN dictionary |

---

## Project Structure

```text
ccd-process-simulator/
├── docs/
│   ├── svg/
│   │   ├── hero-banner.svg
│   │   ├── plant-architecture-diagram.svg
│   │   └── ccd-countercurrent-diagram.svg
│   └── screenshots/
│       ├── full-plant-overview.png
│       ├── ccd-synoptic.png
│       ├── cobalt-filtration-drying.png
│       └── techno-economic-analytics.png
├── src/
│   ├── components/
│   │   ├── alarms/             # ISA-18.2 alarm console & Cu/Co breach alerts
│   │   ├── analytics/          # Techno-economic & mass balance audit panels
│   │   ├── faceplates/         # Interactive equipment & setpoint modals
│   │   ├── pfd/                # Full P&ID, CCD counter-current visualizer & pumps/valves
│   │   ├── plant/              # Full plant cutaway flowsheet & unit switcher
│   │   ├── scenarios/          # Process disturbance & fault scenarios
│   │   ├── sections/           # 12 individual unit schematic & control panels
│   │   ├── settings/           # Model parameters & calibration settings
│   │   ├── training/           # Interactive operator training modules
│   │   ├── trends/             # Real-time time-series process trends
│   │   ├── Header.tsx          # SCADA top bar, sim transport & navigation
│   │   ├── KPIOverviewBar.tsx  # Live plant KPI ribbon
│   │   ├── MainLayout.tsx      # Responsive viewport & collapsible unit dock
│   │   └── StageComponent.tsx  # Single CCD stage cutaway & instrumentation
│   ├── context/
│   │   └── SimulationContext.tsx
│   ├── i18n/
│   │   └── translations.ts
│   ├── simulation/
│   │   ├── defaultState.ts     # Nominal 400 t/d Cu & 85 t/d Co plant baseline
│   │   ├── economics.ts        # OPEX, revenue & C1 cost calculator
│   │   ├── engine.ts           # Real-time ODE step & TDMA cascade solver
│   │   ├── massBalance.ts      # Plant-wide elemental balance audit
│   │   ├── presets.ts          # Industrial operating presets
│   │   ├── processAlerts.ts    # Concentration & recovery threshold checks
│   │   ├── scenariosData.ts    # Fault & upset scenario definitions
│   │   └── trainingData.ts     # Guided operator exercises
│   └── types/
│       ├── process.ts
│       └── simulation.ts
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

---

## Installation & Setup

### Prerequisites

- **Node.js** (v20+ LTS recommended)
- **npm**

### 1. Clone the repository

```bash
git clone https://github.com/USERNAME/ccd-process-simulator.git
cd ccd-process-simulator
```

### 2. Install dependencies

```bash
npm install
```

### 3. Start the development server

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

### 4. Type-check & Production Build

```bash
npm run lint
npm run build
```

---

## Engineering Scope & Disclaimer

**CCD Process Simulator** is an interactive engineering visualization and training tool built around representative hydrometallurgical models and nominal plant design assumptions (`400 t/d Cu`, `85 t/d Co`). It is intended for process analysis, education, and operator familiarization, and is not a certified engineering design package or a substitute for metallurgical testwork or validated industrial DCS/SCADA systems.

---

<div align="center">

**CCD Process Simulator** — *Copper & Cobalt Hydrometallurgical Process Engineering*

</div>