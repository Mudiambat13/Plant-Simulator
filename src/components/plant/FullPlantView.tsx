import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useSimulation } from '../../context/SimulationContext';
import { createDefaultFullPlantState } from '../../simulation/defaultState';
import { StageComponent } from '../StageComponent';
import { ComminutionFeedSection } from '../sections/ComminutionFeedSection';
import { FlotationSection } from '../sections/FlotationSection';
import { FiltrationSection } from '../sections/FiltrationSection';
import { LeachingTankSection } from '../sections/LeachingTankSection';
import { CcdPipelineSection } from '../sections/CcdPipelineSection';
import { SxSection } from '../sections/SxSection';
import { EwSection } from '../sections/EwSection';
import { IronMnSection } from '../sections/IronMnSection';
import { CobaltSection } from '../sections/CobaltSection';
import { CobaltFiltrationDryingSection } from '../sections/CobaltFiltrationDryingSection';
import { NeutralizationSection } from '../sections/NeutralizationSection';
import { WaterTreatmentSection } from '../sections/WaterTreatmentSection';
import { CircuitFocus, FullPlantFlowsheetSvg, PlantUnitId } from './FullPlantFlowsheetSvg';
import { calculateTechnoEconomics } from '../../simulation/economics';
import {
  Factory,
  Droplets,
  FlaskConical,
  ArrowUpRight,
  GitBranch,
  AlertTriangle,
  CheckCircle2,
  ZoomIn,
  ZoomOut,
  Waves,
  DollarSign,
} from 'lucide-react';

interface DiagnosticAlert {
  id: string;
  severity: 'critical' | 'warning';
  textFr: string;
  textEn: string;
  actionLabelFr: string;
  actionLabelEn: string;
  onAction: () => void;
}

interface WaterfallStage {
  unitId: PlantUnitId;
  code: string;
  labelFr: string;
  labelEn: string;
  pct: number;
  barColor: string;
  textColor: string;
  subFr?: string;
  subEn?: string;
}

const ZOOM_STEPS = [75, 100, 125, 150];

export const FullPlantView: React.FC = () => {
  const {
    state,
    language,
    setView,
    setSelectedDecanterId,
    setSelectedSection,
    economicAssumptions,
  } = useSimulation();

  const isFr = language === 'fr';
  const prefersReducedMotion = useReducedMotion();
  const [activeUnit, setActiveUnit] = useState<PlantUnitId>('ccd');
  const [inspectedStage, setInspectedStage] = useState<number>(1);
  const [circuitFocus, setCircuitFocus] = useState<CircuitFocus>('all');
  const [zoomPct, setZoomPct] = useState<number>(100);

  const econ = useMemo(
    () => calculateTechnoEconomics(state, economicAssumptions),
    [state, economicAssumptions]
  );

  const fp = state.fullPlant;
  const defaults = createDefaultFullPlantState();
  const { leaching, ew, cobalt } = fp;
  const flot = fp.flotation ?? defaults.flotation!;
  const filt = fp.filtration ?? defaults.filtration!;
  const coFilt = fp.cobaltFiltration ?? defaults.cobaltFiltration!;
  const pondsState = fp.solutionPonds ?? defaults.solutionPonds;
  const ponds = pondsState.ponds ?? defaults.solutionPonds.ponds;
  const wtp = fp.waterTreatment ?? defaults.waterTreatment;
  const chain = fp.recoveryChain ?? defaults.recoveryChain!;
  const tsfCompliant = state.neutralizationSection.speciesBalance.environmentalCompliance.allCompliant;
  const activeAlarms = state.alarms.filter(a => !a.cleared);

  const diagnostics = useMemo<DiagnosticAlert[]>(() => {
    const list: DiagnosticAlert[] = [];
    if (!pondsState.plsPondTransferPumpOn) {
      list.push({
        id: 'pls-pump',
        severity: 'critical',
        textFr: 'Pompe transfert bassin BP-PLS arrêtée — alimentation SX coupée',
        textEn: 'BP-PLS pond transfer pump stopped — SX feed interrupted',
        actionLabelFr: 'Inspecter Bassins',
        actionLabelEn: 'Inspect Ponds',
        onAction: () => setActiveUnit('waterTreatment'),
      });
    }
    if (!ew.rectifierRunning) {
      list.push({
        id: 'ew-rect',
        severity: 'critical',
        textFr: 'Redresseur Électrolyse (U-400) hors service — production cathodes nulle',
        textEn: 'EW Rectifier (U-400) offline — zero cathode plating',
        actionLabelFr: 'Ouvrir EW',
        actionLabelEn: 'Open EW',
        onAction: () => setActiveUnit('ew'),
      });
    }
    if (!wtp.roSkidRunning) {
      list.push({
        id: 'wtp-ro',
        severity: 'warning',
        textFr: 'Skid Osmose Inverse WTP (U-700) arrêté — recyclage eau procédé réduit',
        textEn: 'WTP RO skid (U-700) stopped — process water reclaim reduced',
        actionLabelFr: 'Ouvrir WTP',
        actionLabelEn: 'Open WTP',
        onAction: () => setActiveUnit('waterTreatment'),
      });
    }
    if (!tsfCompliant || !wtp.dischargeCompliant) {
      list.push({
        id: 'env-comp',
        severity: 'critical',
        textFr: !tsfCompliant
          ? 'Rejet TSF (U-600) hors norme environnementale — ajuster chaulage'
          : 'Effluent WTP hors norme environnementale — contrôler traitement',
        textEn: !tsfCompliant
          ? 'TSF effluent (U-600) out of compliance — adjust lime dosing'
          : 'WTP discharge out of compliance — inspect treatment',
        actionLabelFr: !tsfCompliant ? 'Ouvrir U-600' : 'Ouvrir U-700',
        actionLabelEn: !tsfCompliant ? 'Open U-600' : 'Open U-700',
        onAction: () => setActiveUnit(!tsfCompliant ? 'neutralization' : 'waterTreatment'),
      });
    }
    if (state.kpis.washRatio < 1.8) {
      list.push({
        id: 'wash-ratio',
        severity: 'warning',
        textFr: `Ratio lavage CCD faible (${state.kpis.washRatio.toFixed(2)}) — pertes Cu/Co résiduaires en hausse`,
        textEn: `Low CCD wash ratio (${state.kpis.washRatio.toFixed(2)}) — soluble Cu/Co losses rising`,
        actionLabelFr: 'Régler Lavage',
        actionLabelEn: 'Adjust Wash',
        onAction: () => setSelectedSection('washRatio'),
      });
    }
    if (activeAlarms.length > 0) {
      list.push({
        id: 'alarms',
        severity: 'warning',
        textFr: `${activeAlarms.length} alarme(s) procédé active(s) dans le circuit`,
        textEn: `${activeAlarms.length} active process alarm(s) in circuit`,
        actionLabelFr: 'Journal Alarmes',
        actionLabelEn: 'Alarm Log',
        onAction: () => setView('alarms'),
      });
    }
    return list;
  }, [
    pondsState.plsPondTransferPumpOn,
    ew.rectifierRunning,
    wtp.roSkidRunning,
    tsfCompliant,
    wtp.dischargeCompliant,
    state.kpis.washRatio,
    activeAlarms.length,
    setSelectedSection,
    setView,
  ]);

  const copperWaterfall: WaterfallStage[] = [
    {
      unitId: 'flotation',
      code: 'U-050',
      labelFr: 'Flottation',
      labelEn: 'Flotation',
      pct: chain.flotationCuPct,
      barColor: 'bg-teal-400',
      textColor: 'text-teal-300',
      subFr: `${flot.concentrateTph.toFixed(0)} t/h conc.`,
      subEn: `${flot.concentrateTph.toFixed(0)} t/h conc.`,
    },
    {
      unitId: 'filtration',
      code: 'U-080',
      labelFr: 'Filtration',
      labelEn: 'Filtration',
      pct: filt.filtrateRecoveryPct,
      barColor: 'bg-sky-400',
      textColor: 'text-sky-300',
      subFr: `${filt.cakeSolidsPct.toFixed(0)}% sol.`,
      subEn: `${filt.cakeSolidsPct.toFixed(0)}% sol.`,
    },
    {
      unitId: 'leaching',
      code: 'U-100',
      labelFr: 'Lixiviation',
      labelEn: 'Leaching',
      pct: chain.leachCuPct,
      barColor: 'bg-amber-400',
      textColor: 'text-amber-300',
      subFr: `${leaching.leachTemperatureC.toFixed(0)} °C`,
      subEn: `${leaching.leachTemperatureC.toFixed(0)} °C`,
    },
    {
      unitId: 'ccd',
      code: 'U-200',
      labelFr: 'CCD 7 Étages',
      labelEn: '7-Stage CCD',
      pct: chain.ccdCuPct,
      barColor: 'bg-cyan-400',
      textColor: 'text-cyan-300',
      subFr: `W/Lu ${state.kpis.washRatio.toFixed(2)}`,
      subEn: `W/Lu ${state.kpis.washRatio.toFixed(2)}`,
    },
    {
      unitId: 'sx',
      code: 'U-300/F',
      labelFr: 'SX Cuivre',
      labelEn: 'Cu SX',
      pct: chain.cuSxPct,
      barColor: 'bg-emerald-400',
      textColor: 'text-emerald-300',
      subFr: `U-300F ${chain.flotationSxShareOfCuCathodePct.toFixed(0)}%`,
      subEn: `U-300F ${chain.flotationSxShareOfCuCathodePct.toFixed(0)}%`,
    },
    {
      unitId: 'ew',
      code: 'U-400',
      labelFr: 'Électrolyse',
      labelEn: 'EW Plating',
      pct: chain.ewPlatingCuPct,
      barColor: 'bg-amber-300',
      textColor: 'text-amber-200',
      subFr: `${chain.cathodeCuTph.toFixed(2)} t/h`,
      subEn: `${chain.cathodeCuTph.toFixed(2)} t/h`,
    },
  ];

  const cobaltWaterfall: WaterfallStage[] = [
    {
      unitId: 'flotation',
      code: 'U-050',
      labelFr: 'Flottation',
      labelEn: 'Flotation',
      pct: chain.flotationCoPct,
      barColor: 'bg-teal-400',
      textColor: 'text-teal-300',
      subFr: `${flot.concentrateGradeCoPct.toFixed(2)}% Co`,
      subEn: `${flot.concentrateGradeCoPct.toFixed(2)}% Co`,
    },
    {
      unitId: 'leaching',
      code: 'U-100',
      labelFr: 'Lixiviation',
      labelEn: 'Leaching',
      pct: chain.leachCoPct,
      barColor: 'bg-amber-400',
      textColor: 'text-amber-300',
      subFr: `${leaching.orpMv} mV`,
      subEn: `${leaching.orpMv} mV`,
    },
    {
      unitId: 'ccd',
      code: 'U-200',
      labelFr: 'CCD 7 Étages',
      labelEn: '7-Stage CCD',
      pct: chain.ccdCoPct,
      barColor: 'bg-cyan-400',
      textColor: 'text-cyan-300',
      subFr: `${state.kpis.plsCoGl.toFixed(2)} g/L`,
      subEn: `${state.kpis.plsCoGl.toFixed(2)} g/L`,
    },
    {
      unitId: 'ironMnRemoval',
      code: 'U-450',
      labelFr: 'Déferrage/Mn',
      labelEn: 'Fe/Mn Rem.',
      pct: chain.feMnCoRetainedPct,
      barColor: 'bg-amber-300',
      textColor: 'text-amber-200',
      subFr: `Bleed ${chain.coBleedSplitPct.toFixed(0)}%`,
      subEn: `Bleed ${chain.coBleedSplitPct.toFixed(0)}%`,
    },
    {
      unitId: 'sx',
      code: 'U-510',
      labelFr: 'Co-SX Cyanex',
      labelEn: 'Co-SX Cyanex',
      pct: chain.coSxPct,
      barColor: 'bg-sky-400',
      textColor: 'text-sky-300',
      subFr: `pH ${(fp.sx.cobaltSx?.operatingPh ?? 5.15).toFixed(2)}`,
      subEn: `pH ${(fp.sx.cobaltSx?.operatingPh ?? 5.15).toFixed(2)}`,
    },
    {
      unitId: 'cobalt',
      code: 'U-500',
      labelFr: 'Précip. Co(OH)₂',
      labelEn: 'Co(OH)₂ Precip.',
      pct: chain.coPrecipPct,
      barColor: 'bg-indigo-400',
      textColor: 'text-indigo-300',
      subFr: `${(chain.coMetalTph * 24).toFixed(2)} t/j`,
      subEn: `${(chain.coMetalTph * 24).toFixed(2)} t/d`,
    },
  ];

  const units: { id: PlantUnitId; code: string; nameFr: string; nameEn: string }[] = [
    { id: 'comminution', code: 'U-010/020', nameFr: 'Mine & Broyage', nameEn: 'Mine & Grinding' },
    { id: 'flotation', code: 'U-050', nameFr: 'Flottation Cu/Co', nameEn: 'Flotation Cu/Co' },
    { id: 'filtration', code: 'U-080', nameFr: 'Filtration Concentré', nameEn: 'Concentrate Filtration' },
    { id: 'leaching', code: 'U-100', nameFr: 'Lixiviation Agitée', nameEn: 'Agitated Leaching' },
    { id: 'ccd', code: 'U-200', nameFr: 'Décantation CCD (7 Étages)', nameEn: '7-Stage CCD Washing' },
    { id: 'sx', code: 'U-300/300F/510', nameFr: 'SX Cu · Flot · Co', nameEn: 'SX Cu · Flot · Co' },
    { id: 'ew', code: 'U-400', nameFr: 'Électrolyse Cuivre (EW)', nameEn: 'Copper EW' },
    { id: 'ironMnRemoval', code: 'U-450', nameFr: 'Déferrage & Démang.', nameEn: 'Fe & Mn Removal' },
    { id: 'cobalt', code: 'U-500', nameFr: 'Purification & Précip. Co', nameEn: 'Cobalt Circuit' },
    { id: 'cobaltFiltration', code: 'U-520', nameFr: 'Filtration & Séchage Co', nameEn: 'Co Filtration & Drying' },
    { id: 'neutralization', code: 'U-600', nameFr: 'Neutralisation & TSF', nameEn: 'Neutralization & TSF' },
    { id: 'waterTreatment', code: 'U-700', nameFr: 'Bassins & Traitement Eaux', nameEn: 'Ponds & Water Treatment' },
  ];

  const focusOptions: { id: CircuitFocus; labelFr: string; labelEn: string }[] = [
    { id: 'all', labelFr: 'Tout', labelEn: 'All' },
    { id: 'copper', labelFr: 'Cuivre', labelEn: 'Copper' },
    { id: 'cobalt', labelFr: 'Cobalt', labelEn: 'Cobalt' },
    { id: 'water', labelFr: 'Eau & TSF', labelEn: 'Water & TSF' },
  ];

  const activeDecanter = state.decanters[inspectedStage - 1] || state.decanters[0];

  const stepZoom = (dir: -1 | 1) => {
    const idx = ZOOM_STEPS.indexOf(zoomPct);
    const nextIdx = Math.max(0, Math.min(ZOOM_STEPS.length - 1, idx + dir));
    setZoomPct(ZOOM_STEPS[nextIdx]);
  };

  return (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100 p-4 space-y-4 overflow-y-auto">
      {/* 1. Plant Header & Quick Actions */}
      <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
            <Factory className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold font-mono text-slate-100">
              {isFr
                ? 'USINE HYDROMÉTALLURGIQUE COMPLÈTE — CUIVRE & COBALT'
                : 'FULL HYDROMETALLURGICAL PLANT — COPPER & COBALT TREATMENT'}
            </h2>
            <p className="text-xs text-slate-400 font-mono tabular-nums">
              {isFr
                ? `ROM ${flot.romSolidsTph.toFixed(0)} t/h · Conc. ${flot.concentrateTph.toFixed(0)} t/h · Lixiv. ${leaching.crushingMillingThroughputTph.toFixed(0)} t/h · 12 Unités couplées`
                : `ROM ${flot.romSolidsTph.toFixed(0)} t/h · Conc. ${flot.concentrateTph.toFixed(0)} t/h · Leach ${leaching.crushingMillingThroughputTph.toFixed(0)} t/h · 12 Coupled Units`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {activeAlarms.length > 0 && (
            <button
              type="button"
              onClick={() => setView('alarms')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-xs font-mono text-rose-300 transition-colors whitespace-nowrap shrink-0 tabular-nums"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{isFr ? `Alarmes (${activeAlarms.length})` : `Alarms (${activeAlarms.length})`}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setView('synoptic')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-mono text-slate-200 transition-colors whitespace-nowrap shrink-0"
          >
            <span>{isFr ? 'Synoptique CCD Détaillé' : 'Detailed CCD P&ID'}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setSelectedSection('washRatio')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-xs font-mono text-cyan-300 transition-colors whitespace-nowrap shrink-0"
          >
            <Droplets className="w-3.5 h-3.5" />
            <span>{isFr ? 'Ratio Lavage' : 'Wash Ratio'}</span>
          </button>
        </div>
      </div>

      {/* 1b. Live Diagnostic & Bottleneck Strip */}
      {diagnostics.length > 0 ? (
        <div className="bg-slate-900 border border-amber-500/35 rounded-lg px-3.5 py-2.5 space-y-1.5">
          {diagnostics.map(item => (
            <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
              <div className="flex items-center gap-2 min-w-0">
                <AlertTriangle
                  className={`w-3.5 h-3.5 shrink-0 ${
                    item.severity === 'critical' ? 'text-rose-400' : 'text-amber-400'
                  }`}
                />
                <span className={item.severity === 'critical' ? 'text-rose-200' : 'text-amber-200'}>
                  {isFr ? item.textFr : item.textEn}
                </span>
              </div>
              <button
                type="button"
                onClick={item.onAction}
                className="text-[11px] font-mono text-cyan-300 hover:text-cyan-200 hover:underline whitespace-nowrap shrink-0"
              >
                {isFr ? item.actionLabelFr : item.actionLabelEn} →
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-lg px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          <div className="flex items-center gap-2 text-emerald-300">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>
              {isFr
                ? 'État usine nominal · Pompes bassins, redresseur EW, osmose WTP et conformité TSF actifs'
                : 'Plant status nominal · Pond pumps, EW rectifier, WTP RO skid and TSF compliance active'}
            </span>
          </div>
          <span className="text-[11px] text-slate-400 tabular-nums">
            {isFr ? 'Bilan masse' : 'Mass balance'}: {state.massBalance.isValid ? 'OK' : 'WARN'} ·{' '}
            {isFr ? 'Recyclage eau' : 'Water reclaim'}: {wtp.totalWaterReclaimPct.toFixed(1)}%
          </span>
        </div>
      )}

      {/* 2. Top End-to-End Production KPIs (Clickable to inspect unit) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => setActiveUnit('ew')}
          className={`text-left p-4 rounded-lg bg-slate-900 border transition-colors space-y-1 ${
            activeUnit === 'ew' ? 'border-amber-500/60' : 'border-slate-800 hover:border-slate-600'
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-mono tracking-wider text-slate-400">
            <span>{isFr ? 'Cathodes Cuivre LME Grade A' : 'LME Grade A Copper Cathodes'}</span>
            <span className="text-amber-400/80">U-400</span>
          </div>
          <div className="flex items-baseline font-mono">
            <span className="text-3xl font-bold text-amber-300 tabular-nums">
              {ew.cathodeCuProductionTpd.toFixed(1)}
            </span>
            <span className="text-xs uppercase text-slate-400 ml-1.5">t/j ({ew.cathodeCuProductionTph.toFixed(2)} t/h)</span>
          </div>
          <div className="text-xs font-mono text-slate-400 tabular-nums">
            {isFr ? 'Pureté' : 'Purity'} {ew.cathodePurityPct.toFixed(3)}% · {ew.currentDensityAm2} A/m²
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveUnit('cobaltFiltration')}
          className={`text-left p-4 rounded-lg bg-slate-900 border transition-colors space-y-1 ${
            activeUnit === 'cobalt' || activeUnit === 'cobaltFiltration'
              ? 'border-indigo-500/60'
              : 'border-slate-800 hover:border-slate-600'
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-mono tracking-wider text-slate-400">
            <span>{isFr ? 'Production Cobalt Co(OH)₂' : 'Cobalt Hydroxide Co(OH)₂ Output'}</span>
            <span className="text-indigo-400/80">U-500/520</span>
          </div>
          <div className="flex items-baseline font-mono">
            <span className="text-3xl font-bold text-indigo-300 tabular-nums">
              {cobalt.coMetalProductionTpd.toFixed(2)}
            </span>
            <span className="text-xs uppercase text-slate-400 ml-1.5">t/j Co ({coFilt.driedCakeProductionTpd.toFixed(1)} t/j ensaché)</span>
          </div>
          <div className="text-xs font-mono text-slate-400 tabular-nums">
            {isFr ? 'Teneur' : 'Grade'} {cobalt.cobaltCakeCoPct.toFixed(1)}% Co · H₂O {coFilt.driedCakeMoisturePct.toFixed(1)}%
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveUnit('ccd')}
          className={`text-left p-4 rounded-lg bg-slate-900 border transition-colors space-y-1 ${
            activeUnit === 'ccd' ? 'border-cyan-500/60' : 'border-slate-800 hover:border-slate-600'
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-mono tracking-wider text-slate-400">
            <span>{isFr ? 'Rendement Global (ROM → Métal)' : 'Overall Recovery (ROM → Metal)'}</span>
            <span className="text-cyan-400/80">U-200</span>
          </div>
          <div className="flex items-baseline gap-4 font-mono">
            <div className="flex items-baseline">
              <span className="text-3xl font-bold text-emerald-300 tabular-nums">
                {chain.oreToMetalCuPct.toFixed(1)}
              </span>
              <span className="text-xs uppercase text-slate-400 ml-1">% Cu</span>
            </div>
            <div className="flex items-baseline">
              <span className="text-3xl font-bold text-cyan-300 tabular-nums">
                {chain.oreToMetalCoPct.toFixed(1)}
              </span>
              <span className="text-xs uppercase text-slate-400 ml-1">% Co</span>
            </div>
          </div>
          <div className="text-xs font-mono text-slate-400 tabular-nums">
            Conc→Métal: Cu {chain.concentrateToMetalCuPct.toFixed(1)}% · Co {chain.concentrateToMetalCoPct.toFixed(1)}%
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveUnit('leaching')}
          className={`text-left p-4 rounded-lg bg-slate-900 border transition-colors space-y-1 ${
            activeUnit === 'leaching' ? 'border-amber-500/60' : 'border-slate-800 hover:border-slate-600'
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-mono tracking-wider text-slate-400">
            <span>{isFr ? 'Énergie Électrique & Réactifs' : 'Plant Power & Reagent Load'}</span>
            <span className="text-slate-400">U-100..700</span>
          </div>
          <div className="flex items-baseline font-mono">
            <span className="text-3xl font-bold text-slate-100 tabular-nums">
              {fp.totalPlantPowerMw.toFixed(1)}
            </span>
            <span className="text-xs uppercase text-slate-400 ml-1.5">MW (EW {ew.rectifierPowerMw.toFixed(1)} MW)</span>
          </div>
          <div className="text-xs font-mono text-slate-400 tabular-nums truncate">
            H₂SO₄ {(leaching.acidConsumptionKgH / 1000).toFixed(2)} t/h · {cobalt.reagentType} {cobalt.reagentConsumptionKgH.toFixed(0)} kg/h
          </div>
        </button>
      </div>

      {/* 2a-bis. Live Techno-Economic & OPEX Snapshot Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 font-mono">
        <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
          <DollarSign className="w-4 h-4 shrink-0" />
          <span>{isFr ? 'PERFORMANCE ÉCONOMIQUE TEMPS RÉEL' : 'LIVE TECHNO-ECONOMIC SNAPSHOT'}</span>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5 text-xs tabular-nums">
          <div>
            <span className="text-slate-400">{isFr ? 'Marge Nette' : 'Net Margin'}: </span>
            <span className={`font-bold ${econ.netMarginUsdH >= 0 ? 'text-emerald-300' : 'text-rose-400'}`}>
              ${Math.round(econ.netMarginUsdH).toLocaleString('en-US')}/h
            </span>
            <span className="text-slate-500 ml-1">({econ.marginPct.toFixed(1)}%)</span>
          </div>
          <div>
            <span className="text-slate-400">{isFr ? 'Revenus' : 'Revenue'}: </span>
            <span className="font-bold text-amber-300">
              ${Math.round(econ.totalRevenueUsdH).toLocaleString('en-US')}/h
            </span>
          </div>
          <div>
            <span className="text-slate-400">OPEX: </span>
            <span className="font-bold text-slate-200">
              ${Math.round(econ.totalOpexUsdH).toLocaleString('en-US')}/h
            </span>
            <span className="text-slate-500 ml-1">(${econ.opexPerTonneRomUsd.toFixed(2)}/t ROM)</span>
          </div>
          <div>
            <span className="text-slate-400">C1 Cu: </span>
            <span className="font-bold text-cyan-300">${econ.cashCostPerLbCuNetCoUsd.toFixed(2)}/lb</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setView('analytics')}
          className="inline-flex items-center gap-1 text-xs text-amber-300 hover:text-amber-200 hover:underline whitespace-nowrap shrink-0"
        >
          <span>{isFr ? 'Détails OPEX & Tarifs' : 'OPEX & Tariffs'}</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 2b. Interactive Visual Stage Recovery Waterfall */}
      <div className="bg-slate-900 border border-slate-800 rounded-lg p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-mono font-bold text-teal-300">
            <GitBranch className="w-4 h-4" />
            <span>
              {isFr
                ? 'CHAÎNE DE RENDEMENT PAR ÉTAPE — ROM → MÉTAL (CLIQUER POUR INSPECTER)'
                : 'STAGE-BY-STAGE RECOVERY WATERFALL — ROM → METAL (CLICK TO INSPECT)'}
            </span>
          </div>
          <div className="text-[11px] font-mono text-slate-400 tabular-nums">
            {isFr ? 'Fermeture bilan Co' : 'Co Balance Closure'}:{' '}
            <span className="text-emerald-300 font-bold">{chain.coMassBalanceClosurePct.toFixed(1)}%</span> ·{' '}
            U-300F: <span className="text-teal-300 font-bold">{chain.flotationSxShareOfCuCathodePct.toFixed(1)}%</span>{' '}
            {isFr ? 'des cathodes Cu' : 'of Cu cathodes'}
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
          {/* Copper Track */}
          <div className="bg-slate-950 border border-slate-800 rounded p-3 space-y-2">
            <div className="flex items-center justify-between font-mono text-xs">
              <span className="font-bold text-amber-300">
                {isFr ? 'FILIÈRE CUIVRE' : 'COPPER CIRCUIT'} · ROM {chain.romCuTph.toFixed(2)} t/h Cu
              </span>
              <span className="font-bold text-emerald-300 tabular-nums">
                {chain.oreToMetalCuPct.toFixed(1)}% · {chain.cathodeCuTph.toFixed(2)} t/h
              </span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {copperWaterfall.map(st => {
                const isSelected = activeUnit === st.unitId;
                return (
                  <button
                    key={st.code}
                    type="button"
                    onClick={() => setActiveUnit(st.unitId)}
                    className={`text-left p-2 rounded border transition-colors font-mono ${
                      isSelected
                        ? 'bg-slate-800/90 border-amber-400/70'
                        : 'bg-slate-900/70 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span>{st.code}</span>
                    </div>
                    <div className={`text-sm font-bold tabular-nums mt-0.5 ${st.textColor}`}>
                      {st.pct.toFixed(1)}%
                    </div>
                    <div className="h-1.5 bg-slate-800 rounded-sm overflow-hidden mt-1">
                      <div
                        className={`h-full ${st.barColor}`}
                        style={{ width: `${Math.max(4, Math.min(100, st.pct))}%` }}
                      />
                    </div>
                    <div className="text-[10px] text-slate-300 truncate mt-1">
                      {isFr ? st.labelFr : st.labelEn}
                    </div>
                    <div className="text-[9px] text-slate-500 truncate tabular-nums">
                      {isFr ? st.subFr : st.subEn}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cobalt Track */}
          <div className="bg-slate-950 border border-slate-800 rounded p-3 space-y-2">
            <div className="flex items-center justify-between font-mono text-xs">
              <span className="font-bold text-indigo-300">
                {isFr ? 'FILIÈRE COBALT' : 'COBALT CIRCUIT'} · ROM {chain.romCoTph.toFixed(2)} t/h Co
              </span>
              <span className="font-bold text-indigo-300 tabular-nums">
                {chain.oreToMetalCoPct.toFixed(1)}% · {(chain.coMetalTph * 24).toFixed(2)} t/j
              </span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {cobaltWaterfall.map(st => {
                const isSelected = activeUnit === st.unitId || (st.code === 'U-510' && activeUnit === 'sx');
                return (
                  <button
                    key={st.code}
                    type="button"
                    onClick={() => setActiveUnit(st.unitId)}
                    className={`text-left p-2 rounded border transition-colors font-mono ${
                      isSelected
                        ? 'bg-slate-800/90 border-indigo-400/70'
                        : 'bg-slate-900/70 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span>{st.code}</span>
                    </div>
                    <div className={`text-sm font-bold tabular-nums mt-0.5 ${st.textColor}`}>
                      {st.pct.toFixed(1)}%
                    </div>
                    <div className="h-1.5 bg-slate-800 rounded-sm overflow-hidden mt-1">
                      <div
                        className={`h-full ${st.barColor}`}
                        style={{ width: `${Math.max(4, Math.min(100, st.pct))}%` }}
                      />
                    </div>
                    <div className="text-[10px] text-slate-300 truncate mt-1">
                      {isFr ? st.labelFr : st.labelEn}
                    </div>
                    <div className="text-[9px] text-slate-500 truncate tabular-nums">
                      {isFr ? st.subFr : st.subEn}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 2c. Solution Ponds & Water Balance Strip */}
      <div className="bg-slate-900 border border-slate-800 rounded-lg p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-mono font-bold text-cyan-300">
            <Waves className="w-4 h-4" />
            <span>
              {isFr
                ? 'INVENTAIRE DES BASSINS SOLUTIONS & BILAN HYDRIQUE (WTP / TSF)'
                : 'SOLUTION POND INVENTORY & WATER BALANCE (WTP / TSF)'}
            </span>
          </div>
          <div className="text-[11px] font-mono text-slate-400 tabular-nums">
            {isFr ? 'Recyclage WTP' : 'WTP Reclaim'}: <span className="text-cyan-300 font-bold">{wtp.totalWaterReclaimPct.toFixed(1)}%</span> ·{' '}
            {isFr ? 'Appoint eau brute' : 'Raw Makeup'}: <span className="text-slate-200">{pondsState.rawWaterMakeupM3h.toFixed(0)} m³/h</span> ·{' '}
            TSF: <span className={tsfCompliant ? 'text-emerald-300 font-bold' : 'text-rose-300 font-bold'}>{tsfCompliant ? (isFr ? 'CONFORME' : 'COMPLIANT') : (isFr ? 'HORS NORME' : 'NON-COMPLIANT')}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 font-mono">
          {ponds.map(pond => {
            const barColor =
              pond.id === 'BP-PLS'
                ? 'bg-emerald-400'
                : pond.id === 'BP-RAF'
                ? 'bg-indigo-400'
                : pond.id === 'BP-ORS'
                ? 'bg-amber-400'
                : 'bg-cyan-400';
            const highLevel = pond.levelPct >= 88;
            return (
              <button
                key={pond.id}
                type="button"
                onClick={() => setActiveUnit('waterTreatment')}
                className={`text-left p-2.5 rounded bg-slate-950 border transition-colors space-y-1.5 ${
                  highLevel ? 'border-amber-500/60' : 'border-slate-800 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-slate-200">{pond.id}</span>
                  <span className={`font-bold tabular-nums ${highLevel ? 'text-amber-300' : 'text-slate-200'}`}>
                    {pond.levelPct.toFixed(1)}%
                  </span>
                </div>
                <div className="h-1.5 bg-slate-800 rounded-sm overflow-hidden">
                  <div
                    className={`h-full ${highLevel ? 'bg-amber-400' : barColor}`}
                    style={{ width: `${Math.max(2, Math.min(100, pond.levelPct))}%` }}
                  />
                </div>
                <div className="text-[10px] text-slate-400 truncate">
                  {isFr ? pond.nameFr : pond.nameEn}
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400 tabular-nums">
                  <span>{pond.volumeM3.toFixed(0)}/{pond.capacityM3} m³</span>
                  <span>{pond.inflowM3h.toFixed(0)}→{pond.outflowM3h.toFixed(0)} m³/h</span>
                </div>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setActiveUnit('neutralization')}
            className={`text-left p-2.5 rounded bg-slate-950 border transition-colors space-y-1.5 ${
              tsfCompliant && wtp.dischargeCompliant
                ? 'border-slate-800 hover:border-slate-600'
                : 'border-rose-500/60'
            }`}
          >
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-cyan-300">U-600 / U-700</span>
              <span className={`font-bold tabular-nums ${tsfCompliant ? 'text-emerald-300' : 'text-rose-300'}`}>
                {wtp.totalWaterReclaimPct.toFixed(1)}%
              </span>
            </div>
            <div className="h-1.5 bg-slate-800 rounded-sm overflow-hidden">
              <div
                className="h-full bg-teal-400"
                style={{ width: `${Math.max(4, Math.min(100, wtp.totalWaterReclaimPct))}%` }}
              />
            </div>
            <div className="text-[10px] text-slate-400 truncate">
              {isFr ? 'Perméat RO & Rejet TSF' : 'RO Permeate & TSF Effluent'}
            </div>
            <div className="flex items-center justify-between text-[10px] text-slate-400 tabular-nums">
              <span>RO {wtp.treatedPermeateFlowM3h.toFixed(0)} m³/h</span>
              <span className={tsfCompliant ? 'text-emerald-400' : 'text-rose-400'}>
                {tsfCompliant ? 'TSF OK' : 'TSF WARN'}
              </span>
            </div>
          </button>
        </div>
      </div>

      {/* 3. Full Plant Architectural CAD Flowsheet (SVG) with Circuit Focus & Zoom */}
      <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-mono font-bold text-slate-200 tracking-wide">
              {isFr
                ? 'Plan d’Ensemble Architectural du Procédé (Cliquer sur une zone pour inspecter)'
                : 'Architectural Process Flowsheet (Click any zone to inspect & control)'}
            </div>
            <div className="text-[11px] font-mono text-slate-400">
              {isFr
                ? 'Équipements en coupe temps réel · Bilan couplé au solveur CCD'
                : 'Live cutaway equipment schematics · Coupled to CCD ODE solver'}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Circuit Focus Isolation */}
            <div
              className="flex items-center gap-0.5 bg-slate-950 p-1 rounded border border-slate-800"
              role="group"
              aria-label={isFr ? 'Filtre de circuit' : 'Circuit focus'}
            >
              {focusOptions.map(opt => {
                const active = circuitFocus === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCircuitFocus(opt.id)}
                    className={`px-2.5 py-1 rounded text-[11px] font-mono transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-cyan-500 text-slate-950 font-bold'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {isFr ? opt.labelFr : opt.labelEn}
                  </button>
                );
              })}
            </div>

            {/* Zoom Controls */}
            <div
              className="flex items-center gap-0.5 bg-slate-950 p-1 rounded border border-slate-800 font-mono"
              role="group"
              aria-label={isFr ? 'Contrôle du zoom' : 'Zoom controls'}
            >
              <button
                type="button"
                onClick={() => stepZoom(-1)}
                disabled={zoomPct === ZOOM_STEPS[0]}
                className="p-1 rounded text-slate-400 hover:text-slate-100 disabled:opacity-35"
                title={isFr ? 'Dézoomer' : 'Zoom out'}
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              {ZOOM_STEPS.map(step => (
                <button
                  key={step}
                  type="button"
                  onClick={() => setZoomPct(step)}
                  className={`px-2 py-1 rounded text-[11px] tabular-nums transition-colors whitespace-nowrap shrink-0 ${
                    zoomPct === step
                      ? 'bg-slate-800 text-amber-300 font-bold'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {step}%
                </button>
              ))}
              <button
                type="button"
                onClick={() => stepZoom(1)}
                disabled={zoomPct === ZOOM_STEPS[ZOOM_STEPS.length - 1]}
                className="p-1 rounded text-slate-400 hover:text-slate-100 disabled:opacity-35"
                title={isFr ? 'Zoomer' : 'Zoom in'}
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Unboxed Stream Color Legend */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11px] font-mono text-slate-400 border-t border-b border-slate-800/80 py-1.5">
          <div className="flex items-center gap-2">
            <span className="inline-block w-4 h-1 rounded-sm bg-amber-400" />
            <span>{isFr ? 'Pulpe / Solides' : 'Slurry / Solids'}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block w-4 h-1 rounded-sm bg-emerald-400" />
            <span>{isFr ? 'PLS Cuivre' : 'Copper PLS'}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block w-4 h-1 rounded-sm bg-indigo-400" />
            <span>{isFr ? 'Raffinat / Cobalt' : 'Raffinate / Cobalt'}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block w-4 h-1 rounded-sm bg-cyan-400" />
            <span>{isFr ? 'Eau Lavage / WTP' : 'Wash / WTP Water'}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block w-4 h-1 rounded-sm bg-teal-400" />
            <span>{isFr ? 'Organique SX / Flot-SX' : 'SX / Flot-SX Organic'}</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <FullPlantFlowsheetSvg
            state={state}
            isFr={isFr}
            activeUnit={activeUnit}
            onSelectUnit={setActiveUnit}
            circuitFocus={circuitFocus}
            zoomPct={zoomPct}
          />
        </div>
      </div>

      {/* 4. Unit Selector Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-lg overflow-x-auto">
        {units.map(u => {
          const active = activeUnit === u.id;
          return (
            <button
              key={u.id}
              type="button"
              onClick={() => setActiveUnit(u.id)}
              className={`px-3 py-2 rounded-md text-xs font-mono transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                active
                  ? 'bg-amber-500 text-slate-950 font-bold'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <span>{u.code}</span>
              <span aria-hidden="true">·</span>
              <span>{isFr ? u.nameFr : u.nameEn}</span>
            </button>
          );
        })}
      </div>

      {/* 5. Active Unit Control & Inspection Deck */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeUnit}
          initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.16, ease: 'easeOut' }}
        >
          {activeUnit === 'ccd' && (
            <div className="space-y-4">
              <CcdPipelineSection />
              <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                  <div>
                    <h3 className="text-sm font-bold font-mono text-cyan-300">
                      {isFr
                        ? 'U-200 : INSPECTEUR ÉTAGE PAR ÉTAGE (StageComponent)'
                        : 'U-200 : INDIVIDUAL STAGE INSPECTOR (StageComponent)'}
                    </h3>
                    <p className="text-xs text-slate-400">
                      {isFr
                        ? 'Sélectionnez un étage CCD-01..07 pour visualiser ses flux entrants/sortants et ses concentrations'
                        : 'Select any stage CCD-01..07 to inspect live input/output flows and concentration profiles'}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 bg-slate-950 p-1 rounded border border-slate-800">
                    {state.decanters.map(d => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setInspectedStage(d.stageNumber)}
                        className={`px-2.5 py-1 rounded text-xs font-mono transition-colors whitespace-nowrap shrink-0 ${
                          inspectedStage === d.stageNumber
                            ? 'bg-cyan-500 text-slate-950 font-bold'
                            : 'text-slate-400 hover:text-slate-100'
                        }`}
                      >
                        {d.id}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  <div className="lg:col-span-5">
                    <StageComponent
                      decanter={activeDecanter}
                      onSelect={id => setSelectedDecanterId(id)}
                    />
                  </div>

                  <div className="lg:col-span-7 bg-slate-950 border border-slate-800 rounded-lg p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-mono font-bold text-slate-200 uppercase tracking-wider">
                        {isFr ? 'Profil Hydrométallurgique des 7 Étages' : '7-Stage Hydrometallurgical Profile'}
                      </h4>
                      <button
                        type="button"
                        onClick={() => setView('equipment')}
                        className="text-xs font-mono text-amber-400 hover:underline whitespace-nowrap shrink-0"
                      >
                        {isFr ? 'Voir les 7 étages côte à côte →' : 'View all 7 stages →'}
                      </button>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-xs font-mono">
                        <thead>
                          <tr className="text-slate-400 border-b border-slate-800 text-left">
                            <th className="py-2 pr-2">{isFr ? 'Étage' : 'Stage'}</th>
                            <th className="py-2 px-2 text-right">OVF (m³/h)</th>
                            <th className="py-2 px-2 text-right">UND (m³/h)</th>
                            <th className="py-2 px-2 text-right">Cu (g/L)</th>
                            <th className="py-2 px-2 text-right">Co (g/L)</th>
                            <th className="py-2 pl-2 text-right">LT (m)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/60 tabular-nums">
                          {state.decanters.map(d => (
                            <tr
                              key={d.id}
                              onClick={() => setInspectedStage(d.stageNumber)}
                              className={`cursor-pointer transition-colors ${
                                inspectedStage === d.stageNumber
                                  ? 'bg-cyan-500/10 text-cyan-200'
                                  : 'hover:bg-slate-900 text-slate-300'
                              }`}
                            >
                              <td className="py-2 pr-2 font-bold">{d.id}</td>
                              <td className="py-2 px-2 text-right text-emerald-300">{d.overflowFlowM3h.toFixed(1)}</td>
                              <td className="py-2 px-2 text-right text-amber-300">{d.underflowActualFlowM3h.toFixed(1)}</td>
                              <td className="py-2 px-2 text-right font-bold text-cyan-300">{d.cuConcentrationGl.toFixed(2)}</td>
                              <td className="py-2 px-2 text-right text-indigo-300">{d.coConcentrationGl.toFixed(3)}</td>
                              <td className="py-2 pl-2 text-right">{d.bedLevelM.toFixed(2)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeUnit === 'comminution' && <ComminutionFeedSection />}

          {activeUnit === 'flotation' && <FlotationSection />}

          {activeUnit === 'filtration' && <FiltrationSection />}

          {activeUnit === 'leaching' && <LeachingTankSection />}

          {activeUnit === 'sx' && <SxSection />}

          {activeUnit === 'ew' && <EwSection />}

          {activeUnit === 'ironMnRemoval' && <IronMnSection />}

          {activeUnit === 'cobalt' && <CobaltSection />}

          {activeUnit === 'cobaltFiltration' && <CobaltFiltrationDryingSection />}

          {activeUnit === 'neutralization' && (
            <div className="space-y-4">
              <NeutralizationSection />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedSection('neutralization')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-xs font-mono font-bold transition-colors whitespace-nowrap shrink-0"
                >
                  <FlaskConical className="w-3.5 h-3.5" />
                  <span>{isFr ? 'Ouvrir Bilan Complet Neutralisation' : 'Open Detailed Neutralization Balance'}</span>
                </button>
              </div>
            </div>
          )}

          {activeUnit === 'waterTreatment' && <WaterTreatmentSection />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
