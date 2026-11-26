import React from 'react';
import { useSimulation } from '../context/SimulationContext';
import { translations } from '../i18n/translations';
import {
  TrendingUp,
  Droplets,
  Flame,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';

export const KPIOverviewBar: React.FC = () => {
  const { state, language, setSelectedSection } = useSimulation();
  const t = translations[language];
  const { kpis, inputs, massBalance } = state;

  const kpiItems = [
    {
      title: t.kpis.feedSolids,
      value: inputs.feedSolidsTph.toFixed(1),
      unit: 't/h dry',
      origin: t.kpis.measured,
      subtext: `${inputs.feedSolidsDensityPct.toFixed(1)}% solids w/w`,
      icon: <Flame className="w-3.5 h-3.5 text-amber-400 shrink-0" />,
      color: 'border-amber-500/25 text-amber-300',
      onClick: () => setSelectedSection('feed'),
      clickableLabel: language === 'fr' ? 'Réglage Alim' : 'Feed Control',
    },
    {
      title: t.kpis.washFlow,
      value: inputs.washWaterFlowM3h.toFixed(1),
      unit: 'm³/h',
      origin: state.masterAutoRatioEnabled ? 'AUTO' : 'MANUEL',
      subtext: `W/Lu: ${kpis.washRatio.toFixed(2)} (${kpis.specificWashRatioM3PerTonne?.toFixed(2) ?? (inputs.feedSolidsTph > 0 ? (inputs.washWaterFlowM3h / inputs.feedSolidsTph).toFixed(2) : '0')} m³/t)`,
      icon: <Droplets className="w-3.5 h-3.5 text-cyan-400 shrink-0" />,
      color: state.masterAutoRatioEnabled ? 'border-emerald-500/30 text-emerald-300' : 'border-amber-500/30 text-amber-300',
      onClick: () => setSelectedSection('washRatio'),
      clickableLabel: state.masterAutoRatioEnabled
        ? language === 'fr'
          ? 'Auto Ratio (Cliquer)'
          : 'Auto Ratio (Click)'
        : language === 'fr'
        ? 'Manuel Lavage (Cliquer)'
        : 'Manual Wash (Click)',
    },
    {
      title: t.kpis.cuRecovery,
      value: kpis.cuRecoveryPct.toFixed(2),
      unit: '%',
      origin: t.kpis.calculated,
      subtext: `PLS ${kpis.plsCuGl.toFixed(2)} g/L · ${language === 'fr' ? 'Usine' : 'Plant'} ${(state.fullPlant.recoveryChain?.oreToMetalCuPct ?? state.fullPlant.overallCuRecoveryPct).toFixed(1)}%`,
      icon: <TrendingUp className="w-3.5 h-3.5 text-emerald-400 shrink-0" />,
      color: 'border-emerald-500/25 text-emerald-300',
      highlight: kpis.cuRecoveryPct >= 95.0 ? 'text-emerald-400' : 'text-amber-400',
    },
    {
      title: t.kpis.coRecovery,
      value: kpis.coRecoveryPct.toFixed(2),
      unit: '%',
      origin: t.kpis.calculated,
      subtext: `PLS ${kpis.plsCoGl.toFixed(2)} g/L · ${language === 'fr' ? 'Usine' : 'Plant'} ${(state.fullPlant.recoveryChain?.oreToMetalCoPct ?? state.fullPlant.overallCoRecoveryPct).toFixed(1)}%`,
      icon: <TrendingUp className="w-3.5 h-3.5 text-blue-400 shrink-0" />,
      color: 'border-blue-500/25 text-blue-300',
    },
    {
      title: t.kpis.cuLoss,
      value: kpis.tailingsCuLossKgH.toFixed(1),
      unit: 'kg/h Cu',
      origin: t.kpis.calculated,
      subtext: `Tailings liquor: ${kpis.tailingsCuLossGl.toFixed(3)} g/L Cu`,
      icon: <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />,
      color: 'border-rose-500/25 text-rose-300',
      highlight: kpis.tailingsCuLossKgH > 25.0 ? 'text-rose-400 font-bold' : 'text-slate-200',
    },
    {
      title: t.kpis.massBalance,
      value: Math.max(massBalance.solidsBalanceErrorPct, massBalance.cuBalanceErrorPct).toFixed(2),
      unit: '% Max Dev',
      origin: t.kpis.calculated,
      subtext: massBalance.isValid ? 'CONSERVATIVE OK' : 'CHECK SENSORS',
      icon: <ShieldCheck className="w-3.5 h-3.5 text-purple-400 shrink-0" />,
      color: massBalance.isValid ? 'border-purple-500/25 text-purple-300' : 'border-rose-500/50 text-rose-300',
      highlight: massBalance.isValid ? 'text-emerald-400' : 'text-rose-400',
    },
  ];

  return (
    <div className="bg-slate-900 border-b border-slate-800 px-4 py-2">
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2">
        {kpiItems.map((item, idx) => {
          const baseClass = `p-2 rounded bg-slate-950/80 border ${item.color} flex flex-col justify-between transition-colors text-left`;
          const inner = (
            <>
              <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1 gap-1">
                <span className="truncate font-medium">{item.title}</span>
                <div className="flex items-center gap-1 shrink-0">
                  {item.icon}
                  <span className="text-[9px] uppercase font-mono text-slate-500">
                    {item.origin}
                  </span>
                </div>
              </div>

              <div className="flex items-baseline font-mono">
                <span className={`text-lg font-bold tracking-tight tabular-nums ${item.highlight || 'text-slate-100'}`}>
                  {item.value}
                </span>
                <span className="text-[11px] uppercase text-slate-400 ml-1.5">{item.unit}</span>
              </div>

              <div className="text-[10px] font-mono text-slate-400 truncate mt-1 border-t border-slate-800/80 pt-0.5 tabular-nums">
                {item.subtext}
              </div>
            </>
          );

          if (item.onClick) {
            return (
              <button
                key={idx}
                type="button"
                onClick={item.onClick}
                className={`${baseClass} cursor-pointer hover:border-sky-400/60`}
                title={item.clickableLabel || item.title}
              >
                {inner}
              </button>
            );
          }

          return (
            <div key={idx} className={`${baseClass} hover:border-slate-700`} title={item.title}>
              {inner}
            </div>
          );
        })}
      </div>
    </div>
  );
};
