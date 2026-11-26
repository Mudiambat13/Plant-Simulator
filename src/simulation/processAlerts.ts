import { SimulationState } from '../types/simulation';
import {
  AlarmSeverity,
  ProcessUnitSection,
  RecoveryThresholdConfig,
} from '../types/alarms';

export const DEFAULT_RECOVERY_THRESHOLDS: RecoveryThresholdConfig = {
  minFlotationCuRecoveryPct: 91.0,
  minFlotationCoRecoveryPct: 89.0,

  minCcdCuRecoveryPct: 93.0,
  minCcdCoRecoveryPct: 92.5,
  minPlsCuGl: 10.0,
  maxCcd7TailingsCuGl: 1.25,
  maxCcd7TailingsCoGl: 0.22,

  minLeachCuRecoveryPct: 89.0,
  minLeachCoRecoveryPct: 84.0,
  minLeachOutletCuGl: 15.5,

  minSxCuRecoveryPct: 90.0,
  maxSxRaffinateCuGl: 1.5,
  minCoSxRecoveryPct: 92.0,

  minEwAdvanceCuGl: 42.0,
  minEwSpentCuGl: 28.0,
  minEwCurrentEffPct: 88.0,

  maxNeutEffluentCuPpm: 0.5,
  maxNeutEffluentCoPpm: 1.0,

  minOverallCuRecoveryPct: 80.0,
  minOverallCoRecoveryPct: 75.0,
};

export const STRICT_RECOVERY_THRESHOLDS: RecoveryThresholdConfig = {
  minFlotationCuRecoveryPct: 94.5,
  minFlotationCoRecoveryPct: 92.5,

  minCcdCuRecoveryPct: 96.0,
  minCcdCoRecoveryPct: 95.5,
  minPlsCuGl: 11.5,
  maxCcd7TailingsCuGl: 0.65,
  maxCcd7TailingsCoGl: 0.12,

  minLeachCuRecoveryPct: 92.5,
  minLeachCoRecoveryPct: 88.0,
  minLeachOutletCuGl: 17.5,

  minSxCuRecoveryPct: 93.5,
  maxSxRaffinateCuGl: 0.85,
  minCoSxRecoveryPct: 95.0,

  minEwAdvanceCuGl: 45.0,
  minEwSpentCuGl: 31.0,
  minEwCurrentEffPct: 91.5,

  maxNeutEffluentCuPpm: 0.25,
  maxNeutEffluentCoPpm: 0.5,

  minOverallCuRecoveryPct: 83.5,
  minOverallCoRecoveryPct: 78.5,
};

export interface ProcessCheckResult {
  ruleId: string;
  section: ProcessUnitSection;
  unitId: string;
  metal: 'Cu' | 'Co' | 'Cu/Co';
  parameterFr: string;
  parameterEn: string;
  measuredValue: number;
  thresholdValue: number;
  comparator: '<' | '>';
  unit: string;
  breached: boolean;
  severity: AlarmSeverity;
  messageFr: string;
  messageEn: string;
}

export function evaluateConcentrationAndRecoveryChecks(
  state: SimulationState,
  thresholds: RecoveryThresholdConfig
): ProcessCheckResult[] {
  const { kpis, neutralizationSection, fullPlant } = state;
  const { flotation, leaching, sx, ew } = fullPlant;
  const lt4 = leaching.tanks?.[3];
  const tk4 = neutralizationSection.tanks?.[3];

  const neutCuPpm = tk4 ? tk4.dissolvedCuPpm : neutralizationSection.effluentCuPpm;
  const neutCoPpm = tk4 ? tk4.dissolvedCoPpm : neutralizationSection.effluentCoPpm;
  const leachLt4CuGl = lt4 ? lt4.cuDissolvedGl : state.inputs.feedCuGl;

  // Harmonized effective leaching extraction from engine
  const effectiveLeachCuExt = leaching.effectiveCuExtractionPct ?? leaching.leachCuExtractionPct;
  const effectiveLeachCoExt = leaching.effectiveCoExtractionPct ?? leaching.leachCoExtractionPct;

  const ewEffMetric = ew.rectifierRunning ? ew.currentEfficiencyPct : 0;
  const coSx = sx.cobaltSx;

  const checks: ProcessCheckResult[] = [
    // 0. Flotation Section (U-050)
    ...(flotation && flotation.flotationEnabled
      ? [
          {
            ruleId: 'CHK-FLOT-CU-REC',
            section: 'FLOT' as const,
            unitId: 'U-050 Flot',
            metal: 'Cu' as const,
            parameterFr: 'Récupération Cu Flottation',
            parameterEn: 'Flotation Cu Recovery',
            measuredValue: Number(flotation.flotationCuRecoveryPct.toFixed(1)),
            thresholdValue: thresholds.minFlotationCuRecoveryPct,
            comparator: '<' as const,
            unit: '%',
            breached: flotation.flotationCuRecoveryPct < thresholds.minFlotationCuRecoveryPct,
            severity:
              flotation.flotationCuRecoveryPct < thresholds.minFlotationCuRecoveryPct - 4.0
                ? ('CRITICAL' as const)
                : ('WARNING' as const),
            messageFr: `Récupération Cu Flottation (${flotation.flotationCuRecoveryPct.toFixed(1)}%) < ${thresholds.minFlotationCuRecoveryPct.toFixed(1)}%`,
            messageEn: `Flotation Cu recovery (${flotation.flotationCuRecoveryPct.toFixed(1)}%) < ${thresholds.minFlotationCuRecoveryPct.toFixed(1)}%`,
          },
          {
            ruleId: 'CHK-FLOT-CO-REC',
            section: 'FLOT' as const,
            unitId: 'U-050 Flot',
            metal: 'Co' as const,
            parameterFr: 'Récupération Co Flottation',
            parameterEn: 'Flotation Co Recovery',
            measuredValue: Number(flotation.flotationCoRecoveryPct.toFixed(1)),
            thresholdValue: thresholds.minFlotationCoRecoveryPct,
            comparator: '<' as const,
            unit: '%',
            breached: flotation.flotationCoRecoveryPct < thresholds.minFlotationCoRecoveryPct,
            severity:
              flotation.flotationCoRecoveryPct < thresholds.minFlotationCoRecoveryPct - 4.0
                ? ('CRITICAL' as const)
                : ('WARNING' as const),
            messageFr: `Récupération Co Flottation (${flotation.flotationCoRecoveryPct.toFixed(1)}%) < ${thresholds.minFlotationCoRecoveryPct.toFixed(1)}%`,
            messageEn: `Flotation Co recovery (${flotation.flotationCoRecoveryPct.toFixed(1)}%) < ${thresholds.minFlotationCoRecoveryPct.toFixed(1)}%`,
          },
        ]
      : []),
    // 1. 7-Stage CCD Recovery & Concentration Bounds
    {
      ruleId: 'CHK-CCD-CU-REC',
      section: 'CCD',
      unitId: 'CCD-01..07',
      metal: 'Cu',
      parameterFr: 'Récupération Cu Lavage CCD',
      parameterEn: 'CCD Cu Wash Recovery',
      measuredValue: Number(kpis.cuRecoveryPct.toFixed(2)),
      thresholdValue: thresholds.minCcdCuRecoveryPct,
      comparator: '<',
      unit: '%',
      breached: kpis.cuRecoveryPct < thresholds.minCcdCuRecoveryPct,
      severity:
        kpis.cuRecoveryPct < thresholds.minCcdCuRecoveryPct - 4.0 ? 'CRITICAL' : 'WARNING',
      messageFr: `Récupération Cu CCD (${kpis.cuRecoveryPct.toFixed(1)}%) < seuil ${thresholds.minCcdCuRecoveryPct.toFixed(1)}%`,
      messageEn: `CCD Cu recovery (${kpis.cuRecoveryPct.toFixed(1)}%) below ${thresholds.minCcdCuRecoveryPct.toFixed(1)}%`,
    },
    {
      ruleId: 'CHK-CCD-CO-REC',
      section: 'CCD',
      unitId: 'CCD-01..07',
      metal: 'Co',
      parameterFr: 'Récupération Co Lavage CCD',
      parameterEn: 'CCD Co Wash Recovery',
      measuredValue: Number(kpis.coRecoveryPct.toFixed(2)),
      thresholdValue: thresholds.minCcdCoRecoveryPct,
      comparator: '<',
      unit: '%',
      breached: kpis.coRecoveryPct < thresholds.minCcdCoRecoveryPct,
      severity:
        kpis.coRecoveryPct < thresholds.minCcdCoRecoveryPct - 4.0 ? 'CRITICAL' : 'WARNING',
      messageFr: `Récupération Co CCD (${kpis.coRecoveryPct.toFixed(1)}%) < seuil ${thresholds.minCcdCoRecoveryPct.toFixed(1)}%`,
      messageEn: `CCD Co recovery (${kpis.coRecoveryPct.toFixed(1)}%) below ${thresholds.minCcdCoRecoveryPct.toFixed(1)}%`,
    },
    {
      ruleId: 'CHK-CCD1-PLS-CU',
      section: 'CCD',
      unitId: 'CCD-01',
      metal: 'Cu',
      parameterFr: 'Concentration PLS Cu (Surverse CCD-01)',
      parameterEn: 'PLS Cu Concentration (CCD-01 OVF)',
      measuredValue: Number(kpis.plsCuGl.toFixed(2)),
      thresholdValue: thresholds.minPlsCuGl,
      comparator: '<',
      unit: 'g/L',
      breached: kpis.plsCuGl < thresholds.minPlsCuGl,
      severity: kpis.plsCuGl < thresholds.minPlsCuGl * 0.85 ? 'CRITICAL' : 'WARNING',
      messageFr: `Titre Cu PLS CCD-01 faible (${kpis.plsCuGl.toFixed(2)} g/L < ${thresholds.minPlsCuGl.toFixed(1)} g/L)`,
      messageEn: `Low CCD-01 PLS Cu (${kpis.plsCuGl.toFixed(2)} g/L < ${thresholds.minPlsCuGl.toFixed(1)} g/L)`,
    },
    {
      ruleId: 'CHK-CCD7-TAIL-CU',
      section: 'CCD',
      unitId: 'CCD-07',
      metal: 'Cu',
      parameterFr: 'Fuite Cu Liqueur Sousverse CCD-07',
      parameterEn: 'CCD-07 Underflow Cu Loss',
      measuredValue: Number(kpis.tailingsCuLossGl.toFixed(3)),
      thresholdValue: thresholds.maxCcd7TailingsCuGl,
      comparator: '>',
      unit: 'g/L',
      breached: kpis.tailingsCuLossGl > thresholds.maxCcd7TailingsCuGl,
      severity:
        kpis.tailingsCuLossGl > thresholds.maxCcd7TailingsCuGl * 1.45 ? 'CRITICAL' : 'WARNING',
      messageFr: `Perte Cu CCD-07 excessive (${kpis.tailingsCuLossGl.toFixed(2)} g/L > ${thresholds.maxCcd7TailingsCuGl.toFixed(2)} g/L)`,
      messageEn: `Excessive CCD-07 Cu loss (${kpis.tailingsCuLossGl.toFixed(2)} g/L > ${thresholds.maxCcd7TailingsCuGl.toFixed(2)} g/L)`,
    },
    {
      ruleId: 'CHK-CCD7-TAIL-CO',
      section: 'CCD',
      unitId: 'CCD-07',
      metal: 'Co',
      parameterFr: 'Fuite Co Liqueur Sousverse CCD-07',
      parameterEn: 'CCD-07 Underflow Co Loss',
      measuredValue: Number(kpis.tailingsCoLossGl.toFixed(3)),
      thresholdValue: thresholds.maxCcd7TailingsCoGl,
      comparator: '>',
      unit: 'g/L',
      breached: kpis.tailingsCoLossGl > thresholds.maxCcd7TailingsCoGl,
      severity:
        kpis.tailingsCoLossGl > thresholds.maxCcd7TailingsCoGl * 1.45 ? 'CRITICAL' : 'WARNING',
      messageFr: `Perte Co CCD-07 excessive (${kpis.tailingsCoLossGl.toFixed(3)} g/L > ${thresholds.maxCcd7TailingsCoGl.toFixed(2)} g/L)`,
      messageEn: `Excessive CCD-07 Co loss (${kpis.tailingsCoLossGl.toFixed(3)} g/L > ${thresholds.maxCcd7TailingsCoGl.toFixed(2)} g/L)`,
    },

    // 2. Leaching Section (LT-101..104)
    {
      ruleId: 'CHK-LEACH-CU-EXT',
      section: 'LEACH',
      unitId: 'LT-101..104',
      metal: 'Cu',
      parameterFr: 'Extraction Cu Lixiviation',
      parameterEn: 'Leach Cu Extraction',
      measuredValue: effectiveLeachCuExt,
      thresholdValue: thresholds.minLeachCuRecoveryPct,
      comparator: '<',
      unit: '%',
      breached: effectiveLeachCuExt < thresholds.minLeachCuRecoveryPct,
      severity:
        effectiveLeachCuExt < thresholds.minLeachCuRecoveryPct - 5.0 ? 'CRITICAL' : 'WARNING',
      messageFr: `Extraction Cu lixiviation (${effectiveLeachCuExt.toFixed(1)}%) < ${thresholds.minLeachCuRecoveryPct.toFixed(1)}%`,
      messageEn: `Leach Cu extraction (${effectiveLeachCuExt.toFixed(1)}%) < ${thresholds.minLeachCuRecoveryPct.toFixed(1)}%`,
    },
    {
      ruleId: 'CHK-LEACH-CO-EXT',
      section: 'LEACH',
      unitId: 'LT-101..104',
      metal: 'Co',
      parameterFr: 'Extraction Co Lixiviation',
      parameterEn: 'Leach Co Extraction',
      measuredValue: effectiveLeachCoExt,
      thresholdValue: thresholds.minLeachCoRecoveryPct,
      comparator: '<',
      unit: '%',
      breached: effectiveLeachCoExt < thresholds.minLeachCoRecoveryPct,
      severity:
        effectiveLeachCoExt < thresholds.minLeachCoRecoveryPct - 5.0 ? 'CRITICAL' : 'WARNING',
      messageFr: `Extraction Co lixiviation (${effectiveLeachCoExt.toFixed(1)}%) < ${thresholds.minLeachCoRecoveryPct.toFixed(1)}%`,
      messageEn: `Leach Co extraction (${effectiveLeachCoExt.toFixed(1)}%) < ${thresholds.minLeachCoRecoveryPct.toFixed(1)}%`,
    },
    {
      ruleId: 'CHK-LEACH-LT4-CU',
      section: 'LEACH',
      unitId: 'LT-104',
      metal: 'Cu',
      parameterFr: 'Cu Dissous Sortie LT-104',
      parameterEn: 'LT-104 Outlet Dissolved Cu',
      measuredValue: Number(leachLt4CuGl.toFixed(2)),
      thresholdValue: thresholds.minLeachOutletCuGl,
      comparator: '<',
      unit: 'g/L',
      breached: leachLt4CuGl < thresholds.minLeachOutletCuGl,
      severity: leachLt4CuGl < thresholds.minLeachOutletCuGl * 0.85 ? 'CRITICAL' : 'WARNING',
      messageFr: `Concentration Cu sortie LT-104 (${leachLt4CuGl.toFixed(2)} g/L) < ${thresholds.minLeachOutletCuGl.toFixed(1)} g/L`,
      messageEn: `LT-104 dissolved Cu (${leachLt4CuGl.toFixed(2)} g/L) < ${thresholds.minLeachOutletCuGl.toFixed(1)} g/L`,
    },

    // 3. Solvent Extraction (U-300 SX)
    {
      ruleId: 'CHK-SX-CU-EFF',
      section: 'SX',
      unitId: 'U-300 SX',
      metal: 'Cu',
      parameterFr: 'Rendement Extraction SX Cu',
      parameterEn: 'SX Cu Extraction Efficiency',
      measuredValue: Number(sx.extractionEfficiencyPct.toFixed(1)),
      thresholdValue: thresholds.minSxCuRecoveryPct,
      comparator: '<',
      unit: '%',
      breached: sx.extractionEfficiencyPct < thresholds.minSxCuRecoveryPct,
      severity:
        sx.extractionEfficiencyPct < thresholds.minSxCuRecoveryPct - 5.0 ? 'CRITICAL' : 'WARNING',
      messageFr: `Rendement SX Cu (${sx.extractionEfficiencyPct.toFixed(1)}%) < ${thresholds.minSxCuRecoveryPct.toFixed(1)}%`,
      messageEn: `SX Cu efficiency (${sx.extractionEfficiencyPct.toFixed(1)}%) < ${thresholds.minSxCuRecoveryPct.toFixed(1)}%`,
    },
    {
      ruleId: 'CHK-SX-RAFF-CU',
      section: 'SX',
      unitId: 'U-300 SX',
      metal: 'Cu',
      parameterFr: 'Cu Résiduel Raffinat SX',
      parameterEn: 'SX Raffinate Residual Cu',
      measuredValue: Number(sx.raffinateCuGl.toFixed(2)),
      thresholdValue: thresholds.maxSxRaffinateCuGl,
      comparator: '>',
      unit: 'g/L',
      breached: sx.raffinateCuGl > thresholds.maxSxRaffinateCuGl,
      severity:
        sx.raffinateCuGl > thresholds.maxSxRaffinateCuGl * 1.4 ? 'CRITICAL' : 'WARNING',
      messageFr: `Fuite Cu raffinat SX (${sx.raffinateCuGl.toFixed(2)} g/L) > ${thresholds.maxSxRaffinateCuGl.toFixed(2)} g/L`,
      messageEn: `SX raffinate Cu (${sx.raffinateCuGl.toFixed(2)} g/L) > ${thresholds.maxSxRaffinateCuGl.toFixed(2)} g/L`,
    },
    ...(coSx && coSx.enabled
      ? [
          {
            ruleId: 'CHK-COSX-CO-REC',
            section: 'COSX' as const,
            unitId: 'U-510 Co-SX',
            metal: 'Co' as const,
            parameterFr: 'Extraction Cobalt SX (Cyanex 272)',
            parameterEn: 'Cobalt SX Extraction (Cyanex 272)',
            measuredValue: Number(coSx.coExtractionEfficiencyPct.toFixed(1)),
            thresholdValue: thresholds.minCoSxRecoveryPct,
            comparator: '<' as const,
            unit: '%',
            breached: coSx.coExtractionEfficiencyPct < thresholds.minCoSxRecoveryPct,
            severity:
              coSx.coExtractionEfficiencyPct < thresholds.minCoSxRecoveryPct - 5.0
                ? ('CRITICAL' as const)
                : ('WARNING' as const),
            messageFr: `Extraction Co-SX (${coSx.coExtractionEfficiencyPct.toFixed(1)}%) < ${thresholds.minCoSxRecoveryPct.toFixed(1)}%`,
            messageEn: `Co-SX extraction (${coSx.coExtractionEfficiencyPct.toFixed(1)}%) < ${thresholds.minCoSxRecoveryPct.toFixed(1)}%`,
          },
        ]
      : []),

    // 4. Electrowinning (U-400 EW)
    {
      ruleId: 'CHK-EW-ADV-CU',
      section: 'EW',
      unitId: 'U-400 EW',
      metal: 'Cu',
      parameterFr: 'Électrolyte Riche EW (Cu)',
      parameterEn: 'EW Advance Electrolyte Cu',
      measuredValue: Number(sx.advanceElectrolyteCuGl.toFixed(1)),
      thresholdValue: thresholds.minEwAdvanceCuGl,
      comparator: '<',
      unit: 'g/L',
      breached: sx.advanceElectrolyteCuGl < thresholds.minEwAdvanceCuGl,
      severity:
        sx.advanceElectrolyteCuGl < thresholds.minEwAdvanceCuGl - 5.0 ? 'CRITICAL' : 'WARNING',
      messageFr: `Électrolyte riche EW bas (${sx.advanceElectrolyteCuGl.toFixed(1)} g/L < ${thresholds.minEwAdvanceCuGl.toFixed(1)} g/L)`,
      messageEn: `Low EW advance Cu (${sx.advanceElectrolyteCuGl.toFixed(1)} g/L < ${thresholds.minEwAdvanceCuGl.toFixed(1)} g/L)`,
    },
    {
      ruleId: 'CHK-EW-SPENT-CU',
      section: 'EW',
      unitId: 'U-400 EW',
      metal: 'Cu',
      parameterFr: 'Électrolyte Épuisé EW (Cu)',
      parameterEn: 'EW Spent Electrolyte Cu',
      measuredValue: Number(sx.spentElectrolyteCuGl.toFixed(1)),
      thresholdValue: thresholds.minEwSpentCuGl,
      comparator: '<',
      unit: 'g/L',
      breached: sx.spentElectrolyteCuGl < thresholds.minEwSpentCuGl,
      severity:
        sx.spentElectrolyteCuGl < thresholds.minEwSpentCuGl - 4.0 ? 'CRITICAL' : 'WARNING',
      messageFr: `Électrolyte épuisé EW faible (${sx.spentElectrolyteCuGl.toFixed(1)} g/L < ${thresholds.minEwSpentCuGl.toFixed(1)} g/L)`,
      messageEn: `Low EW spent Cu (${sx.spentElectrolyteCuGl.toFixed(1)} g/L < ${thresholds.minEwSpentCuGl.toFixed(1)} g/L)`,
    },
    {
      ruleId: 'CHK-EW-CURR-EFF',
      section: 'EW',
      unitId: 'TR-401 EW',
      metal: 'Cu',
      parameterFr: 'Rendement Faradique / Redresseur EW',
      parameterEn: 'EW Current Efficiency / Rectifier',
      measuredValue: Number(ewEffMetric.toFixed(1)),
      thresholdValue: thresholds.minEwCurrentEffPct,
      comparator: '<',
      unit: '%',
      breached: ewEffMetric < thresholds.minEwCurrentEffPct,
      severity:
        !ew.rectifierRunning || ewEffMetric < thresholds.minEwCurrentEffPct - 6.0
          ? 'CRITICAL'
          : 'WARNING',
      messageFr: !ew.rectifierRunning
        ? 'Redresseur EW TR-401 hors ligne (0% dépôt cathodes Cu)'
        : `Rendement courant EW (${ewEffMetric.toFixed(1)}%) < ${thresholds.minEwCurrentEffPct.toFixed(1)}%`,
      messageEn: !ew.rectifierRunning
        ? 'EW Rectifier TR-401 offline (0% Cu cathode plating)'
        : `EW current efficiency (${ewEffMetric.toFixed(1)}%) < ${thresholds.minEwCurrentEffPct.toFixed(1)}%`,
    },

    // 5. Neutralization (TK-201..204)
    {
      ruleId: 'CHK-NEUT-EFF-CU',
      section: 'NEUT',
      unitId: 'TK-204',
      metal: 'Cu',
      parameterFr: 'Cu Dissous Effluent Neutralisation',
      parameterEn: 'Neutralization Effluent Dissolved Cu',
      measuredValue: Number(neutCuPpm.toFixed(2)),
      thresholdValue: thresholds.maxNeutEffluentCuPpm,
      comparator: '>',
      unit: 'ppm',
      breached: neutCuPpm > thresholds.maxNeutEffluentCuPpm,
      severity:
        neutCuPpm > thresholds.maxNeutEffluentCuPpm * 2.5 ? 'CRITICAL' : 'WARNING',
      messageFr: `Cu dissous TK-204 (${neutCuPpm.toFixed(2)} ppm) > norme ${thresholds.maxNeutEffluentCuPpm.toFixed(2)} ppm`,
      messageEn: `TK-204 dissolved Cu (${neutCuPpm.toFixed(2)} ppm) > ${thresholds.maxNeutEffluentCuPpm.toFixed(2)} ppm`,
    },
    {
      ruleId: 'CHK-NEUT-EFF-CO',
      section: 'NEUT',
      unitId: 'TK-204',
      metal: 'Co',
      parameterFr: 'Co Dissous Effluent Neutralisation',
      parameterEn: 'Neutralization Effluent Dissolved Co',
      measuredValue: Number(neutCoPpm.toFixed(2)),
      thresholdValue: thresholds.maxNeutEffluentCoPpm,
      comparator: '>',
      unit: 'ppm',
      breached: neutCoPpm > thresholds.maxNeutEffluentCoPpm,
      severity:
        neutCoPpm > thresholds.maxNeutEffluentCoPpm * 2.5 ? 'CRITICAL' : 'WARNING',
      messageFr: `Co dissous TK-204 (${neutCoPpm.toFixed(2)} ppm) > norme ${thresholds.maxNeutEffluentCoPpm.toFixed(2)} ppm`,
      messageEn: `TK-204 dissolved Co (${neutCoPpm.toFixed(2)} ppm) > ${thresholds.maxNeutEffluentCoPpm.toFixed(2)} ppm`,
    },

    // 6. Overall End-to-End Cu & Co Recovery
    {
      ruleId: 'CHK-PLANT-CU-REC',
      section: 'OVERALL',
      unitId: 'USINE Cu',
      metal: 'Cu',
      parameterFr: 'Récupération Globale Usine Cu',
      parameterEn: 'Overall Plant Cu Recovery',
      measuredValue: Number(fullPlant.overallCuRecoveryPct.toFixed(1)),
      thresholdValue: thresholds.minOverallCuRecoveryPct,
      comparator: '<',
      unit: '%',
      breached: fullPlant.overallCuRecoveryPct < thresholds.minOverallCuRecoveryPct,
      severity:
        fullPlant.overallCuRecoveryPct < thresholds.minOverallCuRecoveryPct - 5.0
          ? 'CRITICAL'
          : 'WARNING',
      messageFr: `Récupération globale Cu (${fullPlant.overallCuRecoveryPct.toFixed(1)}%) < ${thresholds.minOverallCuRecoveryPct.toFixed(1)}%`,
      messageEn: `Overall Cu recovery (${fullPlant.overallCuRecoveryPct.toFixed(1)}%) < ${thresholds.minOverallCuRecoveryPct.toFixed(1)}%`,
    },
    {
      ruleId: 'CHK-PLANT-CO-REC',
      section: 'OVERALL',
      unitId: 'USINE Co',
      metal: 'Co',
      parameterFr: 'Récupération Globale Usine Co',
      parameterEn: 'Overall Plant Co Recovery',
      measuredValue: Number(fullPlant.overallCoRecoveryPct.toFixed(1)),
      thresholdValue: thresholds.minOverallCoRecoveryPct,
      comparator: '<',
      unit: '%',
      breached: fullPlant.overallCoRecoveryPct < thresholds.minOverallCoRecoveryPct,
      severity:
        fullPlant.overallCoRecoveryPct < thresholds.minOverallCoRecoveryPct - 5.0
          ? 'CRITICAL'
          : 'WARNING',
      messageFr: `Récupération globale Co (${fullPlant.overallCoRecoveryPct.toFixed(1)}%) < ${thresholds.minOverallCoRecoveryPct.toFixed(1)}%`,
      messageEn: `Overall Co recovery (${fullPlant.overallCoRecoveryPct.toFixed(1)}%) < ${thresholds.minOverallCoRecoveryPct.toFixed(1)}%`,
    },
  ];

  return checks;
}
