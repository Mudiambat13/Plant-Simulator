import React from 'react';
import { useSimulation } from '../../context/SimulationContext';
import {
  X,
  Zap,
  Sliders,
  Droplets,
  Scale,
  Gauge,
  Info,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Calculator,
  Layers,
  Activity,
} from 'lucide-react';

export const WashRatioModal: React.FC = () => {
  const {
    state,
    selectedSection,
    setSelectedSection,
    setMasterAutoRatioEnabled,
    setTargetWashRatio,
    setManualWashWaterFlow,
  } = useSimulation();

  if (selectedSection !== 'washRatio') {
    return null;
  }

  const isAuto = state.masterAutoRatioEnabled;
  const currentRatio = state.kpis.washRatio;
  const targetRatio = state.targetWashRatio;
  const washWaterFlow = state.inputs.washWaterFlowM3h;

  // Underflow CCD-07 parameters (Tonnage & Density)
  const ccd7 = state.decanters[6] || state.decanters[state.decanters.length - 1];
  const tailingsSolidsTph = state.kpis.tailingsSolidsTph || ccd7.underflowSolidsTph || state.inputs.feedSolidsTph;
  const tailingsDensityPct = state.kpis.tailingsSolidsPct || ccd7.underflowDensityPct || 50.0;
  const densityFrac = Math.max(0.15, Math.min(0.70, tailingsDensityPct / 100.0));
  const liquidDensity = state.inputs.feedLiquidDensityTpm3 || 1.05;

  // Entrained underflow liquid Lu (m3/h)
  const tailingsLiquidM3h = state.kpis.tailingsLiquidM3h ?? ((tailingsSolidsTph * (1 - densityFrac)) / densityFrac / liquidDensity);
  const specificRatio = tailingsSolidsTph > 0 ? washWaterFlow / tailingsSolidsTph : 0;

  // Slurry specific gravity SG estimate from % solids
  const solidsSg = state.inputs.feedSolidsSG || 2.9;
  const pulpDensitySg = 100 / (tailingsDensityPct / solidsSg + (100 - tailingsDensityPct) / liquidDensity);

  // Auto wash calculated from current target ratio
  const autoCalculatedWash = Number((targetRatio * tailingsLiquidM3h).toFixed(1));

  // Determine metallurgical status of wash ratio
  const getRatioStatus = (r: number) => {
    if (r < 1.15) {
      return {
        label: 'Sous-lavage Critique',
        color: 'text-rose-400 bg-rose-500/20 border-rose-500/40',
        icon: AlertTriangle,
        desc: 'Pertes de cuivre et cobalt solubles élevées dans les résidus TSF.',
      };
    }
    if (r < 1.25) {
      return {
        label: 'Régime Économique',
        color: 'text-amber-400 bg-amber-500/20 border-amber-500/40',
        icon: Info,
        desc: 'Faible consommation d\'eau, légères pertes résiduelles acceptables.',
      };
    }
    if (r <= 1.65) {
      return {
        label: 'Zone Optimale Métallurgique',
        color: 'text-emerald-400 bg-emerald-500/20 border-emerald-500/40',
        icon: CheckCircle2,
        desc: 'Excellent compromis récupération métal / dilution PLS vers SX.',
      };
    }
    return {
      label: 'Sur-lavage / Dilution PLS',
      color: 'text-sky-400 bg-sky-500/20 border-sky-500/40',
      icon: Info,
      desc: 'Récupération maximale mais dilution excessive du PLS et surconsommation d\'eau.',
    };
  };

  const status = getRatioStatus(isAuto ? targetRatio : currentRatio);
  const StatusIcon = status.icon;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-700/80 rounded-lg shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden text-slate-100">
        {/* Header */}
        <div className="px-5 py-3.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded bg-sky-500/10 border border-sky-500/30 text-sky-400">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold font-mono text-slate-100 tracking-wide">
                  Régulation Ratio de Lavage & Eau de Lavage CCD-07
                </h2>
                <span
                  className={`px-2.5 py-0.5 rounded text-[10px] font-mono font-bold border flex items-center gap-1.5 ${
                    isAuto
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                      : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                  }`}
                >
                  {isAuto ? <Zap className="w-3 h-3 text-emerald-400" /> : <Sliders className="w-3 h-3 text-amber-400" />}
                  <span>{isAuto ? 'MODE AUTO : RATIO ASSERVI' : 'MODE MANUEL : LAVAGE FIXÉ'}</span>
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Calcul formel intégrant Tonnage (t/h), Densité (% solides) et Débit d'eau de lavage (m³/h)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Toggle Mode Button */}
            <button
              onClick={() => setMasterAutoRatioEnabled(!isAuto)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-mono font-bold transition-all border ${
                isAuto
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-400'
                  : 'bg-amber-600 hover:bg-amber-500 text-slate-950 border-amber-400'
              }`}
            >
              {isAuto ? <Zap className="w-3.5 h-3.5" /> : <Sliders className="w-3.5 h-3.5" />}
              <span>Passer en {isAuto ? 'Mode Manuel' : 'Mode Auto'}</span>
            </button>

            <button
              onClick={() => setSelectedSection(null)}
              className="p-1.5 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-5 text-xs font-mono">
          {/* 1. KEY EQUATION & PROCESS VARIABLES BANNER */}
          <div className="p-4 rounded-lg bg-slate-950/90 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-xs font-bold text-sky-400 uppercase flex items-center gap-1.5">
                <Scale className="w-4 h-4 text-sky-400" />
                Formule Hydrométallurgique du Ratio de Lavage (W / Lu)
              </span>
              <span className="text-[11px] text-slate-400">
                Étage de lavage CCD-07 (Lavage à contre-courant)
              </span>
            </div>

            {/* Visual Equation Card */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              {/* Tonnage */}
              <div className="p-3 rounded bg-slate-900/90 border border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase block mb-1">
                  1. Tonnage Solides (T)
                </span>
                <span className="text-lg font-bold text-amber-300 block">
                  {tailingsSolidsTph.toFixed(1)} <span className="text-xs font-normal text-slate-400">t/h</span>
                </span>
                <span className="text-[10px] text-slate-500 block mt-1">
                  Solides secs sousverse CCD-07 (Alim: {state.inputs.feedSolidsTph.toFixed(0)} t/h)
                </span>
              </div>

              {/* Densité */}
              <div className="p-3 rounded bg-slate-900/90 border border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase block mb-1">
                  2. Densité Sousverse (Cpu)
                </span>
                <span className="text-lg font-bold text-emerald-300 block">
                  {tailingsDensityPct.toFixed(1)} <span className="text-xs font-normal text-slate-400">% S</span>
                </span>
                <span className="text-[10px] text-slate-500 block mt-1">
                  d_pulpe: ~{pulpDensitySg.toFixed(2)} t/m³ | d_liq: {liquidDensity.toFixed(2)} t/m³
                </span>
              </div>

              {/* Liqueur Entraînée Lu */}
              <div className="p-3 rounded bg-slate-900/90 border border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase block mb-1">
                  3. Liqueur Sousverse (Lu)
                </span>
                <span className="text-lg font-bold text-cyan-300 block">
                  {tailingsLiquidM3h.toFixed(1)} <span className="text-xs font-normal text-slate-400">m³/h</span>
                </span>
                <span className="text-[10px] text-slate-500 block mt-1">
                  Lu = [T × (1 - Cpu)] / [Cpu × d_liq]
                </span>
              </div>

              {/* Eau de Lavage W & Ratio */}
              <div className="p-3 rounded bg-slate-900/90 border border-sky-500/30 bg-sky-950/20">
                <span className="text-[10px] text-sky-400 uppercase block mb-1">
                  4. Eau de Lavage (W)
                </span>
                <span className="text-lg font-bold text-sky-300 block">
                  {washWaterFlow.toFixed(0)} <span className="text-xs font-normal text-slate-400">m³/h</span>
                </span>
                <span className="text-[10px] text-sky-400/80 block mt-1">
                  Ratio: <strong>{currentRatio.toFixed(2)} W/Lu</strong> ({specificRatio.toFixed(2)} m³/t)
                </span>
              </div>
            </div>

            {/* Detailed math breakdown */}
            <div className="p-2.5 rounded bg-slate-900 border border-slate-800/80 text-[11px] text-slate-300 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-slate-400">Équation appliquée :</span>
                <span className="px-2 py-0.5 rounded bg-slate-950 font-bold text-amber-300 border border-slate-800">
                  Ratio (W/Lu) = W / Lu(T, Cpu) = [W × Cpu × d_liq] / [T × (100 - Cpu)]
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-slate-400">Valeurs en direct :</span>
                <span className="text-slate-200 font-mono">
                  [{washWaterFlow.toFixed(0)} × {tailingsDensityPct.toFixed(1)} × {liquidDensity.toFixed(2)}] / [{tailingsSolidsTph.toFixed(1)} × {(100 - tailingsDensityPct).toFixed(1)}] = <strong className="text-sky-300">{currentRatio.toFixed(2)}</strong>
                </span>
              </div>
            </div>
          </div>

          {/* 2. REGULATION CONTROL PANEL (AUTO vs MANUEL) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* MODE AUTO SECTION */}
            <div
              className={`p-4 rounded-lg border transition-all ${
                isAuto
                  ? 'bg-emerald-950/30 border-emerald-500/50 shadow-lg shadow-emerald-950/50 ring-1 ring-emerald-500/30'
                  : 'bg-slate-950/50 border-slate-800 opacity-60'
              }`}
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
                <div className="flex items-center gap-2">
                  <Zap className={`w-4 h-4 ${isAuto ? 'text-emerald-400' : 'text-slate-500'}`} />
                  <span className={`font-bold text-xs ${isAuto ? 'text-emerald-300' : 'text-slate-400'}`}>
                    MODE AUTOMATIQUE : ASSERVISSEMENT PAR RATIO
                  </span>
                </div>
                {!isAuto && (
                  <button
                    onClick={() => setMasterAutoRatioEnabled(true)}
                    className="px-2 py-0.5 rounded bg-slate-800 hover:bg-emerald-600 text-slate-300 hover:text-white text-[10px] transition-colors"
                  >
                    Activer
                  </button>
                )}
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-slate-300 font-medium">Consigne de Ratio Cible (W/Lu) :</span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min="0.80"
                      max="2.50"
                      step="0.05"
                      value={targetRatio}
                      onChange={e => setTargetWashRatio(parseFloat(e.target.value) || 1.25)}
                      className="w-20 px-2 py-1 bg-slate-900 border border-emerald-500/50 rounded font-bold text-center text-emerald-300 text-sm focus:outline-none focus:border-emerald-400"
                    />
                    <span className="text-slate-400 text-xs">W/Lu</span>
                  </div>
                </div>

                {/* Slider */}
                <input
                  type="range"
                  min="0.80"
                  max="2.20"
                  step="0.05"
                  value={targetRatio}
                  onChange={e => setTargetWashRatio(parseFloat(e.target.value))}
                  className="w-full h-2 rounded-lg cursor-pointer accent-emerald-400 bg-slate-800"
                />

                {/* Quick Presets */}
                <div className="flex items-center gap-1.5 flex-wrap pt-1">
                  <span className="text-[10px] text-slate-400">Paliers :</span>
                  {[1.10, 1.25, 1.35, 1.45, 1.60, 1.80].map(val => (
                    <button
                      key={val}
                      onClick={() => setTargetWashRatio(val)}
                      className={`px-2 py-0.5 rounded text-[10px] border transition-colors ${
                        Math.abs(targetRatio - val) < 0.02
                          ? 'bg-emerald-500 text-slate-950 font-bold border-emerald-400'
                          : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                      }`}
                    >
                      {val.toFixed(2)}
                    </button>
                  ))}
                </div>

                {/* Dynamic Auto Calculation Result */}
                <div className="p-3 rounded bg-slate-900/90 border border-emerald-500/30 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Débit Eau Asservi Calculé :</span>
                    <span className="text-emerald-300 font-bold text-sm">
                      {autoCalculatedWash.toFixed(1)} m³/h
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>Formule :</span>
                    <span>W = {targetRatio.toFixed(2)} × {tailingsLiquidM3h.toFixed(1)} m³/h (Lu)</span>
                  </div>
                  <p className="text-[10px] text-emerald-400/80 pt-1 italic">
                    « Tout marche de soi » : toute variation de tonnage (t/h) ou de densité (% S) ajuste instantanément le débit d'eau.
                  </p>
                </div>
              </div>
            </div>

            {/* MODE MANUEL SECTION */}
            <div
              className={`p-4 rounded-lg border transition-all ${
                !isAuto
                  ? 'bg-amber-950/30 border-amber-500/50 shadow-lg shadow-amber-950/50 ring-1 ring-amber-500/30'
                  : 'bg-slate-950/50 border-slate-800 opacity-60'
              }`}
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
                <div className="flex items-center gap-2">
                  <Sliders className={`w-4 h-4 ${!isAuto ? 'text-amber-400' : 'text-slate-500'}`} />
                  <span className={`font-bold text-xs ${!isAuto ? 'text-amber-300' : 'text-slate-400'}`}>
                    MODE MANUEL : FIXER LE LAVAGE DIRECTEMENT
                  </span>
                </div>
                {isAuto && (
                  <button
                    onClick={() => setMasterAutoRatioEnabled(false)}
                    className="px-2 py-0.5 rounded bg-slate-800 hover:bg-amber-600 text-slate-300 hover:text-slate-950 text-[10px] transition-colors"
                  >
                    Activer
                  </button>
                )}
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-slate-300 font-medium">Débit d'Eau de Lavage Fixé :</span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min="50"
                      max="1200"
                      step="10"
                      value={Math.round(washWaterFlow)}
                      onChange={e => setManualWashWaterFlow(parseFloat(e.target.value) || 629)}
                      className="w-20 px-2 py-1 bg-slate-900 border border-amber-500/50 rounded font-bold text-center text-amber-300 text-sm focus:outline-none focus:border-amber-400"
                    />
                    <span className="text-slate-400 text-xs">m³/h</span>
                  </div>
                </div>

                {/* Slider */}
                <input
                  type="range"
                  min="150"
                  max="1100"
                  step="10"
                  value={washWaterFlow}
                  onChange={e => setManualWashWaterFlow(parseFloat(e.target.value))}
                  className="w-full h-2 rounded-lg cursor-pointer accent-amber-400 bg-slate-800"
                />

                {/* Quick Presets */}
                <div className="flex items-center gap-1.5 flex-wrap pt-1">
                  <span className="text-[10px] text-slate-400">Paliers :</span>
                  {[350, 480, 560, 629, 750, 900].map(val => (
                    <button
                      key={val}
                      onClick={() => setManualWashWaterFlow(val)}
                      className={`px-2 py-0.5 rounded text-[10px] border transition-colors ${
                        Math.round(washWaterFlow) === val
                          ? 'bg-amber-500 text-slate-950 font-bold border-amber-400'
                          : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                      }`}
                    >
                      {val} m³/h
                    </button>
                  ))}
                </div>

                {/* Resulting Ratio Display */}
                <div className="p-3 rounded bg-slate-900/90 border border-amber-500/30 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Ratio Induit Résultant :</span>
                    <span className="text-amber-300 font-bold text-sm">
                      {currentRatio.toFixed(2)} W/Lu
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>Ratio Spécifique :</span>
                    <span>{specificRatio.toFixed(2)} m³ eau / tonne solide</span>
                  </div>
                  <p className="text-[10px] text-amber-400/80 pt-1 italic">
                    En mode manuel, le débit d'eau fixé est constant ; le ratio varie si le tonnage ou la densité fluctue.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 3. METALLURGICAL PERFORMANCE & STATUS */}
          <div className="p-4 rounded-lg bg-slate-950/70 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-xs font-bold text-slate-300 uppercase flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-emerald-400" />
                Performance Métallurgique & Impact Usine
              </span>
              <div className={`px-2 py-0.5 rounded border text-[10px] font-bold flex items-center gap-1 ${status.color}`}>
                <StatusIcon className="w-3.5 h-3.5" />
                <span>{status.label}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-2.5 rounded bg-slate-900 border border-slate-800">
                <span className="text-[10px] text-slate-400 block">Récupération Cuivre (Cu):</span>
                <span className="text-base font-bold text-emerald-300">
                  {state.kpis.cuRecoveryPct.toFixed(2)} %
                </span>
                <span className="text-[10px] text-slate-500 block">Lixivié extrait vers PLS</span>
              </div>

              <div className="p-2.5 rounded bg-slate-900 border border-slate-800">
                <span className="text-[10px] text-slate-400 block">Récupération Cobalt (Co):</span>
                <span className="text-base font-bold text-cyan-300">
                  {state.kpis.coRecoveryPct.toFixed(2)} %
                </span>
                <span className="text-[10px] text-slate-500 block">Lixivié extrait vers PLS</span>
              </div>

              <div className="p-2.5 rounded bg-slate-900 border border-slate-800">
                <span className="text-[10px] text-slate-400 block">Pertes Cu Résidus CCD-07:</span>
                <span className="text-base font-bold text-rose-300">
                  {state.kpis.tailingsCuLossKgH.toFixed(1)} kg/h
                </span>
                <span className="text-[10px] text-slate-500 block">({state.kpis.tailingsCuLossGl.toFixed(2)} g/L Cu)</span>
              </div>

              <div className="p-2.5 rounded bg-slate-900 border border-slate-800">
                <span className="text-[10px] text-slate-400 block">Débit & Teneur PLS (SX):</span>
                <span className="text-base font-bold text-amber-300">
                  {state.kpis.plsFlowM3h.toFixed(0)} m³/h
                </span>
                <span className="text-[10px] text-slate-500 block">({state.kpis.plsCuGl.toFixed(2)} g/L Cu)</span>
              </div>
            </div>

            <p className="text-[11px] text-slate-400 border-t border-slate-800/80 pt-2">
              <strong>Guide Opérateur :</strong> {status.desc} Le ratio nominal usine est de <strong>1.45 à 1.85 W/Lu</strong> pour un minerai à {state.inputs.feedSolidsDensityPct.toFixed(0)}% S et sousverse à {tailingsDensityPct.toFixed(0)}% S.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs font-mono text-slate-400">
          <span className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>Régulateur FIC-701 & RIC-701 synchronisés</span>
          </span>
          <button
            onClick={() => setSelectedSection(null)}
            className="px-4 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold transition-colors"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};
