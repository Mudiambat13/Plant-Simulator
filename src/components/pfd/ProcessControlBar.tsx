import React from 'react';
import { useSimulation } from '../../context/SimulationContext';
import {
  Sliders,
  CheckCircle2,
  AlertCircle,
  Layers,
  FlaskConical,
  Zap,
  Calculator,
  Droplets,
} from 'lucide-react';

export const ProcessControlBar: React.FC = () => {
  const {
    state,
    setMasterAutoRatioEnabled,
    setTargetWashRatio,
    setManualWashWaterFlow,
    setAllDecantersMode,
    setSelectedSection,
    updateGlobalInputs,
  } = useSimulation();

  const isAuto = state.masterAutoRatioEnabled;
  const washRatio = state.targetWashRatio;
  const currentRatio = state.kpis.washRatio;
  const washWaterFlow = state.inputs.washWaterFlowM3h;
  const feedFlow = state.inputs.feedFlowM3h ?? state.inputs.feedSlurryFlowM3h ?? 709.4;

  // Tailings underflow tonnage & density
  const ccd7 = state.decanters[6] || state.decanters[state.decanters.length - 1];
  const tailingsSolidsTph = state.kpis.tailingsSolidsTph || ccd7.underflowSolidsTph || state.inputs.feedSolidsTph;
  const tailingsDensityPct = state.kpis.tailingsSolidsPct || ccd7.underflowDensityPct || 50.0;

  const handleFeedFlowChange = (newVal: number) => {
    const clamped = Math.max(250.0, Math.min(1200.0, newVal));
    updateGlobalInputs({ feedFlowM3h: clamped, feedSlurryFlowM3h: clamped });
  };

  return (
    <div className="bg-slate-900 border-b border-slate-800 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs z-20 select-none">
      {/* 1. MASTER RATIO / WASH WATER CONTROLS */}
      <div className="flex items-center gap-3 flex-wrap">
        {/* Master Mode Toggle (Auto Ratio vs Manuel Lavage) */}
        <div className="flex items-center gap-2 bg-slate-950 p-1.5 px-3 rounded-md border border-slate-800">
          <span className="text-[11px] font-mono text-slate-400">RÉGULATION :</span>
          <button
            onClick={() => setMasterAutoRatioEnabled(!isAuto)}
            className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-mono font-bold transition-all border ${
              isAuto
                ? 'bg-emerald-600 text-white border-emerald-400 shadow-md shadow-emerald-950'
                : 'bg-amber-600 text-slate-950 border-amber-400'
            }`}
            title={isAuto ? 'Mode automatique actif : le ratio asservit le débit d\'eau' : 'Mode manuel actif : vous fixez directement le débit d\'eau de lavage'}
          >
            {isAuto ? <Zap className="w-3.5 h-3.5" /> : <Sliders className="w-3.5 h-3.5" />}
            <span>{isAuto ? 'MODE AUTO : RATIO ASSERVI' : 'MODE MANUEL : LAVAGE FIXÉ'}</span>
          </button>
        </div>

        {/* Dynamic Controls depending on mode */}
        {isAuto ? (
          /* MODE AUTO: Set target wash ratio */
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-md border bg-emerald-950/40 border-emerald-500/40 text-slate-100">
            <span className="text-[11px] font-mono font-semibold text-emerald-300">
              Consigne Ratio (W/Lu) :
            </span>
            <input
              type="number"
              min="0.80"
              max="2.50"
              step="0.05"
              value={washRatio}
              onChange={e => setTargetWashRatio(parseFloat(e.target.value) || 1.25)}
              className="w-16 px-1.5 py-0.5 bg-slate-900 border border-emerald-500/50 rounded font-mono font-bold text-center text-emerald-300 text-xs focus:outline-none focus:border-emerald-400"
            />
            <input
              type="range"
              min="0.80"
              max="2.20"
              step="0.05"
              value={washRatio}
              onChange={e => setTargetWashRatio(parseFloat(e.target.value))}
              className="w-20 h-1.5 rounded-lg cursor-pointer accent-emerald-400 bg-slate-800"
            />
            <span className="flex items-center gap-1 text-[11px] font-mono text-emerald-300 bg-emerald-500/20 px-2 py-0.5 rounded border border-emerald-500/30">
              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
              <span>Eau asservie : {washWaterFlow.toFixed(0)} m³/h</span>
            </span>
          </div>
        ) : (
          /* MODE MANUEL: Fix wash water flow directly */
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-md border bg-amber-950/40 border-amber-500/40 text-slate-100">
            <span className="text-[11px] font-mono font-semibold text-amber-300">
              Fixer Lavage (W) :
            </span>
            <input
              type="number"
              min="50"
              max="1200"
              step="10"
              value={Math.round(washWaterFlow)}
              onChange={e => setManualWashWaterFlow(parseFloat(e.target.value) || 629)}
              className="w-16 px-1.5 py-0.5 bg-slate-900 border border-amber-500/50 rounded font-mono font-bold text-center text-amber-300 text-xs focus:outline-none focus:border-amber-400"
            />
            <input
              type="range"
              min="150"
              max="1100"
              step="10"
              value={washWaterFlow}
              onChange={e => setManualWashWaterFlow(parseFloat(e.target.value))}
              className="w-20 h-1.5 rounded-lg cursor-pointer accent-amber-400 bg-slate-800"
            />
            <span className="text-[10px] font-mono text-amber-400/90">m³/h</span>
            <span className="flex items-center gap-1 text-[11px] font-mono text-amber-200 bg-amber-500/20 px-2 py-0.5 rounded border border-amber-500/30">
              <span>Ratio résultant : <strong>{currentRatio.toFixed(2)} W/Lu</strong></span>
            </span>
          </div>
        )}

        {/* FEED FLOW REGULATION [250, 1200] m3/h */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-md border border-amber-500/30 bg-amber-500/5 text-slate-200">
          <span className="text-[11px] font-mono font-semibold text-amber-300">
            Alim CCD :
          </span>
          <input
            type="number"
            min="250"
            max="1200"
            step="10"
            value={Math.round(feedFlow)}
            onChange={e => handleFeedFlowChange(parseFloat(e.target.value) || 250)}
            className="w-16 px-1.5 py-0.5 bg-slate-900 border border-amber-500/50 rounded font-mono font-bold text-center text-amber-300 text-xs focus:outline-none focus:border-amber-400"
          />
          <input
            type="range"
            min="250"
            max="1200"
            step="10"
            value={feedFlow}
            onChange={e => handleFeedFlowChange(parseFloat(e.target.value))}
            className="w-20 h-1.5 rounded-lg cursor-pointer accent-amber-400 bg-slate-800"
          />
          <span className="text-[10px] font-mono text-amber-400/80">m³/h [250-1200]</span>
        </div>

        {/* Button to open detailed Wash Ratio calculation modal */}
        <button
          onClick={() => setSelectedSection('washRatio')}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/30 text-sky-300 font-mono text-xs transition-colors"
          title="Ouvrir le détail du calcul de ratio intégrant Tonnage, Densité et Eau de lavage"
        >
          <Calculator className="w-3.5 h-3.5 text-sky-400" />
          <span>Calcul Ratio [T, d, W]</span>
        </button>
      </div>

      {/* 2. DIRECT PROCESS SECTION SHORTCUTS */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => setSelectedSection('feed')}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 font-mono text-xs transition-colors"
        >
          <Layers className="w-3.5 h-3.5 text-amber-400" />
          <span>Alimentation ({feedFlow.toFixed(0)} m³/h)</span>
        </button>

        <button
          onClick={() => setSelectedSection('neutralization')}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 font-mono text-xs transition-colors"
        >
          <FlaskConical className="w-3.5 h-3.5 text-emerald-400" />
          <span>Neutralisation 4 Bacs (pH {state.neutralizationSection.currentPh.toFixed(2)})</span>
        </button>
      </div>
    </div>
  );
};

