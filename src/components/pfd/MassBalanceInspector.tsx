import React from 'react';
import { useSimulation } from '../../context/SimulationContext';
import { ReactorDockTab } from '../../context/SimulationContext';
import { createDefaultFullPlantState } from '../../simulation/defaultState';
import { SxStageDetail } from '../../types/process';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  AlertTriangle,
  Sliders,
  X,
  Droplets,
  FlaskConical,
} from 'lucide-react';

export type MassBalanceTarget =
  | { kind: 'COMMINUTION'; id: 'M-101' | 'MINE-ROM' }
  | { kind: 'FLOTATION'; id: 'U-050' }
  | { kind: 'FILTRATION'; id: 'U-080' }
  | { kind: 'LEACH_TANK'; id: string; stageIndex: number }
  | { kind: 'FEED_TANK'; id: 'TK-101' }
  | { kind: 'CCD_STAGE'; id: string; stageNumber: number }
  | { kind: 'WASH_WATER'; id: 'WASH-WATER' }
  | { kind: 'NEUT_TANK'; id: string; stageNumber: number }
  | { kind: 'TSF'; id: 'TSF' }
  | { kind: 'SX'; id: 'U-300' }
  | { kind: 'FLOT_SX'; id: 'U-300F' }
  | { kind: 'CO_SX'; id: 'U-510' }
  | { kind: 'EW'; id: 'U-400' }
  | { kind: 'IRON_MN'; id: 'U-450' }
  | { kind: 'COBALT'; id: 'U-500' }
  | { kind: 'SOLUTION_POND'; id: 'BP-PLS' | 'BP-RAF' | 'BP-ORS' | 'BP-EAU' }
  | { kind: 'WTP'; id: 'U-700' }
  | { kind: 'PIPE'; pipeId: string };

interface SpeciesRow {
  species: string;
  formula: string;
  inflow: string;
  outflow: string;
  concentration: string;
  note: string;
}

interface ComputedInspection {
  code: string;
  titleFr: string;
  titleEn: string;
  categoryFr: string;
  categoryEn: string;
  slurryFlowM3h: number;
  liquidFlowM3h: number;
  solidsFlowTph: number;
  solidsPct: number;
  cuConcLabel: string;
  coConcLabel: string;
  cuConcPctBar: number;
  coConcPctBar: number;
  cuMassKgH: number;
  coMassKgH: number;
  phLabel: string;
  freeAcidGl: number;
  residenceLabel?: string;
  balanceValid: boolean;
  balanceErrorPct: number;
  inflowSummary: { labelFr: string; labelEn: string; value: string }[];
  outflowSummary: { labelFr: string; labelEn: string; value: string }[];
  speciesRows: SpeciesRow[];
  sxStages?: SxStageDetail[];
  sxMetalUnit?: 'Cu' | 'Co';
  faceplateAction?: {
    labelFr: string;
    labelEn: string;
    onClick: () => void;
  };
}

interface MassBalanceInspectorProps {
  target: MassBalanceTarget | null;
  onSelectTarget: (target: MassBalanceTarget) => void;
  onClose: () => void;
}

export const MassBalanceInspector: React.FC<MassBalanceInspectorProps> = ({
  target,
  onSelectTarget,
  onClose,
}) => {
  const {
    state,
    language,
    setSelectedDecanterId,
    setSelectedSection,
    focusDockSection,
  } = useSimulation();

  const isFr = language === 'fr';
  if (!target) return null;

  const { inputs, decanters, feedSection, neutralizationSection, kpis, massBalance, fullPlant } = state;
  const defaultFp = createDefaultFullPlantState();
  const { leaching, sx, ew, cobalt } = fullPlant;
  const flot = fullPlant.flotation ?? defaultFp.flotation!;
  const filt = fullPlant.filtration ?? defaultFp.filtration!;
  const flotSx = sx.flotationSx ?? defaultFp.sx.flotationSx!;
  const cobaltSx = sx.cobaltSx ?? defaultFp.sx.cobaltSx!;
  const copperStages = sx.copperStages ?? defaultFp.sx.copperStages!;
  const chain = fullPlant.recoveryChain ?? defaultFp.recoveryChain!;
  const ironMn = fullPlant.ironMnRemoval ?? defaultFp.ironMnRemoval!;
  const pondsState = fullPlant.solutionPonds ?? defaultFp.solutionPonds;
  const wtp = fullPlant.waterTreatment ?? defaultFp.waterTreatment;
  const liqDens = inputs.feedLiquidDensityTpm3 || 1.05;

  const calcLiquidFromSlurry = (solidsTph: number, densityPct: number) => {
    if (solidsTph <= 0) return 0;
    const f = Math.max(0.05, Math.min(0.7, densityPct / 100));
    return (solidsTph * (1 - f)) / f / liqDens;
  };

  const feedLiqM3h = calcLiquidFromSlurry(inputs.feedSolidsTph, inputs.feedSolidsDensityPct);

  const buildData = (): ComputedInspection => {
    const openDock = (tab: ReactorDockTab) => () => focusDockSection(tab);

    // 0. U-050 FLOTATION
    if (target.kind === 'FLOTATION') {
      const romCuKgH = flot.romSolidsTph * (flot.romGradeCuPct / 100) * 1000;
      const romCoKgH = flot.romSolidsTph * (flot.romGradeCoPct / 100) * 1000;
      const concCuKgH = flot.concentrateTph * (flot.concentrateGradeCuPct / 100) * 1000;
      const concCoKgH = flot.concentrateTph * (flot.concentrateGradeCoPct / 100) * 1000;
      const tailCuKgH = Math.max(0, romCuKgH - concCuKgH);
      const tailCoKgH = Math.max(0, romCoKgH - concCoKgH);
      return {
        code: 'U-050',
        titleFr: 'Flottation & Concentration Cu/Co (Ébauchage / Finissage)',
        titleEn: 'Cu/Co Flotation & Concentration Circuit',
        categoryFr: 'U-050 · Concentration Minéralurgique',
        categoryEn: 'U-050 · Mineral Beneficiation',
        slurryFlowM3h: flot.romSolidsTph * 1.85,
        liquidFlowM3h: flot.romSolidsTph * 1.5,
        solidsFlowTph: flot.concentrateTph,
        solidsPct: flot.massPullPct,
        cuConcLabel: `ROM ${flot.romGradeCuPct.toFixed(2)}% → Conc ${flot.concentrateGradeCuPct.toFixed(2)}%`,
        coConcLabel: `ROM ${flot.romGradeCoPct.toFixed(2)}% → Conc ${flot.concentrateGradeCoPct.toFixed(2)}%`,
        cuConcPctBar: flot.flotationCuRecoveryPct,
        coConcPctBar: flot.flotationCoRecoveryPct,
        cuMassKgH: concCuKgH,
        coMassKgH: concCoKgH,
        phLabel: `pH ${flot.currentPulpPh.toFixed(2)}`,
        freeAcidGl: 0,
        residenceLabel: `${flot.flotationEnabled ? 'ACTIVE' : 'BYPASS'} · Pull ${flot.massPullPct.toFixed(1)}%`,
        balanceValid: true,
        balanceErrorPct: 0.0,
        inflowSummary: [
          { labelFr: 'Minerai Tout-Venant ROM', labelEn: 'ROM Ore Feed', value: `${flot.romSolidsTph.toFixed(1)} t/h (${flot.romGradeCuPct.toFixed(2)}% Cu)` },
          { labelFr: 'Réactifs PAX / NaHS / MIBC', labelEn: 'PAX / NaHS / MIBC', value: `${flot.collectorDosingGpt} / ${flot.sulfidizerDosingGpt} / ${flot.frotherDosingGpt} g/t` },
        ],
        outflowSummary: [
          { labelFr: 'Conc. → Filtration U-080', labelEn: 'Conc → U-080 Filtration', value: `${flot.concentrateTph.toFixed(1)} t/h (${flot.concentrateToLeachTph.toFixed(0)} + ${flot.concentrateToFlotSxTph.toFixed(1)})` },
          { labelFr: 'Rejets Stériles Flottation', labelEn: 'Flotation Tailings', value: `${flot.flotationTailingsTph.toFixed(1)} t/h (${(100 - flot.massPullPct).toFixed(1)}%)` },
        ],
        speciesRows: [
          { species: 'Cuivre ROM → Concentré', formula: 'Cu Total', inflow: `${romCuKgH.toFixed(0)} kg/h`, outflow: `${concCuKgH.toFixed(0)} kg/h (Rej. ${tailCuKgH.toFixed(0)})`, concentration: `${flot.concentrateGradeCuPct.toFixed(2)}% Cu`, note: `Rdt ${flot.flotationCuRecoveryPct.toFixed(1)}%` },
          { species: 'Cobalt ROM → Concentré', formula: 'Co Total', inflow: `${romCoKgH.toFixed(0)} kg/h`, outflow: `${concCoKgH.toFixed(0)} kg/h (Rej. ${tailCoKgH.toFixed(0)})`, concentration: `${flot.concentrateGradeCoPct.toFixed(2)}% Co`, note: `Rdt ${flot.flotationCoRecoveryPct.toFixed(1)}%` },
          { species: 'Ébauchage / Épuisage / Finissage', formula: 'FL-51..53', inflow: `Air ${flot.airFlowRateM3h} m³/h`, outflow: `${flot.flotationPowerMw.toFixed(2)} MW`, concentration: `${flot.rougherCuRecPct.toFixed(0)}% / ${flot.scavengerCuRecPct.toFixed(0)}% / ${flot.cleanerCuRecPct.toFixed(0)}%`, note: flot.flotationEnabled ? 'Enrichissement actif' : 'Bypass direct' },
        ],
        faceplateAction: { labelFr: 'Ouvrir Section Flottation (U-050)', labelEn: 'Open Flotation (U-050)', onClick: openDock('flotation') },
      };
    }

    // 0B. U-080 CONCENTRATE THICKENING & FILTRATION
    if (target.kind === 'FILTRATION') {
      const cuMassKgH = filt.feedSolidsTph * (flot.concentrateGradeCuPct / 100) * 1000;
      const coMassKgH = filt.feedSolidsTph * (flot.concentrateGradeCoPct / 100) * 1000;
      return {
        code: 'U-080',
        titleFr: 'Épaississage & Filtration Concentré (EP-080 / FP-081)',
        titleEn: 'Concentrate Thickening & Filtration (EP-080 / FP-081)',
        categoryFr: 'U-080 · Essorage Concentré avant Lixiviation',
        categoryEn: 'U-080 · Concentrate Dewatering prior to Leach',
        slurryFlowM3h: filt.feedSlurryM3h,
        liquidFlowM3h: filt.filtrateRecoveredM3h,
        solidsFlowTph: filt.feedSolidsTph,
        solidsPct: filt.cakeSolidsPct,
        cuConcLabel: `Gâteau ${flot.concentrateGradeCuPct.toFixed(2)}% Cu`,
        coConcLabel: `Gâteau ${flot.concentrateGradeCoPct.toFixed(2)}% Co`,
        cuConcPctBar: filt.filtrateRecoveryPct,
        coConcPctBar: filt.cakeSolidsPct,
        cuMassKgH,
        coMassKgH,
        phLabel: `P ${filt.filterPressureBar.toFixed(1)} bar`,
        freeAcidGl: 0,
        residenceLabel: `${filt.filtrationEnabled ? 'ACTIVE' : 'BYPASS'} · H₂O ${filt.cakeMoisturePct.toFixed(1)}%`,
        balanceValid: true,
        balanceErrorPct: 0.0,
        inflowSummary: [
          { labelFr: 'Pulpe Concentré U-050', labelEn: 'U-050 Concentrate Slurry', value: `${filt.feedSlurryM3h.toFixed(1)} m³/h (${filt.feedSolidsPct.toFixed(0)}% S)` },
          { labelFr: 'Lavage Toiles FP-081', labelEn: 'FP-081 Cloth Wash', value: `${filt.clothWashM3h.toFixed(1)} m³/h` },
        ],
        outflowSummary: [
          { labelFr: 'Gâteau → U-100 Leach / U-300F', labelEn: 'Cake → U-100 Leach / U-300F', value: `${filt.cakeToLeachTph.toFixed(0)} + ${filt.cakeToFlotSxTph.toFixed(1)} t/h (${filt.cakeSolidsPct.toFixed(1)}% S)` },
          { labelFr: 'Filtrat Recyclé → U-050', labelEn: 'Filtrate Recycled → U-050', value: `${filt.filtrateRecoveredM3h.toFixed(1)} m³/h (${filt.filtrateRecoveryPct.toFixed(1)}%)` },
        ],
        speciesRows: [
          { species: 'Solides Concentré Cu/Co', formula: 'Gâteau Essoré', inflow: `${filt.feedSolidsTph.toFixed(1)} t/h`, outflow: `${(filt.cakeToLeachTph + filt.cakeToFlotSxTph).toFixed(1)} t/h`, concentration: `${filt.cakeSolidsPct.toFixed(1)}% solides`, note: `Humidité ${filt.cakeMoisturePct.toFixed(1)}%` },
          { species: 'Eau / Filtrat Clarifié', formula: 'EP-080 + FP-081', inflow: `${filt.feedSlurryM3h.toFixed(0)} m³/h pulpe`, outflow: `${filt.filtrateRecoveredM3h.toFixed(0)} m³/h filtrat`, concentration: `${filt.filtrateRecoveryPct.toFixed(1)}% récup.`, note: `${filt.filtrationPowerMw.toFixed(2)} MW` },
        ],
        faceplateAction: { labelFr: 'Ouvrir Section Filtration (U-080)', labelEn: 'Open Filtration (U-080)', onClick: openDock('filtration') },
      };
    }

    // 1. CCD DECANTER STAGE
    if (target.kind === 'CCD_STAGE') {
      const idx = Math.max(0, Math.min(6, target.stageNumber - 1));
      const d = decanters[idx] || decanters[0];
      const prevUndSolids = idx === 0 ? inputs.feedSolidsTph : decanters[idx - 1].underflowSolidsTph;
      const prevUndPct = idx === 0 ? inputs.feedSolidsDensityPct : decanters[idx - 1].underflowDensityPct;
      const prevUndLiq = idx === 0 ? feedLiqM3h : calcLiquidFromSlurry(prevUndSolids, prevUndPct);
      const prevUndFlow = idx === 0 ? inputs.feedSlurryFlowM3h : decanters[idx - 1].underflowActualFlowM3h;
      const prevUndCu = idx === 0 ? inputs.feedCuGl : decanters[idx - 1].cuConcentrationGl;
      const prevUndCo = idx === 0 ? inputs.feedCoGl : decanters[idx - 1].coConcentrationGl;

      const nextOvfFlow = idx === 6 ? inputs.washWaterFlowM3h : decanters[idx + 1].overflowFlowM3h;
      const nextOvfCu = idx === 6 ? inputs.washWaterCuGl : decanters[idx + 1].cuConcentrationGl;
      const nextOvfCo = idx === 6 ? inputs.washWaterCoGl : decanters[idx + 1].coConcentrationGl;

      const undLiq = calcLiquidFromSlurry(d.underflowSolidsTph, d.underflowDensityPct);
      const totalLiqIn = prevUndLiq + nextOvfFlow;
      const totalLiqOut = undLiq + d.overflowFlowM3h;
      const cuInKgH = prevUndLiq * prevUndCu + nextOvfFlow * nextOvfCu;
      const cuOutKgH = (undLiq + d.overflowFlowM3h) * d.cuConcentrationGl;
      const coInKgH = prevUndLiq * prevUndCo + nextOvfFlow * nextOvfCo;
      const coOutKgH = (undLiq + d.overflowFlowM3h) * d.coConcentrationGl;
      const liqErr = totalLiqIn > 0 ? (Math.abs(totalLiqIn - totalLiqOut) / totalLiqIn) * 100 : 0;
      const stageAcidGl = Math.max(0.25, feedSection.freeAcidGl * (d.cuConcentrationGl / Math.max(0.1, inputs.feedCuGl)));

      return {
        code: d.id,
        titleFr: `Décanteur Étage ${d.stageNumber}`,
        titleEn: `CCD Stage ${d.stageNumber} Thickener`,
        categoryFr: 'U-200 · Décantation Contre-Courant',
        categoryEn: 'U-200 · Counter-Current Decantation',
        slurryFlowM3h: prevUndFlow + nextOvfFlow,
        liquidFlowM3h: totalLiqOut,
        solidsFlowTph: d.underflowSolidsTph,
        solidsPct: d.underflowDensityPct,
        cuConcLabel: `${d.cuConcentrationGl.toFixed(3)} g/L`,
        coConcLabel: `${d.coConcentrationGl.toFixed(3)} g/L`,
        cuConcPctBar: Math.min(100, (d.cuConcentrationGl / Math.max(1, inputs.feedCuGl)) * 100),
        coConcPctBar: Math.min(100, (d.coConcentrationGl / Math.max(0.5, inputs.feedCoGl)) * 100),
        cuMassKgH: cuOutKgH,
        coMassKgH: coOutKgH,
        phLabel: `pH ${(1.9 + idx * 0.08).toFixed(2)}`,
        freeAcidGl: stageAcidGl,
        residenceLabel: `${d.residenceTimeLiquidH.toFixed(2)} h liq / ${d.residenceTimeSolidsH.toFixed(1)} h sol`,
        balanceValid: liqErr <= 2.0,
        balanceErrorPct: liqErr,
        inflowSummary: [
          {
            labelFr: idx === 0 ? 'Pulpe TK-101' : `Sousverse ${decanters[idx - 1].id}`,
            labelEn: idx === 0 ? 'TK-101 Feed' : `${decanters[idx - 1].id} Underflow`,
            value: `${prevUndFlow.toFixed(1)} m³/h (${prevUndCu.toFixed(2)} g/L Cu)`,
          },
          {
            labelFr: idx === 6 ? 'Eau de Lavage' : `Surverse ${decanters[idx + 1].id}`,
            labelEn: idx === 6 ? 'Wash Water' : `${decanters[idx + 1].id} Overflow`,
            value: `${nextOvfFlow.toFixed(1)} m³/h (${nextOvfCu.toFixed(2)} g/L Cu)`,
          },
        ],
        outflowSummary: [
          {
            labelFr: idx === 0 ? 'PLS vers SX' : `Surverse → CCD-0${idx}`,
            labelEn: idx === 0 ? 'PLS to SX' : `Overflow → CCD-0${idx}`,
            value: `${d.overflowFlowM3h.toFixed(1)} m³/h (${d.cuConcentrationGl.toFixed(2)} g/L Cu)`,
          },
          {
            labelFr: idx === 6 ? 'Sousverse → TK-201' : `Sousverse → CCD-0${idx + 2}`,
            labelEn: idx === 6 ? 'Underflow → TK-201' : `Underflow → CCD-0${idx + 2}`,
            value: `${d.underflowActualFlowM3h.toFixed(1)} m³/h (${d.underflowDensityPct.toFixed(1)}% S)`,
          },
        ],
        speciesRows: [
          {
            species: 'Cu²⁺ (Dissous)',
            formula: 'CuSO₄(aq)',
            inflow: `${cuInKgH.toFixed(1)} kg/h`,
            outflow: `${cuOutKgH.toFixed(1)} kg/h`,
            concentration: `${d.cuConcentrationGl.toFixed(3)} g/L`,
            note: `Eff. lavage ${d.stageWashEfficiencyPct.toFixed(1)}%`,
          },
          {
            species: 'Co²⁺ (Dissous)',
            formula: 'CoSO₄(aq)',
            inflow: `${coInKgH.toFixed(1)} kg/h`,
            outflow: `${coOutKgH.toFixed(1)} kg/h`,
            concentration: `${d.coConcentrationGl.toFixed(3)} g/L`,
            note: `Entr. sousverse ${(undLiq * d.coConcentrationGl).toFixed(1)} kg/h`,
          },
          {
            species: 'Acide Libre',
            formula: 'H₂SO₄',
            inflow: `${(totalLiqIn * stageAcidGl).toFixed(1)} kg/h`,
            outflow: `${(totalLiqOut * stageAcidGl).toFixed(1)} kg/h`,
            concentration: `${stageAcidGl.toFixed(2)} g/L`,
            note: 'Transport contre-courant',
          },
          {
            species: 'Solides Secs',
            formula: 'Gangue / Gangue',
            inflow: `${prevUndSolids.toFixed(1)} t/h`,
            outflow: `${(d.underflowSolidsTph + d.overflowSolidsTph).toFixed(1)} t/h`,
            concentration: `${d.underflowDensityPct.toFixed(1)}% S`,
            note: `Floculant ${d.flocculantDoseGpt.toFixed(0)} g/t`,
          },
        ],
        faceplateAction: {
          labelFr: `Faceplate ${d.id}`,
          labelEn: `${d.id} Faceplate`,
          onClick: () => setSelectedDecanterId(d.id),
        },
      };
    }

    // 2. LEACHING TANKS (LT-101..104)
    if (target.kind === 'LEACH_TANK') {
      const idx = Math.max(0, Math.min(3, target.stageIndex));
      const t = leaching.tanks?.[idx];
      if (t) {
        const liqFlow = Math.max(10, t.outflowM3h - inputs.feedSolidsTph / 2.9);
        const cuKgH = liqFlow * t.cuDissolvedGl;
        const coKgH = liqFlow * t.coDissolvedGl;
        const freeAcid = Math.max(1.0, 28 * Math.pow(10, 1.1 - t.currentPh));
        return {
          code: t.id,
          titleFr: `Cuve Lixiviation — ${t.roleFr}`,
          titleEn: `Leach Tank — ${t.roleEn}`,
          categoryFr: 'U-100 · Cascade Lixiviation Agitée',
          categoryEn: 'U-100 · Serial Agitated Acid Leach',
          slurryFlowM3h: t.outflowM3h,
          liquidFlowM3h: liqFlow,
          solidsFlowTph: inputs.feedSolidsTph,
          solidsPct: inputs.feedSolidsDensityPct,
          cuConcLabel: `${t.cuDissolvedGl.toFixed(2)} g/L`,
          coConcLabel: `${t.coDissolvedGl.toFixed(3)} g/L`,
          cuConcPctBar: Math.min(100, t.stageCuExtractionPct),
          coConcPctBar: Math.min(100, t.stageCoExtractionPct),
          cuMassKgH: cuKgH,
          coMassKgH: coKgH,
          phLabel: `pH ${t.currentPh.toFixed(2)}`,
          freeAcidGl: freeAcid,
          residenceLabel: `${(t.volumeM3 / Math.max(50, t.outflowM3h)).toFixed(2)} h · ${t.temperatureC.toFixed(0)}°C`,
          balanceValid: true,
          balanceErrorPct: 0.2,
          inflowSummary: [
            { labelFr: idx === 0 ? 'Gâteau Filtré U-080' : `Cuve LT-10${idx}`, labelEn: idx === 0 ? 'U-080 Filter Cake' : `Tank LT-10${idx}`, value: `${t.inflowM3h.toFixed(1)} m³/h` },
            { labelFr: 'Dosage H₂SO₄', labelEn: 'H₂SO₄ Dosing', value: `${t.acidDosingKgH.toFixed(0)} kg/h` },
          ],
          outflowSummary: [
            { labelFr: idx === 3 ? 'Vers Bâche TK-101' : `Vers LT-10${idx + 2}`, labelEn: idx === 3 ? 'To Surge TK-101' : `To LT-10${idx + 2}`, value: `${t.outflowM3h.toFixed(1)} m³/h` },
            { labelFr: 'Réactif Trim / SMBS', labelEn: 'Trim / SMBS Reagent', value: `${t.precipitantDosingKgH.toFixed(0)} kg/h (${t.precipitantType})` },
          ],
          speciesRows: [
            { species: 'Cuivre Dissous', formula: 'Cu²⁺', inflow: `${((idx > 0 ? leaching.tanks[idx - 1].cuDissolvedGl : 0) * liqFlow).toFixed(0)} kg/h`, outflow: `${cuKgH.toFixed(0)} kg/h`, concentration: `${t.cuDissolvedGl.toFixed(2)} g/L`, note: `Ext. ${t.stageCuExtractionPct.toFixed(1)}%` },
            { species: 'Cobalt Dissous', formula: 'Co²⁺', inflow: `${((idx > 0 ? leaching.tanks[idx - 1].coDissolvedGl : 0) * liqFlow).toFixed(0)} kg/h`, outflow: `${coKgH.toFixed(0)} kg/h`, concentration: `${t.coDissolvedGl.toFixed(3)} g/L`, note: `Ext. ${t.stageCoExtractionPct.toFixed(1)}%` },
            { species: 'Acide Sulfurique', formula: 'H₂SO₄', inflow: `+${t.acidDosingKgH.toFixed(0)} kg/h`, outflow: `${(liqFlow * freeAcid).toFixed(0)} kg/h`, concentration: `${freeAcid.toFixed(1)} g/L`, note: `Consigne pH ${t.targetPhSetpoint.toFixed(2)}` },
            { species: 'Réducteur Co³⁺', formula: t.precipitantType, inflow: `${t.precipitantDosingKgH.toFixed(0)} kg/h`, outflow: 'Consommé', concentration: `${t.orpMv} mV`, note: t.agitatorRunning ? 'Agitateur ON' : 'Agitateur OFF' },
          ],
          faceplateAction: { labelFr: 'Ouvrir Section Lixiviation', labelEn: 'Open Leaching Section', onClick: openDock('leaching') },
        };
      }
    }

    // 3. NEUTRALIZATION TANKS (TK-201..204)
    if (target.kind === 'NEUT_TANK') {
      const idx = Math.max(0, Math.min(3, target.stageNumber - 1));
      const t = neutralizationSection.tanks?.[idx];
      if (t) {
        const liqFlow = Math.max(10, t.outflowM3h - neutralizationSection.inflowSolidsTph / 2.9);
        const cuKgH = (liqFlow * t.dissolvedCuPpm) / 1000;
        const coKgH = (liqFlow * t.dissolvedCoPpm) / 1000;
        const dryLime = t.limeDosingRateKgH ?? t.precipitantDosingKgH ?? 0;
        return {
          code: t.id,
          titleFr: `Cuve Neutralisation — ${t.roleFr || `Étage ${t.stageNumber}`}`,
          titleEn: `Neutralization Tank — Stage ${t.stageNumber}`,
          categoryFr: 'U-600 · Neutralisation & Précipitation',
          categoryEn: 'U-600 · Neutralization & Precipitation',
          slurryFlowM3h: t.outflowM3h,
          liquidFlowM3h: liqFlow,
          solidsFlowTph: neutralizationSection.inflowSolidsTph + (t.gypsumProducedTph || 0),
          solidsPct: kpis.tailingsSolidsPct,
          cuConcLabel: `${t.dissolvedCuPpm.toFixed(2)} ppm`,
          coConcLabel: `${t.dissolvedCoPpm.toFixed(2)} ppm`,
          cuConcPctBar: Math.min(100, (t.dissolvedCuPpm / Math.max(1, neutralizationSection.inflowCuGl * 1000)) * 100),
          coConcPctBar: Math.min(100, (t.dissolvedCoPpm / Math.max(1, neutralizationSection.inflowCoGl * 1000)) * 100),
          cuMassKgH: cuKgH,
          coMassKgH: coKgH,
          phLabel: `pH ${t.currentPh.toFixed(2)}`,
          freeAcidGl: t.freeAcidGl,
          residenceLabel: `${(t.volumeM3 / Math.max(20, t.outflowM3h)).toFixed(2)} h · ${t.controlMode}`,
          balanceValid: true,
          balanceErrorPct: 0.1,
          inflowSummary: [
            { labelFr: idx === 0 ? 'Sousverse CCD-07' : `Sortie TK-20${idx}`, labelEn: idx === 0 ? 'CCD-07 Underflow' : `TK-20${idx} Out`, value: `${t.inflowM3h.toFixed(1)} m³/h` },
            { labelFr: 'Lait de Chaux', labelEn: 'Lime Milk', value: `${dryLime.toFixed(0)} kg/h (${t.precipitantFlowM3h.toFixed(1)} m³/h)` },
          ],
          outflowSummary: [
            { labelFr: idx === 3 ? 'Rejet vers TSF' : `Vers TK-20${idx + 2}`, labelEn: idx === 3 ? 'Discharge to TSF' : `To TK-20${idx + 2}`, value: `${t.outflowM3h.toFixed(1)} m³/h` },
            { labelFr: 'Gypse Précipité', labelEn: 'Gypsum Formed', value: `${t.gypsumProducedTph.toFixed(2)} t/h CaSO₄·2H₂O` },
          ],
          speciesRows: [
            { species: 'Acide Libre', formula: 'H₂SO₄', inflow: `${neutralizationSection.speciesBalance.inflowAcidKgH.toFixed(1)} kg/h (train)`, outflow: `${(liqFlow * t.freeAcidGl).toFixed(2)} kg/h`, concentration: `${t.freeAcidGl.toFixed(3)} g/L`, note: `Gypse +${t.gypsumProducedTph.toFixed(2)} t/h` },
            { species: 'Cuivre Résiduel', formula: 'Cu²⁺ → Cu(OH)₂', inflow: `${neutralizationSection.speciesBalance.inflowCuKgH.toFixed(2)} kg/h`, outflow: `${cuKgH.toFixed(3)} kg/h`, concentration: `${t.dissolvedCuPpm.toFixed(2)} ppm`, note: `Précip. ${t.stageCuPrecipPct.toFixed(1)}%` },
            { species: 'Cobalt Résiduel', formula: 'Co²⁺ → Co(OH)₂', inflow: `${neutralizationSection.speciesBalance.inflowCoKgH.toFixed(2)} kg/h`, outflow: `${coKgH.toFixed(3)} kg/h`, concentration: `${t.dissolvedCoPpm.toFixed(2)} ppm`, note: `Précip. ${t.stageCoPrecipPct.toFixed(1)}%` },
            { species: 'Fer & Aluminium', formula: 'Fe³⁺ / Al³⁺', inflow: `${(neutralizationSection.speciesBalance.inflowFeKgH + neutralizationSection.speciesBalance.inflowAlKgH).toFixed(1)} kg/h`, outflow: `${(((t.dissolvedFePpm + t.dissolvedAlPpm) * liqFlow) / 1000).toFixed(2)} kg/h`, concentration: `Fe ${t.dissolvedFePpm.toFixed(1)} / Al ${t.dissolvedAlPpm.toFixed(1)} ppm`, note: `Précip. Fe ${t.stageFePrecipPct.toFixed(1)}%` },
          ],
          faceplateAction: { labelFr: 'Bilan Complet Neutralisation', labelEn: 'Full Neutralization Balance', onClick: () => setSelectedSection('neutralization') },
        };
      }
    }

    // 4. FEED TANK TK-101 or MINE/COMMINUTION (MINE-ROM / M-101)
    if (target.kind === 'FEED_TANK' || target.kind === 'COMMINUTION') {
      if (target.kind === 'COMMINUTION') {
        const isMine = target.id === 'MINE-ROM';
        const romCuKgH = flot.romSolidsTph * (flot.romGradeCuPct / 100) * 1000;
        const romCoKgH = flot.romSolidsTph * (flot.romGradeCoPct / 100) * 1000;
        return {
          code: isMine ? 'U-010' : 'U-020',
          titleFr: isMine ? 'Mine — Alimentation Minerai ROM' : 'Broyage & Hydrocyclone (M-101 / CY-101)',
          titleEn: isMine ? 'Mine — ROM Ore Feed' : 'Grinding & Cyclone (M-101 / CY-101)',
          categoryFr: isMine ? 'U-010 · Extraction Minière Tout-Venant' : 'U-020 · Comminution avant Flottation',
          categoryEn: isMine ? 'U-010 · Run-of-Mine Ore Extraction' : 'U-020 · Comminution prior to Flotation',
          slurryFlowM3h: flot.romSolidsTph * 1.65,
          liquidFlowM3h: flot.romSolidsTph * 1.3,
          solidsFlowTph: flot.romSolidsTph,
          solidsPct: 45,
          cuConcLabel: `Teneur ROM ${flot.romGradeCuPct.toFixed(2)}% Cu`,
          coConcLabel: `Teneur ROM ${flot.romGradeCoPct.toFixed(2)}% Co`,
          cuConcPctBar: Math.min(100, flot.romGradeCuPct * 25),
          coConcPctBar: Math.min(100, flot.romGradeCoPct * 120),
          cuMassKgH: romCuKgH,
          coMassKgH: romCoKgH,
          phLabel: 'Pulpe neutre pH 7.4',
          freeAcidGl: 0,
          residenceLabel: `P80 ${leaching.p80Microns} µm · ROM ${flot.romSolidsTph.toFixed(0)} t/h`,
          balanceValid: true,
          balanceErrorPct: 0.0,
          inflowSummary: [
            { labelFr: isMine ? 'Carreau Mine (Tout-Venant)' : 'Minerai Concassé U-010', labelEn: isMine ? 'Mine Pit ROM' : 'Crushed Ore U-010', value: `${flot.romSolidsTph.toFixed(1)} t/h` },
            { labelFr: 'Teneur Tête Cu / Co', labelEn: 'Head Grade Cu / Co', value: `${flot.romGradeCuPct.toFixed(2)}% Cu · ${flot.romGradeCoPct.toFixed(2)}% Co` },
          ],
          outflowSummary: [
            { labelFr: isMine ? 'Vers Broyage M-101' : 'Pulpe Broyée → U-050 Flott.', labelEn: isMine ? 'To Grinding M-101' : 'Ground Slurry → U-050 Flot.', value: `${flot.romSolidsTph.toFixed(1)} t/h (P80 ${leaching.p80Microns} µm)` },
            { labelFr: 'Cu / Co Contenu', labelEn: 'Contained Cu / Co', value: `${(romCuKgH / 1000).toFixed(2)} t/h Cu · ${romCoKgH.toFixed(0)} kg/h Co` },
          ],
          speciesRows: [
            { species: 'Minerai Sec Tout-Venant', formula: 'ROM', inflow: `${flot.romSolidsTph.toFixed(1)} t/h`, outflow: `${flot.romSolidsTph.toFixed(1)} t/h`, concentration: `P80 ${leaching.p80Microns} µm`, note: 'Vers Flottation U-050' },
            { species: 'Cuivre Contenu', formula: 'Cu Total', inflow: `${romCuKgH.toFixed(0)} kg/h`, outflow: `${romCuKgH.toFixed(0)} kg/h`, concentration: `${flot.romGradeCuPct.toFixed(2)}% Cu`, note: 'Avant concentration' },
            { species: 'Cobalt Contenu', formula: 'Co Total', inflow: `${romCoKgH.toFixed(0)} kg/h`, outflow: `${romCoKgH.toFixed(0)} kg/h`, concentration: `${flot.romGradeCoPct.toFixed(2)}% Co`, note: 'Avant concentration' },
          ],
          faceplateAction: {
            labelFr: 'Ouvrir Section Mine & Broyage',
            labelEn: 'Open Mine & Grinding Section',
            onClick: openDock('comminution'),
          },
        };
      }

      const cuKgH = feedLiqM3h * feedSection.feedCuGl;
      const coKgH = feedLiqM3h * feedSection.feedCoGl;
      return {
        code: target.id,
        titleFr: 'Bâche d’Alimentation CCD TK-101',
        titleEn: 'CCD Feed Surge Tank TK-101',
        categoryFr: 'U-100 · Lixiviation & Transfert CCD',
        categoryEn: 'U-100 · Leaching & CCD Surge',
        slurryFlowM3h: feedSection.feedFlowM3h,
        liquidFlowM3h: feedLiqM3h,
        solidsFlowTph: feedSection.feedSolidsTph,
        solidsPct: feedSection.feedSolidsDensityPct,
        cuConcLabel: `${feedSection.feedCuGl.toFixed(2)} g/L`,
        coConcLabel: `${feedSection.feedCoGl.toFixed(3)} g/L`,
        cuConcPctBar: 100,
        coConcPctBar: 100,
        cuMassKgH: cuKgH,
        coMassKgH: coKgH,
        phLabel: 'pH 1.94',
        freeAcidGl: feedSection.freeAcidGl,
        residenceLabel: `${(feedSection.tankVolumeM3 / Math.max(50, feedSection.feedFlowM3h)).toFixed(2)} h · Niv ${feedSection.tankLevelPct.toFixed(0)}%`,
        balanceValid: true,
        balanceErrorPct: 0.0,
        inflowSummary: [
          { labelFr: 'Sortie LT-104 (Concentré Lixivié)', labelEn: 'LT-104 Leach Discharge', value: `${feedSection.feedSolidsTph.toFixed(1)} t/h` },
          { labelFr: 'Acide H₂SO₄ + SMBS', labelEn: 'H₂SO₄ + SMBS', value: `${leaching.acidConsumptionKgH.toFixed(0)} + ${leaching.smbsDosingKgH.toFixed(0)} kg/h` },
        ],
        outflowSummary: [
          { labelFr: 'Pulpe vers CCD-01', labelEn: 'Slurry to CCD-01', value: `${feedSection.feedFlowM3h.toFixed(1)} m³/h (P-101)` },
          { labelFr: 'Phase Liquide Lixiviée', labelEn: 'Leached Liquor', value: `${feedLiqM3h.toFixed(1)} m³/h (${feedSection.feedSolidsDensityPct.toFixed(1)}% S)` },
        ],
        speciesRows: [
          { species: 'Cuivre en Solution', formula: 'Cu²⁺', inflow: `${leaching.oreGradeCuPct.toFixed(2)}% tête`, outflow: `${cuKgH.toFixed(1)} kg/h`, concentration: `${feedSection.feedCuGl.toFixed(2)} g/L`, note: `Ext. ${leaching.leachCuExtractionPct.toFixed(1)}%` },
          { species: 'Cobalt en Solution', formula: 'Co²⁺', inflow: `${leaching.oreGradeCoPct.toFixed(2)}% tête`, outflow: `${coKgH.toFixed(1)} kg/h`, concentration: `${feedSection.feedCoGl.toFixed(3)} g/L`, note: `Ext. ${leaching.leachCoExtractionPct.toFixed(1)}%` },
          { species: 'Acide Libre', formula: 'H₂SO₄', inflow: `${leaching.acidConsumptionKgH.toFixed(0)} kg/h`, outflow: `${(feedLiqM3h * feedSection.freeAcidGl).toFixed(0)} kg/h`, concentration: `${feedSection.freeAcidGl.toFixed(1)} g/L`, note: `${leaching.acidAdditionKgPerTonne} kg/t` },
          { species: 'Densité Pulpe', formula: 'SG Slurry', inflow: `${feedSection.feedSolidsTph.toFixed(0)} t/h`, outflow: `${feedSection.slurryDensitySg.toFixed(2)} t/m³`, concentration: `${feedSection.feedSolidsDensityPct.toFixed(1)}% S`, note: `Floc ${feedSection.primaryFlocculantDoseGpt} g/t` },
        ],
        faceplateAction: {
          labelFr: 'Faceplate TK-101',
          labelEn: 'TK-101 Faceplate',
          onClick: () => setSelectedSection('feed'),
        },
      };
    }

    // 5. U-300 SX (COPPER MAIN SX)
    if (target.kind === 'SX') {
      const cuInKgH = sx.plsInflowM3h * sx.plsCuGl;
      const cuTransKgH = sx.cuTransferredTph * 1000;
      const cuRafKgH = sx.raffinateFlowM3h * sx.raffinateCuGl;
      const coRafKgH = sx.raffinateFlowM3h * sx.raffinateCoGl;
      return {
        code: 'U-300 SX',
        titleFr: 'Extraction par Solvant Cuivre (E1 / E2 / W1 / S1 / S2)',
        titleEn: 'Copper Solvent Extraction (E1 / E2 / W1 / S1 / S2)',
        categoryFr: 'U-300 · Extraction Solvant LIX 984N',
        categoryEn: 'U-300 · LIX 984N Solvent Extraction',
        slurryFlowM3h: sx.plsInflowM3h,
        liquidFlowM3h: sx.plsInflowM3h,
        solidsFlowTph: 0,
        solidsPct: 0,
        cuConcLabel: `PLS ${sx.plsCuGl.toFixed(2)} → Raf ${sx.raffinateCuGl.toFixed(2)} g/L`,
        coConcLabel: `${sx.raffinateCoGl.toFixed(3)} g/L`,
        cuConcPctBar: sx.extractionEfficiencyPct,
        coConcPctBar: 100,
        cuMassKgH: cuTransKgH,
        coMassKgH: coRafKgH,
        phLabel: `Strip Acid ${(sx.strippingAcidGl ?? 182).toFixed(0)} g/L`,
        freeAcidGl: sx.raffinateAcidGl,
        residenceLabel: `Ext ${sx.extractionEfficiencyPct.toFixed(1)}% · Strip ${(sx.stripEfficiencyPct ?? 97.5).toFixed(1)}%`,
        balanceValid: true,
        balanceErrorPct: Math.abs(cuInKgH - (cuTransKgH + cuRafKgH)) / Math.max(1, cuInKgH) * 100,
        inflowSummary: [
          { labelFr: 'Bassin PLS (BP-PLS · P-701)', labelEn: 'PLS Pond (BP-PLS · P-701)', value: `${sx.plsInflowM3h.toFixed(1)} m³/h (${sx.plsCuGl.toFixed(2)} g/L Cu)` },
          { labelFr: 'Spent Électrolyte', labelEn: 'Spent Electrolyte', value: `${sx.advanceElectrolyteFlowM3h.toFixed(0)} m³/h (${sx.spentElectrolyteCuGl.toFixed(0)} g/L Cu)` },
        ],
        outflowSummary: [
          { labelFr: 'Électrolyte Riche → EW', labelEn: 'Advance Elec. → EW', value: `${sx.advanceElectrolyteFlowM3h.toFixed(0)} m³/h (${sx.advanceElectrolyteCuGl.toFixed(0)} g/L Cu)` },
          { labelFr: 'Raffinat (Recycl. + Bleed)', labelEn: 'Raffinate (Recycle + Bleed)', value: `${sx.raffinateFlowM3h.toFixed(1)} m³/h (${sx.raffinateBleedPct.toFixed(0)}% bleed)` },
        ],
        speciesRows: [
          { species: 'Cu²⁺ Extrait & Strippé', formula: 'CuR₂ (LIX984N)', inflow: `${cuInKgH.toFixed(0)} kg/h`, outflow: `${cuTransKgH.toFixed(0)} + ${cuRafKgH.toFixed(0)} kg/h`, concentration: `Org ${(sx.loadedOrganicCuGl ?? 9.4).toFixed(1)}→${(sx.barrenOrganicCuGl ?? 2.3).toFixed(1)} g/L`, note: `Ext ${sx.extractionEfficiencyPct.toFixed(1)}%` },
          { species: 'Co²⁺ (Non-extrait)', formula: 'CoSO₄ → BP-RAF', inflow: `${(sx.plsInflowM3h * sx.plsCoGl).toFixed(1)} kg/h`, outflow: `${coRafKgH.toFixed(1)} kg/h`, concentration: `${sx.raffinateCoGl.toFixed(3)} g/L`, note: `Bleed ${cobalt.bleedInflowM3h.toFixed(0)} m³/h` },
          { species: 'H₂SO₄ Régénéré', formula: '2 H⁺ libérés / Cu²⁺', inflow: `PLS ~4 g/L`, outflow: `${(sx.raffinateFlowM3h * sx.raffinateAcidGl).toFixed(0)} kg/h`, concentration: `${sx.raffinateAcidGl.toFixed(1)} g/L`, note: 'Recyclé vers lixiviation' },
        ],
        sxStages: copperStages,
        sxMetalUnit: 'Cu',
        faceplateAction: { labelFr: 'Panneau Multi-SX (Cu/Flot/Co)', labelEn: 'Open Multi-SX Section', onClick: openDock('sx') },
      };
    }

    // 5B. U-300F FLOTATION-SX
    if (target.kind === 'FLOT_SX') {
      const cuInKgH = flotSx.inflowM3h * flotSx.inflowCuGl;
      const cuTransKgH = flotSx.cuTransferredTph * 1000;
      const cuRafKgH = flotSx.raffinateFlowM3h * flotSx.raffinateCuGl;
      const coRafKgH = flotSx.raffinateFlowM3h * flotSx.raffinateCoGl;
      return {
        code: 'U-300F',
        titleFr: 'Extraction Solvant Concentré Flottation (Flash Leach + LIX)',
        titleEn: 'Flotation Concentrate Flash Leach & SX (U-300F)',
        categoryFr: 'U-300F · Circuit Haute Teneur Flottation-SX',
        categoryEn: 'U-300F · High-Grade Flotation-SX Circuit',
        slurryFlowM3h: flotSx.inflowM3h,
        liquidFlowM3h: flotSx.inflowM3h,
        solidsFlowTph: flotSx.concentrateFeedTph,
        solidsPct: 28,
        cuConcLabel: `Liqueur ${flotSx.inflowCuGl.toFixed(1)} → Raf ${flotSx.raffinateCuGl.toFixed(2)} g/L`,
        coConcLabel: `${flotSx.inflowCoGl.toFixed(2)} g/L Co`,
        cuConcPctBar: flotSx.extractionEfficiencyPct,
        coConcPctBar: 98,
        cuMassKgH: cuTransKgH,
        coMassKgH: coRafKgH,
        phLabel: `Strip ${flotSx.strippingAcidGl.toFixed(0)} g/L`,
        freeAcidGl: 7.5,
        residenceLabel: `Ext ${flotSx.extractionEfficiencyPct.toFixed(1)}% · Strip ${flotSx.stripEfficiencyPct.toFixed(1)}%`,
        balanceValid: true,
        balanceErrorPct: Math.abs(cuInKgH - (cuTransKgH + cuRafKgH)) / Math.max(1, cuInKgH) * 100,
        inflowSummary: [
          { labelFr: 'Conc. Finissage U-050 (Flash)', labelEn: 'U-050 Cleaner Flash Conc.', value: `${flotSx.concentrateFeedTph.toFixed(1)} t/h → ${flotSx.inflowM3h.toFixed(0)} m³/h` },
          { labelFr: 'Teneur Cu Liqueur Flash', labelEn: 'Flash Leach Cu Liquor', value: `${flotSx.inflowCuGl.toFixed(2)} g/L Cu · ${flotSx.inflowCoGl.toFixed(2)} g/L Co` },
        ],
        outflowSummary: [
          { labelFr: 'Électrolyte Riche → U-400 EW', labelEn: 'Advance Elec. → U-400 EW', value: `${flotSx.advanceElectrolyteFlowM3h.toFixed(0)} m³/h (${cuTransKgH.toFixed(0)} kg/h Cu)` },
          { labelFr: 'Raffinat Co-Chargé → BP-RAF', labelEn: 'Co-Bearing Raf → BP-RAF', value: `${flotSx.raffinateFlowM3h.toFixed(1)} m³/h (${coRafKgH.toFixed(1)} kg/h Co)` },
        ],
        speciesRows: [
          { species: 'Cu²⁺ Haute Teneur', formula: 'CuR₂ (LIX984N)', inflow: `${cuInKgH.toFixed(0)} kg/h`, outflow: `${cuTransKgH.toFixed(0)} + ${cuRafKgH.toFixed(0)} kg/h`, concentration: `Org ${flotSx.loadedOrganicCuGl.toFixed(1)}→${flotSx.barrenOrganicCuGl.toFixed(1)} g/L`, note: `Part EW ${chain.flotationSxShareOfCuCathodePct.toFixed(1)}%` },
          { species: 'Co²⁺ Transféré BP-RAF', formula: 'CoSO₄', inflow: `${(flotSx.inflowM3h * flotSx.inflowCoGl).toFixed(1)} kg/h`, outflow: `${coRafKgH.toFixed(1)} kg/h`, concentration: `${flotSx.raffinateCoGl.toFixed(2)} g/L Co`, note: 'Vers circuit Co' },
        ],
        sxStages: flotSx.stages,
        sxMetalUnit: 'Cu',
        faceplateAction: { labelFr: 'Régler U-300F Flotation-SX', labelEn: 'Configure U-300F Flotation-SX', onClick: openDock('sx') },
      };
    }

    // 5C. U-510 COBALT SX (CYANEX 272)
    if (target.kind === 'CO_SX') {
      const coInKgH = cobaltSx.inflowM3h * cobaltSx.inflowCoGl;
      const coOutKgH = cobaltSx.coTransferredKgH;
      const coRafKgH = cobaltSx.raffinateFlowM3h * cobaltSx.raffinateCoGl;
      return {
        code: 'U-510 Co-SX',
        titleFr: 'Extraction Solvant Cobalt — Cyanex 272 (Co-E1/2, W1, S1/2)',
        titleEn: 'Cobalt Solvent Extraction — Cyanex 272 (Co-E1/2, W1, S1/2)',
        categoryFr: 'U-510 · Concentration & Purification Cobalt',
        categoryEn: 'U-510 · Cobalt Concentration & Purification',
        slurryFlowM3h: cobaltSx.inflowM3h,
        liquidFlowM3h: cobaltSx.stripLiquorFlowM3h,
        solidsFlowTph: 0,
        solidsPct: 0,
        cuConcLabel: `Impuretés Cu < 5 ppm`,
        coConcLabel: `${cobaltSx.inflowCoGl.toFixed(2)} → ${cobaltSx.stripLiquorCoGl.toFixed(1)} g/L Co`,
        cuConcPctBar: 99,
        coConcPctBar: cobaltSx.coExtractionEfficiencyPct,
        cuMassKgH: 0,
        coMassKgH: coOutKgH,
        phLabel: `pH ${cobaltSx.operatingPh.toFixed(2)} (Cyanex)`,
        freeAcidGl: cobaltSx.strippingAcidGl,
        residenceLabel: `Ext ${cobaltSx.coExtractionEfficiencyPct.toFixed(1)}% · Strip ${cobaltSx.coStripEfficiencyPct.toFixed(1)}%`,
        balanceValid: true,
        balanceErrorPct: Math.abs(coInKgH - (coOutKgH + coRafKgH)) / Math.max(1, coInKgH) * 100,
        inflowSummary: [
          { labelFr: 'Liqueur Épurée U-450 Fe/Mn', labelEn: 'Purified U-450 Liquor', value: `${cobaltSx.inflowM3h.toFixed(1)} m³/h (${cobaltSx.inflowCoGl.toFixed(2)} g/L Co)` },
          { labelFr: 'Solvant Cyanex 272', labelEn: 'Cyanex 272 Organic', value: `${cobaltSx.extractantVolPct.toFixed(0)}% vol · O/A ${cobaltSx.oaRatio.toFixed(2)}` },
        ],
        outflowSummary: [
          { labelFr: 'Liqueur Strip Co → U-500', labelEn: 'Co Strip Liquor → U-500', value: `${cobaltSx.stripLiquorFlowM3h.toFixed(1)} m³/h (${cobaltSx.stripLiquorCoGl.toFixed(1)} g/L Co)` },
          { labelFr: 'Raffinat Co-SX', labelEn: 'Co-SX Raffinate', value: `${cobaltSx.raffinateFlowM3h.toFixed(1)} m³/h (${(cobaltSx.raffinateCoGl * 1000).toFixed(0)} ppm Co)` },
        ],
        speciesRows: [
          { species: 'Cobalt Concentré', formula: 'CoA₂ (Cyanex 272)', inflow: `${coInKgH.toFixed(1)} kg/h`, outflow: `${coOutKgH.toFixed(1)} kg/h`, concentration: `${cobaltSx.stripLiquorCoGl.toFixed(1)} g/L Co`, note: `Facteur ${(cobaltSx.stripLiquorCoGl / Math.max(0.1, cobaltSx.inflowCoGl)).toFixed(1)}×` },
          { species: 'Cobalt Raffinat', formula: 'Co²⁺ résiduel', inflow: `${coInKgH.toFixed(1)} kg/h`, outflow: `${coRafKgH.toFixed(2)} kg/h`, concentration: `${(cobaltSx.raffinateCoGl * 1000).toFixed(0)} ppm`, note: `Fermeture ${chain.coMassBalanceClosurePct.toFixed(1)}%` },
          { species: 'Acide Stripping S1/S2', formula: 'H₂SO₄', inflow: `${cobaltSx.strippingAcidGl.toFixed(0)} g/L`, outflow: `O/A ${cobaltSx.stripOaRatio.toFixed(2)}`, concentration: `Strip ${cobaltSx.coStripEfficiencyPct.toFixed(1)}%`, note: `Org ${cobaltSx.loadedOrganicCoGl.toFixed(1)}→${cobaltSx.barrenOrganicCoGl.toFixed(1)} g/L` },
        ],
        sxStages: cobaltSx.stages,
        sxMetalUnit: 'Co',
        faceplateAction: { labelFr: 'Régler U-510 Co-SX (Cyanex 272)', labelEn: 'Configure U-510 Co-SX', onClick: openDock('sx') },
      };
    }

    // 6. U-400 EW
    if (target.kind === 'EW') {
      const cuInKgH = sx.advanceElectrolyteFlowM3h * sx.advanceElectrolyteCuGl;
      const cuOutKgH = sx.advanceElectrolyteFlowM3h * sx.spentElectrolyteCuGl;
      const cuPlatedKgH = ew.cathodeCuProductionTph * 1000;
      return {
        code: 'U-400 EW',
        titleFr: 'Salle d’Électrolyse Cuivre (TR-401 & Cellules)',
        titleEn: 'Copper Electrowinning Cellhouse',
        categoryFr: 'U-400 · Électrodéposition Cathodes LME',
        categoryEn: 'U-400 · LME Grade A Electrowinning',
        slurryFlowM3h: sx.advanceElectrolyteFlowM3h,
        liquidFlowM3h: sx.advanceElectrolyteFlowM3h,
        solidsFlowTph: ew.cathodeCuProductionTph,
        solidsPct: 100,
        cuConcLabel: `${sx.advanceElectrolyteCuGl.toFixed(0)} → ${sx.spentElectrolyteCuGl.toFixed(0)} g/L`,
        coConcLabel: 'Trace (<0.1 g/L)',
        cuConcPctBar: ew.currentEfficiencyPct,
        coConcPctBar: 2,
        cuMassKgH: cuPlatedKgH,
        coMassKgH: 0,
        phLabel: `${ew.cellVoltageV.toFixed(2)} V / cell`,
        freeAcidGl: 185,
        residenceLabel: `${ew.activeCellsCount} cellules · ${ew.currentDensityAm2} A/m²`,
        balanceValid: true,
        balanceErrorPct: 0.1,
        inflowSummary: [
          { labelFr: 'Électrolyte Riche (SX)', labelEn: 'Advance Electrolyte', value: `${sx.advanceElectrolyteFlowM3h.toFixed(0)} m³/h @ ${sx.advanceElectrolyteCuGl.toFixed(0)} g/L` },
          { labelFr: 'Puissance DC', labelEn: 'DC Rectifier Power', value: `${ew.rectifierPowerMw.toFixed(2)} MW (${ew.rectifierRunning ? 'ON' : 'OFF'})` },
        ],
        outflowSummary: [
          { labelFr: 'Cathodes Cuivre LME', labelEn: 'Cu Cathode Output', value: `${ew.cathodeCuProductionTpd.toFixed(1)} t/j (${cuPlatedKgH.toFixed(0)} kg/h)` },
          { labelFr: 'Électrolyte Pauvre → SX', labelEn: 'Spent Elec. → SX', value: `${sx.advanceElectrolyteFlowM3h.toFixed(0)} m³/h @ ${sx.spentElectrolyteCuGl.toFixed(0)} g/L` },
        ],
        speciesRows: [
          { species: 'Cuivre Électrodéposé', formula: 'Cu²⁺ + 2e⁻ → Cu⁰', inflow: `${cuInKgH.toFixed(0)} kg/h`, outflow: `${cuPlatedKgH.toFixed(0)} kg/h Cu⁰ + ${cuOutKgH.toFixed(0)} kg/h`, concentration: `${ew.cathodePurityPct.toFixed(3)}% Cu`, note: `Eff. courant ${ew.currentEfficiencyPct.toFixed(1)}%` },
          { species: 'Acide Généré à l’Anode', formula: 'H₂O → ½O₂ + 2H⁺', inflow: `~160 g/L`, outflow: `+${(cuPlatedKgH * 1.54).toFixed(0)} kg/h H₂SO₄`, concentration: '185 g/L H₂SO₄', note: `${ew.specificEnergyKwhPerKg.toFixed(2)} kWh/kg` },
        ],
        faceplateAction: { labelFr: 'Panneau Électrolyse EW', labelEn: 'Open EW Section', onClick: openDock('ew') },
      };
    }

    // 6b. U-450 IRON & MANGANESE REMOVAL (DÉFERRAGE & DÉMANGANÉSAGE)
    if (target.kind === 'IRON_MN') {
      const feInKgH = ironMn.inflowM3h * ironMn.inflowFeGl;
      const feOutKgH = (ironMn.purifiedOutflowM3h * ironMn.outletFePpm) / 1000;
      const mnInKgH = ironMn.inflowM3h * ironMn.inflowMnGl;
      const mnOutKgH = (ironMn.purifiedOutflowM3h * ironMn.outletMnPpm) / 1000;
      const coInKgH = ironMn.inflowM3h * ironMn.inflowCoGl;
      const coOutKgH = ironMn.purifiedOutflowM3h * ironMn.purifiedCoGl;
      return {
        code: 'U-450',
        titleFr: 'Déferrage & Démanganésage (TK-451..454 / CL-451..452)',
        titleEn: 'Iron & Manganese Removal (TK-451..454 / CL-451..452)',
        categoryFr: 'U-450 · Purification Primaire BP-RAF → Cobalt',
        categoryEn: 'U-450 · Primary Impurity Removal BP-RAF → Cobalt',
        slurryFlowM3h: ironMn.inflowM3h,
        liquidFlowM3h: ironMn.purifiedOutflowM3h,
        solidsFlowTph: ironMn.feMnSludgeTpd / 24,
        solidsPct: 35,
        cuConcLabel: `${(ironMn.inflowCuGl * 1000).toFixed(0)} → ${ironMn.outletCuPpm.toFixed(0)} ppm`,
        coConcLabel: `${ironMn.inflowCoGl.toFixed(2)} → ${ironMn.purifiedCoGl.toFixed(2)} g/L`,
        cuConcPctBar: ironMn.feRemovalPct,
        coConcPctBar: 100 - ironMn.coCoPrecipitationLossPct,
        cuMassKgH: ironMn.inflowM3h * ironMn.inflowCuGl,
        coMassKgH: coOutKgH,
        phLabel: `Fe pH ${ironMn.deironingCurrentPh.toFixed(2)} · Mn pH ${ironMn.demanganizationCurrentPh.toFixed(2)}`,
        freeAcidGl: 0.12,
        residenceLabel: `Boues Fe/Mn ${ironMn.feMnSludgeTpd.toFixed(1)} t/j · Perte Co ${ironMn.coCoPrecipitationLossPct.toFixed(2)}%`,
        balanceValid: ironMn.status !== 'ALARM',
        balanceErrorPct: 0.2,
        inflowSummary: [
          { labelFr: 'Bassin Raffinat (BP-RAF · P-702)', labelEn: 'Raffinate Pond (BP-RAF · P-702)', value: `${ironMn.inflowM3h.toFixed(1)} m³/h (Fe ${ironMn.inflowFeGl.toFixed(2)} · Mn ${ironMn.inflowMnGl.toFixed(2)} g/L)` },
          { labelFr: 'Réactifs CaCO₃ / SO₂-Air / Chaux', labelEn: 'CaCO₃ / SO₂-Air / Lime Dosing', value: `${ironMn.limestoneDosingKgH.toFixed(0)} + ${ironMn.so2AirDosingKgH.toFixed(0)} + ${ironMn.limeDosingKgH.toFixed(0)} kg/h` },
        ],
        outflowSummary: [
          { labelFr: 'Liqueur Épurée → U-500 Cobalt', labelEn: 'Purified Liquor → U-500 Cobalt', value: `${ironMn.purifiedOutflowM3h.toFixed(1)} m³/h (Fe ${ironMn.outletFePpm.toFixed(0)} · Mn ${ironMn.outletMnPpm.toFixed(0)} ppm)` },
          { labelFr: 'Boues Fe(OH)₃ / MnO₂', labelEn: 'Fe(OH)₃ / MnO₂ Sludge', value: `${ironMn.feMnSludgeTpd.toFixed(1)} t/j sec` },
        ],
        speciesRows: [
          { species: 'Fer (Fe²⁺ → Fe(OH)₃)', formula: 'CaCO₃ + Air/O₂', inflow: `${feInKgH.toFixed(1)} kg/h`, outflow: `${feOutKgH.toFixed(2)} kg/h`, concentration: `${ironMn.outletFePpm.toFixed(1)} ppm Fe`, note: `Élim. ${ironMn.feRemovalPct.toFixed(1)}% (CL-451)` },
          { species: 'Manganèse (Mn²⁺ → MnO₂)', formula: 'SO₂/Air + Ca(OH)₂', inflow: `${mnInKgH.toFixed(1)} kg/h`, outflow: `${mnOutKgH.toFixed(2)} kg/h`, concentration: `${ironMn.outletMnPpm.toFixed(1)} ppm Mn`, note: `Élim. ${ironMn.mnRemovalPct.toFixed(1)}% (CL-452)` },
          { species: 'Cobalt Transféré (Co²⁺)', formula: 'CoSO₄(aq)', inflow: `${coInKgH.toFixed(1)} kg/h`, outflow: `${coOutKgH.toFixed(1)} kg/h`, concentration: `${ironMn.purifiedCoGl.toFixed(2)} g/L Co`, note: `Co-précip. -${ironMn.coCoPrecipitationLossPct.toFixed(2)}%` },
          { species: 'Aluminium & Cu Résiduel', formula: 'Al(OH)₃ / Cu', inflow: `${ironMn.inflowAlGl.toFixed(2)} g/L Al`, outflow: `${ironMn.outletCuPpm.toFixed(1)} ppm Cu`, concentration: `Air ${ironMn.airSpargingNm3h.toFixed(0)} Nm³/h`, note: `Mode ${ironMn.controlMode}` },
        ],
        faceplateAction: { labelFr: 'Panneau Déferrage / Démang. (U-450)', labelEn: 'Open Fe/Mn Removal (U-450)', onClick: openDock('ironMnRemoval') },
      };
    }

    // 7. U-500 COBALT
    if (target.kind === 'COBALT') {
      const feedFlow = cobaltSx.enabled ? cobaltSx.stripLiquorFlowM3h : cobalt.bleedInflowM3h;
      const feedCoGl = cobaltSx.enabled ? cobaltSx.stripLiquorCoGl : cobalt.inflowCoGl;
      const coInKgH = feedFlow * feedCoGl;
      const coProdKgH = cobalt.coMetalProductionTph * 1000;
      const coBarrenKgH = (cobalt.barrenLiquorFlowM3h * cobalt.barrenCoPpm) / 1000;
      return {
        code: 'U-500 Co',
        titleFr: 'Purification & Précipitation Cobalt Co(OH)₂',
        titleEn: 'Cobalt Purification & Co(OH)₂ Circuit',
        categoryFr: 'U-500 · Hydrométallurgie Cobalt',
        categoryEn: 'U-500 · Cobalt Recovery',
        slurryFlowM3h: feedFlow,
        liquidFlowM3h: feedFlow,
        solidsFlowTph: cobalt.coHydroxideCakeTpd / 24,
        solidsPct: 100 - cobalt.cobaltCakeMoisturePct,
        cuConcLabel: `${cobalt.inflowCuGl.toFixed(2)} g/L → <5 ppm`,
        coConcLabel: `${feedCoGl.toFixed(2)} g/L → ${cobalt.barrenCoPpm.toFixed(1)} ppm`,
        cuConcPctBar: cobalt.impurityCopperRemovedPct,
        coConcPctBar: cobalt.coPrecipitationYieldPct,
        cuMassKgH: feedFlow * cobalt.inflowCuGl,
        coMassKgH: coProdKgH,
        phLabel: `Purif ${cobalt.impurityRemovalPh.toFixed(1)} → Co ${cobalt.coPrecipitationPh.toFixed(2)}`,
        freeAcidGl: 0.05,
        residenceLabel: `Fermeture ${chain.coMassBalanceClosurePct.toFixed(1)}% · Rdt ${cobalt.coPrecipitationYieldPct.toFixed(1)}%`,
        balanceValid: true,
        balanceErrorPct: Number(Math.abs(100 - chain.coMassBalanceClosurePct).toFixed(2)),
        inflowSummary: [
          {
            labelFr: cobaltSx.enabled ? 'Liqueur Strip U-510 Co-SX' : 'Sortie Déferrage / Démang. (U-450)',
            labelEn: cobaltSx.enabled ? 'U-510 Co-SX Strip Liquor' : 'From Fe/Mn Removal (U-450)',
            value: `${feedFlow.toFixed(1)} m³/h (${feedCoGl.toFixed(2)} g/L Co)`,
          },
          { labelFr: `Réactif ${cobalt.reagentType}`, labelEn: `Reagent ${cobalt.reagentType}`, value: `${cobalt.reagentConsumptionKgH.toFixed(0)} kg/h` },
        ],
        outflowSummary: [
          { labelFr: 'Gâteau Co(OH)₂ Sec', labelEn: 'Dry Co(OH)₂ Cake', value: `${cobalt.coHydroxideCakeTpd.toFixed(1)} t/j (${coProdKgH.toFixed(1)} kg/h Co)` },
          { labelFr: 'Liqueur Barren', labelEn: 'Barren Liquor', value: `${cobalt.barrenLiquorFlowM3h.toFixed(1)} m³/h (${cobalt.barrenCoPpm.toFixed(1)} ppm Co)` },
        ],
        speciesRows: [
          { species: 'Cobalt Précipité', formula: 'Co²⁺ → Co(OH)₂', inflow: `${coInKgH.toFixed(1)} kg/h`, outflow: `${coProdKgH.toFixed(1)} kg/h Co⁰`, concentration: `${cobalt.cobaltCakeCoPct.toFixed(1)}% Co cake`, note: `Rdt ${cobalt.coPrecipitationYieldPct.toFixed(1)}%` },
          { species: 'Impuretés Résiduelles (Cu/Fe/Mn)', formula: 'Étape 510', inflow: `Fe ${ironMn.outletFePpm.toFixed(0)} · Mn ${ironMn.outletMnPpm.toFixed(0)} ppm`, outflow: 'Éliminé', concentration: `pH ${cobalt.impurityRemovalPh.toFixed(2)}`, note: `Élim. ${cobalt.impurityCopperRemovedPct.toFixed(1)}%` },
          { species: 'Co Résiduel Barren', formula: 'Co²⁺', inflow: `${coInKgH.toFixed(1)} kg/h`, outflow: `${coBarrenKgH.toFixed(2)} kg/h`, concentration: `${cobalt.barrenCoPpm.toFixed(1)} ppm Co`, note: `Fermeture ${chain.coMassBalanceClosurePct.toFixed(1)}%` },
        ],
        faceplateAction: { labelFr: 'Panneau Circuit Cobalt', labelEn: 'Open Cobalt Section', onClick: openDock('cobalt') },
      };
    }

    // 8. WASH WATER OR TSF
    if (target.kind === 'WASH_WATER') {
      const wash = inputs.washWaterFlowM3h;
      return {
        code: 'WASH-H₂O',
        titleFr: 'Eau de Lavage CCD-07',
        titleEn: 'CCD-07 Wash Water Feed',
        categoryFr: 'U-200 · Lavage Contre-Courant',
        categoryEn: 'U-200 · Wash Solution',
        slurryFlowM3h: wash,
        liquidFlowM3h: wash,
        solidsFlowTph: 0,
        solidsPct: 0,
        cuConcLabel: `${inputs.washWaterCuGl.toFixed(3)} g/L`,
        coConcLabel: `${inputs.washWaterCoGl.toFixed(3)} g/L`,
        cuConcPctBar: 2,
        coConcPctBar: 2,
        cuMassKgH: wash * inputs.washWaterCuGl,
        coMassKgH: wash * inputs.washWaterCoGl,
        phLabel: 'pH 6.80',
        freeAcidGl: 0,
        balanceValid: true,
        balanceErrorPct: 0,
        inflowSummary: [{ labelFr: 'Eau Fraîche / Procédé', labelEn: 'Process Water', value: `${wash.toFixed(1)} m³/h` }],
        outflowSummary: [{ labelFr: 'Vers Étage CCD-07', labelEn: 'To Stage CCD-07', value: `Ratio W/Lu = ${kpis.washRatio.toFixed(2)}` }],
        speciesRows: [
          { species: 'Eau / Liquide', formula: 'H₂O', inflow: `${wash.toFixed(1)} m³/h`, outflow: `${wash.toFixed(1)} m³/h`, concentration: `W/T = ${(kpis.specificWashRatioM3PerTonne ?? 0).toFixed(2)} m³/t`, note: state.masterAutoRatioEnabled ? 'Mode AUTO' : 'Mode MANUEL' },
          { species: 'Cu²⁺ / Co²⁺ Trace', formula: 'Cu / Co', inflow: `${(wash * inputs.washWaterCuGl).toFixed(2)} kg/h`, outflow: `${(wash * inputs.washWaterCoGl).toFixed(2)} kg/h Co`, concentration: `${inputs.washWaterCuGl.toFixed(2)} / ${inputs.washWaterCoGl.toFixed(2)} g/L`, note: 'Solution pauvre' },
        ],
        faceplateAction: { labelFr: 'Régler Ratio Lavage', labelEn: 'Wash Ratio Controls', onClick: () => setSelectedSection('washRatio') },
      };
    }

    if (target.kind === 'TSF') {
      const sb = neutralizationSection.speciesBalance;
      const disch = neutralizationSection.tailingsDischargeM3h;
      return {
        code: 'TSF',
        titleFr: 'Parc à Stériles Neutralisés (TSF)',
        titleEn: 'Neutralized Tailings Storage Facility (TSF)',
        categoryFr: 'U-600 · Rejet Final Conforme',
        categoryEn: 'U-600 · Final Environmental Discharge',
        slurryFlowM3h: disch,
        liquidFlowM3h: Math.max(10, disch - sb.totalTailingsSolidsTph / 2.9),
        solidsFlowTph: sb.totalTailingsSolidsTph,
        solidsPct: kpis.tailingsSolidsPct,
        cuConcLabel: `${sb.effluentCuPpm.toFixed(2)} ppm`,
        coConcLabel: `${sb.effluentCoPpm.toFixed(2)} ppm`,
        cuConcPctBar: Math.min(100, (sb.effluentCuPpm / 0.5) * 100),
        coConcPctBar: Math.min(100, (sb.effluentCoPpm / 1.0) * 100),
        cuMassKgH: sb.outflowCuKgH,
        coMassKgH: sb.outflowCoKgH,
        phLabel: `pH ${neutralizationSection.currentPh.toFixed(2)}`,
        freeAcidGl: neutralizationSection.tanks?.[3]?.freeAcidGl ?? 0,
        balanceValid: sb.environmentalCompliance.allCompliant,
        balanceErrorPct: 0,
        inflowSummary: [
          { labelFr: 'Sortie TK-204', labelEn: 'TK-204 Discharge', value: `${disch.toFixed(1)} m³/h` },
          { labelFr: 'Solides + Gypse + M(OH)x', labelEn: 'Solids + Precipitates', value: `${sb.totalTailingsSolidsTph.toFixed(2)} t/h` },
        ],
        outflowSummary: [
          { labelFr: 'Conformité Environnementale', labelEn: 'TSF Compliance', value: `${sb.environmentalCompliance.complianceScorePct}% (${sb.environmentalCompliance.allCompliant ? 'OK' : 'HORS SPEC'})` },
        ],
        speciesRows: [
          { species: 'Cu²⁺ Effluent', formula: 'Spec < 0.50 ppm', inflow: `${sb.inflowCuKgH.toFixed(2)} kg/h`, outflow: `${sb.outflowCuKgH.toFixed(4)} kg/h`, concentration: `${sb.effluentCuPpm.toFixed(2)} ppm`, note: `Précip. ${sb.cuPrecipitationPct.toFixed(1)}%` },
          { species: 'Co²⁺ Effluent', formula: 'Spec < 1.00 ppm', inflow: `${sb.inflowCoKgH.toFixed(2)} kg/h`, outflow: `${sb.outflowCoKgH.toFixed(4)} kg/h`, concentration: `${sb.effluentCoPpm.toFixed(2)} ppm`, note: `Précip. ${sb.coPrecipitationPct.toFixed(1)}%` },
          { species: 'Fe³⁺ / Al³⁺', formula: 'Fe < 3.5 ppm', inflow: `${(sb.inflowFeKgH + sb.inflowAlKgH).toFixed(1)} kg/h`, outflow: `${sb.effluentFePpm.toFixed(2)} ppm Fe`, concentration: `Al ${sb.effluentAlPpm.toFixed(2)} ppm`, note: 'Hydroxydes insolubles' },
          { species: 'Gypse + Chaux', formula: 'CaSO₄·2H₂O', inflow: `${sb.totalDryLimeKgH.toFixed(0)} kg/h Ca(OH)₂`, outflow: `${sb.gypsumPrecipitatedTph.toFixed(2)} t/h gypse`, concentration: `${sb.acidNeutralizationPct.toFixed(1)}% neut.`, note: `+${sb.metalHydroxidesTph.toFixed(2)} t/h M(OH)x` },
        ],
        faceplateAction: { labelFr: 'Bilan Neutralisation', labelEn: 'Neutralization Balance', onClick: () => setSelectedSection('neutralization') },
      };
    }

    // 8b. SOLUTION POND (BP-PLS, BP-RAF, BP-ORS, BP-EAU)
    if (target.kind === 'SOLUTION_POND') {
      const pond = (pondsState.ponds ?? defaultFp.solutionPonds.ponds).find(p => p.id === target.id)
        ?? defaultFp.solutionPonds.ponds[0];
      const cuInKgH = pond.inflowM3h * pond.cuGl;
      const coInKgH = pond.inflowM3h * pond.coGl;
      return {
        code: pond.id,
        titleFr: pond.nameFr,
        titleEn: pond.nameEn,
        categoryFr: 'U-700 · Bassin de Solution Géomembrane HDPE',
        categoryEn: 'U-700 · HDPE-Lined Solution Pond',
        slurryFlowM3h: pond.inflowM3h,
        liquidFlowM3h: pond.inflowM3h,
        solidsFlowTph: 0,
        solidsPct: 0,
        cuConcLabel: pond.cuGl < 0.05 ? `${(pond.cuGl * 1000).toFixed(2)} ppm` : `${pond.cuGl.toFixed(2)} g/L`,
        coConcLabel: pond.coGl < 0.05 ? `${(pond.coGl * 1000).toFixed(2)} ppm` : `${pond.coGl.toFixed(3)} g/L`,
        cuConcPctBar: Math.min(100, (pond.cuGl / Math.max(1, inputs.feedCuGl)) * 100),
        coConcPctBar: Math.min(100, (pond.coGl / Math.max(0.5, inputs.feedCoGl)) * 100),
        cuMassKgH: cuInKgH,
        coMassKgH: coInKgH,
        phLabel: `pH ${pond.ph.toFixed(2)}`,
        freeAcidGl: pond.freeAcidGl,
        residenceLabel: `Niv. ${pond.levelPct.toFixed(1)}% (${pond.volumeM3.toLocaleString()}/${pond.capacityM3.toLocaleString()} m³)`,
        balanceValid: pond.status !== 'ALARM',
        balanceErrorPct: Number((Math.abs(pond.inflowM3h - pond.outflowM3h) / Math.max(1, pond.inflowM3h) * 100).toFixed(2)),
        inflowSummary: [
          { labelFr: 'Débit Entrant Bassin', labelEn: 'Pond Inflow', value: `${pond.inflowM3h.toFixed(1)} m³/h` },
          { labelFr: 'Volume Stocké', labelEn: 'Stored Inventory', value: `${pond.volumeM3.toLocaleString()} m³ (${pond.levelPct.toFixed(1)}%)` },
        ],
        outflowSummary: [
          { labelFr: 'Soutirage Pompe', labelEn: 'Pumped Outflow', value: `${pond.outflowM3h.toFixed(1)} m³/h` },
          { labelFr: 'Salinité TDS', labelEn: 'Total Dissolved Solids', value: `${pond.tdsPpm.toLocaleString()} ppm` },
        ],
        speciesRows: [
          { species: 'Cuivre Dissous', formula: 'Cu²⁺', inflow: `${cuInKgH.toFixed(2)} kg/h`, outflow: `${(pond.outflowM3h * pond.cuGl).toFixed(2)} kg/h`, concentration: pond.cuGl < 0.05 ? `${(pond.cuGl * 1000).toFixed(2)} ppm` : `${pond.cuGl.toFixed(2)} g/L`, note: pond.id },
          { species: 'Cobalt Dissous', formula: 'Co²⁺', inflow: `${coInKgH.toFixed(2)} kg/h`, outflow: `${(pond.outflowM3h * pond.coGl).toFixed(2)} kg/h`, concentration: pond.coGl < 0.05 ? `${(pond.coGl * 1000).toFixed(2)} ppm` : `${pond.coGl.toFixed(3)} g/L`, note: `pH ${pond.ph.toFixed(2)}` },
          { species: 'Acide Libre / TDS', formula: 'H₂SO₄ / TDS', inflow: `${pond.freeAcidGl.toFixed(1)} g/L acide`, outflow: `${pond.tdsPpm.toLocaleString()} ppm`, concentration: `${pond.levelPct.toFixed(1)}% vol.`, note: `${pond.capacityM3.toLocaleString()} m³ cap.` },
        ],
        faceplateAction: { labelFr: 'Régler Bassins & WTP', labelEn: 'Configure Ponds & WTP', onClick: openDock('waterTreatment') },
      };
    }

    // 8c. WATER TREATMENT PLANT (U-700 WTP)
    if (target.kind === 'WTP') {
      const cuInKgH = (wtp.totalWtpInflowM3h * (wtp.treatedCuPpm * 28)) / 1000;
      const cuOutKgH = (wtp.treatedPermeateFlowM3h * wtp.treatedCuPpm) / 1000;
      return {
        code: 'U-700',
        titleFr: 'Usine de Traitement des Eaux (CL-701 / FT-701 / RO-701)',
        titleEn: 'Water Treatment Plant (CL-701 / FT-701 / RO-701)',
        categoryFr: 'U-700 · Traitement & Recyclage Eau',
        categoryEn: 'U-700 · Water Polishing & RO Reclaim',
        slurryFlowM3h: wtp.totalWtpInflowM3h,
        liquidFlowM3h: wtp.treatedPermeateFlowM3h,
        solidsFlowTph: 0,
        solidsPct: 0,
        cuConcLabel: `${wtp.treatedCuPpm.toFixed(3)} ppm`,
        coConcLabel: `${wtp.treatedCoPpm.toFixed(3)} ppm`,
        cuConcPctBar: Math.min(100, (wtp.treatedCuPpm / 0.5) * 100),
        coConcPctBar: Math.min(100, (wtp.treatedCoPpm / 1.0) * 100),
        cuMassKgH: cuOutKgH,
        coMassKgH: (wtp.treatedPermeateFlowM3h * wtp.treatedCoPpm) / 1000,
        phLabel: `pH ${wtp.treatedPh.toFixed(2)}`,
        freeAcidGl: 0,
        residenceLabel: `RO ${wtp.roRecoveryPct.toFixed(0)}% · ${wtp.filterTurbidityNtu.toFixed(2)} NTU`,
        balanceValid: wtp.dischargeCompliant,
        balanceErrorPct: Number((Math.abs(wtp.totalWtpInflowM3h - (wtp.treatedPermeateFlowM3h + wtp.roBrineRejectFlowM3h + wtp.clarifierSludgeBleedM3h)) / Math.max(1, wtp.totalWtpInflowM3h) * 100).toFixed(2)),
        inflowSummary: [
          { labelFr: 'Décantat TSF', labelEn: 'TSF Decant Return', value: `${wtp.tsfDecantReclaimFlowM3h.toFixed(1)} m³/h` },
          { labelFr: 'Barren Co + Orage', labelEn: 'Co Barren + Storm', value: `${(wtp.cobaltBarrenInflowM3h + wtp.stormPondInflowM3h).toFixed(1)} m³/h` },
        ],
        outflowSummary: [
          { labelFr: 'Recyclé → BP-EAU', labelEn: 'Reclaimed → BP-EAU', value: `${wtp.recycleToWashPondM3h.toFixed(1)} m³/h (${wtp.totalWaterReclaimPct.toFixed(1)}%)` },
          { labelFr: 'Saumure RO + Boues → TSF', labelEn: 'RO Brine + Sludge → TSF', value: `${(wtp.roBrineRejectFlowM3h + wtp.clarifierSludgeBleedM3h).toFixed(1)} m³/h` },
        ],
        speciesRows: [
          { species: 'Cuivre Perméat RO', formula: 'Spec < 0.15 ppm', inflow: `${cuInKgH.toFixed(3)} kg/h`, outflow: `${cuOutKgH.toFixed(4)} kg/h`, concentration: `${wtp.treatedCuPpm.toFixed(3)} ppm`, note: wtp.dischargeCompliant ? 'Conforme' : 'Hors Norme' },
          { species: 'Cobalt Perméat RO', formula: 'Spec < 0.25 ppm', inflow: `${wtp.cobaltBarrenInflowM3h.toFixed(1)} m³/h bleed`, outflow: `${wtp.treatedCoPpm.toFixed(3)} ppm`, concentration: `${wtp.treatedCoPpm.toFixed(3)} ppm`, note: `Coag. ${wtp.coagulantDosingPpm.toFixed(0)} ppm` },
          { species: 'Salinité TDS & Turbidité', formula: 'TDS < 500 ppm', inflow: `${wtp.totalWtpInflowM3h.toFixed(0)} m³/h brut`, outflow: `${wtp.treatedPermeateFlowM3h.toFixed(0)} m³/h RO`, concentration: `${wtp.treatedTdsPpm} ppm TDS`, note: `${wtp.filterTurbidityNtu.toFixed(2)} NTU` },
        ],
        faceplateAction: { labelFr: 'Ouvrir Station WTP (U-700)', labelEn: 'Open WTP Controls (U-700)', onClick: openDock('waterTreatment') },
      };
    }

    // 9. PIPES (Streams connecting equipment on P&ID)
    const pid = target.kind === 'PIPE' ? target.pipeId : '';
    const pipeResult = (
      titleFr: string,
      titleEn: string,
      catFr: string,
      slurryM3h: number,
      solidsTph: number,
      solidsPct: number,
      cuGl: number,
      coGl: number,
      acidGl: number,
      ph: string,
      note: string,
      extraRows: SpeciesRow[] = []
    ): ComputedInspection => {
      const liqM3h = solidsTph > 0 ? calcLiquidFromSlurry(solidsTph, solidsPct) : slurryM3h;
      const cuKgH = liqM3h * cuGl;
      const coKgH = liqM3h * coGl;
      return {
        code: pid,
        titleFr,
        titleEn,
        categoryFr: catFr,
        categoryEn: catFr,
        slurryFlowM3h: slurryM3h,
        liquidFlowM3h: liqM3h,
        solidsFlowTph: solidsTph,
        solidsPct,
        cuConcLabel: cuGl < 0.1 ? `${(cuGl * 1000).toFixed(1)} ppm` : `${cuGl.toFixed(2)} g/L`,
        coConcLabel: coGl < 0.05 ? `${(coGl * 1000).toFixed(1)} ppm` : `${coGl.toFixed(3)} g/L`,
        cuConcPctBar: Math.min(100, (cuGl / Math.max(1, inputs.feedCuGl)) * 100),
        coConcPctBar: Math.min(100, (coGl / Math.max(0.5, inputs.feedCoGl)) * 100),
        cuMassKgH: cuKgH,
        coMassKgH: coKgH,
        phLabel: ph,
        freeAcidGl: acidGl,
        balanceValid: massBalance.isValid,
        balanceErrorPct: massBalance.cuBalanceErrorPct,
        inflowSummary: [{ labelFr: 'Flux Conduite', labelEn: 'Line Stream', value: `${slurryM3h.toFixed(1)} m³/h` }],
        outflowSummary: [{ labelFr: 'Métal Transporté', labelEn: 'Metal Transport', value: `Cu ${cuKgH.toFixed(1)} · Co ${coKgH.toFixed(1)} kg/h` }],
        speciesRows: [
          { species: 'Cuivre (Cu²⁺)', formula: 'CuSO₄(aq)', inflow: `${cuKgH.toFixed(2)} kg/h`, outflow: `${(cuKgH * 24 / 1000).toFixed(2)} t/j`, concentration: cuGl < 0.1 ? `${(cuGl * 1000).toFixed(1)} ppm` : `${cuGl.toFixed(2)} g/L`, note },
          { species: 'Cobalt (Co²⁺)', formula: 'CoSO₄(aq)', inflow: `${coKgH.toFixed(2)} kg/h`, outflow: `${(coKgH * 24 / 1000).toFixed(2)} t/j`, concentration: coGl < 0.05 ? `${(coGl * 1000).toFixed(1)} ppm` : `${coGl.toFixed(3)} g/L`, note },
          { species: 'Acide Libre', formula: 'H₂SO₄', inflow: `${(liqM3h * acidGl).toFixed(1)} kg/h`, outflow: `${acidGl.toFixed(2)} g/L`, concentration: ph, note: `${solidsTph.toFixed(1)} t/h solides` },
          ...extraRows,
        ],
      };
    };

    if (pid.startsWith('PIPE-OVF-')) {
      const stageIdx = parseInt(pid.replace('PIPE-OVF-', ''), 10); // 1..6 means decanter[stageIdx] -> decanter[stageIdx-1]
      const src = decanters[stageIdx] || decanters[1];
      return pipeResult(
        `Surverse ${src.id} → CCD-0${stageIdx}`,
        `Overflow ${src.id} → CCD-0${stageIdx}`,
        'Conduite Surverse Contre-Courant',
        src.overflowFlowM3h,
        src.overflowSolidsTph,
        src.overflowFlowM3h > 0 ? (src.overflowSolidsTph / src.overflowFlowM3h) * 100 : 0,
        src.cuConcentrationGl,
        src.coConcentrationGl,
        Math.max(0.25, feedSection.freeAcidGl * (src.cuConcentrationGl / Math.max(0.1, inputs.feedCuGl))),
        `pH ${(1.9 + stageIdx * 0.08).toFixed(2)}`,
        'Liqueur claire contre-courant'
      );
    }

    if (pid.startsWith('PIPE-UND-')) {
      const stageIdx = parseInt(pid.replace('PIPE-UND-', ''), 10); // 0..5 means decanter[stageIdx] -> decanter[stageIdx+1]
      const src = decanters[stageIdx] || decanters[0];
      return pipeResult(
        `Sousverse ${src.id} → CCD-0${stageIdx + 2}`,
        `Underflow ${src.id} → CCD-0${stageIdx + 2}`,
        'Conduite Pulpe Sousverse',
        src.underflowActualFlowM3h,
        src.underflowSolidsTph,
        src.underflowDensityPct,
        src.cuConcentrationGl,
        src.coConcentrationGl,
        Math.max(0.25, feedSection.freeAcidGl * (src.cuConcentrationGl / Math.max(0.1, inputs.feedCuGl))),
        `pH ${(1.9 + stageIdx * 0.08).toFixed(2)}`,
        `Pompe P-0${src.stageNumber} (${src.underflowPumpSpeedPct.toFixed(0)}%)`
      );
    }

    if (pid.startsWith('PIPE-LT-')) {
      const idx = parseInt(pid.replace('PIPE-LT-', ''), 10);
      const t = leaching.tanks?.[idx] || leaching.tanks?.[0];
      const acid = t ? Math.max(1.0, 28 * Math.pow(10, 1.1 - t.currentPh)) : feedSection.freeAcidGl;
      return pipeResult(
        idx === 3 ? 'Décharge LT-104 → Bâche TK-101' : `Cascade Lixiviation LT-10${idx + 1} → LT-10${idx + 2}`,
        idx === 3 ? 'LT-104 Discharge → TK-101' : `Leach Cascade LT-10${idx + 1} → LT-10${idx + 2}`,
        'U-100 · Conduite Lixiviation',
        t?.outflowM3h ?? feedSection.feedFlowM3h,
        inputs.feedSolidsTph,
        inputs.feedSolidsDensityPct,
        t?.cuDissolvedGl ?? feedSection.feedCuGl,
        t?.coDissolvedGl ?? feedSection.feedCoGl,
        acid,
        `pH ${(t?.currentPh ?? 1.8).toFixed(2)}`,
        `ORP ${t?.orpMv ?? 430} mV`
      );
    }

    if (pid.startsWith('PIPE-NEUT-')) {
      const idx = parseInt(pid.replace('PIPE-NEUT-', ''), 10); // 0..3
      const t = neutralizationSection.tanks?.[idx];
      const outflow = t?.outflowM3h ?? neutralizationSection.tailingsDischargeM3h;
      const cuGl = (t?.dissolvedCuPpm ?? neutralizationSection.effluentCuPpm) / 1000;
      const coGl = (t?.dissolvedCoPpm ?? neutralizationSection.effluentCoPpm) / 1000;
      return pipeResult(
        idx === 3 ? 'Effluent TK-204 → Parc TSF' : `Cascade Neutralisation TK-20${idx + 1} → TK-20${idx + 2}`,
        idx === 3 ? 'TK-204 Effluent → TSF' : `Neutralization Cascade TK-20${idx + 1} → TK-20${idx + 2}`,
        'U-600 · Conduite Neutralisation',
        outflow,
        neutralizationSection.speciesBalance.totalTailingsSolidsTph,
        kpis.tailingsSolidsPct,
        cuGl,
        coGl,
        t?.freeAcidGl ?? 0,
        `pH ${(t?.currentPh ?? 8.5).toFixed(2)}`,
        `Gypse +${(t?.gypsumProducedTph ?? 0).toFixed(2)} t/h`
      );
    }

    if (pid === 'PIPE-MINE-MILL') {
      return pipeResult(
        'Alimentation Mine ROM (U-010) → Broyage M-101 (U-020)',
        'ROM Ore Feed (U-010) → Grinding M-101 (U-020)',
        'U-010 → U-020 Minerai Tout-Venant',
        flot.romSolidsTph * 1.4,
        flot.romSolidsTph,
        75,
        0,
        0,
        0,
        'Solide ROM',
        `Cu ${flot.romGradeCuPct.toFixed(2)}% · Co ${flot.romGradeCoPct.toFixed(2)}%`
      );
    }

    if (pid === 'PIPE-MILL-FLOT') {
      return pipeResult(
        'Pulpe Broyée M-101/CY-101 → Flottation (U-050)',
        'Ground Slurry M-101/CY-101 → Flotation (U-050)',
        'U-020 → U-050 Surverse Hydrocyclone',
        flot.romSolidsTph * 1.85,
        flot.romSolidsTph,
        38,
        0,
        0,
        0,
        'pH 7.8',
        `Granulométrie P80 ${leaching.p80Microns} µm`
      );
    }

    if (pid === 'PIPE-MILL-LT1' || pid === 'PIPE-FILT-LT1') {
      return pipeResult(
        'Gâteau Concentré Filtré (U-080) → Lixiviation LT-101 (U-100)',
        'Filtered Concentrate Cake (U-080) → Leaching LT-101 (U-100)',
        'U-080 → U-100 Alimentation Concentré Filtré',
        Math.max(200, inputs.feedSlurryFlowM3h - 5),
        filt.cakeToLeachTph,
        filt.cakeSolidsPct,
        1.2,
        0.15,
        2.0,
        'pH 4.20',
        `Gâteau ${filt.cakeSolidsPct.toFixed(1)}% S (H₂O ${filt.cakeMoisturePct.toFixed(1)}%)`
      );
    }

    if (pid === 'PIPE-FEED-CCD1') {
      return pipeResult(
        'Alimentation Pulpe TK-101 → CCD-01',
        'CCD Feed Slurry TK-101 → CCD-01',
        'Conduite Alimentation Principale',
        inputs.feedSlurryFlowM3h,
        inputs.feedSolidsTph,
        inputs.feedSolidsDensityPct,
        inputs.feedCuGl,
        inputs.feedCoGl,
        feedSection.freeAcidGl,
        'pH 1.94',
        `Pompe P-101 (${feedSection.pumpRunning ? 'ON' : 'OFF'})`
      );
    }

    if (pid === 'PIPE-CCD1-PLS') {
      return pipeResult(
        'Surverse CCD-01 → Bassin PLS (BP-PLS)',
        'CCD-01 Overflow → PLS Solution Pond (BP-PLS)',
        'U-200 → U-700 Liqueur PLS vers Bassin Tampon',
        kpis.plsFlowM3h,
        decanters[0]?.overflowSolidsTph ?? 0.2,
        0.05,
        kpis.plsCuGl,
        kpis.plsCoGl,
        3.8,
        'pH 1.95',
        `Récup. CCD Cu ${kpis.cuRecoveryPct.toFixed(1)}%`
      );
    }

    if (pid === 'PIPE-PLS') {
      const bpPls = (pondsState.ponds ?? defaultFp.solutionPonds.ponds).find(p => p.id === 'BP-PLS');
      return pipeResult(
        'Bassin PLS (BP-PLS) → Pompe P-701 → Extraction Solvant (U-300)',
        'PLS Pond (BP-PLS) → Pump P-701 → Copper SX (U-300)',
        'U-700 → U-300 Alimentation SX depuis Bassin PLS',
        sx.plsInflowM3h,
        0,
        0,
        sx.plsCuGl,
        sx.plsCoGl,
        3.8,
        `pH ${(bpPls?.ph ?? 1.95).toFixed(2)}`,
        `Pompe P-701 ${pondsState.plsPondTransferPumpOn ? 'ON' : 'OFF'} · Niv. ${(bpPls?.levelPct ?? 68).toFixed(0)}%`
      );
    }

    if (pid === 'PIPE-WASH-WATER') {
      return pipeResult(
        'Eau de Lavage → Étage CCD-07',
        'Wash Water → Stage CCD-07',
        'Conduite Eau de Lavage',
        inputs.washWaterFlowM3h,
        0,
        0,
        inputs.washWaterCuGl,
        inputs.washWaterCoGl,
        0,
        'pH 6.80',
        `Ratio W/Lu = ${kpis.washRatio.toFixed(2)}`
      );
    }

    if (pid === 'PIPE-CCD7-NEUT') {
      const ccd7 = decanters[6];
      return pipeResult(
        'Sousverse CCD-07 → Neutralisation TK-201',
        'CCD-07 Underflow → Neutralization TK-201',
        'Conduite Résidus Acides',
        ccd7.underflowActualFlowM3h,
        ccd7.underflowSolidsTph,
        ccd7.underflowDensityPct,
        ccd7.cuConcentrationGl,
        ccd7.coConcentrationGl,
        2.5,
        'pH 2.10',
        `Entr. Liquide ${(kpis.tailingsLiquidM3h ?? 0).toFixed(1)} m³/h`
      );
    }

    if (pid === 'PIPE-SX-RAF') {
      return pipeResult(
        'Raffinat Extraction Solvant (U-300) → Bassin Raffinat (BP-RAF)',
        'SX Raffinate (U-300) → Raffinate Pond (BP-RAF)',
        'U-300 → U-700 Retour Raffinat vers Bassin Tampon',
        sx.raffinateFlowM3h,
        0,
        0,
        sx.raffinateCuGl,
        sx.raffinateCoGl,
        sx.raffinateAcidGl,
        'pH 1.40',
        `Cu résiduel ${sx.raffinateCuGl.toFixed(2)} g/L · Co ${sx.raffinateCoGl.toFixed(2)} g/L`
      );
    }

    if (pid === 'PIPE-RAFF-RECYCLE') {
      const bpRaf = (pondsState.ponds ?? defaultFp.solutionPonds.ponds).find(p => p.id === 'BP-RAF');
      const flow = Math.max(0, (bpRaf?.outflowM3h ?? sx.raffinateFlowM3h) - cobalt.bleedInflowM3h);
      return pipeResult(
        'Bassin Raffinat (BP-RAF) → Pompe P-702 → Recyclage Acide Lixiviation (LT-101)',
        'Raffinate Pond (BP-RAF) → Pump P-702 → Leach LT-101 Acid Recycle',
        'U-700 → U-100 Recyclage Acide depuis Bassin Raffinat',
        flow,
        0,
        0,
        bpRaf?.cuGl ?? sx.raffinateCuGl,
        bpRaf?.coGl ?? sx.raffinateCoGl,
        bpRaf?.freeAcidGl ?? sx.raffinateAcidGl,
        `pH ${(bpRaf?.ph ?? 1.45).toFixed(2)}`,
        `Pompe P-702 ${pondsState.raffinateReturnPumpOn ? 'ON' : 'OFF'} · Économie H₂SO₄`
      );
    }

    if (pid === 'PIPE-BLEED-CO') {
      const bpRaf = (pondsState.ponds ?? defaultFp.solutionPonds.ponds).find(p => p.id === 'BP-RAF');
      return pipeResult(
        'Bassin Raffinat (BP-RAF) → Pompe P-702 → Déferrage / Démang. (U-450)',
        'Raffinate Pond (BP-RAF) → Pump P-702 → Fe/Mn Removal (U-450)',
        'U-700 → U-450 Purge Raffinat vers Purification Fe/Mn',
        ironMn.inflowM3h,
        0,
        0,
        ironMn.inflowCuGl,
        ironMn.inflowCoGl,
        bpRaf?.freeAcidGl ?? sx.raffinateAcidGl,
        `pH ${(bpRaf?.ph ?? 1.45).toFixed(2)}`,
        `Pompe P-702 ${pondsState.raffinateReturnPumpOn ? 'ON' : 'OFF'} · Fe ${ironMn.inflowFeGl.toFixed(2)} · Mn ${ironMn.inflowMnGl.toFixed(2)} g/L`
      );
    }

    if (pid === 'PIPE-FLOT-LEACH' || pid === 'PIPE-FLOT-FILT') {
      return pipeResult(
        'Concentré Flottation (U-050) → Épaississeur/Filtre (U-080)',
        'Flotation Concentrate (U-050) → Thickener/Filter (U-080)',
        'U-050 → U-080 Pulpe Concentré vers Filtration',
        filt.feedSlurryM3h,
        flot.concentrateTph,
        filt.feedSolidsPct,
        feedSection.feedCuGl * 0.15,
        feedSection.feedCoGl * 0.15,
        0,
        `pH ${flot.currentPulpPh.toFixed(2)}`,
        `Teneur Cu ${flot.concentrateGradeCuPct.toFixed(2)}% · Co ${flot.concentrateGradeCoPct.toFixed(2)}%`
      );
    }

    if (pid === 'PIPE-FLOT-FLOTSX' || pid === 'PIPE-FILT-FLOTSX') {
      return pipeResult(
        'Gâteau Concentré Finissage (U-080) → Flotation-SX (U-300F)',
        'Filtered Cleaner Concentrate (U-080) → Flotation-SX (U-300F)',
        'U-080 → U-300F Voie Parallèle Haute Teneur',
        flotSx.inflowM3h,
        filt.cakeToFlotSxTph,
        filt.cakeSolidsPct,
        flotSx.inflowCuGl,
        flotSx.inflowCoGl,
        14,
        'pH 1.55',
        `Flash Leach Cu ${flotSx.flashLeachCuRecPct.toFixed(1)}% · Co ${flotSx.flashLeachCoRecPct.toFixed(1)}%`
      );
    }

    if (pid === 'PIPE-FLOTSX-RAF') {
      return pipeResult(
        'Raffinat Flotation-SX (U-300F) → Bassin Raffinat (BP-RAF)',
        'Flotation-SX Raffinate (U-300F) → Raffinate Pond (BP-RAF)',
        'U-300F → U-700 Récupération Cobalt Vers BP-RAF',
        flotSx.raffinateFlowM3h,
        0,
        0,
        flotSx.raffinateCuGl,
        flotSx.raffinateCoGl,
        7.5,
        'pH 1.40',
        `Co transféré vers BP-RAF (${(flotSx.raffinateFlowM3h * flotSx.raffinateCoGl).toFixed(1)} kg/h)`
      );
    }

    if (pid === 'PIPE-FEMN-CO') {
      return pipeResult(
        'Liqueur Épurée Fe/Mn (U-450) → Cobalt SX Cyanex 272 (U-510)',
        'Purified Liquor (U-450) → Cobalt SX Cyanex 272 (U-510)',
        'U-450 → U-510 Solution Co Épurée (Bas Fe/Mn)',
        ironMn.purifiedOutflowM3h,
        0,
        0,
        ironMn.outletCuPpm / 1000,
        ironMn.purifiedCoGl,
        0.1,
        `pH ${ironMn.demanganizationCurrentPh.toFixed(2)}`,
        `Fe ${ironMn.outletFePpm.toFixed(0)} ppm · Mn ${ironMn.outletMnPpm.toFixed(0)} ppm`,
        [
          { species: 'Fer / Manganèse Résiduel', formula: 'Fe / Mn', inflow: `${ironMn.inflowFeGl.toFixed(2)} / ${ironMn.inflowMnGl.toFixed(2)} g/L`, outflow: `${ironMn.outletFePpm.toFixed(0)} / ${ironMn.outletMnPpm.toFixed(0)} ppm`, concentration: `Élim. ${ironMn.feRemovalPct.toFixed(1)}% / ${ironMn.mnRemovalPct.toFixed(1)}%`, note: 'Conforme Cyanex 272' },
        ]
      );
    }

    if (pid === 'PIPE-COSX-CO') {
      return pipeResult(
        'Liqueur Strip Cobalt U-510 → Précipitation Co(OH)₂ (U-500)',
        'U-510 Co-SX Strip Liquor → Co(OH)₂ Precipitation (U-500)',
        'U-510 → U-500 Liqueur Cobalt Concentrée',
        cobaltSx.stripLiquorFlowM3h,
        0,
        0,
        0.004,
        cobaltSx.stripLiquorCoGl,
        0.2,
        'pH 2.20',
        `${cobaltSx.coTransferredKgH.toFixed(1)} kg/h Co · Ext ${cobaltSx.coExtractionEfficiencyPct.toFixed(1)}%`
      );
    }

    if (pid === 'PIPE-ADV-ELEC' || pid === 'PIPE-SPENT-ELEC') {
      const isAdv = pid === 'PIPE-ADV-ELEC';
      const cu = isAdv ? sx.advanceElectrolyteCuGl : sx.spentElectrolyteCuGl;
      return pipeResult(
        isAdv ? 'Électrolyte Riche SX → EW (U-400)' : 'Électrolyte Pauvre EW → Strip SX',
        isAdv ? 'Advance Electrolyte SX → EW' : 'Spent Electrolyte EW → SX',
        'Boucle Électrolyte SX-EW',
        sx.advanceElectrolyteFlowM3h,
        0,
        0,
        cu,
        0.05,
        isAdv ? 165 : 185,
        'Acide Fort',
        isAdv ? `ΔCu = ${(sx.advanceElectrolyteCuGl - sx.spentElectrolyteCuGl).toFixed(0)} g/L` : 'Retour stripping S-1'
      );
    }

    if (pid === 'PIPE-TSF-WTP') {
      return pipeResult(
        'Surnageant TSF → Traitement des Eaux (U-700)',
        'TSF Supernatant Decant → WTP (U-700)',
        'U-700 · Reprise Eau Décantée TSF',
        wtp.tsfDecantReclaimFlowM3h,
        0,
        0,
        neutralizationSection.effluentCuPpm / 1000,
        neutralizationSection.effluentCoPpm / 1000,
        0,
        `pH ${neutralizationSection.currentPh.toFixed(2)}`,
        'Décantat clarifié vers CL-701'
      );
    }

    if (pid === 'PIPE-WTP-RECLAIM') {
      return pipeResult(
        'Perméat RO-701 → Bassin Eau Procédé (BP-EAU)',
        'RO-701 Permeate → Process Water Pond (BP-EAU)',
        'U-700 · Eau Épurée Recyclée',
        wtp.recycleToWashPondM3h,
        0,
        0,
        wtp.treatedCuPpm / 1000,
        wtp.treatedCoPpm / 1000,
        0,
        `pH ${wtp.treatedPh.toFixed(2)}`,
        `TDS ${wtp.treatedTdsPpm} ppm · ${wtp.totalWaterReclaimPct.toFixed(1)}% recyclage`
      );
    }

    if (pid === 'PIPE-POND-WASH') {
      return pipeResult(
        'Bassin Eau Procédé (BP-EAU) → Lavage CCD-07',
        'Process Water Pond (BP-EAU) → CCD-07 Wash',
        'Alimentation Eau Lavage Procédé',
        inputs.washWaterFlowM3h,
        0,
        0,
        wtp.treatedCuPpm / 1000,
        wtp.treatedCoPpm / 1000,
        0,
        `pH ${wtp.treatedPh.toFixed(2)}`,
        `Appoint frais: ${pondsState.rawWaterMakeupM3h.toFixed(0)} m³/h`
      );
    }

    // Fallback (PIPE-CATHODES or PIPE-CAKE-CO)
    return pipeResult(
      pid === 'PIPE-CATHODES' ? 'Cathodes Cuivre LME (U-400)' : 'Gâteau Co(OH)₂ (U-500)',
      pid === 'PIPE-CATHODES' ? 'Copper Cathodes Output' : 'Cobalt Hydroxide Cake Output',
      'Produit Fini Métallurgique',
      pid === 'PIPE-CATHODES' ? ew.cathodeCuProductionTph / 8.96 : (cobalt.coHydroxideCakeTpd / 24) / 1.8,
      pid === 'PIPE-CATHODES' ? ew.cathodeCuProductionTph : cobalt.coHydroxideCakeTpd / 24,
      pid === 'PIPE-CATHODES' ? 100 : 100 - cobalt.cobaltCakeMoisturePct,
      pid === 'PIPE-CATHODES' ? 8960 : 0,
      pid === 'PIPE-CATHODES' ? 0 : cobalt.cobaltCakeCoPct * 10,
      0,
      'Solide',
      pid === 'PIPE-CATHODES' ? `${ew.cathodePurityPct.toFixed(3)}% Cu` : `${cobalt.cobaltCakeCoPct.toFixed(1)}% Co`
    );
  };

  const info = buildData();

  const quickShortcuts: { label: string; t: MassBalanceTarget }[] = [
    { label: 'Mine/Broyage', t: { kind: 'COMMINUTION', id: 'M-101' } },
    { label: 'U-050 Flot', t: { kind: 'FLOTATION', id: 'U-050' } },
    { label: 'U-080 Filt.', t: { kind: 'FILTRATION', id: 'U-080' } },
    { label: 'LT-101', t: { kind: 'LEACH_TANK', id: 'LT-101', stageIndex: 0 } },
    { label: 'TK-101', t: { kind: 'FEED_TANK', id: 'TK-101' } },
    { label: 'CCD-01', t: { kind: 'CCD_STAGE', id: 'CCD-01', stageNumber: 1 } },
    { label: 'PLS', t: { kind: 'PIPE', pipeId: 'PIPE-PLS' } },
    { label: 'U-300 SX', t: { kind: 'SX', id: 'U-300' } },
    { label: 'U-300F', t: { kind: 'FLOT_SX', id: 'U-300F' } },
    { label: 'U-400 EW', t: { kind: 'EW', id: 'U-400' } },
    { label: 'U-450 Fe/Mn', t: { kind: 'IRON_MN', id: 'U-450' } },
    { label: 'U-510 Co-SX', t: { kind: 'CO_SX', id: 'U-510' } },
    { label: 'U-500 Co', t: { kind: 'COBALT', id: 'U-500' } },
    { label: 'TSF', t: { kind: 'TSF', id: 'TSF' } },
    { label: 'Bassins', t: { kind: 'SOLUTION_POND', id: 'BP-EAU' } },
    { label: 'WTP U-700', t: { kind: 'WTP', id: 'U-700' } },
  ];

  return (
    <aside
      aria-label="Mass Balance Inspector"
      className="w-full lg:w-[430px] shrink-0 bg-slate-900 border-t lg:border-t-0 lg:border-l border-slate-800 flex flex-col max-h-[680px] lg:max-h-none overflow-y-auto"
    >
      {/* Header */}
      <div className="px-4 py-3 bg-slate-950 border-b border-slate-800 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2 font-mono">
            <Activity className="w-4 h-4 text-cyan-400 shrink-0" />
            <span className="text-xs font-bold text-cyan-300 uppercase tracking-wider truncate">
              {isFr ? 'Inspecteur Bilan Massique' : 'Mass Balance Inspector'}
            </span>
            <span className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-[11px] font-bold text-amber-300">
              {info.code}
            </span>
          </div>
          <h4 className="text-sm font-bold text-slate-100 mt-1 truncate">
            {isFr ? info.titleFr : info.titleEn}
          </h4>
          <p className="text-[11px] font-mono text-slate-400">
            {isFr ? info.categoryFr : info.categoryEn}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          title={isFr ? 'Fermer inspecteur' : 'Close inspector'}
          className="p-1.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-slate-100 transition-colors shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Quick Jump Strip */}
      <div className="px-3 py-2 bg-slate-950/60 border-b border-slate-800 flex items-center gap-1 overflow-x-auto">
        {quickShortcuts.map(q => {
          const active =
            (target.kind === 'PIPE' && q.t.kind === 'PIPE' && target.pipeId === q.t.pipeId) ||
            (target.kind === q.t.kind && 'id' in target && 'id' in q.t && target.id === q.t.id);
          return (
            <button
              key={q.label}
              type="button"
              onClick={() => onSelectTarget(q.t)}
              className={`px-2 py-1 rounded text-[10px] font-mono font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                  : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
              }`}
            >
              {q.label}
            </button>
          );
        })}
      </div>

      {/* Body */}
      <div className="p-4 space-y-4 font-mono text-xs flex-1">
        {/* Hydraulic & Solids Flow Cards */}
        <div className="grid grid-cols-2 gap-2.5 tabular-nums">
          <div className="p-2.5 rounded bg-slate-950 border border-slate-800">
            <span className="text-[10px] text-slate-400 block uppercase">
              {isFr ? 'Débit Total / Liquide' : 'Total / Liquid Flow'}
            </span>
            <span className="text-base font-bold text-cyan-300">
              {info.slurryFlowM3h.toFixed(1)} m³/h
            </span>
            <span className="text-[11px] text-slate-400 block">
              Liq: {info.liquidFlowM3h.toFixed(1)} m³/h
            </span>
          </div>

          <div className="p-2.5 rounded bg-slate-950 border border-slate-800">
            <span className="text-[10px] text-slate-400 block uppercase">
              {isFr ? 'Solides & Densité' : 'Solids & Density'}
            </span>
            <span className="text-base font-bold text-amber-300">
              {info.solidsFlowTph.toFixed(1)} t/h
            </span>
            <span className="text-[11px] text-slate-400 block">
              {info.solidsPct.toFixed(1)}% w/w · {info.phLabel}
            </span>
          </div>
        </div>

        {/* Cu & Co Concentrations */}
        <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-2.5 tabular-nums">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-300 uppercase flex items-center gap-1.5">
              <Droplets className="w-3.5 h-3.5 text-cyan-400" />
              <span>{isFr ? 'Concentrations & Flux Cu / Co' : 'Cu / Co Concentrations & Mass'}</span>
            </span>
            {info.residenceLabel && (
              <span className="text-[10px] text-slate-400">{info.residenceLabel}</span>
            )}
          </div>

          <div>
            <div className="flex justify-between text-[11px] mb-1">
              <span className="text-cyan-300 font-bold">Cu: {info.cuConcLabel}</span>
              <span className="text-slate-300">{info.cuMassKgH.toFixed(1)} kg/h</span>
            </div>
            <div className="h-1.5 w-full rounded bg-slate-900 overflow-hidden">
              <div
                className="h-full bg-cyan-400 transition-all duration-200"
                style={{ width: `${Math.max(2, Math.min(100, info.cuConcPctBar))}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-[11px] mb-1">
              <span className="text-indigo-300 font-bold">Co: {info.coConcLabel}</span>
              <span className="text-slate-300">{info.coMassKgH.toFixed(1)} kg/h</span>
            </div>
            <div className="h-1.5 w-full rounded bg-slate-900 overflow-hidden">
              <div
                className="h-full bg-indigo-400 transition-all duration-200"
                style={{ width: `${Math.max(2, Math.min(100, info.coConcPctBar))}%` }}
              />
            </div>
          </div>
        </div>

        {/* Inflow vs Outflow Stream Balance */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 tabular-nums">
          <div className="p-2.5 rounded bg-slate-950 border border-slate-800 space-y-1.5">
            <div className="text-[10px] font-bold text-emerald-400 uppercase flex items-center gap-1">
              <ArrowDownRight className="w-3.5 h-3.5" />
              <span>{isFr ? 'Entrées' : 'Inflows'}</span>
            </div>
            {info.inflowSummary.map((item, idx) => (
              <div key={idx} className="text-[11px]">
                <span className="text-slate-400 block">{isFr ? item.labelFr : item.labelEn}</span>
                <span className="text-slate-100 font-semibold">{item.value}</span>
              </div>
            ))}
          </div>

          <div className="p-2.5 rounded bg-slate-950 border border-slate-800 space-y-1.5">
            <div className="text-[10px] font-bold text-amber-400 uppercase flex items-center gap-1">
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>{isFr ? 'Sorties' : 'Outflows'}</span>
            </div>
            {info.outflowSummary.map((item, idx) => (
              <div key={idx} className="text-[11px]">
                <span className="text-slate-400 block">{isFr ? item.labelFr : item.labelEn}</span>
                <span className="text-slate-100 font-semibold">{item.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Chemical Species Mass Balance Table */}
        <div className="bg-slate-950 border border-slate-800 rounded-lg overflow-hidden">
          <div className="px-3 py-2 bg-slate-900/80 border-b border-slate-800 flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-200 uppercase flex items-center gap-1.5">
              <FlaskConical className="w-3.5 h-3.5 text-emerald-400" />
              <span>{isFr ? 'Bilan des Espèces Chimiques' : 'Chemical Species Balance'}</span>
            </span>
            <span
              className={`inline-flex items-center gap-1 text-[10px] font-bold ${
                info.balanceValid ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              {info.balanceValid ? <CheckCircle2 className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
              <span>{info.balanceErrorPct.toFixed(2)}% err</span>
            </span>
          </div>

          <div className="divide-y divide-slate-800/80 tabular-nums">
            {info.speciesRows.map((row, idx) => (
              <div key={idx} className="px-3 py-2 text-[11px] space-y-0.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-200">
                    {row.species} <span className="text-slate-500 font-normal">({row.formula})</span>
                  </span>
                  <span className="text-cyan-300 font-bold">{row.concentration}</span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span>In: {row.inflow} → Out: {row.outflow}</span>
                  <span className="text-emerald-300">{row.note}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Stage-by-Stage SX Extraction & Stripping Balance (when inspecting SX unit) */}
        {info.sxStages && info.sxStages.length > 0 && (
          <div className="bg-slate-950 border border-slate-800 rounded-lg overflow-hidden">
            <div className="px-3 py-2 bg-slate-900/80 border-b border-slate-800 text-[11px] font-bold text-emerald-300 uppercase">
              {isFr ? 'Profil Étages Extraction & Stripping SX' : 'SX Extraction & Stripping Stages'}
            </div>
            <div className="divide-y divide-slate-800/70 tabular-nums">
              {info.sxStages.map(st => (
                <div key={st.stageId} className="px-3 py-1.5 text-[10.5px] flex items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-amber-300">{st.stageId}</span>{' '}
                    <span className="text-slate-400">({isFr ? st.nameFr : st.nameEn})</span>
                  </div>
                  <div className="text-right">
                    <span className="text-emerald-300">{st.aqInGl.toFixed(1)}→{st.aqOutGl.toFixed(1)}</span>{' '}
                    <span className="text-slate-500">|</span>{' '}
                    <span className="text-cyan-300 font-bold">{st.efficiencyPct.toFixed(1)}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action Button to Open Equipment Faceplate or Dock Controls */}
        {info.faceplateAction && (
          <button
            type="button"
            onClick={info.faceplateAction.onClick}
            className="w-full py-2 px-3 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 transition-colors"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>{isFr ? info.faceplateAction.labelFr : info.faceplateAction.labelEn}</span>
          </button>
        )}
      </div>
    </aside>
  );
};
