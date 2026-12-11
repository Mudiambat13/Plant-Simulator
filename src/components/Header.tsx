import React, { useState } from 'react';
import { useSimulation } from '../context/SimulationContext';
import { translations } from '../i18n/translations';
import {
  Play,
  Pause,
  RotateCcw,
  StepForward,
  Camera,
  Languages,
  Moon,
  Sun,
  Volume2,
  VolumeX,
  CheckCircle2,
  AlertTriangle,
  Activity,
  Layers,
  Sliders,
  TrendingUp,
  Bell,
  BookOpen,
  BarChart3,
  Wrench,
  AlertOctagon,
  Factory,
} from 'lucide-react';
import { AppView } from '../context/SimulationContext';

export const Header: React.FC = () => {
  const {
    state,
    view,
    setView,
    language,
    setLanguage,
    theme,
    setTheme,
    isMuted,
    setIsMuted,
    togglePlayPause,
    singleStep,
    resetSimulation,
    setSpeedMultiplier,
    createSnapshot,
  } = useSimulation();

  const [snapshotMsg, setSnapshotMsg] = useState(false);
  const t = translations[language];

  const activeAlarmCount = state.alarms.filter(a => !a.cleared).length;
  const criticalAlarmCount = state.alarms.filter(a => !a.cleared && a.severity === 'CRITICAL').length;

  const hours = Math.floor(state.simTimeSeconds / 3600);
  const minutes = Math.floor((state.simTimeSeconds % 3600) / 60);
  const seconds = Math.floor(state.simTimeSeconds % 60);
  const formattedTime = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  const isFr = language === 'fr';
  const navItems: { id: AppView; shortLabel: string; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'synoptic', shortLabel: 'P&ID', label: t.nav.synoptic, icon: <Activity className="w-3.5 h-3.5 shrink-0" /> },
    { id: 'plant', shortLabel: isFr ? 'Usine' : 'Plant', label: t.nav.plant, icon: <Factory className="w-3.5 h-3.5 shrink-0" /> },
    { id: 'equipment', shortLabel: isFr ? 'Étages' : 'Stages', label: t.nav.equipment, icon: <Sliders className="w-3.5 h-3.5 shrink-0" /> },
    { id: 'trends', shortLabel: isFr ? 'Courbes' : 'Trends', label: t.nav.trends, icon: <TrendingUp className="w-3.5 h-3.5 shrink-0" /> },
    {
      id: 'alarms',
      shortLabel: isFr ? 'Alarmes' : 'Alarms',
      label: t.nav.alarms,
      icon: <Bell className="w-3.5 h-3.5 shrink-0" />,
      badge: activeAlarmCount,
    },
    { id: 'scenarios', shortLabel: isFr ? 'Scénarios' : 'Scenarios', label: t.nav.scenarios, icon: <Layers className="w-3.5 h-3.5 shrink-0" /> },
    { id: 'training', shortLabel: isFr ? 'Formation' : 'Training', label: t.nav.training, icon: <BookOpen className="w-3.5 h-3.5 shrink-0" /> },
    { id: 'analytics', shortLabel: isFr ? 'Bilans' : 'Analytics', label: t.nav.analytics, icon: <BarChart3 className="w-3.5 h-3.5 shrink-0" /> },
    { id: 'modelSettings', shortLabel: isFr ? 'Modèle' : 'Model', label: t.nav.modelSettings, icon: <Wrench className="w-3.5 h-3.5 shrink-0" /> },
  ];

  const handleSnapshot = () => {
    createSnapshot();
    setSnapshotMsg(true);
    setTimeout(() => setSnapshotMsg(false), 2000);
  };

  return (
    <header className="border-b border-slate-800 bg-slate-900/95 text-slate-100 sticky top-0 z-40 backdrop-blur select-none">
      {/* Top Banner */}
      <div className="px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80">
        {/* Identity */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-7 h-7 rounded bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 font-bold font-mono text-sm">
            7
          </div>
          <h1 className="text-sm font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0">
            {t.appTitle}
          </h1>
        </div>

        {/* Live Simulation Controls & Status */}
        <div className="flex items-center flex-wrap gap-1.5">
          {/* Status badge */}
          <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-slate-950/80 border border-slate-800 font-mono text-[11px] whitespace-nowrap shrink-0">
            <span
              className={`w-2 h-2 rounded-full ${
                state.isRunning ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
              }`}
            />
            <span className={state.isRunning ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>
              {state.isRunning ? t.status.running : t.status.paused}
            </span>
          </div>

          {/* Simulated Time */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-950 border border-slate-800 font-mono text-xs text-slate-200 whitespace-nowrap shrink-0 tabular-nums">
            <span className="hidden xl:inline text-[10px] text-slate-400 uppercase tracking-wider">{t.status.simTime}:</span>
            <span className="text-xs sm:text-sm font-semibold text-amber-300">{formattedTime}</span>
          </div>

          {/* Control buttons */}
          <div className="flex items-center gap-1 bg-slate-950 p-0.5 rounded border border-slate-800">
            <button
              onClick={togglePlayPause}
              title={state.isRunning ? t.status.paused : t.status.running}
              className={`p-1.5 rounded text-xs font-medium transition-colors ${
                state.isRunning
                  ? 'bg-amber-500/20 text-amber-300 hover:bg-amber-500/30'
                  : 'bg-emerald-600 text-white hover:bg-emerald-500'
              }`}
            >
              {state.isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>

            <button
              onClick={singleStep}
              title={t.status.step}
              className="p-1.5 rounded text-xs text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
            >
              <StepForward className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={resetSimulation}
              title={t.status.reset}
              className="p-1.5 rounded text-xs text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={handleSnapshot}
              title={t.status.snapshot}
              className="p-1.5 rounded text-xs text-slate-300 hover:bg-slate-800 hover:text-white transition-colors relative"
            >
              <Camera className="w-3.5 h-3.5" />
              {snapshotMsg && (
                <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-[10px] bg-emerald-700 text-white px-1 rounded whitespace-nowrap z-50">
                  Saved!
                </span>
              )}
            </button>
          </div>

          {/* Speed Multiplier */}
          <div className="flex items-center gap-0.5 bg-slate-950 p-0.5 rounded border border-slate-800 text-[11px] font-mono">
            {[0.5, 1, 2, 5, 10].map(mult => (
              <button
                key={mult}
                onClick={() => setSpeedMultiplier(mult)}
                className={`px-1.5 py-0.5 rounded ${
                  state.speedMultiplier === mult
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {mult}x
              </button>
            ))}
          </div>

          {/* Mass balance indicator */}
          <div
            className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs font-mono border whitespace-nowrap shrink-0 ${
              state.massBalance.isValid
                ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-300'
                : 'bg-rose-950/40 border-rose-800/60 text-rose-300 animate-pulse'
            }`}
            title={`${t.kpis.massBalanceValid} — Solids err: ${state.massBalance.solidsBalanceErrorPct.toFixed(2)}%, Cu err: ${state.massBalance.cuBalanceErrorPct.toFixed(2)}%`}
          >
            {state.massBalance.isValid ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            ) : (
              <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
            )}
            <span className="text-[11px] hidden lg:inline xl:hidden font-semibold">
              {state.massBalance.isValid ? (isFr ? 'BILAN OK' : 'BAL OK') : (isFr ? 'BILAN !' : 'BAL !')}
            </span>
            <span className="text-[11px] hidden xl:inline font-semibold">
              {state.massBalance.isValid ? t.kpis.massBalanceValid : t.kpis.massBalanceWarning}
            </span>
          </div>

          {/* Utilities: Mute, Lang, Theme */}
          <div className="flex items-center gap-1 border-l border-slate-800 pl-2">
            <button
              onClick={() => setIsMuted(!isMuted)}
              title={isMuted ? 'Unmute' : 'Mute'}
              className="p-1.5 rounded text-slate-400 hover:text-slate-200 hover:bg-slate-800 text-xs"
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>

            <button
              onClick={() => setLanguage(language === 'fr' ? 'en' : 'fr')}
              title="Changer de langue / Switch Language"
              className="flex items-center gap-1 px-2 py-1 rounded bg-slate-950 border border-slate-800 hover:border-slate-700 text-xs text-amber-300 font-mono font-semibold"
            >
              <Languages className="w-3 h-3" />
              <span>{language.toUpperCase()}</span>
            </button>

            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              title="Toggle Theme"
              className="p-1.5 rounded text-slate-400 hover:text-slate-200 hover:bg-slate-800 text-xs"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Navigation tabs bar — fits all 9 views cleanly on PC without horizontal scrollbar */}
      <nav className="px-3 flex flex-wrap lg:flex-nowrap items-center justify-between gap-1 bg-slate-950/60 text-xs border-t border-slate-800/40">
        <div className="flex flex-wrap lg:flex-nowrap items-center gap-0.5 w-full">
          {navItems.map(item => {
            const isActive = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                title={item.label}
                onClick={() => setView(item.id)}
                className={`flex items-center justify-center gap-1.5 px-2.5 xl:px-3 py-1.5 border-b-2 font-medium transition-all whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'border-amber-400 text-amber-400 bg-amber-500/5 font-semibold'
                    : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                }`}
              >
                {item.icon}
                <span className="2xl:hidden">{item.shortLabel}</span>
                <span className="hidden 2xl:inline">{item.label}</span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold font-mono tabular-nums ${
                      criticalAlarmCount > 0 ? 'bg-rose-500 text-white' : 'bg-amber-500 text-slate-950'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </header>
  );
};
