import React, { useState } from 'react';
import { useSimulation } from '../../context/SimulationContext';
import {
  ArrowLeft,
  ArrowRight,
  Droplets,
  Layers,
  Power,
  Sliders,
} from 'lucide-react';

type PipelineMetricMode = 'dual' | 'cu' | 'co' | 'flows';

export const CcdPipelineSection: React.FC = () => {
  const {
    state,
    language,
    setSelectedDecanterId,
    setSelectedSection,
    updateDecanter,
  } = useSimulation();

  const isFr = language === 'fr';
  const [selectedStage, setSelectedStage] = useState<number>(1);
  const [metricMode, setMetricMode] = useState<PipelineMetricMode>('dual');

  const decanters = state.decanters;
  const { inputs, kpis } = state;

  const activeStage =
    decanters.find(d => d.stageNumber === selectedStage) ?? decanters[0];
  if (!activeStage) return null;

  const idx = activeStage.stageNumber - 1;
  const prevStage = idx > 0 ? decanters[idx - 1] : null;
  const nextStage = idx < decanters.length - 1 ? decanters[idx + 1] : null;

  // Compute incoming / outgoing stream metrics for the selected stage
  const slurryInLabel =
    activeStage.stageNumber === 1 ? 'TK-101 / LT-104' : `CCD-0${activeStage.stageNumber - 1}`;
  const slurryInFlow =
    activeStage.stageNumber === 1
      ? inputs.feedSlurryFlowM3h
      : prevStage?.underflowActualFlowM3h ?? 0;
  const slurryInSolids =
    activeStage.stageNumber === 1
      ? inputs.feedSolidsTph
      : prevStage?.underflowSolidsTph ?? 0;
  const slurryInLiq = Math.max(0, slurryInFlow - slurryInSolids / 2.9);
  const slurryInCu =
    activeStage.stageNumber === 1
      ? inputs.feedCuGl
      : prevStage?.cuConcentrationGl ?? 0;
  const slurryInCo =
    activeStage.stageNumber === 1
      ? inputs.feedCoGl
      : prevStage?.coConcentrationGl ?? 0;

  const washInLabel =
    activeStage.stageNumber === 7
      ? isFr
        ? 'BP-EAU Lavage'
        : 'BP-EAU Wash'
      : `CCD-0${activeStage.stageNumber + 1}`;
  const washInFlow =
    activeStage.stageNumber === 7
      ? inputs.washWaterFlowM3h
      : nextStage?.overflowFlowM3h ?? 0;
  const washInCu =
    activeStage.stageNumber === 7
      ? inputs.washWaterCuGl
      : nextStage?.cuConcentrationGl ?? 0;
  const washInCo =
    activeStage.stageNumber === 7
      ? inputs.washWaterCoGl
      : nextStage?.coConcentrationGl ?? 0;

  const ovfOutLabel =
    activeStage.stageNumber === 1 ? 'BP-PLS → SX' : `CCD-0${activeStage.stageNumber - 1}`;
  const undOutLabel =
    activeStage.stageNumber === 7 ? 'TK-201 Neut.' : `CCD-0${activeStage.stageNumber + 1}`;

  const activeUndLiq = Math.max(
    0,
    activeStage.underflowActualFlowM3h - activeStage.underflowSolidsTph / 2.9
  );
  const activeOvfCuKgH = activeStage.overflowFlowM3h * activeStage.cuConcentrationGl;
  const activeOvfCoKgH = activeStage.overflowFlowM3h * activeStage.coConcentrationGl;
  const activeUndCuKgH = activeUndLiq * activeStage.cuConcentrationGl;
  const activeUndCoKgH = activeUndLiq * activeStage.coConcentrationGl;

  // Overall PLS vs Tailings mass accounting for Copper and Cobalt
  const plsCuKgH = kpis.plsFlowM3h * kpis.plsCuGl;
  const plsCoKgH = kpis.plsFlowM3h * kpis.plsCoGl;
  const ccd7 = decanters[6] ?? activeStage;
  const tailLiqM3h = Math.max(
    0,
    ccd7.underflowActualFlowM3h - ccd7.underflowSolidsTph / 2.9
  );
  const tailCuKgH = tailLiqM3h * kpis.tailingsCuLossGl;
  const tailCoKgH = tailLiqM3h * kpis.tailingsCoLossGl;

  // Stage liquor tint gradient (rich emerald Cu/Co at CCD-01 -> clear sky blue at CCD-07)
  const stageLiquorTints = [
    '#059669',
    '#0d9488',
    '#0891b2',
    '#0284c7',
    '#0ea5e9',
    '#38bdf8',
    '#7dd3fc',
  ];

  // SVG Pipeline geometry
  const stageStartX = 160;
  const stageStepX = 122;
  const tankW = 86;
  const tankTopY = 92;
  const tankWallBottomY = 148;
  const tankConeBottomY = 176;

  // Chart coordinates for 7-Stage Cu & Co Washout Curve
  const chartW = 540;
  const chartH = 152;
  const padL = 44;
  const padR = 44;
  const padT = 18;
  const padB = 26;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const maxCuChart = Math.max(
    1,
    inputs.feedCuGl,
    ...decanters.map(d => d.cuConcentrationGl)
  );
  const maxCoChart = Math.max(
    0.2,
    inputs.feedCoGl,
    ...decanters.map(d => d.coConcentrationGl)
  );

  const stageX = (i: number) => padL + (i / 6) * plotW;
  const cuY = (val: number) => padT + plotH - (val / maxCuChart) * plotH;
  const coY = (val: number) => padT + plotH - (val / maxCoChart) * plotH;

  const cuPath = decanters
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${stageX(i).toFixed(1)} ${cuY(d.cuConcentrationGl).toFixed(1)}`)
    .join(' ');
  const coPath = decanters
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${stageX(i).toFixed(1)} ${coY(d.coConcentrationGl).toFixed(1)}`)
    .join(' ');

  return (
    <section
      aria-label={isFr ? 'Pipeline Décantation CCD 7 Étages' : '7-Stage CCD Process Pipeline'}
      className="bg-slate-900 border border-slate-800 rounded-lg p-4 space-y-4 text-slate-100"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2 font-mono">
              <h3 className="text-sm font-bold text-slate-100">
                {isFr
                  ? 'U-200 · PIPELINE DE DÉCANTATION CONTRE-COURANT (CCD-01 → CCD-07)'
                  : 'U-200 · 7-STAGE COUNTER-CURRENT DECANTATION PIPELINE (CCD-01 → CCD-07)'}
              </h3>
              <span className="text-xs text-slate-500">·</span>
              <span className="text-xs font-bold text-emerald-300 tabular-nums">
                Cu {kpis.cuRecoveryPct.toFixed(2)}%
              </span>
              <span className="text-xs text-slate-500">·</span>
              <span className="text-xs font-bold text-indigo-300 tabular-nums">
                Co {kpis.coRecoveryPct.toFixed(2)}%
              </span>
              <span className="text-xs text-slate-500">·</span>
              <span className="text-xs text-cyan-300 tabular-nums">
                W/Lu {kpis.washRatio.toFixed(2)}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {isFr
                ? 'Lavage contre-courant : surverses claires enrichies en Cu/Co vers BP-PLS (droite → gauche) et sousverses pulpe vers neutralisation (gauche → droite)'
                : 'Counter-current wash: Cu/Co-enriched overflows advancing right-to-left to BP-PLS and thickened slurry underflows moving left-to-right to neutralization'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Metric focus segmented switch */}
          <div className="flex items-center gap-1 p-0.5 bg-slate-950 rounded border border-slate-800 font-mono text-[11px]">
            {(
              [
                { id: 'dual', labelFr: 'Cu + Co', labelEn: 'Cu + Co' },
                { id: 'cu', labelFr: 'Cuivre', labelEn: 'Copper' },
                { id: 'co', labelFr: 'Cobalt', labelEn: 'Cobalt' },
                { id: 'flows', labelFr: 'Débits', labelEn: 'Flows' },
              ] as const
            ).map(m => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMetricMode(m.id)}
                className={`px-2.5 py-1 rounded font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  metricMode === m.id
                    ? 'bg-cyan-500 text-slate-950'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {isFr ? m.labelFr : m.labelEn}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setSelectedSection('washRatio')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 text-xs font-mono font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Droplets className="w-3.5 h-3.5" />
            <span>{isFr ? 'Régler Lavage' : 'Wash Controls'}</span>
          </button>
        </div>
      </div>

      {/* Main 7-Stage Pipeline Schematic SVG */}
      <div className="bg-[#070B14] border border-slate-800 rounded-lg p-3 overflow-x-auto">
        <svg
          viewBox="0 0 1160 315"
          className="w-full min-w-[920px] h-auto select-none"
          role="img"
          aria-label={
            isFr
              ? 'Schéma interactif du pipeline CCD à 7 étages pour la récupération Cu/Co'
              : 'Interactive 7-Stage CCD Pipeline Diagram for Copper and Cobalt Recovery'
          }
        >
          <defs>
            <style>
              {`
                @keyframes ccdPipelineDash {
                  from { stroke-dashoffset: 28; }
                  to { stroke-dashoffset: 0; }
                }
                .ccd-pipe-liquid {
                  stroke-dasharray: 8 6;
                  animation: ccdPipelineDash 1.05s linear infinite;
                  animation-play-state: ${state.isRunning ? 'running' : 'paused'};
                }
                .ccd-pipe-solid {
                  stroke-dasharray: 8 6;
                  animation: ccdPipelineDash 1.3s linear infinite;
                  animation-play-state: ${state.isRunning ? 'running' : 'paused'};
                }
                @media (prefers-reduced-motion: reduce) {
                  .ccd-pipe-liquid, .ccd-pipe-solid {
                    animation: none;
                  }
                }
              `}
            </style>
            <pattern id="ccdPipeGrid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path
                d="M 20 0 L 0 0 0 20"
                fill="none"
                stroke="#1e293b"
                strokeWidth="0.45"
                strokeOpacity="0.45"
              />
            </pattern>
            <linearGradient id="ccdShell" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#0f172a" />
              <stop offset="50%" stopColor="#1e293b" />
              <stop offset="100%" stopColor="#0b1120" />
            </linearGradient>
            <linearGradient id="ccdMud" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#d97706" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#78350f" stopOpacity="0.92" />
            </linearGradient>
            <marker
              id="ccdArrowAmber"
              viewBox="0 0 10 10"
              refX="7.5"
              refY="5"
              markerWidth="5"
              markerHeight="5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#f59e0b" />
            </marker>
            <marker
              id="ccdArrowCyan"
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
              id="ccdArrowEmerald"
              viewBox="0 0 10 10"
              refX="7.5"
              refY="5"
              markerWidth="5"
              markerHeight="5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#34d399" />
            </marker>
          </defs>

          {/* Blueprint Frame & Grid */}
          <rect x="2" y="2" width="1156" height="311" rx="4" fill="#070B14" stroke="#1e293b" />
          <rect x="4" y="4" width="1152" height="307" fill="url(#ccdPipeGrid)" />

          {/* Direction Legend Banner */}
          <text
            x="580"
            y="18"
            fill="#67e8f9"
            fontSize="8.5"
            fontWeight="bold"
            fontFamily="monospace"
            textAnchor="middle"
            letterSpacing="0.8"
          >
            {isFr
              ? '◀── SURVERSE LIQUEUR CONTRE-COURANT (RÉCUPÉRATION Cu / Co VERS BP-PLS)'
              : '◀── COUNTER-CURRENT LIQUOR OVERFLOW (Cu / Co RECOVERY TO BP-PLS)'}
          </text>
          <text
            x="580"
            y="302"
            fill="#fcd34d"
            fontSize="8.5"
            fontWeight="bold"
            fontFamily="monospace"
            textAnchor="middle"
            letterSpacing="0.8"
          >
            {isFr
              ? 'SOUSVERSE PULPE ÉPAISSIE (LAVAGE DES SOLIDES VERS NEUTRALISATION TK-201) ──▶'
              : 'THICKENED SLURRY UNDERFLOW TRAIN (SOLIDS WASHING TO NEUTRALIZATION TK-201) ──▶'}
          </text>

          {/* LEFT TERMINAL 1: PLS TO BP-PLS POND (TOP LEFT) */}
          <rect
            x="14"
            y="28"
            width="116"
            height="56"
            rx="4"
            fill="#06281e"
            stroke="#10b981"
            strokeWidth="1.4"
          />
          <text x="72" y="42" fill="#6ee7b7" fontSize="8.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
            PLS → BP-PLS
          </text>
          <text x="72" y="55" fill="#ffffff" fontSize="9.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
            {kpis.plsFlowM3h.toFixed(1)} m³/h
          </text>
          <text x="72" y="67" fill="#a7f3d0" fontSize="7.8" fontFamily="monospace" textAnchor="middle">
            Cu {kpis.plsCuGl.toFixed(2)} · Co {kpis.plsCoGl.toFixed(2)} g/L
          </text>
          <text x="72" y="78" fill="#34d399" fontSize="7.3" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
            Rec. {kpis.cuRecoveryPct.toFixed(1)}% / {kpis.coRecoveryPct.toFixed(1)}%
          </text>

          {/* CCD-01 Overflow -> BP-PLS */}
          <path
            d={`M ${stageStartX + 18} ${tankTopY} L ${stageStartX + 18} 54 L 134 54`}
            fill="none"
            stroke="#10b981"
            strokeWidth="3"
            className="ccd-pipe-liquid"
            markerEnd="url(#ccdArrowEmerald)"
          />

          {/* LEFT TERMINAL 2: FEED SLURRY FROM TK-101 / LT-104 (MID LEFT) */}
          <rect
            x="14"
            y="108"
            width="116"
            height="60"
            rx="4"
            fill="#241506"
            stroke="#f59e0b"
            strokeWidth="1.4"
          />
          <text x="72" y="122" fill="#fcd34d" fontSize="8.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
            TK-101 → CCD-01
          </text>
          <text x="72" y="135" fill="#ffffff" fontSize="9.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
            {inputs.feedSlurryFlowM3h.toFixed(0)} m³/h
          </text>
          <text x="72" y="148" fill="#fde68a" fontSize="7.8" fontFamily="monospace" textAnchor="middle">
            {inputs.feedSolidsTph.toFixed(0)} t/h · {inputs.feedSolidsDensityPct.toFixed(0)}% S
          </text>
          <text x="72" y="160" fill="#fbbf24" fontSize="7.5" fontFamily="monospace" textAnchor="middle">
            Cu {inputs.feedCuGl.toFixed(1)} · Co {inputs.feedCoGl.toFixed(2)} g/L
          </text>

          {/* Feed Pipe TK-101 -> CCD-01 Center Feedwell */}
          <path
            d={`M 130 132 L ${stageStartX + tankW / 2 - 4} 132 L ${stageStartX + tankW / 2 - 4} 102`}
            fill="none"
            stroke="#f59e0b"
            strokeWidth="3"
            className="ccd-pipe-solid"
            markerEnd="url(#ccdArrowAmber)"
          />

          {/* RIGHT TERMINAL 1: WASH WATER FROM BP-EAU (TOP RIGHT) */}
          <rect
            x="1032"
            y="28"
            width="114"
            height="56"
            rx="4"
            fill="#06202e"
            stroke="#22d3ee"
            strokeWidth="1.4"
          />
          <text x="1089" y="42" fill="#67e8f9" fontSize="8.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
            EAU LAVAGE (BP-EAU)
          </text>
          <text x="1089" y="55" fill="#ffffff" fontSize="9.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
            {inputs.washWaterFlowM3h.toFixed(1)} m³/h
          </text>
          <text x="1089" y="67" fill="#a5f3fc" fontSize="7.5" fontFamily="monospace" textAnchor="middle">
            Cu {inputs.washWaterCuGl.toFixed(2)} · Co {inputs.washWaterCoGl.toFixed(2)} g/L
          </text>
          <text x="1089" y="78" fill="#22d3ee" fontSize="7.3" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
            W/Lu {kpis.washRatio.toFixed(2)} · {(kpis.specificWashRatioM3PerTonne ?? 0).toFixed(2)} m³/t
          </text>

          {/* Wash Water Pipe BP-EAU -> CCD-07 */}
          <path
            d={`M 1032 54 L ${stageStartX + 6 * stageStepX + tankW - 14} 54 L ${stageStartX + 6 * stageStepX + tankW - 14} ${tankTopY - 2}`}
            fill="none"
            stroke="#22d3ee"
            strokeWidth="2.8"
            className="ccd-pipe-liquid"
            markerEnd="url(#ccdArrowCyan)"
          />

          {/* RIGHT TERMINAL 2: TAILINGS UNDERFLOW TO NEUTRALIZATION TK-201 (BOTTOM RIGHT) */}
          <rect
            x="1032"
            y="214"
            width="114"
            height="62"
            rx="4"
            fill="#1f1407"
            stroke="#d97706"
            strokeWidth="1.4"
          />
          <text x="1089" y="229" fill="#fcd34d" fontSize="8.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
            REJETS → TK-201
          </text>
          <text x="1089" y="242" fill="#ffffff" fontSize="9.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
            {kpis.tailingsUnderflowFlowM3h.toFixed(1)} m³/h
          </text>
          <text x="1089" y="255" fill="#fde68a" fontSize="7.5" fontFamily="monospace" textAnchor="middle">
            Cu {kpis.tailingsCuLossGl.toFixed(2)} · Co {kpis.tailingsCoLossGl.toFixed(3)} g/L
          </text>
          <text x="1089" y="268" fill="#fca5a5" fontSize="7.2" fontFamily="monospace" textAnchor="middle">
            -{tailCuKgH.toFixed(1)} Cu · -{tailCoKgH.toFixed(1)} Co kg/h
          </text>

          {/* INTER-STAGE PIPING: TOP OVERFLOW (RIGHT -> LEFT) & BOTTOM UNDERFLOW (LEFT -> RIGHT) */}
          {decanters.map((d, i) => {
            const xCurr = stageStartX + i * stageStepX;
            const cxCurr = xCurr + tankW / 2;

            // Inter-stage connection to next stage (i -> i+1)
            const xNext = stageStartX + (i + 1) * stageStepX;
            const cxNext = xNext + tankW / 2;
            const midX = (xCurr + tankW + xNext) / 2;

            const nextDec = decanters[i + 1];
            const bedTopY =
              tankConeBottomY -
              Math.min(1, Math.max(0.08, d.bedLevelM / 3.8)) *
                (tankConeBottomY - tankTopY - 12);
            const spY =
              tankConeBottomY -
              Math.min(1, Math.max(0.08, d.bedLevelSetpointM / 3.8)) *
                (tankConeBottomY - tankTopY - 12);
            const isSelected = activeStage.stageNumber === d.stageNumber;
            const hasAlarm = d.status === 'ALARM' || !d.underflowPumpRunning;

            return (
              <g key={d.id}>
                {/* 1. Counter-current Overflow from Stage i+1 -> Stage i (Right -> Left) */}
                {nextDec && (
                  <g>
                    <path
                      d={`M ${xNext + 16} ${tankTopY} L ${xNext + 16} 50 L ${xCurr + tankW - 14} 50 L ${xCurr + tankW - 14} ${tankTopY - 2}`}
                      fill="none"
                      stroke={stageLiquorTints[i]}
                      strokeWidth="2.5"
                      className="ccd-pipe-liquid"
                      markerEnd="url(#ccdArrowCyan)"
                    />
                    <rect
                      x={midX - 38}
                      y="28"
                      width="76"
                      height="32"
                      rx="2"
                      fill="#0b1322"
                      stroke="#1e3a5f"
                      strokeWidth="0.9"
                    />
                    <text
                      x={midX}
                      y="40"
                      fill="#e2e8f0"
                      fontSize="7.4"
                      fontWeight="bold"
                      fontFamily="monospace"
                      textAnchor="middle"
                    >
                      {nextDec.overflowFlowM3h.toFixed(0)} m³/h
                    </text>
                    <text
                      x={midX}
                      y="52"
                      fill={
                        metricMode === 'co'
                          ? '#a5b4fc'
                          : metricMode === 'flows'
                          ? '#67e8f9'
                          : '#6ee7b7'
                      }
                      fontSize="7"
                      fontFamily="monospace"
                      textAnchor="middle"
                    >
                      {metricMode === 'co'
                        ? `Co ${nextDec.coConcentrationGl.toFixed(2)} g/L`
                        : metricMode === 'cu'
                        ? `Cu ${nextDec.cuConcentrationGl.toFixed(2)} g/L`
                        : metricMode === 'flows'
                        ? `OVF 0${i + 2}→0${i + 1}`
                        : `${nextDec.cuConcentrationGl.toFixed(1)} / ${nextDec.coConcentrationGl.toFixed(2)}`}
                    </text>
                  </g>
                )}

                {/* 2. Thickener Vessel Cutaway (CCD-01..07) */}
                <g
                  onClick={() => setSelectedStage(d.stageNumber)}
                  onDoubleClick={() => setSelectedDecanterId(d.id)}
                  className="cursor-pointer"
                >
                  {/* Selection halo */}
                  {isSelected && (
                    <rect
                      x={xCurr - 5}
                      y={tankTopY - 16}
                      width={tankW + 10}
                      height={118}
                      rx="5"
                      fill="none"
                      stroke="#22d3ee"
                      strokeWidth="1.4"
                      strokeDasharray="4 2"
                    />
                  )}

                  {/* Stage Header Tag */}
                  <text
                    x={cxCurr}
                    y={tankTopY - 5}
                    fill={hasAlarm ? '#fb7185' : isSelected ? '#67e8f9' : '#e2e8f0'}
                    fontSize="8.8"
                    fontWeight="bold"
                    fontFamily="monospace"
                    textAnchor="middle"
                  >
                    {d.id}
                  </text>

                  {/* Outer Tank Silhouette (Cylinder + Conical Bottom) */}
                  <polygon
                    points={`${xCurr},${tankTopY} ${xCurr + tankW},${tankTopY} ${xCurr + tankW},${tankWallBottomY} ${cxCurr + 7},${tankConeBottomY} ${cxCurr - 7},${tankConeBottomY} ${xCurr},${tankWallBottomY}`}
                    fill="url(#ccdShell)"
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

                  {/* Clarified Liquor Zone */}
                  <polygon
                    points={`${xCurr + 2},${tankTopY + 5} ${xCurr + tankW - 2},${tankTopY + 5} ${xCurr + tankW - 2},${tankWallBottomY} ${cxCurr + 6},${tankConeBottomY - 2} ${cxCurr - 6},${tankConeBottomY - 2} ${xCurr + 2},${tankWallBottomY}`}
                    fill={stageLiquorTints[i]}
                    fillOpacity="0.28"
                  />

                  {/* Dynamic Mud Bed */}
                  <polygon
                    points={
                      bedTopY < tankWallBottomY
                        ? `${xCurr + 2},${bedTopY} ${xCurr + tankW - 2},${bedTopY} ${xCurr + tankW - 2},${tankWallBottomY} ${cxCurr + 6},${tankConeBottomY - 1} ${cxCurr - 6},${tankConeBottomY - 1} ${xCurr + 2},${tankWallBottomY}`
                        : `${xCurr + 8},${Math.min(tankConeBottomY - 4, bedTopY)} ${xCurr + tankW - 8},${Math.min(tankConeBottomY - 4, bedTopY)} ${cxCurr + 6},${tankConeBottomY - 1} ${cxCurr - 6},${tankConeBottomY - 1}`
                    }
                    fill="url(#ccdMud)"
                  />

                  {/* Setpoint Dashed Marker */}
                  <line
                    x1={xCurr + 4}
                    y1={spY}
                    x2={xCurr + tankW - 4}
                    y2={spY}
                    stroke="#34d399"
                    strokeWidth="0.9"
                    strokeDasharray="3 2"
                    opacity="0.7"
                  />

                  {/* Central Feedwell & Rake Drive */}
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

                  {/* In-vessel Live Cu/Co Telemetry */}
                  <text
                    x={cxCurr}
                    y={tankTopY + 34}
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
                    y={tankTopY + 46}
                    fill="#c7d2fe"
                    fontSize="7.6"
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
                    fontSize="7"
                    fontFamily="monospace"
                    textAnchor="middle"
                  >
                    LT {d.bedLevelM.toFixed(1)}m
                  </text>
                </g>

                {/* 3. Underflow Pump P-0i + Forward Slurry Pipe */}
                <line
                  x1={cxCurr}
                  y1={tankConeBottomY}
                  x2={cxCurr}
                  y2="242"
                  stroke="#f59e0b"
                  strokeWidth="2.5"
                />

                {/* Centrifugal Pump Symbol P-0i */}
                <circle
                  cx={cxCurr}
                  cy="214"
                  r="9"
                  fill="#0b1220"
                  stroke={d.underflowPumpRunning ? '#10b981' : '#ef4444'}
                  strokeWidth="1.6"
                />
                <text
                  x={cxCurr}
                  y="217"
                  fill={d.underflowPumpRunning ? '#6ee7b7' : '#fda4af'}
                  fontSize="6.5"
                  fontWeight="bold"
                  fontFamily="monospace"
                  textAnchor="middle"
                >
                  P{d.stageNumber}
                </text>

                {nextDec ? (
                  <g>
                    <path
                      d={`M ${cxCurr} 242 L ${midX + 2} 242 L ${midX + 2} 112 L ${cxNext - 8} 112`}
                      fill="none"
                      stroke="#f59e0b"
                      strokeWidth="2.4"
                      className="ccd-pipe-solid"
                      markerEnd="url(#ccdArrowAmber)"
                    />
                    <rect
                      x={midX - 36}
                      y="249"
                      width="72"
                      height="29"
                      rx="2"
                      fill="#1d1205"
                      stroke="#92400e"
                      strokeWidth="0.9"
                    />
                    <text
                      x={midX}
                      y="261"
                      fill="#fde68a"
                      fontSize="7.4"
                      fontWeight="bold"
                      fontFamily="monospace"
                      textAnchor="middle"
                    >
                      {d.underflowActualFlowM3h.toFixed(0)} m³/h
                    </text>
                    <text
                      x={midX}
                      y="272"
                      fill="#fbbf24"
                      fontSize="6.9"
                      fontFamily="monospace"
                      textAnchor="middle"
                    >
                      {d.underflowDensityPct.toFixed(0)}%S · {d.underflowPumpSpeedPct.toFixed(0)}%
                    </text>
                  </g>
                ) : (
                  /* CCD-07 Underflow -> TK-201 Neutralization */
                  <path
                    d={`M ${cxCurr} 242 L 1030 242`}
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="2.8"
                    className="ccd-pipe-solid"
                    markerEnd="url(#ccdArrowAmber)"
                  />
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Bottom Split: Cu/Co Washout Recovery Profile Chart + Selected Stage Flow Balance */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        {/* Left (7 cols): Dual-Species Cu/Co Washout Curve & Recovery Summary */}
        <div className="xl:col-span-7 bg-slate-950 border border-slate-800 rounded-lg p-3.5 flex flex-col justify-between space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-mono font-bold text-slate-200 uppercase tracking-wider">
                {isFr
                  ? 'Profil de Lavage Contre-Courant Cu²⁺ & Co²⁺ (Étages 1 → 7)'
                  : 'Counter-Current Cu²⁺ & Co²⁺ Concentration Decay (Stages 1 → 7)'}
              </h4>
              <p className="text-[11px] text-slate-400 font-mono">
                {isFr
                  ? 'Cliquez sur un nœud pour inspecter les flux entrants/sortants de l’étage'
                  : 'Click any stage node to inspect inter-stage inflow/outflow balance'}
              </p>
            </div>
            <div className="flex items-center gap-3 font-mono text-[11px]">
              <span className="text-emerald-300 font-semibold">— Cu²⁺ (g/L)</span>
              <span className="text-indigo-300 font-semibold">- - Co²⁺ (g/L)</span>
            </div>
          </div>

          <div className="w-full overflow-x-auto">
            <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full min-w-[440px] h-[155px] select-none">
              {/* Grid lines */}
              {[0, 0.25, 0.5, 0.75, 1].map(frac => {
                const gy = padT + plotH * (1 - frac);
                return (
                  <g key={frac}>
                    <line
                      x1={padL}
                      y1={gy}
                      x2={chartW - padR}
                      y2={gy}
                      stroke="#1e293b"
                      strokeWidth="0.9"
                    />
                    <text
                      x={padL - 6}
                      y={gy + 3}
                      fill="#6ee7b7"
                      fontSize="8"
                      fontFamily="monospace"
                      textAnchor="end"
                    >
                      {(maxCuChart * frac).toFixed(1)}
                    </text>
                    <text
                      x={chartW - padR + 6}
                      y={gy + 3}
                      fill="#a5b4fc"
                      fontSize="8"
                      fontFamily="monospace"
                      textAnchor="start"
                    >
                      {(maxCoChart * frac).toFixed(2)}
                    </text>
                  </g>
                );
              })}

              {/* Vertical hairline for selected stage */}
              <line
                x1={stageX(activeStage.stageNumber - 1)}
                y1={padT}
                x2={stageX(activeStage.stageNumber - 1)}
                y2={padT + plotH}
                stroke="#22d3ee"
                strokeWidth="1"
                strokeDasharray="3 3"
              />

              {/* Copper & Cobalt Curves */}
              <path d={cuPath} fill="none" stroke="#10b981" strokeWidth="2.4" />
              <path
                d={coPath}
                fill="none"
                stroke="#818cf8"
                strokeWidth="2.2"
                strokeDasharray="5 3"
              />

              {/* Stage Nodes */}
              {decanters.map((d, i) => {
                const cx = stageX(i);
                const cyCu = cuY(d.cuConcentrationGl);
                const cyCo = coY(d.coConcentrationGl);
                const sel = d.stageNumber === activeStage.stageNumber;
                return (
                  <g
                    key={d.id}
                    onClick={() => setSelectedStage(d.stageNumber)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={cx}
                      cy={cyCu}
                      r={sel ? 5 : 3.5}
                      fill={sel ? '#34d399' : '#10b981'}
                      stroke="#020617"
                      strokeWidth="1.4"
                    />
                    <circle
                      cx={cx}
                      cy={cyCo}
                      r={sel ? 4.5 : 3.2}
                      fill={sel ? '#a5b4fc' : '#818cf8'}
                      stroke="#020617"
                      strokeWidth="1.4"
                    />
                    <text
                      x={cx}
                      y={chartH - 7}
                      fill={sel ? '#22d3ee' : '#94a3b8'}
                      fontSize="8.5"
                      fontWeight={sel ? 'bold' : 'normal'}
                      fontFamily="monospace"
                      textAnchor="middle"
                    >
                      CCD-0{d.stageNumber}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Recovery Accounting Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-800 font-mono">
            <div>
              <div className="text-[10px] text-slate-400">
                {isFr ? 'Cu Récupéré (PLS)' : 'Cu Recovered (PLS)'}
              </div>
              <div className="text-sm font-bold text-emerald-300 tabular-nums">
                {plsCuKgH.toFixed(0)} <span className="text-[10px] font-normal text-slate-400">kg/h</span>
              </div>
              <div className="text-[10px] text-emerald-400 tabular-nums">
                {kpis.cuRecoveryPct.toFixed(2)}%
              </div>
            </div>

            <div>
              <div className="text-[10px] text-slate-400">
                {isFr ? 'Co Récupéré (PLS)' : 'Co Recovered (PLS)'}
              </div>
              <div className="text-sm font-bold text-indigo-300 tabular-nums">
                {plsCoKgH.toFixed(1)} <span className="text-[10px] font-normal text-slate-400">kg/h</span>
              </div>
              <div className="text-[10px] text-indigo-400 tabular-nums">
                {kpis.coRecoveryPct.toFixed(2)}%
              </div>
            </div>

            <div>
              <div className="text-[10px] text-slate-400">
                {isFr ? 'Perte Cu Sousverse' : 'Cu Tailings Loss'}
              </div>
              <div className="text-sm font-bold text-amber-300 tabular-nums">
                {tailCuKgH.toFixed(1)} <span className="text-[10px] font-normal text-slate-400">kg/h</span>
              </div>
              <div className="text-[10px] text-slate-400 tabular-nums">
                {kpis.tailingsCuLossGl.toFixed(3)} g/L
              </div>
            </div>

            <div>
              <div className="text-[10px] text-slate-400">
                {isFr ? 'Perte Co Sousverse' : 'Co Tailings Loss'}
              </div>
              <div className="text-sm font-bold text-slate-200 tabular-nums">
                {tailCoKgH.toFixed(2)} <span className="text-[10px] font-normal text-slate-400">kg/h</span>
              </div>
              <div className="text-[10px] text-slate-400 tabular-nums">
                {kpis.tailingsCoLossGl.toFixed(3)} g/L
              </div>
            </div>
          </div>
        </div>

        {/* Right (5 cols): Selected Stage Inter-Stage Flow & Recovery Detail */}
        <div className="xl:col-span-5 bg-slate-950 border border-slate-800 rounded-lg p-3.5 flex flex-col justify-between space-y-3 font-mono">
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
            <div>
              <div className="flex items-center gap-2 text-xs">
                <span className="font-bold text-cyan-300 text-sm">{activeStage.id}</span>
                <span className="text-slate-500">·</span>
                <span className="text-slate-300">
                  {isFr ? `Étage ${activeStage.stageNumber}/7` : `Stage ${activeStage.stageNumber}/7`}
                </span>
              </div>
              <div className="text-[11px] text-slate-400 tabular-nums mt-0.5">
                Cu {activeStage.cuConcentrationGl.toFixed(2)} g/L · Co {activeStage.coConcentrationGl.toFixed(3)} g/L · LT {activeStage.bedLevelM.toFixed(2)} m
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  updateDecanter(activeStage.id, {
                    underflowPumpRunning: !activeStage.underflowPumpRunning,
                  })
                }
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                  activeStage.underflowPumpRunning
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-rose-500/15 hover:border-rose-500/40 hover:text-rose-300'
                    : 'bg-rose-500/15 border-rose-500/40 text-rose-300 hover:bg-emerald-500/15 hover:text-emerald-300'
                }`}
              >
                <Power className="w-3 h-3" />
                <span>P-0{activeStage.stageNumber} {activeStage.underflowPumpRunning ? 'ON' : 'OFF'}</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedDecanterId(activeStage.id)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 transition-colors whitespace-nowrap shrink-0"
              >
                <Sliders className="w-3 h-3" />
                <span>{isFr ? 'Faceplate' : 'Faceplate'}</span>
              </button>
            </div>
          </div>

          {/* 4-Port Flow Matrix for Active Stage */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 rounded bg-slate-900 border border-slate-800">
              <div className="flex items-center gap-1 text-[10px] text-amber-400">
                <ArrowRight className="w-3 h-3 shrink-0" />
                <span>{isFr ? 'Pulpe Entrante' : 'Slurry In'} ({slurryInLabel})</span>
              </div>
              <div className="text-sm font-bold text-slate-100 tabular-nums mt-1">
                {slurryInFlow.toFixed(1)} <span className="text-[10px] font-normal text-slate-400">m³/h</span>
              </div>
              <div className="text-[10px] text-slate-400 tabular-nums">
                Cu {(slurryInLiq * slurryInCu).toFixed(1)} · Co {(slurryInLiq * slurryInCo).toFixed(1)} kg/h
              </div>
            </div>

            <div className="p-2.5 rounded bg-slate-900 border border-slate-800">
              <div className="flex items-center gap-1 text-[10px] text-cyan-400">
                <ArrowLeft className="w-3 h-3 shrink-0" />
                <span>{isFr ? 'Lavage Entrant' : 'Wash In'} ({washInLabel})</span>
              </div>
              <div className="text-sm font-bold text-slate-100 tabular-nums mt-1">
                {washInFlow.toFixed(1)} <span className="text-[10px] font-normal text-slate-400">m³/h</span>
              </div>
              <div className="text-[10px] text-slate-400 tabular-nums">
                Cu {(washInFlow * washInCu).toFixed(1)} · Co {(washInFlow * washInCo).toFixed(1)} kg/h
              </div>
            </div>

            <div className="p-2.5 rounded bg-slate-900 border border-slate-800">
              <div className="flex items-center gap-1 text-[10px] text-emerald-400">
                <ArrowLeft className="w-3 h-3 shrink-0" />
                <span>{isFr ? 'Surverse' : 'Overflow'} → {ovfOutLabel}</span>
              </div>
              <div className="text-sm font-bold text-emerald-300 tabular-nums mt-1">
                {activeStage.overflowFlowM3h.toFixed(1)} <span className="text-[10px] font-normal text-slate-400">m³/h</span>
              </div>
              <div className="text-[10px] text-slate-400 tabular-nums">
                Cu {activeOvfCuKgH.toFixed(1)} · Co {activeOvfCoKgH.toFixed(1)} kg/h
              </div>
            </div>

            <div className="p-2.5 rounded bg-slate-900 border border-slate-800">
              <div className="flex items-center gap-1 text-[10px] text-amber-300">
                <ArrowRight className="w-3 h-3 shrink-0" />
                <span>{isFr ? 'Sousverse' : 'Underflow'} → {undOutLabel}</span>
              </div>
              <div className="text-sm font-bold text-amber-300 tabular-nums mt-1">
                {activeStage.underflowActualFlowM3h.toFixed(1)} <span className="text-[10px] font-normal text-slate-400">m³/h</span>
              </div>
              <div className="text-[10px] text-slate-400 tabular-nums">
                Cu {activeUndCuKgH.toFixed(1)} · Co {activeUndCoKgH.toFixed(1)} kg/h ({activeStage.underflowDensityPct.toFixed(1)}% S)
              </div>
            </div>
          </div>

          {/* Quick Stage Selector Strip */}
          <div className="flex items-center justify-between gap-1 pt-1 border-t border-slate-800">
            {decanters.map(d => (
              <button
                key={d.id}
                type="button"
                onClick={() => setSelectedStage(d.stageNumber)}
                className={`flex-1 py-1 rounded text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  activeStage.stageNumber === d.stageNumber
                    ? 'bg-cyan-500 text-slate-950 font-bold'
                    : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                }`}
              >
                0{d.stageNumber}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
