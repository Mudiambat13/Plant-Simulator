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

  const navItems: { id: AppView; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'synoptic', label: t.nav.synoptic, icon: <Activity className="w-4 h-4" /> },
    { id: 'plant', label: t.nav.plant, icon: <Factory className="w-4 h-4" /> },
    { id: 'equipment', label: t.nav.equipment, icon: <Sliders className="w-4 h-4" /> },
    { id: 'trends', label: t.nav.trends, icon: <TrendingUp className="w-4 h-4" /> },
    {
      id: 'alarms',
      label: t.nav.alarms,
      icon: <Bell className="w-4 h-4" />,
      badge: activeAlarmCount,
    },
    { id: 'scenarios', label: t.nav.scenarios, icon: <Layers className="w-4 h-4" /> },
    { id: 'training', label: t.nav.training, icon: <BookOpen className="w-4 h-4" /> },
    { id: 'analytics', label: t.nav.analytics, icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'modelSettings', label: t.nav.modelSettings, icon: <Wrench className="w-4 h-4" /> },
  ];

  const handleSnapshot = () => {
    createSnapshot();
    setSnapshotMsg(true);
    setTimeout(() => setSnapshotMsg(false), 2000);
  };

  return (
    <header className="border-b border-slate-800 bg-slate-900/95 text-slate-100 sticky top-0 z-40 backdrop-blur select-none">
      {/* Top Banner */}
      <div className="px-4 py-2 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80">
        {/* Identity */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 font-bold font-mono text-lg shadow-inner">
            7
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono tracking-wider text-xs px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-amber-400 font-bold uppercase">
                SCADA / CCD-01..07
              </span>
              <h1 className="text-base font-bold tracking-tight text-slate-100 flex items-center gap-2">
                {t.appTitle}
                <span className="text-xs font-normal text-slate-400 hidden lg:inline">
                  — {t.appSubtitle}
                </span>
              </h1>
            </div>
            <p className="text-[11px] text-slate-400 leading-none mt-0.5">
              {t.tagline}
            </p>
          </div>
        </div>

        {/* Live Simulation Controls & Status */}
        <div className="flex items-center flex-wrap gap-2">
          {/* Status badge */}
          <div className="flex items-center gap-2 px-2.5 py-1 rounded bg-slate-950/80 border border-slate-800 font-mono text-xs">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                state.isRunning ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
              }`}
            />
            <span className={state.isRunning ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>
              {state.isRunning ? t.status.running : t.status.paused}
            </span>
          </div>

          {/* Simulated Time */}
          <div className="flex items-center gap-1.5 px-3 py-1 rounded bg-slate-950 border border-slate-800 font-mono text-xs text-slate-200">
            <span className="text-[10px] text-slate-400 uppercase tracking-wider">{t.status.simTime}:</span>
            <span className="text-sm font-semibold text-amber-300">{formattedTime}</span>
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
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-mono border ${
              state.massBalance.isValid
                ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-300'
                : 'bg-rose-950/40 border-rose-800/60 text-rose-300 animate-pulse'
            }`}
            title={`Solids err: ${state.massBalance.solidsBalanceErrorPct.toFixed(2)}%, Cu err: ${state.massBalance.cuBalanceErrorPct.toFixed(2)}%`}
          >
            {state.massBalance.isValid ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
            )}
            <span className="text-[11px] hidden md:inline font-semibold">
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

      {/* Navigation tabs bar */}
      <div className="px-4 flex items-center gap-1 overflow-x-auto no-scrollbar bg-slate-950/60 text-xs border-t border-slate-800/40">
        {navItems.map(item => {
          const isActive = view === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setView(item.id)}
              className={`flex items-center gap-2 px-3 py-2 border-b-2 font-medium transition-all whitespace-nowrap ${
                isActive
                  ? 'border-amber-400 text-amber-400 bg-amber-500/5 font-semibold'
                  : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.badge !== undefined && item.badge > 0 && (
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold font-mono ${
                    criticalAlarmCount > 0 ? 'bg-rose-500 text-white animate-bounce' : 'bg-amber-500 text-slate-950'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </header>
  );
};
