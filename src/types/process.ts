export type Language = 'fr' | 'en';
export type Theme = 'dark' | 'light';

export type OperatingStatus = 'RUNNING' | 'STOPPED' | 'WARNING' | 'ALARM' | 'MAINTENANCE';
export type ControlMode = 'MANUAL' | 'AUTO';

export interface StreamState {
  id: string;
  name: string;
  nameEn: string;
  nameFr: string;
  from: string; // equipment id or 'BATTERY_LIMIT'
  to: string; // equipment id or 'BATTERY_LIMIT'
  totalFlowM3h: number; // m3/h
  solidsFlowTph: number; // t/h dry solids
  liquidFlowM3h: number; // m3/h liquid
  solidsDensityPct: number; // % solids w/w (e.g. 50%)
  liquidDensityTpm3: number; // t/m3 (typically ~1.05 for acidic sulfate solution)
  solidsSpecificGravity: number; // typically 2.8 - 3.2 for silicate/oxide ore
  cuConcentrationGl: number; // g/L dissolved Cu
  coConcentrationGl: number; // g/L dissolved Co
  freeAcidGl?: number; // g/L H2SO4
}

export interface FeedSectionState {
  id: string; // 'FEED-SEC'
  name: string;
  nameFr: string;
  nameEn: string;
  status: OperatingStatus;
  tankVolumeM3: number;
  tankLevelPct: number; // 0-100%
  agitatorRunning: boolean;
  agitatorPowerKw: number;
  agitatorRpm: number;
  slurryFeedPumpRunning: boolean;
  pumpRunning: boolean; // Ergonomic alias for slurryFeedPumpRunning
  slurryFeedPumpSpeedPct: number; // 0-100%
  feedFlowM3h: number;
  slurryFlowM3h: number; // Ergonomic alias for feedFlowM3h
  slurryDensitySg: number; // Slurry specific gravity e.g. 1.28
  feedSolidsTph: number;
  feedSolidsDensityPct: number;
  feedCuGl: number;
  feedCoGl: number;
  freeAcidGl: number; // g/L H2SO4
  temperatureC: number;
  primaryFlocculantDoseGpt: number;
  controlMode: ControlMode;
}

export interface NeutralizationTankState {
  id: string; // 'TK-201', 'TK-202', 'TK-203', 'TK-204'
  name: string;
  nameFr: string;
  roleFr?: string; // alias for French role label
  stageNumber: number; // 1 to 4
  volumeM3: number; // e.g. 450 m3
  tankLevelPct: number; // 0-100%
  agitatorRunning: boolean;
  agitatorPowerKw: number;
  agitatorRpm: number;

  // Operating & Chemistry
  controlMode: ControlMode; // 'AUTO' or 'MANUAL'
  targetPhSetpoint: number; // target pH setpoint (e.g. 4.2, 6.2, 8.0, 8.8)
  targetPh?: number; // alias
  currentPh: number; // measured online pH

  // Precipitant / Reagent Feed (Lime Milk Ca(OH)2 20%)
  precipitantType: 'LIME_MILK' | 'LIMESTONE';
  precipitantFlowM3h: number; // m3/h lime milk
  precipitantDosingKgH: number; // kg/h dry Ca(OH)2
  limeDosingRateKgH?: number; // alias
  precipitantDosingSetpointKgH: number; // manual dosing setpoint

  // Hydraulic Flows
  inflowM3h: number;
  outflowM3h: number;

  // Dissolved Species Concentrations (mg/L or ppm)
  freeAcidGl: number; // g/L H2SO4
  dissolvedCuPpm: number; // mg/L Cu
  dissolvedCoPpm: number; // mg/L Co
  dissolvedFePpm: number; // mg/L Fe
  dissolvedAlPpm: number; // mg/L Al

  // Reaction & Precipitation efficiencies in this stage
  stageCuPrecipPct: number;
  precipitationEfficiencyPct?: number; // alias
  stageCoPrecipPct: number;
  stageFePrecipPct: number;
  gypsumProducedTph: number; // CaSO4.2H2O precipitated
}

export interface NeutralizationSpeciesBalance {
  // Free Acid
  inflowAcidKgH: number;
  outflowAcidKgH: number;
  neutralizedAcidKgH: number;
  h2so4NeutralizedKgH?: number; // alias
  acidNeutralizationPct: number;

  // Copper Species (Cu2+)
  inflowCuKgH: number;
  outflowCuKgH: number;
  precipitatedCuKgH: number;
  cuPrecipitationPct: number;
  effluentCuPpm: number;

  // Cobalt Species (Co2+)
  inflowCoKgH: number;
  outflowCoKgH: number;
  precipitatedCoKgH: number;
  coPrecipitationPct: number;
  effluentCoPpm: number;

  // Iron Species (Fe3+/Fe2+)
  inflowFeKgH: number;
  precipitatedFeKgH: number;
  effluentFePpm: number;

  // Aluminum Species (Al3+)
  inflowAlKgH: number;
  precipitatedAlKgH: number;
  effluentAlPpm: number;

  // Solids & Precipitates Generation
  gypsumPrecipitatedTph: number; // CaSO4.2H2O
  gypsumProducedKgH?: number; // alias (kg/h)
  metalHydroxidesTph: number; // Cu(OH)2 + Co(OH)2 + Fe(OH)3 + Al(OH)3
  additionalSolidsTph: number;
  totalTailingsSolidsTph: number;

  // Reagent Consumption
  totalLimeMilkM3h: number;
  limeSlurryConsumedM3h?: number; // alias
  totalDryLimeKgH: number;
  limeConsumedPureKgH?: number; // alias
  specificLimeConsumptionKgPerTonne: number; // kg Ca(OH)2 / t dry ore
  specificLimeConsumptionKgPerM3: number; // kg Ca(OH)2 / m3 slurry

  // Environmental Compliance (TSF Discharge)
  environmentalCompliance: {
    cuCompliant: boolean; // < 0.5 ppm
    coCompliant: boolean; // < 1.0 ppm
    phCompliant: boolean; // 6.5 - 9.0
    feCompliant: boolean; // < 3.5 ppm
    allCompliant: boolean;
    complianceScorePct: number;
  };
}

export interface NeutralizationSectionState {
  id: string; // 'NEUT-SEC'
  name: string;
  nameFr: string;
  nameEn: string;
  status: OperatingStatus;

  // 4 Tanks in Cascade (TK-201, TK-202, TK-203, TK-204)
  tanks: NeutralizationTankState[];

  // Master / Global Controls
  masterControlMode: ControlMode;
  masterTargetPh: number; // final effluent target pH (e.g. 8.8)
  masterPrecipitantFlowM3h: number; // total lime milk across 4 tanks
  masterDryLimeKgH: number;

  // Inflow from CCD-07
  inflowM3h: number;
  inflowSolidsTph: number;
  inflowCuGl: number;
  inflowCoGl: number;
  inflowPh: number; // ~2.0

  // Chemical Species Mass Balance
  speciesBalance: NeutralizationSpeciesBalance;

  // Backward compatibility properties
  tankLevelPct: number; // Reactor tank level %
  limeMilkDensityPct: number; // e.g. 20% Ca(OH)2
  limeFeedRateM3h: number; // lime slurry addition
  limeDosingRateKgH: number; // Lime dosing in kg/h
  limeControlMode: ControlMode; // AUTO: controls pH to setpoint, MANUAL: fixed lime rate
  controlMode: ControlMode; // Alias for limeControlMode
  targetPhSetpoint: number; // target pH e.g. 8.0 (7.0 - 9.5)
  targetPh: number; // Alias for targetPhSetpoint
  currentPh: number; // measured pH in final reactor / discharge
  
  precipitatedCuPct: number; // % Cu precipitated as Cu(OH)2
  metalPrecipitationEfficiencyPct: number; // Alias for precipitatedCuPct
  precipitatedCoPct: number; // % Co precipitated as Co(OH)2
  precipitatedGypsumTph: number; // CaSO4.2H2O precipitated
  effluentCuPpm: number; // residual dissolved Cu in ppm (mg/L)
  effluentCoPpm: number; // residual dissolved Co in ppm (mg/L)
  
  agitator1Running: boolean;
  agitatorRunning: boolean; // Alias for agitator1Running
  agitator2Running: boolean;
  limePumpRunning: boolean; // Lime slurry injection pump status
  dischargePumpRunning: boolean;
  dischargePumpSpeedPct: number;
  tailingsDischargeM3h: number;
}

export interface DecanterState {
  id: string; // 'CCD-01' ... 'CCD-07'
  name: string;
  stageNumber: number;
  status: OperatingStatus;
  controlMode: ControlMode; // 'MANUAL' or 'AUTO'
  manualFlowSetpointM3h: number; // operator manual flow setpoint (m3/h)

  // Geometry & Physical Specifications
  diameterM: number; // m (default 22m)
  heightM: number; // m (cylindrical part 3.5m)
  coneAngleDeg: number; // deg (e.g. 10 deg)
  effectiveAreaM2: number; // m2
  totalVolumeM3: number; // m3 (~1200 m3)

  // Current Dynamic Inventory & Levels
  liquidVolumeM3: number; // m3
  solidsInventoryTonnes: number; // dry tonnes in bed
  bedLevelM: number; // mud bed interface level in m (0 - 4.0m)
  bedLevelSetpointM: number; // target bed level for AUTO controller (e.g. 1.8m)
  bedCompactionPct: number; // % solids w/w in compressed bed
  clarityNtu: number; // overflow clarity (NTU or ppm solids)

  // Rake & Mechanical
  rakeSpeedRpm: number; // rpm (0.05 - 0.2 rpm)
  rakeTorquePct: number; // % of rated torque (0 - 120%)
  rakeLiftMm: number; // mm rake elevation (0 - 600 mm)
  flocculantDoseGpt: number; // g/t dry solids

  // Pumps & Flow outputs
  underflowPumpRunning: boolean;
  underflowValveOpen?: boolean; // Isolation/pinch valve state (XV-01..XV-07)
  underflowPumpSpeedPct: number; // VFD % (0 - 100%)
  underflowTargetFlowM3h: number; // m3/h
  underflowActualFlowM3h: number; // m3/h
  underflowSolidsTph: number; // t/h
  underflowDensityPct: number; // % solids w/w (typical 48-52%)

  overflowFlowM3h: number; // m3/h
  overflowSolidsTph: number; // t/h (fine carryover)

  // Chemistry (Mixed liquor inside decanter)
  cuConcentrationGl: number; // g/L dissolved Cu
  coConcentrationGl: number; // g/L dissolved Co

  // Calculated stage indicators
  residenceTimeLiquidH: number; // hours
  residenceTimeSolidsH: number; // hours
  stageWashEfficiencyPct: number; // % (typically 95-98%)
}

export interface ProcessConfiguration {
  numberOfStages: number; // default 7
  feedStage: number; // default 1
  washStage: number; // default 7
  solidFlowDirection: 'FORWARD'; // 1 -> 7
  liquidFlowDirection: 'COUNTER_CURRENT'; // 7 -> 1
  nominalFeedSolidsTph: number; // 120 t/h
  nominalFeedSolidsPct: number; // 35 % w/w
  nominalWashFlowM3h: number; // 240 m3/h
  nominalFeedCuGl: number; // 18.5 g/L
  nominalFeedCoGl: number; // 3.2 g/L
}

export interface GlobalProcessInputs {
  feedSlurryFlowM3h: number; // m3/h
  feedFlowM3h?: number; // alias for feedSlurryFlowM3h (m3/h)
  feedSolidsTph: number; // t/h dry solids
  feedSolidsDensityPct: number; // % w/w
  feedCuGl: number; // g/L Cu
  feedCoGl: number; // g/L Co
  feedLiquidDensityTpm3: number; // 1.05 t/m3
  feedSolidsSG: number; // 2.9

  washWaterFlowM3h: number; // m3/h
  manualWashWaterFlowM3h?: number; // m3/h manual setpoint for wash water
  washControlMode?: ControlMode; // 'AUTO' (ratio-driven) or 'MANUAL' (fixed wash water flow)
  washWaterCuGl: number; // g/L (usually 0.05 or 0)
  washWaterCoGl: number; // g/L (usually 0.01 or 0)
  flocculantTotalKgH: number; // kg/h
}

export interface OverallRecoveryKPIs {
  cuRecoveryPct: number; // % dissolved copper extracted to PLS
  coRecoveryPct: number; // % dissolved cobalt extracted to PLS
  washRatio: number; // W / L_u (ratio wash solution to underflow entrained liquor)
  specificWashRatioM3PerTonne?: number; // W / T (m3 wash water per tonne dry solids)
  plsFlowM3h: number; // Overflow from CCD-01
  plsCuGl: number; // Cu in PLS
  plsCoGl: number; // Co in PLS
  plsCuTph: number; // t/h Cu metal to SX
  plsCoTph: number; // t/h Co metal
  tailingsUnderflowFlowM3h: number; // Underflow from CCD-07
  tailingsLiquidM3h?: number; // Underflow entrained liquor Lu (m3/h)
  tailingsSolidsTph: number;
  tailingsSolidsPct: number;
  tailingsCuLossGl: number; // Entrained Cu in tailings
  tailingsCuGl: number; // Ergonomic alias for tailingsCuLossGl
  tailingsCoLossGl: number;
  tailingsCuLossKgH: number; // kg/h Cu lost
  tailingsCoLossKgH: number; // kg/h Co lost
}

export interface MassBalanceValidation {
  solidsBalanceErrorTph: number;
  solidsBalanceErrorPct: number;
  liquidBalanceErrorM3h: number;
  liquidBalanceErrorPct: number;
  cuBalanceErrorKgH: number;
  cuBalanceErrorPct: number;
  coBalanceErrorKgH: number;
  coBalanceErrorPct: number;
  isValid: boolean;
  statusText: string;
  tolerancePct: number; // e.g. 1.0%
}

export interface LeachingTankState {
  id: string; // 'LT-101', 'LT-102', 'LT-103', 'LT-104'
  name: string;
  nameFr: string;
  roleFr: string;
  roleEn: string;
  stageNumber: number; // 1 to 4
  volumeM3: number;
  tankLevelPct: number;
  agitatorRunning: boolean;
  agitatorPowerKw: number;
  agitatorRpm: number;
  controlMode: ControlMode;
  targetPhSetpoint: number;
  currentPh: number;
  acidDosingKgH: number; // H2SO4 dosing rate kg/h
  precipitantDosingKgH: number; // SMBS / pH trim reagent dosing rate kg/h
  precipitantType: 'H2SO4' | 'SMBS' | 'LIMESTONE';
  inflowM3h: number;
  outflowM3h: number;
  temperatureC: number;
  orpMv: number;
  cuDissolvedGl: number;
  coDissolvedGl: number;
  stageCuExtractionPct: number;
  stageCoExtractionPct: number;
}

export interface FlotationSectionState {
  id: string; // 'U-050'
  status: OperatingStatus;
  controlMode: ControlMode;
  flotationEnabled: boolean; // false = direct bypass of flotation concentrator
  romSolidsTph: number; // Run-of-Mine ore feed t/h
  massPullPct: number; // % mass pull to concentrate (e.g. 22.0%)
  concentrateTph: number; // Total Cu/Co concentrate t/h (U-100 main + U-300F cleaner)
  concentrateToLeachTph: number; // Concentrate t/h sent to U-100 Leach + CCD
  concentrateToFlotSxTph: number; // High-grade cleaner concentrate t/h sent to U-300F Flash Leach + Flotation-SX
  flotationTailingsTph: number; // Barren flotation tailings t/h
  romGradeCuPct: number;
  romGradeCoPct: number;
  concentrateGradeCuPct: number;
  concentrateGradeCoPct: number;
  collectorDosingGpt: number; // PAX (g/t ROM)
  sulfidizerDosingGpt: number; // NaHS (g/t ROM)
  frotherDosingGpt: number; // MIBC (g/t ROM)
  pulpPhSetpoint: number;
  currentPulpPh: number;
  airFlowRateM3h: number;
  rougherCuRecPct: number;
  scavengerCuRecPct: number;
  cleanerCuRecPct: number;
  flotationCuRecoveryPct: number;
  flotationCoRecoveryPct: number;
  flotationPowerMw: number;
}

export interface FiltrationSectionState {
  id: string; // 'U-080'
  status: OperatingStatus;
  controlMode: ControlMode;
  filtrationEnabled: boolean;
  feedSlurryM3h: number;
  feedSolidsTph: number;
  feedSolidsPct: number;
  cakeMoisturePct: number;
  cakeSolidsPct: number;
  cakeToLeachTph: number;
  cakeToFlotSxTph: number;
  filtrateRecoveredM3h: number;
  filtrateRecoveryPct: number;
  filterPressureBar: number;
  clothWashM3h: number;
  filtrationPowerMw: number;
}

export interface LeachingSectionState {
  status: OperatingStatus;
  controlMode: ControlMode;
  crushingMillingThroughputTph: number;
  p80Microns: number;
  oreGradeCuPct: number;
  oreGradeCoPct: number;
  acidAdditionKgPerTonne: number;
  acidConsumptionKgH: number;
  leachCuExtractionPct: number;
  leachCoExtractionPct: number;
  effectiveCuExtractionPct?: number;
  effectiveCoExtractionPct?: number;
  leachTemperatureC: number;
  orpMv: number;
  smbsDosingKgH: number;
  freeAcidOutGl: number;
  residenceTimeH: number;
  tanks: LeachingTankState[];
}

export interface SxStageDetail {
  stageId: string;
  nameFr: string;
  nameEn: string;
  stageType: 'EXTRACTION' | 'SCRUBBING' | 'STRIPPING';
  oaRatio: number;
  efficiencyPct: number;
  aqInGl: number;
  aqOutGl: number;
  orgInGl: number;
  orgOutGl: number;
}

export interface FlotationSxSubState {
  enabled: boolean;
  status: OperatingStatus;
  concentrateFeedTph: number;
  flashLeachCuRecPct: number;
  flashLeachCoRecPct: number;
  inflowM3h: number;
  inflowCuGl: number;
  inflowCoGl: number;
  oaRatio: number;
  extractantVolPct: number;
  strippingAcidGl: number;
  stripOaRatio: number;
  extractionEfficiencyPct: number;
  stripEfficiencyPct: number;
  loadedOrganicCuGl: number;
  barrenOrganicCuGl: number;
  raffinateFlowM3h: number;
  raffinateCuGl: number;
  raffinateCoGl: number;
  advanceElectrolyteFlowM3h: number;
  advanceElectrolyteCuGl: number;
  cuTransferredTph: number;
  stages: SxStageDetail[];
}

export interface CobaltSxSubState {
  enabled: boolean;
  status: OperatingStatus;
  inflowM3h: number;
  inflowCoGl: number;
  inflowCuGl: number;
  extractantName: 'Cyanex 272';
  extractantVolPct: number;
  oaRatio: number;
  operatingPh: number;
  strippingAcidGl: number;
  stripOaRatio: number;
  coExtractionEfficiencyPct: number;
  coStripEfficiencyPct: number;
  loadedOrganicCoGl: number;
  barrenOrganicCoGl: number;
  raffinateFlowM3h: number;
  raffinateCoGl: number;
  stripLiquorFlowM3h: number;
  stripLiquorCoGl: number;
  coTransferredKgH: number;
  stages: SxStageDetail[];
}

export interface SxSectionState {
  status: OperatingStatus;
  plsInflowM3h: number;
  plsCuGl: number;
  plsCoGl: number;
  extractionEfficiencyPct: number;
  oaRatio: number;
  extractantVolPct: number;
  strippingAcidGl?: number;
  stripOaRatio?: number;
  stripEfficiencyPct?: number;
  loadedOrganicCuGl?: number;
  barrenOrganicCuGl?: number;
  raffinateFlowM3h: number;
  raffinateCuGl: number;
  raffinateCoGl: number;
  raffinateAcidGl: number;
  raffinateBleedPct: number; // % of raffinate bled to Cobalt circuit
  advanceElectrolyteFlowM3h: number;
  advanceElectrolyteCuGl: number;
  spentElectrolyteCuGl: number;
  cuTransferredTph: number;
  totalCuTransferredTph?: number;
  copperStages?: SxStageDetail[];
  flotationSx?: FlotationSxSubState;
  cobaltSx?: CobaltSxSubState;
}

export interface EwSectionState {
  status: OperatingStatus;
  rectifierRunning: boolean;
  currentDensityAm2: number;
  currentEfficiencyPct: number;
  ewPlatingYieldPct?: number;
  activeCellsCount: number;
  cellVoltageV: number;
  rectifierPowerMw: number;
  specificEnergyKwhPerKg: number;
  cathodeCuProductionTph: number;
  cathodeCuProductionTpd: number;
  cathodePurityPct: number;
  acidMistSuppressionOn: boolean;
}

export interface CobaltCircuitState {
  status: OperatingStatus;
  bleedInflowM3h: number;
  inflowCoGl: number;
  inflowCuGl: number;
  impurityRemovalPh: number;
  impurityCopperRemovedPct: number;
  coPrecipitationPh: number;
  reagentType: 'MgO' | 'Ca(OH)2';
  reagentConsumptionKgH: number;
  coPrecipitationYieldPct: number;
  cobaltCakeCoPct: number;
  cobaltCakeMoisturePct: number;
  coMetalProductionTph: number;
  coMetalProductionTpd: number;
  coHydroxideCakeTpd: number;
  barrenLiquorFlowM3h: number;
  barrenCoPpm: number;
}

export interface CobaltFiltrationDryingState {
  id: 'U-520';
  status: OperatingStatus;
  controlMode: ControlMode;
  filtrationEnabled: boolean;
  dryerRunning: boolean;
  feedSlurryM3h: number;
  feedSolidsTph: number;
  thickenerUnderflowPct: number;
  filterPressureBar: number;
  cakeWashWaterRatio: number;
  cakeWashWaterM3h: number;
  washedCakeMoisturePct: number;
  dryerTemperatureC: number;
  targetDriedMoisturePct: number;
  driedCakeMoisturePct: number;
  driedCakeSolidsPct: number;
  driedCakeProductionTph: number;
  driedCakeProductionTpd: number;
  dryBasisCakeTpd: number;
  evaporatedWaterTph: number;
  filtrateRecoveredM3h: number;
  cobaltBaggedGradePct: number;
  baggingRateBagsPerHour: number;
  filtrationDryingPowerMw: number;
  dryerThermalPowerMw: number;
  dryerSteamConsumptionKgH: number;
}

export interface SolutionPondItem {
  id: 'BP-PLS' | 'BP-RAF' | 'BP-ORS' | 'BP-EAU';
  nameFr: string;
  nameEn: string;
  capacityM3: number;
  volumeM3: number;
  levelPct: number;
  inflowM3h: number;
  outflowM3h: number;
  cuGl: number;
  coGl: number;
  freeAcidGl: number;
  ph: number;
  tdsPpm: number;
  status: OperatingStatus;
}

export interface SolutionPondsState {
  status: OperatingStatus;
  plsPondTransferPumpOn: boolean;
  raffinateReturnPumpOn: boolean;
  emergencyReturnPumpOn: boolean;
  processWaterSupplyPumpOn: boolean;
  emergencyStormInflowM3h: number;
  emergencyBleedToWtpM3h: number;
  rawWaterMakeupM3h: number;
  ponds: SolutionPondItem[];
}

export interface WaterTreatmentState {
  status: OperatingStatus;
  controlMode: ControlMode;
  roSkidRunning: boolean;
  clarifierRunning: boolean;
  tsfDecantReclaimFlowM3h: number;
  cobaltBarrenToWtpPct: number;
  cobaltBarrenInflowM3h: number;
  stormPondInflowM3h: number;
  totalWtpInflowM3h: number;
  coagulantDosingPpm: number;
  flocculantDosingPpm: number;
  clarifierPhSetpoint: number;
  clarifierCurrentPh: number;
  clarifierSludgeBleedM3h: number;
  filterTurbidityNtu: number;
  filterDpBar: number;
  roRecoveryPct: number;
  roFeedPressureBar: number;
  roSaltRejectionPct: number;
  treatedPermeateFlowM3h: number;
  roBrineRejectFlowM3h: number;
  treatedCuPpm: number;
  treatedCoPpm: number;
  treatedTdsPpm: number;
  treatedPh: number;
  recycleToWashPondM3h: number;
  environmentalDischargeM3h: number;
  dischargeCompliant: boolean;
  totalWaterReclaimPct: number;
  freshWaterSavingsPct: number;
  specificWaterM3PerTonne: number;
  waterTreatmentPowerMw: number;
}

export interface IronMnRemovalState {
  status: OperatingStatus;
  controlMode: ControlMode;
  inflowM3h: number;
  inflowFeGl: number;
  inflowMnGl: number;
  inflowAlGl: number;
  inflowCuGl: number;
  inflowCoGl: number;

  // Stage 1: Déferrage (Fe2+ -> Fe3+ oxidation + Fe(OH)3 / Al / Cu precipitation)
  feClarifierRunning: boolean;
  deironingPhSetpoint: number; // ~3.8 - 4.4 (nominal 4.15)
  deironingCurrentPh: number;
  limestoneDosingKgH: number; // CaCO3 kg/h
  airSpargingNm3h: number; // Oxidation air Nm3/h
  feRemovalPct: number;
  outletFePpm: number;

  // Stage 2: Démanganésage (Mn2+ -> MnO2 oxidative precipitation with SO2/Air + Lime)
  mnClarifierRunning: boolean;
  demanganizationPhSetpoint: number; // ~5.0 - 5.8 (nominal 5.35)
  demanganizationCurrentPh: number;
  so2AirDosingKgH: number; // SO2/SMBS oxidant kg/h
  limeDosingKgH: number; // Ca(OH)2 kg/h
  mnRemovalPct: number;
  outletMnPpm: number;
  outletCuPpm: number;

  // Co-precipitation & Downstream Purified Cobalt Liquor
  coCoPrecipitationLossPct: number;
  purifiedOutflowM3h: number;
  purifiedCoGl: number;
  feMnSludgeTpd: number;
}

export interface HarmonizedRecoveryChain {
  // Ore to Concentrate (U-050)
  flotationCuPct: number;
  flotationCoPct: number;

  // Main Hydrometallurgical Path (U-100 Leach -> CCD -> U-300 Cu-SX -> EW)
  leachCuPct: number;
  leachCoPct: number;
  ccdCuPct: number;
  ccdCoPct: number;
  cuSxPct: number;
  ewPlatingCuPct: number;

  // Parallel Flotation-SX Path (U-300F)
  flotationSxCuPct: number;
  flotationSxShareOfCuCathodePct: number;

  // Cobalt Purification & SX Path (U-450 -> U-510 -> U-500)
  feMnCoRetainedPct: number;
  coSxPct: number;
  coPrecipPct: number;
  coBleedSplitPct: number;

  // Cumulative Benchmarks
  concentrateToMetalCuPct: number; // Weighted Cu recovery from Concentrates -> Cathodes
  oreToMetalCuPct: number; // Harmonized Overall Cu Recovery (ROM -> Cathodes)
  concentrateToMetalCoPct: number; // Hydromet stage chain Co recovery on routed stream
  oreToMetalCoPct: number; // Harmonized Overall Co Recovery (Flot * Hydromet Co chain)

  // Absolute Mass Flow Reconciliation (t/h)
  romCuTph: number;
  concentrateCuTph: number;
  cathodeCuTph: number;
  romCoTph: number;
  concentrateCoTph: number;
  coMetalTph: number;
  coMassBalanceClosurePct: number; // 100.0% exact conservation check across U-450/U-510/U-500
}

export interface FullPlantState {
  flotation?: FlotationSectionState;
  filtration?: FiltrationSectionState;
  leaching: LeachingSectionState;
  sx: SxSectionState;
  ew: EwSectionState;
  ironMnRemoval?: IronMnRemovalState;
  cobalt: CobaltCircuitState;
  cobaltFiltration?: CobaltFiltrationDryingState;
  solutionPonds: SolutionPondsState;
  waterTreatment: WaterTreatmentState;
  recoveryChain?: HarmonizedRecoveryChain;
  overallCuRecoveryPct: number;
  overallCoRecoveryPct: number;
  totalPlantPowerMw: number;
}

