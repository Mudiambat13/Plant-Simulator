import React from 'react';
import { useSimulation } from '../../context/SimulationContext';
import { translations } from '../../i18n/translations';
import {
  X,
  Sliders,
  Power,
  ArrowUp,
  Activity,
  Gauge,
  Droplet,
  Layers,
  Sparkles,
  AlertTriangle,
  RotateCcw,
  Zap,
  Calculator,
  CheckCircle2,
  Lock,
  Unlock,
} from 'lucide-react';

export const DecanterFaceplateModal: React.FC = () => {
  const {
    state,
    language,
    selectedDecanterId,
    setSelectedDecanterId,
    setSelectedSection,
    updateDecanter,
    setDecanterManualFlow,
    setMasterAutoRatioEnabled,
    setTargetWashRatio,
    setManualWashWaterFlow,
  } = useSimulation();

  const t = translations[language];

  if (!selectedDecanterId) return null;

  const decanter = state.decanters.find(d => d.id === selectedDecanterId);
  if (!decanter) return null;

  const hasAlarm = state.alarms.some(a => a.equipmentId === decanter.id && !a.cleared);

  const handleTogglePump = () => {
    updateDecanter(decanter.id, {
      underflowPumpRunning: !decanter.underflowPumpRunning,
    });
  };

  const valveOpen = decanter.underflowValveOpen !== false;
  const handleToggleValve = () => {
    updateDecanter(decanter.id, {
      underflowValveOpen: !valveOpen,
    });
  };

  const handleToggleMode = () => {
    const newMode = decanter.controlMode === 'AUTO' ? 'MANUAL' : 'AUTO';
    updateDecanter(decanter.id, {
      controlMode: newMode,
      manualFlowSetpointM3h: decanter.underflowActualFlowM3h,
    });
  };

  const handleRakeLift = () => {
    // Lift rake to relieve torque
    updateDecanter(decanter.id, {
      rakeLiftMm: 250,
      rakeTorquePct: Math.max(20, decanter.rakeTorquePct * 0.65),
    });
  };

  const handleRakeLower = () => {
    updateDecanter(decanter.id, {
      rakeLiftMm: 0,
    });
  };

  // Controller error for display
  const controlError = decanter.bedLevelM - decanter.bedLevelSetpointM;

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
      <div className="bg-slate-900 border border-slate-700 rounded-lg shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col text-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-5 py-3.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 font-mono font-bold text-sm">
              0{decanter.stageNumber}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-100 tracking-wide font-mono">
                  {decanter.id} — {decanter.name}
                </h2>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                    decanter.status === 'RUNNING'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : decanter.status === 'WARNING'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                      : 'bg-rose-500/20 text-rose-300 border border-rose-500/30 animate-pulse'
                  }`}
                >
                  {decanter.status}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Étage {decanter.stageNumber} / 7 • Diamètre: {decanter.diameterM}m • Surface: {decanter.effectiveAreaM2.toFixed(0)}m²
              </p>
            </div>
          </div>

          {/* Decanter Stage Selector Pills */}
          <div className="flex items-center gap-1 bg-slate-900 p-1 rounded border border-slate-800">
            {state.decanters.map(d => (
              <button
                key={d.id}
                onClick={() => setSelectedDecanterId(d.id)}
                className={`px-2 py-0.5 rounded text-[11px] font-mono transition-colors ${
                  d.id === decanter.id
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {d.id.replace('CCD-', '')}
              </button>
            ))}
          </div>

          <button
            onClick={() => setSelectedDecanterId(null)}
            className="p-1.5 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto space-y-5">
          {/* Main Instrumentation & Control Loops */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* 1. PID Bed Level Controller Loop */}
            <div className="p-4 rounded bg-slate-950/80 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="text-xs font-mono font-bold text-amber-400 uppercase">
                  Régulation Niveau Lit (LIC-0{decanter.stageNumber})
                </span>
                <button
                  onClick={handleToggleMode}
                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold transition-colors ${
                    decanter.controlMode === 'AUTO'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-amber-600 text-slate-950'
                  }`}
                >
                  {decanter.controlMode}
                </button>
              </div>

              {/* Process Variable PV */}
              <div>
                <div className="flex justify-between text-xs text-slate-400 mb-1 font-mono">
                  <span>Mesure Niveau Lit (PV):</span>
                  <span className={`font-bold ${decanter.bedLevelM > 2.6 ? 'text-rose-400' : 'text-slate-100'}`}>
                    {decanter.bedLevelM.toFixed(2)} m
                  </span>
                </div>
                {/* Level Gauge Bar */}
                <div className="w-full h-3 rounded bg-slate-800 overflow-hidden relative">
                  <div
                    className={`h-full transition-all duration-300 ${
                      decanter.bedLevelM > 2.7 ? 'bg-rose-500' : decanter.bedLevelM > 2.2 ? 'bg-amber-500' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.min(100, (decanter.bedLevelM / 3.8) * 100)}%` }}
                  />
                  {/* Setpoint marker line */}
                  <div
                    className="absolute top-0 bottom-0 w-1 bg-white shadow-xs z-10"
                    style={{ left: `${(decanter.bedLevelSetpointM / 3.8) * 100}%` }}
                    title={`Setpoint: ${decanter.bedLevelSetpointM.toFixed(2)}m`}
                  />
                </div>
                <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-0.5">
                  <span>0.0 m</span>
                  <span>Consigne SP: {decanter.bedLevelSetpointM.toFixed(2)}m</span>
                  <span>3.8 m</span>
                </div>
              </div>

              {/* Setpoint Slider */}
              <div className="space-y-1">
                <label className="text-xs text-slate-300 flex justify-between">
                  <span>Consigne de Niveau (SP):</span>
                  <span className="font-mono text-amber-300 font-bold">{decanter.bedLevelSetpointM.toFixed(2)} m</span>
                </label>
                <input
                  type="range"
                  min="0.8"
                  max="3.0"
                  step="0.05"
                  value={decanter.bedLevelSetpointM}
                  onChange={e =>
                    updateDecanter(decanter.id, {
                      bedLevelSetpointM: parseFloat(e.target.value),
                    })
                  }
                  className="w-full accent-amber-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                />
              </div>

              {/* Controller Error */}
              <div className="flex justify-between items-center text-xs font-mono bg-slate-900 px-2.5 py-1.5 rounded border border-slate-800">
                <span className="text-slate-400">Écart Régulation (Error):</span>
                <span className={Math.abs(controlError) > 0.4 ? 'text-amber-400 font-bold' : 'text-slate-300'}>
                  {controlError > 0 ? `+${controlError.toFixed(2)}` : controlError.toFixed(2)} m
                </span>
              </div>
            </div>

            {/* 2. Slurry Underflow Pump Control */}
            <div className="p-4 rounded bg-slate-950/80 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <div>
                  <span className="text-xs font-mono font-bold text-amber-400 uppercase block">
                    Pompe Sousverse (P-0{decanter.stageNumber})
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">
                    Mode: {decanter.controlMode === 'MANUAL' ? 'MANUEL (Débit imposé)' : 'AUTOMATIQUE (Ratio & PID)'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleToggleMode}
                    className={`px-2 py-1 rounded text-[11px] font-mono font-bold transition-all border ${
                      decanter.controlMode === 'MANUAL'
                        ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-sm'
                        : 'bg-emerald-600/30 text-emerald-300 border-emerald-500/40 hover:bg-emerald-600/50'
                    }`}
                    title="Basculer entre Mode Manuel (débit fixe) et Mode Automatique (ratio)"
                  >
                    {decanter.controlMode === 'MANUAL' ? 'MODE MANUEL' : 'MODE AUTO'}
                  </button>
                  <button
                    onClick={handleTogglePump}
                    className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-mono font-bold transition-colors ${
                      decanter.underflowPumpRunning
                        ? 'bg-emerald-600/90 text-white hover:bg-emerald-500'
                        : 'bg-rose-600/90 text-white hover:bg-rose-500'
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                    <span>{decanter.underflowPumpRunning ? 'MARCHE' : 'ARRÊT'}</span>
                  </button>
                  <button
                    onClick={handleToggleValve}
                    className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-mono font-bold transition-colors ${
                      valveOpen
                        ? 'bg-cyan-600/80 text-white hover:bg-cyan-500'
                        : 'bg-rose-600/90 text-white hover:bg-rose-500'
                    }`}
                    title={`Vanne XV-0${decanter.stageNumber}`}
                  >
                    {valveOpen ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                    <span>XV-0{decanter.stageNumber} {valveOpen ? 'OUV' : 'FERM'}</span>
                  </button>
                </div>
              </div>

              {/* Pump actual flow & VFD speed */}
              <div className="grid grid-cols-2 gap-2 bg-slate-900 p-2.5 rounded border border-slate-800 font-mono">
                <div>
                  <span className="text-[10px] text-slate-400 block">Débit Réel Soutiré :</span>
                  <span className="text-emerald-300 font-bold text-sm">
                    {decanter.underflowActualFlowM3h.toFixed(1)} m³/h
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block">Vitesse Pompe (VFD) :</span>
                  <span className="text-amber-300 font-bold text-sm">
                    {decanter.underflowPumpSpeedPct.toFixed(0)} %
                  </span>
                </div>
              </div>

              {/* MANUAL FLOW CONTROLS */}
              {decanter.controlMode === 'MANUAL' ? (
                <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-300">
                      Fixation Manuelle du Débit :
                    </span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min="0"
                        max="800"
                        step="5"
                        value={Number(decanter.manualFlowSetpointM3h ?? decanter.underflowTargetFlowM3h).toFixed(0)}
                        onChange={e => {
                          const val = parseFloat(e.target.value) || 0;
                          setDecanterManualFlow(decanter.id, val);
                        }}
                        className="w-20 px-2 py-0.5 bg-slate-900 border border-amber-500/50 rounded text-right font-mono font-bold text-amber-300 text-sm focus:outline-none focus:border-amber-400"
                      />
                      <span className="text-xs font-mono text-slate-300">m³/h</span>
                    </div>
                  </div>

                  {/* Flow Slider */}
                  <input
                    type="range"
                    min="0"
                    max="800"
                    step="5"
                    value={decanter.manualFlowSetpointM3h ?? decanter.underflowTargetFlowM3h}
                    onChange={e => {
                      const val = parseFloat(e.target.value);
                      setDecanterManualFlow(decanter.id, val);
                    }}
                    className="w-full h-2 rounded-lg cursor-pointer accent-amber-400 bg-slate-800"
                  />

                  {/* Quick Preset Buttons */}
                  <div className="flex items-center gap-1.5 pt-1">
                    <span className="text-[10px] text-slate-400 font-mono">Paliers :</span>
                    {[250, 400, 519, 600, 720].map(preset => (
                      <button
                        key={preset}
                        onClick={() => setDecanterManualFlow(decanter.id, preset)}
                        className={`px-2 py-0.5 rounded text-[10px] font-mono border transition-colors ${
                          Math.round(decanter.manualFlowSetpointM3h ?? decanter.underflowTargetFlowM3h) === preset
                            ? 'bg-amber-500 text-slate-950 font-bold border-amber-400'
                            : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                  <p className="text-[10px] text-amber-200/80 font-mono italic">
                    En mode manuel, le débit imposé est maintenu quel que soit le niveau du lit.
                  </p>
                </div>
              ) : (
                /* AUTO MODE INFO & RATIO LINK */
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-emerald-300">
                      Régulation Automatique Active
                    </span>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono text-[10px] font-bold border border-emerald-500/30">
                      {state.masterAutoRatioEnabled ? 'RATIO GLOBAL' : 'PID NIVEAU'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {state.masterAutoRatioEnabled
                      ? `Le débit est calculé automatiquement pour équilibrer les solides entrants et la densité cible (50%), asservi au ratio de lavage global (W/Lu = ${state.targetWashRatio.toFixed(2)}). Tout marche de soi.`
                      : 'La pompe ajuste automatiquement sa vitesse via le régulateur PID pour stabiliser le lit de boue à sa consigne.'}
                  </p>
                  <div className="flex items-center justify-between pt-1 border-t border-emerald-500/20 text-[11px] font-mono text-slate-400">
                    <span>Consigne calculée : <strong className="text-emerald-300">{decanter.underflowTargetFlowM3h.toFixed(1)} m³/h</strong></span>
                    <button
                      onClick={handleToggleMode}
                      className="text-amber-400 hover:text-amber-300 underline text-[11px]"
                    >
                      Passer en Manuel
                    </button>
                  </div>
                </div>
              )}

              {/* Solids mass flow */}
              <div className="flex justify-between items-center text-xs font-mono bg-slate-900 px-2.5 py-1.5 rounded border border-slate-800">
                <span className="text-slate-400">Solides Soutirés :</span>
                <span className="text-amber-400 font-bold">
                  {decanter.underflowSolidsTph.toFixed(1)} t/h secs
                </span>
              </div>
            </div>

            {/* 3. Rake Mechanism & Torque Protection */}
            <div className="p-4 rounded bg-slate-950/80 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="text-xs font-mono font-bold text-amber-400 uppercase">
                  Mécanisme Râteau & Couple
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  {decanter.rakeSpeedRpm} tr/min
                </span>
              </div>

              {/* Torque Gauge */}
              <div>
                <div className="flex justify-between text-xs text-slate-400 mb-1 font-mono">
                  <span>Couple de Râclage (TT):</span>
                  <span
                    className={`font-bold ${
                      decanter.rakeTorquePct > 80
                        ? 'text-rose-400'
                        : decanter.rakeTorquePct > 65
                        ? 'text-amber-400'
                        : 'text-emerald-400'
                    }`}
                  >
                    {decanter.rakeTorquePct.toFixed(1)} %
                  </span>
                </div>
                <div className="w-full h-3 rounded bg-slate-800 overflow-hidden relative">
                  <div
                    className={`h-full transition-all duration-300 ${
                      decanter.rakeTorquePct > 80
                        ? 'bg-rose-500'
                        : decanter.rakeTorquePct > 65
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.min(100, decanter.rakeTorquePct)}%` }}
                  />
                  {/* Warning line at 65% */}
                  <div className="absolute top-0 bottom-0 w-0.5 bg-amber-400/80" style={{ left: '65%' }} />
                  {/* Trip line at 85% */}
                  <div className="absolute top-0 bottom-0 w-0.5 bg-rose-500" style={{ left: '85%' }} />
                </div>
                <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-0.5">
                  <span>0%</span>
                  <span>Alerte 65%</span>
                  <span>Déclenchement 85%</span>
                </div>
              </div>

              {/* Rake Lift Status & Controls */}
              <div className="pt-1">
                <div className="flex justify-between text-xs font-mono mb-2">
                  <span className="text-slate-400">Relevage Râteau:</span>
                  <span className="text-slate-200 font-bold">{decanter.rakeLiftMm} mm</span>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={handleRakeLift}
                    className="flex-1 flex items-center justify-center gap-1 py-1.5 px-2 rounded bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 border border-amber-600/40 text-xs font-medium transition-colors"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                    <span>Relever (+250mm)</span>
                  </button>
                  <button
                    onClick={handleRakeLower}
                    className="flex-1 py-1.5 px-2 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors"
                  >
                    Reposer (0mm)
                  </button>
                </div>
              </div>

              {/* Flocculant Dosage */}
              <div className="flex justify-between items-center text-xs font-mono bg-slate-900 px-2.5 py-1.5 rounded border border-slate-800">
                <span className="text-slate-400">Dosage Floculant:</span>
                <span className="text-cyan-400 font-bold">{decanter.flocculantDoseGpt} g/t</span>
              </div>
            </div>
          </div>

          {/* Metallurgical & Hydraulic State Details Grid */}
          <div className="p-4 rounded bg-slate-950/50 border border-slate-800">
            <h3 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider mb-3">
              Données Physico-Chimiques & Hydrauliques Étage
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
              <div className="p-2.5 rounded bg-slate-900/80 border border-slate-800/80">
                <span className="text-slate-500 block text-[10px]">Teneur Cuivre (Cu):</span>
                <span className="text-base font-bold text-cyan-300">
                  {decanter.cuConcentrationGl.toFixed(2)} g/L
                </span>
                <span className="text-[10px] text-slate-500 block mt-0.5">En solution cuve</span>
              </div>

              <div className="p-2.5 rounded bg-slate-900/80 border border-slate-800/80">
                <span className="text-slate-500 block text-[10px]">Teneur Cobalt (Co):</span>
                <span className="text-base font-bold text-blue-300">
                  {decanter.coConcentrationGl.toFixed(3)} g/L
                </span>
                <span className="text-[10px] text-slate-500 block mt-0.5">En solution cuve</span>
              </div>

              <div className="p-2.5 rounded bg-slate-900/80 border border-slate-800/80">
                <span className="text-slate-500 block text-[10px]">Débit Surverse (Ovf):</span>
                <span className="text-base font-bold text-emerald-300">
                  {decanter.overflowFlowM3h.toFixed(1)} m³/h
                </span>
                <span className="text-[10px] text-slate-500 block mt-0.5">Vers étage amont</span>
              </div>

              <div className="p-2.5 rounded bg-slate-900/80 border border-slate-800/80">
                <span className="text-slate-500 block text-[10px]">Clarté Surverse:</span>
                <span className="text-base font-bold text-slate-200">
                  {decanter.clarityNtu.toFixed(1)} NTU
                </span>
                <span className="text-[10px] text-slate-500 block mt-0.5">&lt; 30 NTU = Optimal</span>
              </div>

              <div className="p-2.5 rounded bg-slate-900/80 border border-slate-800/80">
                <span className="text-slate-500 block text-[10px]">Compaction Lit:</span>
                <span className="text-base font-bold text-amber-300">
                  {decanter.underflowDensityPct.toFixed(1)} %
                </span>
                <span className="text-[10px] text-slate-500 block mt-0.5">Solides en masse</span>
              </div>

              <div className="p-2.5 rounded bg-slate-900/80 border border-slate-800/80">
                <span className="text-slate-500 block text-[10px]">Inventaire Solides:</span>
                <span className="text-base font-bold text-slate-200">
                  {decanter.solidsInventoryTonnes.toFixed(1)} t
                </span>
                <span className="text-[10px] text-slate-500 block mt-0.5">Masse sèche dans cône</span>
              </div>

              <div className="p-2.5 rounded bg-slate-900/80 border border-slate-800/80">
                <span className="text-slate-500 block text-[10px]">Temps Séjour Liquide:</span>
                <span className="text-base font-bold text-slate-200">
                  {decanter.residenceTimeLiquidH.toFixed(2)} h
                </span>
                <span className="text-[10px] text-slate-500 block mt-0.5">V / Q_total</span>
              </div>

              <div className="p-2.5 rounded bg-slate-900/80 border border-slate-800/80">
                <span className="text-slate-500 block text-[10px]">Efficacité Étage:</span>
                <span className="text-base font-bold text-emerald-400">
                  {decanter.stageWashEfficiencyPct.toFixed(1)} %
                </span>
                <span className="text-[10px] text-slate-500 block mt-0.5">Efficacité de mélange</span>
              </div>
            </div>
          </div>

          {/* Special Wash Water Inflow Card for CCD-07 */}
          {decanter.stageNumber === 7 && (
            <div className="p-4 rounded bg-slate-950/90 border border-sky-500/40 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <div className="flex items-center gap-2">
                  <div className="p-1 rounded bg-sky-500/20 text-sky-400">
                    <Droplet className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-mono font-bold text-sky-300 uppercase block">
                      Arrivée d'Eau de Lavage & Ratio CCD-07
                    </span>
                    <span className="text-[10px] text-slate-400">
                      Entrée du courant de lavage à contre-courant (W)
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                      state.masterAutoRatioEnabled
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                        : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                    }`}
                  >
                    {state.masterAutoRatioEnabled ? 'MODE AUTO (RATIO)' : 'MODE MANUEL (FIXÉ)'}
                  </span>
                  <button
                    onClick={() => setMasterAutoRatioEnabled(!state.masterAutoRatioEnabled)}
                    className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-mono border border-slate-700"
                  >
                    Basculer en {state.masterAutoRatioEnabled ? 'Manuel' : 'Auto'}
                  </button>
                  <button
                    onClick={() => {
                      setSelectedDecanterId(null);
                      setSelectedSection('washRatio');
                    }}
                    className="flex items-center gap-1 px-2.5 py-1 rounded bg-sky-600 hover:bg-sky-500 text-white text-[10px] font-mono font-bold"
                  >
                    <Calculator className="w-3 h-3" />
                    <span>Calcul Détaillé [T, d, W]</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-mono">
                <div className="p-2.5 rounded bg-slate-900 border border-slate-800">
                  <span className="text-slate-400 block text-[10px]">Débit d'Eau de Lavage (W) :</span>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-base font-bold text-sky-300">
                      {state.inputs.washWaterFlowM3h.toFixed(0)} m³/h
                    </span>
                    {!state.masterAutoRatioEnabled && (
                      <input
                        type="number"
                        min="50"
                        max="1200"
                        step="10"
                        value={Math.round(state.inputs.washWaterFlowM3h)}
                        onChange={e => setManualWashWaterFlow(parseFloat(e.target.value) || 629)}
                        className="w-16 px-1 py-0.5 bg-slate-950 border border-amber-500/50 rounded text-center text-amber-300 text-xs"
                      />
                    )}
                  </div>
                </div>

                <div className="p-2.5 rounded bg-slate-900 border border-slate-800">
                  <span className="text-slate-400 block text-[10px]">Ratio Actuel (W / Lu) :</span>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-base font-bold text-emerald-300">
                      {state.kpis.washRatio.toFixed(2)} W/Lu
                    </span>
                    {state.masterAutoRatioEnabled && (
                      <input
                        type="number"
                        min="0.80"
                        max="2.50"
                        step="0.05"
                        value={state.targetWashRatio}
                        onChange={e => setTargetWashRatio(parseFloat(e.target.value) || 1.25)}
                        className="w-16 px-1 py-0.5 bg-slate-950 border border-emerald-500/50 rounded text-center text-emerald-300 text-xs"
                      />
                    )}
                  </div>
                </div>

                <div className="p-2.5 rounded bg-slate-900 border border-slate-800">
                  <span className="text-slate-400 block text-[10px]">Tonnage & Densité Sousverse :</span>
                  <span className="text-xs font-bold text-amber-300 block mt-1">
                    T = {decanter.underflowSolidsTph.toFixed(1)} t/h | d = {decanter.underflowDensityPct.toFixed(1)}% S
                  </span>
                  <span className="text-[10px] text-slate-500 block">
                    Liqueur Lu = {((decanter.underflowSolidsTph * (100 - decanter.underflowDensityPct)) / decanter.underflowDensityPct / 1.05).toFixed(1)} m³/h
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs">
          <span className="text-slate-500 font-mono">
            ID: {decanter.id} • Modèle Déterministe CSTR à Compaction Dynamique
          </span>
          <button
            onClick={() => setSelectedDecanterId(null)}
            className="px-4 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium transition-colors"
          >
            Fermer le Faceplate
          </button>
        </div>
      </div>
    </div>
  );
};
