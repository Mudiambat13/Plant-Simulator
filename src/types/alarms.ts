export type AlarmSeverity = 'CRITICAL' | 'WARNING' | 'INFORMATION';
export type AlarmCategory =
  | 'PROCESS'
  | 'HYDRAULIC'
  | 'EQUIPMENT'
  | 'MODEL_VALIDATION'
  | 'INPUT_VALIDATION'
  | 'SIMULATION_WARNING';

export interface Alarm {
  id: string;
  timestamp: string;
  simTimeSeconds: number;
  equipmentId: string; // e.g. 'CCD-04' or 'CIRCUIT'
  equipmentName: string;
  category: AlarmCategory;
  severity: AlarmSeverity;
  description: string;
  descriptionFr: string;
  triggerCondition: string;
  currentValue: number;
  threshold: number;
  unit: string;
  acknowledged: boolean;
  acknowledgedAt?: string;
  cleared: boolean;
  clearedAt?: string;
}

export interface AlarmFilter {
  severity?: AlarmSeverity | 'ALL';
  category?: AlarmCategory | 'ALL';
  acknowledged?: boolean | 'ALL';
  equipmentId?: string | 'ALL';
}

export type ProcessUnitSection = 'FLOT' | 'LEACH' | 'CCD' | 'SX' | 'COSX' | 'EW' | 'NEUT' | 'OVERALL';

export interface RecoveryThresholdConfig {
  // Flotation (U-050)
  minFlotationCuRecoveryPct: number;
  minFlotationCoRecoveryPct: number;

  // 7-Stage CCD Recovery & Concentrations
  minCcdCuRecoveryPct: number;
  minCcdCoRecoveryPct: number;
  minPlsCuGl: number;
  maxCcd7TailingsCuGl: number;
  maxCcd7TailingsCoGl: number;

  // Leaching (LT-101..104)
  minLeachCuRecoveryPct: number;
  minLeachCoRecoveryPct: number;
  minLeachOutletCuGl: number;

  // Solvent Extraction (Cu-SX U-300 & Co-SX U-510)
  minSxCuRecoveryPct: number;
  maxSxRaffinateCuGl: number;
  minCoSxRecoveryPct: number;

  // Electrowinning (EW)
  minEwAdvanceCuGl: number;
  minEwSpentCuGl: number;
  minEwCurrentEffPct: number;

  // Neutralization (TK-201..204)
  maxNeutEffluentCuPpm: number;
  maxNeutEffluentCoPpm: number;

  // Overall End-to-End Plant Recovery
  minOverallCuRecoveryPct: number;
  minOverallCoRecoveryPct: number;
}

export interface ProcessAlertLogEntry {
  id: string;
  ruleId: string;
  section: ProcessUnitSection;
  unitId: string;
  metal: 'Cu' | 'Co' | 'Cu/Co';
  severity: AlarmSeverity;
  parameterFr: string;
  parameterEn: string;
  messageFr: string;
  messageEn: string;
  measuredValue: number;
  thresholdValue: number;
  comparator: '<' | '>';
  unit: string;
  timestamp: string;
  simTimeSeconds: number;
  active: boolean;
  acknowledged: boolean;
  resolvedAt?: string;
}

