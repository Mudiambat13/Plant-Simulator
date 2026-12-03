import React from 'react';
import { useSimulation } from '../../context/SimulationContext';
import { translations } from '../../i18n/translations';
import {
  Wrench,
  Sliders,
  RotateCcw,
  FlaskConical,
  Cpu,
} from 'lucide-react';

export const ModelSettingsPanel: React.FC = () => {
  const { state, language, updateGlobalInputs, resetSimulation } = useSimulation();
  const t = translations[language];
  const { inputs } = state;

  return (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100 p-4 space-y-4 overflow-y-auto">
      {/* Header */}
      <div className="bg-slate-900 border border-slate-800 p-4 rounded flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <Wrench className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-100 font-mono">
              PARAMÈTRES DU PROCÉDÉ & CALIBRATION DU MODÈLE
            </h2>
            <p className="text-xs text-slate-400">
              Ajustement des débits d'alimentation, concentrations initiales et efficacité des étages
            </p>
          </div>
        </div>

        <button
          onClick={resetSimulation}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 font-mono text-xs transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Restaurer Valeurs Nominales</span>
        </button>
      </div>

      {/* Main Parameters Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 1. Feed Slurry & Wash Water Inputs */}
        <div className="p-5 rounded bg-slate-900 border border-slate-800 space-y-4">
          <h3 className="text-xs font-mono font-bold text-amber-400 uppercase tracking-wider flex items-center gap-2">
            <Sliders className="w-4 h-4" />
            <span>Alimentation en Pulpe & Eau de Lavage</span>
          </h3>

          {/* Feed Solids Rate */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-slate-300">Débit Solides Secs (t/h):</span>
              <span className="text-amber-400 font-bold">{inputs.feedSolidsTph.toFixed(1)} t/h</span>
            </div>
            <input
              type="range"
              min="150"
              max="650"
              step="10"
              value={inputs.feedSolidsTph}
              onChange={e => updateGlobalInputs({ feedSolidsTph: parseFloat(e.target.value) })}
              className="w-full accent-amber-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500 font-mono">
              <span>150 t/h</span>
              <span>Nominal: 400 t/h</span>
              <span>650 t/h</span>
            </div>
          </div>

          {/* Feed Solids % */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-slate-300">Densité Pulpe Alimentation (% solides):</span>
              <span className="text-amber-400 font-bold">{inputs.feedSolidsDensityPct.toFixed(1)} % w/w</span>
            </div>
            <input
              type="range"
              min="20"
              max="50"
              step="0.5"
              value={inputs.feedSolidsDensityPct}
              onChange={e => updateGlobalInputs({ feedSolidsDensityPct: parseFloat(e.target.value) })}
              className="w-full accent-amber-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500 font-mono">
              <span>20 %</span>
              <span>Nominal: 40 %</span>
              <span>50 %</span>
            </div>
          </div>

          {/* Wash Water Flow */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-slate-300">Débit Solution de Lavage (CCD-07):</span>
              <span className="text-cyan-400 font-bold">{inputs.washWaterFlowM3h.toFixed(1)} m³/h</span>
            </div>
            <input
              type="range"
              min="150"
              max="1100"
              step="10"
              value={inputs.washWaterFlowM3h}
              onChange={e => updateGlobalInputs({ washWaterFlowM3h: parseFloat(e.target.value) })}
              className="w-full accent-cyan-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500 font-mono">
              <span>150 m³/h</span>
              <span>Nominal: 629 m³/h</span>
              <span>1100 m³/h</span>
            </div>
          </div>
        </div>

        {/* 2. Feed Chemistry & Liquor Concentrations */}
        <div className="p-5 rounded bg-slate-900 border border-slate-800 space-y-4">
          <h3 className="text-xs font-mono font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-2">
            <FlaskConical className="w-4 h-4" />
            <span>Chimie du Lixiviat d'Alimentation (PLS Brut)</span>
          </h3>

          {/* Feed Liquid Cu */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-slate-300">Concentration Cuivre Lixiviat (g/L):</span>
              <span className="text-emerald-400 font-bold">{inputs.feedCuGl.toFixed(1)} g/L Cu</span>
            </div>
            <input
              type="range"
              min="5"
              max="60"
              step="1"
              value={inputs.feedCuGl}
              onChange={e => updateGlobalInputs({ feedCuGl: parseFloat(e.target.value) })}
              className="w-full accent-emerald-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500 font-mono">
              <span>5 g/L</span>
              <span>Nominal: 30 g/L</span>
              <span>60 g/L</span>
            </div>
          </div>

          {/* Feed Liquid Co */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-slate-300">Concentration Cobalt Lixiviat (g/L):</span>
              <span className="text-blue-400 font-bold">{inputs.feedCoGl.toFixed(2)} g/L Co</span>
            </div>
            <input
              type="range"
              min="0.5"
              max="20"
              step="0.2"
              value={inputs.feedCoGl}
              onChange={e => updateGlobalInputs({ feedCoGl: parseFloat(e.target.value) })}
              className="w-full accent-blue-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500 font-mono">
              <span>0.5 g/L</span>
              <span>Nominal: 9.3 g/L</span>
              <span>20 g/L</span>
            </div>
          </div>

          {/* Wash Water Cu Content (Recycled Raffinate or Fresh Water) */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-slate-300">Teneur Cuivre Solution de Lavage:</span>
              <span className="text-cyan-300 font-bold">{inputs.washWaterCuGl.toFixed(2)} g/L Cu</span>
            </div>
            <input
              type="range"
              min="0.0"
              max="2.0"
              step="0.05"
              value={inputs.washWaterCuGl}
              onChange={e => updateGlobalInputs({ washWaterCuGl: parseFloat(e.target.value) })}
              className="w-full accent-cyan-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500 font-mono">
              <span>0.0 g/L (Eau pure)</span>
              <span>Nominal: 0.10 g/L (Raffinat SX)</span>
              <span>2.0 g/L</span>
            </div>
          </div>
        </div>
      </div>

      {/* Model & Physical Constants Info Box */}
      <div className="p-4 rounded bg-slate-900/60 border border-slate-800 text-xs font-mono">
        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-2">
          <Cpu className="w-4 h-4 text-purple-400" />
          <span>Constantes Physiques du Modèle Hydrodynamique</span>
        </h4>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-slate-300">
          <div>
            <span className="text-slate-500 block text-[10px]">Densité Solides Secs:</span>
            <span className="text-slate-200 font-bold">2.80 t/m³</span>
          </div>
          <div>
            <span className="text-slate-500 block text-[10px]">Densité Liqueur / Solution:</span>
            <span className="text-slate-200 font-bold">1.08 t/m³</span>
          </div>
          <div>
            <span className="text-slate-500 block text-[10px]">Diamètre Cuves Décanteurs:</span>
            <span className="text-slate-200 font-bold">34.0 m (x7)</span>
          </div>
          <div>
            <span className="text-slate-500 block text-[10px]">Tolérance Bilan Massique:</span>
            <span className="text-emerald-400 font-bold">1.50 % (ISA/Audit)</span>
          </div>
        </div>
      </div>
    </div>
  );
};
