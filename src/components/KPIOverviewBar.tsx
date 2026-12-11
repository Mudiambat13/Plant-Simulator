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
      title: language === 'fr' ? 'Alim. Sec' : 'Dry Feed',
      value: inputs.feedSolidsTph.toFixed(1),
      unit: 't/h',
      icon: <Flame className="w-3 h-3 text-amber-400 shrink-0" />,
      color: 'border-amber-500/25',
      onClick: () => setSelectedSection('feed'),
    },
    {
      title: `W/Lu ${kpis.washRatio.toFixed(2)}`,
      value: inputs.washWaterFlowM3h.toFixed(0),
      unit: 'm³/h',
      icon: <Droplets className="w-3 h-3 text-cyan-400 shrink-0" />,
      color: state.masterAutoRatioEnabled ? 'border-emerald-500/30' : 'border-amber-500/30',
      onClick: () => setSelectedSection('washRatio'),
    },
    {
      title: language === 'fr' ? 'Récup. Cu' : 'Cu Rec.',
      value: kpis.cuRecoveryPct.toFixed(2),
      unit: '%',
      icon: <TrendingUp className="w-3 h-3 text-emerald-400 shrink-0" />,
      color: 'border-emerald-500/25',
      highlight: kpis.cuRecoveryPct >= 95.0 ? 'text-emerald-400' : 'text-amber-400',
    },
    {
      title: language === 'fr' ? 'Récup. Co' : 'Co Rec.',
      value: kpis.coRecoveryPct.toFixed(2),
      unit: '%',
      icon: <TrendingUp className="w-3 h-3 text-blue-400 shrink-0" />,
      color: 'border-blue-500/25',
      highlight: 'text-sky-300',
    },
    {
      title: language === 'fr' ? 'Perte Cu' : 'Cu Loss',
      value: kpis.tailingsCuLossKgH.toFixed(1),
      unit: 'kg/h',
      icon: <AlertCircle className="w-3 h-3 text-rose-400 shrink-0" />,
      color: 'border-rose-500/25',
      highlight: kpis.tailingsCuLossKgH > 25.0 ? 'text-rose-400' : 'text-slate-200',
    },
    {
      title: t.kpis.massBalance,
      value: Math.max(massBalance.solidsBalanceErrorPct, massBalance.cuBalanceErrorPct).toFixed(2),
      unit: '% dev',
      icon: <ShieldCheck className="w-3 h-3 text-purple-400 shrink-0" />,
      color: massBalance.isValid ? 'border-purple-500/25' : 'border-rose-500/50',
      highlight: massBalance.isValid ? 'text-emerald-400' : 'text-rose-400',
    },
  ];

  return (
    <div className="bg-slate-900 border-b border-slate-800 px-3 py-1.5">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-1.5">
        {kpiItems.map((item, idx) => {
          const baseClass = `px-2.5 py-1 rounded bg-slate-950/80 border ${item.color} flex items-center justify-between gap-2 transition-colors text-left`;
          const inner = (
            <>
              <div className="flex items-center gap-1.5 min-w-0">
                {item.icon}
                <span className="text-[10px] font-mono text-slate-400 truncate">{item.title}</span>
              </div>
              <div className="flex items-baseline font-mono shrink-0 tabular-nums">
                <span className={`text-sm font-bold ${item.highlight || 'text-slate-100'}`}>
                  {item.value}
                </span>
                <span className="text-[10px] text-slate-400 ml-1">{item.unit}</span>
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
              >
                {inner}
              </button>
            );
          }

          return (
            <div key={idx} className={baseClass}>
              {inner}
            </div>
          );
        })}
      </div>
    </div>
  );
};
