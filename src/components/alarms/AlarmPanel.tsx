import React, { useState } from 'react';
import { useSimulation } from '../../context/SimulationContext';
import { translations } from '../../i18n/translations';
import { Alarm, AlarmSeverity, AlarmCategory } from '../../types/alarms';
import { ProcessAlertSystem } from './ProcessAlertSystem';
import {
  Bell,
  AlertOctagon,
  AlertTriangle,
  Info,
  CheckCircle2,
  Filter,
  VolumeX,
  RotateCcw,
  Check,
  Clock,
  Radio,
} from 'lucide-react';

export const AlarmPanel: React.FC = () => {
  const {
    state,
    language,
    acknowledgeAlarm,
    acknowledgeAllAlarms,
    resetClearedAlarms,
  } = useSimulation();

  const t = translations[language];
  const [activeTab, setActiveTab] = useState<'ACTIVE' | 'HISTORY'>('ACTIVE');
  const [severityFilter, setSeverityFilter] = useState<AlarmSeverity | 'ALL'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<AlarmCategory | 'ALL'>('ALL');

  // Filter alarms
  const displayedAlarms = (activeTab === 'ACTIVE' ? state.alarms : state.alarmHistory).filter(alarm => {
    if (activeTab === 'ACTIVE' && alarm.cleared) return false;
    if (severityFilter !== 'ALL' && alarm.severity !== severityFilter) return false;
    if (categoryFilter !== 'ALL' && alarm.category !== categoryFilter) return false;
    return true;
  });

  const criticalCount = state.alarms.filter(a => !a.cleared && a.severity === 'CRITICAL').length;
  const warningCount = state.alarms.filter(a => !a.cleared && a.severity === 'WARNING').length;
  const infoCount = state.alarms.filter(a => !a.cleared && a.severity === 'INFORMATION').length;
  const unackCount = state.alarms.filter(a => !a.cleared && !a.acknowledged).length;

  return (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100 p-4 space-y-4 overflow-y-auto">
      {/* Concentration & Cu/Co Recovery Monitor (5 Units) */}
      <ProcessAlertSystem mode="console" />

      {/* Banner & Summary Stats */}
      <div className="bg-slate-900 border border-slate-800 p-3.5 rounded flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-100 font-mono flex items-center gap-2">
              {t.alarms.title}
              <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-400 font-normal">
                Norme ANSI/ISA-18.2
              </span>
            </h2>
            <p className="text-xs text-slate-400">
              Surveillance proactive des seuils hydrauliques, mécaniques et bilans massiques
            </p>
          </div>
        </div>

        {/* Severity Counters */}
        <div className="flex items-center gap-2 font-mono text-xs">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-rose-950/60 border border-rose-900/60 text-rose-300">
            <AlertOctagon className="w-4 h-4 text-rose-400" />
            <span>Critiques: <strong>{criticalCount}</strong></span>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-amber-950/60 border border-amber-900/60 text-amber-300">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            <span>Avertissements: <strong>{warningCount}</strong></span>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-blue-950/60 border border-blue-900/60 text-blue-300">
            <Info className="w-4 h-4 text-blue-400" />
            <span>Info: <strong>{infoCount}</strong></span>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-800 border border-slate-700 text-slate-200">
            <Radio className="w-4 h-4 text-amber-400" />
            <span>Non-Acquittées: <strong>{unackCount}</strong></span>
          </div>
        </div>

        {/* Global Actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={acknowledgeAllAlarms}
            disabled={unackCount === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-bold font-mono transition-colors"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{t.alarms.acknowledgeAll}</span>
          </button>

          <button
            onClick={resetClearedAlarms}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t.alarms.resetCleared}</span>
          </button>
        </div>
      </div>

      {/* Tabs & Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/80 px-4 py-2 rounded border border-slate-800 text-xs">
        {/* Tabs */}
        <div className="flex items-center gap-2 font-mono">
          <button
            onClick={() => setActiveTab('ACTIVE')}
            className={`px-3 py-1 rounded transition-colors ${
              activeTab === 'ACTIVE'
                ? 'bg-amber-500 text-slate-950 font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t.alarms.activeTab} ({state.alarms.filter(a => !a.cleared).length})
          </button>
          <button
            onClick={() => setActiveTab('HISTORY')}
            className={`px-3 py-1 rounded transition-colors ${
              activeTab === 'HISTORY'
                ? 'bg-amber-500 text-slate-950 font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t.alarms.historyTab} ({state.alarmHistory.length})
          </button>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-3 font-mono">
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500">{t.alarms.filterSeverity}:</span>
            <select
              value={severityFilter}
              onChange={e => setSeverityFilter(e.target.value as any)}
              className="bg-slate-950 border border-slate-800 text-slate-300 px-2 py-1 rounded"
            >
              <option value="ALL">Toutes</option>
              <option value="CRITICAL">CRITIQUE</option>
              <option value="WARNING">AVERTISSEMENT</option>
              <option value="INFORMATION">INFO</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-slate-500">{t.alarms.filterCategory}:</span>
            <select
              value={categoryFilter}
              onChange={e => setCategoryFilter(e.target.value as any)}
              className="bg-slate-950 border border-slate-800 text-slate-300 px-2 py-1 rounded"
            >
              <option value="ALL">Toutes</option>
              <option value="HYDRAULIC">Hydraulique</option>
              <option value="EQUIPMENT">Équipement</option>
              <option value="PROCESS">Procédé</option>
              <option value="MODEL_VALIDATION">Bilan / Modèle</option>
            </select>
          </div>
        </div>
      </div>

      {/* Alarms Table */}
      <div className="flex-1 bg-slate-900 border border-slate-800 rounded overflow-x-auto min-h-[350px]">
        {displayedAlarms.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center p-8 text-center text-slate-500 space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-500/40" />
            <p className="text-sm font-mono">{t.alarms.noActiveAlarms}</p>
          </div>
        ) : (
          <table className="w-full text-left text-xs font-mono border-collapse">
            <thead>
              <tr className="bg-slate-950/80 border-b border-slate-800 text-slate-400">
                <th className="py-2.5 px-3">Sévérité</th>
                <th className="py-2.5 px-3">Heure</th>
                <th className="py-2.5 px-3">Équipement</th>
                <th className="py-2.5 px-3">Description Alarme</th>
                <th className="py-2.5 px-3">Valeur / Seuil</th>
                <th className="py-2.5 px-3">Catégorie</th>
                <th className="py-2.5 px-3 text-center">Acquittement</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {displayedAlarms.map(alarm => {
                const isCrit = alarm.severity === 'CRITICAL';
                const isWarn = alarm.severity === 'WARNING';

                return (
                  <tr
                    key={`${alarm.id}-${alarm.timestamp}`}
                    className={`transition-colors ${
                      !alarm.acknowledged
                        ? isCrit
                          ? 'bg-rose-950/25 hover:bg-rose-950/40'
                          : 'bg-amber-950/20 hover:bg-amber-950/30'
                        : 'hover:bg-slate-800/40'
                    }`}
                  >
                    {/* Severity Badge */}
                    <td className="py-2 px-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                          isCrit
                            ? 'bg-rose-500 text-white animate-pulse'
                            : isWarn
                            ? 'bg-amber-500 text-slate-950 font-bold'
                            : 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                        }`}
                      >
                        {isCrit ? (
                          <AlertOctagon className="w-3 h-3" />
                        ) : isWarn ? (
                          <AlertTriangle className="w-3 h-3" />
                        ) : (
                          <Info className="w-3 h-3" />
                        )}
                        <span>{t.alarms.severity[alarm.severity]}</span>
                      </span>
                    </td>

                    {/* Timestamp */}
                    <td className="py-2 px-3 text-slate-400">{alarm.timestamp}</td>

                    {/* Equipment Tag */}
                    <td className="py-2 px-3 font-bold text-amber-300">{alarm.equipmentId}</td>

                    {/* Description */}
                    <td className="py-2 px-3 text-slate-200">
                      {language === 'fr' ? alarm.descriptionFr : alarm.description}
                    </td>

                    {/* Value & Threshold */}
                    <td className="py-2 px-3 text-slate-300 font-semibold">
                      <span className={isCrit ? 'text-rose-400 font-bold' : isWarn ? 'text-amber-300' : 'text-slate-300'}>
                        {alarm.currentValue} {alarm.unit}
                      </span>
                      <span className="text-slate-500 font-normal"> / {alarm.threshold} {alarm.unit}</span>
                    </td>

                    {/* Category */}
                    <td className="py-2 px-3 text-slate-400 text-[11px]">{alarm.category}</td>

                    {/* Ack status */}
                    <td className="py-2 px-3 text-center">
                      {alarm.acknowledged ? (
                        <span className="text-emerald-400 text-[11px] flex items-center justify-center gap-1">
                          <Check className="w-3 h-3" /> Acquittée
                        </span>
                      ) : (
                        <span className="text-rose-400 font-bold text-[11px] animate-pulse">
                          NON ACQUITTÉE
                        </span>
                      )}
                    </td>

                    {/* Action */}
                    <td className="py-2 px-3 text-right">
                      {!alarm.acknowledged && (
                        <button
                          onClick={() => acknowledgeAlarm(alarm.id)}
                          className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 hover:text-white text-[11px] font-bold transition-colors"
                        >
                          Acquitter
                        </button>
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
  );
};
