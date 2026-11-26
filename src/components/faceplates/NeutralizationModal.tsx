import React, { useState } from 'react';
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
  ShieldCheck,
  AlertTriangle,
  FlaskConical,
  Zap,
} from 'lucide-react';

export const NeutralizationModal: React.FC = () => {
  const {
    state,
    selectedSection,
    setSelectedSection,
    updateNeutralizationSection,
    updateNeutralizationTank,
  } = useSimulation();

  const [activeTankId, setActiveTankId] = useState<string>('TK-201');

  if (selectedSection !== 'neutralization') return null;

  const neut = state.neutralizationSection;
  const tanks = neut.tanks && neut.tanks.length === 4 ? neut.tanks : [];
  const selectedTank = tanks.find(t => t.id === activeTankId) || tanks[0];
  const balance = neut.speciesBalance;

  const handleToggleLimePump = () => {
    updateNeutralizationSection({
      limePumpRunning: !neut.limePumpRunning,
    });
  };

  const handleToggleMode = () => {
    updateNeutralizationSection({
      controlMode: neut.controlMode === 'AUTO' ? 'MANUAL' : 'AUTO',
    });
  };

  const handleToggleTankAgitator = (tankId: string, currentRunning: boolean) => {
    updateNeutralizationTank(tankId, {
      agitatorRunning: !currentRunning,
    });
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
      <div className="bg-slate-900 border border-slate-700 rounded-lg shadow-2xl w-full max-w-4xl max-h-[94vh] flex flex-col text-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-5 py-3.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-mono font-bold text-sm">
              <FlaskConical className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-100 tracking-wide font-mono">
                  TRAIN DE NEUTRALISATION EN CASCADE (4 BACS TK-201 À TK-204)
                </h2>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                    neut.currentPh >= 8.0 && neut.currentPh <= 9.5
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  }`}
                >
                  pH Final {neut.currentPh.toFixed(2)}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Cascade à 4 réacteurs agités • Dosage lait de chaux Ca(OH)₂ • Précipitation sélective métaux lourds & Gypse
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

        {/* 4 Tanks Selector Pills Bar */}
        <div className="px-5 py-2.5 bg-slate-950/60 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-slate-400">Sélection Réacteur :</span>
            <div className="flex items-center gap-1.5 bg-slate-900 p-1 rounded border border-slate-800">
              {tanks.map(t => (
                <button
                  key={t.id}
                  onClick={() => setActiveTankId(t.id)}
                  className={`px-3 py-1 rounded text-xs font-mono transition-all flex items-center gap-1.5 ${
                    t.id === selectedTank?.id
                      ? 'bg-emerald-500 text-slate-950 font-bold shadow-xs'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <span>{t.id}</span>
                  <span className={`text-[10px] px-1 py-0.2 rounded ${
                    t.id === selectedTank?.id ? 'bg-slate-950/30 text-slate-950' : 'bg-slate-800 text-slate-400'
                  }`}>
                    pH {t.currentPh.toFixed(1)}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleToggleMode}
              className={`px-2.5 py-1 rounded text-xs font-mono font-bold border transition-colors ${
                neut.controlMode === 'AUTO'
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
              }`}
            >
              Mode Cascade: {neut.controlMode}
            </button>
            <button
              onClick={handleToggleLimePump}
              className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-mono font-bold transition-colors ${
                neut.limePumpRunning
                  ? 'bg-emerald-600/90 text-white hover:bg-emerald-500'
                  : 'bg-rose-600/90 text-white hover:bg-rose-500'
              }`}
            >
              <Power className="w-3.5 h-3.5" />
              <span>{neut.limePumpRunning ? 'DOSAGE CHAUX ACTIF' : 'DOSAGE COUPÉ'}</span>
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto space-y-5">
          {/* 4 Tanks Cascade Overview Strip */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            {tanks.map((tank, idx) => {
              const isSelected = tank.id === selectedTank?.id;
              const isCompliant = tank.currentPh >= (idx === 3 ? 8.2 : idx === 2 ? 7.6 : 3.5);

              return (
                <div
                  key={tank.id}
                  onClick={() => setActiveTankId(tank.id)}
                  className={`p-3 rounded bg-slate-950 border transition-all cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? 'border-emerald-400 ring-1 ring-emerald-400/50 bg-emerald-950/10'
                      : 'border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono font-bold text-xs text-slate-200">
                        {tank.id}
                      </span>
                      <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-bold ${
                        tank.currentPh >= 8.0 ? 'bg-emerald-500/20 text-emerald-300' : tank.currentPh >= 6.0 ? 'bg-amber-500/20 text-amber-300' : 'bg-rose-500/20 text-rose-300'
                      }`}>
                        pH {tank.currentPh.toFixed(2)}
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400 block truncate">{tank.roleFr}</span>

                    {/* Mini pH Gauge */}
                    <div className="w-full h-1.5 rounded bg-slate-800 overflow-hidden my-2">
                      <div
                        className={`h-full ${tank.currentPh >= 8.0 ? 'bg-emerald-500' : tank.currentPh >= 6.0 ? 'bg-amber-500' : 'bg-rose-500'}`}
                        style={{ width: `${Math.min(100, (tank.currentPh / 12) * 100)}%` }}
                      />
                    </div>
                  </div>

                  <div className="space-y-1 text-[10px] font-mono pt-2 border-t border-slate-800 text-slate-400">
                    <div className="flex justify-between">
                      <span>Chaux:</span>
                      <span className="text-cyan-300 font-bold">{(tank.limeDosingRateKgH ?? tank.precipitantDosingKgH ?? 0).toFixed(0)} kg/h</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Cu résiduel:</span>
                      <span className="text-slate-200">
                        {tank.dissolvedCuPpm < 1 ? '< 1 ppm' : `${tank.dissolvedCuPpm.toFixed(1)} ppm`}
                      </span>
                    </div>
                    <div className="flex justify-between items-center pt-1">
                      <span>Agitateur:</span>
                      <span className={tank.agitatorRunning ? 'text-emerald-400' : 'text-rose-400'}>
                        {tank.agitatorRunning ? 'EN SERVICE' : 'ARRÊT'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Selected Tank In-Depth Controls */}
          {selectedTank && (
            <div className="p-4 rounded bg-slate-950/80 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-mono font-bold text-emerald-400">
                    RÉGULATION DÉTAILLÉE : {selectedTank.id} ({selectedTank.name} - {selectedTank.roleFr})
                  </span>
                  <span className="text-xs text-slate-400 font-mono">
                    Volume: {selectedTank.volumeM3} m³ • Niveau: {selectedTank.tankLevelPct.toFixed(1)}%
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleToggleTankAgitator(selectedTank.id, selectedTank.agitatorRunning)}
                    className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-mono font-bold transition-colors ${
                      selectedTank.agitatorRunning
                        ? 'bg-emerald-600/90 text-white hover:bg-emerald-500'
                        : 'bg-rose-600/90 text-white hover:bg-rose-500'
                    }`}
                  >
                    <RotateCw className={`w-3.5 h-3.5 ${selectedTank.agitatorRunning ? 'animate-spin' : ''}`} />
                    <span>{selectedTank.agitatorRunning ? 'AGITATEUR MARCHE' : 'AGITATEUR ARRÊT'}</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Target pH Regulation */}
                <div className="p-3.5 bg-slate-900 rounded border border-slate-800 space-y-3">
                  <div className="flex justify-between items-center text-xs font-mono">
                    <span className="text-slate-300">Consigne pH (SP) :</span>
                    <span className="text-emerald-300 font-bold text-base">{(selectedTank.targetPh ?? selectedTank.targetPhSetpoint ?? 8.0).toFixed(2)}</span>
                  </div>

                  <input
                    type="range"
                    min="2.5"
                    max="10.5"
                    step="0.1"
                    value={selectedTank.targetPh ?? selectedTank.targetPhSetpoint ?? 8.0}
                    onChange={e =>
                      updateNeutralizationTank(selectedTank.id, {
                        targetPh: parseFloat(e.target.value),
                        targetPhSetpoint: parseFloat(e.target.value),
                      })
                    }
                    className="w-full h-2 rounded-lg cursor-pointer accent-emerald-400 bg-slate-800"
                  />

                  <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                    <span>pH 2.5 (Brut)</span>
                    <span>pH {(selectedTank.targetPh ?? selectedTank.targetPhSetpoint ?? 8.0).toFixed(1)}</span>
                    <span>pH 10.5</span>
                  </div>

                  {/* Manual / Specific Lime Dosing */}
                  <div className="pt-2 border-t border-slate-800 space-y-1.5">
                    <div className="flex justify-between text-xs font-mono">
                      <span className="text-slate-400">Injection Chaux Cuve :</span>
                      <span className="text-amber-300 font-bold font-mono">
                        {(selectedTank.limeDosingRateKgH ?? selectedTank.precipitantDosingKgH ?? 0).toFixed(0)} kg/h
                      </span>
                    </div>
                    {neut.controlMode === 'MANUAL' && (
                      <input
                        type="range"
                        min="0"
                        max="2500"
                        step="25"
                        value={selectedTank.limeDosingRateKgH ?? selectedTank.precipitantDosingKgH ?? 0}
                        onChange={e =>
                          updateNeutralizationTank(selectedTank.id, {
                            limeDosingRateKgH: parseFloat(e.target.value),
                            precipitantDosingKgH: parseFloat(e.target.value),
                          })
                        }
                        className="w-full h-1.5 rounded-lg cursor-pointer accent-amber-400 bg-slate-800"
                      />
                    )}
                  </div>
                </div>

                {/* Chemical Species in this tank */}
                <div className="p-3.5 bg-slate-900 rounded border border-slate-800 space-y-2 text-xs font-mono">
                  <span className="text-xs font-bold text-slate-200 block border-b border-slate-800 pb-1 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    Spéciation Chimique en Solution
                  </span>
                  <div className="flex justify-between text-slate-300">
                    <span>Cuivre dissous (Cu²⁺) :</span>
                    <span className="text-cyan-300 font-bold">{selectedTank.dissolvedCuPpm.toFixed(1)} ppm</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Cobalt dissous (Co²⁺) :</span>
                    <span className="text-purple-300 font-bold">{selectedTank.dissolvedCoPpm.toFixed(1)} ppm</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Fer dissous (Fe³⁺) :</span>
                    <span className="text-amber-300 font-bold">{selectedTank.dissolvedFePpm.toFixed(1)} ppm</span>
                  </div>
                  <div className="flex justify-between text-slate-300 pt-1 border-t border-slate-800/80">
                    <span>Rendement de précipitation :</span>
                    <span className="text-emerald-400 font-bold">
                      {(selectedTank.precipitationEfficiencyPct ?? selectedTank.stageCuPrecipPct ?? 0).toFixed(1)} %
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Mass Balance & Stoichiometry Table */}
          {balance && (
            <div className="p-4 rounded bg-slate-950/80 border border-slate-800 space-y-3">
              <h3 className="text-xs font-mono font-bold text-amber-400 uppercase flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-400" />
                Bilan Matière Global de Neutralisation & Précipitation
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs font-mono">
                <div className="bg-slate-900 p-2.5 rounded border border-slate-800">
                  <span className="text-slate-400 text-[10px] block">Acide H₂SO₄ Neutralisé :</span>
                  <span className="text-amber-300 font-bold text-sm">
                    {(balance.h2so4NeutralizedKgH ?? balance.neutralizedAcidKgH ?? 0).toFixed(0)} kg/h
                  </span>
                </div>
                <div className="bg-slate-900 p-2.5 rounded border border-slate-800">
                  <span className="text-slate-400 text-[10px] block">Gypse Produit (CaSO₄·2H₂O) :</span>
                  <span className="text-emerald-300 font-bold text-sm">
                    {(balance.gypsumProducedKgH ?? (balance.gypsumPrecipitatedTph * 1000)).toFixed(0)} kg/h
                  </span>
                </div>
                <div className="bg-slate-900 p-2.5 rounded border border-slate-800">
                  <span className="text-slate-400 text-[10px] block">Chaux Pure Ca(OH)₂ :</span>
                  <span className="text-cyan-300 font-bold text-sm">
                    {(balance.limeConsumedPureKgH ?? balance.totalDryLimeKgH ?? 0).toFixed(0)} kg/h
                  </span>
                </div>
                <div className="bg-slate-900 p-2.5 rounded border border-slate-800">
                  <span className="text-slate-400 text-[10px] block">Lait de Chaux (20% p/p) :</span>
                  <span className="text-purple-300 font-bold text-sm">
                    {(balance.limeSlurryConsumedM3h ?? balance.totalLimeMilkM3h ?? 0).toFixed(1)} m³/h
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Environmental Compliance Notice */}
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded flex items-center justify-between text-xs text-emerald-200">
            <span>
              🌱 <strong>Conformité TSF :</strong> La cascade à 4 réacteurs assure la neutralisation progressive sans moussage excessif, atteignant pH final {neut.currentPh.toFixed(2)} avec un abattement &gt; 99.9% des métaux lourds.
            </span>
            <button
              onClick={() => setSelectedSection(null)}
              className="px-3 py-1 bg-emerald-500 text-slate-950 font-bold rounded hover:bg-emerald-400 transition-colors ml-4 shrink-0 font-mono"
            >
              Fermer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
