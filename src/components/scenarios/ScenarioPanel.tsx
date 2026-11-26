import React, { useState } from 'react';
import { useSimulation } from '../../context/SimulationContext';
import { translations } from '../../i18n/translations';
import { PREDEFINED_SCENARIOS } from '../../simulation/scenariosData';
import { ScenarioManager } from './ScenarioManager';
import {
  Layers,
  Play,
  RotateCcw,
  CheckCircle2,
} from 'lucide-react';

export const ScenarioPanel: React.FC = () => {
  const { state, language, applyScenario, clearActiveScenario, processPresets } = useSimulation();
  const t = translations[language];
  const isFr = language === 'fr';
  const [sectionTab, setSectionTab] = useState<'ALL' | 'PRESETS' | 'SCENARIOS'>('ALL');

  const activeScenario = PREDEFINED_SCENARIOS.find(s => s.id === state.activeScenarioId);

  return (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100 p-4 space-y-4 overflow-y-auto">
      {/* Header Banner */}
      <div className="bg-slate-900 border border-slate-800 p-4 rounded flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-100 font-mono">
              {t.scenarios.title}
            </h2>
            <p className="text-xs text-slate-400">
              {t.scenarios.subtitle}
            </p>
          </div>
        </div>

        {/* Active Scenario Status & Filter + Reset button */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 p-0.5 bg-slate-950 rounded border border-slate-800 font-mono text-[11px]">
            {(
              [
                { id: 'ALL', labelFr: 'Tout', labelEn: 'All' },
                { id: 'PRESETS', labelFr: `Process Presets (${processPresets.length})`, labelEn: `Process Presets (${processPresets.length})` },
                { id: 'SCENARIOS', labelFr: `Scénarios (${PREDEFINED_SCENARIOS.length})`, labelEn: `Scenarios (${PREDEFINED_SCENARIOS.length})` },
              ] as const
            ).map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSectionTab(tab.id)}
                className={`px-2.5 py-1 rounded font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  sectionTab === tab.id
                    ? 'bg-cyan-500 text-slate-950'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {isFr ? tab.labelFr : tab.labelEn}
              </button>
            ))}
          </div>

          {activeScenario && activeScenario.id !== 'SCENARIO-01' ? (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded bg-amber-950/60 border border-amber-800 text-amber-300 font-mono text-xs">
              <span>{language === 'fr' ? activeScenario.nameFr : activeScenario.nameEn}</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-emerald-950/40 border border-emerald-800/60 text-emerald-300 font-mono text-xs">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>{isFr ? 'Régime Nominal Établi' : 'Nominal Regime Active'}</span>
            </div>
          )}

          <button
            onClick={clearActiveScenario}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t.scenarios.resetScenario}</span>
          </button>
        </div>
      </div>

      {/* Process Preset Save, Load & Simulation Comparison Manager */}
      {(sectionTab === 'ALL' || sectionTab === 'PRESETS') && <ScenarioManager />}

      {/* Grid of 10 Metallurgical Scenarios */}
      {(sectionTab === 'ALL' || sectionTab === 'SCENARIOS') && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {PREDEFINED_SCENARIOS.map(scenario => {
          const isActive = state.activeScenarioId === scenario.id;

          const categoryColors = {
            OPERATIONAL: 'border-blue-500/30 text-blue-400 bg-blue-500/10',
            UPSET: 'border-amber-500/30 text-amber-400 bg-amber-500/10',
            EQUIPMENT_FAILURE: 'border-rose-500/30 text-rose-400 bg-rose-500/10',
            PROCESS_CHEMISTRY: 'border-purple-500/30 text-purple-400 bg-purple-500/10',
          }[scenario.category];

          return (
            <div
              key={scenario.id}
              className={`p-4 rounded bg-slate-900/90 border transition-all flex flex-col justify-between ${
                isActive
                  ? 'border-amber-500 ring-1 ring-amber-500/40 shadow-lg'
                  : 'border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="space-y-3">
                {/* Title & Category Badge */}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase border ${categoryColors}`}>
                      {scenario.category}
                    </span>
                    <h3 className="text-sm font-bold text-slate-100 font-mono mt-1.5">
                      {language === 'fr' ? scenario.nameFr : scenario.nameEn}
                    </h3>
                  </div>

                  {isActive && (
                    <span className="px-2 py-0.5 rounded bg-amber-500 text-slate-950 font-mono font-bold text-[10px]">
                      ACTIF
                    </span>
                  )}
                </div>

                {/* Description */}
                <p className="text-xs text-slate-300 leading-relaxed">
                  {language === 'fr' ? scenario.descriptionFr : scenario.descriptionEn}
                </p>

                {/* Expected Consequences */}
                <div className="p-2.5 rounded bg-slate-950/70 border border-slate-800/80 space-y-1 text-xs">
                  <span className="text-[10px] font-mono text-amber-400 uppercase tracking-wider block font-semibold">
                    {t.scenarios.expectedImpact}:
                  </span>
                  <p className="text-slate-300 text-[11px] leading-tight">
                    {language === 'fr' ? scenario.expectedBehaviorFr : scenario.expectedBehaviorEn}
                  </p>
                </div>

                {/* Evaluation Criteria */}
                <div className="text-[11px] text-slate-400 font-mono">
                  <span className="text-slate-500">Critère : </span>
                  <span>{language === 'fr' ? scenario.evaluationCriteriaFr : scenario.evaluationCriteriaEn}</span>
                </div>
              </div>

              {/* Action Button */}
              <div className="pt-4 mt-2 border-t border-slate-800 flex justify-end">
                <button
                  onClick={() => applyScenario(scenario.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-mono font-bold transition-colors ${
                    isActive
                      ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                      : 'bg-slate-800 text-amber-400 hover:bg-slate-700 hover:text-white'
                  }`}
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>{t.scenarios.launchScenario}</span>
                </button>
              </div>
            </div>
          );
        })}
        </div>
      )}
    </div>
  );
};
