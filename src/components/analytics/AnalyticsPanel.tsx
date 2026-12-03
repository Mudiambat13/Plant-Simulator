import React, { useState } from 'react';
import { useSimulation } from '../../context/SimulationContext';
import { createDefaultFullPlantState } from '../../simulation/defaultState';
import { TechnoEconomicPanel } from './TechnoEconomicPanel';
import {
  BarChart3,
  ShieldCheck,
  AlertTriangle,
  Scale,
  GitCompare,
  Layers,
  GitBranch,
} from 'lucide-react';

type AnalyticsTab = 'all' | 'economics' | 'massBalance';

export const AnalyticsPanel: React.FC = () => {
  const { state, language } = useSimulation();
  const [activeTab, setActiveTab] = useState<AnalyticsTab>('all');
  const isFr = language === 'fr';
  const { massBalance, kpis, inputs, decanters, snapshots, fullPlant } = state;
  const defaults = createDefaultFullPlantState();
  const chain = fullPlant.recoveryChain ?? defaults.recoveryChain!;
  const flot = fullPlant.flotation ?? defaults.flotation!;
  const filt = fullPlant.filtration ?? defaults.filtration!;
  const sx = fullPlant.sx;
  const ew = fullPlant.ew;
  const flotSx = sx.flotationSx ?? defaults.sx.flotationSx!;
  const cobaltSx = sx.cobaltSx ?? defaults.sx.cobaltSx!;
  const latestSnapshot = snapshots.length > 0 ? snapshots[0] : null;

  // Derive input/output flows for display
  const feedLiquidInM3h =
    inputs.feedSolidsDensityPct > 0
      ? (inputs.feedSolidsTph * (100 - inputs.feedSolidsDensityPct)) /
        inputs.feedSolidsDensityPct /
        inputs.feedLiquidDensityTpm3
      : 0;
  const totalLiquidInM3h = inputs.washWaterFlowM3h + feedLiquidInM3h;
  const totalLiquidOutM3h = kpis.plsFlowM3h + kpis.tailingsUnderflowFlowM3h;

  const cuInTph = (feedLiquidInM3h * inputs.feedCuGl) / 1000;
  const coInTph = (feedLiquidInM3h * inputs.feedCoGl) / 1000;

  return (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100 p-4 space-y-4 overflow-y-auto">
      {/* Header */}
      <div className="bg-slate-900 border border-slate-800 p-4 rounded flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-100 font-mono">
              ANALYTIQUE PROCÉDÉ & AUDIT DU BILAN MASSIQUE
            </h2>
            <p className="text-xs text-slate-400">
              Conservation élémentaire (Solides, Liquide, Cuivre, Cobalt) & Rendement de Lavage
            </p>
          </div>
        </div>

        {/* Global Conservation Status & Sub-Tab Filter */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-0.5 bg-slate-950 p-1 rounded border border-slate-800 font-mono text-xs">
            {(
              [
                { id: 'all', labelFr: 'Tout', labelEn: 'All' },
                { id: 'economics', labelFr: 'Économie & OPEX', labelEn: 'Economics & OPEX' },
                { id: 'massBalance', labelFr: 'Bilans & Cascade', labelEn: 'Mass Balance' },
              ] as const
            ).map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-2.5 py-1 rounded transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === tab.id
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {isFr ? tab.labelFr : tab.labelEn}
              </button>
            ))}
          </div>

          <div
            className={`flex items-center gap-2 px-3 py-1.5 rounded font-mono text-xs border ${
              massBalance.isValid
                ? 'bg-emerald-950/40 border-emerald-800 text-emerald-300'
                : 'bg-rose-950/40 border-rose-800 text-rose-300'
            }`}
          >
            {massBalance.isValid ? (
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-400" />
            )}
            <span>
              {massBalance.isValid
                ? 'CONSERVATION GLOBALE DU BILAN VALIDÉE (< 1.5%)'
                : 'ÉCART DE CONSERVATION CRITIQUE (> 1.5%)'}
            </span>
          </div>
        </div>
      </div>

      {/* Live Techno-Economic & OPEX Module */}
      {(activeTab === 'all' || activeTab === 'economics') && <TechnoEconomicPanel />}

      {/* 4 Conservation Balance Cards */}
      {(activeTab === 'all' || activeTab === 'massBalance') && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Solids Balance */}
        <div className="p-4 rounded bg-slate-900 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-amber-400 font-bold uppercase">Bilan Solides Totaux</span>
            <Scale className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-100">
            {massBalance.solidsBalanceErrorPct.toFixed(2)} %
          </div>
          <p className="text-[11px] text-slate-400 font-mono">Écart Entrées vs Sorties</p>
          <div className="pt-2 border-t border-slate-800/80 text-xs font-mono space-y-1">
            <div className="flex justify-between text-slate-400">
              <span>Entrée Alimentation:</span>
              <span className="text-slate-200">{inputs.feedSolidsTph.toFixed(1)} t/h</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Sortie Sousverse CCD-07:</span>
              <span className="text-slate-200">{kpis.tailingsSolidsTph.toFixed(1)} t/h</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Écart Résiduel:</span>
              <span className="text-slate-300">{massBalance.solidsBalanceErrorTph.toFixed(2)} t/h</span>
            </div>
          </div>
        </div>

        {/* 2. Liquid Balance */}
        <div className="p-4 rounded bg-slate-900 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-cyan-400 font-bold uppercase">Bilan Solution / Liquide</span>
            <Scale className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-100">
            {massBalance.liquidBalanceErrorPct.toFixed(2)} %
          </div>
          <p className="text-[11px] text-slate-400 font-mono">Écart Hydraulique Global</p>
          <div className="pt-2 border-t border-slate-800/80 text-xs font-mono space-y-1">
            <div className="flex justify-between text-slate-400">
              <span>Entrée Totale (Lavage+Alim):</span>
              <span className="text-slate-200">{totalLiquidInM3h.toFixed(1)} m³/h</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Sortie Totale (PLS+Résidu):</span>
              <span className="text-slate-200">{totalLiquidOutM3h.toFixed(1)} m³/h</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Ratio de Lavage W/Lu:</span>
              <span className="text-cyan-300 font-bold">{kpis.washRatio.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* 3. Copper Balance */}
        <div className="p-4 rounded bg-slate-900 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-emerald-400 font-bold uppercase">Bilan Élémentaire Cuivre</span>
            <Scale className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-100">
            {massBalance.cuBalanceErrorPct.toFixed(2)} %
          </div>
          <p className="text-[11px] text-slate-400 font-mono">Écart Métallurgique Cuivre</p>
          <div className="pt-2 border-t border-slate-800/80 text-xs font-mono space-y-1">
            <div className="flex justify-between text-slate-400">
              <span>Entrée Cuivre Alim:</span>
              <span className="text-slate-200">{cuInTph.toFixed(2)} t/h</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Sortie PLS Récupérée:</span>
              <span className="text-emerald-300 font-bold">{kpis.plsCuTph.toFixed(2)} t/h</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Perte Cuivre Résidu:</span>
              <span className="text-rose-400 font-bold">{kpis.tailingsCuLossKgH.toFixed(1)} kg/h</span>
            </div>
          </div>
        </div>

        {/* 4. Cobalt Balance */}
        <div className="p-4 rounded bg-slate-900 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-blue-400 font-bold uppercase">Bilan Élémentaire Cobalt</span>
            <Scale className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-100">
            {massBalance.coBalanceErrorPct.toFixed(2)} %
          </div>
          <p className="text-[11px] text-slate-400 font-mono">Écart Métallurgique Cobalt</p>
          <div className="pt-2 border-t border-slate-800/80 text-xs font-mono space-y-1">
            <div className="flex justify-between text-slate-400">
              <span>Entrée Cobalt Alim:</span>
              <span className="text-slate-200">{coInTph.toFixed(3)} t/h</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Sortie PLS Récupérée:</span>
              <span className="text-blue-300 font-bold">{kpis.plsCoTph.toFixed(3)} t/h</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Perte Cobalt Résidu:</span>
              <span className="text-slate-300">{kpis.tailingsCoLossKgH.toFixed(2)} kg/h</span>
            </div>
          </div>
        </div>
      </div>

      {/* Harmonized Plant Recovery & Mass Accounting Audit */}
      <div className="bg-slate-900 border border-slate-800 rounded p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold font-mono text-teal-300 flex items-center gap-2">
            <GitBranch className="w-4 h-4" />
            <span>
              {isFr
                ? 'AUDIT HARMONISÉ DES RENDEMENTS Cu & Co (MINERAI ROM → MÉTAL PRODUIT)'
                : 'HARMONIZED Cu & Co RECOVERY AUDIT (ROM ORE → METAL OUTPUT)'}
            </span>
          </h3>
          <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
            <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-bold">
              {isFr ? 'Fermeture Bilan Co (U-450/510/500)' : 'Co Closure'}: {chain.coMassBalanceClosurePct.toFixed(1)}%
            </span>
            <span className="text-slate-400">
              U-300F: <b className="text-teal-300">{chain.flotationSxShareOfCuCathodePct.toFixed(1)}%</b> Cu EW
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono border-collapse tabular-nums">
            <thead>
              <tr className="bg-slate-950 border-b border-slate-800 text-slate-400">
                <th className="py-2 px-3">{isFr ? 'Section / Unité' : 'Section / Unit'}</th>
                <th className="py-2 px-3 text-right">{isFr ? 'Rendement Cu' : 'Cu Efficiency'}</th>
                <th className="py-2 px-3 text-right">{isFr ? 'Flux Cu (t/h)' : 'Cu Flow (t/h)'}</th>
                <th className="py-2 px-3 text-right">{isFr ? 'Rendement Co' : 'Co Efficiency'}</th>
                <th className="py-2 px-3 text-right">{isFr ? 'Flux Co (kg/h)' : 'Co Flow (kg/h)'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              <tr className="hover:bg-slate-800/40">
                <td className="py-2 px-3 font-bold text-amber-200">
                  U-010/020 · {isFr ? 'Mine & Broyage (M-101/CY-101)' : 'Mine & Grinding (M-101/CY-101)'} (P80 {fullPlant.leaching.p80Microns}µm)
                </td>
                <td className="py-2 px-3 text-right text-slate-300">100.0%</td>
                <td className="py-2 px-3 text-right text-slate-200">{chain.romCuTph.toFixed(2)} t/h ({flot.romSolidsTph.toFixed(0)} t/h ROM)</td>
                <td className="py-2 px-3 text-right text-slate-300">100.0%</td>
                <td className="py-2 px-3 text-right text-slate-200">{(chain.romCoTph * 1000).toFixed(0)} kg/h ROM</td>
              </tr>
              <tr className="hover:bg-slate-800/40">
                <td className="py-2 px-3 font-bold text-teal-300">
                  U-050 · {isFr ? 'Flottation' : 'Flotation'} ({flot.flotationEnabled ? `${flot.massPullPct.toFixed(1)}% pull` : 'Bypass'})
                </td>
                <td className="py-2 px-3 text-right text-emerald-300">{chain.flotationCuPct.toFixed(1)}%</td>
                <td className="py-2 px-3 text-right text-slate-200">{chain.romCuTph.toFixed(2)} → {chain.concentrateCuTph.toFixed(2)} t/h</td>
                <td className="py-2 px-3 text-right text-indigo-300">{chain.flotationCoPct.toFixed(1)}%</td>
                <td className="py-2 px-3 text-right text-slate-200">{(chain.romCoTph * 1000).toFixed(0)} → {(chain.concentrateCoTph * 1000).toFixed(0)} kg/h</td>
              </tr>
              <tr className="hover:bg-slate-800/40">
                <td className="py-2 px-3 font-bold text-sky-300">
                  U-080 · {isFr ? 'Filtration Concentré (EP-080/FP-081)' : 'Concentrate Filtration'} ({filt.cakeSolidsPct.toFixed(1)}% S)
                </td>
                <td className="py-2 px-3 text-right text-emerald-300">100.0%</td>
                <td className="py-2 px-3 text-right text-slate-200">{filt.cakeToLeachTph.toFixed(0)} + {filt.cakeToFlotSxTph.toFixed(1)} t/h gâteau</td>
                <td className="py-2 px-3 text-right text-indigo-300">100.0%</td>
                <td className="py-2 px-3 text-right text-slate-200">{filt.filtrateRecoveredM3h.toFixed(0)} m³/h filtrat</td>
              </tr>
              <tr className="hover:bg-slate-800/40">
                <td className="py-2 px-3 font-bold text-amber-300">U-100 · {isFr ? 'Lixiviation Agitée' : 'Agitated Leach'}</td>
                <td className="py-2 px-3 text-right text-emerald-300">{chain.leachCuPct.toFixed(1)}%</td>
                <td className="py-2 px-3 text-right text-slate-200">{cuInTph.toFixed(2)} t/h ({isFr ? 'dissous' : 'leached'})</td>
                <td className="py-2 px-3 text-right text-indigo-300">{chain.leachCoPct.toFixed(1)}%</td>
                <td className="py-2 px-3 text-right text-slate-200">{(coInTph * 1000).toFixed(0)} kg/h</td>
              </tr>
              <tr className="hover:bg-slate-800/40">
                <td className="py-2 px-3 font-bold text-cyan-300">U-200 · {isFr ? 'Lavage CCD (7 Étages)' : '7-Stage CCD Wash'}</td>
                <td className="py-2 px-3 text-right text-emerald-300">{chain.ccdCuPct.toFixed(2)}%</td>
                <td className="py-2 px-3 text-right text-slate-200">{kpis.plsCuTph.toFixed(2)} t/h PLS</td>
                <td className="py-2 px-3 text-right text-indigo-300">{chain.ccdCoPct.toFixed(2)}%</td>
                <td className="py-2 px-3 text-right text-slate-200">{(kpis.plsCoTph * 1000).toFixed(0)} kg/h PLS</td>
              </tr>
              <tr className="hover:bg-slate-800/40">
                <td className="py-2 px-3 font-bold text-emerald-300">U-300 + U-300F · SX Cu &amp; Flot-SX</td>
                <td className="py-2 px-3 text-right text-emerald-300">
                  {chain.cuSxPct.toFixed(1)}% / {chain.flotationSxCuPct.toFixed(1)}%
                </td>
                <td className="py-2 px-3 text-right text-slate-200">
                  {sx.cuTransferredTph.toFixed(2)} + {flotSx.cuTransferredTph.toFixed(2)} t/h
                </td>
                <td className="py-2 px-3 text-right text-slate-400">Bleed {chain.coBleedSplitPct.toFixed(0)}%</td>
                <td className="py-2 px-3 text-right text-slate-200">{(fullPlant.ironMnRemoval?.inflowM3h ?? 0).toFixed(0)} m³/h → U-450</td>
              </tr>
              <tr className="hover:bg-slate-800/40">
                <td className="py-2 px-3 font-bold text-amber-300">U-400 · {isFr ? 'Électrolyse Cuivre (EW)' : 'Copper Electrowinning (EW)'}</td>
                <td className="py-2 px-3 text-right text-emerald-300">{chain.ewPlatingCuPct.toFixed(1)}%</td>
                <td className="py-2 px-3 text-right text-slate-200">{ew.cathodeCuProductionTph.toFixed(2)} t/h ({ew.cathodeCuProductionTpd.toFixed(1)} t/j)</td>
                <td className="py-2 px-3 text-right text-slate-500">—</td>
                <td className="py-2 px-3 text-right text-slate-400">{ew.cathodePurityPct.toFixed(3)}% LME</td>
              </tr>
              <tr className="hover:bg-slate-800/40">
                <td className="py-2 px-3 font-bold text-sky-300">U-450 + U-510 · Fe/Mn &amp; Co-SX (Cyanex 272)</td>
                <td className="py-2 px-3 text-right text-slate-500">—</td>
                <td className="py-2 px-3 text-right text-slate-400">{isFr ? 'Purifié <5 ppm' : 'Purified <5 ppm'}</td>
                <td className="py-2 px-3 text-right text-indigo-300">
                  {chain.feMnCoRetainedPct.toFixed(1)}% × {chain.coSxPct.toFixed(1)}%
                </td>
                <td className="py-2 px-3 text-right text-slate-200">{cobaltSx.coTransferredKgH.toFixed(1)} kg/h Strip</td>
              </tr>
              <tr className="hover:bg-slate-800/40 bg-slate-950/60">
                <td className="py-2 px-3 font-bold text-white">
                  {isFr ? 'TOTAL USINE HARMONISÉ (U-400 EW & U-500 Co(OH)₂)' : 'TOTAL HARMONIZED PLANT (EW & Co(OH)₂)'}
                </td>
                <td className="py-2 px-3 text-right font-bold text-emerald-300">
                  ROM {chain.oreToMetalCuPct.toFixed(1)}% <span className="text-slate-400 font-normal">(Conc {chain.concentrateToMetalCuPct.toFixed(1)}%)</span>
                </td>
                <td className="py-2 px-3 text-right font-bold text-amber-300">{chain.cathodeCuTph.toFixed(2)} t/h Cu⁰</td>
                <td className="py-2 px-3 text-right font-bold text-indigo-300">
                  ROM {chain.oreToMetalCoPct.toFixed(1)}% <span className="text-slate-400 font-normal">(Conc {chain.concentrateToMetalCoPct.toFixed(1)}%)</span>
                </td>
                <td className="py-2 px-3 text-right font-bold text-indigo-200">{(chain.coMetalTph * 1000).toFixed(1)} kg/h Co</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Stage-by-Stage Gradient Cascade Table */}
      <div className="bg-slate-900 border border-slate-800 rounded p-4 space-y-3">
        <h3 className="text-sm font-bold font-mono text-amber-400 flex items-center gap-2">
          <Layers className="w-4 h-4" />
          <span>PROFIL DES ÉTAGES EN CASCADE CONTRE-COURANT (CCD-01 À CCD-07)</span>
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono border-collapse">
            <thead>
              <tr className="bg-slate-950 border-b border-slate-800 text-slate-400">
                <th className="py-2 px-3">Étage</th>
                <th className="py-2 px-3 text-right">Cuivre [Cu] (g/L)</th>
                <th className="py-2 px-3 text-right">Cobalt [Co] (g/L)</th>
                <th className="py-2 px-3 text-right">Niveau Lit (m)</th>
                <th className="py-2 px-3 text-right">Densité Sousv. (%S)</th>
                <th className="py-2 px-3 text-right">Débit Sousv. (m³/h)</th>
                <th className="py-2 px-3 text-right">Débit Surverse (m³/h)</th>
                <th className="py-2 px-3 text-right">Couple Râteau (%)</th>
                <th className="py-2 px-3 text-right">Clarté (NTU)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {decanters.map(d => (
                <tr key={d.id} className="hover:bg-slate-800/40">
                  <td className="py-2 px-3 font-bold text-amber-400">
                    {d.id} — {d.name}
                  </td>
                  <td className="py-2 px-3 text-right font-bold text-cyan-300">
                    {d.cuConcentrationGl.toFixed(2)}
                  </td>
                  <td className="py-2 px-3 text-right text-blue-300">
                    {d.coConcentrationGl.toFixed(3)}
                  </td>
                  <td className="py-2 px-3 text-right text-slate-200">
                    {d.bedLevelM.toFixed(2)}
                  </td>
                  <td className="py-2 px-3 text-right text-amber-300">
                    {d.underflowDensityPct.toFixed(1)}
                  </td>
                  <td className="py-2 px-3 text-right text-slate-200">
                    {d.underflowActualFlowM3h.toFixed(1)}
                  </td>
                  <td className="py-2 px-3 text-right text-slate-200">
                    {d.overflowFlowM3h.toFixed(1)}
                  </td>
                  <td className="py-2 px-3 text-right text-slate-200">
                    {d.rakeTorquePct.toFixed(1)}
                  </td>
                  <td className="py-2 px-3 text-right text-slate-200">
                    {d.clarityNtu.toFixed(1)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Snapshot Comparison Module (if snapshot exists) */}
      {latestSnapshot && (
        <div className="bg-slate-900 border border-slate-800 rounded p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold font-mono text-purple-400 flex items-center gap-2">
              <GitCompare className="w-4 h-4" />
              <span>COMPARAISON SCÉNARIO / INSTANTANÉ (SNAPSHOT DU {latestSnapshot.timestamp})</span>
            </h3>
            <span className="text-xs text-slate-400 font-mono">
              Écart Actuel vs Instantané Enregistré
            </span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs font-mono">
            <div className="p-3 rounded bg-slate-950 border border-slate-800">
              <span className="text-slate-400 block text-[10px]">Alimentation Solides:</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-base font-bold text-emerald-400">{inputs.feedSolidsTph.toFixed(1)} t/h</span>
                <span className="text-xs text-slate-500">vs {latestSnapshot.inputs.feedSolidsTph.toFixed(1)}</span>
              </div>
            </div>

            <div className="p-3 rounded bg-slate-950 border border-slate-800">
              <span className="text-slate-400 block text-[10px]">Eau de Lavage:</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-base font-bold text-cyan-400">{inputs.washWaterFlowM3h.toFixed(1)} m³/h</span>
                <span className="text-xs text-slate-500">vs {latestSnapshot.inputs.washWaterFlowM3h.toFixed(1)}</span>
              </div>
            </div>

            <div className="p-3 rounded bg-slate-950 border border-slate-800">
              <span className="text-slate-400 block text-[10px]">Teneur Cuivre Alim:</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-base font-bold text-amber-400">{inputs.feedCuGl.toFixed(1)} g/L</span>
                <span className="text-xs text-slate-500">vs {latestSnapshot.inputs.feedCuGl.toFixed(1)}</span>
              </div>
            </div>

            <div className="p-3 rounded bg-slate-950 border border-slate-800">
              <span className="text-slate-400 block text-[10px]">Niveau Lit CCD-01:</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-base font-bold text-purple-400">{decanters[0]?.bedLevelM.toFixed(2)} m</span>
                <span className="text-xs text-slate-500">vs {latestSnapshot.decanters[0]?.bedLevelM.toFixed(2) ?? '-'}</span>
              </div>
            </div>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
};
