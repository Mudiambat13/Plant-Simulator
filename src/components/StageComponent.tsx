import React from 'react';
import { useSimulation } from '../context/SimulationContext';
import { DecanterState } from '../types/process';
import { SlurryPumpSvg, SlurryValveSvg } from './pfd/SlurryTransferIndicators';
import {
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  Power,
  AlertTriangle,
  CheckCircle2,
  OctagonAlert,
  Sliders,
  Zap,
  Lock,
  Unlock,
} from 'lucide-react';

export interface StageComponentProps {
  stageNumber?: number;
  decanterId?: string;
  decanter?: DecanterState;
  compact?: boolean;
  onSelect?: (id: string) => void;
}

export const StageComponent: React.FC<StageComponentProps> = ({
  stageNumber,
  decanterId,
  decanter: decanterProp,
  compact = false,
  onSelect,
}) => {
  const {
    state,
    language,
    selectedDecanterId,
    setSelectedDecanterId,
    updateDecanter,
    setDecanterManualFlow,
  } = useSimulation();

  const isFr = language === 'fr';

  const resolvedDecanter =
    decanterProp ||
    (decanterId ? state.decanters.find(d => d.id === decanterId) : undefined) ||
    (stageNumber ? state.decanters.find(d => d.stageNumber === stageNumber) : undefined) ||
    state.decanters[0];

  if (!resolvedDecanter) return null;

  const d = resolvedDecanter;
  const idx = d.stageNumber - 1;
  const prevDecanter = idx > 0 ? state.decanters[idx - 1] : null;
  const nextDecanter = idx < state.decanters.length - 1 ? state.decanters[idx + 1] : null;

  const isSelected = selectedDecanterId === d.id;

  const activeAlarms = state.alarms.filter(a => a.equipmentId === d.id && !a.cleared);
  const hasCriticalAlarm = activeAlarms.some(a => a.severity === 'CRITICAL');
  const hasWarningAlarm = activeAlarms.some(a => a.severity === 'WARNING');

  // Input 1: Slurry / Solids Feed (From TK-101 or previous stage underflow)
  const feedInSource = d.stageNumber === 1 ? 'TK-101' : `CCD-0${d.stageNumber - 1}`;
  const feedInFlowM3h = d.stageNumber === 1 ? state.inputs.feedSlurryFlowM3h : prevDecanter?.underflowActualFlowM3h ?? 0;
  const feedInSolidsTph = d.stageNumber === 1 ? state.inputs.feedSolidsTph : prevDecanter?.underflowSolidsTph ?? 0;
  const feedInCuGl = d.stageNumber === 1 ? state.inputs.feedCuGl : prevDecanter?.cuConcentrationGl ?? 0;
  const feedInCoGl = d.stageNumber === 1 ? state.inputs.feedCoGl : prevDecanter?.coConcentrationGl ?? 0;

  // Input 2: Counter-Current Liquid Feed (From next stage overflow or Fresh Wash Water on CCD-07)
  const washInSource = d.stageNumber === 7 ? (isFr ? 'Eau Lavage' : 'Wash Water') : `CCD-0${d.stageNumber + 1}`;
  const washInFlowM3h = d.stageNumber === 7 ? state.inputs.washWaterFlowM3h : nextDecanter?.overflowFlowM3h ?? 0;
  const washInCuGl = d.stageNumber === 7 ? state.inputs.washWaterCuGl : nextDecanter?.cuConcentrationGl ?? 0;
  const washInCoGl = d.stageNumber === 7 ? state.inputs.washWaterCoGl : nextDecanter?.coConcentrationGl ?? 0;

  // Output 1: Overflow Liquor (To PLS/SX-EW on CCD-01 or previous stage)
  const overflowTarget = d.stageNumber === 1 ? 'PLS → SX/EW' : `CCD-0${d.stageNumber - 1}`;

  // Output 2: Underflow Slurry (To next stage or TK-201 Neutralization on CCD-07)
  const underflowTarget = d.stageNumber === 7 ? 'TK-201 Neut.' : `CCD-0${d.stageNumber + 1}`;

  // Concentration progress bars scaled against incoming feed concentrations
  const maxCuRef = Math.max(0.5, state.inputs.feedCuGl);
  const maxCoRef = Math.max(0.1, state.inputs.feedCoGl);
  const cuBarPct = Math.min(100, Math.max(2, (d.cuConcentrationGl / maxCuRef) * 100));
  const coBarPct = Math.min(100, Math.max(2, (d.coConcentrationGl / maxCoRef) * 100));

  // Bed height geometry for SVG cross-section
  const bedRatio = Math.min(1, Math.max(0.05, d.bedLevelM / 3.8));
  const bedPx = bedRatio * 48;
  const bedTopY = 74 - bedPx;
  const spTopY = 74 - Math.min(1, Math.max(0.05, d.bedLevelSetpointM / 3.8)) * 48;

  const handleOpenFaceplate = () => {
    if (onSelect) {
      onSelect(d.id);
    } else {
      setSelectedDecanterId(d.id);
    }
  };

  const renderStatus = () => {
    if (!d.underflowPumpRunning || d.status === 'STOPPED') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-rose-400 whitespace-nowrap">
          <OctagonAlert className="w-3.5 h-3.5 shrink-0" />
          <span>{isFr ? 'ARRÊT' : 'STOPPED'}</span>
        </span>
      );
    }
    if (hasCriticalAlarm || d.status === 'ALARM') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-rose-400 whitespace-nowrap">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>{isFr ? 'ALARME' : 'ALARM'}</span>
        </span>
      );
    }
    if (hasWarningAlarm || d.status === 'WARNING') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-amber-400 whitespace-nowrap">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>{isFr ? 'VIGILANCE' : 'WARNING'}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-emerald-400 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>{isFr ? 'NOMINAL' : 'RUNNING'}</span>
      </span>
    );
  };

  return (
    <div
      className={`rounded-lg bg-slate-900 border transition-colors flex flex-col justify-between ${
        hasCriticalAlarm
          ? 'border-rose-500/70'
          : isSelected
          ? 'border-amber-400/80'
          : hasWarningAlarm
          ? 'border-amber-500/50'
          : 'border-slate-800 hover:border-slate-700'
      }`}
    >
      {/* 1. Stage Header */}
      <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
            <span className="font-bold text-slate-100 text-sm">{d.id}</span>
            <span aria-hidden="true">·</span>
            <span>{isFr ? `Étage ${d.stageNumber}/7` : `Stage ${d.stageNumber}/7`}</span>
          </div>
          <div className="mt-0.5">{renderStatus()}</div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() =>
              updateDecanter(d.id, {
                controlMode: d.controlMode === 'AUTO' ? 'MANUAL' : 'AUTO',
              })
            }
            className={`px-2.5 py-1 rounded text-[11px] font-mono font-semibold border transition-colors whitespace-nowrap shrink-0 ${
              d.controlMode === 'MANUAL'
                ? 'bg-amber-500/15 text-amber-300 border-amber-500/40 hover:bg-amber-500/25'
                : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/25'
            }`}
            title={isFr ? 'Basculer AUTO / MANUEL' : 'Toggle AUTO / MANUAL'}
          >
            {d.controlMode === 'MANUAL' ? 'MAN' : 'AUTO'}
          </button>

          <button
            type="button"
            onClick={() =>
              updateDecanter(d.id, {
                underflowPumpRunning: !d.underflowPumpRunning,
              })
            }
            className={`p-1.5 rounded border transition-colors ${
              d.underflowPumpRunning
                ? 'bg-slate-950 border-slate-700 text-emerald-400 hover:border-rose-500/50 hover:text-rose-400'
                : 'bg-rose-950/40 border-rose-500/50 text-rose-400 hover:bg-emerald-950/40 hover:text-emerald-400'
            }`}
            title={isFr ? `Pompe P-0${d.stageNumber} Marche/Arrêt` : `Pump P-0${d.stageNumber} Start/Stop`}
          >
            <Power className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() =>
              updateDecanter(d.id, {
                underflowValveOpen: d.underflowValveOpen === false,
              })
            }
            className={`p-1.5 rounded border transition-colors ${
              d.underflowValveOpen !== false
                ? 'bg-slate-950 border-slate-700 text-cyan-400 hover:border-rose-500/50 hover:text-rose-400'
                : 'bg-rose-950/40 border-rose-500/50 text-rose-400 hover:bg-emerald-950/40 hover:text-emerald-400'
            }`}
            title={isFr ? `Vanne XV-0${d.stageNumber} Ouvert/Fermé` : `Valve XV-0${d.stageNumber} Open/Closed`}
          >
            {d.underflowValveOpen !== false ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* 2. Body */}
      <div className="p-4 space-y-3 flex-1">
        {/* INPUT FLOW INDICATORS */}
        <div className="space-y-1.5">
          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
            {isFr ? 'Flux Entrants (Inputs)' : 'Input Flows'}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {/* Input 1: Slurry / Solids In */}
            <div className="p-2 rounded bg-slate-950 border border-slate-800 font-mono">
              <div className="flex items-center justify-between text-[10px] text-amber-400">
                <span className="inline-flex items-center gap-1 truncate">
                  <ArrowRight className="w-3 h-3 shrink-0" />
                  <span>{feedInSource}</span>
                </span>
                <span className="text-slate-500">{isFr ? 'Pulpe' : 'Slurry'}</span>
              </div>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="text-sm font-bold text-slate-100 tabular-nums">
                  {feedInFlowM3h.toFixed(1)}
                </span>
                <span className="text-[10px] text-slate-400">m³/h</span>
              </div>
              <div className="mt-0.5 text-[10px] text-slate-400 tabular-nums truncate">
                {feedInSolidsTph.toFixed(1)} t/h · {feedInCuGl.toFixed(2)} g/L Cu
              </div>
            </div>

            {/* Input 2: Wash Liquor In */}
            <div className="p-2 rounded bg-slate-950 border border-slate-800 font-mono">
              <div className="flex items-center justify-between text-[10px] text-cyan-400">
                <span className="inline-flex items-center gap-1 truncate">
                  <ArrowLeft className="w-3 h-3 shrink-0" />
                  <span>{washInSource}</span>
                </span>
                <span className="text-slate-500">{isFr ? 'Lavage' : 'Wash'}</span>
              </div>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="text-sm font-bold text-slate-100 tabular-nums">
                  {washInFlowM3h.toFixed(1)}
                </span>
                <span className="text-[10px] text-slate-400">m³/h</span>
              </div>
              <div className="mt-0.5 text-[10px] text-slate-400 tabular-nums truncate">
                {washInCuGl.toFixed(2)} Cu · {washInCoGl.toFixed(3)} Co
              </div>
            </div>
          </div>
        </div>

        {/* STAGE VESSEL + CURRENT CONCENTRATION LEVELS */}
        <div className="p-2.5 rounded bg-slate-950 border border-slate-800 grid grid-cols-12 gap-3 items-center">
          {/* Cross-section SVG */}
          <div className="col-span-5 flex flex-col items-center">
            <svg viewBox="0 0 110 92" className="w-full max-w-[110px] h-20 select-none">
              <defs>
                <linearGradient id={`mud-${d.id}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#d97706" stopOpacity="0.55" />
                  <stop offset="100%" stopColor="#78350f" stopOpacity="0.9" />
                </linearGradient>
              </defs>
              {/* Tank liquor zone */}
              <path
                d="M 10 18 L 100 18 L 100 54 L 62 76 L 48 76 L 10 54 Z"
                fill="#083344"
                fillOpacity="0.45"
                stroke="#475569"
                strokeWidth="1.2"
              />
              {/* Mud bed zone */}
              <clipPath id={`clip-${d.id}`}>
                <path d="M 10 18 L 100 18 L 100 54 L 62 76 L 48 76 L 10 54 Z" />
              </clipPath>
              <rect
                x="10"
                y={bedTopY}
                width="90"
                height={80 - bedTopY}
                fill={`url(#mud-${d.id})`}
                clipPath={`url(#clip-${d.id})`}
              />
              {/* Setpoint reference line */}
              <line
                x1="14"
                y1={spTopY}
                x2="96"
                y2={spTopY}
                stroke="#34d399"
                strokeWidth="1"
                strokeDasharray="3 2"
              />
              {/* Rake shaft & arms */}
              <line x1="55" y1="8" x2="55" y2="72" stroke="#94a3b8" strokeWidth="1.6" />
              <line x1="25" y1="56" x2="55" y2="72" stroke="#cbd5e1" strokeWidth="1.4" />
              <line x1="85" y1="56" x2="55" y2="72" stroke="#cbd5e1" strokeWidth="1.4" />
              {/* Feedwell */}
              <rect x="44" y="14" width="22" height="16" fill="#0f172a" stroke="#64748b" strokeWidth="1" />
              {/* Underflow discharge spool + Animated Pump & Valve */}
              <line
                x1="55"
                y1="84"
                x2="104"
                y2="84"
                stroke={d.underflowPumpRunning && d.underflowValveOpen !== false ? '#f59e0b' : '#ef4444'}
                strokeWidth="2"
                strokeDasharray="3 2"
              />
              <SlurryPumpSvg
                cx={55}
                cy={84}
                running={d.underflowPumpRunning}
                speedPct={d.underflowPumpSpeedPct}
                simRunning={state.isRunning}
                scale={0.6}
                showLabel={false}
              />
              <SlurryValveSvg
                cx={85}
                cy={84}
                open={d.underflowValveOpen !== false}
                blockedAlert={d.underflowPumpRunning && d.underflowValveOpen === false}
                simRunning={state.isRunning && d.underflowPumpRunning && d.underflowValveOpen !== false}
                scale={0.62}
                showTag={false}
              />
            </svg>
            <div className="text-[10px] font-mono text-slate-400 tabular-nums text-center">
              LT {d.bedLevelM.toFixed(2)}m · TT {d.rakeTorquePct.toFixed(0)}%
            </div>
          </div>

          {/* Current Concentration Levels */}
          <div className="col-span-7 space-y-2 font-mono">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">
              {isFr ? 'Concentrations Cu / Co' : 'Concentration Levels'}
            </div>

            {/* Cu concentration */}
            <div>
              <div className="flex items-baseline justify-between text-xs">
                <span className="text-slate-400">Cu</span>
                <span className="font-bold text-cyan-300 tabular-nums">
                  {d.cuConcentrationGl.toFixed(2)} <span className="text-[10px] font-normal text-slate-400">g/L</span>
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full rounded bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-cyan-400 transition-all duration-200"
                  style={{ width: `${cuBarPct}%` }}
                />
              </div>
            </div>

            {/* Co concentration */}
            <div>
              <div className="flex items-baseline justify-between text-xs">
                <span className="text-slate-400">Co</span>
                <span className="font-bold text-indigo-300 tabular-nums">
                  {d.coConcentrationGl.toFixed(3)} <span className="text-[10px] font-normal text-slate-400">g/L</span>
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full rounded bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-indigo-400 transition-all duration-200"
                  style={{ width: `${coBarPct}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5 tabular-nums">
              <span>{isFr ? 'Eff. Lavage' : 'Wash Eff.'}: {d.stageWashEfficiencyPct.toFixed(1)}%</span>
              <span>{d.clarityNtu.toFixed(0)} NTU</span>
            </div>
          </div>
        </div>

        {/* OUTPUT FLOW INDICATORS */}
        <div className="space-y-1.5">
          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
            {isFr ? 'Flux Sortants (Outputs)' : 'Output Flows'}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {/* Output 1: Overflow Out */}
            <div className="p-2 rounded bg-slate-950 border border-slate-800 font-mono">
              <div className="flex items-center justify-between text-[10px] text-emerald-400">
                <span className="inline-flex items-center gap-1 truncate">
                  <ArrowLeft className="w-3 h-3 shrink-0" />
                  <span>{overflowTarget}</span>
                </span>
                <span className="text-slate-500">OVF</span>
              </div>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="text-sm font-bold text-slate-100 tabular-nums">
                  {d.overflowFlowM3h.toFixed(1)}
                </span>
                <span className="text-[10px] text-slate-400">m³/h</span>
              </div>
              <div className="mt-0.5 text-[10px] text-slate-400 tabular-nums truncate">
                {d.cuConcentrationGl.toFixed(2)} Cu · {d.overflowSolidsTph.toFixed(2)} t/h sol
              </div>
            </div>

            {/* Output 2: Underflow Out */}
            <div className="p-2 rounded bg-slate-950 border border-slate-800 font-mono">
              <div className="flex items-center justify-between text-[10px] text-amber-400">
                <span className="inline-flex items-center gap-1 truncate">
                  <ArrowRight className="w-3 h-3 shrink-0" />
                  <span>{underflowTarget}</span>
                </span>
                <span className="text-slate-500">UND</span>
              </div>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="text-sm font-bold text-slate-100 tabular-nums">
                  {d.underflowActualFlowM3h.toFixed(1)}
                </span>
                <span className="text-[10px] text-slate-400">m³/h</span>
              </div>
              <div className="mt-0.5 text-[10px] text-slate-400 tabular-nums truncate">
                {d.underflowSolidsTph.toFixed(1)} t/h · {d.underflowDensityPct.toFixed(1)}% S
              </div>
            </div>
          </div>
        </div>

        {/* Manual / Auto Underflow Setpoint Bar */}
        {!compact && (
          <div className="p-2 rounded bg-slate-950 border border-slate-800 space-y-1.5 font-mono">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-400 flex items-center gap-1">
                {d.controlMode === 'MANUAL' ? (
                  <Sliders className="w-3 h-3 text-amber-400" />
                ) : (
                  <Zap className="w-3 h-3 text-emerald-400" />
                )}
                <span>
                  {d.controlMode === 'MANUAL'
                    ? isFr
                      ? 'Consigne Manuelle P-0' + d.stageNumber
                      : `Manual Flow P-0${d.stageNumber}`
                    : isFr
                    ? `Régulation Auto (SP ${d.bedLevelSetpointM.toFixed(2)}m)`
                    : `Auto PID (SP ${d.bedLevelSetpointM.toFixed(2)}m)`}
                </span>
              </span>
              <span className="text-slate-200 font-semibold tabular-nums">
                {d.underflowActualFlowM3h.toFixed(1)} m³/h
              </span>
            </div>

            {d.controlMode === 'MANUAL' && (
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min="80"
                  max="800"
                  step="10"
                  value={d.manualFlowSetpointM3h}
                  onChange={e => setDecanterManualFlow(d.id, parseFloat(e.target.value))}
                  className="flex-1 h-1.5 rounded-lg cursor-pointer accent-amber-400 bg-slate-800"
                />
                <input
                  type="number"
                  min="0"
                  max="800"
                  step="10"
                  value={Math.round(d.manualFlowSetpointM3h)}
                  onChange={e => setDecanterManualFlow(d.id, parseFloat(e.target.value) || 0)}
                  className="w-16 px-1.5 py-0.5 bg-slate-900 border border-slate-700 rounded text-xs text-amber-300 font-bold text-center tabular-nums"
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* 3. Footer Action */}
      <div className="px-4 py-2.5 border-t border-slate-800 flex items-center justify-between gap-2">
        <span className="text-[11px] font-mono text-slate-400 tabular-nums">
          τ: {d.residenceTimeLiquidH.toFixed(1)}h · VFD {d.underflowPumpSpeedPct.toFixed(0)}%
        </span>
        <button
          type="button"
          onClick={handleOpenFaceplate}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-slate-200 text-xs font-mono font-medium transition-colors whitespace-nowrap shrink-0"
        >
          <span>{isFr ? 'Faceplate' : 'Open Faceplate'}</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
