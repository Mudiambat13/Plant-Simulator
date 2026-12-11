import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { SimulationState } from '../../types/simulation';
import { createDefaultFullPlantState } from '../../simulation/defaultState';
import { AnimatedFlowPath } from '../pfd/AnimatedFlowPath';
import { SlurryPumpSvg, SlurryValveSvg } from '../pfd/SlurryTransferIndicators';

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
  const animOn = isFlowActive && !prefersReducedMotion;
  const slurryDur = 1.25 / simSpeed;
  const liquidDur = 1.0 / simSpeed;
  const washDur = 0.95 / simSpeed;

  const ccdColors = ['#059669', '#0d9488', '#0891b2', '#0284c7', '#0ea5e9', '#38bdf8', '#7dd3fc'];
  const neutColors = ['#b45309', '#0d9488', '#059669', '#10b981'];

  const unitOpacity = (unit: PlantUnitId | 'cathodes' | 'coCake' | 'tsf'): number => {
    if (circuitFocus === 'all') return 1;
    if (circuitFocus === 'copper') {
      return ['comminution', 'flotation', 'filtration', 'leaching', 'ccd', 'sx', 'ew', 'cathodes'].includes(unit)
        ? 1
        : 0.2;
    }
    if (circuitFocus === 'cobalt') {
      return ['flotation', 'leaching', 'ccd', 'sx', 'ironMnRemoval', 'cobalt', 'cobaltFiltration', 'coCake'].includes(unit)
        ? 1
        : 0.2;
    }
    return ['filtration', 'ccd', 'neutralization', 'tsf', 'waterTreatment'].includes(unit) ? 1 : 0.2;
  };

  const streamOpacity = (group: 'copper' | 'cobalt' | 'water'): number => {
    if (circuitFocus === 'all') return 1;
    return circuitFocus === group ? 1 : 0.16;
  };

  const svgWidthStyle: React.CSSProperties =
    zoomPct === 100
      ? { width: '100%' }
      : zoomPct < 100
        ? { width: `${zoomPct}%`, marginInline: 'auto', display: 'block' }
        : { width: `${zoomPct}%`, minWidth: `${Math.round((1040 * zoomPct) / 100)}px` };

  return (
    <svg
      viewBox="-580 0 1960 635"
      preserveAspectRatio="xMidYMid meet"
      style={svgWidthStyle}
      className={`${
        zoomPct <= 100 ? 'max-h-[62vh]' : ''
      } h-auto select-none bg-[#060a12] rounded border border-slate-800/90 transition-[width] duration-200`}
      role="img"
      aria-label={isFr ? 'Schéma synoptique usine Cu/Co' : 'Copper & Cobalt Plant SVG Schematic'}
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

        {/* Industrial Metallic & Process Vessel Gradients */}
        <linearGradient id="steelShell" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#1e293b" />
          <stop offset="30%" stopColor="#475569" />
          <stop offset="65%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
        <linearGradient id="steelDrum" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#64748b" />
          <stop offset="35%" stopColor="#334155" />
          <stop offset="80%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
        <linearGradient id="vesselBody" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#0b1220" />
          <stop offset="45%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#090f1c" />
        </linearGradient>
        <linearGradient id="copperSheen" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="35%" stopColor="#f59e0b" />
          <stop offset="75%" stopColor="#b45309" />
          <stop offset="100%" stopColor="#78350f" />
        </linearGradient>
        <linearGradient id="cobaltCake" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#c7d2fe" />
          <stop offset="45%" stopColor="#6366f1" />
          <stop offset="100%" stopColor="#312e81" />
        </linearGradient>
        <linearGradient id="leachSlurry" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#78350f" stopOpacity="0.82" />
        </linearGradient>
        <linearGradient id="electrolyteBath" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#0369a1" stopOpacity="0.65" />
        </linearGradient>
        <linearGradient id="flameGlow" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="45%" stopColor="#f97316" />
          <stop offset="100%" stopColor="#dc2626" stopOpacity="0.1" />
        </linearGradient>
        <linearGradient id="rockDike" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#57534e" />
          <stop offset="100%" stopColor="#292524" />
        </linearGradient>
        <linearGradient id="orePile" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#d97706" />
          <stop offset="100%" stopColor="#78350f" />
        </linearGradient>
      </defs>

      {/* ================================================================= */}
      {/* 1. CAD BLUEPRINT GRID & CLEAN ZONE CODES                          */}
      {/* ================================================================= */}
      <g stroke="#1e293b" strokeWidth="0.45" opacity="0.38">
        {Array.from({ length: 39 }).map((_, i) => (
          <line key={`v-${i}`} x1={-560 + i * 50} y1="22" x2={-560 + i * 50} y2="612" />
        ))}
        {Array.from({ length: 12 }).map((_, i) => (
          <line key={`h-${i}`} x1="-558" y1={22 + i * 50} x2="1358" y2={22 + i * 50} />
        ))}
      </g>

      <rect x="-572" y="8" width="1944" height="618" fill="none" stroke="#1e293b" strokeWidth="1.1" />
      <rect x="-558" y="22" width="1916" height="590" fill="none" stroke="#162032" strokeWidth="0.9" />

      {/* Minimal Zone Headers (Codes + 1-2 words max) */}
      <g fontFamily="monospace" fontSize="8.2" fontWeight="bold">
        <line x1="-374" y1="22" x2="-374" y2="478" stroke="#1e293b" strokeDasharray="3 4" />
        <line x1="-166" y1="22" x2="-166" y2="478" stroke="#1e293b" strokeDasharray="3 4" />
        <line x1="20" y1="22" x2="20" y2="478" stroke="#1e293b" strokeDasharray="3 4" />
        <line x1="362" y1="22" x2="362" y2="478" stroke="#1e293b" strokeDasharray="3 4" />
        <line x1="650" y1="22" x2="650" y2="478" stroke="#1e293b" strokeDasharray="3 4" />
        <line x1="1152" y1="22" x2="1152" y2="612" stroke="#1e293b" strokeDasharray="3 4" />
        <line x1="-558" y1="478" x2="1358" y2="478" stroke="#1e293b" strokeDasharray="3 4" />

        <text x="-466" y="36" fill="#fcd34d" textAnchor="middle">U-010/020 · {isFr ? 'MINE / BROYAGE' : 'MINE / MILL'}</text>
        <text x="-270" y="36" fill="#2dd4bf" textAnchor="middle">U-050 · FLOT</text>
        <text x="-73" y="36" fill="#38bdf8" textAnchor="middle">U-080 · FILT</text>
        <text x="192" y="36" fill="#f59e0b" textAnchor="middle">U-100 · {isFr ? 'LIXIV ×4' : 'LEACH ×4'}</text>
        <text x="506" y="36" fill="#22d3ee" textAnchor="middle">U-200 · CCD ×7</text>
        <text x="900" y="36" fill="#34d399" textAnchor="middle">U-300/450/510/500/520 · SX · EW · Co</text>
        <text x="1256" y="36" fill="#cbd5e1" textAnchor="middle">{isFr ? 'PRODUITS · TSF' : 'OUTPUTS · TSF'}</text>
      </g>

      {/* ================================================================= */}
      {/* 2. PROCESS PIPING NETWORK (CRISP TAG + NUMERIC FLOW ONLY)         */}
      {/* ================================================================= */}

      {/* S-020 / S-051 / S-081 / S-082 */}
      <g opacity={streamOpacity('copper')}>
        <AnimatedFlowPath
          d="M -384 146 L -364 146"
          stroke="#f59e0b"
          casingColor="#78350f"
          strokeWidth={3}
          dashArray="7 4"
          dashCycle={11}
          duration={slurryDur}
          active={isFlowActive}
          markerEnd="url(#cadArrowAmber)"
        />
        <AnimatedFlowPath
          d="M -178 146 L -156 146"
          stroke="#2dd4bf"
          casingColor="#115e59"
          strokeWidth={3}
          dashArray="7 4"
          dashCycle={11}
          duration={slurryDur}
          active={isFlowActive && flot.flotationEnabled}
          markerEnd="url(#cadArrowEmerald)"
        />
        <AnimatedFlowPath
          d="M 10 156 L 34 156"
          stroke="#f59e0b"
          casingColor="#78350f"
          strokeWidth={3}
          dashArray="7 4"
          dashCycle={11}
          duration={slurryDur}
          active={isFlowActive}
        />
        <AnimatedFlowPath
          d="M -36 74 L -36 48 L 680 48 L 680 74"
          stroke="#2dd4bf"
          casingColor="#115e59"
          strokeWidth={2.1}
          dashArray="8 4"
          dashCycle={12}
          duration={slurryDur}
          active={isFlowActive && flotSx.enabled}
          markerEnd="url(#cadArrowEmerald)"
        />
        <rect x="136" y="41" width="150" height="13" rx="2" fill="#062826" stroke="#14b8a6" strokeWidth="0.8" />
        <text x="211" y="50" fill="#5eead4" fontSize="7" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          S-082 · {filt.cakeToFlotSxTph.toFixed(1)} t/h → U-300F
        </text>
      </g>

      {/* S-301R: BP-RAF -> P-702 -> Acid Raffinate Recycle -> U-100 */}
      <g opacity={Math.max(streamOpacity('copper'), streamOpacity('water'))}>
        <AnimatedFlowPath
          d="M 184 514 L 184 458 L 26 458 L 26 63 L 82 63 L 82 104"
          stroke="#38bdf8"
          casingColor="#082f49"
          strokeWidth={2.2}
          dashArray="9 5"
          dashCycle={14}
          duration={liquidDur * 1.1}
          active={isFlowActive}
          markerEnd="url(#cadArrowCyan)"
        />
        <rect x="440" y="56" width="132" height="13" rx="2" fill="#0b1322" stroke="#0284c7" strokeWidth="0.8" />
        <text x="506" y="65" fill="#7dd3fc" fontSize="7.2" fontFamily="monospace" textAnchor="middle">
          S-301R · {recycleFlow.toFixed(0)} m³/h
        </text>
      </g>

      {/* S-102, S-201, S-201P */}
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
        <rect x="336" y="156" width="52" height="14" rx="2" fill="#0b1322" stroke="#b45309" strokeWidth="0.8" />
        <text x="362" y="165.5" fill="#fde68a" fontSize="7" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          {inputs.feedSlurryFlowM3h.toFixed(0)} m³/h
        </text>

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
        <rect x="190" y="332" width="116" height="14" rx="2" fill="#06281e" stroke="#10b981" strokeWidth="0.8" />
        <text x="248" y="341.5" fill="#6ee7b7" fontSize="7.2" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          PLS {kpis.plsFlowM3h.toFixed(0)} m³/h · {kpis.plsCuGl.toFixed(1)} g/L
        </text>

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
        <rect x="196" y="364" width="112" height="14" rx="2" fill="#06281e" stroke="#34d399" strokeWidth="0.8" />
        <text x="252" y="373.5" fill="#6ee7b7" fontSize="7.2" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          P-701 · {sx.plsInflowM3h.toFixed(0)} m³/h
        </text>
      </g>

      {/* S-207: CCD-07 Underflow -> U-600 */}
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
        <rect x="546" y="390" width="96" height="14" rx="2" fill="#271406" stroke="#d97706" strokeWidth="0.8" />
        <text x="594" y="399.5" fill="#fcd34d" fontSize="7.2" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          S-207 · {kpis.tailingsUnderflowFlowM3h.toFixed(0)} m³/h
        </text>
      </g>

      {/* S-303 / S-304: SX <-> EW */}
      <g opacity={streamOpacity('copper')}>
        <AnimatedFlowPath
          d="M 886 112 L 938 112"
          stroke="#22d3ee"
          casingColor="#083344"
          strokeWidth={3}
          dashArray="8 4"
          dashCycle={12}
          duration={liquidDur}
          active={isFlowActive}
          markerEnd="url(#cadArrowCyan)"
        />
        <text x="912" y="105" fill="#67e8f9" fontSize="7.2" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          {sx.advanceElectrolyteCuGl.toFixed(0)} g/L
        </text>

        <AnimatedFlowPath
          d="M 938 148 L 888 148"
          stroke="#94a3b8"
          casingColor="#1e293b"
          strokeWidth={2.2}
          dashArray="6 4"
          dashCycle={10}
          duration={liquidDur}
          active={isFlowActive}
          markerEnd="url(#cadArrowCyan)"
        />
        <text x="912" y="160" fill="#94a3b8" fontSize="7" fontFamily="monospace" textAnchor="middle">
          {sx.spentElectrolyteCuGl.toFixed(0)} g/L
        </text>
      </g>

      {/* S-301 / S-302 / Cobalt Train Connectors */}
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
        <rect x="266" y="424" width="110" height="14" rx="2" fill="#082032" stroke="#0ea5e9" strokeWidth="0.8" />
        <text x="321" y="433.5" fill="#7dd3fc" fontSize="7" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          RAF · {sx.raffinateFlowM3h.toFixed(0)} m³/h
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
        <rect x="492" y="450" width="104" height="14" rx="2" fill="#271406" stroke="#f59e0b" strokeWidth="0.8" />
        <text x="544" y="459.5" fill="#fde68a" fontSize="7" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          BLEED · {ironMn.inflowM3h.toFixed(0)} m³/h
        </text>

        <AnimatedFlowPath d="M 788 270 L 796 270" stroke="#38bdf8" strokeWidth={2.4} dashArray="5 3" dashCycle={8} duration={liquidDur} active={isFlowActive && ironMn.mnClarifierRunning} markerEnd="url(#cadArrowCyan)" />
        <AnimatedFlowPath d="M 900 270 L 908 270" stroke="#818cf8" strokeWidth={2.4} dashArray="5 3" dashCycle={8} duration={liquidDur} active={isFlowActive} markerEnd="url(#cadArrowIndigo)" />
        <AnimatedFlowPath d="M 1016 270 L 1024 270" stroke="#818cf8" strokeWidth={2.4} dashArray="5 3" dashCycle={8} duration={slurryDur} active={isFlowActive} markerEnd="url(#cadArrowIndigo)" />
      </g>

      {/* Terminal Output Pipes */}
      <g opacity={streamOpacity('copper')}>
        <AnimatedFlowPath d="M 1134 128 L 1172 128" stroke="#f59e0b" casingColor="#78350f" strokeWidth={3.4} dashArray="8 4" dashCycle={12} duration={slurryDur} active={isFlowActive && ew.rectifierRunning} markerEnd="url(#cadArrowAmber)" />
      </g>
      <g opacity={streamOpacity('cobalt')}>
        <AnimatedFlowPath d="M 1144 268 L 1172 268" stroke="#818cf8" casingColor="#312e81" strokeWidth={3.4} dashArray="8 4" dashCycle={12} duration={slurryDur} active={isFlowActive} markerEnd="url(#cadArrowIndigo)" />
      </g>
      <g opacity={streamOpacity('water')}>
        <AnimatedFlowPath d="M 922 404 L 1172 404" stroke="#34d399" casingColor="#064e3b" strokeWidth={3} dashArray="10 6" dashCycle={16} duration={slurryDur} active={isFlowActive} markerEnd="url(#cadArrowEmerald)" />
        <text x="1048" y="396" fill="#6ee7b7" fontSize="7.5" fontFamily="monospace" textAnchor="middle">
          {neutralizationSection.tailingsDischargeM3h.toFixed(0)} m³/h · pH {neutralizationSection.currentPh.toFixed(1)}
        </text>
      </g>

      {/* ================================================================= */}
      {/* 2A. UNIT 010/020: OPEN-PIT HOPPER, CONVEYOR, SAG MILL & CYCLONE   */}
      {/* ================================================================= */}
      <g
        onClick={() => onSelectUnit('comminution')}
        opacity={unitOpacity('comminution')}
        className="cursor-pointer transition-opacity duration-200"
      >
        <rect
          x="-548"
          y="74"
          width="164"
          height="196"
          rx="6"
          fill={activeUnit === 'comminution' ? '#17130a' : '#0a101d'}
          stroke={activeUnit === 'comminution' ? '#fbbf24' : '#293548'}
          strokeWidth={activeUnit === 'comminution' ? '2' : '1.1'}
        />
        <text x="-538" y="90" fill="#fbbf24" fontSize="8.2" fontWeight="bold" fontFamily="monospace">U-010/020</text>
        <text x="-392" y="90" fill="#fcd34d" fontSize="8" fontWeight="bold" fontFamily="monospace" textAnchor="end">
          {flot.romSolidsTph.toFixed(0)} t/h
        </text>

        {/* Primary Crusher Dump Hopper with Crushed Rock Pile */}
        <polygon points="-538,108 -500,108 -506,136 -532,136" fill="url(#steelShell)" stroke="#64748b" strokeWidth="1.2" />
        {/* Structural support legs */}
        <line x1="-531" y1="136" x2="-534" y2="152" stroke="#475569" strokeWidth="2" />
        <line x1="-507" y1="136" x2="-504" y2="152" stroke="#475569" strokeWidth="2" />
        {/* Rock pile crest */}
        <path d="M -536 108 L -529 101 L -522 106 L -515 99 L -507 105 L -502 108 Z" fill="url(#orePile)" stroke="#fbbf24" strokeWidth="0.6" />
        <polygon points="-534,112 -504,112 -508,134 -530,134" fill="url(#orePile)" fillOpacity="0.65" />

        {/* Conveyor belt from Crusher to Mill */}
        <line x1="-519" y1="146" x2="-488" y2="162" stroke="#64748b" strokeWidth="4" strokeLinecap="round" />
        <circle cx="-517" cy="146" r="2.2" fill="#94a3b8" />
        <circle cx="-489" cy="162" r="2.2" fill="#94a3b8" />
        <AnimatedFlowPath d="M -519 144 L -488 160" stroke="#fbbf24" strokeWidth={2} dashArray="3 4" dashCycle={7} duration={slurryDur} active={isFlowActive} />

        {/* Rotary SAG / Ball Mill Drum M-101 with Pedestals, Trunnions & Girth Gear */}
        <rect x="-496" y="198" width="56" height="6" fill="#334155" stroke="#475569" strokeWidth="0.8" />
        {/* Trunnion bearings */}
        <rect x="-496" y="166" width="8" height="32" fill="#475569" stroke="#94a3b8" strokeWidth="0.8" />
        <rect x="-448" y="166" width="8" height="32" fill="#475569" stroke="#94a3b8" strokeWidth="0.8" />
        {/* Main Rotating Drum */}
        <rect x="-488" y="152" width="40" height="42" rx="3" fill="url(#steelDrum)" stroke="#f59e0b" strokeWidth="1.3" />
        {/* Conical Feed & Discharge Trunnions */}
        <polygon points="-496,167 -488,158 -488,188 -496,179" fill="#334155" stroke="#64748b" strokeWidth="0.9" />
        <polygon points="-448,158 -440,167 -440,179 -448,188" fill="#334155" stroke="#64748b" strokeWidth="0.9" />
        {/* Girth Gear Ring */}
        <rect x="-473" y="147" width="10" height="52" rx="1.5" fill="#94a3b8" fillOpacity="0.35" stroke="#cbd5e1" strokeWidth="0.9" />
        {/* Animated rotation ribs inside mill */}
        {animOn ? (
          <motion.g
            animate={{ y: [-4, 4, -4] }}
            transition={{ duration: 1.4 / simSpeed, repeat: Infinity, ease: 'linear' }}
          >
            <line x1="-484" y1="163" x2="-475" y2="163" stroke="#fbbf24" strokeWidth="1.2" opacity="0.7" />
            <line x1="-461" y1="181" x2="-452" y2="181" stroke="#fbbf24" strokeWidth="1.2" opacity="0.7" />
          </motion.g>
        ) : (
          <g>
            <line x1="-484" y1="163" x2="-475" y2="163" stroke="#fbbf24" strokeWidth="1.2" opacity="0.5" />
            <line x1="-461" y1="181" x2="-452" y2="181" stroke="#fbbf24" strokeWidth="1.2" opacity="0.5" />
          </g>
        )}
        <text x="-468" y="216" fill="#fcd34d" fontSize="7.4" fontWeight="bold" fontFamily="monospace" textAnchor="middle">M-101</text>

        {/* Hydrocyclone Cluster CY-101 */}
        <AnimatedFlowPath d="M -440 173 L -428 173 L -428 124 L -419 124" stroke="#f59e0b" strokeWidth={1.6} dashArray="5 3" dashCycle={8} duration={slurryDur} active={isFlowActive} />
        {/* Vortex finder pipe */}
        <rect x="-415" y="106" width="8" height="10" fill="#083344" stroke="#22d3ee" strokeWidth="1" />
        {/* Cylindrical feed chamber + apex cone */}
        <rect x="-420" y="116" width="18" height="14" fill="url(#steelShell)" stroke="#22d3ee" strokeWidth="1.2" />
        <polygon points="-420,130 -402,130 -408,158 -414,158" fill="#083344" stroke="#22d3ee" strokeWidth="1.2" />
        {/* Underflow return */}
        <AnimatedFlowPath d="M -411 158 L -411 178 L -440 178" stroke="#94a3b8" strokeWidth={1.3} dashArray="4 3" dashCycle={7} duration={slurryDur * 1.15} active={isFlowActive} />
        {/* Overflow to U-050 */}
        <AnimatedFlowPath d="M -407 109 L -392 109 L -392 146 L -384 146" stroke="#22d3ee" strokeWidth={1.8} dashArray="5 3" dashCycle={8} duration={slurryDur} active={isFlowActive} />
        <text x="-411" y="101" fill="#67e8f9" fontSize="6.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">CY-101</text>

        {/* Single compact telemetry strip */}
        <rect x="-538" y="232" width="144" height="28" rx="3" fill="#060b14" stroke="#1e293b" strokeWidth="1" />
        <text x="-466" y="249" fill="#fcd34d" fontSize="8" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          {flot.romGradeCuPct.toFixed(2)}% Cu · {flot.romGradeCoPct.toFixed(2)}% Co · P80 {leaching.p80Microns}µm
        </text>
      </g>

      {/* ================================================================= */}
      {/* 2B. UNIT 050: FLOTATION CELLS WITH IMPELLERS & RISING FROTH       */}
      {/* ================================================================= */}
      <g
        onClick={() => onSelectUnit('flotation')}
        opacity={unitOpacity('flotation')}
        className="cursor-pointer transition-opacity duration-200"
      >
        <rect
          x="-364"
          y="74"
          width="186"
          height="196"
          rx="6"
          fill={activeUnit === 'flotation' ? '#091f23' : '#0a101d'}
          stroke={activeUnit === 'flotation' ? '#2dd4bf' : '#293548'}
          strokeWidth={activeUnit === 'flotation' ? '2' : '1.1'}
        />
        <text x="-354" y="90" fill="#2dd4bf" fontSize="8.2" fontWeight="bold" fontFamily="monospace">U-050 · FLOT</text>
        <text x="-186" y="90" fill={flot.flotationEnabled ? '#5eead4' : '#fbbf24'} fontSize="8" fontWeight="bold" fontFamily="monospace" textAnchor="end">
          {flot.flotationEnabled ? `${flot.concentrateTph.toFixed(0)} t/h` : 'BYPASS'}
        </text>

        {/* Overflow Concentrate Launder Trough */}
        <rect x="-314" y="123" width="130" height="6" rx="1" fill="#0f766e" fillOpacity="0.45" stroke="#2dd4bf" strokeWidth="0.9" />

        {/* 4 Industrial Agitated Flotation Cells */}
        {[
          { tag: 'TK-50', x: -354, stroke: '#38bdf8', val: `pH ${flot.currentPulpPh.toFixed(1)}`, bubbles: false },
          { tag: 'FL-51', x: -310, stroke: '#2dd4bf', val: `${flot.rougherCuRecPct.toFixed(0)}%`, bubbles: true },
          { tag: 'FL-52', x: -266, stroke: '#22d3ee', val: `${flot.scavengerCuRecPct.toFixed(0)}%`, bubbles: true },
          { tag: 'FL-53', x: -222, stroke: '#10b981', val: `${flot.cleanerCuRecPct.toFixed(0)}%`, bubbles: true },
        ].map((cell, idx) => (
          <g key={cell.tag}>
            {/* Top Drive Motor + Bearing Housing */}
            <rect x={cell.x + 13} y="102" width="12" height="8" rx="1.5" fill="#475569" stroke="#94a3b8" strokeWidth="0.8" />
            <rect x={cell.x + 15} y="110" width="8" height="4" fill="#334155" />
            {/* Flotation Cell Tank with Tapered Hopper */}
            <polygon
              points={`${cell.x},114 ${cell.x + 38},114 ${cell.x + 38},168 ${cell.x + 32},184 ${cell.x + 6},184 ${cell.x},168`}
              fill="url(#vesselBody)"
              stroke={cell.stroke}
              strokeWidth="1.2"
            />
            {/* Froth Layer + Pulp */}
            <rect x={cell.x + 2} y="118" width="34" height="14" fill="#2dd4bf" fillOpacity="0.34" />
            <polygon
              points={`${cell.x + 2},132 ${cell.x + 36},132 ${cell.x + 36},167 ${cell.x + 31},182 ${cell.x + 7},182 ${cell.x + 2},167`}
              fill="#0ea5e9"
              fillOpacity="0.22"
            />
            {/* Impeller Shaft & Rotor Stator */}
            <line x1={cell.x + 19} y1="114" x2={cell.x + 19} y2="170" stroke="#cbd5e1" strokeWidth="1.2" />
            <rect x={cell.x + 10} y="166" width="18" height="5" rx="1" fill="#64748b" stroke="#e2e8f0" strokeWidth="0.6" />
            {/* Animated Air Bubbles Rising into Froth */}
            {cell.bubbles && animOn && flot.flotationEnabled && [0, 1, 2].map(b => (
              <motion.circle
                key={b}
                cx={cell.x + 9 + b * 10}
                r={1.4}
                fill="#99f6e4"
                initial={{ cy: 164, opacity: 0.2 }}
                animate={{ cy: [164, 122], opacity: [0.2, 0.9, 0.2] }}
                transition={{ duration: (0.9 + b * 0.2) / simSpeed, repeat: Infinity, ease: 'easeOut', delay: b * 0.22 }}
              />
            ))}
            <text x={cell.x + 19} y="152" fill="#e2e8f0" fontSize="6.4" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
              {cell.tag}
            </text>
            <text x={cell.x + 19} y="195" fill="#5eead4" fontSize="6.8" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
              {cell.val}
            </text>
            {idx < 3 && (
              <AnimatedFlowPath
                d={`M ${cell.x + 38} 150 L ${cell.x + 44} 150`}
                stroke="#2dd4bf"
                strokeWidth={1.5}
                dashArray="4 2"
                dashCycle={6}
                duration={slurryDur}
                active={isFlowActive && flot.flotationEnabled}
              />
            )}
          </g>
        ))}

        {/* Tailings down */}
        <AnimatedFlowPath d="M -247 184 L -247 222" stroke="#94a3b8" strokeWidth={1.6} dashArray="5 3" dashCycle={8} duration={slurryDur} active={isFlowActive && flot.flotationEnabled} markerEnd="url(#cadArrowAmber)" />
        <text x="-238" y="214" fill="#94a3b8" fontSize="6.8" fontFamily="monospace">{flot.flotationTailingsTph.toFixed(0)} t/h</text>

        <rect x="-354" y="232" width="166" height="28" rx="3" fill="#060b14" stroke="#1e293b" strokeWidth="1" />
        <text x="-271" y="249" fill="#5eead4" fontSize="8" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          Cu {flot.flotationCuRecoveryPct.toFixed(1)}% · Co {flot.flotationCoRecoveryPct.toFixed(1)}% · {flot.concentrateGradeCuPct.toFixed(1)}% Cu
        </text>
      </g>

      {/* ================================================================= */}
      {/* 2C. UNIT 080: THICKENER EP-080 & HYDRAULIC FILTER PRESS FP-081    */}
      {/* ================================================================= */}
      <g
        onClick={() => onSelectUnit('filtration')}
        opacity={unitOpacity('filtration')}
        className="cursor-pointer transition-opacity duration-200"
      >
        <rect
          x="-156"
          y="74"
          width="166"
          height="196"
          rx="6"
          fill={activeUnit === 'filtration' ? '#0b1b2c' : '#0a101d'}
          stroke={activeUnit === 'filtration' ? '#38bdf8' : '#293548'}
          strokeWidth={activeUnit === 'filtration' ? '2' : '1.1'}
        />
        <text x="-146" y="90" fill="#38bdf8" fontSize="8.2" fontWeight="bold" fontFamily="monospace">U-080 · FILT</text>
        <text x="2" y="90" fill={filt.filtrationEnabled ? '#7dd3fc' : '#fbbf24'} fontSize="8" fontWeight="bold" fontFamily="monospace" textAnchor="end">
          {filt.filtrationEnabled ? `${filt.cakeSolidsPct.toFixed(0)}% S` : 'BYPASS'}
        </text>

        {/* Bridge Thickener EP-080 */}
        <line x1="-148" y1="120" x2="-92" y2="120" stroke="#64748b" strokeWidth="2.2" />
        <rect x="-125" y="112" width="10" height="8" rx="1" fill="#475569" stroke="#94a3b8" strokeWidth="0.8" />
        <polygon points="-146,122 -94,122 -94,148 -120,170 -146,148" fill="url(#vesselBody)" stroke="#38bdf8" strokeWidth="1.2" />
        <polygon points="-144,128 -96,128 -96,147 -120,167 -144,147" fill="#0ea5e9" fillOpacity="0.28" />
        <polygon points="-138,148 -102,148 -120,168" fill="#b45309" fillOpacity="0.72" />
        <line x1="-120" y1="120" x2="-120" y2="162" stroke="#cbd5e1" strokeWidth="1.1" />
        {/* Rake blades */}
        <line x1="-134" y1="154" x2="-106" y2="154" stroke="#fcd34d" strokeWidth="1.3" />
        <text x="-120" y="183" fill="#7dd3fc" fontSize="7" fontWeight="bold" fontFamily="monospace" textAnchor="middle">EP-080</text>

        <AnimatedFlowPath d="M -94 142 L -74 142" stroke="#f59e0b" strokeWidth={2} dashArray="5 3" dashCycle={8} duration={slurryDur} active={isFlowActive && filt.filtrationEnabled} markerEnd="url(#cadArrowAmber)" />

        {/* Hydraulic Filter Press FP-081 (Frame, Hydraulic Piston, Tie Bars, Filter Plates) */}
        <rect x="-74" y="116" width="5" height="54" fill="#475569" stroke="#94a3b8" strokeWidth="0.9" />
        <rect x="-8" y="116" width="6" height="54" fill="#475569" stroke="#94a3b8" strokeWidth="0.9" />
        {/* Top & Bottom Tie Rods */}
        <line x1="-74" y1="121" x2="-2" y2="121" stroke="#94a3b8" strokeWidth="2" />
        <line x1="-74" y1="164" x2="-2" y2="164" stroke="#94a3b8" strokeWidth="2" />
        {/* Hydraulic Ram Cylinder */}
        <rect x="-69" y="135" width="12" height="14" rx="1" fill="#334155" stroke="#cbd5e1" strokeWidth="0.8" />
        <line x1="-57" y1="142" x2="-50" y2="142" stroke="#e2e8f0" strokeWidth="2.5" />
        {/* 5 Filter Plates with Concentrate Cakes */}
        {[0, 1, 2, 3, 4].map(pl => (
          <g key={pl}>
            <rect x={-50 + pl * 8.5} y="124" width="3" height="38" fill="#64748b" />
            <rect x={-47 + pl * 8.5} y="126" width="4.5" height="34" rx="0.8" fill="url(#copperSheen)" />
          </g>
        ))}
        {/* Cake Drop Hopper under Press */}
        <polygon points="-52,170 -8,170 -16,184 -44,184" fill="url(#steelShell)" stroke="#fbbf24" strokeWidth="1" />
        <text x="-38" y="110" fill="#fcd34d" fontSize="7" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          FP-081 · {filt.filterPressureBar.toFixed(1)} bar
        </text>

        {/* Filtrate Recycle Line */}
        <AnimatedFlowPath d="M -120 170 L -120 202 L -206 202 L -206 184" stroke="#22d3ee" strokeWidth={1.6} dashArray="6 4" dashCycle={10} duration={washDur} active={isFlowActive && filt.filtrationEnabled} markerEnd="url(#cadArrowCyan)" />
        <text x="-60" y="199" fill="#67e8f9" fontSize="6.8" fontFamily="monospace">
          {filt.filtrateRecoveredM3h.toFixed(0)} m³/h
        </text>

        <rect x="-146" y="232" width="146" height="28" rx="3" fill="#060b14" stroke="#1e293b" strokeWidth="1" />
        <text x="-73" y="249" fill="#7dd3fc" fontSize="7.6" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          {filt.cakeToLeachTph.toFixed(0)} t/h → U-100 · {filt.cakeToFlotSxTph.toFixed(1)} t/h → 300F
        </text>
      </g>

      {/* ================================================================= */}
      {/* 3. UNIT 100: 4 BAFFLED AGITATED LEACH REACTORS (LT-101..LT-104)   */}
      {/* ================================================================= */}
      <g
        onClick={() => onSelectUnit('leaching')}
        opacity={unitOpacity('leaching')}
        className="cursor-pointer transition-opacity duration-200"
      >
        <rect
          x="34"
          y="74"
          width="314"
          height="196"
          rx="6"
          fill={activeUnit === 'leaching' ? '#131d31' : '#0a101d'}
          stroke={activeUnit === 'leaching' ? '#f59e0b' : '#293548'}
          strokeWidth={activeUnit === 'leaching' ? '2' : '1.1'}
        />
        <text x="46" y="90" fill="#f59e0b" fontSize="8.5" fontWeight="bold" fontFamily="monospace">
          U-100 · {isFr ? 'LIXIV' : 'LEACH'} ×4
        </text>
        <text x="336" y="90" fill="#fcd34d" fontSize="8" fontWeight="bold" fontFamily="monospace" textAnchor="end">
          {inputs.feedSolidsTph.toFixed(0)} t/h · {leaching.leachTemperatureC.toFixed(0)}°C
        </text>

        <AnimatedFlowPath d="M 34 156 L 52 156" stroke="#f59e0b" strokeWidth={2.5} dashArray="5 3" dashCycle={8} duration={slurryDur} active={isFlowActive} markerEnd="url(#cadArrowAmber)" />
        <AnimatedFlowPath d="M 318 178 L 348 178" stroke="#f59e0b" strokeWidth={2.6} dashArray="6 3" dashCycle={9} duration={slurryDur} active={isFlowActive} />

        {/* Overhead H2SO4 Acid Header */}
        <AnimatedFlowPath d="M 74 104 L 302 104" stroke="#38bdf8" strokeWidth={1.7} dashArray="6 4" dashCycle={10} duration={washDur * 1.1} active={isFlowActive} />
        <text x="190" y="100" fill="#7dd3fc" fontSize="6.8" fontFamily="monospace" textAnchor="middle">
          H₂SO₄ {(leaching.acidConsumptionKgH / 1000).toFixed(2)} t/h
        </text>

        {/* 4 Detailed Cutaway Stirred Reactors */}
        {[0, 1, 2, 3].map(idx => {
          const tx = 52 + idx * 72;
          const tData = leachTanks[idx];
          const lvl = tData ? tData.tankLevelPct : 80;
          const liqH = Math.max(20, (lvl / 100) * 56);
          const agitOn = tData ? tData.agitatorRunning : true;
          return (
            <g key={`u100-lt-${idx}`}>
              <AnimatedFlowPath d={`M ${tx + 36} 104 L ${tx + 36} 124`} stroke="#38bdf8" strokeWidth={1.2} dashArray="4 2" dashCycle={6} duration={washDur * 1.2} active={isFlowActive} />
              {/* Tank legs */}
              <line x1={tx + 6} y1="192" x2={tx + 6} y2="198" stroke="#475569" strokeWidth="2.5" />
              <line x1={tx + 44} y1="192" x2={tx + 44} y2="198" stroke="#475569" strokeWidth="2.5" />
              {/* Tank Cylinder + Dished Dome */}
              <path
                d={`M ${tx} 126 Q ${tx + 25} 118 ${tx + 50} 126 L ${tx + 50} 192 L ${tx} 192 Z`}
                fill="url(#vesselBody)"
                stroke={agitOn ? '#f59e0b' : '#ef4444'}
                strokeWidth="1.4"
              />
              {/* Slurry Level */}
              <rect x={tx + 1.5} y={190 - liqH} width="47" height={liqH} rx="1.5" fill="url(#leachSlurry)" />
              {/* Internal Wall Baffles */}
              <line x1={tx + 5} y1="130" x2={tx + 5} y2="188" stroke="#64748b" strokeWidth="1.2" />
              <line x1={tx + 45} y1="130" x2={tx + 45} y2="188" stroke="#64748b" strokeWidth="1.2" />
              {/* Electric Gearbox Motor */}
              <rect x={tx + 19} y="111" width="12" height="8" rx="1.5" fill="#475569" stroke={agitOn ? '#10b981' : '#ef4444'} strokeWidth="0.9" />
              <rect x={tx + 21} y="119" width="8" height="4" fill="#334155" />
              {/* Shaft + Dual Hydrofoil Impellers */}
              <line x1={tx + 25} y1="123" x2={tx + 25} y2="184" stroke="#cbd5e1" strokeWidth="1.4" />
              {animOn && agitOn ? (
                <motion.g
                  animate={{ scaleX: [1, 0.35, 1] }}
                  style={{ originX: `${tx + 25}px`, originY: '165px' }}
                  transition={{ duration: 0.7 / simSpeed, repeat: Infinity, ease: 'easeInOut' }}
                >
                  <line x1={tx + 13} y1="156" x2={tx + 37} y2="156" stroke="#fde68a" strokeWidth="1.8" />
                  <line x1={tx + 11} y1="178" x2={tx + 39} y2="178" stroke="#fde68a" strokeWidth="2.1" />
                </motion.g>
              ) : (
                <g>
                  <line x1={tx + 13} y1="156" x2={tx + 37} y2="156" stroke="#fde68a" strokeWidth="1.8" />
                  <line x1={tx + 11} y1="178" x2={tx + 39} y2="178" stroke="#fde68a" strokeWidth="2.1" />
                </g>
              )}
              {/* Acid Reaction Micro-Bubbles */}
              {animOn && [0, 1].map(b => (
                <motion.circle
                  key={b}
                  cx={tx + 16 + b * 18}
                  r={1.2}
                  fill="#fde68a"
                  initial={{ cy: 184, opacity: 0 }}
                  animate={{ cy: [184, 138], opacity: [0, 0.85, 0] }}
                  transition={{ duration: 1.3 / simSpeed, repeat: Infinity, delay: idx * 0.2 + b * 0.45 }}
                />
              ))}

              <text x={tx + 25} y="209" fill="#fcd34d" fontSize="7.4" fontWeight="bold" fontFamily="monospace" textAnchor="middle">LT-10{idx + 1}</text>
              <text x={tx + 25} y="219" fill="#cbd5e1" fontSize="6.7" fontFamily="monospace" textAnchor="middle">
                pH {(tData?.currentPh ?? 1.4 + idx * 0.2).toFixed(1)}
              </text>
              {idx < 3 && (
                <AnimatedFlowPath d={`M ${tx + 50} 158 L ${tx + 72} 158`} stroke="#f59e0b" strokeWidth={2} dashArray="5 3" dashCycle={8} duration={slurryDur} active={isFlowActive} markerEnd="url(#cadArrowAmber)" />
              )}
            </g>
          );
        })}

        <rect x="46" y="232" width="290" height="28" rx="3" fill="#060b14" stroke="#1e293b" strokeWidth="1" />
        <text x="191" y="249" fill="#34d399" fontSize="8.2" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          Cu {leaching.leachCuExtractionPct.toFixed(1)}% · Co {leaching.leachCoExtractionPct.toFixed(1)}% · {leaching.orpMv} mV
        </text>
      </g>

      {/* ================================================================= */}
      {/* 4. UNIT 200: 7-STAGE INDUSTRIAL CCD THICKENER CASCADE             */}
      {/* ================================================================= */}
      <g
        onClick={() => onSelectUnit('ccd')}
        opacity={unitOpacity('ccd')}
        className="cursor-pointer transition-opacity duration-200"
      >
        <rect
          x="376"
          y="74"
          width="260"
          height="218"
          rx="6"
          fill={activeUnit === 'ccd' ? '#0f1c2f' : '#0a101d'}
          stroke={activeUnit === 'ccd' ? '#22d3ee' : '#293548'}
          strokeWidth={activeUnit === 'ccd' ? '2' : '1.1'}
        />
        <text x="388" y="90" fill="#22d3ee" fontSize="8.5" fontWeight="bold" fontFamily="monospace">U-200 · CCD ×7</text>
        <text x="624" y="90" fill="#67e8f9" fontSize="8" fontWeight="bold" fontFamily="monospace" textAnchor="end">
          W/Lu {kpis.washRatio.toFixed(2)}
        </text>

        {/* Counter-Current Overflow Direction Arrow (7 -> 1) */}
        <AnimatedFlowPath d="M 612 126 L 398 126" stroke="#34d399" casingColor="#064e3b" strokeWidth={2.2} dashArray="8 5" dashCycle={13} duration={liquidDur} active={isFlowActive} markerEnd="url(#cadArrowEmerald)" />
        {animOn && (
          <motion.circle cy={126} r={2.6} fill="#6ee7b7" initial={{ cx: 612, opacity: 0 }} animate={{ cx: [612, 398], opacity: [0, 1, 1, 0] }} transition={{ duration: liquidDur * 1.8, repeat: Infinity, ease: 'linear' }} />
        )}
        <text x="506" y="119" fill="#6ee7b7" fontSize="6.8" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          ← {isFr ? 'LIQUIDE 7→1 (PLS)' : 'LIQUOR 7→1 (PLS)'}
        </text>

        {/* 7 High-Rate Industrial Thickeners + Animated Centrifugal Pumps & Valves */}
        {decanters.map((d, idx) => {
          const dx = 390 + idx * 34;
          const color = ccdColors[idx] || '#38bdf8';
          const valveOpen = d.underflowValveOpen !== false;
          const transferActive = d.underflowPumpRunning && valveOpen;
          return (
            <g key={d.id}>
              {/* Steel Bridge Truss & Center Drive Head */}
              <line x1={dx - 2} y1="142" x2={dx + 30} y2="142" stroke="#64748b" strokeWidth="1.8" />
              <rect x={dx + 10} y="135" width="8" height="7" rx="1" fill="#475569" stroke="#94a3b8" strokeWidth="0.7" />
              {/* Center Feedwell Cylinder */}
              <rect x={dx + 10} y="143" width="8" height="10" fill="#1e293b" stroke="#94a3b8" strokeWidth="0.6" />
              {/* Thickener Tank & Steep Cone */}
              <polygon
                points={`${dx},144 ${dx + 28},144 ${dx + 28},173 ${dx + 14},191 ${dx},173`}
                fill="url(#vesselBody)"
                stroke={transferActive ? '#475569' : '#ef4444'}
                strokeWidth="1.1"
              />
              {/* Peripheral Overflow Launder Lip */}
              <rect x={dx - 1.5} y="144" width="31" height="3.5" rx="0.8" fill={color} fillOpacity="0.55" />
              {/* Liquor Gradient */}
              <polygon points={`${dx + 1.5},148 ${dx + 26.5},148 ${dx + 26.5},172 ${dx + 14},189 ${dx + 1.5},172`} fill={color} fillOpacity="0.42" />
              {/* Thickened Mud Bed */}
              <polygon points={`${dx + 3.5},174 ${dx + 24.5},174 ${dx + 14},189`} fill="#b45309" fillOpacity="0.82" />
              {/* Vertical Rake Shaft + Sweeping Rake Arm */}
              <line x1={dx + 14} y1="142" x2={dx + 14} y2="185" stroke="#cbd5e1" strokeWidth="0.9" />
              <line x1={dx + 6} y1="178" x2={dx + 22} y2="184" stroke="#fcd34d" strokeWidth="1.2" />

              {idx < 6 && (
                <AnimatedFlowPath
                  d={`M ${dx + 18} 197 L ${dx + 44} 197`}
                  stroke={transferActive ? '#f59e0b' : '#ef4444'}
                  strokeWidth={1.5}
                  dashArray="3 2"
                  dashCycle={5}
                  duration={slurryDur}
                  active={isFlowActive && transferActive}
                />
              )}

              {/* Animated Centrifugal Underflow Pump */}
              <SlurryPumpSvg
                cx={dx + 14}
                cy={197}
                running={d.underflowPumpRunning}
                speedPct={d.underflowPumpSpeedPct}
                simRunning={isFlowActive}
                scale={0.36}
                showLabel={false}
              />

              {/* Animated Inter-Stage Slurry Isolation Valve */}
              {idx < 6 && (
                <SlurryValveSvg
                  cx={dx + 31}
                  cy={197}
                  open={valveOpen}
                  blockedAlert={d.underflowPumpRunning && !valveOpen}
                  simRunning={isFlowActive && transferActive}
                  scale={0.42}
                  showTag={false}
                />
              )}

              <text x={dx + 14} y="210" fill="#e2e8f0" fontSize="6.8" fontWeight="bold" fontFamily="monospace" textAnchor="middle">C{d.stageNumber}</text>
              <text x={dx + 14} y="219" fill="#67e8f9" fontSize="6.4" fontFamily="monospace" textAnchor="middle">{d.cuConcentrationGl.toFixed(1)}</text>
            </g>
          );
        })}

        {/* Forward Solids Direction (1 -> 7) */}
        <AnimatedFlowPath d="M 396 230 L 612 230" stroke="#f59e0b" casingColor="#78350f" strokeWidth={2.1} dashArray="8 5" dashCycle={13} duration={slurryDur} active={isFlowActive} markerEnd="url(#cadArrowAmber)" />
        {animOn && (
          <motion.circle cy={230} r={2.6} fill="#fbbf24" initial={{ cx: 396, opacity: 0 }} animate={{ cx: [396, 612], opacity: [0, 1, 1, 0] }} transition={{ duration: slurryDur * 1.9, repeat: Infinity, ease: 'linear' }} />
        )}
        <text x="505" y="241" fill="#fcd34d" fontSize="6.8" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          {isFr ? 'SOLIDE 1→7' : 'SOLIDS 1→7'} · {inputs.washWaterFlowM3h.toFixed(0)} m³/h →
        </text>

        <rect x="388" y="252" width="236" height="30" rx="3" fill="#060b14" stroke="#1e293b" strokeWidth="1" />
        <text x="506" y="271" fill="#34d399" fontSize="8.2" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          Cu {kpis.cuRecoveryPct.toFixed(2)}% · Co {kpis.coRecoveryPct.toFixed(2)}%
        </text>
      </g>

      {/* ================================================================= */}
      {/* 5. UNIT 300 & 300F: MIXER-SETTLERS WITH COALESCER BAFFLES         */}
      {/* ================================================================= */}
      <g
        onClick={() => onSelectUnit('sx')}
        opacity={unitOpacity('sx')}
        className="cursor-pointer transition-opacity duration-200"
      >
        <rect
          x="668"
          y="74"
          width="218"
          height="122"
          rx="6"
          fill={activeUnit === 'sx' ? '#0d2022' : '#0a101d'}
          stroke={activeUnit === 'sx' ? '#34d399' : '#293548'}
          strokeWidth={activeUnit === 'sx' ? '2' : '1.1'}
        />
        <text x="680" y="90" fill="#34d399" fontSize="8.3" fontWeight="bold" fontFamily="monospace">U-300/300F · SX</text>
        <text x="876" y="90" fill="#6ee7b7" fontSize="7.6" fontWeight="bold" fontFamily="monospace" textAnchor="end">
          LIX {sx.extractantVolPct.toFixed(0)}%
        </text>

        {[
          { label: 'E1/2', x: 678, stroke: '#34d399' },
          { label: 'W1', x: 726, stroke: '#fbbf24' },
          { label: 'S1/2', x: 774, stroke: '#22d3ee' },
          { label: '300F', x: 824, stroke: '#2dd4bf' },
        ].map((ms, idx) => (
          <g key={ms.label}>
            {/* Mixer Drive Motor & Pump-Mix Tank */}
            <rect x={ms.x + 2} y="98" width="8" height="5" rx="1" fill="#475569" stroke="#94a3b8" strokeWidth="0.7" />
            <rect x={ms.x} y="103" width="12" height="45" rx="1.5" fill="url(#steelShell)" stroke={ms.stroke} strokeWidth="1" />
            <line x1={ms.x + 6} y1="103" x2={ms.x + 6} y2="142" stroke="#cbd5e1" strokeWidth="1" />
            <line x1={ms.x + 2} y1="139" x2={ms.x + 10} y2="139" stroke="#fde68a" strokeWidth="1.4" />
            {/* Horizontal Settler Trough with Coalescer Picket Fence */}
            <rect x={ms.x + 12} y="105" width="32" height="43" rx="1.5" fill="url(#vesselBody)" stroke={ms.stroke} strokeWidth="1.1" />
            <rect x={ms.x + 13} y="110" width="30" height="14" fill="#f59e0b" fillOpacity="0.48" />
            <rect x={ms.x + 13} y="124" width="30" height="23" fill={idx === 2 ? '#06b6d4' : idx === 3 ? '#14b8a6' : '#10b981'} fillOpacity="0.38" />
            {/* Coalescer Picket Baffles */}
            <line x1={ms.x + 20} y1="108" x2={ms.x + 20} y2="145" stroke="#64748b" strokeWidth="1" strokeDasharray="2 2" />
            <line x1={ms.x + 37} y1="108" x2={ms.x + 37} y2="145" stroke="#64748b" strokeWidth="0.8" />
            <text x={ms.x + 28} y="132" fill="#ffffff" fontSize="6.6" fontWeight="bold" fontFamily="monospace" textAnchor="middle">{ms.label}</text>
          </g>
        ))}

        {/* Organic Recycle Loop */}
        <AnimatedFlowPath d="M 706 104 L 706 96 L 800 96 L 800 104" stroke="#f59e0b" strokeWidth={1.4} dashArray="6 4" dashCycle={10} duration={liquidDur} active={isFlowActive} />
        <AnimatedFlowPath d="M 800 148 L 800 156 L 752 156 L 752 148" stroke="#f59e0b" strokeWidth={1.2} dashArray="5 3" dashCycle={8} duration={liquidDur} active={isFlowActive} />

        <text x="777" y="180" fill="#5eead4" fontSize="7.8" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          Ext {sx.extractionEfficiencyPct.toFixed(1)}% · {(sx.totalCuTransferredTph ?? sx.cuTransferredTph + flotSx.cuTransferredTph).toFixed(2)} t/h Cu
        </text>
      </g>

      {/* ================================================================= */}
      {/* 6. UNIT 400: RECTIFIER TR-401, BUSBARS, CRANE & EW TANKHOUSE      */}
      {/* ================================================================= */}
      <g
        onClick={() => onSelectUnit('ew')}
        opacity={unitOpacity('ew')}
        className="cursor-pointer transition-opacity duration-200"
      >
        <rect
          x="938"
          y="74"
          width="196"
          height="122"
          rx="6"
          fill={activeUnit === 'ew' ? '#21190d' : '#0a101d'}
          stroke={activeUnit === 'ew' ? '#f59e0b' : '#293548'}
          strokeWidth={activeUnit === 'ew' ? '2' : '1.1'}
        />
        <text x="950" y="90" fill="#fcd34d" fontSize="8.5" fontWeight="bold" fontFamily="monospace">U-400 · EW</text>
        <text x="1124" y="90" fill={ew.rectifierRunning ? '#34d399' : '#f87171'} fontSize="8" fontWeight="bold" fontFamily="monospace" textAnchor="end">
          {ew.rectifierRunning ? `${ew.rectifierPowerMw.toFixed(1)} MW` : 'TRIP'}
        </text>

        {/* Transformer-Rectifier TR-401 with HV Bushings & Radiator Cooling Fins */}
        <rect x="954" y="100" width="4" height="7" fill="#94a3b8" />
        <rect x="966" y="100" width="4" height="7" fill="#94a3b8" />
        <rect x="978" y="100" width="4" height="7" fill="#94a3b8" />
        <rect x="948" y="107" width="42" height="48" rx="3" fill="url(#steelShell)" stroke={ew.rectifierRunning ? '#10b981' : '#ef4444'} strokeWidth="1.3" />
        {[0, 1, 2, 3, 4].map(f => (
          <line key={f} x1={953 + f * 7.5} y1="111" x2={953 + f * 7.5} y2="122" stroke="#64748b" strokeWidth="1.6" />
        ))}
        <text x="969" y="142" fill="#e2e8f0" fontSize="6.8" fontWeight="bold" fontFamily="monospace" textAnchor="middle">TR-401</text>

        {/* Heavy Copper DC Busbars */}
        <line x1="990" y1="118" x2="1010" y2="118" stroke="#ef4444" strokeWidth="2.8" />
        <line x1="990" y1="142" x2="1010" y2="142" stroke="#f59e0b" strokeWidth="2.8" />

        {/* Overhead Cathode Harvesting Crane */}
        <line x1="1008" y1="98" x2="1126" y2="98" stroke="#475569" strokeWidth="2" />
        <rect x="1062" y="95" width="14" height="6" rx="1" fill="#f59e0b" />
        <line x1="1069" y1="101" x2="1069" y2="112" stroke="#cbd5e1" strokeWidth="1" />

        {/* Electrolytic Cell Tankhouse with Cathodes & Anodes */}
        <rect x="1010" y="112" width="114" height="46" rx="2.5" fill="url(#vesselBody)" stroke="#475569" strokeWidth="1.2" />
        <rect x="1012" y="120" width="110" height="36" fill="url(#electrolyteBath)" />
        {[0, 1, 2, 3, 4].map(c => (
          <g key={c}>
            <rect x={1018 + c * 20} y="117" width="4" height="34" fill="#64748b" />
            <rect x={1026 + c * 20} y="117" width="6.5" height="34" fill="url(#copperSheen)" stroke="#fde68a" strokeWidth="0.4" />
          </g>
        ))}

        <text x="1036" y="180" fill="#fcd34d" fontSize="8" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          {ew.activeCellsCount} Cell. · {ew.currentDensityAm2} A/m² · {ew.cathodeCuProductionTpd.toFixed(1)} t/j
        </text>
      </g>

      {/* ================================================================= */}
      {/* 6B. UNIT 450: SPARGED AERATION Fe/Mn CLARIFIERS                   */}
      {/* ================================================================= */}
      <g
        onClick={() => onSelectUnit('ironMnRemoval')}
        opacity={unitOpacity('ironMnRemoval')}
        className="cursor-pointer transition-opacity duration-200"
      >
        <rect
          x="664"
          y="214"
          width="124"
          height="112"
          rx="6"
          fill={activeUnit === 'ironMnRemoval' ? '#1c160b' : '#0a101d'}
          stroke={activeUnit === 'ironMnRemoval' ? '#f59e0b' : '#293548'}
          strokeWidth={activeUnit === 'ironMnRemoval' ? '2' : '1.1'}
        />
        <text x="671" y="229" fill="#fbbf24" fontSize="7.8" fontWeight="bold" fontFamily="monospace">U-450 · Fe/Mn</text>
        <text x="781" y="229" fill="#67e8f9" fontSize="7" fontWeight="bold" fontFamily="monospace" textAnchor="end">{ironMn.inflowM3h.toFixed(0)}m³/h</text>

        {/* CL-451 & CL-452 Sparged Clarifiers */}
        {[
          { id: '451', x: 672, ok: ironMn.feClarifierRunning, ph: ironMn.deironingCurrentPh, color: '#f59e0b' },
          { id: '452', x: 732, ok: ironMn.mnClarifierRunning, ph: ironMn.demanganizationCurrentPh, color: '#22d3ee' },
        ].map((cl, idx) => (
          <g key={cl.id}>
            <rect x={cl.x + 19} y="236" width="10" height="6" rx="1" fill="#475569" />
            <polygon
              points={`${cl.x},242 ${cl.x + 48},242 ${cl.x + 48},276 ${cl.x + 24},293 ${cl.x},276`}
              fill="url(#vesselBody)"
              stroke={cl.ok ? cl.color : '#ef4444'}
              strokeWidth="1.2"
            />
            <polygon points={`${cl.x + 1.5},252 ${cl.x + 46.5},252 ${cl.x + 46.5},275 ${cl.x + 24},291 ${cl.x + 1.5},275`} fill={cl.color} fillOpacity="0.22" />
            <line x1={cl.x + 24} y1="242" x2={cl.x + 24} y2="285" stroke="#94a3b8" strokeWidth="1" />
            {/* Sparger bubbles */}
            {animOn && cl.ok && [0, 1].map(b => (
              <motion.circle
                key={b}
                cx={cl.x + 14 + b * 20}
                r={1.1}
                fill="#e2e8f0"
                initial={{ cy: 282, opacity: 0 }}
                animate={{ cy: [282, 250], opacity: [0, 0.8, 0] }}
                transition={{ duration: 1.1 / simSpeed, repeat: Infinity, delay: b * 0.4 }}
              />
            ))}
            <text x={cl.x + 24} y="269" fill="#ffffff" fontSize="6.6" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
              pH {cl.ph.toFixed(1)}
            </text>
            {idx === 0 && (
              <AnimatedFlowPath d="M 720 262 L 732 262" stroke="#22d3ee" strokeWidth={1.6} dashArray="4 2" dashCycle={6} duration={liquidDur} active={isFlowActive && cl.ok} markerEnd="url(#cadArrowCyan)" />
            )}
          </g>
        ))}
        <text x="726" y="314" fill="#e2e8f0" fontSize="7" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          Fe -{ironMn.feRemovalPct.toFixed(0)}% · Mn -{ironMn.mnRemovalPct.toFixed(0)}%
        </text>
      </g>

      {/* ================================================================= */}
      {/* 6C. UNIT 510: COBALT CYANEX MIXER-SETTLERS                        */}
      {/* ================================================================= */}
      <g
        onClick={() => onSelectUnit('sx')}
        opacity={unitOpacity('ironMnRemoval')}
        className="cursor-pointer transition-opacity duration-200"
      >
        <rect
          x="796"
          y="214"
          width="104"
          height="112"
          rx="6"
          fill={activeUnit === 'sx' ? '#0d2029' : '#0a101d'}
          stroke={activeUnit === 'sx' ? '#38bdf8' : '#293548'}
          strokeWidth={activeUnit === 'sx' ? '2' : '1.1'}
        />
        <text x="803" y="229" fill="#38bdf8" fontSize="7.8" fontWeight="bold" fontFamily="monospace">U-510 · Co-SX</text>
        {[
          { tag: 'E', x: 803, stroke: '#38bdf8' },
          { tag: 'W', x: 834, stroke: '#fbbf24' },
          { tag: 'S', x: 865, stroke: '#818cf8' },
        ].map(cell => (
          <g key={cell.tag}>
            <rect x={cell.x + 1} y="238" width="6" height="4" fill="#475569" />
            <rect x={cell.x} y="242" width="28" height="48" rx="2" fill="url(#vesselBody)" stroke={cell.stroke} strokeWidth="1.1" />
            <rect x={cell.x + 1} y="247" width="26" height="14" fill="#f59e0b" fillOpacity="0.38" />
            <rect x={cell.x + 1} y="261" width="26" height="27" fill="#6366f1" fillOpacity="0.34" />
            <line x1={cell.x + 12} y1="245" x2={cell.x + 12} y2="288" stroke="#64748b" strokeWidth="0.9" strokeDasharray="2 2" />
            <text x={cell.x + 15} y="275" fill="#e2e8f0" fontSize="6.8" fontWeight="bold" fontFamily="monospace" textAnchor="middle">Co-{cell.tag}</text>
          </g>
        ))}
        <text x="848" y="314" fill="#c7d2fe" fontSize="7" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          {cobaltSx.coExtractionEfficiencyPct.toFixed(1)}% · {cobaltSx.stripLiquorFlowM3h.toFixed(1)} m³/h
        </text>
      </g>

      {/* ================================================================= */}
      {/* 7. UNIT 500: COBALT PRECIPITATION REACTORS                        */}
      {/* ================================================================= */}
      <g
        onClick={() => onSelectUnit('cobalt')}
        opacity={unitOpacity('cobalt')}
        className="cursor-pointer transition-opacity duration-200"
      >
        <rect
          x="908"
          y="214"
          width="108"
          height="112"
          rx="6"
          fill={activeUnit === 'cobalt' ? '#161836' : '#0a101d'}
          stroke={activeUnit === 'cobalt' ? '#818cf8' : '#293548'}
          strokeWidth={activeUnit === 'cobalt' ? '2' : '1.1'}
        />
        <text x="915" y="229" fill="#a5b4fc" fontSize="7.8" fontWeight="bold" fontFamily="monospace">U-500 · {cobalt.reagentType}</text>

        {[
          { id: '501', x: 920, fill: '#f59e0b', stroke: '#f59e0b', ph: cobalt.impurityRemovalPh },
          { id: '503', x: 968, fill: '#6366f1', stroke: '#818cf8', ph: cobalt.coPrecipitationPh },
        ].map((tk, idx) => (
          <g key={tk.id}>
            <rect x={tk.x + 14} y="238" width="8" height="6" rx="1" fill="#475569" />
            <rect x={tk.x} y="244" width="36" height="48" rx="3" fill="url(#vesselBody)" stroke={tk.stroke} strokeWidth="1.2" />
            <rect x={tk.x + 1.5} y="260" width="33" height="30" fill={tk.fill} fillOpacity="0.34" />
            <line x1={tk.x + 18} y1="244" x2={tk.x + 18} y2="286" stroke="#cbd5e1" strokeWidth="1.1" />
            <line x1={tk.x + 10} y1="282" x2={tk.x + 26} y2="282" stroke="#e2e8f0" strokeWidth="1.6" />
            <text x={tk.x + 18} y="273" fill="#ffffff" fontSize="6.6" fontWeight="bold" fontFamily="monospace" textAnchor="middle">pH {tk.ph.toFixed(1)}</text>
            {idx === 0 && (
              <AnimatedFlowPath d={`M ${tk.x + 36} 268 L ${tk.x + 48} 268`} stroke="#818cf8" strokeWidth={1.7} dashArray="4 2" dashCycle={6} duration={liquidDur} active={isFlowActive} />
            )}
          </g>
        ))}

        <text x="962" y="314" fill="#c7d2fe" fontSize="7" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          Rdt {cobalt.coPrecipitationYieldPct.toFixed(1)}% · {cobalt.reagentConsumptionKgH.toFixed(0)} kg/h
        </text>
      </g>

      {/* ================================================================= */}
      {/* 7B. UNIT 520: FILTER PRESS FP-520 & ROTARY KILN DRYER DR-520      */}
      {/* ================================================================= */}
      <g
        onClick={() => onSelectUnit('cobaltFiltration')}
        opacity={unitOpacity('cobaltFiltration')}
        className="cursor-pointer transition-opacity duration-200"
      >
        <rect
          x="1024"
          y="214"
          width="120"
          height="112"
          rx="6"
          fill={activeUnit === 'cobaltFiltration' ? '#17193a' : '#0a101d'}
          stroke={activeUnit === 'cobaltFiltration' ? '#a5b4fc' : '#293548'}
          strokeWidth={activeUnit === 'cobaltFiltration' ? '2' : '1.1'}
        />
        <text x="1031" y="229" fill="#c7d2fe" fontSize="7.7" fontWeight="bold" fontFamily="monospace">U-520 · FILT/SÉCH</text>
        <text x="1138" y="229" fill={coFilt.dryerRunning ? '#fcd34d' : '#94a3b8'} fontSize="7" fontWeight="bold" fontFamily="monospace" textAnchor="end">
          {coFilt.dryerTemperatureC.toFixed(0)}°C
        </text>

        {/* Filter Press FP-520 with Hydraulic Ram */}
        <rect x="1030" y="246" width="4" height="44" fill="#475569" />
        <rect x="1072" y="246" width="4" height="44" fill="#475569" />
        <line x1="1030" y1="250" x2="1076" y2="250" stroke="#94a3b8" strokeWidth="1.6" />
        <line x1="1030" y1="286" x2="1076" y2="286" stroke="#94a3b8" strokeWidth="1.6" />
        {[0, 1, 2, 3].map(pl => (
          <rect key={pl} x={1038 + pl * 8.5} y="253" width="5" height="30" rx="1" fill="url(#cobaltCake)" stroke="#c7d2fe" strokeWidth="0.4" />
        ))}
        <text x="1053" y="242" fill="#a5b4fc" fontSize="6.2" fontWeight="bold" fontFamily="monospace" textAnchor="middle">FP-520</text>

        <AnimatedFlowPath d="M 1076 268 L 1086 268" stroke="#818cf8" strokeWidth={1.7} dashArray="4 2" dashCycle={6} duration={slurryDur} active={isFlowActive} />

        {/* Rotary Kiln Dryer DR-520 with Combustion Burner, Riding Tyres & Steam Stack */}
        {/* Exhaust Chimney + Rising Steam */}
        <rect x="1116" y="238" width="7" height="16" fill="#334155" stroke="#64748b" strokeWidth="0.8" />
        {animOn && coFilt.dryerRunning && [0, 1].map(w => (
          <motion.circle
            key={w}
            cx={1119.5 + w * 2}
            r={2.2}
            fill="#e2e8f0"
            initial={{ cy: 237, opacity: 0.55 }}
            animate={{ cy: [237, 224], opacity: [0.55, 0] }}
            transition={{ duration: 1.4 / simSpeed, repeat: Infinity, delay: w * 0.6 }}
          />
        ))}
        {/* Inclined Rotary Drum */}
        <rect x="1086" y="254" width="50" height="32" rx="3" fill="url(#steelDrum)" stroke={coFilt.dryerRunning ? '#f59e0b' : '#475569'} strokeWidth="1.2" />
        {/* Steel Riding Rings (Tyres) */}
        <rect x="1095" y="251" width="4" height="38" fill="#64748b" />
        <rect x="1122" y="251" width="4" height="38" fill="#64748b" />
        {/* Flame Cone */}
        {coFilt.dryerRunning && (
          <polygon points="1088,264 1110,270 1088,276" fill="url(#flameGlow)" />
        )}
        <text x="1111" y="273" fill="#ffffff" fontSize="6.6" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          {coFilt.driedCakeMoisturePct.toFixed(0)}% H₂O
        </text>

        <text x="1084" y="314" fill="#e2e8f0" fontSize="7" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          {coFilt.driedCakeProductionTpd.toFixed(0)} t/j · {coFilt.dryerThermalPowerMw.toFixed(1)} MWth
        </text>
      </g>

      {/* ================================================================= */}
      {/* 8. UNIT 600: LIME SILO & 4-TANK NEUTRALIZATION CASCADE            */}
      {/* ================================================================= */}
      <g
        onClick={() => onSelectUnit('neutralization')}
        opacity={unitOpacity('neutralization')}
        className="cursor-pointer transition-opacity duration-200"
      >
        <rect
          x="668"
          y="330"
          width="254"
          height="140"
          rx="6"
          fill={activeUnit === 'neutralization' ? '#0d221b' : '#0a101d'}
          stroke={activeUnit === 'neutralization' ? '#10b981' : '#293548'}
          strokeWidth={activeUnit === 'neutralization' ? '2' : '1.1'}
        />
        <text x="680" y="346" fill="#34d399" fontSize="8.3" fontWeight="bold" fontFamily="monospace">U-600 · NEUT ×4</text>
        <text x="910" y="346" fill={tsfCompliant ? '#6ee7b7' : '#fb7185'} fontSize="7.6" fontWeight="bold" fontFamily="monospace" textAnchor="end">
          {tsfCompliant ? 'TSF OK' : 'TSF WARN'}
        </text>

        {/* Overhead Lime Milk Manifold */}
        <AnimatedFlowPath d="M 698 360 L 892 360" stroke="#6ee7b7" strokeWidth={1.6} dashArray="6 4" dashCycle={10} duration={washDur * 1.1} active={isFlowActive && neutralizationSection.limePumpRunning} />
        <text x="795" y="356" fill="#a7f3d0" fontSize="6.8" fontFamily="monospace" textAnchor="middle">
          Ca(OH)₂ · {neutralizationSection.limeDosingRateKgH.toFixed(0)} kg/h
        </text>

        {/* 4 Cutaway Stirred Neutralization Tanks */}
        {[0, 1, 2, 3].map(idx => {
          const tx = 682 + idx * 58;
          const tData = neutTanks[idx];
          const ph = tData ? tData.currentPh : 4.2 + idx * 1.5;
          return (
            <g key={`u600-tk-${idx}`}>
              <AnimatedFlowPath d={`M ${tx + 26} 360 L ${tx + 26} 376`} stroke="#6ee7b7" strokeWidth={1.2} dashArray="4 2" dashCycle={6} duration={washDur * 1.2} active={isFlowActive && neutralizationSection.limePumpRunning} />
              <rect x={tx + 19} y="369" width="8" height="6" rx="1" fill="#475569" />
              <rect x={tx} y="375" width="46" height="60" rx="3" fill="url(#vesselBody)" stroke="#10b981" strokeWidth="1.2" />
              <rect x={tx + 1.5} y="392" width="43" height="41" rx="1.5" fill={neutColors[idx]} fillOpacity="0.36" />
              <line x1={tx + 23} y1="375" x2={tx + 23} y2="427" stroke="#cbd5e1" strokeWidth="1.1" />
              <line x1={tx + 14} y1="422" x2={tx + 32} y2="422" stroke="#e2e8f0" strokeWidth="1.6" />
              <text x={tx + 23} y="388" fill="#cbd5e1" fontSize="6.8" fontWeight="bold" fontFamily="monospace" textAnchor="middle">TK-20{idx + 1}</text>
              <text x={tx + 23} y="410" fill="#ffffff" fontSize="7.4" fontWeight="bold" fontFamily="monospace" textAnchor="middle">pH {ph.toFixed(1)}</text>
              {idx < 3 && (
                <AnimatedFlowPath d={`M ${tx + 46} 406 L ${tx + 58} 406`} stroke="#10b981" strokeWidth={1.8} dashArray="4 2" dashCycle={6} duration={slurryDur} active={isFlowActive} />
              )}
            </g>
          );
        })}

        <text x="795" y="456" fill="#6ee7b7" fontSize="7.4" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          CaSO₄ {neutralizationSection.precipitatedGypsumTph.toFixed(1)} t/h · Cu {neutralizationSection.effluentCuPpm.toFixed(2)} ppm
        </text>
      </g>

      {/* ================================================================= */}
      {/* 9. TERMINAL PRODUCTS (PALLET CATHODES, JUMBO BAGS, TSF DAM)       */}
      {/* ================================================================= */}

      {/* LME Copper Cathode Bundle on Wooden Pallet */}
      <g onClick={() => onSelectUnit('ew')} opacity={unitOpacity('cathodes')} className="cursor-pointer transition-opacity duration-200">
        <rect x="1172" y="74" width="174" height="106" rx="6" fill="#0a101d" stroke="#f59e0b" strokeWidth="1.5" />
        {/* Pallet base */}
        <rect x="1183" y="144" width="56" height="6" rx="1" fill="#78350f" stroke="#d97706" strokeWidth="0.7" />
        <rect x="1187" y="150" width="8" height="4" fill="#92400e" />
        <rect x="1207" y="150" width="8" height="4" fill="#92400e" />
        <rect x="1227" y="150" width="8" height="4" fill="#92400e" />
        {/* Isometric Copper Cathode Plates */}
        {[0, 1, 2, 3].map(s => (
          <g key={s}>
            <rect x={1186 + s * 5} y={96 + s * 3.5} width="34" height="42" rx="1" fill="url(#copperSheen)" stroke="#fde68a" strokeWidth="0.8" />
            <line x1={1190 + s * 5} y1={104 + s * 3.5} x2={1216 + s * 5} y2={104 + s * 3.5} stroke="#fef3c7" strokeWidth="0.7" opacity="0.7" />
          </g>
        ))}
        <text x="1294" y="96" fill="#fcd34d" fontSize="8" fontWeight="bold" fontFamily="monospace" textAnchor="middle">CATHODES Cu</text>
        <text x="1294" y="119" fill="#ffffff" fontSize="14" fontWeight="bold" fontFamily="monospace" textAnchor="middle">{ew.cathodeCuProductionTpd.toFixed(1)}</text>
        <text x="1294" y="134" fill="#fcd34d" fontSize="8" fontWeight="bold" fontFamily="monospace" textAnchor="middle">t/j · {ew.cathodePurityPct.toFixed(2)}%</text>
        <text x="1294" y="164" fill="#94a3b8" fontSize="7.4" fontFamily="monospace" textAnchor="middle">{ew.cathodeCuProductionTph.toFixed(2)} t/h</text>
      </g>

      {/* Co(OH)2 FIBC Jumbo Bags on Pallets */}
      <g onClick={() => onSelectUnit('cobaltFiltration')} opacity={unitOpacity('coCake')} className="cursor-pointer transition-opacity duration-200">
        <rect x="1172" y="214" width="174" height="106" rx="6" fill="#0a101d" stroke="#818cf8" strokeWidth="1.5" />
        <rect x="1182" y="282" width="56" height="5" rx="1" fill="#78350f" />
        {[0, 1].map(b => (
          <g key={b}>
            <path d={`M ${1189 + b * 26} 244 Q ${1196 + b * 26} 233 ${1203 + b * 26} 244`} fill="none" stroke="#c7d2fe" strokeWidth="1.3" />
            <rect x={1185 + b * 26} y="244" width="22" height="38" rx="5" fill="url(#cobaltCake)" stroke="#c7d2fe" strokeWidth="0.9" />
            <line x1={1185 + b * 26} y1="258" x2={1207 + b * 26} y2="258" stroke="#e0e7ff" strokeWidth="0.6" opacity="0.6" />
          </g>
        ))}
        <text x="1294" y="236" fill="#a5b4fc" fontSize="8" fontWeight="bold" fontFamily="monospace" textAnchor="middle">Co(OH)₂</text>
        <text x="1294" y="259" fill="#ffffff" fontSize="14" fontWeight="bold" fontFamily="monospace" textAnchor="middle">{cobalt.coMetalProductionTpd.toFixed(1)}</text>
        <text x="1294" y="274" fill="#c7d2fe" fontSize="8" fontWeight="bold" fontFamily="monospace" textAnchor="middle">t/j Co · {cobalt.cobaltCakeCoPct.toFixed(1)}%</text>
        <text x="1294" y="304" fill="#94a3b8" fontSize="7.2" fontFamily="monospace" textAnchor="middle">
          {coFilt.driedCakeProductionTpd.toFixed(0)} t/j · {coFilt.driedCakeMoisturePct.toFixed(0)}% H₂O
        </text>
      </g>

      {/* Engineered Tailings Storage Facility Dam (TSF) */}
      <g onClick={() => onSelectUnit('neutralization')} opacity={unitOpacity('tsf')} className="cursor-pointer transition-opacity duration-200">
        <rect x="1172" y="346" width="174" height="114" rx="6" fill="#0a101d" stroke={tsfCompliant ? '#10b981' : '#ef4444'} strokeWidth="1.5" />
        {/* Rockfill Embankment Dike + Water Decant Pond */}
        <polygon points="1182,428 1218,396 1300,396 1336,428" fill="url(#rockDike)" stroke="#78716c" strokeWidth="1" />
        <polygon points="1202,400 1316,400 1306,423 1212,423" fill="#065f46" stroke="#10b981" strokeWidth="1" />
        {/* Floating Reclaim Pump Barge */}
        <rect x="1248" y="406" width="22" height="8" rx="1.5" fill="#fbbf24" stroke="#78350f" strokeWidth="0.7" />
        <text x="1259" y="365" fill="#6ee7b7" fontSize="8" fontWeight="bold" fontFamily="monospace" textAnchor="middle">TSF</text>
        <text x="1259" y="384" fill="#e2e8f0" fontSize="9.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          {neutralizationSection.tailingsDischargeM3h.toFixed(0)} m³/h · pH {neutralizationSection.currentPh.toFixed(1)}
        </text>
        <text x="1259" y="448" fill={tsfCompliant ? '#34d399' : '#fb7185'} fontSize="7.8" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          {tsfCompliant ? 'OK' : 'WARN'} · Cu {neutralizationSection.effluentCuPpm.toFixed(2)} ppm
        </text>
      </g>

      {/* ================================================================= */}
      {/* 10. ZONE 700: BERMED SOLUTION PONDS & WTP SKID TRAIN              */}
      {/* ================================================================= */}
      <g opacity={streamOpacity('water')}>
        <AnimatedFlowPath d="M 1259 460 L 1259 484 L 1118 484 L 1118 528 L 1068 528" stroke="#10b981" casingColor="#064e3b" strokeWidth={2.2} dashArray="9 5" dashCycle={14} duration={liquidDur} active={isFlowActive} markerEnd="url(#cadArrowEmerald)" />
        <rect x="1166" y="477" width="106" height="13" rx="2" fill="#06281e" stroke="#10b981" strokeWidth="0.8" />
        <text x="1219" y="486" fill="#6ee7b7" fontSize="7" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          TSF → WTP {wtp.tsfDecantReclaimFlowM3h.toFixed(0)} m³/h
        </text>

        <AnimatedFlowPath d="M 468 490 L 468 290 L 605 290 L 605 268" stroke="#22d3ee" casingColor="#083344" strokeWidth={2.4} dashArray="9 5" dashCycle={14} duration={washDur} active={isFlowActive} markerEnd="url(#cadArrowCyan)" />
        <rect x="392" y="294" width="76" height="14" rx="2" fill="#06202e" stroke="#0891b2" strokeWidth="0.8" />
        <text x="430" y="303.5" fill="#67e8f9" fontSize="7" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          {inputs.washWaterFlowM3h.toFixed(0)} m³/h
        </text>
      </g>

      <g
        onClick={() => onSelectUnit('waterTreatment')}
        opacity={unitOpacity('waterTreatment')}
        className="cursor-pointer transition-opacity duration-200"
      >
        <rect
          x="34"
          y="488"
          width="1104"
          height="116"
          rx="6"
          fill={activeUnit === 'waterTreatment' ? '#091d29' : '#0a101d'}
          stroke={activeUnit === 'waterTreatment' ? '#22d3ee' : '#293548'}
          strokeWidth={activeUnit === 'waterTreatment' ? '2' : '1.1'}
        />
        <text x="592" y="505" fill="#22d3ee" fontSize="8.5" fontWeight="bold" fontFamily="monospace">
          U-700 · {isFr ? 'BASSINS & WTP' : 'PONDS & WTP'}
        </text>
        <text x="1126" y="505" fill={wtp.dischargeCompliant ? '#34d399' : '#fb7185'} fontSize="8" fontWeight="bold" fontFamily="monospace" textAnchor="end">
          {wtp.totalWaterReclaimPct.toFixed(1)}% {isFr ? 'Recyclé' : 'Reclaim'}
        </text>

        {/* 4 HDPE-Lined Solution Ponds with Bermed Slopes & Intake Pipes */}
        {ponds.map((p, idx) => {
          const px = 46 + idx * 130;
          const fillH = Math.max(8, (p.levelPct / 100) * 32);
          const color = p.id === 'BP-PLS' ? '#10b981' : p.id === 'BP-RAF' ? '#38bdf8' : p.id === 'BP-ORS' ? '#f59e0b' : '#22d3ee';
          return (
            <g key={p.id}>
              <rect x={px} y="514" width="120" height="80" rx="4" fill="#060b14" stroke={color} strokeWidth="1.1" />
              <text x={px + 6} y="526" fill={color} fontSize="7.4" fontWeight="bold" fontFamily="monospace">{p.id}</text>
              <text x={px + 114} y="526" fill="#e2e8f0" fontSize="7.4" fontWeight="bold" fontFamily="monospace" textAnchor="end">{p.levelPct.toFixed(0)}%</text>
              {/* Berm Rim */}
              <polygon points={`${px + 8},532 ${px + 112},532 ${px + 104},568 ${px + 16},568`} fill="#1c1917" stroke="#57534e" strokeWidth="1" />
              {/* Pond Fluid */}
              <polygon points={`${px + 12},${566 - fillH} ${px + 108},${566 - fillH} ${px + 102},565 ${px + 18},565`} fill={color} fillOpacity="0.44" />
              {/* Suction Pipe & Pump Foot */}
              <polyline points={`${px + 94},530 ${px + 94},558 ${px + 86},558`} fill="none" stroke="#94a3b8" strokeWidth="1.2" />
              <text x={px + 54} y="555" fill="#ffffff" fontSize="7.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
                {p.volumeM3.toLocaleString()} m³
              </text>
              <text x={px + 60} y="582" fill="#cbd5e1" fontSize="7" fontFamily="monospace" textAnchor="middle">
                {p.inflowM3h.toFixed(0)} → {p.outflowM3h.toFixed(0)} m³/h
              </text>
            </g>
          );
        })}

        <line x1="574" y1="514" x2="574" y2="594" stroke="#1e293b" strokeDasharray="3 3" />

        {/* CL-701 Lamella Plate Clarifier */}
        <rect x="938" y="516" width="128" height="76" rx="4" fill="url(#vesselBody)" stroke="#10b981" strokeWidth="1.2" />
        <text x="1002" y="529" fill="#6ee7b7" fontSize="7.4" fontWeight="bold" fontFamily="monospace" textAnchor="middle">CL-701</text>
        <polygon points="954,536 1050,536 1050,562 1002,573 954,562" fill="#064e3b" fillOpacity="0.45" stroke="#10b981" strokeWidth="0.9" />
        {[0, 1, 2, 3, 4].map(i => (
          <line key={i} x1={964 + i * 15} y1="538" x2={974 + i * 15} y2="561" stroke="#34d399" strokeWidth="1.2" />
        ))}
        <text x="1002" y="584" fill="#cbd5e1" fontSize="7" fontFamily="monospace" textAnchor="middle">
          {wtp.totalWtpInflowM3h.toFixed(0)} m³/h · pH {wtp.clarifierCurrentPh.toFixed(1)}
        </text>

        <AnimatedFlowPath d="M 938 552 L 906 552" stroke="#22d3ee" strokeWidth={2.2} dashArray="6 3" dashCycle={9} duration={washDur} active={isFlowActive && wtp.clarifierRunning} markerEnd="url(#cadArrowCyan)" />

        {/* FT-701 Vertical Pressure Sand Filter Vessels */}
        <rect x="786" y="516" width="118" height="76" rx="4" fill="url(#vesselBody)" stroke="#38bdf8" strokeWidth="1.2" />
        <text x="845" y="529" fill="#7dd3fc" fontSize="7.4" fontWeight="bold" fontFamily="monospace" textAnchor="middle">FT-701</text>
        {[0, 1].map(i => (
          <g key={i}>
            <rect x={808 + i * 44} y="536" width="30" height="33" rx="6" fill="url(#steelShell)" stroke="#38bdf8" strokeWidth="1.1" />
            <rect x={811 + i * 44} y="553" width="24" height="12" fill="#d97706" fillOpacity="0.4" />
            <line x1={814 + i * 44} y1="569" x2={814 + i * 44} y2="574" stroke="#64748b" strokeWidth="2" />
            <line x1={832 + i * 44} y1="569" x2={832 + i * 44} y2="574" stroke="#64748b" strokeWidth="2" />
          </g>
        ))}
        <text x="845" y="585" fill="#cbd5e1" fontSize="7" fontFamily="monospace" textAnchor="middle">
          {wtp.filterTurbidityNtu.toFixed(2)} NTU
        </text>

        <AnimatedFlowPath d="M 786 552 L 754 552" stroke="#22d3ee" strokeWidth={2.2} dashArray="6 3" dashCycle={9} duration={washDur} active={isFlowActive && wtp.clarifierRunning} markerEnd="url(#cadArrowCyan)" />

        {/* RO-701 Membrane Pressure Vessel Rack */}
        <rect x="594" y="516" width="158" height="76" rx="4" fill="url(#vesselBody)" stroke="#22d3ee" strokeWidth="1.3" />
        <text x="673" y="529" fill="#22d3ee" fontSize="7.4" fontWeight="bold" fontFamily="monospace" textAnchor="middle">RO-701</text>
        {/* Rack Frame */}
        <line x1="606" y1="536" x2="606" y2="572" stroke="#64748b" strokeWidth="2" />
        <line x1="740" y1="536" x2="740" y2="572" stroke="#64748b" strokeWidth="2" />
        {[0, 1, 2].map(i => (
          <g key={i}>
            <rect x="610" y={536 + i * 11} width="126" height="8" rx="3" fill="url(#electrolyteBath)" stroke="#22d3ee" strokeWidth="0.9" />
            <rect x="607" y={537 + i * 11} width="4" height="6" fill="#94a3b8" />
            <rect x="735" y={537 + i * 11} width="4" height="6" fill="#94a3b8" />
          </g>
        ))}
        <text x="673" y="584" fill="#ffffff" fontSize="7.2" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
          {wtp.treatedPermeateFlowM3h.toFixed(0)} m³/h · {wtp.treatedTdsPpm} ppm
        </text>

        <AnimatedFlowPath d="M 594 552 L 558 552" stroke="#22d3ee" strokeWidth={2.6} dashArray="7 4" dashCycle={11} duration={washDur} active={isFlowActive && wtp.roSkidRunning} markerEnd="url(#cadArrowCyan)" />
      </g>

      {/* ================================================================= */}
      {/* 11. COMPACT ENGINEERING TITLE BLOCK                               */}
      {/* ================================================================= */}
      <g fontFamily="monospace">
        <rect x="1164" y="510" width="184" height="94" rx="4" fill="#060b14" stroke="#293548" strokeWidth="1.1" />
        <line x1="1164" y1="534" x2="1348" y2="534" stroke="#1e293b" strokeWidth="0.9" />
        <line x1="1164" y1="578" x2="1348" y2="578" stroke="#1e293b" strokeWidth="0.9" />
        <text x="1256" y="525" fill="#cbd5e1" fontSize="8" fontWeight="bold" textAnchor="middle">PFD Cu/Co · HYD-002</text>
        <text x="1256" y="553" fill="#67e8f9" fontSize="8" fontWeight="bold" textAnchor="middle">
          H₂O {pondsState.rawWaterMakeupM3h.toFixed(0)} m³/h ({wtp.freshWaterSavingsPct.toFixed(0)}%)
        </text>
        <text x="1256" y="569" fill="#94a3b8" fontSize="7.4" textAnchor="middle">
          {fp.totalPlantPowerMw.toFixed(1)} MW · {wtp.specificWaterM3PerTonne.toFixed(2)} m³/t
        </text>
        <text x="1256" y="594" fill="#22d3ee" fontSize="7.6" fontWeight="bold" textAnchor="middle">
          400 t/j Cu · 85 t/j Co
        </text>
      </g>
    </svg>
  );
};
