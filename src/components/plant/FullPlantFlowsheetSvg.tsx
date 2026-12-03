import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { SimulationState } from '../../types/simulation';
import { createDefaultFullPlantState } from '../../simulation/defaultState';
import { AnimatedFlowPath } from '../pfd/AnimatedFlowPath';

export type PlantUnitId =
  | 'comminution'
  | 'flotation'
  | 'filtration'
  | 'leaching'
  | 'ccd'
  | 'sx'
  | 'ew'
  | 'ironMnRemoval'
  | 'cobalt'
  | 'cobaltFiltration'
  | 'neutralization'
  | 'waterTreatment';

export type CircuitFocus = 'all' | 'copper' | 'cobalt' | 'water';

interface FullPlantFlowsheetSvgProps {
  state: SimulationState;
  isFr: boolean;
  activeUnit: PlantUnitId;
  onSelectUnit: (unit: PlantUnitId) => void;
  circuitFocus?: CircuitFocus;
  zoomPct?: number;
}

export const FullPlantFlowsheetSvg: React.FC<FullPlantFlowsheetSvgProps> = ({
  state,
  isFr,
  activeUnit,
  onSelectUnit,
  circuitFocus = 'all',
  zoomPct = 100,
}) => {
  const fp = state.fullPlant;
  const defaults = createDefaultFullPlantState();
  const { leaching, sx, ew, cobalt } = fp;
  const flot = fp.flotation ?? defaults.flotation!;
  const filt = fp.filtration ?? defaults.filtration!;
  const flotSx = sx.flotationSx ?? defaults.sx.flotationSx!;
  const cobaltSx = sx.cobaltSx ?? defaults.sx.cobaltSx!;
  const ironMn = fp.ironMnRemoval ?? defaults.ironMnRemoval!;
  const coFilt = fp.cobaltFiltration ?? defaults.cobaltFiltration!;
  const pondsState = fp.solutionPonds ?? defaults.solutionPonds;
  const wtp = fp.waterTreatment ?? defaults.waterTreatment;
  const ponds = pondsState.ponds ?? defaults.solutionPonds.ponds;
  const { kpis, inputs, neutralizationSection, decanters } = state;

  const bpPls = ponds.find(p => p.id === 'BP-PLS') ?? defaults.solutionPonds.ponds[0];
  const bpRaf = ponds.find(p => p.id === 'BP-RAF') ?? defaults.solutionPonds.ponds[1];
  const recycleFlow = Math.max(0, bpRaf.outflowM3h - cobalt.bleedInflowM3h);
  const leachTanks = leaching.tanks && leaching.tanks.length === 4 ? leaching.tanks : [];
  const neutTanks = neutralizationSection.tanks && neutralizationSection.tanks.length === 4 ? neutralizationSection.tanks : [];
  const tsfCompliant = neutralizationSection.speciesBalance.environmentalCompliance.allCompliant;

  const prefersReducedMotion = useReducedMotion();
  const simSpeed = Math.max(0.5, Math.min(3, state.speedMultiplier || 1));
  const isFlowActive = state.isRunning;
  const slurryDur = 1.25 / simSpeed;
  const liquidDur = 1.0 / simSpeed;
  const washDur = 0.95 / simSpeed;

  // Color gradient helper for 7-stage CCD Cu liquor fade
  const ccdColors = ['#059669', '#0d9488', '#0891b2', '#0284c7', '#0ea5e9', '#38bdf8', '#7dd3fc'];
  const neutColors = ['#b45309', '#0d9488', '#059669', '#10b981'];

  // Circuit focus opacity helpers
  const unitOpacity = (unit: PlantUnitId | 'cathodes' | 'coCake' | 'tsf'): number => {
    if (circuitFocus === 'all') return 1;
    if (circuitFocus === 'copper') {
      return ['comminution', 'flotation', 'filtration', 'leaching', 'ccd', 'sx', 'ew', 'cathodes'].includes(unit)
        ? 1
        : 0.24;
    }
    if (circuitFocus === 'cobalt') {
      return ['flotation', 'leaching', 'ccd', 'sx', 'ironMnRemoval', 'cobalt', 'cobaltFiltration', 'coCake'].includes(unit)
        ? 1
        : 0.24;
    }
    // water
    return ['filtration', 'ccd', 'neutralization', 'tsf', 'waterTreatment'].includes(unit) ? 1 : 0.24;
  };

  const streamOpacity = (group: 'copper' | 'cobalt' | 'water'): number => {
    if (circuitFocus === 'all') return 1;
    return circuitFocus === group ? 1 : 0.18;
  };

  const svgWidthStyle =
    zoomPct === 100
      ? { width: '100%', minWidth: '1040px' }
      : { width: `${zoomPct}%`, minWidth: `${Math.round((1040 * zoomPct) / 100)}px` };

  return (
    <svg
      viewBox="-580 0 1960 635"
      style={svgWidthStyle}
      className="h-auto select-none bg-[#070b14] rounded border border-slate-800 transition-[width] duration-200"
      role="img"
      aria-label={isFr ? 'Plan d’ensemble technique de l’usine Cu/Co' : 'Full Copper & Cobalt Plant Engineering Flowsheet'}
    >
      <defs>
        {/* Arrowhead Markers */}
        <marker id="cadArrowAmber" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#f59e0b" />
        </marker>
        <marker id="cadArrowCyan" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#22d3ee" />
        </marker>
        <marker id="cadArrowEmerald" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#34d399" />
        </marker>
        <marker id="cadArrowIndigo" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#818cf8" />
        </marker>

        {/* Metallic & Process Vessel Gradients */}
        <linearGradient id="steelShell" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#1e293b" />
          <stop offset="35%" stopColor="#334155" />
          <stop offset="70%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
        <linearGradient id="vesselBody" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#0f172a" />
          <stop offset="50%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#0b1120" />
        </linearGradient>
        <linearGradient id="copperSheen" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fbbf24" />
          <stop offset="45%" stopColor="#d97706" />
          <stop offset="100%" stopColor="#92400e" />
        </linearGradient>
        <linearGradient id="cobaltCake" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#a5b4fc" />
          <stop offset="50%" stopColor="#6366f1" />
          <stop offset="100%" stopColor="#3730a3" />
        </linearGradient>
        <linearGradient id="leachSlurry" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.48" />
          <stop offset="100%" stopColor="#78350f" stopOpacity="0.72" />
        </linearGradient>
        <linearGradient id="electrolyteBath" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#0369a1" stopOpacity="0.55" />
        </linearGradient>
        <linearGradient id="plsLiquid" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#10b981" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#065f46" stopOpacity="0.65" />
        </linearGradient>
      </defs>

      {/* ================================================================= */}
      {/* 1. CAD ENGINEERING BLUEPRINT GRID & ZONE BANDS                     */}
      {/* ================================================================= */}
      <g stroke="#1e293b" strokeWidth="0.5" opacity="0.45">
        {Array.from({ length: 39 }).map((_, i) => (
          <line key={`v-${i}`} x1={-560 + i * 50} y1="22" x2={-560 + i * 50} y2="612" />
        ))}
        {Array.from({ length: 12 }).map((_, i) => (
          <line key={`h-${i}`} x1="-558" y1={22 + i * 50} x2="1358" y2={22 + i * 50} />
        ))}
      </g>

      {/* Outer Blueprint Border & Reference Indices */}
      <rect x="-572" y="8" width="1944" height="618" fill="none" stroke="#334155" strokeWidth="1" />
      <rect x="-558" y="22" width="1916" height="590" fill="none" stroke="#1e293b" strokeWidth="0.9" />
      {['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'].map((col, i) => (
        <text key={col} x={-470 + i * 195} y="18" fill="#475569" fontSize="8" fontFamily="monospace" textAnchor="middle">
          {col}
        </text>
      ))}
      {['A', 'B', 'C', 'D', 'E'].map((row, i) => (
        <text key={row} x="-565" y={85 + i * 115} fill="#475569" fontSize="8" fontFamily="monospace" textAnchor="middle">
          {row}
        </text>
      ))}

      {/* Zone Header Dividers */}
      <g fontFamily="monospace" fontSize="8.3" fontWeight="bold">
        <line x1="-374" y1="22" x2="-374" y2="478" stroke="#1e293b" strokeDasharray="3 4" />
        <line x1="-166" y1="22" x2="-166" y2="478" stroke="#1e293b" strokeDasharray="3 4" />
        <line x1="20" y1="22" x2="20" y2="478" stroke="#1e293b" strokeDasharray="3 4" />
        <line x1="362" y1="22" x2="362" y2="478" stroke="#1e293b" strokeDasharray="3 4" />
        <line x1="650" y1="22" x2="650" y2="478" stroke="#1e293b" strokeDasharray="3 4" />
        <line x1="1152" y1="22" x2="1152" y2="612" stroke="#1e293b" strokeDasharray="3 4" />
        <line x1="-558" y1="478" x2="1358" y2="478" stroke="#1e293b" strokeDasharray="3 4" />

        <text x="-466" y="36" fill="#fcd34d" textAnchor="middle" letterSpacing="0.8">
          ZONE 010/020 · {isFr ? 'MINE & BROYAGE' : 'MINE & GRIND'}
        </text>
        <text x="-270" y="36" fill="#2dd4bf" textAnchor="middle" letterSpacing="0.8">
          ZONE 050 · {isFr ? 'FLOTTATION' : 'FLOTATION'}
        </text>
        <text x="-73" y="36" fill="#38bdf8" textAnchor="middle" letterSpacing="0.8">
          ZONE 080 · {isFr ? 'FILTRATION' : 'FILTRATION'}
        </text>
        <text x="192" y="36" fill="#f59e0b" textAnchor="middle" letterSpacing="0.8">
          ZONE 100 · {isFr ? 'LIXIVIATION (4 CUVES)' : 'LEACHING (4 TANKS)'}
        </text>
        <text x="506" y="36" fill="#22d3ee" textAnchor="middle" letterSpacing="0.8">
          ZONE 200 · {isFr ? 'LAVAGE CCD 7 ÉTAGES' : '7-STAGE CCD WASH'}
        </text>
        <text x="900" y="36" fill="#34d399" textAnchor="middle" letterSpacing="0.8">
          ZONE 300/450/510/500/520 · {isFr ? 'SX, EW, Fe/Mn, Précip. & Séchage Co' : 'SX, EW, Fe/Mn, Precip. & Co Drying'}
        </text>
        <text x="1256" y="36" fill="#cbd5e1" textAnchor="middle" letterSpacing="0.8">
          {isFr ? 'PRODUITS & REJETS' : 'PRODUCTS & TSF'}
        </text>
      </g>

      {/* ================================================================= */}
      {/* 2. PROCESS PIPING NETWORK WITH STREAM CALLOUTS                    */}
      {/* ================================================================= */}

      {/* S-020: U-010/020 Mine & Broyage M-101 -> U-050 Flotation */}
      <g opacity={streamOpacity('copper')}>
        <AnimatedFlowPath
          d="M -384 142 L -364 142"
          stroke="#f59e0b"
          casingColor="#78350f"
          strokeWidth={2.8}
          dashArray="7 4"
          dashCycle={11}
          duration={slurryDur}
          active={isFlowActive}
          markerEnd="url(#cadArrowAmber)"
        />

        {/* S-051: U-050 Flotation Concentrate -> U-080 Concentrate Filtration */}
        <AnimatedFlowPath
          d="M -178 142 L -156 142"
          stroke="#2dd4bf"
          casingColor="#115e59"
          strokeWidth={2.8}
          dashArray="7 4"
          dashCycle={11}
          duration={slurryDur}
          active={isFlowActive && flot.flotationEnabled}
          markerEnd="url(#cadArrowEmerald)"
        />

        {/* S-081: U-080 Filtered Concentrate Cake -> U-100 Leaching LT-101 */}
        <AnimatedFlowPath
          d="M 10 156 L 34 156"
          stroke="#f59e0b"
          casingColor="#78350f"
          strokeWidth={2.8}
          dashArray="7 4"
          dashCycle={11}
          duration={slurryDur}
          active={isFlowActive}
        />

        {/* S-082: U-080 Cleaner Filtered Cake -> U-300F Flotation-SX */}
        <AnimatedFlowPath
          d="M -36 74 L -36 48 L 680 48 L 680 74"
          stroke="#2dd4bf"
          casingColor="#115e59"
          strokeWidth={2}
          dashArray="8 4"
          dashCycle={12}
          duration={slurryDur}
          active={isFlowActive && flotSx.enabled}
          markerEnd="url(#cadArrowEmerald)"
        />
        <rect x="74" y="41" width="276" height="14" rx="2" fill="#062826" stroke="#14b8a6" strokeWidth="0.8" />
        <text x="212" y="50.5" fill="#5eead4" fontSize="7" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          S-082 · Gâteau Finissage → U-300F Flot-SX ({filt.cakeToFlotSxTph.toFixed(1)} t/h · {flotSx.cuTransferredTph.toFixed(2)} t/h Cu)
        </text>
      </g>

      {/* S-301R: BP-RAF -> P-702 -> Acid Raffinate Recycle -> Leaching LT-101 */}
      <g opacity={Math.max(streamOpacity('copper'), streamOpacity('water'))}>
        <AnimatedFlowPath
          d="M 184 514 L 184 458 L 26 458 L 26 63 L 82 63 L 82 106"
          stroke="#38bdf8"
          casingColor="#082f49"
          strokeWidth={2.2}
          dashArray="9 5"
          dashCycle={14}
          duration={liquidDur * 1.1}
          active={isFlowActive}
          markerEnd="url(#cadArrowCyan)"
        />
        <rect x="372" y="55" width="268" height="15" rx="2" fill="#0b1322" stroke="#0284c7" strokeWidth="0.9" />
        <text x="506" y="65.5" fill="#7dd3fc" fontSize="7.6" fontFamily="monospace" textAnchor="middle">
          S-301R · BP-RAF → P-702 → {isFr ? 'Lixiv.' : 'Leach'} {recycleFlow.toFixed(0)} m³/h · {sx.raffinateAcidGl.toFixed(1)} g/L
        </text>
      </g>

      {/* S-102: Leaching LT-104 -> CCD-01 Feed */}
      <g opacity={Math.max(streamOpacity('copper'), streamOpacity('cobalt'))}>
        <AnimatedFlowPath
          d="M 348 178 L 380 178"
          stroke="#f59e0b"
          casingColor="#78350f"
          strokeWidth={3.2}
          dashArray="8 4"
          dashCycle={12}
          duration={slurryDur}
          active={isFlowActive}
          markerEnd="url(#cadArrowAmber)"
        />
        <rect x="336" y="150" width="54" height="24" rx="2" fill="#0b1322" stroke="#b45309" strokeWidth="0.9" />
        <text x="363" y="161" fill="#fcd34d" fontSize="7.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          S-102
        </text>
        <text x="363" y="170" fill="#fde68a" fontSize="7.5" fontFamily="monospace" textAnchor="middle">
          {inputs.feedSlurryFlowM3h.toFixed(0)} m³/h
        </text>

        {/* S-201: CCD-01 PLS Overflow -> BP-PLS Pond */}
        <AnimatedFlowPath
          d="M 402 292 L 402 340 L 82 340 L 82 512"
          stroke="#10b981"
          casingColor="#064e3b"
          strokeWidth={3}
          dashArray="10 6"
          dashCycle={16}
          duration={liquidDur}
          active={isFlowActive}
          markerEnd="url(#cadArrowEmerald)"
        />
        <rect x="156" y="328" width="184" height="22" rx="2" fill="#06281e" stroke="#10b981" strokeWidth="0.9" />
        <text x="248" y="337" fill="#6ee7b7" fontSize="7.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          S-201 · CCD-01 → BP-PLS ({kpis.plsFlowM3h.toFixed(0)} m³/h)
        </text>
        <text x="248" y="346" fill="#a7f3d0" fontSize="7.2" fontFamily="monospace" textAnchor="middle">
          Cu {kpis.plsCuGl.toFixed(1)} · Co {kpis.plsCoGl.toFixed(2)} g/L
        </text>

        {/* S-201P: BP-PLS -> Pump P-701 -> U-300 SX Copper */}
        <AnimatedFlowPath
          d="M 136 514 L 136 372 L 660 372 L 660 128 L 668 128"
          stroke="#34d399"
          casingColor="#064e3b"
          strokeWidth={3.2}
          dashArray="10 6"
          dashCycle={16}
          duration={liquidDur}
          active={isFlowActive && pondsState.plsPondTransferPumpOn}
          markerEnd="url(#cadArrowEmerald)"
        />
        <rect x="156" y="360" width="194" height="22" rx="2" fill="#06281e" stroke="#34d399" strokeWidth="0.9" />
        <text x="253" y="369" fill="#6ee7b7" fontSize="7.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          S-201P · BP-PLS → P-701 → SX
        </text>
        <text x="253" y="378" fill="#a7f3d0" fontSize="7.2" fontFamily="monospace" textAnchor="middle">
          {sx.plsInflowM3h.toFixed(0)} m³/h · {pondsState.plsPondTransferPumpOn ? 'P-701 ON' : 'P-701 OFF'} ({bpPls.cuGl.toFixed(1)} g/L Cu)
        </text>
      </g>

      {/* S-207: CCD-07 Underflow Tailings -> Neutralization U-600 */}
      <g opacity={streamOpacity('water')}>
        <AnimatedFlowPath
          d="M 505 268 L 505 398 L 672 398"
          stroke="#f59e0b"
          casingColor="#78350f"
          strokeWidth={3}
          dashArray="9 5"
          dashCycle={14}
          duration={slurryDur}
          active={isFlowActive}
          markerEnd="url(#cadArrowAmber)"
        />
        <rect x="526" y="387" width="136" height="22" rx="2" fill="#271406" stroke="#d97706" strokeWidth="0.9" />
        <text x="594" y="396" fill="#fcd34d" fontSize="7.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          S-207 · {isFr ? 'Sousverse CCD-07' : 'CCD-07 Tailings'}
        </text>
        <text x="594" y="405" fill="#fde68a" fontSize="7.5" fontFamily="monospace" textAnchor="middle">
          {kpis.tailingsUnderflowFlowM3h.toFixed(0)} m³/h · {kpis.tailingsCuLossGl.toFixed(2)} g/L Cu
        </text>
      </g>

      {/* S-303 / S-304: SX Advance & Spent Electrolyte <-> EW */}
      <g opacity={streamOpacity('copper')}>
        <AnimatedFlowPath
          d="M 885 112 L 938 112"
          stroke="#22d3ee"
          casingColor="#083344"
          strokeWidth={3}
          dashArray="8 4"
          dashCycle={12}
          duration={liquidDur}
          active={isFlowActive}
          markerEnd="url(#cadArrowCyan)"
        />
        <text x="912" y="105" fill="#67e8f9" fontSize="7.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          Adv {sx.advanceElectrolyteCuGl.toFixed(0)}g/L
        </text>

        <AnimatedFlowPath
          d="M 938 148 L 887 148"
          stroke="#94a3b8"
          casingColor="#1e293b"
          strokeWidth={2.2}
          dashArray="6 4"
          dashCycle={10}
          duration={liquidDur}
          active={isFlowActive}
          markerEnd="url(#cadArrowCyan)"
        />
        <text x="912" y="160" fill="#94a3b8" fontSize="7.5" fontFamily="monospace" textAnchor="middle">
          Spent {sx.spentElectrolyteCuGl.toFixed(0)}g/L
        </text>
      </g>

      {/* S-301 & S-302 & S-452: Raffinate & Cobalt Purification Streams */}
      <g opacity={streamOpacity('cobalt')}>
        <AnimatedFlowPath
          d="M 754 196 L 754 206 L 644 206 L 644 432 L 214 432 L 214 512"
          stroke="#38bdf8"
          casingColor="#082f49"
          strokeWidth={2.8}
          dashArray="10 6"
          dashCycle={16}
          duration={liquidDur}
          active={isFlowActive}
          markerEnd="url(#cadArrowCyan)"
        />
        <rect x="224" y="420" width="194" height="22" rx="2" fill="#082032" stroke="#0ea5e9" strokeWidth="0.9" />
        <text x="321" y="429" fill="#7dd3fc" fontSize="7.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          S-301 · Raffinat SX → BP-RAF
        </text>
        <text x="321" y="438" fill="#bae6fd" fontSize="7.2" fontFamily="monospace" textAnchor="middle">
          {sx.raffinateFlowM3h.toFixed(0)} m³/h · Cu {sx.raffinateCuGl.toFixed(2)} · Co {sx.raffinateCoGl.toFixed(2)} g/L
        </text>

        <AnimatedFlowPath
          d="M 268 514 L 268 458 L 652 458 L 652 270 L 664 270"
          stroke="#f59e0b"
          casingColor="#78350f"
          strokeWidth={2.8}
          dashArray="10 6"
          dashCycle={16}
          duration={liquidDur}
          active={isFlowActive}
          markerEnd="url(#cadArrowAmber)"
        />
        <rect x="448" y="446" width="190" height="22" rx="2" fill="#271406" stroke="#f59e0b" strokeWidth="0.9" />
        <text x="543" y="455" fill="#fde68a" fontSize="7.3" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          S-302 · BP-RAF → P-702 → U-450
        </text>
        <text x="543" y="464" fill="#fed7aa" fontSize="7" fontFamily="monospace" textAnchor="middle">
          {ironMn.inflowM3h.toFixed(0)} m³/h · Fe {ironMn.inflowFeGl.toFixed(2)} · Mn {ironMn.inflowMnGl.toFixed(2)} g/L
        </text>

        <AnimatedFlowPath
          d="M 788 270 L 796 270"
          stroke="#38bdf8"
          strokeWidth={2.2}
          dashArray="5 3"
          dashCycle={8}
          duration={liquidDur}
          active={isFlowActive && ironMn.mnClarifierRunning}
          markerEnd="url(#cadArrowCyan)"
        />
        <AnimatedFlowPath
          d="M 900 270 L 908 270"
          stroke="#818cf8"
          strokeWidth={2.2}
          dashArray="5 3"
          dashCycle={8}
          duration={liquidDur}
          active={isFlowActive}
          markerEnd="url(#cadArrowIndigo)"
        />
        <AnimatedFlowPath
          d="M 1016 270 L 1024 270"
          stroke="#818cf8"
          strokeWidth={2.2}
          dashArray="5 3"
          dashCycle={8}
          duration={slurryDur}
          active={isFlowActive}
          markerEnd="url(#cadArrowIndigo)"
        />
      </g>

      {/* Terminal Output Pipes */}
      <g opacity={streamOpacity('copper')}>
        <AnimatedFlowPath
          d="M 1134 128 L 1172 128"
          stroke="#f59e0b"
          casingColor="#78350f"
          strokeWidth={3.2}
          dashArray="8 4"
          dashCycle={12}
          duration={slurryDur}
          active={isFlowActive && ew.rectifierRunning}
          markerEnd="url(#cadArrowAmber)"
        />
      </g>
      <g opacity={streamOpacity('cobalt')}>
        <AnimatedFlowPath
          d="M 1144 268 L 1172 268"
          stroke="#818cf8"
          casingColor="#312e81"
          strokeWidth={3.2}
          dashArray="8 4"
          dashCycle={12}
          duration={slurryDur}
          active={isFlowActive}
          markerEnd="url(#cadArrowIndigo)"
        />
      </g>
      <g opacity={streamOpacity('water')}>
        <AnimatedFlowPath
          d="M 922 404 L 1172 404"
          stroke="#34d399"
          casingColor="#064e3b"
          strokeWidth={3}
          dashArray="10 6"
          dashCycle={16}
          duration={slurryDur}
          active={isFlowActive}
          markerEnd="url(#cadArrowEmerald)"
        />
        <text x="1048" y="396" fill="#6ee7b7" fontSize="8" fontFamily="monospace" textAnchor="middle">
          S-601 · {neutralizationSection.tailingsDischargeM3h.toFixed(0)} m³/h · pH {neutralizationSection.currentPh.toFixed(2)} · Cu {neutralizationSection.effluentCuPpm.toFixed(2)} ppm
        </text>
      </g>

      {/* ================================================================= */}
      {/* 2A. UNIT 010/020: MINE ROM & COMMINUTION (M-101 / CY-101)         */}
      {/* ================================================================= */}
      <g
        onClick={() => onSelectUnit('comminution')}
        opacity={unitOpacity('comminution')}
        className="cursor-pointer group transition-opacity duration-200"
      >
        <rect
          x="-548"
          y="74"
          width="164"
          height="196"
          rx="6"
          fill={activeUnit === 'comminution' ? '#1c180c' : '#0b1220'}
          stroke={activeUnit === 'comminution' ? '#fbbf24' : '#334155'}
          strokeWidth={activeUnit === 'comminution' ? '2.2' : '1.3'}
        />
        <text x="-538" y="92" fill="#fbbf24" fontSize="8.8" fontWeight="bold" fontFamily="monospace">
          U-010/020 · {isFr ? 'MINE & BROYAGE' : 'MINE & GRIND'}
        </text>
        <text x="-392" y="92" fill="#fcd34d" fontSize="7.4" fontWeight="bold" fontFamily="monospace" textAnchor="end">
          {flot.romSolidsTph.toFixed(0)} t/h
        </text>

        {/* Mine ROM Hopper */}
        <polygon points="-538,112 -504,112 -511,144 -531,144" fill="url(#steelShell)" stroke="#64748b" strokeWidth="1.2" />
        <polygon points="-534,121 -508,121 -512,143 -530,143" fill="#b45309" fillOpacity="0.65" />
        <text x="-521" y="108" fill="#cbd5e1" fontSize="6.8" fontWeight="bold" fontFamily="monospace" textAnchor="middle">MINE ROM</text>
        <AnimatedFlowPath
          d="M -521 144 L -521 158 L -498 158"
          stroke="#f59e0b"
          strokeWidth={1.8}
          dashArray="5 3"
          dashCycle={8}
          duration={slurryDur}
          active={isFlowActive}
        />

        {/* Cylindrical SAG / Ball Mill M-101 */}
        <rect x="-498" y="140" width="52" height="36" rx="4" fill="url(#steelShell)" stroke="#f59e0b" strokeWidth="1.4" />
        <rect x="-479" y="136" width="14" height="44" rx="1" fill="#475569" stroke="#94a3b8" strokeWidth="0.8" />
        <line x1="-502" y1="158" x2="-498" y2="158" stroke="#94a3b8" strokeWidth="3.5" />
        <line x1="-446" y1="158" x2="-442" y2="158" stroke="#94a3b8" strokeWidth="3.5" />
        <text x="-472" y="190" fill="#fcd34d" fontSize="7.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          M-101
        </text>

        {/* Mill -> Hydrocyclone CY-101 */}
        <AnimatedFlowPath
          d="M -442 158 L -432 158 L -432 124 L -422 124"
          stroke="#f59e0b"
          strokeWidth={1.6}
          dashArray="5 3"
          dashCycle={8}
          duration={slurryDur}
          active={isFlowActive}
        />
        <polygon points="-424,112 -404,112 -412,142 -416,142" fill="#083344" stroke="#22d3ee" strokeWidth="1.2" />
        <AnimatedFlowPath
          d="M -414 142 L -414 166 L -442 166"
          stroke="#94a3b8"
          strokeWidth={1.3}
          dashArray="4 3"
          dashCycle={7}
          duration={slurryDur * 1.15}
          active={isFlowActive}
        />
        <AnimatedFlowPath
          d="M -404 122 L -392 122 L -392 142 L -384 142"
          stroke="#22d3ee"
          strokeWidth={1.8}
          dashArray="5 3"
          dashCycle={8}
          duration={slurryDur}
          active={isFlowActive}
        />
        <text x="-414" y="108" fill="#67e8f9" fontSize="6.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">CY-101</text>

        {/* Bottom Mine & Grinding KPI Strip */}
        <rect x="-538" y="210" width="144" height="50" rx="3" fill="#070d18" stroke="#1e293b" strokeWidth="1" />
        <text x="-530" y="225" fill="#fcd34d" fontSize="7.6" fontWeight="bold" fontFamily="monospace">
          ROM {flot.romSolidsTph.toFixed(0)} t/h ({flot.romGradeCuPct.toFixed(2)}% Cu)
        </text>
        <text x="-530" y="238" fill="#67e8f9" fontSize="7.4" fontFamily="monospace">
          Broyage P80: {leaching.p80Microns} µm
        </text>
        <text x="-530" y="251" fill="#94a3b8" fontSize="7" fontFamily="monospace">
          Co {flot.romGradeCoPct.toFixed(2)}% → U-050 Flott.
        </text>
      </g>

      {/* ================================================================= */}
      {/* 2B. UNIT 050: FLOTATION & Cu/Co CONCENTRATION (TK-050, FL-051..53)*/}
      {/* ================================================================= */}
      <g
        onClick={() => onSelectUnit('flotation')}
        opacity={unitOpacity('flotation')}
        className="cursor-pointer group transition-opacity duration-200"
      >
        <rect
          x="-364"
          y="74"
          width="186"
          height="196"
          rx="6"
          fill={activeUnit === 'flotation' ? '#0b2226' : '#0b1220'}
          stroke={activeUnit === 'flotation' ? '#2dd4bf' : '#334155'}
          strokeWidth={activeUnit === 'flotation' ? '2.2' : '1.3'}
        />
        <text x="-354" y="92" fill="#2dd4bf" fontSize="9.1" fontWeight="bold" fontFamily="monospace">
          U-050 · {isFr ? 'FLOTTATION Cu/Co' : 'Cu/Co FLOTATION'}
        </text>
        <text x="-186" y="92" fill={flot.flotationEnabled ? '#5eead4' : '#fbbf24'} fontSize="7.4" fontWeight="bold" fontFamily="monospace" textAnchor="end">
          {flot.flotationEnabled ? `${flot.concentrateTph.toFixed(0)} t/h` : 'BYPASS'}
        </text>

        {/* Conditioner + 3 Flotation Banks (TK-050, FL-051, FL-052, FL-053) */}
        {[
          { tag: 'TK-50', label: 'Cond.', x: -354, stroke: '#38bdf8', val: `pH ${flot.currentPulpPh.toFixed(1)}` },
          { tag: 'FL-51', label: 'Ébau.', x: -310, stroke: '#2dd4bf', val: `${flot.rougherCuRecPct.toFixed(0)}%` },
          { tag: 'FL-52', label: 'Épui.', x: -266, stroke: '#22d3ee', val: `${flot.scavengerCuRecPct.toFixed(0)}%` },
          { tag: 'FL-53', label: 'Finis.', x: -222, stroke: '#10b981', val: `${flot.cleanerCuRecPct.toFixed(0)}%` },
        ].map((cell, idx) => (
          <g key={cell.tag}>
            <rect x={cell.x} y="108" width="38" height="68" rx="3" fill="url(#vesselBody)" stroke={cell.stroke} strokeWidth="1.2" />
            <rect x={cell.x + 1.5} y="110" width="35" height="16" fill="#2dd4bf" fillOpacity="0.28" />
            <rect x={cell.x + 1.5} y="126" width="35" height="48" fill="#0ea5e9" fillOpacity="0.2" />
            <text x={cell.x + 19} y="122" fill="#99f6e4" fontSize="6.6" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
              {cell.tag}
            </text>
            <text x={cell.x + 19} y="143" fill="#e2e8f0" fontSize="6.6" fontFamily="monospace" textAnchor="middle">
              {cell.label}
            </text>
            <text x={cell.x + 19} y="160" fill="#fcd34d" fontSize="6.8" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
              {cell.val}
            </text>
            {idx < 3 && (
              <AnimatedFlowPath
                d={`M ${cell.x + 38} 142 L ${cell.x + 44} 142`}
                stroke="#2dd4bf"
                strokeWidth={1.4}
                dashArray="4 2"
                dashCycle={6}
                duration={slurryDur}
                active={isFlowActive && flot.flotationEnabled}
              />
            )}
          </g>
        ))}

        {/* Tailings arrow down */}
        <AnimatedFlowPath
          d="M -247 176 L -247 200"
          stroke="#94a3b8"
          strokeWidth={1.6}
          dashArray="5 3"
          dashCycle={8}
          duration={slurryDur}
          active={isFlowActive && flot.flotationEnabled}
          markerEnd="url(#cadArrowAmber)"
        />
        <text x="-238" y="196" fill="#94a3b8" fontSize="6.8" fontFamily="monospace">
          Rejets {flot.flotationTailingsTph.toFixed(0)} t/h
        </text>

        {/* Bottom Flotation Metrics Strip */}
        <rect x="-354" y="210" width="166" height="50" rx="3" fill="#070d18" stroke="#1e293b" strokeWidth="1" />
        <text x="-346" y="225" fill="#5eead4" fontSize="7.6" fontWeight="bold" fontFamily="monospace">
          Rdt Cu {flot.flotationCuRecoveryPct.toFixed(1)}% · Co {flot.flotationCoRecoveryPct.toFixed(1)}%
        </text>
        <text x="-346" y="238" fill="#fcd34d" fontSize="7.3" fontFamily="monospace">
          Conc {flot.concentrateTph.toFixed(0)} t/h ({flot.concentrateGradeCuPct.toFixed(1)}% Cu)
        </text>
        <text x="-346" y="251" fill="#94a3b8" fontSize="6.8" fontFamily="monospace">
          PAX {flot.collectorDosingGpt.toFixed(0)} · NaHS {flot.sulfidizerDosingGpt.toFixed(0)} g/t
        </text>
      </g>

      {/* ================================================================= */}
      {/* 2C. UNIT 080: CONCENTRATE FILTRATION (EP-080 / FP-081)            */}
      {/* ================================================================= */}
      <g
        onClick={() => onSelectUnit('filtration')}
        opacity={unitOpacity('filtration')}
        className="cursor-pointer group transition-opacity duration-200"
      >
        <rect
          x="-156"
          y="74"
          width="166"
          height="196"
          rx="6"
          fill={activeUnit === 'filtration' ? '#0c1f33' : '#0b1220'}
          stroke={activeUnit === 'filtration' ? '#38bdf8' : '#334155'}
          strokeWidth={activeUnit === 'filtration' ? '2.2' : '1.3'}
        />
        <text x="-146" y="92" fill="#38bdf8" fontSize="9" fontWeight="bold" fontFamily="monospace">
          U-080 · FILTRATION
        </text>
        <text x="2" y="92" fill={filt.filtrationEnabled ? '#7dd3fc' : '#fbbf24'} fontSize="7.3" fontWeight="bold" fontFamily="monospace" textAnchor="end">
          {filt.filtrationEnabled ? `${filt.cakeSolidsPct.toFixed(0)}% S` : 'BYPASS'}
        </text>

        {/* Concentrate Thickener EP-080 */}
        <polygon points="-146,118 -94,118 -94,144 -120,162 -146,144" fill="url(#vesselBody)" stroke="#38bdf8" strokeWidth="1.2" />
        <polygon points="-144,124 -96,124 -96,143 -120,159 -144,143" fill="#0ea5e9" fillOpacity="0.28" />
        <line x1="-120" y1="114" x2="-120" y2="156" stroke="#94a3b8" strokeWidth="1.1" />
        <text x="-120" y="112" fill="#7dd3fc" fontSize="6.7" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          EP-080
        </text>

        {/* Arrow EP-080 -> FP-081 */}
        <AnimatedFlowPath
          d="M -94 136 L -74 136"
          stroke="#f59e0b"
          strokeWidth={1.8}
          dashArray="5 3"
          dashCycle={8}
          duration={slurryDur}
          active={isFlowActive && filt.filtrationEnabled}
          markerEnd="url(#cadArrowAmber)"
        />

        {/* Membrane Filter Press FP-081 */}
        <rect x="-72" y="116" width="70" height="44" rx="3" fill="url(#steelShell)" stroke="#fbbf24" strokeWidth="1.3" />
        {[0, 1, 2, 3, 4].map(pl => (
          <rect key={pl} x={-64 + pl * 11} y="123" width="6" height="30" rx="1" fill="#d97706" stroke="#fde68a" strokeWidth="0.6" />
        ))}
        <text x="-37" y="112" fill="#fcd34d" fontSize="6.7" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          FP-081 ({filt.filterPressureBar.toFixed(1)}b)
        </text>

        {/* Filtrate Recycle Line back toward U-050 */}
        <AnimatedFlowPath
          d="M -120 162 L -120 186 L -206 186 L -206 176"
          stroke="#22d3ee"
          strokeWidth={1.5}
          dashArray="6 4"
          dashCycle={10}
          duration={washDur}
          active={isFlowActive && filt.filtrationEnabled}
          markerEnd="url(#cadArrowCyan)"
        />
        <text x="-66" y="183" fill="#67e8f9" fontSize="6.6" fontFamily="monospace">
          Filtrat {filt.filtrateRecoveredM3h.toFixed(0)} m³/h ({filt.filtrateRecoveryPct.toFixed(0)}%)
        </text>

        {/* Bottom Filtration KPI Strip */}
        <rect x="-146" y="210" width="146" height="50" rx="3" fill="#070d18" stroke="#1e293b" strokeWidth="1" />
        <text x="-138" y="225" fill="#7dd3fc" fontSize="7.5" fontWeight="bold" fontFamily="monospace">
          Gâteau {filt.cakeSolidsPct.toFixed(1)}% S (H₂O {filt.cakeMoisturePct.toFixed(1)}%)
        </text>
        <text x="-138" y="238" fill="#fcd34d" fontSize="7.2" fontFamily="monospace">
          → Lixiv: {filt.cakeToLeachTph.toFixed(0)} t/h
        </text>
        <text x="-138" y="251" fill="#5eead4" fontSize="7" fontFamily="monospace">
          → U-300F: {filt.cakeToFlotSxTph.toFixed(1)} t/h
        </text>
      </g>

      {/* ================================================================= */}
      {/* 3. UNIT 100: 4-TANK AGITATED LEACHING (LT-101..LT-104)            */}
      {/* ================================================================= */}
      <g
        onClick={() => onSelectUnit('leaching')}
        opacity={unitOpacity('leaching')}
        className="cursor-pointer group transition-opacity duration-200"
      >
        <rect
          x="34"
          y="74"
          width="314"
          height="196"
          rx="6"
          fill={activeUnit === 'leaching' ? '#131d31' : '#0b1220'}
          stroke={activeUnit === 'leaching' ? '#f59e0b' : '#334155'}
          strokeWidth={activeUnit === 'leaching' ? '2.2' : '1.3'}
        />
        <text x="46" y="92" fill="#f59e0b" fontSize="9.5" fontWeight="bold" fontFamily="monospace">
          U-100 · {isFr ? 'LIXIVIATION (4 CUVES)' : '4-TANK AGITATED LEACH'}
        </text>
        <text x="336" y="92" fill="#94a3b8" fontSize="8.2" fontFamily="monospace" textAnchor="end">
          {inputs.feedSolidsTph.toFixed(0)} t/h · {leaching.leachTemperatureC.toFixed(0)}°C
        </text>

        {/* Internal inlet from S-081 & outlet to S-102 */}
        <AnimatedFlowPath
          d="M 34 156 L 52 156"
          stroke="#f59e0b"
          strokeWidth={2.4}
          dashArray="5 3"
          dashCycle={8}
          duration={slurryDur}
          active={isFlowActive}
          markerEnd="url(#cadArrowAmber)"
        />
        <AnimatedFlowPath
          d="M 318 178 L 348 178"
          stroke="#f59e0b"
          strokeWidth={2.6}
          dashArray="6 3"
          dashCycle={9}
          duration={slurryDur}
          active={isFlowActive}
        />

        {/* Overhead H2SO4 Acid Header */}
        <AnimatedFlowPath
          d="M 74 106 L 302 106"
          stroke="#38bdf8"
          strokeWidth={1.6}
          dashArray="6 4"
          dashCycle={10}
          duration={washDur * 1.1}
          active={isFlowActive}
        />
        <text x="190" y="102" fill="#7dd3fc" fontSize="7" fontFamily="monospace" textAnchor="middle">
          H₂SO₄ {leaching.acidAdditionKgPerTonne.toFixed(0)} kg/t ({(leaching.acidConsumptionKgH / 1000).toFixed(2)} t/h)
        </text>

        {/* 4 Cutaway Stirred Leach Reactors (LT-101..LT-104) */}
        {[0, 1, 2, 3].map(idx => {
          const tx = 52 + idx * 72;
          const tData = leachTanks[idx];
          const lvl = tData ? tData.tankLevelPct : 80;
          const liqH = Math.max(18, (lvl / 100) * 52);
          const agitOn = tData ? tData.agitatorRunning : true;
          return (
            <g key={`u100-lt-${idx}`}>
              {/* Acid drop */}
              <AnimatedFlowPath
                d={`M ${tx + 32} 106 L ${tx + 32} 128`}
                stroke="#38bdf8"
                strokeWidth={1.2}
                dashArray="4 2"
                dashCycle={6}
                duration={washDur * 1.2}
                active={isFlowActive}
              />
              {/* Tank Cylinder */}
              <rect x={tx} y="128" width="50" height="62" rx="3" fill="url(#vesselBody)" stroke={agitOn ? '#f59e0b' : '#ef4444'} strokeWidth="1.4" />
              {/* Liquid Slurry Level */}
              <rect x={tx + 1.5} y={188 - liqH} width="47" height={liqH} rx="1.5" fill="url(#leachSlurry)" />
              {/* Agitator Motor + Shaft + Turbine */}
              <rect x={tx + 20} y="120" width="10" height="7" rx="1" fill="#475569" stroke={agitOn ? '#10b981' : '#ef4444'} strokeWidth="0.9" />
              <line x1={tx + 25} y1="127" x2={tx + 25} y2="180" stroke="#94a3b8" strokeWidth="1.3" />
              <line x1={tx + 14} y1="176" x2={tx + 36} y2="176" stroke="#fde68a" strokeWidth="1.8" />
              {/* Labels */}
              <text x={tx + 25} y="201" fill="#fcd34d" fontSize="7.4" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
                LT-10{idx + 1}
              </text>
              <text x={tx + 25} y="211" fill="#cbd5e1" fontSize="6.8" fontFamily="monospace" textAnchor="middle">
                pH {(tData?.currentPh ?? 1.4 + idx * 0.2).toFixed(1)} · {(tData?.cuDissolvedGl ?? inputs.feedCuGl).toFixed(1)}g/L
              </text>
              {idx < 3 && (
                <AnimatedFlowPath
                  d={`M ${tx + 50} 158 L ${tx + 72} 158`}
                  stroke="#f59e0b"
                  strokeWidth={1.9}
                  dashArray="5 3"
                  dashCycle={8}
                  duration={slurryDur}
                  active={isFlowActive}
                  markerEnd="url(#cadArrowAmber)"
                />
              )}
            </g>
          );
        })}

        {/* Bottom Performance Strip */}
        <rect x="46" y="224" width="290" height="36" rx="3" fill="#070d18" stroke="#1e293b" strokeWidth="1" />
        <text x="56" y="239" fill="#34d399" fontSize="8" fontWeight="bold" fontFamily="monospace">
          Cu Ext: {leaching.leachCuExtractionPct.toFixed(1)}% ({(leachTanks[3]?.cuDissolvedGl ?? inputs.feedCuGl).toFixed(1)} g/L)
        </text>
        <text x="56" y="252" fill="#a5b4fc" fontSize="8" fontWeight="bold" fontFamily="monospace">
          Co Ext: {leaching.leachCoExtractionPct.toFixed(1)}% ({(leachTanks[3]?.coDissolvedGl ?? inputs.feedCoGl).toFixed(2)} g/L)
        </text>
        <text x="326" y="246" fill="#94a3b8" fontSize="8" fontFamily="monospace" textAnchor="end">
          {leaching.residenceTimeH.toFixed(1)} h · {leaching.orpMv} mV
        </text>
      </g>

      {/* ================================================================= */}
      {/* 4. UNIT 200: 7-STAGE CCD THICKENER CASCADE (CCD-01..CCD-07)       */}
      {/* ================================================================= */}
      <g
        onClick={() => onSelectUnit('ccd')}
        opacity={unitOpacity('ccd')}
        className="cursor-pointer group transition-opacity duration-200"
      >
        <rect
          x="376"
          y="74"
          width="260"
          height="218"
          rx="6"
          fill={activeUnit === 'ccd' ? '#111d30' : '#0b1220'}
          stroke={activeUnit === 'ccd' ? '#22d3ee' : '#334155'}
          strokeWidth={activeUnit === 'ccd' ? '2.2' : '1.3'}
        />
        <text x="388" y="92" fill="#22d3ee" fontSize="9.5" fontWeight="bold" fontFamily="monospace">
          U-200 · {isFr ? 'LAVAGE CCD (7 ÉTAGES)' : '7-STAGE CCD CIRCUIT'}
        </text>
        <text x="624" y="92" fill="#67e8f9" fontSize="8" fontFamily="monospace" textAnchor="end">
          W/Lu {kpis.washRatio.toFixed(2)} ({state.masterAutoRatioEnabled ? 'AUTO' : 'MAN'})
        </text>

        {/* Counter-Current Overflow Direction Arrow (7 -> 1) */}
        <AnimatedFlowPath
          d="M 612 132 L 398 132"
          stroke="#34d399"
          casingColor="#064e3b"
          strokeWidth={2}
          dashArray="8 5"
          dashCycle={13}
          duration={liquidDur}
          active={isFlowActive}
          markerEnd="url(#cadArrowEmerald)"
        />
        {isFlowActive && !prefersReducedMotion && (
          <motion.circle
            cy={132}
            r={2.5}
            fill="#6ee7b7"
            initial={{ cx: 612, opacity: 0 }}
            animate={{ cx: [612, 398], opacity: [0, 1, 1, 0] }}
            transition={{ duration: liquidDur * 1.8, repeat: Infinity, ease: 'linear' }}
          />
        )}
        <text x="506" y="126" fill="#6ee7b7" fontSize="7" fontFamily="monospace" textAnchor="middle">
          {isFr ? '← SURVERSE CLAIRE (PLS) 7 → 1' : '← COUNTER-CURRENT OVERFLOW 7 → 1'}
        </text>

        {/* 7 Mini Cutaway Conical Thickeners */}
        {decanters.map((d, idx) => {
          const dx = 390 + idx * 34;
          const color = ccdColors[idx] || '#38bdf8';
          return (
            <g key={d.id}>
              {/* Thickener Bridge & Drive */}
              <line x1={dx - 1} y1="145" x2={dx + 29} y2="145" stroke="#64748b" strokeWidth="1.5" />
              <rect x={dx + 11} y="140" width="6" height="5" fill="#475569" />
              {/* Cylindrical Upper + Conical Bottom */}
              <polygon
                points={`${dx},146 ${dx + 28},146 ${dx + 28},176 ${dx + 14},194 ${dx},176`}
                fill="url(#vesselBody)"
                stroke={d.underflowPumpRunning ? '#475569' : '#ef4444'}
                strokeWidth="1.1"
              />
              {/* Copper Concentration Gradient Liquor */}
              <polygon
                points={`${dx + 1.5},150 ${dx + 26.5},150 ${dx + 26.5},175 ${dx + 14},191 ${dx + 1.5},175`}
                fill={color}
                fillOpacity="0.42"
              />
              {/* Settled Mud Bed */}
              <polygon
                points={`${dx + 4},178 ${dx + 24},178 ${dx + 14},192`}
                fill="#b45309"
                fillOpacity="0.72"
              />
              {/* Rake Shaft */}
              <line x1={dx + 14} y1="145" x2={dx + 14} y2="188" stroke="#cbd5e1" strokeWidth="0.9" />
              <text x={dx + 14} y="205" fill="#e2e8f0" fontSize="7" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
                C{d.stageNumber}
              </text>
              <text x={dx + 14} y="215" fill="#67e8f9" fontSize="6.5" fontFamily="monospace" textAnchor="middle">
                {d.cuConcentrationGl.toFixed(1)}
              </text>
              {idx < 6 && (
                <AnimatedFlowPath
                  d={`M ${dx + 24} 192 L ${dx + 34} 192`}
                  stroke="#f59e0b"
                  strokeWidth={1.5}
                  dashArray="3 2"
                  dashCycle={5}
                  duration={slurryDur}
                  active={isFlowActive && d.underflowPumpRunning}
                />
              )}
            </g>
          );
        })}

        {/* Forward Solids Direction (1 -> 7) + Wash Water In */}
        <AnimatedFlowPath
          d="M 396 226 L 612 226"
          stroke="#f59e0b"
          casingColor="#78350f"
          strokeWidth={1.9}
          dashArray="8 5"
          dashCycle={13}
          duration={slurryDur}
          active={isFlowActive}
          markerEnd="url(#cadArrowAmber)"
        />
        {isFlowActive && !prefersReducedMotion && (
          <motion.circle
            cy={226}
            r={2.5}
            fill="#fbbf24"
            initial={{ cx: 396, opacity: 0 }}
            animate={{ cx: [396, 612], opacity: [0, 1, 1, 0] }}
            transition={{ duration: slurryDur * 1.9, repeat: Infinity, ease: 'linear' }}
          />
        )}
        <text x="505" y="237" fill="#fcd34d" fontSize="7" fontFamily="monospace" textAnchor="middle">
          {isFr ? 'PULPE / SOUSVERSE 1 → 7 →' : 'UNDERFLOW SOLIDS 1 → 7 →'} · {isFr ? 'Lavage' : 'Wash'}: {inputs.washWaterFlowM3h.toFixed(0)} m³/h
        </text>

        {/* Bottom Recovery Readout Box */}
        <rect x="388" y="246" width="236" height="38" rx="3" fill="#070d18" stroke="#1e293b" strokeWidth="1" />
        <text x="398" y="262" fill="#34d399" fontSize="8.5" fontWeight="bold" fontFamily="monospace">
          Cu Rec: {kpis.cuRecoveryPct.toFixed(2)}%
        </text>
        <text x="515" y="262" fill="#a5b4fc" fontSize="8.5" fontWeight="bold" fontFamily="monospace">
          Co Rec: {kpis.coRecoveryPct.toFixed(2)}%
        </text>
        <text x="398" y="276" fill="#94a3b8" fontSize="7.5" fontFamily="monospace">
          PLS {kpis.plsCuGl.toFixed(2)} g/L → Tail {kpis.tailingsCuLossGl.toFixed(2)} g/L Cu
        </text>
      </g>

      {/* ================================================================= */}
      {/* 5. UNIT 300 & 300F: COPPER & FLOTATION SOLVENT EXTRACTION (SX)    */}
      {/* ================================================================= */}
      <g
        onClick={() => onSelectUnit('sx')}
        opacity={unitOpacity('sx')}
        className="cursor-pointer group transition-opacity duration-200"
      >
        <rect
          x="668"
          y="74"
          width="218"
          height="122"
          rx="6"
          fill={activeUnit === 'sx' ? '#102224' : '#0b1220'}
          stroke={activeUnit === 'sx' ? '#34d399' : '#334155'}
          strokeWidth={activeUnit === 'sx' ? '2.2' : '1.3'}
        />
        <text x="680" y="90" fill="#34d399" fontSize="9" fontWeight="bold" fontFamily="monospace">
          U-300 &amp; U-300F · SX Cu / FLOT
        </text>
        <text x="876" y="90" fill="#6ee7b7" fontSize="7.6" fontFamily="monospace" textAnchor="end">
          LIX {sx.extractantVolPct.toFixed(0)}%
        </text>

        {/* 4 Cutaway Two-Phase Mixer-Settler Boxes (E1, E2, W1, S1/S2) */}
        {[
          { label: 'E1/2', x: 678, stroke: '#34d399', sub: 'Ext' },
          { label: 'W1', x: 726, stroke: '#fbbf24', sub: 'Scrub' },
          { label: 'S1/2', x: 774, stroke: '#22d3ee', sub: 'Strip' },
          { label: '300F', x: 824, stroke: '#2dd4bf', sub: `+${flotSx.cuTransferredTph.toFixed(1)}t` },
        ].map((ms, idx) => (
          <g key={ms.label}>
            <rect x={ms.x} y="102" width="11" height="44" rx="1.2" fill="url(#steelShell)" stroke={ms.stroke} strokeWidth="1" />
            <rect x={ms.x + 11} y="102" width="33" height="44" rx="1.8" fill="url(#vesselBody)" stroke={ms.stroke} strokeWidth="1.1" />
            <rect x={ms.x + 12} y="108" width="31" height="14" fill="#f59e0b" fillOpacity="0.42" />
            <rect x={ms.x + 12} y="122" width="31" height="23" fill={idx === 2 ? '#06b6d4' : idx === 3 ? '#14b8a6' : '#10b981'} fillOpacity="0.35" />
            <text x={ms.x + 27.5} y="119" fill="#fde68a" fontSize="6.6" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
              {ms.label}
            </text>
            <text x={ms.x + 27.5} y="138" fill="#cbd5e1" fontSize="6.2" fontFamily="monospace" textAnchor="middle">
              {ms.sub}
            </text>
          </g>
        ))}

        {/* Loaded / Barren Organic Loop */}
        <AnimatedFlowPath
          d="M 706 102 L 706 96 L 800 96 L 800 102"
          stroke="#f59e0b"
          strokeWidth={1.4}
          dashArray="6 4"
          dashCycle={10}
          duration={liquidDur}
          active={isFlowActive}
        />
        <AnimatedFlowPath
          d="M 800 146 L 800 153 L 752 153 L 752 146"
          stroke="#f59e0b"
          strokeWidth={1.2}
          dashArray="5 3"
          dashCycle={8}
          duration={liquidDur}
          active={isFlowActive}
        />

        <text x="678" y="171" fill="#e2e8f0" fontSize="7.7" fontWeight="bold" fontFamily="monospace">
          Ext {sx.extractionEfficiencyPct.toFixed(1)}% · Strip {(sx.stripEfficiencyPct ?? 97.5).toFixed(1)}% · O/A {sx.oaRatio.toFixed(2)}
        </text>
        <text x="678" y="185" fill="#5eead4" fontSize="7.3" fontFamily="monospace">
          Total SX→EW: {(sx.totalCuTransferredTph ?? sx.cuTransferredTph + flotSx.cuTransferredTph).toFixed(2)} t/h Cu · Raf {sx.raffinateCuGl.toFixed(2)} g/L
        </text>
      </g>

      {/* ================================================================= */}
      {/* 6. UNIT 400: COPPER ELECTROWINNING CELLHOUSE (EW)                 */}
      {/* ================================================================= */}
      <g
        onClick={() => onSelectUnit('ew')}
        opacity={unitOpacity('ew')}
        className="cursor-pointer group transition-opacity duration-200"
      >
        <rect
          x="938"
          y="74"
          width="196"
          height="122"
          rx="6"
          fill={activeUnit === 'ew' ? '#21190d' : '#0b1220'}
          stroke={activeUnit === 'ew' ? '#f59e0b' : '#334155'}
          strokeWidth={activeUnit === 'ew' ? '2.2' : '1.3'}
        />
        <text x="950" y="92" fill="#fcd34d" fontSize="9.5" fontWeight="bold" fontFamily="monospace">
          U-400 · ÉLECTROLYSE EW
        </text>
        <text x="1124" y="92" fill={ew.rectifierRunning ? '#34d399' : '#f87171'} fontSize="8" fontWeight="bold" fontFamily="monospace" textAnchor="end">
          {ew.rectifierRunning ? 'DC ON' : 'TRIP'}
        </text>

        {/* Transformer-Rectifier TR-401 */}
        <rect x="948" y="106" width="44" height="48" rx="3" fill="url(#steelShell)" stroke={ew.rectifierRunning ? '#10b981' : '#ef4444'} strokeWidth="1.3" />
        {/* Cooling fins */}
        {[0, 1, 2, 3].map(f => (
          <line key={f} x1={953 + f * 9} y1="110" x2={953 + f * 9} y2="117" stroke="#64748b" strokeWidth="1.4" />
        ))}
        <text x="970" y="131" fill="#e2e8f0" fontSize="7" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          TR-401
        </text>
        <text x="970" y="144" fill="#34d399" fontSize="7" fontFamily="monospace" textAnchor="middle">
          {ew.rectifierPowerMw.toFixed(1)}MW
        </text>

        {/* DC Busbars (+ Red / - Amber) */}
        <line x1="992" y1="116" x2="1010" y2="116" stroke="#ef4444" strokeWidth="2.5" />
        <line x1="992" y1="142" x2="1010" y2="142" stroke="#f59e0b" strokeWidth="2.5" />

        {/* Electrolytic Cells Cutaway */}
        <rect x="1010" y="106" width="114" height="48" rx="3" fill="url(#vesselBody)" stroke="#475569" strokeWidth="1.2" />
        <rect x="1012" y="114" width="110" height="38" fill="url(#electrolyteBath)" />
        {ew.acidMistSuppressionOn && (
          <rect x="1012" y="101" width="110" height="6" rx="1.5" fill="#083344" stroke="#22d3ee" strokeWidth="0.8" />
        )}
        {/* Alternating Anodes & Burnished Copper Cathodes */}
        {[0, 1, 2, 3, 4].map(c => (
          <g key={c}>
            <rect x={1019 + c * 20} y="116" width="4" height="32" fill="#64748b" />
            <rect x={1027 + c * 20} y="116" width="6" height="32" fill="url(#copperSheen)" />
          </g>
        ))}

        <text x="948" y="174" fill="#e2e8f0" fontSize="8" fontWeight="bold" fontFamily="monospace">
          {ew.activeCellsCount} {isFr ? 'Cellules' : 'Cells'} · {ew.currentDensityAm2} A/m² · {ew.cellVoltageV.toFixed(2)}V
        </text>
        <text x="948" y="187" fill="#fcd34d" fontSize="7.5" fontFamily="monospace">
          Eff. {ew.currentEfficiencyPct.toFixed(1)}% · {ew.cathodeCuProductionTpd.toFixed(1)} t/j Cu
        </text>
      </g>

      {/* ================================================================= */}
      {/* 6B. UNIT 450: DÉFERRAGE & DÉMANGANÉSAGE (CL-451 / CL-452)         */}
      {/* ================================================================= */}
      <g
        onClick={() => onSelectUnit('ironMnRemoval')}
        opacity={unitOpacity('ironMnRemoval')}
        className="cursor-pointer group transition-opacity duration-200"
      >
        <rect
          x="664"
          y="214"
          width="124"
          height="112"
          rx="6"
          fill={activeUnit === 'ironMnRemoval' ? '#1f180b' : '#0b1220'}
          stroke={activeUnit === 'ironMnRemoval' ? '#f59e0b' : '#334155'}
          strokeWidth={activeUnit === 'ironMnRemoval' ? '2.2' : '1.3'}
        />
        <text x="671" y="231" fill="#fbbf24" fontSize="8" fontWeight="bold" fontFamily="monospace">
          U-450 · Fe/Mn
        </text>
        <text x="782" y="231" fill="#67e8f9" fontSize="6.8" fontFamily="monospace" textAnchor="end">
          {ironMn.inflowM3h.toFixed(0)}m³/h
        </text>

        {/* Stage 1: Déferrage (CL-451) */}
        <rect x="670" y="242" width="51" height="48" rx="3" fill="url(#vesselBody)" stroke={ironMn.feClarifierRunning ? '#f59e0b' : '#ef4444'} strokeWidth="1.2" />
        <rect x="671.5" y="256" width="48" height="32" fill="#f59e0b" fillOpacity="0.22" />
        <text x="695.5" y="254" fill="#fde68a" fontSize="6.3" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          CL-451
        </text>
        <text x="695.5" y="269" fill="#ffffff" fontSize="6.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          pH {ironMn.deironingCurrentPh.toFixed(2)}
        </text>
        <text x="695.5" y="282" fill="#fed7aa" fontSize="6" fontFamily="monospace" textAnchor="middle">
          {ironMn.outletFePpm.toFixed(0)}ppm
        </text>

        <AnimatedFlowPath
          d="M 721 266 L 731 266"
          stroke="#22d3ee"
          strokeWidth={1.6}
          dashArray="4 2"
          dashCycle={6}
          duration={liquidDur}
          active={isFlowActive && ironMn.feClarifierRunning}
          markerEnd="url(#cadArrowCyan)"
        />

        {/* Stage 2: Démanganésage (CL-452) */}
        <rect x="731" y="242" width="51" height="48" rx="3" fill="url(#vesselBody)" stroke={ironMn.mnClarifierRunning ? '#22d3ee' : '#ef4444'} strokeWidth="1.2" />
        <rect x="732.5" y="256" width="48" height="32" fill="#06b6d4" fillOpacity="0.24" />
        <text x="756.5" y="254" fill="#67e8f9" fontSize="6.3" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          CL-452
        </text>
        <text x="756.5" y="269" fill="#ffffff" fontSize="6.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          pH {ironMn.demanganizationCurrentPh.toFixed(2)}
        </text>
        <text x="756.5" y="282" fill="#a5f3fc" fontSize="6" fontFamily="monospace" textAnchor="middle">
          {ironMn.outletMnPpm.toFixed(0)}ppm
        </text>

        <text x="671" y="306" fill="#e2e8f0" fontSize="6.7" fontWeight="bold" fontFamily="monospace">
          Fe -{ironMn.feRemovalPct.toFixed(1)}% · Mn -{ironMn.mnRemovalPct.toFixed(1)}%
        </text>
        <text x="671" y="318" fill="#a5b4fc" fontSize="6.6" fontFamily="monospace">
          Co {ironMn.purifiedCoGl.toFixed(2)} g/L · {ironMn.feMnSludgeTpd.toFixed(0)}t/j
        </text>
      </g>

      {/* ================================================================= */}
      {/* 6C. UNIT 510: COBALT SOLVENT EXTRACTION (CYANEX 272)              */}
      {/* ================================================================= */}
      <g
        onClick={() => onSelectUnit('sx')}
        opacity={unitOpacity('ironMnRemoval')}
        className="cursor-pointer group transition-opacity duration-200"
      >
        <rect
          x="796"
          y="214"
          width="104"
          height="112"
          rx="6"
          fill={activeUnit === 'sx' ? '#0d222c' : '#0b1220'}
          stroke={activeUnit === 'sx' ? '#38bdf8' : '#334155'}
          strokeWidth={activeUnit === 'sx' ? '2.2' : '1.3'}
        />
        <text x="803" y="231" fill="#38bdf8" fontSize="7.8" fontWeight="bold" fontFamily="monospace">
          U-510 · Co-SX
        </text>
        <text x="894" y="231" fill="#bae6fd" fontSize="6.2" fontFamily="monospace" textAnchor="end">
          Cyanex
        </text>

        {[
          { tag: 'Co-E', x: 803, stroke: '#38bdf8', val: `pH${cobaltSx.operatingPh.toFixed(1)}` },
          { tag: 'Co-W', x: 834, stroke: '#fbbf24', val: 'Mg/Ca' },
          { tag: 'Co-S', x: 865, stroke: '#818cf8', val: `${cobaltSx.stripLiquorCoGl.toFixed(0)}g/L` },
        ].map(cell => (
          <g key={cell.tag}>
            <rect x={cell.x} y="242" width="28" height="48" rx="2.5" fill="url(#vesselBody)" stroke={cell.stroke} strokeWidth="1.1" />
            <rect x={cell.x + 1} y="248" width="26" height="15" fill="#f59e0b" fillOpacity="0.32" />
            <rect x={cell.x + 1} y="263" width="26" height="25" fill="#6366f1" fillOpacity="0.28" />
            <text x={cell.x + 14} y="255" fill="#fde68a" fontSize="6" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
              {cell.tag}
            </text>
            <text x={cell.x + 14} y="278" fill="#e2e8f0" fontSize="5.9" fontFamily="monospace" textAnchor="middle">
              {cell.val}
            </text>
          </g>
        ))}

        <text x="803" y="306" fill="#e2e8f0" fontSize="6.7" fontWeight="bold" fontFamily="monospace">
          Ext {cobaltSx.coExtractionEfficiencyPct.toFixed(1)}% · S {cobaltSx.coStripEfficiencyPct.toFixed(0)}%
        </text>
        <text x="803" y="318" fill="#c7d2fe" fontSize="6.5" fontFamily="monospace">
          {cobaltSx.stripLiquorFlowM3h.toFixed(1)} m³/h → U-500
        </text>
      </g>

      {/* ================================================================= */}
      {/* 7. UNIT 500: COBALT PURIFICATION & Co(OH)2 PRECIPITATION          */}
      {/* ================================================================= */}
      <g
        onClick={() => onSelectUnit('cobalt')}
        opacity={unitOpacity('cobalt')}
        className="cursor-pointer group transition-opacity duration-200"
      >
        <rect
          x="908"
          y="214"
          width="108"
          height="112"
          rx="6"
          fill={activeUnit === 'cobalt' ? '#161836' : '#0b1220'}
          stroke={activeUnit === 'cobalt' ? '#818cf8' : '#334155'}
          strokeWidth={activeUnit === 'cobalt' ? '2.2' : '1.3'}
        />
        <text x="915" y="231" fill="#a5b4fc" fontSize="7.8" fontWeight="bold" fontFamily="monospace">
          U-500 · PRÉCIP. Co
        </text>
        <text x="1010" y="231" fill="#c7d2fe" fontSize="6.5" fontFamily="monospace" textAnchor="end">
          {cobalt.reagentType}
        </text>

        {/* TK-501 Impurity Removal + TK-503 Co(OH)2 Precip */}
        {[
          { id: '501', x: 920, fill: '#f59e0b', stroke: '#f59e0b', ph: cobalt.impurityRemovalPh },
          { id: '503', x: 968, fill: '#6366f1', stroke: '#818cf8', ph: cobalt.coPrecipitationPh },
        ].map((tk, idx) => (
          <g key={tk.id}>
            <rect x={tk.x} y="248" width="36" height="44" rx="3" fill="url(#vesselBody)" stroke={tk.stroke} strokeWidth="1.2" />
            <rect x={tk.x + 1.5} y="262" width="33" height="28" fill={tk.fill} fillOpacity="0.28" />
            <line x1={tk.x + 18} y1="242" x2={tk.x + 18} y2="286" stroke="#94a3b8" strokeWidth="1" />
            <line x1={tk.x + 11} y1="283" x2={tk.x + 25} y2="283" stroke="#e2e8f0" strokeWidth="1.4" />
            <text x={tk.x + 18} y="274" fill="#ffffff" fontSize="6.4" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
              pH {tk.ph.toFixed(1)}
            </text>
            {idx === 0 && (
              <AnimatedFlowPath
                d={`M ${tk.x + 36} 270 L ${tk.x + 48} 270`}
                stroke="#818cf8"
                strokeWidth={1.7}
                dashArray="4 2"
                dashCycle={6}
                duration={liquidDur}
                active={isFlowActive}
              />
            )}
          </g>
        ))}

        <text x="915" y="307" fill="#e2e8f0" fontSize="6.8" fontWeight="bold" fontFamily="monospace">
          Rdt {cobalt.coPrecipitationYieldPct.toFixed(1)}% · {cobalt.reagentConsumptionKgH.toFixed(0)}kg/h
        </text>
        <text x="915" y="318" fill="#a5b4fc" fontSize="6.5" fontFamily="monospace">
          Barren: {cobalt.barrenCoPpm.toFixed(0)} ppm Co
        </text>
      </g>

      {/* ================================================================= */}
      {/* 7B. UNIT 520: COBALT FILTRATION, WASHING & DRYING (FP-520/DR-520) */}
      {/* ================================================================= */}
      <g
        onClick={() => onSelectUnit('cobaltFiltration')}
        opacity={unitOpacity('cobaltFiltration')}
        className="cursor-pointer group transition-opacity duration-200"
      >
        <rect
          x="1024"
          y="214"
          width="120"
          height="112"
          rx="6"
          fill={activeUnit === 'cobaltFiltration' ? '#17193a' : '#0b1220'}
          stroke={activeUnit === 'cobaltFiltration' ? '#a5b4fc' : '#334155'}
          strokeWidth={activeUnit === 'cobaltFiltration' ? '2.2' : '1.3'}
        />
        <text x="1031" y="231" fill="#c7d2fe" fontSize="7.7" fontWeight="bold" fontFamily="monospace">
          U-520 · FILT/SÉCH
        </text>
        <text x="1138" y="231" fill={coFilt.dryerRunning ? '#fcd34d' : '#94a3b8'} fontSize="6.5" fontWeight="bold" fontFamily="monospace" textAnchor="end">
          {coFilt.dryerTemperatureC.toFixed(0)}°C
        </text>

        {/* Filter Press FP-520 */}
        <rect x="1032" y="248" width="44" height="44" rx="3" fill="url(#steelShell)" stroke="#818cf8" strokeWidth="1.2" />
        {[0, 1, 2].map(pl => (
          <rect key={pl} x={1038 + pl * 11} y="256" width="6" height="28" rx="1" fill="url(#cobaltCake)" />
        ))}
        <text x="1054" y="244" fill="#a5b4fc" fontSize="6.2" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          FP-520
        </text>

        <AnimatedFlowPath
          d="M 1076 270 L 1086 270"
          stroke="#818cf8"
          strokeWidth={1.7}
          dashArray="4 2"
          dashCycle={6}
          duration={slurryDur}
          active={isFlowActive}
        />

        {/* Flash / Rotary Dryer DR-520 */}
        <rect x="1086" y="248" width="50" height="44" rx="3" fill="url(#vesselBody)" stroke={coFilt.dryerRunning ? '#f59e0b' : '#475569'} strokeWidth="1.2" />
        {coFilt.dryerRunning && (
          <rect x="1088" y="250" width="46" height="40" rx="2" fill="#f59e0b" fillOpacity="0.18" />
        )}
        <text x="1111" y="244" fill="#fcd34d" fontSize="6.2" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          DR-520
        </text>
        <text x="1111" y="268" fill="#ffffff" fontSize="6.8" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          H₂O {coFilt.driedCakeMoisturePct.toFixed(0)}%
        </text>
        <text x="1111" y="281" fill="#fde68a" fontSize="6" fontFamily="monospace" textAnchor="middle">
          -{coFilt.evaporatedWaterTph.toFixed(1)}t/h
        </text>

        <text x="1031" y="307" fill="#e2e8f0" fontSize="6.7" fontWeight="bold" fontFamily="monospace">
          {coFilt.driedCakeProductionTpd.toFixed(1)} t/j · {coFilt.dryerThermalPowerMw.toFixed(1)}MWth
        </text>
        <text x="1031" y="318" fill="#67e8f9" fontSize="6.4" fontFamily="monospace">
          Filtrat: {coFilt.filtrateRecoveredM3h.toFixed(0)} m³/h
        </text>
      </g>

      {/* ================================================================= */}
      {/* 8. UNIT 600: 4-TANK TAILINGS NEUTRALIZATION (TK-201..TK-204)      */}
      {/* ================================================================= */}
      <g
        onClick={() => onSelectUnit('neutralization')}
        opacity={unitOpacity('neutralization')}
        className="cursor-pointer group transition-opacity duration-200"
      >
        <rect
          x="668"
          y="330"
          width="254"
          height="140"
          rx="6"
          fill={activeUnit === 'neutralization' ? '#0d231c' : '#0b1220'}
          stroke={activeUnit === 'neutralization' ? '#10b981' : '#334155'}
          strokeWidth={activeUnit === 'neutralization' ? '2.2' : '1.3'}
        />
        <text x="680" y="348" fill="#34d399" fontSize="9.5" fontWeight="bold" fontFamily="monospace">
          U-600 · NEUTRALISATION (TK-201..204)
        </text>
        <text x="910" y="348" fill={tsfCompliant ? '#6ee7b7' : '#fb7185'} fontSize="8" fontWeight="bold" fontFamily="monospace" textAnchor="end">
          {tsfCompliant ? 'OK TSF' : 'HORS SPEC'}
        </text>

        {/* Overhead Lime Milk Manifold */}
        <AnimatedFlowPath
          d="M 698 362 L 892 362"
          stroke="#6ee7b7"
          strokeWidth={1.6}
          dashArray="6 4"
          dashCycle={10}
          duration={washDur * 1.1}
          active={isFlowActive && neutralizationSection.limePumpRunning}
        />
        <text x="795" y="358" fill="#a7f3d0" fontSize="7" fontFamily="monospace" textAnchor="middle">
          Ca(OH)₂ 20% · {neutralizationSection.limeDosingRateKgH.toFixed(0)} kg/h ({neutralizationSection.limeFeedRateM3h.toFixed(1)} m³/h)
        </text>

        {/* 4 Cutaway Neutralization Tanks */}
        {[0, 1, 2, 3].map(idx => {
          const tx = 682 + idx * 58;
          const tData = neutTanks[idx];
          const ph = tData ? tData.currentPh : 4.2 + idx * 1.5;
          return (
            <g key={`u600-tk-${idx}`}>
              <AnimatedFlowPath
                d={`M ${tx + 26} 362 L ${tx + 26} 378`}
                stroke="#6ee7b7"
                strokeWidth={1.2}
                dashArray="4 2"
                dashCycle={6}
                duration={washDur * 1.2}
                active={isFlowActive && neutralizationSection.limePumpRunning}
              />
              <rect x={tx} y="378" width="46" height="58" rx="3" fill="url(#vesselBody)" stroke="#10b981" strokeWidth="1.2" />
              <rect x={tx + 1.5} y="394" width="43" height="40" rx="1.5" fill={neutColors[idx]} fillOpacity="0.34" />
              <rect x={tx + 19} y="371" width="8" height="6" rx="1" fill="#475569" />
              <line x1={tx + 23} y1="377" x2={tx + 23} y2="426" stroke="#94a3b8" strokeWidth="1.1" />
              <line x1={tx + 14} y1="422" x2={tx + 32} y2="422" stroke="#cbd5e1" strokeWidth="1.6" />
              <text x={tx + 23} y="390" fill="#cbd5e1" fontSize="7" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
                TK-20{idx + 1}
              </text>
              <text x={tx + 23} y="410" fill="#ffffff" fontSize="7.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
                pH {ph.toFixed(1)}
              </text>
              {idx < 3 && (
                <AnimatedFlowPath
                  d={`M ${tx + 46} 408 L ${tx + 58} 408`}
                  stroke="#10b981"
                  strokeWidth={1.8}
                  dashArray="4 2"
                  dashCycle={6}
                  duration={slurryDur}
                  active={isFlowActive}
                />
              )}
            </g>
          );
        })}

        <text x="680" y="454" fill="#e2e8f0" fontSize="8" fontWeight="bold" fontFamily="monospace">
          Gypse CaSO₄·2H₂O: {neutralizationSection.precipitatedGypsumTph.toFixed(2)} t/h · Co {neutralizationSection.effluentCoPpm.toFixed(2)} ppm
        </text>
      </g>

      {/* ================================================================= */}
      {/* 9. TERMINAL PRODUCTS & ENVIRONMENTAL TSF STORAGE BASIN            */}
      {/* ================================================================= */}

      {/* LME Grade A Copper Cathodes Bundle */}
      <g onClick={() => onSelectUnit('ew')} opacity={unitOpacity('cathodes')} className="cursor-pointer transition-opacity duration-200">
        <rect x="1172" y="74" width="174" height="106" rx="6" fill="#0b1220" stroke="#f59e0b" strokeWidth="1.6" />
        {/* Isometric stacked copper sheets */}
        {[0, 1, 2, 3].map(s => (
          <rect
            key={s}
            x={1188 + s * 6}
            y={94 + s * 4}
            width="36"
            height="44"
            rx="1.5"
            fill="url(#copperSheen)"
            stroke="#fde68a"
            strokeWidth="0.9"
          />
        ))}
        <text x="1290" y="96" fill="#fcd34d" fontSize="8.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          CATHODES Cu
        </text>
        <text x="1290" y="117" fill="#ffffff" fontSize="13" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          {ew.cathodeCuProductionTpd.toFixed(1)} t/j
        </text>
        <text x="1290" y="133" fill="#cbd5e1" fontSize="7.5" fontFamily="monospace" textAnchor="middle">
          LME {ew.cathodePurityPct.toFixed(2)}%
        </text>
        <text x="1259" y="168" fill="#94a3b8" fontSize="7.5" fontFamily="monospace" textAnchor="middle">
          {ew.cathodeCuProductionTph.toFixed(2)} t/h Cu⁰
        </text>
      </g>

      {/* Co(OH)2 Hydroxide Bulk Bags */}
      <g onClick={() => onSelectUnit('cobaltFiltration')} opacity={unitOpacity('coCake')} className="cursor-pointer transition-opacity duration-200">
        <rect x="1172" y="214" width="174" height="106" rx="6" fill="#0b1220" stroke="#818cf8" strokeWidth="1.6" />
        {/* FIBC Jumbo Bags */}
        {[0, 1].map(b => (
          <g key={b}>
            <rect x={1186 + b * 26} y="242" width="22" height="32" rx="4" fill="url(#cobaltCake)" stroke="#c7d2fe" strokeWidth="0.9" />
            <path d={`M ${1191 + b * 26} 242 Q ${1197 + b * 26} 234 ${1203 + b * 26} 242`} fill="none" stroke="#c7d2fe" strokeWidth="1.2" />
          </g>
        ))}
        <text x="1292" y="236" fill="#a5b4fc" fontSize="8.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          CAKE Co(OH)₂
        </text>
        <text x="1292" y="258" fill="#ffffff" fontSize="13" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          {cobalt.coMetalProductionTpd.toFixed(2)} t/j
        </text>
        <text x="1292" y="274" fill="#cbd5e1" fontSize="7.5" fontFamily="monospace" textAnchor="middle">
          Co @ {cobalt.cobaltCakeCoPct.toFixed(1)}%
        </text>
        <text x="1259" y="306" fill="#94a3b8" fontSize="7.2" fontFamily="monospace" textAnchor="middle">
          {coFilt.driedCakeProductionTpd.toFixed(1)} t/j · H₂O {coFilt.driedCakeMoisturePct.toFixed(1)}%
        </text>
      </g>

      {/* Environmental Tailings Storage Facility (TSF) */}
      <g onClick={() => onSelectUnit('neutralization')} opacity={unitOpacity('tsf')} className="cursor-pointer transition-opacity duration-200">
        <rect x="1172" y="346" width="174" height="114" rx="6" fill="#0b1220" stroke={tsfCompliant ? '#10b981' : '#ef4444'} strokeWidth="1.6" />
        {/* Terraced Pond Basin */}
        <polygon points="1186,408 1332,408 1320,432 1198,432" fill="#064e3b" stroke="#10b981" strokeWidth="1.1" />
        <polygon points="1194,412 1324,412 1316,428 1202,428" fill="#059669" fillOpacity="0.45" />
        <text x="1259" y="366" fill="#6ee7b7" fontSize="8.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          PARC À STÉRILES (TSF)
        </text>
        <text x="1259" y="384" fill="#e2e8f0" fontSize="10" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          {neutralizationSection.tailingsDischargeM3h.toFixed(0)} m³/h · pH {neutralizationSection.currentPh.toFixed(2)}
        </text>
        <text x="1259" y="399" fill="#94a3b8" fontSize="7.5" fontFamily="monospace" textAnchor="middle">
          Cu {neutralizationSection.effluentCuPpm.toFixed(2)} ppm · Co {neutralizationSection.effluentCoPpm.toFixed(2)} ppm
        </text>
        <text x="1259" y="448" fill={tsfCompliant ? '#34d399' : '#fb7185'} fontSize="8" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          {tsfCompliant ? (isFr ? 'REJET CONFORME TSF' : 'TSF COMPLIANT') : (isFr ? 'HORS NORME TSF' : 'TSF VIOLATION')}
        </text>
      </g>

      {/* ================================================================= */}
      {/* 10. ZONE 700: SOLUTION PONDS & WATER TREATMENT PLANT (WTP)         */}
      {/* ================================================================= */}

      {/* Piping: TSF Supernatant Decant -> WTP CL-701 */}
      <g opacity={streamOpacity('water')}>
        <AnimatedFlowPath
          d="M 1259 460 L 1259 484 L 1118 484 L 1118 528 L 1068 528"
          stroke="#10b981"
          casingColor="#064e3b"
          strokeWidth={2.2}
          dashArray="9 5"
          dashCycle={14}
          duration={liquidDur}
          active={isFlowActive}
          markerEnd="url(#cadArrowEmerald)"
        />
        <rect x="1154" y="476" width="132" height="15" rx="2" fill="#06281e" stroke="#10b981" strokeWidth="0.8" />
        <text x="1220" y="486" fill="#6ee7b7" fontSize="7" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          Décant. TSF → WTP {wtp.tsfDecantReclaimFlowM3h.toFixed(0)} m³/h
        </text>

        {/* Piping: BP-EAU Reclaimed Wash Water -> CCD-07 */}
        <AnimatedFlowPath
          d="M 468 490 L 468 290 L 605 290 L 605 268"
          stroke="#22d3ee"
          casingColor="#083344"
          strokeWidth={2.4}
          dashArray="9 5"
          dashCycle={14}
          duration={washDur}
          active={isFlowActive}
          markerEnd="url(#cadArrowCyan)"
        />
        <rect x="372" y="294" width="118" height="22" rx="2" fill="#06202e" stroke="#0891b2" strokeWidth="0.9" />
        <text x="431" y="303" fill="#67e8f9" fontSize="7" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          EAU RECYCLÉE → CCD-07
        </text>
        <text x="431" y="312" fill="#a5f3fc" fontSize="7" fontFamily="monospace" textAnchor="middle">
          {inputs.washWaterFlowM3h.toFixed(0)} m³/h ({wtp.totalWaterReclaimPct.toFixed(0)}% récup.)
        </text>
      </g>

      <g
        onClick={() => onSelectUnit('waterTreatment')}
        opacity={unitOpacity('waterTreatment')}
        className="cursor-pointer group transition-opacity duration-200"
      >
        <rect
          x="34"
          y="488"
          width="1104"
          height="116"
          rx="6"
          fill={activeUnit === 'waterTreatment' ? '#091f2c' : '#0b1220'}
          stroke={activeUnit === 'waterTreatment' ? '#22d3ee' : '#334155'}
          strokeWidth={activeUnit === 'waterTreatment' ? '2.2' : '1.3'}
        />
        <text x="592" y="505" fill="#22d3ee" fontSize="9.2" fontWeight="bold" fontFamily="monospace">
          U-700 · {isFr ? 'BASSINS (BP) & TRAITEMENT EAUX (WTP)' : 'SOLUTION PONDS & WTP'}
        </text>
        <text x="1126" y="505" fill={wtp.dischargeCompliant ? '#34d399' : '#fb7185'} fontSize="8" fontWeight="bold" fontFamily="monospace" textAnchor="end">
          {wtp.dischargeCompliant ? (isFr ? 'RECYCLAGE CONFORME' : 'WTP COMPLIANT') : (isFr ? 'ALERTE QUALITÉ' : 'OUT OF SPEC')} · {wtp.totalWaterReclaimPct.toFixed(1)}%
        </text>

        {/* 4 Solution Ponds Cutaways */}
        {ponds.map((p, idx) => {
          const px = 46 + idx * 130;
          const fillH = Math.max(8, (p.levelPct / 100) * 32);
          const color =
            p.id === 'BP-PLS' ? '#10b981' : p.id === 'BP-RAF' ? '#38bdf8' : p.id === 'BP-ORS' ? '#f59e0b' : '#22d3ee';
          return (
            <g key={p.id}>
              <rect x={px} y="514" width="120" height="80" rx="4" fill="#070d18" stroke={color} strokeWidth="1.1" />
              <text x={px + 6} y="526" fill={color} fontSize="7.5" fontWeight="bold" fontFamily="monospace">
                {p.id}
              </text>
              <text x={px + 114} y="526" fill="#e2e8f0" fontSize="7.5" fontWeight="bold" fontFamily="monospace" textAnchor="end">
                {p.levelPct.toFixed(0)}%
              </text>
              <polygon
                points={`${px + 10},532 ${px + 110},532 ${px + 102},566 ${px + 18},566`}
                fill="#020617"
                stroke="#475569"
                strokeWidth="1"
              />
              <polygon
                points={`${px + 12},${566 - fillH} ${px + 108},${566 - fillH} ${px + 102},565 ${px + 18},565`}
                fill={color}
                fillOpacity="0.4"
              />
              <text x={px + 60} y="554" fill="#ffffff" fontSize="7.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
                {p.volumeM3.toLocaleString()} m³
              </text>
              <text x={px + 60} y="578" fill="#cbd5e1" fontSize="6.8" fontFamily="monospace" textAnchor="middle">
                {p.inflowM3h.toFixed(0)} → {p.outflowM3h.toFixed(0)} m³/h
              </text>
              <text x={px + 60} y="588" fill="#94a3b8" fontSize="6.5" fontFamily="monospace" textAnchor="middle">
                {p.id === 'BP-EAU' ? `TDS ${p.tdsPpm} ppm` : `Cu ${p.cuGl.toFixed(2)} g/L`}
              </text>
            </g>
          );
        })}

        {/* Divider between Ponds and WTP */}
        <line x1="574" y1="514" x2="574" y2="594" stroke="#1e293b" strokeDasharray="3 3" />

        {/* WTP Train (Right -> Left or Left -> Right inside U-700: CL-701 -> FT-701 -> RO-701 -> BP-EAU) */}
        {/* CL-701 Lamella Clarifier */}
        <rect x="938" y="516" width="128" height="76" rx="4" fill="url(#vesselBody)" stroke="#10b981" strokeWidth="1.2" />
        <text x="1002" y="530" fill="#6ee7b7" fontSize="7.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          CL-701 LAMELLAIRE
        </text>
        <rect x="954" y="536" width="96" height="32" rx="2" fill="#064e3b" fillOpacity="0.45" stroke="#10b981" strokeWidth="0.9" />
        {[0, 1, 2, 3].map(i => (
          <line key={i} x1={966 + i * 18} y1="539" x2={978 + i * 18} y2="565" stroke="#34d399" strokeWidth="1.2" />
        ))}
        <text x="1002" y="582" fill="#cbd5e1" fontSize="7" fontFamily="monospace" textAnchor="middle">
          In {wtp.totalWtpInflowM3h.toFixed(0)} m³/h · pH {wtp.clarifierCurrentPh.toFixed(1)}
        </text>

        {/* Pipe CL-701 -> FT-701 */}
        <AnimatedFlowPath
          d="M 938 552 L 906 552"
          stroke="#22d3ee"
          strokeWidth={2.2}
          dashArray="6 3"
          dashCycle={9}
          duration={washDur}
          active={isFlowActive && wtp.clarifierRunning}
          markerEnd="url(#cadArrowCyan)"
        />

        {/* FT-701 Dual-Media Filters */}
        <rect x="786" y="516" width="118" height="76" rx="4" fill="url(#vesselBody)" stroke="#38bdf8" strokeWidth="1.2" />
        <text x="845" y="530" fill="#7dd3fc" fontSize="7.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          FT-701 FILTRES
        </text>
        {[0, 1].map(i => (
          <rect key={i} x={808 + i * 44} y="536" width="30" height="34" rx="4" fill="#0f172a" stroke="#38bdf8" strokeWidth="1" />
        ))}
        <text x="845" y="582" fill="#cbd5e1" fontSize="7" fontFamily="monospace" textAnchor="middle">
          {wtp.filterTurbidityNtu.toFixed(2)} NTU · ΔP {wtp.filterDpBar.toFixed(2)}b
        </text>

        {/* Pipe FT-701 -> RO-701 */}
        <AnimatedFlowPath
          d="M 786 552 L 754 552"
          stroke="#22d3ee"
          strokeWidth={2.2}
          dashArray="6 3"
          dashCycle={9}
          duration={washDur}
          active={isFlowActive && wtp.clarifierRunning}
          markerEnd="url(#cadArrowCyan)"
        />

        {/* RO-701 Reverse Osmosis Skids */}
        <rect x="594" y="516" width="158" height="76" rx="4" fill="url(#vesselBody)" stroke="#22d3ee" strokeWidth="1.3" />
        <text x="673" y="530" fill="#22d3ee" fontSize="7.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          RO-701 OSMOSE INVERSE
        </text>
        {[0, 1, 2].map(i => (
          <rect key={i} x="612" y={536 + i * 11} width="122" height="8" rx="3" fill="url(#electrolyteBath)" stroke="#22d3ee" strokeWidth="0.9" />
        ))}
        <text x="673" y="580" fill="#ffffff" fontSize="7.2" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          Perméat {wtp.treatedPermeateFlowM3h.toFixed(0)} m³/h · TDS {wtp.treatedTdsPpm} ppm
        </text>

        {/* Treated Permeate Pipe RO-701 -> BP-EAU */}
        <AnimatedFlowPath
          d="M 594 552 L 558 552"
          stroke="#22d3ee"
          strokeWidth={2.6}
          dashArray="7 4"
          dashCycle={11}
          duration={washDur}
          active={isFlowActive && wtp.roSkidRunning}
          markerEnd="url(#cadArrowCyan)"
        />
      </g>

      {/* ================================================================= */}
      {/* 11. ISO ENGINEERING DRAWING TITLE BLOCK (BOTTOM RIGHT)            */}
      {/* ================================================================= */}
      <g fontFamily="monospace">
        <rect x="1164" y="510" width="184" height="94" rx="4" fill="#070d18" stroke="#334155" strokeWidth="1.1" />
        <line x1="1164" y1="532" x2="1348" y2="532" stroke="#1e293b" strokeWidth="0.9" />
        <line x1="1164" y1="578" x2="1348" y2="578" stroke="#1e293b" strokeWidth="0.9" />
        <line x1="1264" y1="578" x2="1264" y2="604" stroke="#1e293b" strokeWidth="0.9" />
        <text x="1256" y="524" fill="#94a3b8" fontSize="7.5" fontWeight="bold" textAnchor="middle">
          USINE Cu/Co — PFD INTÉGRÉ
        </text>
        <text x="1174" y="548" fill="#67e8f9" fontSize="7.5" fontWeight="bold">
          Eau fraîche: {pondsState.rawWaterMakeupM3h.toFixed(0)} m³/h
        </text>
        <text x="1174" y="561" fill="#6ee7b7" fontSize="7.5">
          Économie H₂O: {wtp.freshWaterSavingsPct.toFixed(1)}%
        </text>
        <text x="1174" y="572" fill="#cbd5e1" fontSize="7">
          {wtp.specificWaterM3PerTonne.toFixed(2)} m³/t · {wtp.waterTreatmentPowerMw.toFixed(2)} MW WTP
        </text>
        <text x="1172" y="594" fill="#e2e8f0" fontSize="7.5">
          HYD-PFD-002
        </text>
        <text x="1272" y="594" fill="#22d3ee" fontSize="7.5" fontWeight="bold">
          ODE LIVE
        </text>
      </g>
    </svg>
  );
};
