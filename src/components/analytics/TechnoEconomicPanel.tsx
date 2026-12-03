import React, { useMemo } from 'react';
import { useSimulation } from '../../context/SimulationContext';
import { calculateTechnoEconomics } from '../../simulation/economics';
import {
  DollarSign,
  RotateCcw,
  TrendingUp,
  Droplets,
  Zap,
  Sliders,
  ArrowRight,
} from 'lucide-react';

const formatUsd = (val: number, decimals = 0): string =>
  val.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

export const TechnoEconomicPanel: React.FC = () => {
  const {
    state,
    language,
    economicAssumptions,
    updateEconomicAssumptions,
    resetEconomicAssumptions,
    setTargetWashRatio,
    setMasterAutoRatioEnabled,
  } = useSimulation();

  const isFr = language === 'fr';

  const econ = useMemo(
    () => calculateTechnoEconomics(state, economicAssumptions),
    [state, economicAssumptions]
  );

  const energyPct = econ.totalOpexUsdH > 0 ? (econ.energyCostUsdH / econ.totalOpexUsdH) * 100 : 0;
  const reagentsPct = econ.totalOpexUsdH > 0 ? (econ.reagentsCostUsdH / econ.totalOpexUsdH) * 100 : 0;
  const waterPct = econ.totalOpexUsdH > 0 ? (econ.waterCostUsdH / econ.totalOpexUsdH) * 100 : 0;

  const tariffControls: {
    key: keyof typeof economicAssumptions;
    labelFr: string;
    labelEn: string;
    unit: string;
    min: number;
    max: number;
    step: number;
  }[] = [
    { key: 'cuPriceUsdPerTonne', labelFr: 'Prix Cuivre LME', labelEn: 'LME Copper Price', unit: '$/t', min: 6000, max: 14000, step: 100 },
    { key: 'coPriceUsdPerTonne', labelFr: 'Prix Cobalt Métal', labelEn: 'Cobalt Metal Price', unit: '$/t', min: 15000, max: 55000, step: 500 },
    { key: 'coPayabilityPct', labelFr: 'Payabilité Co(OH)₂', labelEn: 'Co(OH)₂ Payability', unit: '%', min: 55, max: 90, step: 1 },
    { key: 'powerPriceUsdPerMwh', labelFr: 'Tarif Électricité', labelEn: 'Power Tariff', unit: '$/MWh', min: 30, max: 180, step: 5 },
    { key: 'acidPriceUsdPerTonne', labelFr: 'Acide Sulfurique H₂SO₄', labelEn: 'Sulfuric Acid H₂SO₄', unit: '$/t', min: 70, max: 300, step: 5 },
    { key: 'limePriceUsdPerTonne', labelFr: 'Chaux CaO / Ca(OH)₂', labelEn: 'Lime CaO / Ca(OH)₂', unit: '$/t', min: 80, max: 300, step: 5 },
    { key: 'smbsPriceUsdPerTonne', labelFr: 'SMBS Réducteur', labelEn: 'SMBS Reductant', unit: '$/t', min: 300, max: 950, step: 10 },
    { key: 'flocculantPriceUsdPerKg', labelFr: 'Floculant', labelEn: 'Flocculant', unit: '$/kg', min: 2.0, max: 7.0, step: 0.1 },
  ];

  const bestWashPoint = useMemo(() => {
    return econ.washTradeoffCurve.reduce((best, cur) =>
      cur.netGainVsBaseUsdH > best.netGainVsBaseUsdH ? cur : best
    );
  }, [econ.washTradeoffCurve]);

  return (
    <div className="space-y-4">
      {/* 1. Executive Financial KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <div className="p-4 rounded-lg bg-slate-900 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-[11px] font-mono tracking-wider text-slate-400">
            <span>{isFr ? 'Marge Nette d’Exploitation' : 'Net Operating Margin'}</span>
            <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="flex items-baseline font-mono">
            <span
              className={`text-3xl font-bold tabular-nums ${
                econ.netMarginUsdH >= 0 ? 'text-emerald-300' : 'text-rose-400'
              }`}
            >
              ${formatUsd(econ.netMarginUsdH)}
            </span>
            <span className="text-xs uppercase text-slate-400 ml-1.5">/h</span>
          </div>
          <div className="text-xs font-mono text-slate-400 tabular-nums">
            ${formatUsd(econ.netMarginUsdDay)} /j · {econ.marginPct.toFixed(1)}% · ${econ.annualizedMarginMUsd.toFixed(1)} M$/an
          </div>
        </div>

        <div className="p-4 rounded-lg bg-slate-900 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-[11px] font-mono tracking-wider text-slate-400">
            <span>{isFr ? 'Revenus Bruts Métaux' : 'Gross Metal Revenue'}</span>
            <TrendingUp className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <div className="flex items-baseline font-mono">
            <span className="text-3xl font-bold text-amber-300 tabular-nums">
              ${formatUsd(econ.totalRevenueUsdH)}
            </span>
            <span className="text-xs uppercase text-slate-400 ml-1.5">/h</span>
          </div>
          <div className="text-xs font-mono text-slate-400 tabular-nums">
            Cu ${formatUsd(econ.cuRevenueUsdH)}/h · Co ${formatUsd(econ.coRevenueUsdH)}/h
          </div>
        </div>

        <div className="p-4 rounded-lg bg-slate-900 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-[11px] font-mono tracking-wider text-slate-400">
            <span>{isFr ? 'Coût d’Exploitation (OPEX)' : 'Operating Cost (OPEX)'}</span>
            <Zap className="w-3.5 h-3.5 text-rose-400" />
          </div>
          <div className="flex items-baseline font-mono">
            <span className="text-3xl font-bold text-slate-100 tabular-nums">
              ${formatUsd(econ.totalOpexUsdH)}
            </span>
            <span className="text-xs uppercase text-slate-400 ml-1.5">/h</span>
          </div>
          <div className="text-xs font-mono text-slate-400 tabular-nums">
            ${econ.opexPerTonneRomUsd.toFixed(2)} /t ROM · C1 ${econ.cashCostPerLbCuNetCoUsd.toFixed(2)} /lb Cu
          </div>
        </div>

        <div className="p-4 rounded-lg bg-slate-900 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-[11px] font-mono tracking-wider text-slate-400">
            <span>{isFr ? 'Économie Recyclage Eau (WTP)' : 'WTP Water Reclaim Savings'}</span>
            <Droplets className="w-3.5 h-3.5 text-cyan-400" />
          </div>
          <div className="flex items-baseline font-mono">
            <span className="text-3xl font-bold text-cyan-300 tabular-nums">
              ${formatUsd(econ.waterReclaimSavingsUsdDay)}
            </span>
            <span className="text-xs uppercase text-slate-400 ml-1.5">/j</span>
          </div>
          <div className="text-xs font-mono text-slate-400 tabular-nums">
            ${econ.waterReclaimSavingsUsdH.toFixed(1)} /h {isFr ? 'économisés' : 'saved'} · ROM {econ.romThroughputTph.toFixed(0)} t/h
          </div>
        </div>
      </div>

      {/* 2. OPEX Breakdown & Market Assumptions */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* OPEX Line-Item Breakdown */}
        <div className="xl:col-span-7 bg-slate-900 border border-slate-800 rounded-lg p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-200">
              {isFr
                ? 'STRUCTURE DES COÛTS OPÉRATOIRES EN TEMPS RÉEL (OPEX)'
                : 'REAL-TIME OPERATING COST STRUCTURE (OPEX)'}
            </h3>
            <div className="text-[11px] font-mono text-slate-400 tabular-nums">
              {isFr ? 'Réactifs' : 'Reagents'} {reagentsPct.toFixed(1)}% ·{' '}
              {isFr ? 'Énergie' : 'Power'} {energyPct.toFixed(1)}% ·{' '}
              {isFr ? 'Eau' : 'Water'} {waterPct.toFixed(1)}%
            </div>
          </div>

          {/* Stacked Ratio Bar */}
          <div className="h-2.5 w-full bg-slate-950 rounded-sm overflow-hidden flex border border-slate-800">
            <div
              className="h-full bg-amber-400"
              style={{ width: `${reagentsPct}%` }}
              title={`${isFr ? 'Réactifs' : 'Reagents'}: ${reagentsPct.toFixed(1)}%`}
            />
            <div
              className="h-full bg-cyan-400"
              style={{ width: `${energyPct}%` }}
              title={`${isFr ? 'Énergie' : 'Power'}: ${energyPct.toFixed(1)}%`}
            />
            <div
              className="h-full bg-indigo-400"
              style={{ width: `${waterPct}%` }}
              title={`${isFr ? 'Eau' : 'Water'}: ${waterPct.toFixed(1)}%`}
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono border-collapse tabular-nums">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-2">{isFr ? 'Poste de Coût' : 'Cost Item'}</th>
                  <th className="py-2 px-2">{isFr ? 'Unité' : 'Unit'}</th>
                  <th className="py-2 px-2 text-right">{isFr ? 'Consommation' : 'Consumption'}</th>
                  <th className="py-2 px-2 text-right">$/h</th>
                  <th className="py-2 px-2 text-right">$/t ROM</th>
                  <th className="py-2 pl-2 text-right">{isFr ? 'Part' : 'Share'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {econ.costItems.map(item => {
                  const perTonne = item.costUsdPerHour / econ.romThroughputTph;
                  const barColor =
                    item.category === 'energy'
                      ? 'bg-cyan-400'
                      : item.category === 'water'
                      ? 'bg-indigo-400'
                      : 'bg-amber-400';
                  return (
                    <tr key={item.id} className="hover:bg-slate-800/40">
                      <td className="py-1.5 pr-2 font-medium text-slate-200">
                        {isFr ? item.labelFr : item.labelEn}
                      </td>
                      <td className="py-1.5 px-2 text-slate-400">{item.unitCode}</td>
                      <td className="py-1.5 px-2 text-right text-slate-300">{item.consumptionRate}</td>
                      <td className="py-1.5 px-2 text-right font-bold text-slate-100">
                        ${formatUsd(item.costUsdPerHour, 1)}
                      </td>
                      <td className="py-1.5 px-2 text-right text-slate-300">${perTonne.toFixed(2)}</td>
                      <td className="py-1.5 pl-2 text-right w-28">
                        <div className="flex items-center justify-end gap-2">
                          <div className="w-14 h-1.5 bg-slate-800 rounded-sm overflow-hidden">
                            <div
                              className={`h-full ${barColor}`}
                              style={{ width: `${Math.min(100, item.sharePct)}%` }}
                            />
                          </div>
                          <span className="w-10 text-right text-slate-300">{item.sharePct.toFixed(1)}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Market & Tariff Sliders */}
        <div className="xl:col-span-5 bg-slate-900 border border-slate-800 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
            <div className="flex items-center gap-2 text-xs font-mono font-bold text-amber-300">
              <Sliders className="w-4 h-4" />
              <span>{isFr ? 'HYPOTHÈSES PRIX & TARIFS RÉACTIFS' : 'MARKET & REAGENT TARIFF ASSUMPTIONS'}</span>
            </div>
            <button
              type="button"
              onClick={resetEconomicAssumptions}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-mono text-slate-300 transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
              <span>{isFr ? 'Réinitialiser' : 'Reset'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {tariffControls.map(ctrl => {
              const val = economicAssumptions[ctrl.key];
              return (
                <div key={ctrl.key} className="bg-slate-950 border border-slate-800 rounded p-2.5 space-y-1.5 font-mono">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-300 truncate">{isFr ? ctrl.labelFr : ctrl.labelEn}</span>
                    <span className="font-bold text-amber-300 tabular-nums">
                      {ctrl.step < 1 ? val.toFixed(1) : formatUsd(val)} {ctrl.unit}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={ctrl.min}
                    max={ctrl.max}
                    step={ctrl.step}
                    value={val}
                    onChange={e =>
                      updateEconomicAssumptions({ [ctrl.key]: parseFloat(e.target.value) })
                    }
                    className="w-full accent-amber-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
                  />
                </div>
              );
            })}
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded p-3 text-xs font-mono flex flex-wrap items-center justify-between gap-2 tabular-nums">
            <span className="text-slate-400">
              {isFr ? 'Revenu / t ROM' : 'Revenue / t ROM'}:{' '}
              <b className="text-amber-300">${econ.revenuePerTonneRomUsd.toFixed(2)}</b>
            </span>
            <span className="text-slate-400">
              {isFr ? 'Marge / t ROM' : 'Margin / t ROM'}:{' '}
              <b className={econ.marginPerTonneRomUsd >= 0 ? 'text-emerald-300' : 'text-rose-400'}>
                ${econ.marginPerTonneRomUsd.toFixed(2)}
              </b>
            </span>
          </div>
        </div>
      </div>

      {/* 3. Wash-Ratio Economic Trade-Off Optimizer */}
      <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-300">
              {isFr
                ? 'ARBITRAGE ÉCONOMIQUE DU RATIO DE LAVAGE CCD (W/Lu) — RENDEMENT MÉTAL VS COÛT HYDRAULIQUE'
                : 'CCD WASH RATIO (W/Lu) ECONOMIC TRADE-OFF — METAL RECOVERY VS HYDRAULIC COST'}
            </h3>
            <p className="text-[11px] text-slate-400 font-mono tabular-nums">
              {isFr
                ? `Ratio actuel: ${state.kpis.washRatio.toFixed(2)} · Optimum marginal estimé: W/Lu ${bestWashPoint.washRatio.toFixed(2)} (${bestWashPoint.netGainVsBaseUsdH >= 0 ? '+' : ''}$${formatUsd(bestWashPoint.netGainVsBaseUsdH)}/h)`
                : `Current ratio: ${state.kpis.washRatio.toFixed(2)} · Estimated marginal optimum: W/Lu ${bestWashPoint.washRatio.toFixed(2)} (${bestWashPoint.netGainVsBaseUsdH >= 0 ? '+' : ''}$${formatUsd(bestWashPoint.netGainVsBaseUsdH)}/h)`}
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono border-collapse tabular-nums">
            <thead>
              <tr className="bg-slate-950 border-b border-slate-800 text-slate-400">
                <th className="py-2 px-3">W/Lu</th>
                <th className="py-2 px-3 text-right">{isFr ? 'Rend. CCD Cu' : 'CCD Cu Rec.'}</th>
                <th className="py-2 px-3 text-right">{isFr ? 'Rend. CCD Co' : 'CCD Co Rec.'}</th>
                <th className="py-2 px-3 text-right">{isFr ? 'Δ Revenu Cu+Co' : 'Δ Cu+Co Revenue'}</th>
                <th className="py-2 px-3 text-right">{isFr ? 'Δ Eau / Pompage / Chaux' : 'Δ Water / Pump / Lime'}</th>
                <th className="py-2 px-3 text-right">{isFr ? 'Gain Net Marginal' : 'Net Marginal Gain'}</th>
                <th className="py-2 px-3 text-right">{isFr ? 'Action' : 'Action'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {econ.washTradeoffCurve.map(pt => {
                const isNearCurrent = Math.abs(pt.washRatio - state.kpis.washRatio) < 0.13;
                const isBest = pt.washRatio === bestWashPoint.washRatio;
                const totalDeltaRev = pt.extraCuRevenueUsdH + pt.extraCoRevenueUsdH;
                return (
                  <tr
                    key={pt.washRatio}
                    className={isBest ? 'bg-emerald-500/10' : isNearCurrent ? 'bg-cyan-500/10' : 'hover:bg-slate-800/40'}
                  >
                    <td className="py-2 px-3 font-bold text-slate-200">
                      {pt.washRatio.toFixed(2)}
                      {isNearCurrent && (
                        <span className="ml-2 text-[10px] text-cyan-300">
                          · {isFr ? 'Actuel' : 'Current'}
                        </span>
                      )}
                      {isBest && (
                        <span className="ml-2 text-[10px] text-emerald-300">
                          · {isFr ? 'Optimum' : 'Optimum'}
                        </span>
                      )}
                    </td>
                    <td className="py-2 px-3 text-right text-emerald-300">{pt.cuRecoveryPct.toFixed(2)}%</td>
                    <td className="py-2 px-3 text-right text-indigo-300">{pt.coRecoveryPct.toFixed(2)}%</td>
                    <td className="py-2 px-3 text-right text-amber-200">
                      {totalDeltaRev >= 0 ? '+' : ''}${formatUsd(totalDeltaRev)}/h
                    </td>
                    <td className="py-2 px-3 text-right text-slate-300">
                      {pt.extraWaterAndLimeCostUsdH >= 0 ? '+' : ''}${formatUsd(pt.extraWaterAndLimeCostUsdH)}/h
                    </td>
                    <td
                      className={`py-2 px-3 text-right font-bold ${
                        pt.netGainVsBaseUsdH >= 0 ? 'text-emerald-300' : 'text-rose-400'
                      }`}
                    >
                      {pt.netGainVsBaseUsdH >= 0 ? '+' : ''}${formatUsd(pt.netGainVsBaseUsdH)}/h
                    </td>
                    <td className="py-2 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setMasterAutoRatioEnabled(true);
                          setTargetWashRatio(pt.washRatio);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-cyan-500/20 border border-slate-700 hover:border-cyan-500/50 text-[11px] text-cyan-300 transition-colors"
                      >
                        <span>{isFr ? 'Appliquer' : 'Apply'}</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
