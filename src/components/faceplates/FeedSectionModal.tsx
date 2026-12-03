import React from 'react';
import { useSimulation } from '../../context/SimulationContext';
import {
  X,
  Power,
  Activity,
  Droplet,
  Layers,
  ArrowRight,
  RotateCw,
  Gauge,
  Sliders,
  Sparkles,
} from 'lucide-react';

export const FeedSectionModal: React.FC = () => {
  const {
    state,
    selectedSection,
    setSelectedSection,
    updateFeedSection,
  } = useSimulation();

  if (selectedSection !== 'feed') return null;

  const feed = state.feedSection;

  const handleTogglePump = () => {
    updateFeedSection({
      pumpRunning: !feed.pumpRunning,
    });
  };

  const handleToggleAgitator = () => {
    updateFeedSection({
      agitatorRunning: !feed.agitatorRunning,
    });
  };

  const handleToggleMode = () => {
    updateFeedSection({
      controlMode: feed.controlMode === 'AUTO' ? 'MANUAL' : 'AUTO',
    });
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
      <div className="bg-slate-900 border border-slate-700 rounded-lg shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col text-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-5 py-3.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 font-mono font-bold text-sm">
              TK-101
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-100 tracking-wide font-mono">
                  SECTION D'ALIMENTATION CCD (TK-101 & P-101)
                </h2>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                    feed.pumpRunning
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                  }`}
                >
                  {feed.pumpRunning ? 'EN SERVICE' : 'HORS SERVICE'}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Bâche tampon d'alimentation pulpe lixiviée • Vers Décanteur CCD-01
              </p>
            </div>
          </div>

          <button
            onClick={() => setSelectedSection(null)}
            className="p-1.5 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto space-y-5">
          {/* Main Status Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* 1. Tank TK-101 Monitoring & Agitator */}
            <div className="p-4 rounded bg-slate-950/80 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="text-xs font-mono font-bold text-amber-400 uppercase flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-amber-400" />
                  Bâche Pulpe (TK-101)
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  Vol: 1200 m³
                </span>
              </div>

              {/* Level Indicator */}
              <div>
                <div className="flex justify-between text-xs text-slate-300 font-mono mb-1">
                  <span>Niveau Bâche Tampon (LT-101) :</span>
                  <span className="font-bold text-amber-300">{feed.tankLevelPct.toFixed(1)} %</span>
                </div>
                <div className="w-full h-3 rounded bg-slate-800 overflow-hidden relative">
                  <div
                    className={`h-full transition-all duration-300 ${
                      feed.tankLevelPct > 85 ? 'bg-rose-500' : feed.tankLevelPct < 25 ? 'bg-amber-500' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.min(100, Math.max(0, feed.tankLevelPct))}%` }}
                  />
                </div>
                <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-0.5">
                  <span>0%</span>
                  <span>Consigne: 65%</span>
                  <span>100%</span>
                </div>
              </div>

              {/* Agitator Status & Control */}
              <div className="p-3 bg-slate-900 rounded border border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <RotateCw className={`w-4 h-4 text-cyan-400 ${feed.agitatorRunning ? 'animate-spin' : ''}`} />
                  <div>
                    <span className="text-xs font-bold text-slate-200 block">Agitateur Mécanique (AG-101)</span>
                    <span className="text-[10px] text-slate-400 font-mono">Maintien en suspension des solides</span>
                  </div>
                </div>
                <button
                  onClick={handleToggleAgitator}
                  className={`px-2.5 py-1 rounded text-xs font-mono font-bold transition-colors ${
                    feed.agitatorRunning
                      ? 'bg-emerald-600/90 text-white hover:bg-emerald-500'
                      : 'bg-rose-600/90 text-white hover:bg-rose-500'
                  }`}
                >
                  {feed.agitatorRunning ? 'MARCHE' : 'ARRÊT'}
                </button>
              </div>

              {/* Slurry Volume Flow & Direct Feed Flow Setpoint */}
              <div className="p-3 bg-slate-900 rounded border border-slate-800 space-y-2 font-mono text-xs">
                <div className="flex justify-between items-center text-slate-400">
                  <span className="flex items-center gap-1.5 text-slate-200 font-bold">
                    <Droplet className="w-3.5 h-3.5 text-cyan-400" />
                    Débit Volumique Pulpe Alimentation CCD :
                  </span>
                  <span className="text-cyan-300 font-bold text-sm bg-cyan-950/60 px-2 py-0.5 rounded border border-cyan-800/60">
                    {feed.feedFlowM3h.toFixed(1)} m³/h
                  </span>
                </div>

                {/* Direct Flow Slider strictly bounded between 250 m3/h and 1200 m3/h */}
                <div className="space-y-1 pt-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-amber-400/90 font-bold">Plage opérationnelle réglementaire :</span>
                    <span className="text-slate-300 font-bold">250 - 1200 m³/h</span>
                  </div>
                  <input
                    type="range"
                    min="250"
                    max="1200"
                    step="10"
                    value={feed.feedFlowM3h}
                    onChange={e => {
                      const val = parseFloat(e.target.value);
                      updateFeedSection({ feedFlowM3h: val, slurryFlowM3h: val });
                    }}
                    className="w-full h-2 rounded-lg cursor-pointer accent-cyan-400 bg-slate-800"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500">
                    <span className="text-emerald-400 font-semibold">Min: 250 m³/h</span>
                    <span>Nominal: 709 m³/h</span>
                    <span className="text-amber-400 font-semibold">Max: 1200 m³/h</span>
                  </div>
                </div>

                <div className="flex justify-between text-slate-400 pt-1 border-t border-slate-800/80">
                  <span>Masse volumique pulpe calculée :</span>
                  <span className="text-slate-200 font-bold">{feed.slurryDensitySg.toFixed(2)} t/m³</span>
                </div>
              </div>
            </div>

            {/* 2. Feed Pump P-101 & Control Mode */}
            <div className="p-4 rounded bg-slate-950/80 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="text-xs font-mono font-bold text-amber-400 uppercase flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-amber-400" />
                  Pompe d'Alimentation (P-101)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleToggleMode}
                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border transition-colors ${
                      feed.controlMode === 'AUTO'
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                        : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                    }`}
                  >
                    {feed.controlMode}
                  </button>
                  <button
                    onClick={handleTogglePump}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-mono font-bold transition-colors ${
                      feed.pumpRunning
                        ? 'bg-emerald-600/90 text-white hover:bg-emerald-500'
                        : 'bg-rose-600/90 text-white hover:bg-rose-500'
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                    <span>{feed.pumpRunning ? 'MARCHE' : 'ARRÊT'}</span>
                  </button>
                </div>
              </div>

              {/* Feed Solids Rate Slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-slate-300">Tonnage Solides Secs (Solids Mass Flow) :</span>
                  <span className="text-amber-400 font-bold text-sm">{feed.feedSolidsTph.toFixed(0)} t/h</span>
                </div>
                <input
                  type="range"
                  min="150"
                  max="650"
                  step="10"
                  value={feed.feedSolidsTph}
                  onChange={e => updateFeedSection({ feedSolidsTph: parseFloat(e.target.value) })}
                  className="w-full h-2 rounded-lg cursor-pointer accent-amber-400 bg-slate-800"
                />
                <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                  <span>150 t/h</span>
                  <span>Nominal: 400 t/h</span>
                  <span>650 t/h</span>
                </div>
              </div>

              {/* Solids Density Slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-slate-300">Densité Solides dans la Pulpe (% solids w/w) :</span>
                  <span className="text-cyan-400 font-bold text-sm">{feed.feedSolidsDensityPct.toFixed(1)} %</span>
                </div>
                <input
                  type="range"
                  min="30"
                  max="60"
                  step="0.5"
                  value={feed.feedSolidsDensityPct}
                  onChange={e => updateFeedSection({ feedSolidsDensityPct: parseFloat(e.target.value) })}
                  className="w-full h-2 rounded-lg cursor-pointer accent-cyan-400 bg-slate-800"
                />
                <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                  <span>30 %</span>
                  <span>Nominal: 45 %</span>
                  <span>60 %</span>
                </div>
              </div>

              {/* Grades Inputs */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800">
                <div className="p-2.5 bg-slate-900 rounded border border-slate-800">
                  <span className="text-[10px] text-slate-400 font-mono block">Teneur Cuivre Solution :</span>
                  <div className="flex items-center justify-between mt-1">
                    <input
                      type="number"
                      min="1"
                      max="50"
                      step="0.5"
                      value={feed.feedCuGl}
                      onChange={e => updateFeedSection({ feedCuGl: parseFloat(e.target.value) || 0 })}
                      className="w-16 px-2 py-0.5 bg-slate-950 border border-slate-700 rounded text-amber-300 font-mono font-bold text-sm"
                    />
                    <span className="text-xs font-mono text-slate-400">g/L Cu</span>
                  </div>
                </div>

                <div className="p-2.5 bg-slate-900 rounded border border-slate-800">
                  <span className="text-[10px] text-slate-400 font-mono block">Teneur Cobalt Solution :</span>
                  <div className="flex items-center justify-between mt-1">
                    <input
                      type="number"
                      min="0.1"
                      max="20"
                      step="0.1"
                      value={feed.feedCoGl}
                      onChange={e => updateFeedSection({ feedCoGl: parseFloat(e.target.value) || 0 })}
                      className="w-16 px-2 py-0.5 bg-slate-950 border border-slate-700 rounded text-cyan-300 font-mono font-bold text-sm"
                    />
                    <span className="text-xs font-mono text-slate-400">g/L Co</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Info Box */}
          <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded flex items-center justify-between text-xs text-amber-200">
            <span>
              💡 <strong>Rôle Métallurgique :</strong> La section d'alimentation stabilise le débit et le taux de solides avant l'injection dans le puits d'alimentation (feedwell) du décanteur CCD-01.
            </span>
            <button
              onClick={() => setSelectedSection(null)}
              className="px-3 py-1 bg-amber-500 text-slate-950 font-bold rounded hover:bg-amber-400 transition-colors ml-4 shrink-0 font-mono"
            >
              Fermer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
