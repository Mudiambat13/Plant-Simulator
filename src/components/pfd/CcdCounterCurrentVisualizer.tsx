import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useSimulation } from '../../context/SimulationContext';
import { AnimatedFlowPath } from './AnimatedFlowPath';
import { SlurryPumpSvg, SlurryValveSvg } from './SlurryTransferIndicators';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Droplets,
  Layers,
  Lock,
  Power,
  Sliders,
  Unlock,
} from 'lucide-react';

export const CcdCounterCurrentVisualizer: React.FC = () => {
  const {
    state,
    language,
    theme,
    selectedDecanterId,
    setSelectedDecanterId,
    setSelectedSection,
    updateDecanter,
    focusDockSection,
  } = useSimulation();

  const isFr = language === 'fr';
  const isDark = theme === 'dark';
  const prefersReducedMotion = useReducedMotion();
  const [expanded, setExpanded] = useState<boolean>(true);
  const [focusedStage, setFocusedStage] = useState<number>(1);
  const flowSpeedScale = Math.max(0.5, Math.min(2.2, state.speedMultiplier || 1));
  const liqDuration = 1.0 / flowSpeedScale;
  const solDuration = 1.35 / flowSpeedScale;

  const decanters = state.decanters;
  if (!decanters || decanters.length === 0) return null;

  const selectedFromContext = selectedDecanterId
    ? decanters.find(d => d.id === selectedDecanterId)?.stageNumber
    : undefined;
  const activeStageNumber = selectedFromContext ?? focusedStage;
  const activeStage =
    decanters.find(d => d.stageNumber === activeStageNumber) ?? decanters[0];

  const { inputs, kpis } = state;
  const idx = activeStage.stageNumber - 1;
  const prevStage = idx > 0 ? decanters[idx - 1] : null;
  const nextStage = idx < decanters.length - 1 ? decanters[idx + 1] : null;

  const liquidInSource =
    activeStage.stageNumber === 7
      ? isFr
        ? 'BP-EAU Lavage'
        : 'BP-EAU Wash'
      : `CCD-0${activeStage.stageNumber + 1}`;
  const liquidInFlow =
    activeStage.stageNumber === 7
      ? inputs.washWaterFlowM3h
      : nextStage?.overflowFlowM3h ?? 0;
  const liquidInCu =
    activeStage.stageNumber === 7
      ? inputs.washWaterCuGl
      : nextStage?.cuConcentrationGl ?? 0;
  const liquidInCo =
    activeStage.stageNumber === 7
      ? inputs.washWaterCoGl
      : nextStage?.coConcentrationGl ?? 0;

  const liquidOutTarget =
    activeStage.stageNumber === 1 ? 'BP-PLS → SX' : `CCD-0${activeStage.stageNumber - 1}`;

  const solidInSource =
    activeStage.stageNumber === 1 ? 'TK-101 / LT-104' : `CCD-0${activeStage.stageNumber - 1}`;
  const solidInTph =
    activeStage.stageNumber === 1
      ? inputs.feedSolidsTph
      : prevStage?.underflowSolidsTph ?? 0;
  const solidInFlow =
    activeStage.stageNumber === 1
      ? inputs.feedSlurryFlowM3h
      : prevStage?.underflowActualFlowM3h ?? 0;
  const solidInPct =
    activeStage.stageNumber === 1
      ? inputs.feedSolidsDensityPct
      : prevStage?.underflowDensityPct ?? 0;

  const solidOutTarget =
    activeStage.stageNumber === 7 ? 'TK-201 Neut.' : `CCD-0${activeStage.stageNumber + 1}`;

  // Visual liquor gradient: rich Cu/Co green at CCD-01 -> clear cyan wash at CCD-07
  const liquorPalette = [
    '#059669',
    '#0d9488',
    '#0891b2',
    '#0284c7',
    '#0ea5e9',
    '#38bdf8',
    '#7dd3fc',
  ];

  // SVG Layout geometry (1200 x 326)
  const stageStartX = 166;
  const stageStepX = 126;
  const tankW = 84;
  const tankTopY = 96;
  const tankWallBottomY = 156;
  const tankConeBottomY = 186;
  const upperPipeY = 54;
  const lowerPipeY = 252;

  const surfaceBg = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';
  const subPanelBg = isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200';
  const mutedText = isDark ? 'text-slate-400' : 'text-slate-600';

  return (
    <section
      id="ccd-counter-current-visual"
      aria-label={
        isFr
          ? 'Représentation Visuelle CCD 7 Étages — Mouvement Contre-Courant Liquide & Solide'
          : '7-Stage CCD Visual Representation — Counter-Current Liquid & Solid Movement'
      }
      className={`border-t px-4 py-3 transition-colors ${surfaceBg}`}
    >
      {/* Top Control & Two-Phase Summary Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0">
            <Layers className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <h2 className="text-xs sm:text-sm font-bold tracking-tight">
                U-200 · CCD-01..07
              </h2>
              <span className="text-slate-500" aria-hidden="true">·</span>
              <span className="text-xs font-mono tabular-nums text-cyan-400 font-semibold">
                ◀── 7→1: {kpis.plsFlowM3h.toFixed(0)} m³/h (Cu {kpis.plsCuGl.toFixed(2)} g/L)
              </span>
              <span className="text-slate-500" aria-hidden="true">·</span>
              <span className="text-xs font-mono tabular-nums text-amber-400 font-semibold">
                1→7 ──▶: {inputs.feedSolidsTph.toFixed(0)} t/h ({kpis.tailingsSolidsPct.toFixed(1)}% S)
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setSelectedSection('washRatio')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-400 text-[11px] font-mono font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Droplets className="w-3.5 h-3.5" />
            <span>{isFr ? `Lavage W/Lu ${kpis.washRatio.toFixed(2)}` : `Wash W/Lu ${kpis.washRatio.toFixed(2)}`}</span>
          </button>

          <button
            type="button"
            onClick={() => focusDockSection('ccd')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border text-[11px] font-mono font-semibold transition-colors whitespace-nowrap shrink-0 ${
              isDark
                ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
                : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800'
            }`}
          >
            <span>{isFr ? 'Courbes & Détails CCD' : 'CCD Curves & Details'}</span>
          </button>

          <button
            type="button"
            onClick={() => setExpanded(prev => !prev)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
              isDark
                ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
                : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800'
            }`}
          >
            <span>{expanded ? (isFr ? 'Réduire' : 'Collapse') : isFr ? 'Afficher CCD' : 'Show CCD'}</span>
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="mt-3 space-y-2.5">
          {/* Interactive 7-Stage Counter-Current SVG */}
          <div className={`rounded-lg border p-2 overflow-hidden ${subPanelBg}`}>
            <svg
              viewBox="0 0 1200 326"
              preserveAspectRatio="xMidYMid meet"
              className="w-full h-auto max-h-[380px] select-none"
              role="img"
              aria-label={
                isFr
                  ? 'Schéma animé des phases liquide et solide à contre-courant sur les 7 étages CCD'
                  : 'Animated diagram of counter-current liquid and solid phases across 7 CCD stages'
              }
            >
              <defs>
                <pattern id="mainCcdGrid" width="20" height="20" patternUnits="userSpaceOnUse">
                  <path
                    d="M 20 0 L 0 0 0 20"
                    fill="none"
                    stroke={isDark ? '#1e293b' : '#cbd5e1'}
                    strokeWidth="0.45"
                    strokeOpacity="0.45"
                  />
                </pattern>

                <linearGradient id="mainCcdTankShell" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#0f172a" />
                  <stop offset="50%" stopColor="#1e293b" />
                  <stop offset="100%" stopColor="#0b1120" />
                </linearGradient>

                <linearGradient id="mainCcdSolidBed" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.78" />
                  <stop offset="100%" stopColor="#78350f" stopOpacity="0.95" />
                </linearGradient>

                <marker
                  id="mainArrowLiquid"
                  viewBox="0 0 10 10"
                  refX="7.5"
                  refY="5"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#22d3ee" />
                </marker>

                <marker
                  id="mainArrowPls"
                  viewBox="0 0 10 10"
                  refX="7.5"
                  refY="5"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#34d399" />
                </marker>

                <marker
                  id="mainArrowSolid"
                  viewBox="0 0 10 10"
                  refX="7.5"
                  refY="5"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#f59e0b" />
                </marker>
              </defs>

              {/* Background Blueprint Surface */}
              <rect
                x="2"
                y="2"
                width="1196"
                height="322"
                rx="6"
                fill={isDark ? '#070B14' : '#0f172a'}
                stroke="#1e293b"
              />
              <rect x="4" y="4" width="1192" height="318" fill="url(#mainCcdGrid)" />

              {/* TOP PHASE TRACK HEADER: COUNTER-CURRENT LIQUID (7 -> 1) */}
              <rect x="148" y="8" width="896" height="19" rx="3" fill="#082f49" fillOpacity="0.55" stroke="#0e7490" strokeOpacity="0.45" />
              <text
                x="596"
                y="21"
                fill="#67e8f9"
                fontSize="9"
                fontWeight="bold"
                fontFamily="monospace"
                textAnchor="middle"
                letterSpacing="0.8"
              >
                {isFr
                  ? '◀── PHASE LIQUIDE (CONTRE-COURANT 7 → 1) : SURVERSE CLARIFIÉE ENRICHIE EN Cu²⁺ / Co²⁺ VERS BP-PLS'
                  : '◀── LIQUID PHASE (COUNTER-CURRENT 7 → 1): CLARIFIED OVERFLOW ENRICHING IN Cu²⁺ / Co²⁺ TO BP-PLS'}
              </text>

              {/* BOTTOM PHASE TRACK HEADER: FORWARD SOLID / SLURRY (1 -> 7) */}
              <rect x="148" y="298" width="896" height="19" rx="3" fill="#451a03" fillOpacity="0.55" stroke="#b45309" strokeOpacity="0.45" />
              <text
                x="596"
                y="311"
                fill="#fcd34d"
                fontSize="9"
                fontWeight="bold"
                fontFamily="monospace"
                textAnchor="middle"
                letterSpacing="0.8"
              >
                {isFr
                  ? 'PHASE SOLIDE (CO-COURANT 1 → 7) : SOUSVERSE PULPE ÉPAISSIE & BOUES LAVÉES VERS TK-201 ──▶'
                  : 'SOLID / SLURRY PHASE (FORWARD 1 → 7): THICKENED MUD UNDERFLOW & WASHED SOLIDS TO TK-201 ──▶'}
              </text>

              {/* Counter-current Directional Phase Tracers (Liquid 7→1 vs Solid 1→7) */}
              {state.isRunning && !prefersReducedMotion && (
                <g aria-hidden="true">
                  {[0, 1, 2].map(idx => (
                    <motion.circle
                      key={`liq-tracer-${idx}`}
                      cy={upperPipeY}
                      r={2.8}
                      fill="#67e8f9"
                      initial={{ cx: 1058, opacity: 0 }}
                      animate={{
                        cx: [1058, 146],
                        opacity: [0, 0.95, 0.95, 0],
                      }}
                      transition={{
                        duration: 5.4 / flowSpeedScale,
                        repeat: Infinity,
                        ease: 'linear',
                        delay: idx * (1.8 / flowSpeedScale),
                      }}
                    />
                  ))}
                  {decanters.every(d => d.underflowPumpRunning && d.underflowValveOpen !== false) &&
                    [0, 1, 2].map(idx => (
                      <motion.circle
                        key={`sol-tracer-${idx}`}
                        cy={lowerPipeY}
                        r={2.8}
                        fill="#fbbf24"
                        initial={{ cx: 198, opacity: 0 }}
                        animate={{
                          cx: [198, 1054],
                          opacity: [0, 0.95, 0.95, 0],
                        }}
                        transition={{
                          duration: 6.6 / flowSpeedScale,
                          repeat: Infinity,
                          ease: 'linear',
                          delay: idx * (2.2 / flowSpeedScale),
                        }}
                      />
                    ))}
                </g>
              )}

              {/* TOP LEFT TERMINAL: PREGNANT LEACH SOLUTION (BP-PLS) */}
              <rect
                x="14"
                y="28"
                width="120"
                height="60"
                rx="4"
                fill="#052e22"
                stroke="#10b981"
                strokeWidth="1.5"
              />
              <text x="74" y="42" fill="#6ee7b7" fontSize="8.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
                BP-PLS → SX-Cu
              </text>
              <text x="74" y="56" fill="#ffffff" fontSize="10" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
                {kpis.plsFlowM3h.toFixed(1)} m³/h
              </text>
              <text x="74" y="69" fill="#a7f3d0" fontSize="7.8" fontFamily="monospace" textAnchor="middle">
                Cu {kpis.plsCuGl.toFixed(2)} · Co {kpis.plsCoGl.toFixed(2)} g/L
              </text>
              <text x="74" y="81" fill="#34d399" fontSize="7.4" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
                {isFr ? 'Réc.' : 'Rec.'} {kpis.cuRecoveryPct.toFixed(1)}% / {kpis.coRecoveryPct.toFixed(1)}%
              </text>

              {/* CCD-01 Overflow -> BP-PLS (Right-to-Left) */}
              <AnimatedFlowPath
                d={`M ${stageStartX + 16} ${tankTopY} L ${stageStartX + 16} ${upperPipeY} L 138 ${upperPipeY}`}
                stroke="#34d399"
                strokeWidth={2.7}
                casingColor="#064e3b"
                casingWidth={5.2}
                casingOpacity={0.7}
                duration={liqDuration}
                active={state.isRunning}
                markerEnd="url(#mainArrowPls)"
              />

              {/* MID LEFT TERMINAL: LEACHED SLURRY FEED (TK-101) */}
              <rect
                x="14"
                y="112"
                width="120"
                height="62"
                rx="4"
                fill="#291605"
                stroke="#f59e0b"
                strokeWidth="1.5"
              />
              <text x="74" y="126" fill="#fcd34d" fontSize="8.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
                TK-101 → CCD-01
              </text>
              <text x="74" y="140" fill="#ffffff" fontSize="10" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
                {inputs.feedSolidsTph.toFixed(1)} t/h {isFr ? 'sol.' : 'sol.'}
              </text>
              <text x="74" y="153" fill="#fde68a" fontSize="7.8" fontFamily="monospace" textAnchor="middle">
                {inputs.feedSlurryFlowM3h.toFixed(0)} m³/h · {inputs.feedSolidsDensityPct.toFixed(0)}% S
              </text>
              <text x="74" y="165" fill="#fbbf24" fontSize="7.4" fontFamily="monospace" textAnchor="middle">
                Cu {inputs.feedCuGl.toFixed(1)} · Co {inputs.feedCoGl.toFixed(2)} g/L
              </text>

              {/* Feed Slurry Pipe TK-101 -> CCD-01 Feedwell (Left-to-Right) */}
              <AnimatedFlowPath
                d={`M 134 136 L ${stageStartX + tankW / 2 - 4} 136 L ${stageStartX + tankW / 2 - 4} ${tankTopY + 10}`}
                stroke="#f59e0b"
                strokeWidth={2.7}
                casingColor="#78350f"
                casingWidth={5.2}
                casingOpacity={0.7}
                duration={solDuration}
                active={state.isRunning && state.feedSection.pumpRunning}
                markerEnd="url(#mainArrowSolid)"
              />

              {/* TOP RIGHT TERMINAL: WASH WATER (BP-EAU) */}
              <rect
                x="1066"
                y="28"
                width="120"
                height="60"
                rx="4"
                fill="#06202e"
                stroke="#22d3ee"
                strokeWidth="1.5"
              />
              <text x="1126" y="42" fill="#67e8f9" fontSize="8.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
                {isFr ? 'BP-EAU LAVAGE' : 'BP-EAU WASH'}
              </text>
              <text x="1126" y="56" fill="#ffffff" fontSize="10" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
                {inputs.washWaterFlowM3h.toFixed(1)} m³/h
              </text>
              <text x="1126" y="69" fill="#a5f3fc" fontSize="7.6" fontFamily="monospace" textAnchor="middle">
                Cu {inputs.washWaterCuGl.toFixed(2)} · Co {inputs.washWaterCoGl.toFixed(2)} g/L
              </text>
              <text x="1126" y="81" fill="#22d3ee" fontSize="7.4" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
                W/Lu {kpis.washRatio.toFixed(2)} · {(kpis.specificWashRatioM3PerTonne ?? 0).toFixed(2)} m³/t
              </text>

              {/* Wash Water Pipe BP-EAU -> CCD-07 (Right-to-Left) */}
              <AnimatedFlowPath
                d={`M 1066 ${upperPipeY} L ${stageStartX + 6 * stageStepX + tankW - 14} ${upperPipeY} L ${stageStartX + 6 * stageStepX + tankW - 14} ${tankTopY - 2}`}
                stroke="#22d3ee"
                strokeWidth={2.6}
                casingColor="#0c4a6e"
                casingWidth={5}
                casingOpacity={0.7}
                duration={liqDuration}
                active={state.isRunning}
                markerEnd="url(#mainArrowLiquid)"
              />

              {/* BOTTOM RIGHT TERMINAL: TAILINGS SOLIDS TO NEUTRALIZATION (TK-201) */}
              <rect
                x="1066"
                y="222"
                width="120"
                height="66"
                rx="4"
                fill="#221406"
                stroke="#d97706"
                strokeWidth="1.5"
              />
              <text x="1126" y="236" fill="#fcd34d" fontSize="8.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
                {isFr ? 'REJETS → TK-201' : 'TAILINGS → TK-201'}
              </text>
              <text x="1126" y="250" fill="#ffffff" fontSize="10" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
                {kpis.tailingsSolidsTph.toFixed(1)} t/h {isFr ? 'sol.' : 'sol.'}
              </text>
              <text x="1126" y="263" fill="#fde68a" fontSize="7.6" fontFamily="monospace" textAnchor="middle">
                {kpis.tailingsUnderflowFlowM3h.toFixed(0)} m³/h · {kpis.tailingsSolidsPct.toFixed(1)}% S
              </text>
              <text x="1126" y="276" fill="#fca5a5" fontSize="7.3" fontFamily="monospace" textAnchor="middle">
                Cu {kpis.tailingsCuLossGl.toFixed(3)} · Co {kpis.tailingsCoLossGl.toFixed(3)} g/L
              </text>

              {/* 7 DECANTERS + COUNTER-CURRENT INTER-STAGE PIPES */}
              {decanters.map((d, i) => {
                const xCurr = stageStartX + i * stageStepX;
                const cxCurr = xCurr + tankW / 2;
                const xNext = stageStartX + (i + 1) * stageStepX;
                const cxNext = xNext + tankW / 2;
                const midX = (xCurr + tankW + xNext) / 2;
                const nextDec = decanters[i + 1];

                const bedFraction = Math.min(1, Math.max(0.08, d.bedLevelM / 3.8));
                const spFraction = Math.min(1, Math.max(0.08, d.bedLevelSetpointM / 3.8));
                const vesselSpan = tankConeBottomY - tankTopY - 12;
                const bedTopY = tankConeBottomY - bedFraction * vesselSpan;
                const spY = tankConeBottomY - spFraction * vesselSpan;

                const isSelected = activeStage.stageNumber === d.stageNumber;
                const valveOpen = d.underflowValveOpen !== false;
                const transferActive = d.underflowPumpRunning && valveOpen;
                const hasAlarm = d.status === 'ALARM' || !transferActive;

                return (
                  <g key={d.id}>
                    {/* 1. LIQUID OVERFLOW PIPE: Stage i+1 -> Stage i (STRICTLY RIGHT -> LEFT) */}
                    {nextDec && (
                      <g>
                        <AnimatedFlowPath
                          d={`M ${xNext + 16} ${tankTopY} L ${xNext + 16} ${upperPipeY} L ${xCurr + tankW - 14} ${upperPipeY} L ${xCurr + tankW - 14} ${tankTopY - 2}`}
                          stroke={liquorPalette[i]}
                          strokeWidth={2.6}
                          casingColor="#0f172a"
                          casingWidth={5}
                          casingOpacity={0.85}
                          duration={liqDuration}
                          active={state.isRunning}
                          markerEnd="url(#mainArrowLiquid)"
                        />
                        <rect
                          x={midX - 36}
                          y="32"
                          width="72"
                          height="31"
                          rx="3"
                          fill="#0b1322"
                          stroke="#1e3a5f"
                          strokeWidth="1"
                        />
                        <text
                          x={midX}
                          y="44"
                          fill="#e2e8f0"
                          fontSize="7.5"
                          fontWeight="bold"
                          fontFamily="monospace"
                          textAnchor="middle"
                        >
                          ◀ {nextDec.overflowFlowM3h.toFixed(0)} m³/h
                        </text>
                        <text
                          x={midX}
                          y="56"
                          fill="#6ee7b7"
                          fontSize="7"
                          fontFamily="monospace"
                          textAnchor="middle"
                        >
                          Cu {nextDec.cuConcentrationGl.toFixed(1)} · Co {nextDec.coConcentrationGl.toFixed(2)}
                        </text>
                      </g>
                    )}

                    {/* 2. CLARIFIER-THICKENER CUTAWAY VESSEL */}
                    <g
                      onClick={() => {
                        setFocusedStage(d.stageNumber);
                        if (selectedDecanterId) {
                          setSelectedDecanterId(d.id);
                        }
                      }}
                      onDoubleClick={() => setSelectedDecanterId(d.id)}
                      className="cursor-pointer"
                    >
                      {isSelected && (
                        <rect
                          x={xCurr - 5}
                          y={tankTopY - 17}
                          width={tankW + 10}
                          height={124}
                          rx="5"
                          fill="none"
                          stroke="#22d3ee"
                          strokeWidth="1.5"
                          strokeDasharray="4 2"
                        />
                      )}

                      <text
                        x={cxCurr}
                        y={tankTopY - 6}
                        fill={hasAlarm ? '#fb7185' : isSelected ? '#67e8f9' : '#e2e8f0'}
                        fontSize="9"
                        fontWeight="bold"
                        fontFamily="monospace"
                        textAnchor="middle"
                      >
                        {d.id}
                      </text>

                      {/* Tank Shell */}
                      <polygon
                        points={`${xCurr},${tankTopY} ${xCurr + tankW},${tankTopY} ${xCurr + tankW},${tankWallBottomY} ${cxCurr + 7},${tankConeBottomY} ${cxCurr - 7},${tankConeBottomY} ${xCurr},${tankWallBottomY}`}
                        fill="url(#mainCcdTankShell)"
                        stroke={
                          hasAlarm
                            ? '#ef4444'
                            : d.status === 'WARNING'
                            ? '#f59e0b'
                            : isSelected
                            ? '#22d3ee'
                            : '#475569'
                        }
                        strokeWidth={isSelected ? '2' : '1.4'}
                      />

                      {/* Clarified Liquid Zone */}
                      <polygon
                        points={`${xCurr + 2},${tankTopY + 5} ${xCurr + tankW - 2},${tankTopY + 5} ${xCurr + tankW - 2},${tankWallBottomY} ${cxCurr + 6},${tankConeBottomY - 2} ${cxCurr - 6},${tankConeBottomY - 2} ${xCurr + 2},${tankWallBottomY}`}
                        fill={liquorPalette[i]}
                        fillOpacity="0.28"
                      />

                      {/* Dynamic Settled Solid / Mud Bed */}
                      <polygon
                        points={
                          bedTopY < tankWallBottomY
                            ? `${xCurr + 2},${bedTopY} ${xCurr + tankW - 2},${bedTopY} ${xCurr + tankW - 2},${tankWallBottomY} ${cxCurr + 6},${tankConeBottomY - 1} ${cxCurr - 6},${tankConeBottomY - 1} ${xCurr + 2},${tankWallBottomY}`
                            : `${xCurr + 8},${Math.min(tankConeBottomY - 4, bedTopY)} ${xCurr + tankW - 8},${Math.min(tankConeBottomY - 4, bedTopY)} ${cxCurr + 6},${tankConeBottomY - 1} ${cxCurr - 6},${tankConeBottomY - 1}`
                        }
                        fill="url(#mainCcdSolidBed)"
                      />

                      {/* Bed Level Setpoint Hairline */}
                      <line
                        x1={xCurr + 4}
                        y1={spY}
                        x2={xCurr + tankW - 4}
                        y2={spY}
                        stroke="#34d399"
                        strokeWidth="1"
                        strokeDasharray="3 2"
                        opacity="0.75"
                      />

                      {/* Feedwell & Rake Mechanism */}
                      <rect
                        x={cxCurr - 7}
                        y={tankTopY + 2}
                        width="14"
                        height="19"
                        fill="#0f172a"
                        stroke="#64748b"
                        strokeWidth="0.9"
                      />
                      <line
                        x1={cxCurr}
                        y1={tankTopY - 2}
                        x2={cxCurr}
                        y2={tankConeBottomY - 12}
                        stroke="#94a3b8"
                        strokeWidth="1.2"
                      />
                      <line
                        x1={cxCurr - 18}
                        y1={tankConeBottomY - 16}
                        x2={cxCurr + 18}
                        y2={tankConeBottomY - 16}
                        stroke="#cbd5e1"
                        strokeWidth="1.2"
                      />

                      {/* In-Tank Liquid & Solid Phase Readouts */}
                      <text
                        x={cxCurr}
                        y={tankTopY + 33}
                        fill="#6ee7b7"
                        fontSize="7.8"
                        fontWeight="bold"
                        fontFamily="monospace"
                        textAnchor="middle"
                      >
                        Cu {d.cuConcentrationGl.toFixed(2)}
                      </text>
                      <text
                        x={cxCurr}
                        y={tankTopY + 45}
                        fill="#c7d2fe"
                        fontSize="7.4"
                        fontWeight="bold"
                        fontFamily="monospace"
                        textAnchor="middle"
                      >
                        Co {d.coConcentrationGl.toFixed(2)}
                      </text>
                      <text
                        x={cxCurr}
                        y={tankWallBottomY + 13}
                        fill="#fde68a"
                        fontSize="7.1"
                        fontWeight="bold"
                        fontFamily="monospace"
                        textAnchor="middle"
                      >
                        LT {d.bedLevelM.toFixed(1)}m · {d.underflowDensityPct.toFixed(0)}%S
                      </text>
                    </g>

                    {/* 3. CONE DISCHARGE & ANIMATED PUMP P-0i */}
                    <AnimatedFlowPath
                      d={`M ${cxCurr} ${tankConeBottomY} L ${cxCurr} ${lowerPipeY}`}
                      stroke={transferActive ? '#f59e0b' : '#ef4444'}
                      strokeWidth={2.5}
                      casingColor={transferActive ? '#78350f' : '#450a0a'}
                      casingWidth={4.8}
                      casingOpacity={0.75}
                      duration={solDuration}
                      active={state.isRunning && transferActive}
                    />

                    <SlurryPumpSvg
                      cx={cxCurr}
                      cy={213}
                      label={`P-0${d.stageNumber}`}
                      running={d.underflowPumpRunning}
                      speedPct={d.underflowPumpSpeedPct}
                      simRunning={state.isRunning}
                      scale={0.86}
                      onToggle={e => {
                        e.stopPropagation();
                        updateDecanter(d.id, { underflowPumpRunning: !d.underflowPumpRunning });
                      }}
                      ariaLabel={`P-0${d.stageNumber} ${d.underflowPumpRunning ? 'ON' : 'OFF'}`}
                    />

                    {/* 4. SOLID / SLURRY UNDERFLOW PIPE: Stage i -> Stage i+1 (STRICTLY LEFT -> RIGHT) */}
                    {nextDec ? (
                      <g>
                        <AnimatedFlowPath
                          d={`M ${cxCurr} ${lowerPipeY} L ${midX + 2} ${lowerPipeY} L ${midX + 2} 116 L ${cxNext - 8} 116`}
                          stroke={transferActive ? '#f59e0b' : '#ef4444'}
                          strokeWidth={2.5}
                          casingColor={transferActive ? '#78350f' : '#450a0a'}
                          casingWidth={4.8}
                          casingOpacity={0.75}
                          duration={solDuration}
                          active={state.isRunning && transferActive}
                          markerEnd="url(#mainArrowSolid)"
                        />
                        <SlurryValveSvg
                          cx={midX + 2}
                          cy={182}
                          orientation="vertical"
                          tagPlacement="bottom"
                          tag={`XV-0${d.stageNumber}`}
                          open={valveOpen}
                          blockedAlert={d.underflowPumpRunning && !valveOpen}
                          simRunning={state.isRunning && transferActive}
                          scale={0.82}
                          onToggle={e => {
                            e.stopPropagation();
                            updateDecanter(d.id, { underflowValveOpen: !valveOpen });
                          }}
                          ariaLabel={`XV-0${d.stageNumber} ${valveOpen ? 'OPEN' : 'CLOSED'}`}
                        />
                        <rect
                          x={midX - 36}
                          y="258"
                          width="72"
                          height="30"
                          rx="3"
                          fill="#1d1205"
                          stroke={transferActive ? '#92400e' : '#ef4444'}
                          strokeWidth="1"
                        />
                        <text
                          x={midX}
                          y="270"
                          fill="#fde68a"
                          fontSize="7.4"
                          fontWeight="bold"
                          fontFamily="monospace"
                          textAnchor="middle"
                        >
                          {d.underflowSolidsTph.toFixed(0)} t/h ▶
                        </text>
                        <text
                          x={midX}
                          y="282"
                          fill="#fbbf24"
                          fontSize="6.9"
                          fontFamily="monospace"
                          textAnchor="middle"
                        >
                          {d.underflowActualFlowM3h.toFixed(0)}m³/h · {d.underflowDensityPct.toFixed(0)}%S
                        </text>
                      </g>
                    ) : (
                      /* CCD-07 Solid Underflow -> TK-201 Neutralization (Left-to-Right) */
                      <g>
                        <AnimatedFlowPath
                          d={`M ${cxCurr} ${lowerPipeY} L 1062 ${lowerPipeY}`}
                          stroke={transferActive ? '#f59e0b' : '#ef4444'}
                          strokeWidth={2.7}
                          casingColor={transferActive ? '#78350f' : '#450a0a'}
                          casingWidth={5.2}
                          casingOpacity={0.75}
                          duration={solDuration}
                          active={state.isRunning && transferActive}
                          markerEnd="url(#mainArrowSolid)"
                        />
                        <SlurryValveSvg
                          cx={cxCurr + 58}
                          cy={lowerPipeY}
                          orientation="horizontal"
                          tagPlacement="top"
                          tag="XV-07"
                          open={valveOpen}
                          blockedAlert={d.underflowPumpRunning && !valveOpen}
                          simRunning={state.isRunning && transferActive}
                          scale={0.85}
                          onToggle={e => {
                            e.stopPropagation();
                            updateDecanter(d.id, { underflowValveOpen: !valveOpen });
                          }}
                          ariaLabel={`XV-07 ${valveOpen ? 'OPEN' : 'CLOSED'}`}
                        />
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Interactive Stage Two-Phase Telemetry & Quick Controls Strip */}
          <div className={`rounded-lg border px-3 py-2 flex flex-wrap items-center justify-between gap-2.5 ${subPanelBg}`}>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-mono font-bold text-cyan-400">
                {activeStage.id}
              </span>
              <span className="text-slate-500" aria-hidden="true">·</span>
              <div className="flex items-center gap-1 flex-wrap">
                {decanters.map(d => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setFocusedStage(d.stageNumber)}
                    className={`px-2 py-0.5 rounded text-[11px] font-mono font-semibold transition-colors whitespace-nowrap ${
                      activeStage.stageNumber === d.stageNumber
                        ? 'bg-cyan-500 text-slate-950 font-bold'
                        : isDark
                        ? 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                        : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-300'
                    }`}
                  >
                    0{d.stageNumber}
                  </button>
                ))}
              </div>
            </div>

            {/* 4-Stream Counter-Current Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5 text-[11px] font-mono flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <ArrowLeft className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <div className="tabular-nums truncate">
                  <span className={mutedText}>{isFr ? 'Liq. In' : 'Liq In'} ({liquidInSource}): </span>
                  <span className="font-bold text-cyan-400">{liquidInFlow.toFixed(0)} m³/h</span>
                  <span className={mutedText}> · Cu {liquidInCu.toFixed(2)} / Co {liquidInCo.toFixed(2)}</span>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <ArrowLeft className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <div className="tabular-nums truncate">
                  <span className={mutedText}>{isFr ? 'Surverse' : 'Overflow'} → {liquidOutTarget}: </span>
                  <span className="font-bold text-emerald-400">{activeStage.overflowFlowM3h.toFixed(0)} m³/h</span>
                  <span className={mutedText}> · Cu {activeStage.cuConcentrationGl.toFixed(2)}</span>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <ArrowRight className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <div className="tabular-nums truncate">
                  <span className={mutedText}>{isFr ? 'Sol. In' : 'Sol In'} ({solidInSource}): </span>
                  <span className="font-bold text-amber-400">{solidInTph.toFixed(0)} t/h</span>
                  <span className={mutedText}> · {solidInFlow.toFixed(0)} m³/h ({solidInPct.toFixed(0)}%S)</span>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <ArrowRight className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <div className="tabular-nums truncate">
                  <span className={mutedText}>{isFr ? 'Sousverse' : 'Underflow'} → {solidOutTarget}: </span>
                  <span className="font-bold text-amber-300">{activeStage.underflowSolidsTph.toFixed(0)} t/h</span>
                  <span className={mutedText}> · {activeStage.underflowDensityPct.toFixed(1)}%S · LT {activeStage.bedLevelM.toFixed(2)}m</span>
                </div>
              </div>
            </div>

            {/* Direct Stage Actions */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() =>
                  updateDecanter(activeStage.id, {
                    underflowPumpRunning: !activeStage.underflowPumpRunning,
                  })
                }
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-mono font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                  activeStage.underflowPumpRunning
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400 hover:bg-rose-500/15 hover:border-rose-500/40 hover:text-rose-400'
                    : 'bg-rose-500/15 border-rose-500/40 text-rose-400 hover:bg-emerald-500/15 hover:text-emerald-400'
                }`}
              >
                <Power className="w-3 h-3" />
                <span>P-0{activeStage.stageNumber} {activeStage.underflowPumpRunning ? 'ON' : 'OFF'}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  updateDecanter(activeStage.id, {
                    underflowValveOpen: activeStage.underflowValveOpen === false,
                  })
                }
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-mono font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                  activeStage.underflowValveOpen !== false
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400 hover:bg-rose-500/15 hover:border-rose-500/40 hover:text-rose-400'
                    : 'bg-rose-500/15 border-rose-500/40 text-rose-400 hover:bg-emerald-500/15 hover:text-emerald-400'
                }`}
              >
                {activeStage.underflowValveOpen !== false ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                <span>
                  XV-0{activeStage.stageNumber} {activeStage.underflowValveOpen !== false ? (isFr ? 'OUV' : 'OPEN') : (isFr ? 'FERM' : 'SHUT')}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedDecanterId(activeStage.id)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-mono font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                  isDark
                    ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
                    : 'bg-white hover:bg-slate-100 border-slate-300 text-slate-800'
                }`}
              >
                <Sliders className="w-3 h-3" />
                <span>Faceplate</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
