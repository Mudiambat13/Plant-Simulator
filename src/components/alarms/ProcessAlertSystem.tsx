import React, { useMemo, useState } from 'react';
import { useSimulation } from '../../context/SimulationContext';
import { ProcessAlertLogEntry, ProcessUnitSection, RecoveryThresholdConfig } from '../../types/alarms';
import { evaluateConcentrationAndRecoveryChecks } from '../../simulation/processAlerts';
import {
  AlertOctagon,
  AlertTriangle,
  BellRing,
  Check,
  CheckCircle2,
  FlaskConical,
  RotateCcw,
  ShieldAlert,
  Sliders,
  Trash2,
  X,
  ArrowUpRight,
} from 'lucide-react';

interface ProcessAlertSystemProps {
  mode?: 'console' | 'notifier';
}

export const ProcessAlertSystem: React.FC<ProcessAlertSystemProps> = ({
  mode = 'console',
}) => {
  const {
    state,
    language,
    setView,
    focusDockSection,
    alertThresholds,
    updateAlertThresholds,
    applyAlertPreset,
    processAlertLogs,
    activeToastIds,
    acknowledgeProcessAlertLog,
    acknowledgeAllProcessAlertLogs,
    dismissToastAlert,
    clearResolvedProcessAlertLogs,
  } = useSimulation();

  const isFr = language === 'fr';
  const [sectionFilter, setSectionFilter] = useState<ProcessUnitSection | 'ALL'>('ALL');
  const [activeTab, setActiveTab] = useState<'MONITOR' | 'LOG' | 'THRESHOLDS'>('MONITOR');
  const [onlyActiveLogs, setOnlyActiveLogs] = useState<boolean>(false);

  const checks = useMemo(
    () => evaluateConcentrationAndRecoveryChecks(state, alertThresholds),
    [state, alertThresholds]
  );

  const breachedChecks = checks.filter(c => c.breached);
  const criticalBreaches = breachedChecks.filter(c => c.severity === 'CRITICAL');
  const warningBreaches = breachedChecks.filter(c => c.severity === 'WARNING');

  const navigateToSection = (sec: ProcessUnitSection) => {
    if (sec === 'FLOT') {
      setView('synoptic');
      focusDockSection('flotation');
    } else if (sec === 'LEACH') {
      setView('synoptic');
      focusDockSection('leaching');
    } else if (sec === 'SX' || sec === 'COSX') {
      setView('synoptic');
      focusDockSection('sx');
    } else if (sec === 'EW') {
      setView('synoptic');
      focusDockSection('ew');
    } else if (sec === 'NEUT') {
      setView('synoptic');
      focusDockSection('neutralization');
    } else if (sec === 'CCD') {
      setView('synoptic');
    } else {
      setView('plant');
    }
  };

  // =========================================================================
  // NOTIFIER MODE: Floating SCADA Visual Toast Alerts on Threshold Breaches
  // =========================================================================
  if (mode === 'notifier') {
    const toastEntries = activeToastIds
      .map(id => processAlertLogs.find(l => l.id === id))
      .filter((e): e is ProcessAlertLogEntry => Boolean(e && e.active));

    if (toastEntries.length === 0) return null;

    return (
      <div
        aria-live="polite"
        aria-label={isFr ? 'Notifications seuils Cu / Co' : 'Cu / Co threshold notifications'}
        className="fixed bottom-11 right-4 z-50 flex flex-col gap-2 w-[360px] max-w-[calc(100vw-2rem)] pointer-events-none"
      >
        {toastEntries.slice(0, 3).map(entry => {
          const isCrit = entry.severity === 'CRITICAL';
          return (
            <div
              key={entry.id}
              className={`pointer-events-auto rounded-lg border bg-slate-900 p-3 font-mono text-xs transition-all duration-200 ${
                isCrit ? 'border-rose-500/70' : 'border-amber-500/60'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  {isCrit ? (
                    <AlertOctagon className="w-4 h-4 text-rose-400 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                  )}
                  <span className={`font-bold truncate ${isCrit ? 'text-rose-300' : 'text-amber-300'}`}>
                    {isCrit ? (isFr ? 'SEUIL CRITIQUE' : 'CRITICAL BREACH') : isFr ? 'ALERTE RÉCUP.' : 'RECOVERY ALERT'}
                  </span>
                  <span className="text-slate-500">·</span>
                  <span className="text-slate-200 font-semibold whitespace-nowrap">{entry.unitId}</span>
                </div>

                <button
                  type="button"
                  onClick={() => dismissToastAlert(entry.id)}
                  title={isFr ? 'Masquer notification' : 'Dismiss notification'}
                  className="p-0.5 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-800 shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <p className="mt-1.5 text-[11px] text-slate-200 leading-snug">
                {isFr ? entry.messageFr : entry.messageEn}
              </p>

              <div className="mt-2 flex items-center justify-between gap-2 pt-2 border-t border-slate-800 text-[10px] text-slate-400 tabular-nums">
                <span>
                  {entry.metal} · {entry.measuredValue} {entry.unit} ({entry.comparator} {entry.thresholdValue}) · {entry.timestamp}
                </span>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => navigateToSection(entry.section)}
                    className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 font-semibold whitespace-nowrap shrink-0"
                  >
                    {isFr ? 'Voir' : 'Inspect'}
                  </button>
                  <button
                    type="button"
                    onClick={() => acknowledgeProcessAlertLog(entry.id)}
                    className="px-2 py-0.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold whitespace-nowrap shrink-0"
                  >
                    ACK
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // =========================================================================
  // CONSOLE MODE: 5-Unit Concentration Matrix, Thresholds & Breach Log
  // =========================================================================
  const { fullPlant, decanters, neutralizationSection, kpis } = state;
  const { leaching, sx, ew } = fullPlant;
  const leachTanks = leaching.tanks ?? [];
  const neutTanks = neutralizationSection.tanks ?? [];

  const sectionBadgeTone = (sec: ProcessUnitSection) => {
    const secChecks = checks.filter(c => c.section === sec);
    if (secChecks.some(c => c.breached && c.severity === 'CRITICAL')) {
      return { border: 'border-rose-500/60', text: 'text-rose-300', label: isFr ? 'CRITIQUE' : 'CRITICAL' };
    }
    if (secChecks.some(c => c.breached)) {
      return { border: 'border-amber-500/60', text: 'text-amber-300', label: isFr ? 'ALERTE' : 'WARNING' };
    }
    return { border: 'border-slate-800', text: 'text-emerald-400', label: 'NOMINAL' };
  };

  const filteredLogs = processAlertLogs.filter(entry => {
    if (onlyActiveLogs && !entry.active) return false;
    if (sectionFilter !== 'ALL' && entry.section !== sectionFilter) return false;
    return true;
  });

  const filteredChecks = checks.filter(
    chk => sectionFilter === 'ALL' || chk.section === sectionFilter
  );

  const thresholdFields: {
    key: keyof RecoveryThresholdConfig;
    section: ProcessUnitSection;
    labelFr: string;
    labelEn: string;
    unit: string;
    min: number;
    max: number;
    step: number;
    comparator: string;
  }[] = [
    { key: 'minFlotationCuRecoveryPct', section: 'FLOT', labelFr: 'Min Récupération Cu Flottation', labelEn: 'Min Flotation Cu Recovery', unit: '%', min: 70, max: 98.5, step: 0.5, comparator: '≥' },
    { key: 'minFlotationCoRecoveryPct', section: 'FLOT', labelFr: 'Min Récupération Co Flottation', labelEn: 'Min Flotation Co Recovery', unit: '%', min: 68, max: 97.5, step: 0.5, comparator: '≥' },
    { key: 'minCcdCuRecoveryPct', section: 'CCD', labelFr: 'Min Récupération Cu CCD', labelEn: 'Min CCD Cu Recovery', unit: '%', min: 70, max: 99, step: 0.5, comparator: '≥' },
    { key: 'minCcdCoRecoveryPct', section: 'CCD', labelFr: 'Min Récupération Co CCD', labelEn: 'Min CCD Co Recovery', unit: '%', min: 70, max: 99, step: 0.5, comparator: '≥' },
    { key: 'minPlsCuGl', section: 'CCD', labelFr: 'Min Titre Cu PLS (CCD-01)', labelEn: 'Min CCD-01 PLS Cu', unit: 'g/L', min: 4, max: 18, step: 0.5, comparator: '≥' },
    { key: 'maxCcd7TailingsCuGl', section: 'CCD', labelFr: 'Max Fuite Cu Rejets CCD-07', labelEn: 'Max CCD-07 Tailings Cu', unit: 'g/L', min: 0.1, max: 4.0, step: 0.05, comparator: '≤' },
    { key: 'maxCcd7TailingsCoGl', section: 'CCD', labelFr: 'Max Fuite Co Rejets CCD-07', labelEn: 'Max CCD-07 Tailings Co', unit: 'g/L', min: 0.02, max: 1.0, step: 0.02, comparator: '≤' },
    { key: 'minLeachCuRecoveryPct', section: 'LEACH', labelFr: 'Min Extraction Cu Lixiviation', labelEn: 'Min Leach Cu Extraction', unit: '%', min: 65, max: 98, step: 0.5, comparator: '≥' },
    { key: 'minLeachCoRecoveryPct', section: 'LEACH', labelFr: 'Min Extraction Co Lixiviation', labelEn: 'Min Leach Co Extraction', unit: '%', min: 60, max: 96, step: 0.5, comparator: '≥' },
    { key: 'minLeachOutletCuGl', section: 'LEACH', labelFr: 'Min Cu Dissous Sortie LT-104', labelEn: 'Min LT-104 Outlet Cu', unit: 'g/L', min: 8, max: 25, step: 0.5, comparator: '≥' },
    { key: 'minSxCuRecoveryPct', section: 'SX', labelFr: 'Min Rendement SX Cu', labelEn: 'Min SX Cu Efficiency', unit: '%', min: 75, max: 98.5, step: 0.5, comparator: '≥' },
    { key: 'maxSxRaffinateCuGl', section: 'SX', labelFr: 'Max Cu Raffinat SX', labelEn: 'Max SX Raffinate Cu', unit: 'g/L', min: 0.2, max: 4.0, step: 0.1, comparator: '≤' },
    { key: 'minCoSxRecoveryPct', section: 'COSX', labelFr: 'Min Extraction Co-SX (U-510)', labelEn: 'Min Co-SX Extraction (U-510)', unit: '%', min: 75, max: 98.5, step: 0.5, comparator: '≥' },
    { key: 'minEwAdvanceCuGl', section: 'EW', labelFr: 'Min Électrolyte Riche EW Cu', labelEn: 'Min EW Advance Cu', unit: 'g/L', min: 30, max: 55, step: 0.5, comparator: '≥' },
    { key: 'minEwSpentCuGl', section: 'EW', labelFr: 'Min Électrolyte Épuisé EW Cu', labelEn: 'Min EW Spent Cu', unit: 'g/L', min: 20, max: 40, step: 0.5, comparator: '≥' },
    { key: 'minEwCurrentEffPct', section: 'EW', labelFr: 'Min Rendement Courant EW', labelEn: 'Min EW Current Efficiency', unit: '%', min: 75, max: 97, step: 0.5, comparator: '≥' },
    { key: 'maxNeutEffluentCuPpm', section: 'NEUT', labelFr: 'Max Cu Résiduel TK-204', labelEn: 'Max TK-204 Residual Cu', unit: 'ppm', min: 0.05, max: 5.0, step: 0.05, comparator: '≤' },
    { key: 'maxNeutEffluentCoPpm', section: 'NEUT', labelFr: 'Max Co Résiduel TK-204', labelEn: 'Max TK-204 Residual Co', unit: 'ppm', min: 0.1, max: 5.0, step: 0.05, comparator: '≤' },
    { key: 'minOverallCuRecoveryPct', section: 'OVERALL', labelFr: 'Min Récupération Globale Cu', labelEn: 'Min Overall Cu Recovery', unit: '%', min: 65, max: 96, step: 0.5, comparator: '≥' },
    { key: 'minOverallCoRecoveryPct', section: 'OVERALL', labelFr: 'Min Récupération Globale Co', labelEn: 'Min Overall Co Recovery', unit: '%', min: 60, max: 94, step: 0.5, comparator: '≥' },
  ];

  return (
    <section
      aria-label={isFr ? 'Système de Surveillance Concentrations & Récupération Cu/Co' : 'ProcessAlertSystem Concentration & Recovery Monitor'}
      className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden text-slate-100"
    >
      {/* Top Header Strip */}
      <div className="px-4 py-3 bg-slate-950/70 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-9 h-9 rounded border flex items-center justify-center shrink-0 ${
              criticalBreaches.length > 0
                ? 'bg-rose-500/15 border-rose-500/40 text-rose-400'
                : warningBreaches.length > 0
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
            }`}
          >
            <BellRing className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-100 font-mono truncate">
              {isFr
                ? 'ProcessAlertSystem — Surveillance Concentrations & Récupération Cu / Co'
                : 'ProcessAlertSystem — Concentration & Cu / Co Recovery Watch'}
            </h3>
            <p className="text-[11px] text-slate-400 font-mono truncate">
              {isFr
                ? 'Lixiviation (LT-101..104) · CCD 7 Étages · SX · EW · Neutralisation (TK-201..204)'
                : 'Leaching (LT-101..104) · 7-Stage CCD · SX · EW · Neutralization (TK-201..204)'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-xs tabular-nums">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border font-semibold ${
              breachedChecks.length === 0
                ? 'bg-emerald-950/50 border-emerald-800/60 text-emerald-300'
                : criticalBreaches.length > 0
                ? 'bg-rose-950/50 border-rose-800/60 text-rose-300'
                : 'bg-amber-950/50 border-amber-800/60 text-amber-300'
            }`}
          >
            {breachedChecks.length === 0 ? (
              <CheckCircle2 className="w-3.5 h-3.5" />
            ) : (
              <ShieldAlert className="w-3.5 h-3.5" />
            )}
            <span>
              {breachedChecks.length === 0
                ? isFr
                  ? '0 Dépassement'
                  : '0 Breaches'
                : `${breachedChecks.length} ${isFr ? 'Seuils Dépassés' : 'Active Breaches'}`}
            </span>
          </span>

          <div className="flex items-center gap-1 bg-slate-900 p-0.5 rounded border border-slate-800">
            <button
              type="button"
              onClick={() => applyAlertPreset('NOMINAL')}
              className="px-2 py-1 rounded text-[11px] text-slate-300 hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              {isFr ? 'Seuils Nominaux' : 'Nominal Limits'}
            </button>
            <button
              type="button"
              onClick={() => applyAlertPreset('STRICT')}
              className="px-2 py-1 rounded text-[11px] text-cyan-300 hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              {isFr ? 'Seuils Stricts (96%)' : 'Strict Limits (96%)'}
            </button>
          </div>

          <button
            type="button"
            onClick={acknowledgeAllProcessAlertLogs}
            disabled={processAlertLogs.every(l => l.acknowledged)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-bold text-[11px] whitespace-nowrap shrink-0"
          >
            <Check className="w-3 h-3" />
            <span>{isFr ? 'Acquitter Tout' : 'Ack All'}</span>
          </button>
        </div>
      </div>

      {/* Sub-Tabs & Section Filter */}
      <div className="px-4 py-2 bg-slate-950/40 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
        <div className="flex items-center gap-1">
          {(
            [
              { id: 'MONITOR', labelFr: 'Moniteur 5 Unités', labelEn: '5-Unit Monitor' },
              { id: 'LOG', labelFr: `Journal Événements (${processAlertLogs.length})`, labelEn: `Breach Log (${processAlertLogs.length})` },
              { id: 'THRESHOLDS', labelFr: 'Seuils Cu / Co', labelEn: 'Cu / Co Thresholds' },
            ] as const
          ).map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1 rounded text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === tab.id
                  ? 'bg-cyan-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              {isFr ? tab.labelFr : tab.labelEn}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 overflow-x-auto">
          {(
            [
              { id: 'ALL', label: isFr ? 'Tout' : 'All' },
              { id: 'FLOT', label: 'Flot U-050' },
              { id: 'LEACH', label: 'LT-101..104' },
              { id: 'CCD', label: 'CCD 7 Étages' },
              { id: 'SX', label: 'Cu-SX' },
              { id: 'COSX', label: 'Co-SX' },
              { id: 'EW', label: 'EW' },
              { id: 'NEUT', label: 'TK-201..204' },
              { id: 'OVERALL', label: isFr ? 'Usine' : 'Plant' },
            ] as const
          ).map(f => (
            <button
              key={f.id}
              type="button"
              onClick={() => setSectionFilter(f.id)}
              className={`px-2 py-0.5 rounded text-[10px] border transition-colors whitespace-nowrap shrink-0 ${
                sectionFilter === f.id
                  ? 'bg-slate-800 text-amber-300 border-amber-500/40 font-bold'
                  : 'border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: LIVE CONCENTRATION & RECOVERY MONITOR */}
      {activeTab === 'MONITOR' && (
        <div className="p-4 space-y-4 font-mono text-xs">
          {/* 5 Unit Summary Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3 tabular-nums">
            {/* 1. Leaching (LT-101..104) */}
            {(() => {
              const tone = sectionBadgeTone('LEACH');
              const lt4 = leachTanks[3];
              return (
                <div className={`p-3 rounded bg-slate-950 border ${tone.border} flex flex-col justify-between gap-2`}>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-200">LT-101..104 Leach</span>
                    <span className={`text-[10px] font-bold ${tone.text}`}>{tone.label}</span>
                  </div>
                  <div className="space-y-1 text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Cu Ext / Out:</span>
                      <span className="text-cyan-300 font-bold">
                        {(leaching.effectiveCuExtractionPct ?? leaching.leachCuExtractionPct).toFixed(1)}% · {(lt4?.cuDissolvedGl ?? state.inputs.feedCuGl).toFixed(2)} g/L
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Co Ext / Out:</span>
                      <span className="text-indigo-300 font-bold">
                        {(leaching.effectiveCoExtractionPct ?? leaching.leachCoExtractionPct).toFixed(1)}% · {(lt4?.coDissolvedGl ?? state.inputs.feedCoGl).toFixed(2)} g/L
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-4 gap-1 pt-1 border-t border-slate-800/80 text-[10px] text-center">
                    {leachTanks.map(t => (
                      <div key={t.id} className="bg-slate-900 rounded py-1 px-0.5">
                        <div className="text-slate-500">LT{t.stageNumber}</div>
                        <div className="text-cyan-300 font-semibold">{t.cuDissolvedGl.toFixed(1)}</div>
                        <div className="text-indigo-300">{t.coDissolvedGl.toFixed(2)}</div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* 2. 7-Stage CCD */}
            {(() => {
              const tone = sectionBadgeTone('CCD');
              return (
                <div className={`p-3 rounded bg-slate-950 border ${tone.border} flex flex-col justify-between gap-2`}>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-200">CCD-01..07</span>
                    <span className={`text-[10px] font-bold ${tone.text}`}>{tone.label}</span>
                  </div>
                  <div className="space-y-1 text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Cu Rec / PLS:</span>
                      <span className="text-cyan-300 font-bold">
                        {kpis.cuRecoveryPct.toFixed(1)}% · {kpis.plsCuGl.toFixed(2)} g/L
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Co Rec / Tail:</span>
                      <span className="text-indigo-300 font-bold">
                        {kpis.coRecoveryPct.toFixed(1)}% · {kpis.tailingsCoLossGl.toFixed(3)} g/L
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-7 gap-0.5 pt-1 border-t border-slate-800/80 text-[9px] text-center">
                    {decanters.map(d => (
                      <div key={d.id} className="bg-slate-900 rounded py-1">
                        <div className="text-slate-500">C{d.stageNumber}</div>
                        <div className="text-cyan-300 font-semibold">{d.cuConcentrationGl.toFixed(1)}</div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* 3. SX */}
            {(() => {
              const tone = sectionBadgeTone('SX');
              return (
                <div className={`p-3 rounded bg-slate-950 border ${tone.border} flex flex-col justify-between gap-2`}>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-200">U-300 SX Cu</span>
                    <span className={`text-[10px] font-bold ${tone.text}`}>{tone.label}</span>
                  </div>
                  <div className="space-y-1 text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-slate-400">PLS → Raff Cu:</span>
                      <span className="text-cyan-300 font-bold">
                        {sx.plsCuGl.toFixed(2)} → {sx.raffinateCuGl.toFixed(2)} g/L
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Eff. SX / Co Raff:</span>
                      <span className="text-emerald-300 font-bold">
                        {sx.extractionEfficiencyPct.toFixed(1)}% · {sx.raffinateCoGl.toFixed(2)} g/L
                      </span>
                    </div>
                  </div>
                  <div className="pt-1 border-t border-slate-800/80 flex justify-between text-[10px] text-slate-400">
                    <span>O/A {sx.oaRatio.toFixed(2)}</span>
                    <span>Cu {sx.cuTransferredTph.toFixed(2)} t/h</span>
                  </div>
                </div>
              );
            })()}

            {/* 4. EW */}
            {(() => {
              const tone = sectionBadgeTone('EW');
              return (
                <div className={`p-3 rounded bg-slate-950 border ${tone.border} flex flex-col justify-between gap-2`}>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-200">U-400 EW Cu</span>
                    <span className={`text-[10px] font-bold ${tone.text}`}>{tone.label}</span>
                  </div>
                  <div className="space-y-1 text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Adv / Spent Cu:</span>
                      <span className="text-cyan-300 font-bold">
                        {sx.advanceElectrolyteCuGl.toFixed(1)} / {sx.spentElectrolyteCuGl.toFixed(1)} g/L
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Eff. / Cathode:</span>
                      <span className="text-amber-300 font-bold">
                        {ew.rectifierRunning ? `${ew.currentEfficiencyPct.toFixed(1)}%` : 'OFF'} · {ew.cathodeCuProductionTpd.toFixed(1)} t/j
                      </span>
                    </div>
                  </div>
                  <div className="pt-1 border-t border-slate-800/80 flex justify-between text-[10px] text-slate-400">
                    <span>{ew.currentDensityAm2} A/m²</span>
                    <span>{ew.rectifierRunning ? 'TR-401 ON' : 'TR-401 TRIP'}</span>
                  </div>
                </div>
              );
            })()}

            {/* 5. Neutralization (TK-201..204) */}
            {(() => {
              const tone = sectionBadgeTone('NEUT');
              return (
                <div className={`p-3 rounded bg-slate-950 border ${tone.border} flex flex-col justify-between gap-2`}>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-200">TK-201..204 Neut</span>
                    <span className={`text-[10px] font-bold ${tone.text}`}>{tone.label}</span>
                  </div>
                  <div className="space-y-1 text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-slate-400">TK-204 Cu / Co:</span>
                      <span className="text-emerald-300 font-bold">
                        {neutralizationSection.effluentCuPpm.toFixed(2)} / {neutralizationSection.effluentCoPpm.toFixed(2)} ppm
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Usine Cu / Co:</span>
                      <span className="text-amber-300 font-bold">
                        {fullPlant.overallCuRecoveryPct.toFixed(1)}% / {fullPlant.overallCoRecoveryPct.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-4 gap-1 pt-1 border-t border-slate-800/80 text-[10px] text-center">
                    {neutTanks.map(t => (
                      <div key={t.id} className="bg-slate-900 rounded py-1 px-0.5">
                        <div className="text-slate-500">T{t.stageNumber}</div>
                        <div className="text-emerald-300 font-semibold">{t.dissolvedCuPpm.toFixed(1)}</div>
                        <div className="text-slate-400">pH {t.currentPh.toFixed(1)}</div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Live Threshold Check Table */}
          <div className="bg-slate-950 border border-slate-800 rounded overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse tabular-nums">
              <thead>
                <tr className="bg-slate-900/90 border-b border-slate-800 text-slate-400">
                  <th className="py-2 px-3">{isFr ? 'État' : 'State'}</th>
                  <th className="py-2 px-3">{isFr ? 'Unité' : 'Unit'}</th>
                  <th className="py-2 px-3">{isFr ? 'Métal' : 'Metal'}</th>
                  <th className="py-2 px-3">{isFr ? 'Paramètre Surveillé' : 'Monitored Parameter'}</th>
                  <th className="py-2 px-3 text-right">{isFr ? 'Mesure' : 'Measured'}</th>
                  <th className="py-2 px-3 text-right">{isFr ? 'Seuil' : 'Threshold'}</th>
                  <th className="py-2 px-3 text-right">{isFr ? 'Action' : 'Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredChecks.map(chk => {
                  const isCrit = chk.breached && chk.severity === 'CRITICAL';
                  const isWarn = chk.breached && chk.severity === 'WARNING';
                  return (
                    <tr
                      key={chk.ruleId}
                      className={
                        isCrit
                          ? 'bg-rose-950/25'
                          : isWarn
                          ? 'bg-amber-950/20'
                          : 'hover:bg-slate-900/60'
                      }
                    >
                      <td className="py-2 px-3 whitespace-nowrap">
                        {chk.breached ? (
                          <span
                            className={`inline-flex items-center gap-1 font-bold ${
                              isCrit ? 'text-rose-400' : 'text-amber-300'
                            }`}
                          >
                            {isCrit ? <AlertOctagon className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
                            <span>{isCrit ? 'CRITICAL' : 'WARNING'}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>OK</span>
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-3 font-bold text-amber-300 whitespace-nowrap">{chk.unitId}</td>
                      <td className="py-2 px-3 text-cyan-300 whitespace-nowrap">{chk.metal}</td>
                      <td className="py-2 px-3 text-slate-200">{isFr ? chk.parameterFr : chk.parameterEn}</td>
                      <td
                        className={`py-2 px-3 text-right font-bold whitespace-nowrap ${
                          isCrit ? 'text-rose-400' : isWarn ? 'text-amber-300' : 'text-slate-100'
                        }`}
                      >
                        {chk.measuredValue} {chk.unit}
                      </td>
                      <td className="py-2 px-3 text-right text-slate-400 whitespace-nowrap">
                        {chk.comparator === '<' ? '≥' : '≤'} {chk.thresholdValue} {chk.unit}
                      </td>
                      <td className="py-2 px-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => navigateToSection(chk.section)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 text-[11px]"
                        >
                          <span>{isFr ? 'Ouvrir' : 'Open'}</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: BREACH & RECOVERY LOG */}
      {activeTab === 'LOG' && (
        <div className="p-4 space-y-3 font-mono text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setOnlyActiveLogs(!onlyActiveLogs)}
                className={`px-2.5 py-1 rounded border text-[11px] font-semibold transition-colors ${
                  onlyActiveLogs
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800'
                }`}
              >
                {onlyActiveLogs
                  ? isFr ? 'Actifs Uniquement' : 'Active Only'
                  : isFr ? 'Tous les Événements' : 'All Logged Events'}
              </button>
            </div>

            <button
              type="button"
              onClick={clearResolvedProcessAlertLogs}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px]"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{isFr ? 'Purger Résolus' : 'Clear Resolved'}</span>
            </button>
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded overflow-x-auto min-h-[240px]">
            {filteredLogs.length === 0 ? (
              <div className="p-8 text-center text-slate-500 space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-500/40 mx-auto" />
                <p>
                  {isFr
                    ? 'Aucun dépassement de seuil Cu / Co enregistré.'
                    : 'No Cu / Co concentration or recovery threshold breaches logged.'}
                </p>
              </div>
            ) : (
              <table className="w-full text-left text-xs border-collapse tabular-nums">
                <thead>
                  <tr className="bg-slate-900/90 border-b border-slate-800 text-slate-400">
                    <th className="py-2 px-3">{isFr ? 'Statut' : 'Status'}</th>
                    <th className="py-2 px-3">{isFr ? 'Heure' : 'Time'}</th>
                    <th className="py-2 px-3">{isFr ? 'Unité' : 'Unit'}</th>
                    <th className="py-2 px-3">{isFr ? 'Notification / Seuil' : 'Notification / Threshold'}</th>
                    <th className="py-2 px-3 text-right">{isFr ? 'Mesure / Limite' : 'Value / Limit'}</th>
                    <th className="py-2 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {filteredLogs.map(entry => {
                    const isCrit = entry.severity === 'CRITICAL';
                    return (
                      <tr key={entry.id} className={entry.active ? 'bg-slate-900/40' : 'opacity-70'}>
                        <td className="py-2 px-3 whitespace-nowrap">
                          {entry.active ? (
                            <span className={`font-bold ${isCrit ? 'text-rose-400' : 'text-amber-300'}`}>
                              {isCrit ? 'ACTIVE CRIT' : 'ACTIVE WARN'}
                            </span>
                          ) : (
                            <span className="text-emerald-400">
                              {isFr ? 'RÉSOLU' : 'RECOVERED'} {entry.resolvedAt ? `· ${entry.resolvedAt}` : ''}
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-3 text-slate-400 whitespace-nowrap">{entry.timestamp}</td>
                        <td className="py-2 px-3 font-bold text-amber-300 whitespace-nowrap">{entry.unitId}</td>
                        <td className="py-2 px-3 text-slate-200">
                          {isFr ? entry.messageFr : entry.messageEn}
                        </td>
                        <td className="py-2 px-3 text-right whitespace-nowrap">
                          <span className={isCrit ? 'text-rose-400 font-bold' : 'text-amber-300 font-bold'}>
                            {entry.measuredValue} {entry.unit}
                          </span>
                          <span className="text-slate-500"> ({entry.comparator} {entry.thresholdValue})</span>
                        </td>
                        <td className="py-2 px-3 text-right whitespace-nowrap">
                          {!entry.acknowledged ? (
                            <button
                              type="button"
                              onClick={() => acknowledgeProcessAlertLog(entry.id)}
                              className="px-2 py-0.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px]"
                            >
                              ACK
                            </button>
                          ) : (
                            <span className="text-emerald-400 text-[11px]">✓ ACK</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: INTERACTIVE CU / CO THRESHOLD CONFIGURATION */}
      {activeTab === 'THRESHOLDS' && (
        <div className="p-4 space-y-3 font-mono text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 text-slate-400">
            <span className="flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-cyan-400" />
              <span>
                {isFr
                  ? 'Réglez les seuils de récupération Cu/Co et limites de concentration par unité :'
                  : 'Adjust Cu/Co recovery thresholds and unit concentration limits:'}
              </span>
            </span>
            <button
              type="button"
              onClick={() => applyAlertPreset('NOMINAL')}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px]"
            >
              <RotateCcw className="w-3 h-3" />
              <span>{isFr ? 'Réinitialiser Défauts' : 'Reset Defaults'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 tabular-nums">
            {thresholdFields
              .filter(f => sectionFilter === 'ALL' || f.section === sectionFilter)
              .map(f => (
                <div
                  key={f.key}
                  className="p-2.5 rounded bg-slate-950 border border-slate-800 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-[10px] text-slate-500">
                      {f.section} · {f.comparator} {isFr ? 'Seuil' : 'Limit'}
                    </div>
                    <div className="text-[11px] font-semibold text-slate-200 truncate">
                      {isFr ? f.labelFr : f.labelEn}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <input
                      type="number"
                      min={f.min}
                      max={f.max}
                      step={f.step}
                      value={alertThresholds[f.key]}
                      onChange={e => {
                        const v = parseFloat(e.target.value);
                        if (!Number.isNaN(v)) {
                          updateAlertThresholds({ [f.key]: v });
                        }
                      }}
                      className="w-20 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-right text-cyan-300 font-bold text-xs focus:outline-none focus:border-cyan-400"
                    />
                    <span className="text-[10px] text-slate-400 w-7">{f.unit}</span>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}
    </section>
  );
};
