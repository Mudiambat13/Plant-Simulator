import React from 'react';
import { useSimulation } from '../context/SimulationContext';
import { translations } from '../i18n/translations';
import {
  TrendingUp,
  Droplets,
  Percent,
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
      icon: <Flame className="w-3.5 h-3.5 text-amber-400" />,
      color: 'border-amber-500/20 text-amber-300',
      onClick: () => setSelectedSection('feed'),
      clickableLabel: 'Réglage Alim',
    },
    {
      title: t.kpis.washFlow,
      value: inputs.washWaterFlowM3h.toFixed(1),
      unit: 'm³/h',
      origin: state.masterAutoRatioEnabled ? 'AUTO' : 'MANUEL',
      subtext: `Ratio W/Lu: ${kpis.washRatio.toFixed(2)} (${kpis.specificWashRatioM3PerTonne?.toFixed(2) ?? (inputs.feedSolidsTph > 0 ? (inputs.washWaterFlowM3h / inputs.feedSolidsTph).toFixed(2) : '0')} m³/t)`,
      icon: <Droplets className="w-3.5 h-3.5 text-cyan-400" />,
      color: state.masterAutoRatioEnabled ? 'border-emerald-500/30 text-emerald-300' : 'border-amber-500/30 text-amber-300',
      onClick: () => setSelectedSection('washRatio'),
      clickableLabel: state.masterAutoRatioEnabled ? 'Auto Ratio (Cliquer)' : 'Manuel Lavage (Cliquer)',
    },
    {
      title: t.kpis.cuRecovery,
      value: kpis.cuRecoveryPct.toFixed(2),
      unit: '%',
      origin: t.kpis.calculated,
      subtext: `PLS ${kpis.plsCuGl.toFixed(2)} g/L · Usine ${(state.fullPlant.recoveryChain?.oreToMetalCuPct ?? state.fullPlant.overallCuRecoveryPct).toFixed(1)}%`,
      icon: <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />,
      color: 'border-emerald-500/20 text-emerald-300',
      highlight: kpis.cuRecoveryPct >= 95.0 ? 'text-emerald-400' : 'text-amber-400',
    },
    {
      title: t.kpis.coRecovery,
      value: kpis.coRecoveryPct.toFixed(2),
      unit: '%',
      origin: t.kpis.calculated,
      subtext: `PLS ${kpis.plsCoGl.toFixed(2)} g/L · Usine ${(state.fullPlant.recoveryChain?.oreToMetalCoPct ?? state.fullPlant.overallCoRecoveryPct).toFixed(1)}%`,
      icon: <TrendingUp className="w-3.5 h-3.5 text-blue-400" />,
      color: 'border-blue-500/20 text-blue-300',
    },
    {
      title: t.kpis.cuLoss,
      value: kpis.tailingsCuLossKgH.toFixed(1),
      unit: 'kg/h Cu',
      origin: t.kpis.calculated,
      subtext: `Tailings liquor: ${kpis.tailingsCuLossGl.toFixed(3)} g/L Cu`,
      icon: <AlertCircle className="w-3.5 h-3.5 text-rose-400" />,
      color: 'border-rose-500/20 text-rose-300',
      highlight: kpis.tailingsCuLossKgH > 25.0 ? 'text-rose-400 font-bold' : 'text-slate-200',
    },
    {
      title: t.kpis.massBalance,
      value: `${Math.max(massBalance.solidsBalanceErrorPct, massBalance.cuBalanceErrorPct).toFixed(2)}%`,
      unit: 'Max Dev',
      origin: t.kpis.calculated,
      subtext: massBalance.isValid ? 'CONSERVATIVE OK' : 'CHECK SENSORS',
      icon: <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />,
      color: 'border-purple-500/20 text-purple-300',
      highlight: massBalance.isValid ? 'text-emerald-400' : 'text-rose-400 animate-pulse',
    },
  ];

  return (
    <div className="bg-slate-900 border-b border-slate-800 px-4 py-2">
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2">
        {kpiItems.map((item, idx) => (
          <div
            key={idx}
            onClick={item.onClick}
            className={`p-2 rounded bg-slate-950/70 border ${item.color} flex flex-col justify-between shadow-xs transition-all ${
              item.onClick ? 'cursor-pointer hover:scale-[1.02] hover:border-sky-400/60' : 'hover:border-slate-700'
            }`}
            title={item.clickableLabel || item.title}
          >
            <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
              <span className="truncate font-medium">{item.title}</span>
              <div className="flex items-center gap-1">
                {item.icon}
                <span className="text-[9px] uppercase px-1 py-0.2 rounded bg-slate-900 font-mono text-slate-500">
                  {item.origin}
                </span>
              </div>
            </div>

            <div className="flex items-baseline gap-1.5 font-mono">
              <span className={`text-lg font-bold tracking-tight ${item.highlight || 'text-slate-100'}`}>
                {item.value}
              </span>
              <span className="text-xs text-slate-400">{item.unit}</span>
            </div>

            <div className="text-[10px] text-slate-400 truncate mt-1 border-t border-slate-900/60 pt-0.5">
              {item.subtext}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
