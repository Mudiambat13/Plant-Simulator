CCD Process Simulator

Copper & Cobalt Hydrometallurgical Plant Simulation Platform

<p align="center">
  <strong>Advanced Industrial Process Simulation · SCADA Visualization · Process Engineering · Techno-Economic Analysis</strong>
</p><p align="center">
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" />
  <img src="https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white" />
  <img src="https://img.shields.io/badge/Simulation-Real_Time-00A86B" />
  <img src="https://img.shields.io/badge/Language-FR%20%7C%20EN-blue" />
</p><p align="center">
  An interactive SCADA-inspired simulation environment for a complete copper and cobalt hydrometallurgical processing plant.
</p>---

Overview

CCD Process Simulator is an interactive industrial process simulation platform designed to model, visualize, monitor, and analyze a complete copper and cobalt hydrometallurgical plant.

The platform integrates process engineering, counter-current decantation (CCD), hydrometallurgical unit operations, real-time mass balance calculations, equipment control, and techno-economic performance monitoring into a unified SCADA-inspired interface.

The simulation is centered around a 7-stage Counter-Current Decantation (CCD-01 to CCD-07) washing circuit, connected to the plant's copper and cobalt production processes.

Nominal Design Capacity

Production Parameter| Design Capacity
Copper cathodes| 400 t/day
Cobalt metal equivalent| 85 t/day
Dried cobalt hydroxide product| ~307 t/day
CCD washing stages| 7
Main process units| 12

Production figures represent the nominal simulation design basis.

---

Screenshots

1. Full Plant Overview

Complete plant visualization, production KPIs, process flowsheet, operational diagnostics, and circuit monitoring.

"Full Plant Overview" (docs/screenshots/full-plant-overview.png)

2. Seven-Stage CCD Synoptic

Industrial-style process visualization of the counter-current washing circuit, including solids and liquid flows, stage monitoring, and equipment instrumentation.

"CCD Synoptic" (docs/screenshots/ccd-synoptic.png)

3. Cobalt Filtration, Washing & Drying

Detailed visualization of cobalt hydroxide thickening, filtration, cake washing, thermal drying, and final packaging.

"Cobalt Filtration and Drying" (docs/screenshots/cobalt-filtration-drying.png)

4. Techno-Economic Analytics

Real-time production economics, operating costs, reagent consumption, energy requirements, and profitability indicators.

"Techno-Economic Analytics" (docs/screenshots/techno-economic-analytics.png)

---

Process Architecture

The simulator models 12 interconnected process units following a typical copper and cobalt hydrometallurgical flowsheet.

1. Mine & Comminution — U-010 / U-020

- Run-of-Mine (ROM) ore feeding.
- Primary and secondary crushing.
- Grinding circuit simulation.
- Particle size distribution and P80 monitoring.
- Ore throughput and solids balance.

Nominal ROM feed: 2,041 t/h.

2. Copper & Cobalt Flotation — U-050

- Rougher flotation.
- Scavenger flotation.
- Cleaner flotation.
- Copper and cobalt recovery monitoring.
- Concentrate production and distribution.
- Concentrate split between agitated leaching and flash leaching.

3. Concentrate Filtration — U-080

- Concentrate thickening.
- Thickener EP-080.
- Filter press FP-081.
- Cake moisture monitoring.
- Filtration performance and water recovery.

4. Agitated Leaching — U-100

Four interconnected leaching tanks:

- LT-101
- LT-102
- LT-103
- LT-104

Process variables:

- Sulfuric acid (H₂SO₄) dosing.
- Sodium metabisulfite (SMBS) consumption.
- Temperature control.
- pH monitoring.
- ORP monitoring.
- Cobalt reduction (Co³⁺ to Co²⁺).
- Copper and cobalt dissolution.

5. Counter-Current Decantation — U-200

The central process circuit of the simulator.

Seven CCD stages:

- CCD-01
- CCD-02
- CCD-03
- CCD-04
- CCD-05
- CCD-06
- CCD-07

The circuit models two opposing flow directions:

Solids underflow:
CCD-01 → CCD-02 → CCD-03 → CCD-04 → CCD-05 → CCD-06 → CCD-07.

Wash liquor overflow:
CCD-07 → CCD-06 → CCD-05 → CCD-04 → CCD-03 → CCD-02 → CCD-01.

Main functionalities:

- Counter-current washing simulation.
- Stage-by-stage mass balance.
- Liquid and solids phase visualization.
- Underflow density monitoring.
- Overflow flow monitoring.
- Rake torque monitoring.
- Bed level control.
- Flocculant dosing.
- PLS recovery.
- Washed tailings discharge.

6. Solvent Extraction — U-300 / U-300F / U-510

U-300 — Copper Solvent Extraction

- PLS feeding from BP-PLS.
- LIX 984N extraction.
- Scrubbing.
- Stripping.
- Advance electrolyte production.

U-300F — Flash Leach SX

- Dedicated concentrate flash-leach circuit.
- Concentrate treatment.
- Copper extraction.
- Electrolyte integration with electrowinning.

U-510 — Cobalt Solvent Extraction

- Raffinate bleed feeding.
- Cyanex 272 extraction.
- Magnesium and calcium scrubbing.
- Cobalt stripping.
- Purified cobalt solution production.

7. Copper Electrowinning — U-400

Copper cathode production simulation.

Key parameters:

- Rectifier current.
- Current density.
- Cell voltage.
- Electrical consumption.
- Current efficiency.
- Cathode production rate.
- LME Grade A production target.

Nominal production target: 400 t/day.

8. Iron & Manganese Removal — U-450

Two-stage purification and precipitation circuit.

- Iron precipitation.
- Manganese removal.
- SO₂ and air dosing.
- Limestone and lime consumption.
- pH control.
- Clarification.
- Purified raffinate feeding to cobalt SX.

9. Cobalt Purification & Precipitation — U-500

Cobalt hydroxide precipitation circuit.

- Cobalt purification.
- MgO and lime dosing.
- pH control.
- Precipitation efficiency.
- Slurry production.
- Cobalt recovery monitoring.

Nominal target: 85 t/day cobalt metal equivalent.

10. Cobalt Filtration, Washing & Drying — U-520

Integrated cobalt hydroxide finishing circuit.

Equipment| Function
EP-520| Thickening
FP-520| Filter press
DR-520| Thermal drying
BG-520| Final packaging

Main functionalities:

- Thickener operation.
- Filter press dewatering.
- Cake moisture monitoring.
- Counter-current cake washing.
- Filtrate recovery.
- Thermal drying simulation.
- Steam and thermal energy monitoring.
- Final product packaging.

Nominal drying conditions:

- Drying temperature: 135 °C.
- Target moisture: 12%.
- Estimated bagged product: ~307 t/day.

11. Tailings Neutralization & TSF — U-600

Four-tank neutralization cascade:

- TK-201
- TK-202
- TK-203
- TK-204

Process monitoring:

- Lime dosing.
- Acid neutralization.
- Heavy metal precipitation.
- Gypsum formation.
- pH monitoring.
- Tailings discharge.
- Environmental compliance indicators.

12. Solution Ponds & Water Treatment — U-700

Integrated solution inventory and water recovery management.

Solution ponds

Pond| Description
BP-PLS| Pregnant Leach Solution
BP-RAF| Raffinate
BP-ORS| Stormwater
BP-EAU| Process water

Water Treatment Plant

- Clarification.
- Reverse Osmosis (RO).
- Water recycling.
- Process water recovery.
- Pond inventory monitoring.
- Pump control.
- Water balance monitoring.

---

Key Features

1. Industrial SCADA Interface

A centralized operational interface providing:

- Full plant overview.
- Unit-by-unit navigation.
- Live process diagnostics.
- Equipment faceplates.
- Operational status indicators.
- Alarm management.
- Animated process flows.
- Circuit isolation and visualization.

2. Interactive Process Flowsheet

An SVG-based industrial flowsheet with:

- Copper circuit visualization.
- Cobalt circuit visualization.
- Water and tailings circuit visualization.
- Animated flow lines.
- Stream color coding.
- Zoom controls from 75% to 150%.
- Individual process circuit isolation.

3. CCD Process Visualization

Dedicated visualization of the seven-stage washing circuit.

- Counter-current liquid and solids movement.
- StageComponent inspection.
- Equipment operating parameters.
- Rake torque.
- Bed level.
- Flocculant dosing.
- Individual stage monitoring.

4. Real-Time Simulation Engine

An interactive simulation environment supporting:

- ODE-based process modeling.
- Play and pause controls.
- Step-by-step execution.
- Simulation speed adjustment.
- Process state management.
- Real-time variable updates.
- Simulation snapshots.
- Configurable model parameters.

Simulation speed: 0.5× to 10×.

5. Mass Balance & Process Engineering

Engineering-oriented tools for:

- Real-time mass balance calculations.
- Solids and liquid balance.
- Copper and cobalt distribution.
- Process recovery calculations.
- Mass balance closure validation.
- Process performance monitoring.
- Operational consistency checks.

6. Techno-Economic Analytics

Integrated operational economics dashboard.

Financial indicators

- Gross copper revenue.
- Gross cobalt revenue.
- Total operating expenditure (OPEX).
- Operating margin.
- C1 cash cost ($/lb Cu).
- Cost per tonne of production.
- Water recycling savings.

OPEX breakdown

- Reagents.
- Electrical energy.
- Thermal energy.
- Cobalt dryer consumption.
- Process operating costs.

Sensitivity analysis

Interactive price and consumption adjustments for:

- Copper.
- Cobalt.
- Sulfuric acid.
- Lime.
- Electricity.
- Other process reagents.

7. Alarm & Historical Monitoring

Dedicated operational monitoring tools.

- Active alarm journal.
- Historical alarm records.
- Process variable trends.
- Equipment status monitoring.
- Operational event tracking.
- Process upset scenarios.

8. Operator Training & Scenarios

Interactive training environment designed to explore process behavior under different operating conditions.

- Operational scenarios.
- Process disturbances.
- Equipment faults.
- Parameter adjustments.
- Process response observation.
- Operator training modules.

9. Bilingual Instrumentation

Complete bilingual interface:

- French (FR).
- English (EN).

---

Technology Stack

Layer| Technology
Frontend| React 19
Programming Language| TypeScript
Build Tool| Vite
Styling| Tailwind CSS v4
Icons| Lucide React
Animations| Motion
Process Visualization| SVG
Simulation Engine| TypeScript / ODE
Internationalization| Custom FR / EN system

Engineering & Development Principles

- Component-based architecture.
- Modular process units.
- Centralized simulation state.
- Reusable equipment faceplates.
- Separation of process logic and presentation.
- Responsive interface.
- Reduced-motion accessibility support.

---

Project Structure

ccd-process-simulator/
│
├── docs/
│   └── screenshots/
│       ├── full-plant-overview.png
│       ├── ccd-synoptic.png
│       ├── cobalt-filtration-drying.png
│       └── techno-economic-analytics.png
│
├── src/
│   ├── components/
│   │   ├── alarms/
│   │   ├── analytics/
│   │   ├── faceplates/
│   │   ├── pfd/
│   │   ├── plant/
│   │   ├── scenarios/
│   │   ├── sections/
│   │   ├── settings/
│   │   ├── training/
│   │   └── trends/
│   │
│   ├── context/
│   │   └── SimulationContext
│   │
│   ├── i18n/
│   │
│   ├── simulation/
│   │   ├── ODE solver
│   │   ├── economics
│   │   ├── mass balance
│   │   └── presets
│   │
│   └── types/
│
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md

---

Installation & Setup

Prerequisites

- Node.js (LTS recommended).
- npm.
- Git.

1. Clone the repository

git clone https://github.com/USERNAME/ccd-process-simulator.git

cd ccd-process-simulator

2. Install dependencies

npm install

3. Start development server

npm run dev

The application will be available at:

http://localhost:3000

4. Type checking

npm run lint

5. Production build

npm run build

---

Engineering Scope & Limitations

CCD Process Simulator is an engineering-oriented simulation and visualization platform.

Its purpose is to provide an interactive environment for understanding hydrometallurgical operations, exploring process interactions, evaluating operating scenarios, and monitoring simulated plant performance.

Important: The nominal production capacities, process parameters, mass balances, equipment behavior, and economic indicators are simulation design assumptions. They should not be interpreted as validated industrial operating data.

The simulator is not a certified process design package, a validated digital twin, or a replacement for industrial DCS/SCADA systems, metallurgical testwork, or engineering studies.

---

Future Development

Potential development directions include:

- Advanced CCD mathematical models.
- More rigorous component-by-component mass balance.
- Dynamic process calibration.
- Equipment degradation simulation.
- Advanced control strategies (PID).
- Process optimization.
- Historical data persistence.
- Backend API integration.
- PostgreSQL process historian.
- Real industrial instrumentation integration.
- Advanced operator training scenarios.
- PDF engineering reports.
- Expanded FR/EN technical documentation.

---

Contribution

Contributions, technical discussions, engineering feedback, and improvement suggestions are welcome.

Areas of particular interest:

- Hydrometallurgical process engineering.
- Copper and cobalt metallurgy.
- CCD washing circuit modeling.
- Process simulation.
- SCADA interface development.
- Mass balance engineering.
- Industrial automation.
- Techno-economic modeling.

To contribute:

1. Fork the repository.
2. Create a feature branch.
3. Implement your changes.
4. Test your implementation.
5. Submit a Pull Request.

---

License

Specify the project license in the repository before distributing the software.

---

<p align="center">
  <strong>CCD Process Simulator</strong>
  <br/>
  Copper & Cobalt Hydrometallurgical Process Engineering
  <br/><br/>
  Built for process engineering, industrial simulation, and metallurgical innovation.
</p>