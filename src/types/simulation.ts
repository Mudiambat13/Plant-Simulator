import {
  DecanterState,
  GlobalProcessInputs,
  OverallRecoveryKPIs,
  MassBalanceValidation,
  StreamState,
  FeedSectionState,
  NeutralizationSectionState,
  FullPlantState
} from './process';
import { Alarm } from './alarms';

export interface TrendDataPoint {
  timeSeconds: number;
  timeFormatted: string; // "HH:MM:SS"
  feedFlowM3h: number;
  feedSolidsTph: number;
  washFlowM3h: number;
  washRatio: number;
  cuRecoveryPct: number;
  coRecoveryPct: number;
  plsCuGl: number;
  tailingsCuGl: number;
  cuLossKgH: number;
  massBalanceErrorPct: number;
  decanterLevels: number[]; // 7 decanters
  decanterTorques: number[]; // 7 decanters
  decanterCu: number[]; // 7 decanters
  decanterCo: number[]; // 7 decanters
  underflowFlows: number[]; // 7 decanters
  overflowFlows: number[]; // 7 decanters
  neutralizationPh?: number;
  limeFlowM3h?: number;
}

export interface SimulationEvent {
  id: string;
  simTimeSeconds: number;
  timestamp: string;
  type: 'USER_ACTION' | 'SCENARIO_TRIGGER' | 'ALARM_TRIGGER' | 'SYSTEM' | 'AUTO_CONTROL';
  messageFr: string;
  messageEn: string;
  parameterName?: string;
  oldValue?: number | string;
  newValue?: number | string;
  unit?: string;
}

export interface SimulationSnapshot {
  id: string;
  name: string;
  simTimeSeconds: number;
  timestamp: string;
  inputs: GlobalProcessInputs;
  decanters: DecanterState[];
  feedSection?: FeedSectionState;
  neutralizationSection?: NeutralizationSectionState;
  masterAutoRatioEnabled?: boolean;
  targetWashRatio?: number;
  activeScenarioId: string | null;
}

export interface SimulationState {
  isRunning: boolean;
  simTimeSeconds: number; // simulated seconds elapsed
  speedMultiplier: number; // 0.5x, 1x, 2x, 5x, 10x
  timeStepSeconds: number; // ODE dt (typically 5s - 15s)
  inputs: GlobalProcessInputs;
  feedSection: FeedSectionState;
  decanters: DecanterState[];
  neutralizationSection: NeutralizationSectionState;
  fullPlant: FullPlantState;
  masterAutoRatioEnabled: boolean; // Automatic mode: set a ratio and everything runs automatically
  targetWashRatio: number; // Target wash ratio W/Lu (e.g. 1.25)
  targetUnderflowDensityPct: number; // Target underflow density (e.g. 50.0%)
  streams: StreamState[];
  kpis: OverallRecoveryKPIs;
  massBalance: MassBalanceValidation;
  alarms: Alarm[];
  alarmHistory: Alarm[];
  events: SimulationEvent[];
  trendHistory: TrendDataPoint[];
  activeScenarioId: string | null;
  snapshots: SimulationSnapshot[];
}

export interface ProcessPresetTankSetpoint {
  id: string;
  controlMode: 'MANUAL' | 'AUTO';
  targetPhSetpoint: number;
  dosingRateKgH: number;
  secondaryDosingKgH?: number;
  precipitantType?: string;
  agitatorRunning: boolean;
}

export interface ProcessPresetDecanterSetpoint {
  id: string;
  controlMode: 'MANUAL' | 'AUTO';
  bedLevelSetpointM: number;
  manualFlowSetpointM3h: number;
  flocculantDoseGpt: number;
  underflowPumpRunning: boolean;
}

export interface ProcessPresetSetpoints {
  masterAutoRatioEnabled: boolean;
  targetWashRatio: number;
  targetUnderflowDensityPct: number;
  feedFlowM3h: number;
  feedSolidsDensityPct: number;
  feedCuGl: number;
  feedCoGl: number;
  washWaterFlowM3h: number;
  flocculantTotalKgH: number;
  feedControlMode: 'MANUAL' | 'AUTO';
  feedPumpRunning: boolean;
  feedFlocculantGpt: number;
  feedFreeAcidGl: number;
  leachControlMode: 'MANUAL' | 'AUTO';
  leachAcidAdditionKgPerTonne: number;
  leachSmbsDosingKgH: number;
  leachTemperatureC: number;
  leachP80Microns: number;
  leachTanks: ProcessPresetTankSetpoint[];
  decanters: ProcessPresetDecanterSetpoint[];
  neutMasterControlMode: 'MANUAL' | 'AUTO';
  neutMasterTargetPh: number;
  neutLimeFeedRateM3h: number;
  neutLimeDosingRateKgH: number;
  neutTanks: ProcessPresetTankSetpoint[];
  // Flotation U-050 (optional for backward compatibility with stored presets)
  flotationEnabled?: boolean;
  flotationMassPullPct?: number;
  flotationCollectorGpt?: number;
  flotationSulfidizerGpt?: number;
  flotationFrotherGpt?: number;
  flotationPulpPh?: number;
  flotationAirFlowM3h?: number;

  sxOaRatio: number;
  sxExtractantVolPct: number;
  sxExtractionEfficiencyPct: number;
  sxRaffinateBleedPct: number;
  sxStrippingAcidGl?: number;
  sxStripOaRatio?: number;
  flotationSxEnabled?: boolean;
  flotationSxOaRatio?: number;
  flotationSxExtractantVolPct?: number;
  flotationSxStrippingAcidGl?: number;
  cobaltSxEnabled?: boolean;
  cobaltSxOaRatio?: number;
  cobaltSxCyanexPct?: number;
  cobaltSxOperatingPh?: number;
  cobaltSxStrippingAcidGl?: number;
  ewRectifierRunning: boolean;
  ewCurrentDensityAm2: number;
  ewCurrentEfficiencyPct: number;
  ewActiveCellsCount: number;
  ewAcidMistSuppressionOn: boolean;
  cobaltReagentType: 'MgO' | 'Ca(OH)2';
  cobaltImpurityRemovalPh: number;
  cobaltCoPrecipitationPh: number;
  cobaltCakeCoPct: number;
  cobaltCakeMoisturePct: number;
  cobaltFiltrationEnabled?: boolean;
  cobaltDryerRunning?: boolean;
  cobaltFilterPressureBar?: number;
  cobaltDryerTemperatureC?: number;
  cobaltTargetDriedMoisturePct?: number;
}

export interface ProcessPresetResults {
  flotationCuRecoveryPct?: number;
  flotationCoRecoveryPct?: number;
  ccdCuRecoveryPct: number;
  ccdCoRecoveryPct: number;
  overallCuRecoveryPct: number;
  overallCoRecoveryPct: number;
  washRatio: number;
  plsFlowM3h: number;
  plsCuGl: number;
  plsCoGl: number;
  tailingsCuLossGl: number;
  tailingsCoLossGl: number;
  tailingsCuLossKgH: number;
  cathodeCuTpd: number;
  coMetalTpd: number;
  coHydroxideCakeTpd: number;
  leachAcidConsumptionKgH: number;
  neutFinalPh: number;
  neutDryLimeKgH: number;
  neutEffluentCuPpm: number;
  neutEffluentCoPpm: number;
  totalPlantPowerMw: number;
  neutGypsumTph: number;
  massBalanceErrorPct: number;
}

export interface ProcessPreset {
  id: string;
  name: string;
  notes?: string;
  createdAt: string;
  simTimeSeconds: number;
  isBuiltIn?: boolean;
  setpoints: ProcessPresetSetpoints;
  results: ProcessPresetResults;
}

