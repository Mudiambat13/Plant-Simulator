import React, { useEffect, useState } from 'react';
import { useSimulation } from '../../context/SimulationContext';
import { capturePresetResults, capturePresetSetpoints } from '../../simulation/presets';
import { ProcessPreset, ProcessPresetResults, ProcessPresetSetpoints } from '../../types/simulation';
import {
  BookmarkPlus,
  CheckCircle2,
  GitCompare,
  Play,
  RefreshCw,
  Trash2,
} from 'lucide-react';

export const ScenarioManager: React.FC = () => {
  const {
    state,
    language,
    processPresets,
    activePresetId,
    saveProcessPreset,
    loadProcessPreset,
    refreshProcessPresetResults,
    deleteProcessPreset,
  } = useSimulation();

  const isFr = language === 'fr';
  const [presetName, setPresetName] = useState<string>('');
  const [presetNotes, setPresetNotes] = useState<string>('');
  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [compareIdA, setCompareIdA] = useState<string>(() => processPresets[0]?.id ?? '');
  const [compareIdB, setCompareIdB] = useState<string>(() => processPresets[1]?.id ?? '');
  const [compareTab, setCompareTab] = useState<'RESULTS' | 'SETPOINTS'>('RESULTS');

  useEffect(() => {
    if (compareIdA && !processPresets.some(p => p.id === compareIdA)) {
      setCompareIdA(processPresets[0]?.id ?? '');
    }
    if (compareIdB && !processPresets.some(p => p.id === compareIdB)) {
      setCompareIdB(processPresets[1]?.id ?? processPresets[0]?.id ?? '');
    }
  }, [processPresets, compareIdA, compareIdB]);

  const liveResults = capturePresetResults(state);
  const liveSetpoints = capturePresetSetpoints(state);

  const presetA: ProcessPreset | undefined = processPresets.find(p => p.id === compareIdA);
  const presetB: ProcessPreset | undefined = processPresets.find(p => p.id === compareIdB);

  const handleSavePreset = (e: React.FormEvent) => {
    e.preventDefault();
    const fallbackName = isFr
      ? `Preset ${new Date().toLocaleTimeString()} (W/Lu ${state.targetWashRatio.toFixed(2)})`
      : `Preset ${new Date().toLocaleTimeString()} (W/Lu ${state.targetWashRatio.toFixed(2)})`;
    const created = saveProcessPreset(presetName.trim() || fallbackName, presetNotes);
    setCompareIdA(created.id);
    setPresetName('');
    setPresetNotes('');
    setSavedBanner(created.name);
    setTimeout(() => setSavedBanner(null), 2600);
  };

  const formatDelta = (
    liveVal: number,
    refVal: number | undefined,
    digits: number,
    higherIsBetter: boolean | null
  ) => {
    if (refVal === undefined) return { text: '—', cls: 'text-slate-500' };
    const diff = liveVal - refVal;
    const sign = diff > 0 ? '+' : '';
    const text = `${sign}${diff.toFixed(digits)}`;
    if (Math.abs(diff) < Math.pow(10, -digits) * 0.5 || higherIsBetter === null) {
      return { text, cls: 'text-slate-400' };
    }
    const improved = higherIsBetter ? diff > 0 : diff < 0;
    return { text, cls: improved ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold' };
  };

  const resultRows: {
    labelFr: string;
    labelEn: string;
    unit: string;
    digits: number;
    higherIsBetter: boolean | null;
    get: (r: ProcessPresetResults) => number;
  }[] = [
    { labelFr: 'Récupération Cu CCD', labelEn: 'CCD Cu Recovery', unit: '%', digits: 2, higherIsBetter: true, get: r => r.ccdCuRecoveryPct },
    { labelFr: 'Récupération Co CCD', labelEn: 'CCD Co Recovery', unit: '%', digits: 2, higherIsBetter: true, get: r => r.ccdCoRecoveryPct },
    { labelFr: 'Récupération Globale Cu', labelEn: 'Overall Plant Cu Rec.', unit: '%', digits: 1, higherIsBetter: true, get: r => r.overallCuRecoveryPct },
    { labelFr: 'Récupération Globale Co', labelEn: 'Overall Plant Co Rec.', unit: '%', digits: 1, higherIsBetter: true, get: r => r.overallCoRecoveryPct },
    { labelFr: 'Ratio Lavage Réel (W/Lu)', labelEn: 'Actual Wash Ratio (W/Lu)', unit: '', digits: 2, higherIsBetter: null, get: r => r.washRatio },
    { labelFr: 'PLS Cu (CCD-01)', labelEn: 'PLS Cu (CCD-01)', unit: 'g/L', digits: 2, higherIsBetter: true, get: r => r.plsCuGl },
    { labelFr: 'PLS Co (CCD-01)', labelEn: 'PLS Co (CCD-01)', unit: 'g/L', digits: 3, higherIsBetter: true, get: r => r.plsCoGl },
    { labelFr: 'Perte Cu Sousverse CCD-07', labelEn: 'CCD-07 Tailings Cu Loss', unit: 'kg/h', digits: 1, higherIsBetter: false, get: r => r.tailingsCuLossKgH },
    { labelFr: 'Production Cathodes Cu', labelEn: 'Cu Cathode Production', unit: 't/j', digits: 1, higherIsBetter: true, get: r => r.cathodeCuTpd },
    { labelFr: 'Production Co Métal', labelEn: 'Co Metal Production', unit: 't/j', digits: 2, higherIsBetter: true, get: r => r.coMetalTpd },
    { labelFr: 'Conso. Acide Lixiviation', labelEn: 'Leach Acid Consumption', unit: 'kg/h', digits: 0, higherIsBetter: false, get: r => r.leachAcidConsumptionKgH },
    { labelFr: 'pH Effluent TK-204', labelEn: 'TK-204 Discharge pH', unit: 'pH', digits: 2, higherIsBetter: null, get: r => r.neutFinalPh },
    { labelFr: 'Cu Dissous TK-204', labelEn: 'TK-204 Residual Cu', unit: 'ppm', digits: 2, higherIsBetter: false, get: r => r.neutEffluentCuPpm },
    { labelFr: 'Co Dissous TK-204', labelEn: 'TK-204 Residual Co', unit: 'ppm', digits: 2, higherIsBetter: false, get: r => r.neutEffluentCoPpm },
    { labelFr: 'Conso. Chaux Sèche', labelEn: 'Dry Lime Dosing', unit: 'kg/h', digits: 0, higherIsBetter: false, get: r => r.neutDryLimeKgH },
    { labelFr: 'Puissance Totale Usine', labelEn: 'Total Plant Power', unit: 'MW', digits: 1, higherIsBetter: false, get: r => r.totalPlantPowerMw },
    { labelFr: 'Erreur Bilan Massique', labelEn: 'Mass Balance Error', unit: '%', digits: 2, higherIsBetter: false, get: r => r.massBalanceErrorPct },
  ];

  const setpointRows: {
    labelFr: string;
    labelEn: string;
    unit: string;
    digits: number;
    get: (s: ProcessPresetSetpoints) => number;
  }[] = [
    { labelFr: 'Débit Pulpe Alim CCD', labelEn: 'Feed Slurry Flow', unit: 'm³/h', digits: 1, get: s => s.feedFlowM3h },
    { labelFr: 'Consigne Ratio Lavage W/Lu', labelEn: 'Target Wash Ratio W/Lu', unit: '', digits: 2, get: s => s.targetWashRatio },
    { labelFr: 'Eau de Lavage CCD-07', labelEn: 'CCD-07 Wash Water Flow', unit: 'm³/h', digits: 1, get: s => s.washWaterFlowM3h },
    { labelFr: 'Floculant Alim Primaire', labelEn: 'Primary Flocculant Dose', unit: 'g/t', digits: 1, get: s => s.feedFlocculantGpt },
    { labelFr: 'Addition Acide Lixiviation', labelEn: 'Leach Acid Addition', unit: 'kg/t', digits: 1, get: s => s.leachAcidAdditionKgPerTonne },
    { labelFr: 'Dosage SMBS Lixiviation', labelEn: 'Leach SMBS Dosing', unit: 'kg/h', digits: 1, get: s => s.leachSmbsDosingKgH },
    { labelFr: 'Consigne pH LT-101 / LT-104', labelEn: 'LT-101 / LT-104 pH Setpoint', unit: 'pH', digits: 2, get: s => s.leachTanks[3]?.targetPhSetpoint ?? 1.95 },
    { labelFr: 'Consigne Lit Boue CCD-01', labelEn: 'CCD-01 Bed Level Setpoint', unit: 'm', digits: 2, get: s => s.decanters[0]?.bedLevelSetpointM ?? 1.8 },
    { labelFr: 'Floculant CCD-01', labelEn: 'CCD-01 Flocculant Dose', unit: 'g/t', digits: 1, get: s => s.decanters[0]?.flocculantDoseGpt ?? 30 },
    { labelFr: 'Ratio O/A SX Cu', labelEn: 'SX O/A Ratio', unit: '', digits: 2, get: s => s.sxOaRatio },
    { labelFr: 'Purge Raffinat vers Co', labelEn: 'Raffinate Bleed to Co', unit: '%', digits: 1, get: s => s.sxRaffinateBleedPct },
    { labelFr: 'Densité Courant EW', labelEn: 'EW Current Density', unit: 'A/m²', digits: 0, get: s => s.ewCurrentDensityAm2 },
    { labelFr: 'Consigne pH Master Neut.', labelEn: 'Neut. Master pH Setpoint', unit: 'pH', digits: 2, get: s => s.neutMasterTargetPh },
    { labelFr: 'Dosage Chaux Neut. (Total)', labelEn: 'Neut. Lime Dosing Rate', unit: 'kg/h', digits: 0, get: s => s.neutLimeDosingRateKgH },
    { labelFr: 'Consigne pH TK-204', labelEn: 'TK-204 pH Setpoint', unit: 'pH', digits: 2, get: s => s.neutTanks[3]?.targetPhSetpoint ?? 8.8 },
    { labelFr: 'pH Précip. Co(OH)₂', labelEn: 'Co(OH)₂ Precip. pH', unit: 'pH', digits: 2, get: s => s.cobaltCoPrecipitationPh },
  ];

  return (
    <section
      aria-label={isFr ? 'Gestionnaire de Presets Procédé' : 'Process Preset Scenario Manager'}
      className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden text-slate-100"
    >
      {/* Header & Save Form */}
      <div className="p-4 bg-slate-950/70 border-b border-slate-800 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0">
              <GitCompare className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-100 font-mono">
                {isFr
                  ? 'Scenario Manager — Sauvegarde & Comparaison de Process Presets'
                  : 'Scenario Manager — Save, Load & Compare Process Presets'}
              </h3>
              <p className="text-[11px] text-slate-400 font-mono">
                {isFr
                  ? 'Enregistrez les consignes des cuves (LT-101..104, CCD-01..07, TK-201..204) et dosages pour comparer les performances.'
                  : 'Capture current tank setpoints and reagent dosing rates as a Process Preset to load and compare outcomes.'}
              </p>
            </div>
          </div>

          {savedBanner && (
            <div className="inline-flex items-center gap-1.5 text-xs font-mono text-emerald-300">
              <CheckCircle2 className="w-4 h-4" />
              <span>{isFr ? `Preset enregistré : ${savedBanner}` : `Saved Preset: ${savedBanner}`}</span>
            </div>
          )}
        </div>

        {/* Save Current Tank Setpoints & Dosing Rates Form */}
        <form
          onSubmit={handleSavePreset}
          className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center font-mono text-xs"
        >
          <input
            type="text"
            value={presetName}
            onChange={e => setPresetName(e.target.value)}
            placeholder={
              isFr
                ? 'Nom du Process Preset (ex: Lavage Optimal W/Lu 1.80 · pH 9.0)...'
                : 'Process Preset name (e.g., High Wash W/Lu 1.80 · pH 9.0)...'
            }
            className="md:col-span-5 px-3 py-2 rounded bg-slate-900 border border-slate-700 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
          />
          <input
            type="text"
            value={presetNotes}
            onChange={e => setPresetNotes(e.target.value)}
            placeholder={
              isFr
                ? 'Note opérateur optionnelle (consignes, objectifs)...'
                : 'Optional operator note (setpoints, test objective)...'
            }
            className="md:col-span-4 px-3 py-2 rounded bg-slate-900 border border-slate-700 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
          />
          <button
            type="submit"
            className="md:col-span-3 inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold transition-colors whitespace-nowrap shrink-0"
          >
            <BookmarkPlus className="w-4 h-4" />
            <span>{isFr ? 'Sauvegarder Process Preset' : 'Save Process Preset'}</span>
          </button>
        </form>

        {/* Unboxed Live Capture Summary */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono text-slate-400 tabular-nums">
          <span className="text-slate-300 font-semibold">
            {isFr ? 'Capture instantanée :' : 'Live capture scope:'}
          </span>
          <span>Alim {liveSetpoints.feedFlowM3h.toFixed(0)} m³/h</span>
          <span aria-hidden="true">·</span>
          <span>W/Lu {liveSetpoints.targetWashRatio.toFixed(2)}</span>
          <span aria-hidden="true">·</span>
          <span>LT H₂SO₄ {liveSetpoints.leachAcidAdditionKgPerTonne.toFixed(0)} kg/t</span>
          <span aria-hidden="true">·</span>
          <span>TK-204 pH {liveSetpoints.neutMasterTargetPh.toFixed(2)} ({liveSetpoints.neutLimeDosingRateKgH.toFixed(0)} kg/h Ca(OH)₂)</span>
          <span aria-hidden="true">·</span>
          <span>SX O/A {liveSetpoints.sxOaRatio.toFixed(2)}</span>
          <span aria-hidden="true">·</span>
          <span>EW {liveSetpoints.ewCurrentDensityAm2} A/m²</span>
        </div>
      </div>

      {/* Main Split Console: Left Library / Right Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-800">
        {/* Left: Saved Process Presets List */}
        <div className="lg:col-span-5 p-4 space-y-3 max-h-[560px] overflow-y-auto">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="font-bold text-slate-300">
              {isFr ? `Presets Enregistrés (${processPresets.length})` : `Saved Process Presets (${processPresets.length})`}
            </span>
            <span className="text-[11px] text-slate-500">
              {isFr ? 'Charger ou comparer' : 'Load or compare'}
            </span>
          </div>

          <div className="space-y-2.5">
            {processPresets.map(preset => {
              const isLoaded = activePresetId === preset.id;
              const isSlotA = compareIdA === preset.id;
              const isSlotB = compareIdB === preset.id;

              return (
                <div
                  key={preset.id}
                  className={`p-3 rounded bg-slate-950 border transition-colors font-mono text-xs space-y-2 ${
                    isLoaded
                      ? 'border-cyan-500/70'
                      : 'border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-slate-100 truncate">{preset.name}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5 tabular-nums">
                        {preset.isBuiltIn ? (isFr ? 'Référence' : 'Baseline') : isFr ? 'Personnalisé' : 'Custom'}
                        {' · '}
                        {preset.createdAt}
                        {' · '}
                        t={preset.simTimeSeconds}s
                      </div>
                    </div>
                    {isLoaded && (
                      <span className="text-[10px] font-bold text-cyan-400 whitespace-nowrap shrink-0">
                        {isFr ? 'CHARGÉ' : 'LOADED'}
                      </span>
                    )}
                  </div>

                  {preset.notes && (
                    <p className="text-[11px] text-slate-400 font-sans leading-snug">
                      {preset.notes}
                    </p>
                  )}

                  {/* Key Setpoints & Results Preview */}
                  <div className="grid grid-cols-3 gap-1.5 pt-1.5 border-t border-slate-800/80 text-[10px] tabular-nums">
                    <div>
                      <span className="text-slate-500 block">W/Lu · pH</span>
                      <span className="text-slate-200 font-semibold">
                        {preset.setpoints.targetWashRatio.toFixed(2)} · {preset.setpoints.neutMasterTargetPh.toFixed(1)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">CCD Cu / Co</span>
                      <span className="text-cyan-300 font-semibold">
                        {preset.results.ccdCuRecoveryPct.toFixed(1)}% / {preset.results.ccdCoRecoveryPct.toFixed(1)}%
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Cu Cathode</span>
                      <span className="text-amber-300 font-semibold">
                        {preset.results.cathodeCuTpd.toFixed(1)} t/j
                      </span>
                    </div>
                  </div>

                  {/* Preset Controls */}
                  <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-1.5">
                    <button
                      type="button"
                      onClick={() => loadProcessPreset(preset.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] whitespace-nowrap shrink-0"
                    >
                      <Play className="w-3 h-3" />
                      <span>{isFr ? 'Charger' : 'Load'}</span>
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setCompareIdA(preset.id)}
                        className={`px-2 py-1 rounded text-[10px] font-semibold border whitespace-nowrap shrink-0 ${
                          isSlotA
                            ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                            : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                        }`}
                      >
                        {isFr ? 'Comp. A' : 'Slot A'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setCompareIdB(preset.id)}
                        className={`px-2 py-1 rounded text-[10px] font-semibold border whitespace-nowrap shrink-0 ${
                          isSlotB
                            ? 'bg-indigo-500 text-white border-indigo-400'
                            : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                        }`}
                      >
                        {isFr ? 'Comp. B' : 'Slot B'}
                      </button>
                      {!preset.isBuiltIn && (
                        <>
                          <button
                            type="button"
                            onClick={() => refreshProcessPresetResults(preset.id)}
                            title={
                              isFr
                                ? 'Mettre à jour les résultats simulés avec l’état actuel'
                                : 'Re-capture current steady-state simulation results into this preset'
                            }
                            className="p-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300"
                          >
                            <RefreshCw className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteProcessPreset(preset.id)}
                            title={isFr ? 'Supprimer ce preset' : 'Delete preset'}
                            className="p-1 rounded bg-slate-900 hover:bg-rose-950 border border-slate-700 hover:border-rose-600 text-slate-400 hover:text-rose-300"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Side-by-Side Comparison Matrix */}
        <div className="lg:col-span-7 p-4 space-y-3 font-mono text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 p-0.5 bg-slate-950 rounded border border-slate-800">
              <button
                type="button"
                onClick={() => setCompareTab('RESULTS')}
                className={`px-3 py-1 rounded text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                  compareTab === 'RESULTS'
                    ? 'bg-cyan-500 text-slate-950'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {isFr ? 'Résultats Simulation' : 'Simulation Results'}
              </button>
              <button
                type="button"
                onClick={() => setCompareTab('SETPOINTS')}
                className={`px-3 py-1 rounded text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                  compareTab === 'SETPOINTS'
                    ? 'bg-cyan-500 text-slate-950'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {isFr ? 'Consignes Cuves & Dosages' : 'Tank Setpoints & Dosing'}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <select
                value={compareIdA}
                onChange={e => setCompareIdA(e.target.value)}
                aria-label={isFr ? 'Sélectionner Preset A' : 'Select Preset A'}
                className="bg-slate-950 border border-cyan-500/40 text-cyan-300 px-2 py-1 rounded max-w-[180px]"
              >
                {processPresets.map(p => (
                  <option key={p.id} value={p.id}>
                    A: {p.name}
                  </option>
                ))}
              </select>
              <select
                value={compareIdB}
                onChange={e => setCompareIdB(e.target.value)}
                aria-label={isFr ? 'Sélectionner Preset B' : 'Select Preset B'}
                className="bg-slate-950 border border-indigo-500/40 text-indigo-300 px-2 py-1 rounded max-w-[180px]"
              >
                {processPresets.map(p => (
                  <option key={p.id} value={p.id}>
                    B: {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded overflow-x-auto">
            {compareTab === 'RESULTS' ? (
              <table className="w-full text-left text-xs border-collapse tabular-nums">
                <thead>
                  <tr className="bg-slate-900/90 border-b border-slate-800 text-slate-400">
                    <th className="py-2 px-3">{isFr ? 'Indicateur Procédé' : 'Process Outcome'}</th>
                    <th className="py-2 px-3 text-right text-amber-300">
                      {isFr ? 'En Direct' : 'Live Sim'}
                    </th>
                    <th className="py-2 px-3 text-right text-cyan-300 truncate max-w-[120px]">
                      {presetA ? `A · ${presetA.name.slice(0, 14)}` : 'Preset A'}
                    </th>
                    <th className="py-2 px-3 text-right">{isFr ? 'Δ (Live-A)' : 'Δ (Live-A)'}</th>
                    <th className="py-2 px-3 text-right text-indigo-300 truncate max-w-[120px]">
                      {presetB ? `B · ${presetB.name.slice(0, 14)}` : 'Preset B'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {resultRows.map(row => {
                    const liveVal = row.get(liveResults);
                    const aVal = presetA ? row.get(presetA.results) : undefined;
                    const bVal = presetB ? row.get(presetB.results) : undefined;
                    const delta = formatDelta(liveVal, aVal, row.digits, row.higherIsBetter);

                    return (
                      <tr key={row.labelEn} className="hover:bg-slate-900/60">
                        <td className="py-1.5 px-3 text-slate-200">
                          {isFr ? row.labelFr : row.labelEn}
                          {row.unit && <span className="text-slate-500 ml-1">({row.unit})</span>}
                        </td>
                        <td className="py-1.5 px-3 text-right font-bold text-amber-300">
                          {liveVal.toFixed(row.digits)}
                        </td>
                        <td className="py-1.5 px-3 text-right text-cyan-300">
                          {aVal !== undefined ? aVal.toFixed(row.digits) : '—'}
                        </td>
                        <td className={`py-1.5 px-3 text-right ${delta.cls}`}>{delta.text}</td>
                        <td className="py-1.5 px-3 text-right text-indigo-300">
                          {bVal !== undefined ? bVal.toFixed(row.digits) : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <table className="w-full text-left text-xs border-collapse tabular-nums">
                <thead>
                  <tr className="bg-slate-900/90 border-b border-slate-800 text-slate-400">
                    <th className="py-2 px-3">{isFr ? 'Consigne / Dosage Cuve' : 'Tank Setpoint / Dosing'}</th>
                    <th className="py-2 px-3 text-right text-amber-300">
                      {isFr ? 'En Direct' : 'Live Sim'}
                    </th>
                    <th className="py-2 px-3 text-right text-cyan-300 truncate max-w-[120px]">
                      {presetA ? `A · ${presetA.name.slice(0, 14)}` : 'Preset A'}
                    </th>
                    <th className="py-2 px-3 text-right">{isFr ? 'Δ (Live-A)' : 'Δ (Live-A)'}</th>
                    <th className="py-2 px-3 text-right text-indigo-300 truncate max-w-[120px]">
                      {presetB ? `B · ${presetB.name.slice(0, 14)}` : 'Preset B'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {setpointRows.map(row => {
                    const liveVal = row.get(liveSetpoints);
                    const aVal = presetA ? row.get(presetA.setpoints) : undefined;
                    const bVal = presetB ? row.get(presetB.setpoints) : undefined;
                    const delta = formatDelta(liveVal, aVal, row.digits, null);

                    return (
                      <tr key={row.labelEn} className="hover:bg-slate-900/60">
                        <td className="py-1.5 px-3 text-slate-200">
                          {isFr ? row.labelFr : row.labelEn}
                          {row.unit && <span className="text-slate-500 ml-1">({row.unit})</span>}
                        </td>
                        <td className="py-1.5 px-3 text-right font-bold text-amber-300">
                          {liveVal.toFixed(row.digits)}
                        </td>
                        <td className="py-1.5 px-3 text-right text-cyan-300">
                          {aVal !== undefined ? aVal.toFixed(row.digits) : '—'}
                        </td>
                        <td className={`py-1.5 px-3 text-right ${delta.cls}`}>{delta.text}</td>
                        <td className="py-1.5 px-3 text-right text-indigo-300">
                          {bVal !== undefined ? bVal.toFixed(row.digits) : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
