import {
  DecanterState,
  GlobalProcessInputs,
  StreamState,
  FeedSectionState,
  NeutralizationSectionState,
  FullPlantState,
} from '../types/process';
import { Alarm } from '../types/alarms';
import { SimulationState, TrendDataPoint, SimulationEvent } from '../types/simulation';
import { calculateMassBalanceAndKPIs, calculateNeutralizationSpeciesBalance } from './massBalance';
import {
  createDefaultDecanters,
  DEFAULT_CONFIG,
  DEFAULT_GLOBAL_INPUTS,
  createDefaultFeedSection,
  createDefaultNeutralizationSection,
  createDefaultFullPlantState,
} from './defaultState';

export const createInitialSimulationState = (): SimulationState => {
  const decanters = createDefaultDecanters();
  const inputs = { ...DEFAULT_GLOBAL_INPUTS };
  const feedSection = createDefaultFeedSection();
  const neutralizationSection = createDefaultNeutralizationSection();
  const fullPlant = createDefaultFullPlantState();
  const { kpis, validation } = calculateMassBalanceAndKPIs(inputs, decanters);
  const streams = generateStreamStates(inputs, decanters, feedSection, neutralizationSection);

  const initialTrendPoint: TrendDataPoint = {
    timeSeconds: 0,
    timeFormatted: '00:00:00',
    feedFlowM3h: inputs.feedSlurryFlowM3h,
    feedSolidsTph: inputs.feedSolidsTph,
    washFlowM3h: inputs.washWaterFlowM3h,
    washRatio: kpis.washRatio,
    cuRecoveryPct: kpis.cuRecoveryPct,
    coRecoveryPct: kpis.coRecoveryPct,
    plsCuGl: kpis.plsCuGl,
    tailingsCuGl: kpis.tailingsCuLossGl,
    cuLossKgH: kpis.tailingsCuLossKgH,
    massBalanceErrorPct: Math.max(validation.solidsBalanceErrorPct, validation.cuBalanceErrorPct),
    decanterLevels: decanters.map(d => d.bedLevelM),
    decanterTorques: decanters.map(d => d.rakeTorquePct),
    decanterCu: decanters.map(d => d.cuConcentrationGl),
    decanterCo: decanters.map(d => d.coConcentrationGl),
    underflowFlows: decanters.map(d => d.underflowActualFlowM3h),
    overflowFlows: decanters.map(d => d.overflowFlowM3h),
    neutralizationPh: neutralizationSection.currentPh,
    limeFlowM3h: neutralizationSection.limeFeedRateM3h,
  };

  return {
    isRunning: true,
    simTimeSeconds: 0,
    speedMultiplier: 1.0,
    timeStepSeconds: 5.0, // 5 simulated seconds per tick
    inputs,
    feedSection,
    decanters,
    neutralizationSection,
    fullPlant: updateFullPlantMetrics(fullPlant, inputs, feedSection, kpis, neutralizationSection),
    masterAutoRatioEnabled: true,
    targetWashRatio: 1.65,
    targetUnderflowDensityPct: 50.0,
    streams,
    kpis,
    massBalance: validation,
    alarms: [],
    alarmHistory: [],
    events: [
      {
        id: 'evt-init',
        simTimeSeconds: 0,
        timestamp: new Date().toLocaleTimeString(),
        type: 'SYSTEM',
        messageFr: 'Démarrage du simulateur CCD 7 Étages avec Sections Alimentation et Neutralisation intégrées.',
        messageEn: 'Started 7-Stage CCD Simulator with integrated Feed & Neutralization Sections.',
      },
    ],
    trendHistory: [initialTrendPoint],
    activeScenarioId: null,
    snapshots: [],
  };
};

export const generateStreamStates = (
  inputs: GlobalProcessInputs,
  decanters: DecanterState[],
  feedSection?: FeedSectionState,
  neutralizationSection?: NeutralizationSectionState
): StreamState[] => {
  const streams: StreamState[] = [];

  // Feed slurry into CCD-01 from TK-101
  const feedSolidsFrac = inputs.feedSolidsDensityPct / 100;
  const feedLiquidTph = inputs.feedSolidsTph * (1 - feedSolidsFrac) / feedSolidsFrac;
  const feedLiquidM3h = feedLiquidTph / inputs.feedLiquidDensityTpm3;

  streams.push({
    id: 'STR-FEED',
    name: 'Alimentation Pulpe Minerai',
    nameFr: 'Pulpe d\'Alimentation Préparée',
    nameEn: 'Prepared Feed Slurry',
    from: feedSection ? 'TK-101 (Section Alimentation)' : 'BROYAGE_LIXIVIATION',
    to: 'CCD-01',
    totalFlowM3h: inputs.feedSlurryFlowM3h,
    solidsFlowTph: inputs.feedSolidsTph,
    liquidFlowM3h: feedLiquidM3h,
    solidsDensityPct: inputs.feedSolidsDensityPct,
    liquidDensityTpm3: inputs.feedLiquidDensityTpm3,
    solidsSpecificGravity: inputs.feedSolidsSG,
    cuConcentrationGl: inputs.feedCuGl,
    coConcentrationGl: inputs.feedCoGl,
  });

  // Fresh wash water into CCD-07
  streams.push({
    id: 'STR-WASH',
    name: 'Eau de Lavage Fraîche',
    nameFr: 'Eau / Solution de Lavage',
    nameEn: 'Fresh Wash Water',
    from: 'RESERVOIR_EAU',
    to: 'CCD-07',
    totalFlowM3h: inputs.washWaterFlowM3h,
    solidsFlowTph: 0,
    liquidFlowM3h: inputs.washWaterFlowM3h,
    solidsDensityPct: 0,
    liquidDensityTpm3: 1.0,
    solidsSpecificGravity: 2.9,
    cuConcentrationGl: inputs.washWaterCuGl,
    coConcentrationGl: inputs.washWaterCoGl,
  });

  // Overflows (Liquid moving counter-current: 7->6->5->4->3->2->1->PLS)
  decanters.forEach((d, idx) => {
    const isStage1 = d.stageNumber === 1;
    const target = isStage1 ? 'SX_EXTRACTION_SOLVANT' : `CCD-0${d.stageNumber - 1}`;
    streams.push({
      id: `STR-OVF-0${d.stageNumber}`,
      name: isStage1 ? 'Solution Imprégnée Riche (PLS)' : `Surverse CCD-0${d.stageNumber}`,
      nameFr: isStage1 ? 'Solution Riche PLS vers SX' : `Surverse CCD-0${d.stageNumber}`,
      nameEn: isStage1 ? 'Pregnant Leach Solution (PLS)' : `Overflow CCD-0${d.stageNumber}`,
      from: d.id,
      to: target,
      totalFlowM3h: d.overflowFlowM3h,
      solidsFlowTph: d.overflowSolidsTph,
      liquidFlowM3h: d.overflowFlowM3h,
      solidsDensityPct: (d.overflowSolidsTph / (d.overflowFlowM3h * 1.05)) * 100,
      liquidDensityTpm3: 1.05,
      solidsSpecificGravity: 2.9,
      cuConcentrationGl: d.cuConcentrationGl,
      coConcentrationGl: d.coConcentrationGl,
    });
  });

  // Underflows (Solids moving forward: 1->2->3->4->5->6->7->Tailings/Neutralization)
  decanters.forEach((d, idx) => {
    const isStage7 = d.stageNumber === 7;
    const target = isStage7
      ? (neutralizationSection ? 'TK-201 (Neutralisation)' : 'PARC_A_RESIDUS')
      : `CCD-0${d.stageNumber + 1}`;
    const densFrac = d.underflowDensityPct / 100;
    const liqTph = d.underflowSolidsTph * (1 - densFrac) / densFrac;
    const liqM3h = liqTph / 1.05;

    streams.push({
      id: `STR-UND-0${d.stageNumber}`,
      name: isStage7 ? 'Résidu CCD-07 vers Neutralisation' : `Sousverse CCD-0${d.stageNumber}`,
      nameFr: isStage7 ? 'Sousverse CCD-07 vers Neutralisation' : `Sousverse CCD-0${d.stageNumber}`,
      nameEn: isStage7 ? 'CCD-07 Underflow to Neutralization' : `Underflow CCD-0${d.stageNumber}`,
      from: d.id,
      to: target,
      totalFlowM3h: d.underflowActualFlowM3h,
      solidsFlowTph: d.underflowSolidsTph,
      liquidFlowM3h: liqM3h,
      solidsDensityPct: d.underflowDensityPct,
      liquidDensityTpm3: 1.05,
      solidsSpecificGravity: 2.9,
      cuConcentrationGl: d.cuConcentrationGl,
      coConcentrationGl: d.coConcentrationGl,
    });
  });

  // Reagent Stream: Milk of Lime to Neutralization
  if (neutralizationSection) {
    streams.push({
      id: 'STR-LIME',
      name: 'Lait de Chaux Ca(OH)2',
      nameFr: 'Lait de Chaux 20% Ca(OH)2',
      nameEn: 'Milk of Lime 20%',
      from: 'TK-200 (Silo Chaux)',
      to: 'TK-201 (Neutralisation)',
      totalFlowM3h: neutralizationSection.limeFeedRateM3h,
      solidsFlowTph: neutralizationSection.limeFeedRateM3h * 0.20 * 1.15,
      liquidFlowM3h: neutralizationSection.limeFeedRateM3h * 0.80,
      solidsDensityPct: neutralizationSection.limeMilkDensityPct,
      liquidDensityTpm3: 1.0,
      solidsSpecificGravity: 2.3,
      cuConcentrationGl: 0,
      coConcentrationGl: 0,
    });

    // Neutralized Tailings to TSF
    streams.push({
      id: 'STR-NEUT-TSF',
      name: 'Résidus Neutralisés vers Parc à Stériles',
      nameFr: 'Résidus Neutralisés vers Parc à Stériles (TSF)',
      nameEn: 'Neutralized Tailings to TSF',
      from: 'TK-201 (Neutralisation)',
      to: 'PARC_A_RESIDUS_TSF',
      totalFlowM3h: neutralizationSection.tailingsDischargeM3h,
      solidsFlowTph: neutralizationSection.inflowSolidsTph + neutralizationSection.precipitatedGypsumTph,
      liquidFlowM3h: neutralizationSection.tailingsDischargeM3h * 0.65,
      solidsDensityPct: 48.5,
      liquidDensityTpm3: 1.03,
      solidsSpecificGravity: 2.85,
      cuConcentrationGl: neutralizationSection.effluentCuPpm / 1000,
      coConcentrationGl: neutralizationSection.effluentCoPpm / 1000,
    });
  }

  return streams;
};

// Simulation step execution
export const stepSimulation = (
  state: SimulationState,
  deltaTimeSeconds: number
): SimulationState => {
  const dt = deltaTimeSeconds;
  const newSimTime = state.simTimeSeconds + dt;
  const newEvents: SimulationEvent[] = [...state.events];
  const newAlarms: Alarm[] = [...state.alarms];
  const newAlarmHistory: Alarm[] = [...state.alarmHistory];

  const inputs: GlobalProcessInputs = { ...state.inputs };
  const feedSection: FeedSectionState = { ...state.feedSection };
  const neutralizationSection: NeutralizationSectionState = { ...state.neutralizationSection };

  // 1. Feed Section Dynamics (Strict bounds: Minimum 250 m³/h, Maximum 750 m³/h)
  let feedLiquidM3h = 0;
  if (feedSection.slurryFeedPumpRunning) {
    feedSection.feedSolidsDensityPct = Math.max(15, Math.min(55, state.inputs.feedSolidsDensityPct || 35.0));
    feedSection.feedCuGl = Math.max(0.1, state.inputs.feedCuGl || 18.5);
    feedSection.feedCoGl = Math.max(0.05, state.inputs.feedCoGl || 3.2);
    feedSection.status = 'RUNNING';

    // Tank level slight physical breathing around setpoint
    feedSection.tankLevelPct = Math.max(20, Math.min(95, feedSection.tankLevelPct + (Math.random() - 0.5) * 0.05));

    // Desired flow from feed section or inputs, clamped strictly between 250 m3/h and 1200 m3/h
    const rawTargetFlow = feedSection.feedFlowM3h || state.inputs.feedSlurryFlowM3h || 709.4;
    const clampedFeedFlow = Math.max(250.0, Math.min(1200.0, rawTargetFlow));

    const feedSolidsFrac = feedSection.feedSolidsDensityPct / 100.0;
    // Slurry volume per tonne of dry solids: V = (1/SG_solids) + ((1 - Cp)/(Cp * rho_liquid))
    const volPerTonneSolids = (1.0 / inputs.feedSolidsSG) + ((1.0 - feedSolidsFrac) / (feedSolidsFrac * inputs.feedLiquidDensityTpm3));
    
    // Convert clamped m3/h slurry to dry solids t/h
    inputs.feedSolidsTph = Number((clampedFeedFlow / volPerTonneSolids).toFixed(1));
    feedSection.feedSolidsTph = inputs.feedSolidsTph;
    inputs.feedSolidsDensityPct = feedSection.feedSolidsDensityPct;

    const feedLiquidTph = (inputs.feedSolidsTph * (1.0 - feedSolidsFrac)) / feedSolidsFrac;
    feedLiquidM3h = feedLiquidTph / inputs.feedLiquidDensityTpm3;
    inputs.feedSlurryFlowM3h = Number(((inputs.feedSolidsTph / inputs.feedSolidsSG) + feedLiquidM3h).toFixed(1));
    feedSection.feedFlowM3h = inputs.feedSlurryFlowM3h;
    feedSection.slurryFlowM3h = inputs.feedSlurryFlowM3h;
    feedSection.slurryDensitySg = Number((1.05 + (feedSection.feedSolidsDensityPct / 100) * 0.65).toFixed(2));
    feedSection.pumpRunning = true;
  } else {
    feedSection.status = 'STOPPED';
    inputs.feedSolidsTph = 0; // Feed starved if feed pump is stopped
    inputs.feedSlurryFlowM3h = 0;
    feedSection.feedFlowM3h = 0;
    feedSection.slurryFlowM3h = 0;
    feedSection.pumpRunning = false;
  }

  // Clone decanters for mutation
  const nextDecanters: DecanterState[] = state.decanters.map(d => ({ ...d }));

  // 2. Stage-by-Stage Flow & Underflow Controls (MANUAL vs AUTO vs MASTER RATIO)
  // First pass: determine solids flow and adjust pumps
  nextDecanters.forEach((d, idx) => {
    const valveOpen = d.underflowValveOpen !== false;
    if (!d.underflowPumpRunning || !valveOpen) {
      d.underflowActualFlowM3h = 0;
      d.underflowSolidsTph = 0;
      if (!d.underflowPumpRunning) {
        d.underflowPumpSpeedPct = 0;
      }
    } else {
      if (d.controlMode === 'MANUAL') {
        // MANUAL MODE: Operator sets exact underflow flow directly!
        const manualSetpoint = d.manualFlowSetpointM3h ?? d.underflowTargetFlowM3h;
        const clampedFlow = Math.max(0, Math.min(800, manualSetpoint));
        d.underflowTargetFlowM3h = clampedFlow;
        d.underflowActualFlowM3h = clampedFlow;
        d.underflowPumpSpeedPct = Math.min(100, Math.max(0, (clampedFlow / 750.0) * 100.0));
      } else {
        // AUTO MODE: Automatic control
        if (state.masterAutoRatioEnabled) {
          // Automatic ratio mode: "tout marche de soit"
          // Calculate exact nominal flow required to transport current incoming solids at target underflow density
          const solidsEnteringTph = idx === 0
            ? inputs.feedSolidsTph
            : nextDecanters[idx - 1].underflowSolidsTph;

          const targetDensityFrac = (state.targetUnderflowDensityPct || 50.0) / 100.0;
          const nominalLiqTph = solidsEnteringTph > 0 ? solidsEnteringTph * (1 - targetDensityFrac) / targetDensityFrac : 0;
          const nominalSlurryFlowM3h = (solidsEnteringTph / 2.9) + (nominalLiqTph / 1.05);

          // Level trimming feedback: adjust pump speed to keep bedLevel stable around setpoint
          const levelError = d.bedLevelM - d.bedLevelSetpointM;
          const Kp = 48.0;
          let targetFlow = (nominalSlurryFlowM3h > 10 ? nominalSlurryFlowM3h : 518.9) + Kp * levelError;
          targetFlow = Math.max(40.0, Math.min(780.0, targetFlow));

          d.underflowTargetFlowM3h = Number(targetFlow.toFixed(1));
          d.underflowActualFlowM3h = d.underflowTargetFlowM3h;
          d.manualFlowSetpointM3h = d.underflowTargetFlowM3h; // keep synchronized
          d.underflowPumpSpeedPct = Math.min(100, (targetFlow / 750.0) * 100.0);
        } else {
          // Local PID level controller
          const error = d.bedLevelM - d.bedLevelSetpointM;
          const Kp = 48.0;
          const nominalFlow = 518.9 * (inputs.feedSolidsTph / 400.0);
          let targetFlow = nominalFlow + Kp * error;
          targetFlow = Math.max(50.0, Math.min(780.0, targetFlow));
          d.underflowTargetFlowM3h = targetFlow;
          d.underflowActualFlowM3h = targetFlow;
          d.manualFlowSetpointM3h = targetFlow;
          d.underflowPumpSpeedPct = Math.min(100, (targetFlow / 750.0) * 100.0);
        }
      }

      // Compute underflow solids based on bed compaction and volumetric pump rate
      const densityFrac = d.underflowDensityPct / 100.0;
      const rhoSlurry = 1.0 / (densityFrac / 2.9 + (1 - densityFrac) / 1.05);
      const totalSlurryTph = d.underflowActualFlowM3h * rhoSlurry;
      d.underflowSolidsTph = totalSlurryTph * densityFrac;
    }
  });

  // 3. Solids Mass Balance & Bed Level Dynamics
  nextDecanters.forEach((d, idx) => {
    const stage = d.stageNumber;
    const solidsInTph = stage === 1
      ? inputs.feedSolidsTph
      : nextDecanters[idx - 1].underflowSolidsTph;

    const solidsOutTph = d.underflowSolidsTph;
    const dSolidsDtTph = solidsInTph - solidsOutTph;
    const dtHours = dt / 3600.0;
    d.solidsInventoryTonnes = Math.max(5.0, d.solidsInventoryTonnes + dSolidsDtTph * dtHours);

    // Bed level calculation based on solids bed volume
    const rhoBed = 1.45; // apparent dry solids packing density in bed (t/m3)
    const bedVolume = d.solidsInventoryTonnes / rhoBed;
    const computedLevel = bedVolume / d.effectiveAreaM2;
    d.bedLevelM = Math.max(0.1, Math.min(3.8, computedLevel));

    // Rake Torque calculation:
    const depthFactor = Math.pow(d.bedLevelM / 1.8, 2.2);
    const compactionFactor = (d.bedCompactionPct / 50.0);
    const calculatedTorque = 32.0 * depthFactor * compactionFactor;
    d.rakeTorquePct = Math.max(5.0, Math.min(125.0, calculatedTorque));

    // Status evaluation
    if (!d.underflowPumpRunning || d.underflowValveOpen === false) {
      d.status = 'ALARM';
    } else if (d.rakeTorquePct > 85.0 || d.bedLevelM > 3.0) {
      d.status = 'ALARM';
    } else if (d.rakeTorquePct > 65.0 || d.bedLevelM > 2.4) {
      d.status = 'WARNING';
    } else {
      d.status = 'RUNNING';
    }
  });

  // 4. Liquid Mass Balance & Automatic / Manual Wash Water Control
  // Compute underflow entrained liquid for all stages based on tonnage (t/h) and density (% solids)
  const underflowLiquidM3h = nextDecanters.map(d => {
    if (!d.underflowPumpRunning || d.underflowValveOpen === false || d.underflowSolidsTph <= 0) return 0;
    const densFrac = Math.max(0.15, Math.min(0.70, d.underflowDensityPct / 100.0));
    const liqTph = d.underflowSolidsTph * (1 - densFrac) / densFrac;
    return liqTph / inputs.feedLiquidDensityTpm3;
  });

  // Calculate underflow liquid Lu7 of CCD-07 explicitly from Tonnage (T) and Underflow Density (Cpu)
  const ccd7 = nextDecanters[6];
  const ccd7SolidsTph = ccd7.underflowSolidsTph > 0 ? ccd7.underflowSolidsTph : inputs.feedSolidsTph;
  const ccd7DensityFrac = Math.max(0.20, Math.min(0.65, (ccd7.underflowDensityPct || 50.0) / 100.0));
  const ccd7LiquidTph = ccd7SolidsTph * (1 - ccd7DensityFrac) / ccd7DensityFrac;
  const lu7 = ccd7LiquidTph / (inputs.feedLiquidDensityTpm3 || 1.05);

  // Regulation Mode:
  // MODE AUTO : L'opérateur fixe la consigne de ratio W/Lu. L'eau de lavage W est calculée automatiquement
  // à partir du ratio, du tonnage T et de la densité Cpu : W = Ratio * Lu(T, Cpu)
  // MODE MANUEL : L'opérateur fixe directement le débit d'eau de lavage W (m3/h).
  if (state.masterAutoRatioEnabled) {
    const targetWash = Number((state.targetWashRatio * lu7).toFixed(1));
    inputs.washWaterFlowM3h = Math.max(30, Math.min(1200, targetWash));
    inputs.washControlMode = 'AUTO';
  } else {
    inputs.washControlMode = 'MANUAL';
    if (inputs.manualWashWaterFlowM3h !== undefined && inputs.manualWashWaterFlowM3h > 0) {
      inputs.washWaterFlowM3h = inputs.manualWashWaterFlowM3h;
    }
  }

  const washM3h = inputs.washWaterFlowM3h;

  // Overflow cascading backward from stage 7 to 1
  let nextStageOverflow = washM3h;
  for (let idx = 6; idx >= 0; idx--) {
    const uLiquid = underflowLiquidM3h[idx];
    const prevUnderflowLiquid = idx === 0 ? feedLiquidM3h : underflowLiquidM3h[idx - 1];
    const totalLiquidIn = prevUnderflowLiquid + nextStageOverflow;
    const ovf = Math.max(0, totalLiquidIn - uLiquid);
    nextDecanters[idx].overflowFlowM3h = ovf;
    nextStageOverflow = ovf;
  }

  // 5. Dissolved Species Transport (Cu, Co) with Counter-Current Mixing
  const tauHours = 2.5;
  const alpha = Math.min(1.0, (dt / 3600.0) / tauHours * state.speedMultiplier * 2.5);

  const targetCu = solveCcdConcentrations(
    inputs.feedCuGl,
    inputs.washWaterCuGl,
    feedLiquidM3h,
    underflowLiquidM3h,
    nextDecanters.map(d => d.overflowFlowM3h),
    washM3h
  );
  const targetCo = solveCcdConcentrations(
    inputs.feedCoGl,
    inputs.washWaterCoGl,
    feedLiquidM3h,
    underflowLiquidM3h,
    nextDecanters.map(d => d.overflowFlowM3h),
    washM3h
  );

  nextDecanters.forEach((d, idx) => {
    d.cuConcentrationGl = d.cuConcentrationGl + alpha * (targetCu[idx] - d.cuConcentrationGl);
    d.coConcentrationGl = d.coConcentrationGl + alpha * (targetCo[idx] - d.coConcentrationGl);
    d.cuConcentrationGl = Math.max(0.001, d.cuConcentrationGl);
    d.coConcentrationGl = Math.max(0.0005, d.coConcentrationGl);
  });

  // 6. Neutralization Section: 4-Tank Cascade & Chemical Species Balance
  // Receives washed tailings from CCD-07 underflow
  neutralizationSection.inflowM3h = nextDecanters[6].underflowActualFlowM3h;
  neutralizationSection.inflowSolidsTph = nextDecanters[6].underflowSolidsTph;
  neutralizationSection.inflowCuGl = nextDecanters[6].cuConcentrationGl;
  neutralizationSection.inflowCoGl = nextDecanters[6].coConcentrationGl;
  neutralizationSection.inflowPh = 2.1; // raw acidic underflow

  // Ensure 4 tanks are present and properly initialized
  if (!neutralizationSection.tanks || neutralizationSection.tanks.length !== 4) {
    neutralizationSection.tanks = createDefaultNeutralizationSection().tanks;
  }

  let previousStageOutflow = neutralizationSection.inflowM3h;
  let totalLimeMilkFlow = 0;

  // Process kinetics across the 4 tanks in series
  neutralizationSection.tanks = neutralizationSection.tanks.map((tank, idx) => {
    const updatedTank = { ...tank };
    updatedTank.inflowM3h = Number(previousStageOutflow.toFixed(1));

    if (!neutralizationSection.limePumpRunning) {
      updatedTank.precipitantFlowM3h = 0;
      updatedTank.precipitantDosingKgH = 0;
      updatedTank.limeDosingRateKgH = 0;
      const dropRate = 0.12 * dt * state.speedMultiplier;
      updatedTank.currentPh = Math.max(2.1, Number((updatedTank.currentPh - dropRate).toFixed(2)));
    } else if (updatedTank.controlMode === 'AUTO') {
      // Dynamic cascade pH feedback controller
      const targetPh = updatedTank.targetPhSetpoint;
      const phError = targetPh - updatedTank.currentPh;
      
      // Stage lime dosing coefficients
      const baseCoeff = idx === 0 ? 0.046 : idx === 1 ? 0.029 : idx === 2 ? 0.017 : 0.007;
      let calculatedDosingM3h = (updatedTank.inflowM3h * baseCoeff) + (phError * 2.2);
      calculatedDosingM3h = Math.max(0.1, Math.min(65.0, calculatedDosingM3h));
      updatedTank.precipitantFlowM3h = Number(calculatedDosingM3h.toFixed(1));

      // Dynamic approach to setpoint
      const phResponseSpeed = Math.min(1.0, 0.22 * dt * state.speedMultiplier);
      updatedTank.currentPh = Number((updatedTank.currentPh + phError * phResponseSpeed).toFixed(2));
    } else {
      // MANUAL MODE: Fixed reagent flow from operator
      const manualFlow = updatedTank.precipitantFlowM3h;
      if (manualFlow <= 0.1 || !updatedTank.agitatorRunning) {
        // pH drops back towards incoming acidic feed
        const dropRate = 0.15 * dt * state.speedMultiplier;
        updatedTank.currentPh = Math.max(2.1, Number((updatedTank.currentPh - dropRate).toFixed(2)));
      } else {
        const ratio = manualFlow / Math.max(10, updatedTank.inflowM3h);
        const baselinePh = idx === 0 ? 2.3 : idx === 1 ? 4.0 : idx === 2 ? 6.0 : 7.2;
        const steadyPh = Math.min(11.8, baselinePh + ratio * 48.0);
        const phResponseSpeed = Math.min(1.0, 0.18 * dt * state.speedMultiplier);
        updatedTank.currentPh = Number((updatedTank.currentPh + (steadyPh - updatedTank.currentPh) * phResponseSpeed).toFixed(2));
      }
    }

    updatedTank.limeDosingRateKgH = updatedTank.precipitantDosingKgH;
    updatedTank.outflowM3h = Number((updatedTank.inflowM3h + updatedTank.precipitantFlowM3h).toFixed(1));
    previousStageOutflow = updatedTank.outflowM3h;
    totalLimeMilkFlow += updatedTank.precipitantFlowM3h;

    // Slight dynamic breathing on tank level
    updatedTank.tankLevelPct = Math.max(40, Math.min(96, updatedTank.tankLevelPct + (Math.random() - 0.5) * 0.05));

    return updatedTank;
  });

  // Calculate detailed chemical species mass balance across the 4 stages
  const freeAcidTailingsGl = Math.max(0.2, 2.5 * (nextDecanters[6].cuConcentrationGl / 0.13));
  const { speciesBalance, updatedTanks: finalTanks } = calculateNeutralizationSpeciesBalance(
    neutralizationSection.inflowM3h,
    neutralizationSection.inflowSolidsTph,
    neutralizationSection.inflowCuGl,
    neutralizationSection.inflowCoGl,
    freeAcidTailingsGl,
    neutralizationSection.tanks,
    neutralizationSection.limeMilkDensityPct || 20.0
  );

  neutralizationSection.tanks = finalTanks;
  neutralizationSection.speciesBalance = speciesBalance;

  // Final stage values (TK-204) define overall effluent discharge parameters
  const finalTank = finalTanks[3];
  neutralizationSection.currentPh = finalTank.currentPh;
  neutralizationSection.targetPhSetpoint = finalTank.targetPhSetpoint;
  neutralizationSection.targetPh = finalTank.targetPhSetpoint;
  neutralizationSection.limeFeedRateM3h = Number(totalLimeMilkFlow.toFixed(1));
  neutralizationSection.limeDosingRateKgH = speciesBalance.totalDryLimeKgH;
  neutralizationSection.masterPrecipitantFlowM3h = neutralizationSection.limeFeedRateM3h;
  neutralizationSection.masterDryLimeKgH = speciesBalance.totalDryLimeKgH;

  neutralizationSection.precipitatedCuPct = speciesBalance.cuPrecipitationPct;
  neutralizationSection.metalPrecipitationEfficiencyPct = speciesBalance.cuPrecipitationPct;
  neutralizationSection.precipitatedCoPct = speciesBalance.coPrecipitationPct;
  neutralizationSection.effluentCuPpm = speciesBalance.effluentCuPpm;
  neutralizationSection.effluentCoPpm = speciesBalance.effluentCoPpm;
  neutralizationSection.precipitatedGypsumTph = speciesBalance.gypsumPrecipitatedTph;
  neutralizationSection.tailingsDischargeM3h = finalTank.outflowM3h;
  neutralizationSection.tankLevelPct = finalTanks[0].tankLevelPct;
  neutralizationSection.agitatorRunning = finalTanks[0].agitatorRunning;
  neutralizationSection.limePumpRunning = totalLimeMilkFlow > 0.1;

  if (finalTank.currentPh < 6.5) {
    neutralizationSection.status = 'ALARM';
  } else if (finalTank.currentPh > 9.2) {
    neutralizationSection.status = 'WARNING';
  } else {
    neutralizationSection.status = 'RUNNING';
  }

  // 7. Update Streams, KPIs, and Mass Balance
  const streams = generateStreamStates(inputs, nextDecanters, feedSection, neutralizationSection);
  const { kpis, validation } = calculateMassBalanceAndKPIs(inputs, nextDecanters);

  // 7b. Update Full Copper & Cobalt Treatment Plant (Leach -> CCD -> SX -> EW -> Co -> Ponds & WTP)
  const baseFullPlant = state.fullPlant || createDefaultFullPlantState();
  const fullPlant = updateFullPlantMetrics(baseFullPlant, inputs, feedSection, kpis, neutralizationSection);

  // 8. Alarms Monitoring
  evaluateAlarms(newSimTime, nextDecanters, kpis, validation, feedSection, neutralizationSection, fullPlant, newAlarms, newAlarmHistory);

  // 9. Trend History recording
  let updatedTrends = [...state.trendHistory];
  const lastTrend = updatedTrends[updatedTrends.length - 1];
  if (!lastTrend || newSimTime - lastTrend.timeSeconds >= 4.5) {
    const hours = Math.floor(newSimTime / 3600);
    const minutes = Math.floor((newSimTime % 3600) / 60);
    const seconds = Math.floor(newSimTime % 60);
    const timeFormatted = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

    const newTrendPoint: TrendDataPoint = {
      timeSeconds: Math.round(newSimTime),
      timeFormatted,
      feedFlowM3h: inputs.feedSlurryFlowM3h,
      feedSolidsTph: inputs.feedSolidsTph,
      washFlowM3h: inputs.washWaterFlowM3h,
      washRatio: kpis.washRatio,
      cuRecoveryPct: kpis.cuRecoveryPct,
      coRecoveryPct: kpis.coRecoveryPct,
      plsCuGl: kpis.plsCuGl,
      tailingsCuGl: kpis.tailingsCuLossGl,
      cuLossKgH: kpis.tailingsCuLossKgH,
      massBalanceErrorPct: Math.max(validation.solidsBalanceErrorPct, validation.cuBalanceErrorPct),
      decanterLevels: nextDecanters.map(d => Number(d.bedLevelM.toFixed(2))),
      decanterTorques: nextDecanters.map(d => Number(d.rakeTorquePct.toFixed(1))),
      decanterCu: nextDecanters.map(d => Number(d.cuConcentrationGl.toFixed(2))),
      decanterCo: nextDecanters.map(d => Number(d.coConcentrationGl.toFixed(3))),
      underflowFlows: nextDecanters.map(d => Number(d.underflowActualFlowM3h.toFixed(1))),
      overflowFlows: nextDecanters.map(d => Number(d.overflowFlowM3h.toFixed(1))),
      neutralizationPh: Number(neutralizationSection.currentPh.toFixed(2)),
      limeFlowM3h: neutralizationSection.limeFeedRateM3h,
    };

    updatedTrends.push(newTrendPoint);
    if (updatedTrends.length > 300) {
      updatedTrends = updatedTrends.slice(updatedTrends.length - 300);
    }
  }

  return {
    ...state,
    simTimeSeconds: newSimTime,
    inputs,
    feedSection,
    decanters: nextDecanters,
    neutralizationSection,
    fullPlant,
    streams,
    kpis,
    massBalance: validation,
    alarms: newAlarms,
    alarmHistory: newAlarmHistory,
    events: newEvents.slice(-50),
    trendHistory: updatedTrends,
  };
};

export function updateFullPlantMetrics(
  prev: FullPlantState,
  inputs: GlobalProcessInputs,
  feedSection: FeedSectionState,
  kpis: {
    plsFlowM3h: number;
    plsCuGl: number;
    plsCoGl: number;
    cuRecoveryPct: number;
    coRecoveryPct: number;
  },
  neutralizationSection?: NeutralizationSectionState
): FullPlantState {
  const defaultFp = createDefaultFullPlantState();
  const solidsTph = Math.max(0, inputs.feedSolidsTph);
  const feedDensityFrac = Math.max(0.15, Math.min(0.65, inputs.feedSolidsDensityPct / 100));
  const feedLiqM3h = solidsTph > 0
    ? (solidsTph * (1 - feedDensityFrac)) / feedDensityFrac / (inputs.feedLiquidDensityTpm3 || 1.05)
    : 0;

  // 1. Unit 100: Comminution & 4-Tank Serial Agitated Acid Leaching (LT-101..LT-104)
  const defaultTanks = defaultFp.leaching.tanks;
  const sourceLeachTanks =
    prev.leaching.tanks && prev.leaching.tanks.length === 4 ? prev.leaching.tanks : defaultTanks;

  const cuStageFracs = [0.616, 0.854, 0.957, 1.0];
  const coStageFracs = [0.391, 0.641, 0.900, 1.0];
  const acidStageWeights = [0.48, 0.29, 0.16, 0.07];

  const baseFlow = Math.max(0, inputs.feedSlurryFlowM3h || feedSection.feedFlowM3h || 709.4);
  let prevTankOutflow = Math.max(0, baseFlow - 5.5);
  let sumAcidKgH = 0;
  let sumSmbsKgH = 0;

  const updatedLeachTanks = sourceLeachTanks.map((tank, idx) => {
    const t = { ...tank };
    t.inflowM3h = Number(prevTankOutflow.toFixed(1));

    const nominalTotalAcid = solidsTph * prev.leaching.acidAdditionKgPerTonne;
    if (t.controlMode === 'AUTO') {
      const phBias = Math.max(0.4, Math.min(1.8, 1.0 + ((1.35 + idx * 0.2) - t.targetPhSetpoint) * 0.65));
      t.acidDosingKgH = Number((nominalTotalAcid * acidStageWeights[idx] * phBias).toFixed(0));
      const phErr = t.targetPhSetpoint - t.currentPh;
      t.currentPh = Number((t.currentPh + phErr * 0.35).toFixed(2));
    } else {
      const nominalAcid = Math.max(100, nominalTotalAcid * acidStageWeights[idx]);
      const acidRatio = t.acidDosingKgH / nominalAcid;
      const precipOffset = t.precipitantType === 'LIMESTONE' ? (t.precipitantDosingKgH / 500) * 0.45 : 0;
      const steadyPh = Math.max(0.7, Math.min(4.5, (1.35 + idx * 0.2) + (1.0 - acidRatio) * 0.65 + precipOffset));
      t.currentPh = Number((t.currentPh + (steadyPh - t.currentPh) * 0.3).toFixed(2));
    }

    const agitFactor = t.agitatorRunning ? 1.0 : 0.68;
    const phKineticFactor = t.currentPh > 2.4 ? Math.max(0.65, 1 - (t.currentPh - 2.4) * 0.2) : 1.0;

    const stageCuFrac = cuStageFracs[idx] * agitFactor * phKineticFactor;
    const stageCoFrac = coStageFracs[idx] * agitFactor * phKineticFactor;
    t.stageCuExtractionPct = Number((stageCuFrac * 100).toFixed(1));
    t.stageCoExtractionPct = Number((stageCoFrac * 100).toFixed(1));
    t.cuDissolvedGl = Number((inputs.feedCuGl * stageCuFrac).toFixed(2));
    t.coDissolvedGl = Number((inputs.feedCoGl * stageCoFrac).toFixed(3));

    const reagentVolM3h = (t.acidDosingKgH / 1840) + (t.precipitantDosingKgH / 1400);
    t.outflowM3h = Number((t.inflowM3h + reagentVolM3h).toFixed(1));
    prevTankOutflow = t.outflowM3h;

    sumAcidKgH += t.acidDosingKgH;
    if (t.precipitantType === 'SMBS') {
      sumSmbsKgH += t.precipitantDosingKgH;
    }

    return t;
  });

  const finalTankAgit = updatedLeachTanks[3]?.agitatorRunning ? 1.0 : 0.88;
  const allAgitFactor =
    updatedLeachTanks.reduce((acc, t) => acc + (t.agitatorRunning ? 1 : 0.68), 0) /
    Math.max(1, updatedLeachTanks.length);
  const tempKineticFactor = Math.min(1.015, Math.max(0.92, 0.96 + (prev.leaching.leachTemperatureC - 42) * 0.004));
  const effectiveCuExtractionPct = solidsTph > 0
    ? Number(Math.max(60, Math.min(98, prev.leaching.leachCuExtractionPct * finalTankAgit * allAgitFactor * tempKineticFactor)).toFixed(1))
    : 0;
  const effectiveCoExtractionPct = solidsTph > 0
    ? Number(Math.max(55, Math.min(96, prev.leaching.leachCoExtractionPct * finalTankAgit * allAgitFactor * tempKineticFactor)).toFixed(1))
    : 0;

  const oreGradeCuPct = feedLiqM3h > 0 && solidsTph > 0
    ? Number((((feedLiqM3h * inputs.feedCuGl) / (solidsTph * 1000 * (effectiveCuExtractionPct / 100))) * 100).toFixed(2))
    : prev.leaching.oreGradeCuPct;
  const oreGradeCoPct = feedLiqM3h > 0 && solidsTph > 0
    ? Number((((feedLiqM3h * inputs.feedCoGl) / (solidsTph * 1000 * (effectiveCoExtractionPct / 100))) * 100).toFixed(2))
    : prev.leaching.oreGradeCoPct;

  const acidConsumptionKgH = Number(sumAcidKgH.toFixed(0));
  const smbsDosingKgH = Number(Math.max(sumSmbsKgH, solidsTph * 1.19).toFixed(1));
  const leaching = {
    ...prev.leaching,
    status: solidsTph > 0 ? ('RUNNING' as const) : ('STOPPED' as const),
    crushingMillingThroughputTph: Number(solidsTph.toFixed(1)),
    oreGradeCuPct,
    oreGradeCoPct,
    effectiveCuExtractionPct,
    effectiveCoExtractionPct,
    acidConsumptionKgH,
    smbsDosingKgH,
    freeAcidOutGl: feedSection.freeAcidGl,
    tanks: updatedLeachTanks,
  };

  // 0. Unit 050: Flotation & Concentration Cu/Co (Upstream of Comminution U-100 & Flash Flotation-SX U-300F)
  const prevFlot = prev.flotation ?? defaultFp.flotation!;
  const prevFlotSx = prev.sx.flotationSx ?? defaultFp.sx.flotationSx!;
  const flotEnabled = prevFlot.flotationEnabled;
  const currentPulpPh = Number(
    (prevFlot.currentPulpPh + (prevFlot.pulpPhSetpoint - prevFlot.currentPulpPh) * 0.4).toFixed(2)
  );
  const flotMassFactor = Math.min(1.015, Math.max(0.84, 0.90 + (prevFlot.massPullPct - 14) * 0.0085));
  const flotPaxFactor = Math.min(1.01, Math.max(0.82, 0.88 + (Math.min(110, prevFlot.collectorDosingGpt) - 25) * 0.0022));
  const flotNahsFactor = Math.min(1.01, Math.max(0.84, 0.89 + (Math.min(750, prevFlot.sulfidizerDosingGpt) - 180) * 0.0003));
  const flotMibcFactor = Math.min(1.005, Math.max(0.88, 0.92 + (Math.min(45, prevFlot.frotherDosingGpt) - 12) * 0.0036));
  const flotPhFactor = Math.max(0.85, 1.0 - Math.abs(currentPulpPh - 9.4) * 0.042);
  const flotAirFactor = Math.min(1.005, Math.max(0.85, 0.88 + (Math.min(3400, prevFlot.airFlowRateM3h) - 1200) * 0.000085));

  const rougherCuRecPct = flotEnabled && solidsTph > 0
    ? Number(Math.min(92.0, Math.max(68.0, 86.4 * flotMassFactor * flotPaxFactor * flotPhFactor)).toFixed(1))
    : solidsTph > 0 ? 100.0 : 0;
  const scavengerCuRecPct = flotEnabled && solidsTph > 0
    ? Number(Math.min(96.5, Math.max(76.0, 92.8 * flotNahsFactor * flotAirFactor)).toFixed(1))
    : solidsTph > 0 ? 100.0 : 0;
  const flotationCuRecoveryPct = flotEnabled && solidsTph > 0
    ? Number(
        Math.min(
          98.5,
          Math.max(72.0, 96.2 * flotMassFactor * flotPaxFactor * flotNahsFactor * flotMibcFactor * flotPhFactor * flotAirFactor)
        ).toFixed(1)
      )
    : solidsTph > 0 ? 100.0 : 0;
  const cleanerCuRecPct = flotationCuRecoveryPct;
  const flotationCoRecoveryPct = flotEnabled && solidsTph > 0
    ? Number(Math.min(97.5, Math.max(68.0, flotationCuRecoveryPct - 1.4)).toFixed(1))
    : solidsTph > 0 ? 100.0 : 0;

  const concentrateToLeachTph = solidsTph;
  const concentrateToFlotSxTph = flotEnabled && prevFlotSx.enabled && solidsTph > 0
    ? Number((solidsTph * 0.1222).toFixed(1))
    : 0;
  const concentrateTph = Number((concentrateToLeachTph + concentrateToFlotSxTph).toFixed(1));
  const romSolidsTph = solidsTph > 0
    ? flotEnabled
      ? Number((concentrateTph / Math.max(0.08, prevFlot.massPullPct / 100)).toFixed(1))
      : concentrateTph
    : 0;
  const flotationTailingsTph = Math.max(0, Number((romSolidsTph - concentrateTph).toFixed(1)));
  const romGradeCuPct = romSolidsTph > 0
    ? Number(((oreGradeCuPct * (concentrateTph / romSolidsTph)) / Math.max(0.5, flotationCuRecoveryPct / 100)).toFixed(2))
    : 0;
  const romGradeCoPct = romSolidsTph > 0
    ? Number(((oreGradeCoPct * (concentrateTph / romSolidsTph)) / Math.max(0.5, flotationCoRecoveryPct / 100)).toFixed(2))
    : 0;
  const flotationPowerMw = flotEnabled && solidsTph > 0
    ? Number((0.45 + romSolidsTph * 0.0018 + prevFlot.airFlowRateM3h * 0.0001).toFixed(2))
    : 0;

  const flotation = {
    ...prevFlot,
    status: solidsTph <= 0 ? ('STOPPED' as const) : !flotEnabled ? ('WARNING' as const) : ('RUNNING' as const),
    romSolidsTph,
    concentrateTph,
    concentrateToLeachTph: Number(concentrateToLeachTph.toFixed(1)),
    concentrateToFlotSxTph,
    flotationTailingsTph,
    romGradeCuPct,
    romGradeCoPct,
    concentrateGradeCuPct: oreGradeCuPct,
    concentrateGradeCoPct: oreGradeCoPct,
    currentPulpPh,
    rougherCuRecPct,
    scavengerCuRecPct,
    cleanerCuRecPct,
    flotationCuRecoveryPct,
    flotationCoRecoveryPct,
    flotationPowerMw,
  };

  // 0b. Unit 080: Concentrate Thickening & Filtration (EP-080 / FP-081)
  // Dewaters U-050 concentrate pulp (~28% solids) -> cake (~88% solids) feeding U-100 Leach & U-300F
  const prevFilt = prev.filtration ?? defaultFp.filtration!;
  const filtEnabled = prevFilt.filtrationEnabled;
  const filtFeedSolidsPct = Math.max(18, Math.min(45, prevFilt.feedSolidsPct || 28.0));
  const filtFeedLiqM3h = concentrateTph > 0
    ? (concentrateTph * ((100 - filtFeedSolidsPct) / filtFeedSolidsPct)) / 1.02
    : 0;
  const filtFeedSlurryM3h = Number(((concentrateTph / 2.95) + filtFeedLiqM3h).toFixed(1));
  const filterPressureBar = Number(Math.max(4.0, Math.min(12.0, prevFilt.filterPressureBar || 8.5)).toFixed(1));
  const cakeMoisturePct = !filtEnabled
    ? 42.0
    : prevFilt.controlMode === 'AUTO'
    ? Number(Math.max(8.5, Math.min(20.0, 15.5 - (filterPressureBar - 4.0) * 0.78)).toFixed(1))
    : Number(Math.max(8.0, Math.min(24.0, prevFilt.cakeMoisturePct)).toFixed(1));
  const cakeSolidsPct = Number((100 - cakeMoisturePct).toFixed(1));
  const cakeWaterM3h = concentrateTph > 0
    ? (concentrateTph * (cakeMoisturePct / Math.max(55, cakeSolidsPct))) / 1.02
    : 0;
  const clothWashM3h = filtEnabled && concentrateTph > 0 ? Number((prevFilt.clothWashM3h || 12.0).toFixed(1)) : 0;
  const filtrateRecoveredM3h = filtEnabled && concentrateTph > 0
    ? Number(Math.max(0, filtFeedLiqM3h - cakeWaterM3h + clothWashM3h * 0.85).toFixed(1))
    : 0;
  const filtrateRecoveryPct = filtFeedLiqM3h > 0
    ? Number(Math.min(98.5, (Math.max(0, filtFeedLiqM3h - cakeWaterM3h) / filtFeedLiqM3h) * 100).toFixed(1))
    : 0;
  const filtrationPowerMw = filtEnabled && concentrateTph > 0
    ? Number((0.25 + concentrateTph * 0.0022 + filterPressureBar * 0.035).toFixed(2))
    : 0.05;

  const filtration = {
    ...prevFilt,
    status: concentrateTph <= 0 ? ('STOPPED' as const) : !filtEnabled ? ('WARNING' as const) : ('RUNNING' as const),
    feedSlurryM3h: filtFeedSlurryM3h,
    feedSolidsTph: concentrateTph,
    feedSolidsPct: filtFeedSolidsPct,
    cakeMoisturePct,
    cakeSolidsPct,
    cakeToLeachTph: Number(concentrateToLeachTph.toFixed(1)),
    cakeToFlotSxTph: concentrateToFlotSxTph,
    filtrateRecoveredM3h,
    filtrateRecoveryPct,
    filterPressureBar,
    clothWashM3h,
    filtrationPowerMw,
  };

  const prevPonds = prev.solutionPonds ?? defaultFp.solutionPonds;
  const prevWtp = prev.waterTreatment ?? defaultFp.waterTreatment;
  const bpPlsPrev = prevPonds.ponds?.find(p => p.id === 'BP-PLS');
  const bpRafPrev = prevPonds.ponds?.find(p => p.id === 'BP-RAF');

  // 2. Unit 300: Copper Solvent Extraction (Cu-SX, LIX 984N) — Fed from PLS Pond (BP-PLS) via Pump P-701
  const ccdPlsFlow = kpis.plsFlowM3h;
  const plsCu = kpis.plsCuGl;
  const plsCo = kpis.plsCoGl;
  const plsPondAvailable = (bpPlsPrev?.levelPct ?? 68) > 13;
  const plsFlow = prevPonds.plsPondTransferPumpOn && plsPondAvailable ? ccdPlsFlow : 0;

  const cuSxStripAcidGl = prev.sx.strippingAcidGl ?? 175.0;
  const cuSxStripOaRatio = prev.sx.stripOaRatio ?? 1.25;
  const stripAcidFactor = Math.min(1.01, Math.max(0.84, 0.89 + (cuSxStripAcidGl - 130) * 0.0024));
  const stripEfficiencyPct = Number(
    Math.min(99.2, Math.max(82.0, 98.2 * stripAcidFactor * Math.min(1.01, 0.94 + (cuSxStripOaRatio - 0.9) * 0.12))).toFixed(1)
  );
  const cuOaFactor = Math.min(1.01, Math.max(0.86, 0.92 + (prev.sx.oaRatio - 0.85) * 0.25));
  const cuExtVolFactor = Math.min(1.01, Math.max(0.88, 0.92 + (prev.sx.extractantVolPct - 16) * 0.0095));
  const effectiveCuSxEffPct = plsFlow > 10
    ? Number(Math.max(72.0, Math.min(98.5, prev.sx.extractionEfficiencyPct * Math.min(1.0, (cuOaFactor + cuExtVolFactor) * 0.5) * (stripEfficiencyPct / 98.2))).toFixed(1))
    : 0;
  const sxEff = effectiveCuSxEffPct / 100.0;

  const cuTransferredTph = (plsFlow * plsCu * sxEff) / 1000.0;
  const raffinateCuGl = plsFlow > 0 ? plsCu * (1 - sxEff) : (bpRafPrev?.cuGl ?? plsCu * (1 - sxEff));
  const cuDeltaGl = Math.max(0.1, plsCu - raffinateCuGl);
  const cuOa = Math.max(0.6, prev.sx.oaRatio);
  const barrenOrgCuGl = Number((2.10 * (185 / Math.max(110, cuSxStripAcidGl))).toFixed(2));
  const loadedOrgCuGl = Number((barrenOrgCuGl + cuDeltaGl / cuOa).toFixed(2));
  const e1OutAq = Number((plsCu * (1 - sxEff * 0.76)).toFixed(2));
  const e2OutOrg = Number((barrenOrgCuGl + Math.max(0, e1OutAq - raffinateCuGl) / cuOa).toFixed(2));
  const scrubOutOrg = Number((loadedOrgCuGl * 0.996).toFixed(2));
  const midStripOrg = Number((barrenOrgCuGl + (scrubOutOrg - barrenOrgCuGl) * 0.35).toFixed(2));
  const midStripAq = Number((prev.sx.spentElectrolyteCuGl + (prev.sx.advanceElectrolyteCuGl - prev.sx.spentElectrolyteCuGl) * 0.36).toFixed(1));

  const copperStages = [
    {
      stageId: 'E-1',
      nameFr: 'Extraction E-1 (LIX 984N)',
      nameEn: 'Extraction E-1 (LIX 984N)',
      stageType: 'EXTRACTION' as const,
      oaRatio: Number(cuOa.toFixed(2)),
      efficiencyPct: plsFlow > 10 ? Number((((plsCu - e1OutAq) / Math.max(0.1, plsCu)) * 100).toFixed(1)) : 0,
      aqInGl: Number(plsCu.toFixed(2)),
      aqOutGl: e1OutAq,
      orgInGl: e2OutOrg,
      orgOutGl: loadedOrgCuGl,
    },
    {
      stageId: 'E-2',
      nameFr: 'Extraction E-2 (Épuisement)',
      nameEn: 'Extraction E-2 (Scavenger)',
      stageType: 'EXTRACTION' as const,
      oaRatio: Number(cuOa.toFixed(2)),
      efficiencyPct: plsFlow > 10 ? Number((((e1OutAq - raffinateCuGl) / Math.max(0.1, e1OutAq)) * 100).toFixed(1)) : 0,
      aqInGl: e1OutAq,
      aqOutGl: Number(raffinateCuGl.toFixed(2)),
      orgInGl: barrenOrgCuGl,
      orgOutGl: e2OutOrg,
    },
    {
      stageId: 'W-1',
      nameFr: 'Lavage Organique W-1',
      nameEn: 'Organic Scrubbing W-1',
      stageType: 'SCRUBBING' as const,
      oaRatio: 8.0,
      efficiencyPct: plsFlow > 10 ? 99.1 : 0,
      aqInGl: 0.45,
      aqOutGl: 0.12,
      orgInGl: loadedOrgCuGl,
      orgOutGl: scrubOutOrg,
    },
    {
      stageId: 'S-1',
      nameFr: 'Stripping S-1 (Électrolyte)',
      nameEn: 'Stripping S-1 (Advance)',
      stageType: 'STRIPPING' as const,
      oaRatio: Number(cuSxStripOaRatio.toFixed(2)),
      efficiencyPct: plsFlow > 10 ? Number((((scrubOutOrg - midStripOrg) / Math.max(0.1, scrubOutOrg)) * 100).toFixed(1)) : 0,
      aqInGl: midStripAq,
      aqOutGl: prev.sx.advanceElectrolyteCuGl,
      orgInGl: scrubOutOrg,
      orgOutGl: midStripOrg,
    },
    {
      stageId: 'S-2',
      nameFr: 'Stripping S-2 (Régénération)',
      nameEn: 'Stripping S-2 (Spent)',
      stageType: 'STRIPPING' as const,
      oaRatio: Number(cuSxStripOaRatio.toFixed(2)),
      efficiencyPct: plsFlow > 10 ? Number((((midStripOrg - barrenOrgCuGl) / Math.max(0.1, midStripOrg)) * 100).toFixed(1)) : 0,
      aqInGl: prev.sx.spentElectrolyteCuGl,
      aqOutGl: midStripAq,
      orgInGl: midStripOrg,
      orgOutGl: barrenOrgCuGl,
    },
  ];

  // 2b. Unit 300F: Flotation Concentrate SX (LIX 984N High-Grade Flash Circuit)
  const flotSxActive = prevFlot.flotationEnabled && prevFlotSx.enabled && solidsTph > 10;
  const flotSxInflowM3h = flotSxActive ? Number((concentrateToFlotSxTph * 2.18).toFixed(1)) : 0;
  const flashLeachCuRecPct = flotSxActive ? prevFlotSx.flashLeachCuRecPct : 0;
  const flashLeachCoRecPct = flotSxActive ? prevFlotSx.flashLeachCoRecPct : 0;
  const flotConcCuKgH = concentrateToFlotSxTph * (oreGradeCuPct / 100) * 1000 * (flashLeachCuRecPct / 100);
  const flotConcCoKgH = concentrateToFlotSxTph * (oreGradeCoPct / 100) * 1000 * (flashLeachCoRecPct / 100);
  const flotSxInflowCuGl = flotSxInflowM3h > 0 ? Number((flotConcCuKgH / flotSxInflowM3h).toFixed(2)) : 0;
  const flotSxInflowCoGl = flotSxInflowM3h > 0 ? Number((flotConcCoKgH / flotSxInflowM3h).toFixed(2)) : 0;

  const flotStripAcidFactor = Math.min(1.01, Math.max(0.84, 0.89 + (prevFlotSx.strippingAcidGl - 140) * 0.0021));
  const flotStripEffPct = flotSxActive
    ? Number(Math.min(99.3, Math.max(82.0, 98.4 * flotStripAcidFactor)).toFixed(1))
    : 0;
  const flotSxEffPct = flotSxActive
    ? Number(
        Math.min(
          98.2,
          Math.max(
            76.0,
            (86.5 + (prevFlotSx.oaRatio - 0.8) * 10.5 + (prevFlotSx.extractantVolPct - 20) * 0.44) *
              (flotStripEffPct / 98.4)
          )
        ).toFixed(1)
      )
    : 0;
  const flotCuTransferredTph = flotSxActive
    ? Number(((flotSxInflowM3h * flotSxInflowCuGl * (flotSxEffPct / 100)) / 1000).toFixed(2))
    : 0;
  const flotRafCuGl = flotSxActive ? Number((flotSxInflowCuGl * (1 - flotSxEffPct / 100)).toFixed(2)) : 0;
  const flotRafCoGl = flotSxActive ? flotSxInflowCoGl : 0;
  const flotBarrenOrgCu = Number((2.50 * (195 / Math.max(120, prevFlotSx.strippingAcidGl))).toFixed(2));
  const flotLoadedOrgCu = flotSxActive
    ? Number((flotBarrenOrgCu + (flotSxInflowCuGl - flotRafCuGl) / Math.max(0.6, prevFlotSx.oaRatio)).toFixed(2))
    : 0;
  const flE1OutAq = Number((flotSxInflowCuGl * (1 - (flotSxEffPct / 100) * 0.77)).toFixed(2));
  const flE2OutOrg = Number((flotBarrenOrgCu + Math.max(0, flE1OutAq - flotRafCuGl) / Math.max(0.6, prevFlotSx.oaRatio)).toFixed(2));
  const flScrubOrg = Number((flotLoadedOrgCu * 0.995).toFixed(2));
  const flMidStripOrg = Number((flotBarrenOrgCu + (flScrubOrg - flotBarrenOrgCu) * 0.36).toFixed(2));
  const deltaCuElectrolyte = Math.max(5, prev.sx.advanceElectrolyteCuGl - prev.sx.spentElectrolyteCuGl);
  const flotAdvElectrolyteFlow = flotCuTransferredTph > 0
    ? Number(((flotCuTransferredTph * 1000) / deltaCuElectrolyte).toFixed(1))
    : 0;

  const flotationSx = {
    ...prevFlotSx,
    status: flotSxActive ? ('RUNNING' as const) : ('STOPPED' as const),
    concentrateFeedTph: concentrateToFlotSxTph,
    flashLeachCuRecPct: Number(flashLeachCuRecPct.toFixed(1)),
    flashLeachCoRecPct: Number(flashLeachCoRecPct.toFixed(1)),
    inflowM3h: flotSxInflowM3h,
    inflowCuGl: flotSxInflowCuGl,
    inflowCoGl: flotSxInflowCoGl,
    extractionEfficiencyPct: flotSxEffPct,
    stripEfficiencyPct: flotStripEffPct,
    loadedOrganicCuGl: flotLoadedOrgCu,
    barrenOrganicCuGl: flotSxActive ? flotBarrenOrgCu : 0,
    raffinateFlowM3h: flotSxInflowM3h,
    raffinateCuGl: flotRafCuGl,
    raffinateCoGl: flotRafCoGl,
    advanceElectrolyteFlowM3h: flotAdvElectrolyteFlow,
    advanceElectrolyteCuGl: prev.sx.advanceElectrolyteCuGl,
    cuTransferredTph: flotCuTransferredTph,
    stages: [
      {
        stageId: 'FL-E1',
        nameFr: 'Flot-SX Extraction FL-E1',
        nameEn: 'Flot-SX Extraction FL-E1',
        stageType: 'EXTRACTION' as const,
        oaRatio: prevFlotSx.oaRatio,
        efficiencyPct: flotSxActive ? Number((((flotSxInflowCuGl - flE1OutAq) / Math.max(0.1, flotSxInflowCuGl)) * 100).toFixed(1)) : 0,
        aqInGl: flotSxInflowCuGl,
        aqOutGl: flE1OutAq,
        orgInGl: flE2OutOrg,
        orgOutGl: flotLoadedOrgCu,
      },
      {
        stageId: 'FL-E2',
        nameFr: 'Flot-SX Extraction FL-E2',
        nameEn: 'Flot-SX Extraction FL-E2',
        stageType: 'EXTRACTION' as const,
        oaRatio: prevFlotSx.oaRatio,
        efficiencyPct: flotSxActive ? Number((((flE1OutAq - flotRafCuGl) / Math.max(0.1, flE1OutAq)) * 100).toFixed(1)) : 0,
        aqInGl: flE1OutAq,
        aqOutGl: flotRafCuGl,
        orgInGl: flotSxActive ? flotBarrenOrgCu : 0,
        orgOutGl: flE2OutOrg,
      },
      {
        stageId: 'FL-W1',
        nameFr: 'Flot-SX Lavage FL-W1',
        nameEn: 'Flot-SX Scrubbing FL-W1',
        stageType: 'SCRUBBING' as const,
        oaRatio: 8.5,
        efficiencyPct: flotSxActive ? 99.2 : 0,
        aqInGl: 0.55,
        aqOutGl: 0.14,
        orgInGl: flotLoadedOrgCu,
        orgOutGl: flScrubOrg,
      },
      {
        stageId: 'FL-S1',
        nameFr: 'Flot-SX Stripping FL-S1',
        nameEn: 'Flot-SX Stripping FL-S1',
        stageType: 'STRIPPING' as const,
        oaRatio: prevFlotSx.stripOaRatio,
        efficiencyPct: flotSxActive ? 71.2 : 0,
        aqInGl: midStripAq,
        aqOutGl: prev.sx.advanceElectrolyteCuGl,
        orgInGl: flScrubOrg,
        orgOutGl: flMidStripOrg,
      },
      {
        stageId: 'FL-S2',
        nameFr: 'Flot-SX Stripping FL-S2',
        nameEn: 'Flot-SX Stripping FL-S2',
        stageType: 'STRIPPING' as const,
        oaRatio: prevFlotSx.stripOaRatio,
        efficiencyPct: flotSxActive ? 54.1 : 0,
        aqInGl: prev.sx.spentElectrolyteCuGl,
        aqOutGl: midStripAq,
        orgInGl: flMidStripOrg,
        orgOutGl: flotSxActive ? flotBarrenOrgCu : 0,
      },
    ],
  };

  const totalCuTransferredTph = cuTransferredTph + flotCuTransferredTph;
  const advanceElectrolyteFlowM3h = totalCuTransferredTph > 0
    ? (totalCuTransferredTph * 1000) / deltaCuElectrolyte
    : 0;

  // BP-RAF mixes Cu-SX Raffinate (U-300) + Flotation-SX Co-bearing Raffinate (U-300F)
  const rafTotalInflowM3h = plsFlow + flotSxInflowM3h;
  const mixedRafCuGl = rafTotalInflowM3h > 0
    ? (plsFlow * raffinateCuGl + flotSxInflowM3h * flotRafCuGl) / rafTotalInflowM3h
    : raffinateCuGl;
  const mixedRafCoGl = rafTotalInflowM3h > 0
    ? (plsFlow * plsCo + flotSxInflowM3h * flotRafCoGl) / rafTotalInflowM3h
    : plsCo;

  // 3. Unit 400: Copper Electrowinning (EW) — Plates Cu from both U-300 & U-300F stripped advance electrolyte
  const ewActive = prev.ew.rectifierRunning && totalCuTransferredTph > 0.05;
  const currentEff = Math.max(82, Math.min(97, prev.ew.currentEfficiencyPct));
  const ewPlatingYieldPct = Number(Math.min(99.6, Math.max(91.0, 94.8 + (currentEff - 82) * 0.39)).toFixed(2));
  const cathodeCuTph = ewActive ? totalCuTransferredTph * (ewPlatingYieldPct / 100.0) : 0;
  const cathodeCuTpd = cathodeCuTph * 24.0;
  const cellVoltageV = Number((1.72 + (prev.ew.currentDensityAm2 / 1000) * 1.06).toFixed(2));
  const specificEnergyKwhPerKg = Number(((cellVoltageV * 0.844) / (currentEff / 100)).toFixed(2));
  const rectifierPowerMw = ewActive ? Number(((cathodeCuTph * 1000 * specificEnergyKwhPerKg) / 1000).toFixed(2)) : 0;

  const ew = {
    ...prev.ew,
    status: ewActive ? ('RUNNING' as const) : ('STOPPED' as const),
    ewPlatingYieldPct,
    cellVoltageV,
    specificEnergyKwhPerKg,
    rectifierPowerMw,
    cathodeCuProductionTph: Number(cathodeCuTph.toFixed(2)),
    cathodeCuProductionTpd: Number(cathodeCuTpd.toFixed(1)),
  };

  // 4a. Unit 450: Déferrage & Démanganésage — Fed from Raffinate Pond (BP-RAF) via Pump P-702
  const bleedFrac = Math.max(0.05, Math.min(1.0, prev.sx.raffinateBleedPct / 100.0));
  const rafPondAvailable = (bpRafPrev?.levelPct ?? 62) > 13;
  const nominalRafOut = rafTotalInflowM3h > 0
    ? rafTotalInflowM3h
    : rafPondAvailable
    ? Math.min(1200, Math.max(0, ((bpRafPrev?.volumeM3 ?? 0) - (bpRafPrev?.capacityM3 ?? 14000) * 0.12) * 0.5))
    : 0;
  const bpRafOutflowM3h = prevPonds.raffinateReturnPumpOn && rafPondAvailable ? nominalRafOut : 0;
  const bleedInflowM3h = bpRafOutflowM3h * bleedFrac;

  const prevFeMn = prev.ironMnRemoval ?? defaultFp.ironMnRemoval!;
  const feMnActive = bleedInflowM3h > 5;
  const deironingCurrentPh = Number(
    (
      prevFeMn.deironingCurrentPh +
      (prevFeMn.deironingPhSetpoint - prevFeMn.deironingCurrentPh) * 0.35
    ).toFixed(2)
  );
  const demanganizationCurrentPh = Number(
    (
      prevFeMn.demanganizationCurrentPh +
      (prevFeMn.demanganizationPhSetpoint - prevFeMn.demanganizationCurrentPh) * 0.35
    ).toFixed(2)
  );

  // Limestone & Lime dosing calculation in AUTO vs MANUAL
  const limestoneDosingKgH =
    prevFeMn.controlMode === 'AUTO'
      ? Number((bleedInflowM3h * (1.85 + Math.max(0, deironingCurrentPh - 3.6) * 1.9)).toFixed(1))
      : prevFeMn.limestoneDosingKgH;
  const feMnLimeDosingKgH =
    prevFeMn.controlMode === 'AUTO'
      ? Number((bleedInflowM3h * (0.72 + Math.max(0, demanganizationCurrentPh - 4.5) * 0.72)).toFixed(1))
      : prevFeMn.limeDosingKgH;

  const airFactor = Math.min(1.0, Math.max(0.72, prevFeMn.airSpargingNm3h / 360));
  const fePhEff = Math.min(0.997, Math.max(0.72, 0.84 + (deironingCurrentPh - 3.3) * 0.19));
  const feClarifierFactor = prevFeMn.feClarifierRunning ? 1.0 : 0.76;
  const feRemovalPct = feMnActive
    ? Number(Math.min(99.7, fePhEff * airFactor * feClarifierFactor * 100).toFixed(2))
    : 0;
  const outletFePpm = Number((prevFeMn.inflowFeGl * (1 - feRemovalPct / 100) * 1000).toFixed(1));

  const so2Factor = Math.min(1.0, Math.max(0.65, prevFeMn.so2AirDosingKgH / Math.max(40, bleedInflowM3h * 0.72)));
  const mnPhEff = Math.min(0.992, Math.max(0.55, 0.65 + (demanganizationCurrentPh - 4.4) * 0.36));
  const mnClarifierFactor = prevFeMn.mnClarifierRunning ? 1.0 : 0.78;
  const mnRemovalPct = feMnActive
    ? Number(Math.min(99.2, mnPhEff * so2Factor * mnClarifierFactor * 100).toFixed(2))
    : 0;
  const outletMnPpm = Number((prevFeMn.inflowMnGl * (1 - mnRemovalPct / 100) * 1000).toFixed(1));
  const outletCuPpm = Number(
    Math.max(1.5, mixedRafCuGl * 1000 * (1 - Math.min(0.995, (fePhEff + mnPhEff) * 0.505))).toFixed(1)
  );

  const coLossPct = feMnActive
    ? Number(
        Math.min(
          12.0,
          Math.max(
            0.8,
            1.2 +
              Math.max(0, deironingCurrentPh - 4.2) * 3.8 +
              Math.max(0, demanganizationCurrentPh - 5.4) * 4.2
          )
        ).toFixed(2)
      )
    : 0;
  const purifiedCoGl = Number((mixedRafCoGl * (1 - coLossPct / 100)).toFixed(3));
  const feMassKgH = bleedInflowM3h * prevFeMn.inflowFeGl * (feRemovalPct / 100);
  const mnMassKgH = bleedInflowM3h * prevFeMn.inflowMnGl * (mnRemovalPct / 100);
  const feMnSludgeTpd = feMnActive
    ? Number((((feMassKgH * 1.91 + mnMassKgH * 1.58 + limestoneDosingKgH * 1.15 + feMnLimeDosingKgH * 0.95) * 24) / 1000).toFixed(1))
    : 0;
  const feMnStatus = !feMnActive
    ? ('STOPPED' as const)
    : outletFePpm > 30 || outletMnPpm > 75 || coLossPct > 5.0
    ? ('WARNING' as const)
    : ('RUNNING' as const);

  const ironMnRemoval = {
    ...prevFeMn,
    status: feMnStatus,
    inflowM3h: Number(bleedInflowM3h.toFixed(1)),
    inflowCuGl: Number(mixedRafCuGl.toFixed(2)),
    inflowCoGl: Number(mixedRafCoGl.toFixed(3)),
    deironingCurrentPh,
    demanganizationCurrentPh,
    limestoneDosingKgH,
    limeDosingKgH: feMnLimeDosingKgH,
    feRemovalPct,
    outletFePpm,
    mnRemovalPct,
    outletMnPpm,
    outletCuPpm,
    coCoPrecipitationLossPct: coLossPct,
    purifiedOutflowM3h: Number(bleedInflowM3h.toFixed(1)),
    purifiedCoGl,
    feMnSludgeTpd,
  };

  // 4b. Unit 510: Cobalt Solvent Extraction (Cyanex 272) — Concentration & Mg/Ca Rejection
  const prevCoSx = prev.sx.cobaltSx ?? defaultFp.sx.cobaltSx!;
  const coSxActive = feMnActive && prevCoSx.enabled;
  const coLeavingFeMnKgH = bleedInflowM3h * purifiedCoGl;
  const coSxPhPenalty = Math.max(0.74, 1.0 - Math.abs(prevCoSx.operatingPh - 5.15) * 0.22);
  const coSxStripAcidFactor = Math.min(1.01, Math.max(0.84, 0.89 + (prevCoSx.strippingAcidGl - 125) * 0.0025));
  const coStripEfficiencyPct = coSxActive
    ? Number(Math.min(99.5, Math.max(82.0, 99.0 * coSxStripAcidFactor)).toFixed(1))
    : 0;
  const coExtractionEfficiencyPct = coSxActive
    ? Number(
        Math.min(
          98.5,
          Math.max(
            70.0,
            (88.2 + (prevCoSx.oaRatio - 0.9) * 12.5 + (prevCoSx.extractantVolPct - 12) * 0.95) *
              coSxPhPenalty *
              (coStripEfficiencyPct / 99.0)
          )
        ).toFixed(1)
      )
    : 0;

  const coTransferredKgH = coSxActive
    ? Number((coLeavingFeMnKgH * (coExtractionEfficiencyPct / 100)).toFixed(1))
    : feMnActive
    ? Number(coLeavingFeMnKgH.toFixed(1))
    : 0;
  const coStripLiquorFlowM3h = coSxActive
    ? Number(Math.max(0.5, bleedInflowM3h / (prevCoSx.stripOaRatio * 2.45)).toFixed(1))
    : Number(bleedInflowM3h.toFixed(1));
  const coStripLiquorCoGl = coStripLiquorFlowM3h > 0
    ? Number((coTransferredKgH / coStripLiquorFlowM3h).toFixed(2))
    : 0;
  const coSxRaffinateFlowM3h = coSxActive ? Number(Math.max(0, bleedInflowM3h - coStripLiquorFlowM3h).toFixed(1)) : 0;
  const coSxRaffinateCoGl = coSxActive && coSxRaffinateFlowM3h > 0
    ? Number(((coLeavingFeMnKgH - coTransferredKgH) / coSxRaffinateFlowM3h).toFixed(3))
    : 0;
  const coBarrenOrgGl = Number((0.50 * (165 / Math.max(100, prevCoSx.strippingAcidGl))).toFixed(2));
  const coLoadedOrgGl = coSxActive
    ? Number((coBarrenOrgGl + (purifiedCoGl - coSxRaffinateCoGl) / Math.max(0.6, prevCoSx.oaRatio)).toFixed(2))
    : 0;
  const coE1OutAq = Number((purifiedCoGl * (1 - (coExtractionEfficiencyPct / 100) * 0.80)).toFixed(3));
  const coE2OutOrg = Number((coBarrenOrgGl + Math.max(0, coE1OutAq - coSxRaffinateCoGl) / Math.max(0.6, prevCoSx.oaRatio)).toFixed(2));
  const coScrubOrg = Number((coLoadedOrgGl * 0.994).toFixed(2));
  const coMidStripOrg = Number((coBarrenOrgGl + (coScrubOrg - coBarrenOrgGl) * 0.40).toFixed(2));
  const coMidStripAq = Number((coStripLiquorCoGl * 0.39).toFixed(1));

  const cobaltSx = {
    ...prevCoSx,
    status: !feMnActive ? ('STOPPED' as const) : !prevCoSx.enabled ? ('WARNING' as const) : ('RUNNING' as const),
    inflowM3h: Number(bleedInflowM3h.toFixed(1)),
    inflowCoGl: purifiedCoGl,
    inflowCuGl: Number((outletCuPpm / 1000).toFixed(4)),
    coExtractionEfficiencyPct,
    coStripEfficiencyPct,
    loadedOrganicCoGl: coLoadedOrgGl,
    barrenOrganicCoGl: coSxActive ? coBarrenOrgGl : 0,
    raffinateFlowM3h: coSxRaffinateFlowM3h,
    raffinateCoGl: coSxRaffinateCoGl,
    stripLiquorFlowM3h: coStripLiquorFlowM3h,
    stripLiquorCoGl: coStripLiquorCoGl,
    coTransferredKgH,
    stages: [
      {
        stageId: 'Co-E1',
        nameFr: 'Cobalt SX Extraction Co-E1',
        nameEn: 'Cobalt SX Extraction Co-E1',
        stageType: 'EXTRACTION' as const,
        oaRatio: prevCoSx.oaRatio,
        efficiencyPct: coSxActive ? Number((((purifiedCoGl - coE1OutAq) / Math.max(0.05, purifiedCoGl)) * 100).toFixed(1)) : 0,
        aqInGl: purifiedCoGl,
        aqOutGl: coE1OutAq,
        orgInGl: coE2OutOrg,
        orgOutGl: coLoadedOrgGl,
      },
      {
        stageId: 'Co-E2',
        nameFr: 'Cobalt SX Extraction Co-E2',
        nameEn: 'Cobalt SX Extraction Co-E2',
        stageType: 'EXTRACTION' as const,
        oaRatio: prevCoSx.oaRatio,
        efficiencyPct: coSxActive ? Number((((coE1OutAq - coSxRaffinateCoGl) / Math.max(0.02, coE1OutAq)) * 100).toFixed(1)) : 0,
        aqInGl: coE1OutAq,
        aqOutGl: coSxRaffinateCoGl,
        orgInGl: coSxActive ? coBarrenOrgGl : 0,
        orgOutGl: coE2OutOrg,
      },
      {
        stageId: 'Co-W1',
        nameFr: 'Lavage Mg/Ca Co-W1',
        nameEn: 'Mg/Ca Scrubbing Co-W1',
        stageType: 'SCRUBBING' as const,
        oaRatio: 10.0,
        efficiencyPct: coSxActive ? 98.8 : 0,
        aqInGl: 0.25,
        aqOutGl: 0.06,
        orgInGl: coLoadedOrgGl,
        orgOutGl: coScrubOrg,
      },
      {
        stageId: 'Co-S1',
        nameFr: 'Cobalt Stripping Co-S1',
        nameEn: 'Cobalt Stripping Co-S1',
        stageType: 'STRIPPING' as const,
        oaRatio: prevCoSx.stripOaRatio,
        efficiencyPct: coSxActive ? 72.0 : 0,
        aqInGl: coMidStripAq,
        aqOutGl: coStripLiquorCoGl,
        orgInGl: coScrubOrg,
        orgOutGl: coMidStripOrg,
      },
      {
        stageId: 'Co-S2',
        nameFr: 'Cobalt Stripping Co-S2',
        nameEn: 'Cobalt Stripping Co-S2',
        stageType: 'STRIPPING' as const,
        oaRatio: prevCoSx.stripOaRatio,
        efficiencyPct: coSxActive ? 45.6 : 0,
        aqInGl: 0.5,
        aqOutGl: coMidStripAq,
        orgInGl: coMidStripOrg,
        orgOutGl: coSxActive ? coBarrenOrgGl : 0,
      },
    ],
  };

  const sx = {
    ...prev.sx,
    status: plsFlow > 10 || flotSxActive ? ('RUNNING' as const) : ('STOPPED' as const),
    plsInflowM3h: Number(plsFlow.toFixed(1)),
    plsCuGl: Number(plsCu.toFixed(2)),
    plsCoGl: Number(plsCo.toFixed(3)),
    strippingAcidGl: cuSxStripAcidGl,
    stripOaRatio: cuSxStripOaRatio,
    stripEfficiencyPct,
    loadedOrganicCuGl: loadedOrgCuGl,
    barrenOrganicCuGl: barrenOrgCuGl,
    raffinateFlowM3h: Number(plsFlow.toFixed(1)),
    raffinateCuGl: Number(raffinateCuGl.toFixed(2)),
    raffinateCoGl: Number(mixedRafCoGl.toFixed(3)),
    raffinateAcidGl: Number((12.0 + plsCu * sxEff * 1.54).toFixed(1)),
    advanceElectrolyteFlowM3h: Number(advanceElectrolyteFlowM3h.toFixed(1)),
    cuTransferredTph: Number(cuTransferredTph.toFixed(2)),
    totalCuTransferredTph: Number(totalCuTransferredTph.toFixed(2)),
    copperStages,
    flotationSx,
    cobaltSx,
  };

  // 4c. Unit 500: Cobalt Hydroxide Co(OH)2 Precipitation — Strict Mass Conservation from U-510 Co-SX Strip Liquor
  const phFactor = Math.min(0.992, Math.max(0.65, 0.728 + (prev.cobalt.coPrecipitationPh - 7.4) * 0.263));
  const coPrecipYieldPct = phFactor * 100;
  const coMetalTph = (coTransferredKgH * phFactor) / 1000.0;
  const coMetalTpd = coMetalTph * 24.0;
  const dryCakeCoFrac = Math.max(0.20, Math.min(0.45, prev.cobalt.cobaltCakeCoPct / 100.0));
  const coHydroxideCakeTpd = coMetalTpd / dryCakeCoFrac;
  const reagentFactor = prev.cobalt.reagentType === 'MgO' ? 0.78 : 1.32;
  const reagentConsumptionKgH = feMnActive
    ? Number(((coMetalTph * 1000 * reagentFactor) + coStripLiquorFlowM3h * 0.92).toFixed(1))
    : 0;
  const barrenCoKgH = coTransferredKgH * (1 - phFactor);
  const barrenCoPpm = coStripLiquorFlowM3h > 0
    ? Number(((barrenCoKgH / coStripLiquorFlowM3h) * 1000).toFixed(1))
    : 0;

  const cobalt = {
    ...prev.cobalt,
    status: feMnActive ? ('RUNNING' as const) : ('STOPPED' as const),
    bleedInflowM3h: coStripLiquorFlowM3h,
    inflowCoGl: coStripLiquorCoGl,
    inflowCuGl: Number(((outletCuPpm / 1000) * (coSxActive ? 0.45 : 1.0)).toFixed(4)),
    impurityRemovalPh: demanganizationCurrentPh,
    impurityCopperRemovedPct: Number(Math.max(85, Math.min(99.8, (feRemovalPct + mnRemovalPct) * 0.5)).toFixed(1)),
    coPrecipitationYieldPct: Number(coPrecipYieldPct.toFixed(1)),
    reagentConsumptionKgH,
    coMetalProductionTph: Number(coMetalTph.toFixed(3)),
    coMetalProductionTpd: Number(coMetalTpd.toFixed(2)),
    coHydroxideCakeTpd: Number(coHydroxideCakeTpd.toFixed(1)),
    barrenLiquorFlowM3h: coStripLiquorFlowM3h,
    barrenCoPpm,
  };

  // 4d. Unit 520: Cobalt Hydroxide Filtration, Cake Washing & Drying (EP-520 -> FP-520 -> DR-520 -> BG-520)
  const prevCoFilt = prev.cobaltFiltration ?? defaultFp.cobaltFiltration!;
  const coDrySolidsTph = feMnActive ? coHydroxideCakeTpd / 24.0 : 0;
  const coFiltSlurryM3h = feMnActive ? Number((coStripLiquorFlowM3h + reagentConsumptionKgH / 1150).toFixed(1)) : 0;
  const coThickenerPct = Math.max(20, Math.min(44, prevCoFilt.thickenerUnderflowPct || 32.0));
  const coFiltEnabled = prevCoFilt.filtrationEnabled;
  const coFilterPressureBar = Number(Math.max(4.0, Math.min(12.0, prevCoFilt.filterPressureBar || 8.5)).toFixed(1));
  const washedCakeMoisturePct = !feMnActive
    ? prevCoFilt.washedCakeMoisturePct
    : !coFiltEnabled
    ? 58.0
    : prevCoFilt.controlMode === 'AUTO'
    ? Number(Math.max(34.0, Math.min(48.0, 46.52 - (coFilterPressureBar - 4.0) * 1.45)).toFixed(1))
    : Number(Math.max(32.0, Math.min(54.0, prevCoFilt.washedCakeMoisturePct)).toFixed(1));

  const cakeWashWaterRatio = coFiltEnabled && feMnActive ? Math.max(0.4, Math.min(2.8, prevCoFilt.cakeWashWaterRatio || 1.4)) : 0;
  const cakeWashWaterM3h = Number((coDrySolidsTph * cakeWashWaterRatio).toFixed(1));
  const waterInWetCakeTph = coDrySolidsTph > 0
    ? coDrySolidsTph * (washedCakeMoisturePct / Math.max(40, 100 - washedCakeMoisturePct))
    : 0;
  const coFiltrateRecoveredM3h = coFiltEnabled && feMnActive
    ? Number(Math.max(0, coStripLiquorFlowM3h + cakeWashWaterM3h - waterInWetCakeTph).toFixed(1))
    : 0;

  const coDryerRunning = feMnActive && prevCoFilt.dryerRunning;
  const dryerTempC = Number(Math.max(95, Math.min(185, prevCoFilt.dryerTemperatureC || 135)).toFixed(1));
  const targetDriedMoisturePct = Number(Math.max(6.0, Math.min(25.0, prevCoFilt.targetDriedMoisturePct || 12.0)).toFixed(1));
  const thermalMinMoisture = Math.max(6.0, Math.min(34.0, 32.0 - (dryerTempC - 95) * 0.55));
  const driedCakeMoisturePct = !coDryerRunning
    ? washedCakeMoisturePct
    : prevCoFilt.controlMode === 'AUTO'
    ? Number(Math.max(thermalMinMoisture, targetDriedMoisturePct).toFixed(1))
    : Number(Math.max(thermalMinMoisture, Math.min(washedCakeMoisturePct, prevCoFilt.driedCakeMoisturePct)).toFixed(1));
  const driedCakeSolidsPct = Number((100 - driedCakeMoisturePct).toFixed(1));

  const waterInDriedCakeTph = coDrySolidsTph > 0
    ? coDrySolidsTph * (driedCakeMoisturePct / Math.max(40, driedCakeSolidsPct))
    : 0;
  const evaporatedWaterTph = Number(Math.max(0, waterInWetCakeTph - waterInDriedCakeTph).toFixed(2));
  const driedCakeProductionTph = Number((coDrySolidsTph + waterInDriedCakeTph).toFixed(2));
  const driedCakeProductionTpd = Number((driedCakeProductionTph * 24).toFixed(1));
  const baggingRateBagsPerHour = Number(driedCakeProductionTph.toFixed(1));

  const dryerThermalPowerMw = coDryerRunning && coDrySolidsTph > 0
    ? Number((0.45 + evaporatedWaterTph * 0.82).toFixed(2))
    : 0;
  const dryerSteamConsumptionKgH = Number((dryerThermalPowerMw * 1550).toFixed(0));
  const filtrationDryingPowerMw = feMnActive
    ? Number(
        (
          (coFiltEnabled ? 0.28 + coDrySolidsTph * 0.025 + coFilterPressureBar * 0.015 : 0.05) +
          (coDryerRunning ? 0.35 + evaporatedWaterTph * 0.04 : 0)
        ).toFixed(2)
      )
    : 0.05;

  const coFiltStatus = !feMnActive
    ? ('STOPPED' as const)
    : !coFiltEnabled || !coDryerRunning || driedCakeMoisturePct > 18.0
    ? ('WARNING' as const)
    : ('RUNNING' as const);

  const cobaltFiltration = {
    ...prevCoFilt,
    status: coFiltStatus,
    filtrationEnabled: coFiltEnabled,
    dryerRunning: prevCoFilt.dryerRunning,
    feedSlurryM3h: coFiltSlurryM3h,
    feedSolidsTph: Number(coDrySolidsTph.toFixed(2)),
    thickenerUnderflowPct: coThickenerPct,
    filterPressureBar: coFilterPressureBar,
    cakeWashWaterRatio,
    cakeWashWaterM3h,
    washedCakeMoisturePct,
    dryerTemperatureC: dryerTempC,
    targetDriedMoisturePct,
    driedCakeMoisturePct,
    driedCakeSolidsPct,
    driedCakeProductionTph,
    driedCakeProductionTpd,
    dryBasisCakeTpd: Number(coHydroxideCakeTpd.toFixed(1)),
    evaporatedWaterTph,
    filtrateRecoveredM3h: coFiltrateRecoveredM3h,
    cobaltBaggedGradePct: prev.cobalt.cobaltCakeCoPct,
    baggingRateBagsPerHour,
    filtrationDryingPowerMw,
    dryerThermalPowerMw,
    dryerSteamConsumptionKgH,
  };

  // 5. Unit 700: Water Treatment Plant (WTP) & 4 Solution Ponds (BP-PLS, BP-RAF, BP-ORS, BP-EAU)
  const tsfTailingsFlow = neutralizationSection?.tailingsDischargeM3h ?? Math.max(180, inputs.washWaterFlowM3h + 120);
  const maxReclaimableTsf = tsfTailingsFlow * 0.78;
  const tsfDecantReclaim = prevWtp.clarifierRunning
    ? Math.min(maxReclaimableTsf, Math.max(0, prevWtp.tsfDecantReclaimFlowM3h))
    : 0;
  const coBarrenFrac = Math.max(0, Math.min(100, prevWtp.cobaltBarrenToWtpPct)) / 100;
  const cobaltBarrenInflowM3h = (coSxRaffinateFlowM3h + cobalt.barrenLiquorFlowM3h) * coBarrenFrac;
  const stormPondInflowM3h = prevPonds.emergencyReturnPumpOn
    ? Math.max(0, prevPonds.emergencyBleedToWtpM3h)
    : 0;
  const totalWtpInflowM3h = tsfDecantReclaim + cobaltBarrenInflowM3h + stormPondInflowM3h;

  const tsfCuPpm = neutralizationSection?.effluentCuPpm ?? 0.32;
  const tsfCoPpm = neutralizationSection?.effluentCoPpm ?? 0.78;
  const denomFlow = Math.max(1, totalWtpInflowM3h);
  const blendCuPpm =
    (tsfDecantReclaim * tsfCuPpm + cobaltBarrenInflowM3h * 2.2 + stormPondInflowM3h * 45.0) / denomFlow;
  const blendCoPpm =
    (tsfDecantReclaim * tsfCoPpm + cobaltBarrenInflowM3h * Math.min(80, barrenCoPpm * 0.08 + coSxRaffinateCoGl * 1000) + stormPondInflowM3h * 8.0) / denomFlow;
  const blendTdsPpm =
    (tsfDecantReclaim * 3100 + cobaltBarrenInflowM3h * 14500 + stormPondInflowM3h * 4800) / denomFlow;

  const clarifierCurrentPh = Number(
    (prevWtp.clarifierCurrentPh + (prevWtp.clarifierPhSetpoint - prevWtp.clarifierCurrentPh) * 0.35).toFixed(2)
  );
  const coagEff = prevWtp.clarifierRunning
    ? Math.min(0.96, 0.65 + (Math.min(80, prevWtp.coagulantDosingPpm) / 80) * 0.28)
    : 0.2;
  const clarifierSludgeBleedM3h = prevWtp.clarifierRunning ? totalWtpInflowM3h * 0.035 : 0;
  const postClarifierFlow = Math.max(0, totalWtpInflowM3h - clarifierSludgeBleedM3h);

  const filterTurbidityNtu = prevWtp.clarifierRunning
    ? Number(Math.max(0.22, 1.45 - Math.min(6, prevWtp.flocculantDosingPpm) * 0.24).toFixed(2))
    : 8.4;
  const filterDpBar = Number((0.32 + (totalWtpInflowM3h / 450) * 0.48).toFixed(2));

  const roRecFrac = Math.max(0.55, Math.min(0.90, prevWtp.roRecoveryPct / 100));
  const roActive = prevWtp.roSkidRunning && prevWtp.clarifierRunning && postClarifierFlow > 5;
  const treatedPermeateFlowM3h = roActive
    ? postClarifierFlow * roRecFrac
    : postClarifierFlow;
  const roBrineRejectFlowM3h = roActive
    ? postClarifierFlow * (1 - roRecFrac)
    : 0;
  const roSaltRejectionPct = roActive ? Number((98.6 - Math.max(0, prevWtp.roRecoveryPct - 82) * 0.14).toFixed(1)) : 0;
  const roFeedPressureBar = roActive ? Number((14.2 + (prevWtp.roRecoveryPct - 75) * 0.35).toFixed(1)) : 0;

  const clarifiedCuPpm = blendCuPpm * (1 - coagEff * 0.88);
  const clarifiedCoPpm = blendCoPpm * (1 - coagEff * 0.85);
  const treatedCuPpm = Number((roActive ? clarifiedCuPpm * 0.035 : clarifiedCuPpm).toFixed(3));
  const treatedCoPpm = Number((roActive ? clarifiedCoPpm * 0.045 : clarifiedCoPpm).toFixed(3));
  const treatedTdsPpm = Math.round(roActive ? blendTdsPpm * (1 - roSaltRejectionPct / 100) * 1.15 : blendTdsPpm * 0.78);
  const treatedPh = Number(clarifierCurrentPh.toFixed(2));
  const dischargeCompliant =
    prevWtp.clarifierRunning &&
    treatedCuPpm <= 0.15 &&
    treatedCoPpm <= 0.25 &&
    treatedTdsPpm <= 500 &&
    treatedPh >= 6.5 &&
    treatedPh <= 8.5;

  const washDemandM3h = inputs.washWaterFlowM3h;
  const targetPondSupply = washDemandM3h + 18;
  const recycleToWashPondM3h = Math.min(treatedPermeateFlowM3h, targetPondSupply);
  const environmentalDischargeM3h = Math.max(0, treatedPermeateFlowM3h - recycleToWashPondM3h);

  const rawWaterMakeupM3h =
    prevWtp.controlMode === 'AUTO'
      ? Number(Math.max(4, targetPondSupply - recycleToWashPondM3h).toFixed(1))
      : prevPonds.rawWaterMakeupM3h;

  const totalWaterDemand = Math.max(1, targetPondSupply);
  const totalWaterReclaimPct = Number(Math.min(96.5, (recycleToWashPondM3h / totalWaterDemand) * 100).toFixed(1));
  const freshWaterSavingsPct = totalWaterReclaimPct;
  const specificWaterM3PerTonne = solidsTph > 0 ? Number((rawWaterMakeupM3h / solidsTph).toFixed(2)) : 0;
  const waterTreatmentPowerMw = Number(
    ((roActive ? 0.44 + treatedPermeateFlowM3h * 0.0018 : 0.14) + 0.28).toFixed(2)
  );

  const wtpStatus =
    !prevWtp.clarifierRunning
      ? ('STOPPED' as const)
      : !dischargeCompliant
      ? ('WARNING' as const)
      : ('RUNNING' as const);

  const waterTreatment = {
    ...prevWtp,
    status: wtpStatus,
    tsfDecantReclaimFlowM3h: Number(tsfDecantReclaim.toFixed(1)),
    cobaltBarrenInflowM3h: Number(cobaltBarrenInflowM3h.toFixed(1)),
    stormPondInflowM3h: Number(stormPondInflowM3h.toFixed(1)),
    totalWtpInflowM3h: Number(totalWtpInflowM3h.toFixed(1)),
    clarifierCurrentPh,
    clarifierSludgeBleedM3h: Number(clarifierSludgeBleedM3h.toFixed(1)),
    filterTurbidityNtu,
    filterDpBar,
    roFeedPressureBar,
    roSaltRejectionPct,
    treatedPermeateFlowM3h: Number(treatedPermeateFlowM3h.toFixed(1)),
    roBrineRejectFlowM3h: Number(roBrineRejectFlowM3h.toFixed(1)),
    treatedCuPpm,
    treatedCoPpm,
    treatedTdsPpm,
    treatedPh,
    recycleToWashPondM3h: Number(recycleToWashPondM3h.toFixed(1)),
    environmentalDischargeM3h: Number(environmentalDischargeM3h.toFixed(1)),
    dischargeCompliant,
    totalWaterReclaimPct,
    freshWaterSavingsPct,
    specificWaterM3PerTonne,
    waterTreatmentPowerMw,
  };

  // Update the 4 Solution Ponds with smooth inventory integration
  const defaultPonds = defaultFp.solutionPonds.ponds;
  const basePonds = prevPonds.ponds && prevPonds.ponds.length === 4 ? prevPonds.ponds : defaultPonds;

  const updatedPonds = basePonds.map(p => {
    let inflow = p.inflowM3h;
    let outflow = p.outflowM3h;
    let cuGl = p.cuGl;
    let coGl = p.coGl;
    let freeAcidGl = p.freeAcidGl;
    let ph = p.ph;
    let tdsPpm = p.tdsPpm;

    if (p.id === 'BP-PLS') {
      inflow = ccdPlsFlow;
      outflow = plsFlow;
      cuGl = plsCu;
      coGl = plsCo;
      freeAcidGl = 3.8;
      ph = 1.95;
      tdsPpm = 42800;
    } else if (p.id === 'BP-RAF') {
      inflow = rafTotalInflowM3h;
      outflow = bpRafOutflowM3h;
      cuGl = mixedRafCuGl;
      coGl = mixedRafCoGl;
      freeAcidGl = sx.raffinateAcidGl;
      ph = 1.40;
      tdsPpm = 38600;
    } else if (p.id === 'BP-ORS') {
      inflow = prevPonds.emergencyStormInflowM3h;
      outflow = stormPondInflowM3h;
      cuGl = 0.045;
      coGl = 0.008;
      freeAcidGl = 0.15;
      ph = 4.6;
      tdsPpm = 4800;
    } else if (p.id === 'BP-EAU') {
      inflow = recycleToWashPondM3h + rawWaterMakeupM3h;
      outflow = prevPonds.processWaterSupplyPumpOn ? washDemandM3h : 0;
      cuGl = Number((treatedCuPpm / 1000).toFixed(4));
      coGl = Number((treatedCoPpm / 1000).toFixed(4));
      freeAcidGl = 0;
      ph = treatedPh;
      tdsPpm = Math.round((recycleToWashPondM3h * treatedTdsPpm + rawWaterMakeupM3h * 210) / Math.max(1, inflow));
    }

    const netDeltaM3PerStep = (inflow - outflow) * 0.008;
    const nextVol = Math.max(p.capacityM3 * 0.12, Math.min(p.capacityM3 * 0.96, p.volumeM3 + netDeltaM3PerStep));
    const levelPct = Number(((nextVol / p.capacityM3) * 100).toFixed(1));
    const pondStatus =
      levelPct >= 90 || levelPct <= 18
        ? ('ALARM' as const)
        : levelPct >= 84 || levelPct <= 24
        ? ('WARNING' as const)
        : ('RUNNING' as const);

    return {
      ...p,
      volumeM3: Number(nextVol.toFixed(0)),
      levelPct,
      inflowM3h: Number(inflow.toFixed(1)),
      outflowM3h: Number(outflow.toFixed(1)),
      cuGl: Number(cuGl.toFixed(p.id === 'BP-EAU' ? 4 : 3)),
      coGl: Number(coGl.toFixed(p.id === 'BP-EAU' ? 4 : 3)),
      freeAcidGl: Number(freeAcidGl.toFixed(1)),
      ph: Number(ph.toFixed(2)),
      tdsPpm,
      status: pondStatus,
    };
  });

  const anyPondAlarm = updatedPonds.some(p => p.status === 'ALARM');
  const anyPondWarning = updatedPonds.some(p => p.status === 'WARNING');
  const solutionPonds = {
    ...prevPonds,
    rawWaterMakeupM3h,
    status: anyPondAlarm ? ('ALARM' as const) : anyPondWarning ? ('WARNING' as const) : ('RUNNING' as const),
    ponds: updatedPonds,
  };

  // Harmonized End-to-End Recovery Chain (Flotation × Hydrometallurgy × SX/EW & Co)
  const mainConcCuTph = concentrateToLeachTph * (oreGradeCuPct / 100);
  const flashConcCuTph = concentrateToFlotSxTph * (oreGradeCuPct / 100);
  const totalConcCuTph = mainConcCuTph + flashConcCuTph;
  const romCuTph = totalConcCuTph / Math.max(0.05, flotationCuRecoveryPct / 100);
  const mainPathCuRecovery =
    (effectiveCuExtractionPct / 100) * (kpis.cuRecoveryPct / 100) * sxEff * (ewPlatingYieldPct / 100) * (ewActive ? 1 : 0);
  const flashPathCuRecovery =
    (flashLeachCuRecPct / 100) * (flotSxEffPct / 100) * (ewPlatingYieldPct / 100) * (ewActive ? 1 : 0);
  const harmonizedCathodeCuTph =
    mainConcCuTph * mainPathCuRecovery + flashConcCuTph * flashPathCuRecovery;

  const concentrateToMetalCuPct = totalConcCuTph > 0
    ? Number(Math.min(99.5, (harmonizedCathodeCuTph / totalConcCuTph) * 100).toFixed(1))
    : 0;
  const oreToMetalCuPct = romCuTph > 0
    ? Number(Math.min(98.5, (harmonizedCathodeCuTph / romCuTph) * 100).toFixed(1))
    : 0;

  const concentrateCoTph = concentrateTph * (oreGradeCoPct / 100);
  const romCoTph = concentrateCoTph / Math.max(0.05, flotationCoRecoveryPct / 100);
  const coSxStageEffForChain = coSxActive ? coExtractionEfficiencyPct : 100.0;
  const concentrateToMetalCoPct = solidsTph > 0 && feMnActive
    ? Number(
        (
          (effectiveCoExtractionPct / 100) *
          (kpis.coRecoveryPct / 100) *
          (1 - coLossPct / 100) *
          (coSxStageEffForChain / 100) *
          (coPrecipYieldPct / 100) *
          100
        ).toFixed(1)
      )
    : 0;
  const oreToMetalCoPct = Number(((flotationCoRecoveryPct / 100) * (concentrateToMetalCoPct / 100) * 100).toFixed(1));

  // Co Mass Balance Closure across U-450 -> U-510 -> U-500 (kg/h)
  const coInFeMnKgH = bleedInflowM3h * mixedRafCoGl;
  const feMnSludgeLossKgH = Math.max(0, coInFeMnKgH - coLeavingFeMnKgH);
  const coSxRafLossKgH = Math.max(0, coLeavingFeMnKgH - coTransferredKgH);
  const coAccountedOutKgH = coMetalTph * 1000 + feMnSludgeLossKgH + coSxRafLossKgH + barrenCoKgH;
  const coMassBalanceClosurePct = coInFeMnKgH > 0
    ? Number(((coAccountedOutKgH / coInFeMnKgH) * 100).toFixed(1))
    : 100.0;

  const recoveryChain = {
    flotationCuPct: flotationCuRecoveryPct,
    flotationCoPct: flotationCoRecoveryPct,
    leachCuPct: effectiveCuExtractionPct,
    leachCoPct: effectiveCoExtractionPct,
    ccdCuPct: Number(kpis.cuRecoveryPct.toFixed(1)),
    ccdCoPct: Number(kpis.coRecoveryPct.toFixed(1)),
    cuSxPct: Number((sxEff * 100).toFixed(1)),
    ewPlatingCuPct: ewPlatingYieldPct,
    flotationSxCuPct: flotSxEffPct,
    flotationSxShareOfCuCathodePct: totalCuTransferredTph > 0
      ? Number(((flotCuTransferredTph / totalCuTransferredTph) * 100).toFixed(1))
      : 0,
    feMnCoRetainedPct: Number((100 - coLossPct).toFixed(1)),
    coSxPct: coExtractionEfficiencyPct,
    coPrecipPct: Number(coPrecipYieldPct.toFixed(1)),
    coBleedSplitPct: Number((bleedFrac * 100).toFixed(1)),
    concentrateToMetalCuPct,
    oreToMetalCuPct,
    concentrateToMetalCoPct,
    oreToMetalCoPct,
    romCuTph: Number(romCuTph.toFixed(2)),
    concentrateCuTph: Number(totalConcCuTph.toFixed(2)),
    cathodeCuTph: ew.cathodeCuProductionTph,
    romCoTph: Number(romCoTph.toFixed(2)),
    concentrateCoTph: Number(concentrateCoTph.toFixed(2)),
    coMetalTph: cobalt.coMetalProductionTph,
    coMassBalanceClosurePct,
  };

  const overallCuRecoveryPct = oreToMetalCuPct;
  const overallCoRecoveryPct = oreToMetalCoPct;
  const millingAndPumpPowerMw = (solidsTph * 0.032) + 2.6;
  const totalPlantPowerMw = Number((flotationPowerMw + filtrationPowerMw + millingAndPumpPowerMw + rectifierPowerMw + filtrationDryingPowerMw + waterTreatmentPowerMw + 0.35).toFixed(1));

  return {
    flotation,
    filtration,
    leaching,
    sx,
    ew,
    ironMnRemoval,
    cobalt,
    cobaltFiltration,
    solutionPonds,
    waterTreatment,
    recoveryChain,
    overallCuRecoveryPct,
    overallCoRecoveryPct,
    totalPlantPowerMw,
  };
}

// Analytical counter-current tridiagonal solver for 7 CCD stages
function solveCcdConcentrations(
  cFeed: number,
  cWash: number,
  qFeedLiq: number,
  qUnderflowLiq: number[],
  qOverflowLiq: number[],
  qWash: number
): number[] {
  // We solve system: For stage i:
  // (Q_und,i + Q_ovf,i) * C_i - Q_und,i-1 * C_i-1 - Q_ovf,i+1 * C_i+1 = InflowSource
  const N = 7;
  const A: number[][] = Array.from({ length: N }, () => new Array(N).fill(0));
  const B: number[] = new Array(N).fill(0);

  for (let i = 0; i < N; i++) {
    const qOut = (qUnderflowLiq[i] || 114) + (qOverflowLiq[i] || 240);
    A[i][i] = qOut;

    // Previous stage underflow contribution
    if (i > 0) {
      A[i][i - 1] = - (qUnderflowLiq[i - 1] || 114);
    } else {
      // Stage 1 gets feed
      B[i] += qFeedLiq * cFeed;
    }

    // Next stage overflow contribution
    if (i < N - 1) {
      A[i][i + 1] = - (qOverflowLiq[i + 1] || 240);
    } else {
      // Stage 7 gets wash water
      B[i] += qWash * cWash;
    }
  }

  // Gaussian elimination for tridiagonal system
  const x = new Array(N).fill(0);
  for (let i = 0; i < N - 1; i++) {
    if (Math.abs(A[i][i]) < 1e-6) continue;
    const factor = A[i + 1][i] / A[i][i];
    A[i + 1][i] = 0;
    A[i + 1][i + 1] -= factor * A[i][i + 1];
    B[i + 1] -= factor * B[i];
  }

  // Back substitution
  if (Math.abs(A[N - 1][N - 1]) > 1e-6) {
    x[N - 1] = Math.max(0.001, B[N - 1] / A[N - 1][N - 1]);
  }
  for (let i = N - 2; i >= 0; i--) {
    if (Math.abs(A[i][i]) > 1e-6) {
      x[i] = Math.max(0.001, (B[i] - A[i][i + 1] * x[i + 1]) / A[i][i]);
    }
  }

  return x;
}

// Alarm evaluator
function evaluateAlarms(
  simTime: number,
  decanters: DecanterState[],
  kpis: any,
  validation: any,
  feedSection: FeedSectionState,
  neutralizationSection: NeutralizationSectionState,
  fullPlant: FullPlantState,
  alarms: Alarm[],
  alarmHistory: Alarm[]
) {
  const timestamp = new Date().toLocaleTimeString();

  const checkAlarm = (
    id: string,
    equipId: string,
    equipName: string,
    condition: boolean,
    severity: 'CRITICAL' | 'WARNING' | 'INFORMATION',
    category: any,
    descFr: string,
    descEn: string,
    triggerCond: string,
    val: number,
    threshold: number,
    unit: string
  ) => {
    const existingIndex = alarms.findIndex(a => a.id === id && !a.cleared);

    if (condition) {
      if (existingIndex === -1) {
        const newAlarm: Alarm = {
          id,
          timestamp,
          simTimeSeconds: simTime,
          equipmentId: equipId,
          equipmentName: equipName,
          category,
          severity,
          description: descEn,
          descriptionFr: descFr,
          triggerCondition: triggerCond,
          currentValue: val,
          threshold,
          unit,
          acknowledged: false,
          cleared: false,
        };
        alarms.push(newAlarm);
        alarmHistory.unshift({ ...newAlarm });
      } else {
        // update value
        alarms[existingIndex].currentValue = val;
      }
    } else {
      if (existingIndex !== -1) {
        // clear alarm
        alarms[existingIndex].cleared = true;
        alarms[existingIndex].clearedAt = timestamp;
      }
    }
  };

  // Evaluate Feed Section
  checkAlarm(
    'ALM-FEED-PUMP-STOP',
    'P-101',
    'Pompe Alimentation CCD (P-101)',
    !feedSection.slurryFeedPumpRunning,
    'CRITICAL',
    'EQUIPMENT',
    'Pompe d\'alimentation pulpe P-101 arrêtée - Arrêt débit CCD-01',
    'Feed slurry pump P-101 stopped - CCD-01 feed starvation',
    'Pump Stopped',
    0,
    1,
    'status'
  );

  // Evaluate each decanter
  decanters.forEach(d => {
    // High bed level
    checkAlarm(
      `ALM-LVL-HIGH-${d.id}`,
      d.id,
      d.name,
      d.bedLevelM > 2.7,
      d.bedLevelM > 3.2 ? 'CRITICAL' : 'WARNING',
      'HYDRAULIC',
      `Niveau de lit de boue très élevé sur ${d.id}`,
      `High mud bed level on ${d.id}`,
      'Level > 2.7m',
      Number(d.bedLevelM.toFixed(2)),
      2.7,
      'm'
    );

    // High torque
    checkAlarm(
      `ALM-TRQ-HIGH-${d.id}`,
      d.id,
      d.name,
      d.rakeTorquePct > 75.0,
      d.rakeTorquePct > 90.0 ? 'CRITICAL' : 'WARNING',
      'EQUIPMENT',
      `Couple râteau critique sur ${d.id} - Risque d'envasement`,
      `Critical rake torque on ${d.id} - Bogging hazard`,
      'Torque > 75%',
      Number(d.rakeTorquePct.toFixed(1)),
      75.0,
      '%'
    );

    // Pump stopped
    checkAlarm(
      `ALM-PUMP-STOP-${d.id}`,
      d.id,
      d.name,
      !d.underflowPumpRunning,
      'CRITICAL',
      'EQUIPMENT',
      `Pompe de sousverse arrêtée sur ${d.id}`,
      `Underflow pump stopped on ${d.id}`,
      'Pump Stopped',
      0,
      1,
      'status'
    );

    // Slurry transfer valve closed
    checkAlarm(
      `ALM-VALVE-CLOSED-${d.id}`,
      d.id,
      d.name,
      d.underflowValveOpen === false,
      'CRITICAL',
      'EQUIPMENT',
      `Vanne transfert pulpe XV-0${d.stageNumber} fermée sur ${d.id}`,
      `Slurry transfer valve XV-0${d.stageNumber} closed on ${d.id}`,
      'Valve Closed',
      0,
      1,
      'status'
    );
  });

  // Neutralization Section Alarms
  checkAlarm(
    'ALM-NEUT-PH-LOW',
    'TK-201',
    'Neutralisation Résidus (TK-201)',
    neutralizationSection.currentPh < 6.5,
    'CRITICAL',
    'PROCESS',
    `pH acide non conforme en neutralisation (${neutralizationSection.currentPh.toFixed(1)}) - Rejet TSF interdit`,
    `Acidic out-of-spec pH in neutralization (${neutralizationSection.currentPh.toFixed(1)}) - TSF discharge violation`,
    'pH < 6.5',
    Number(neutralizationSection.currentPh.toFixed(2)),
    6.5,
    'pH'
  );

  checkAlarm(
    'ALM-NEUT-PH-HIGH',
    'TK-201',
    'Neutralisation Résidus (TK-201)',
    neutralizationSection.currentPh > 9.5,
    'WARNING',
    'PROCESS',
    `pH très élevé en neutralisation (${neutralizationSection.currentPh.toFixed(1)}) - Surdosage lait de chaux`,
    `Excessive alkaline pH in neutralization (${neutralizationSection.currentPh.toFixed(1)}) - Overdosing milk of lime`,
    'pH > 9.5',
    Number(neutralizationSection.currentPh.toFixed(2)),
    9.5,
    'pH'
  );

  checkAlarm(
    'ALM-NEUT-AGIT-STOP',
    'AG-201',
    'Agitateur Neutralisation (AG-201)',
    !neutralizationSection.agitator1Running,
    'WARNING',
    'EQUIPMENT',
    'Agitateur cuve de neutralisation arrêté - Risque de sédimentation',
    'Neutralization agitator stopped - Slurry settling hazard',
    'Agitator Stopped',
    0,
    1,
    'status'
  );

  // Circuit-wide alarms
  checkAlarm(
    'ALM-CIRCUIT-MBAL',
    'CIRCUIT',
    'Bilan Massique',
    !validation.isValid,
    validation.cuBalanceErrorPct > 5.0 ? 'CRITICAL' : 'WARNING',
    'MODEL_VALIDATION',
    `Écart de conservation de matière (> ${validation.tolerancePct}%)`,
    `Mass balance conservation deviation (> ${validation.tolerancePct}%)`,
    'Error > Tolerance',
    Number(validation.cuBalanceErrorPct.toFixed(2)),
    validation.tolerancePct,
    '%'
  );

  checkAlarm(
    'ALM-WASHRATIO-LOW',
    'CIRCUIT',
    'Eau de Lavage',
    kpis.washRatio < 1.45,
    'WARNING',
    'PROCESS',
    `Taux de lavage faible (W/Lu < 1.45) - Pertes métal accrues`,
    `Low wash ratio (W/Lu < 1.45) - Increased metal losses`,
    'W/Lu < 1.45',
    Number(kpis.washRatio.toFixed(2)),
    1.45,
    'ratio'
  );

  // Concentration & Cu/Co Recovery Monitoring (Leaching, 7-Stage CCD, SX, EW, Neutralization)
  checkAlarm(
    'ALM-CCD-CU-REC-LOW',
    'CCD-01..07',
    'Train Lavage CCD (Cu)',
    kpis.cuRecoveryPct < 93.0,
    kpis.cuRecoveryPct < 88.0 ? 'CRITICAL' : 'WARNING',
    'PROCESS',
    `Récupération Cu CCD sous le seuil (${kpis.cuRecoveryPct.toFixed(1)}% < 93.0%)`,
    `CCD Copper recovery below threshold (${kpis.cuRecoveryPct.toFixed(1)}% < 93.0%)`,
    'Cu Recovery < 93%',
    Number(kpis.cuRecoveryPct.toFixed(2)),
    93.0,
    '%'
  );

  checkAlarm(
    'ALM-CCD-CO-REC-LOW',
    'CCD-01..07',
    'Train Lavage CCD (Co)',
    kpis.coRecoveryPct < 92.5,
    kpis.coRecoveryPct < 87.5 ? 'CRITICAL' : 'WARNING',
    'PROCESS',
    `Récupération Co CCD sous le seuil (${kpis.coRecoveryPct.toFixed(1)}% < 92.5%)`,
    `CCD Cobalt recovery below threshold (${kpis.coRecoveryPct.toFixed(1)}% < 92.5%)`,
    'Co Recovery < 92.5%',
    Number(kpis.coRecoveryPct.toFixed(2)),
    92.5,
    '%'
  );

  checkAlarm(
    'ALM-CCD7-CU-LOSS',
    'CCD-07',
    'Sousverse CCD-07 (Cu)',
    kpis.tailingsCuLossGl > 1.2,
    kpis.tailingsCuLossGl > 1.8 ? 'CRITICAL' : 'WARNING',
    'PROCESS',
    `Concentration Cu élevée dans rejets CCD-07 (${kpis.tailingsCuLossGl.toFixed(2)} g/L > 1.20 g/L)`,
    `High Cu concentration in CCD-07 tailings (${kpis.tailingsCuLossGl.toFixed(2)} g/L > 1.20 g/L)`,
    'CCD-07 Cu > 1.20 g/L',
    Number(kpis.tailingsCuLossGl.toFixed(2)),
    1.2,
    'g/L'
  );

  const leachEffCu = fullPlant.leaching.effectiveCuExtractionPct ?? fullPlant.leaching.leachCuExtractionPct;
  checkAlarm(
    'ALM-LEACH-CU-EXT',
    'LT-101..104',
    'Lixiviation Cu',
    leachEffCu < 89.0,
    leachEffCu < 82.0 ? 'CRITICAL' : 'WARNING',
    'PROCESS',
    `Rendement extraction Cu lixiviation faible (${leachEffCu.toFixed(1)}% < 89%)`,
    `Leaching Cu extraction below threshold (${leachEffCu.toFixed(1)}% < 89%)`,
    'Leach Cu Ext < 89%',
    Number(leachEffCu.toFixed(1)),
    89.0,
    '%'
  );

  const flot = fullPlant.flotation;
  if (flot && flot.flotationEnabled) {
    checkAlarm(
      'ALM-FLOT-REC-LOW',
      'U-050',
      'Flottation Cu/Co (U-050)',
      flot.flotationCuRecoveryPct < 91.0 || flot.flotationCoRecoveryPct < 89.0,
      flot.flotationCuRecoveryPct < 86.0 ? 'CRITICAL' : 'WARNING',
      'PROCESS',
      `Récupération Flottation basse (Cu ${flot.flotationCuRecoveryPct.toFixed(1)}% · Co ${flot.flotationCoRecoveryPct.toFixed(1)}%)`,
      `Low Flotation recovery (Cu ${flot.flotationCuRecoveryPct.toFixed(1)}% · Co ${flot.flotationCoRecoveryPct.toFixed(1)}%)`,
      'Flot Cu < 91% or Co < 89%',
      Number(flot.flotationCuRecoveryPct.toFixed(1)),
      91.0,
      '%'
    );
  }

  checkAlarm(
    'ALM-SX-EFF-LOW',
    'U-300',
    'Extraction par Solvant (SX)',
    fullPlant.sx.extractionEfficiencyPct < 90.0 || fullPlant.sx.raffinateCuGl > 1.5,
    fullPlant.sx.raffinateCuGl > 2.2 ? 'CRITICAL' : 'WARNING',
    'PROCESS',
    `Fuite Cu au raffinat SX (${fullPlant.sx.raffinateCuGl.toFixed(2)} g/L · Eff. ${fullPlant.sx.extractionEfficiencyPct.toFixed(1)}%)`,
    `SX Raffinate Cu slip (${fullPlant.sx.raffinateCuGl.toFixed(2)} g/L · Eff. ${fullPlant.sx.extractionEfficiencyPct.toFixed(1)}%)`,
    'SX Eff < 90% or Raff Cu > 1.5 g/L',
    Number(fullPlant.sx.raffinateCuGl.toFixed(2)),
    1.5,
    'g/L'
  );

  const coSx = fullPlant.sx.cobaltSx;
  if (coSx && coSx.enabled) {
    checkAlarm(
      'ALM-COSX-REC-LOW',
      'U-510',
      'SX Cobalt Cyanex 272 (U-510)',
      coSx.coExtractionEfficiencyPct < 92.0,
      coSx.coExtractionEfficiencyPct < 85.0 ? 'CRITICAL' : 'WARNING',
      'PROCESS',
      `Rendement extraction Co-SX (U-510) bas (${coSx.coExtractionEfficiencyPct.toFixed(1)}% < 92.0%)`,
      `Low Co-SX extraction efficiency (${coSx.coExtractionEfficiencyPct.toFixed(1)}% < 92.0%)`,
      'Co-SX Eff < 92%',
      Number(coSx.coExtractionEfficiencyPct.toFixed(1)),
      92.0,
      '%'
    );
  }

  checkAlarm(
    'ALM-EW-ELECTROLYTE',
    'U-400',
    'Électrolyse Cuivre (EW)',
    !fullPlant.ew.rectifierRunning || fullPlant.sx.advanceElectrolyteCuGl < 42.0 || fullPlant.ew.currentEfficiencyPct < 88.0,
    !fullPlant.ew.rectifierRunning ? 'CRITICAL' : 'WARNING',
    'EQUIPMENT',
    !fullPlant.ew.rectifierRunning
      ? 'Redresseur EW TR-401 arrêté - Arrêt production cathodes Cu'
      : `Électrolyte riche / rendement courant EW bas (${fullPlant.sx.advanceElectrolyteCuGl.toFixed(1)} g/L · ${fullPlant.ew.currentEfficiencyPct.toFixed(1)}%)`,
    !fullPlant.ew.rectifierRunning
      ? 'EW Rectifier TR-401 offline - Copper cathode plating stopped'
      : `Low EW advance Cu or current efficiency (${fullPlant.sx.advanceElectrolyteCuGl.toFixed(1)} g/L · ${fullPlant.ew.currentEfficiencyPct.toFixed(1)}%)`,
    'Rectifier OFF or Adv Cu < 42 g/L',
    Number(fullPlant.sx.advanceElectrolyteCuGl.toFixed(1)),
    42.0,
    'g/L'
  );

  checkAlarm(
    'ALM-NEUT-METALS-HIGH',
    'TK-204',
    'Effluent Neutralisation (TK-204)',
    neutralizationSection.effluentCuPpm > 0.5 || neutralizationSection.effluentCoPpm > 1.0,
    neutralizationSection.effluentCuPpm > 1.5 || neutralizationSection.effluentCoPpm > 3.0 ? 'CRITICAL' : 'WARNING',
    'PROCESS',
    `Métaux dissous résiduels TK-204 hors norme (Cu ${neutralizationSection.effluentCuPpm.toFixed(2)} ppm · Co ${neutralizationSection.effluentCoPpm.toFixed(2)} ppm)`,
    `Residual dissolved Cu/Co above TSF limit in TK-204 (Cu ${neutralizationSection.effluentCuPpm.toFixed(2)} ppm · Co ${neutralizationSection.effluentCoPpm.toFixed(2)} ppm)`,
    'Cu > 0.5 ppm or Co > 1.0 ppm',
    Number(Math.max(neutralizationSection.effluentCuPpm, neutralizationSection.effluentCoPpm).toFixed(2)),
    1.0,
    'ppm'
  );

  // Solution Ponds & Water Treatment Plant (U-700) Alarms
  const wtp = fullPlant.waterTreatment;
  const stormPond = fullPlant.solutionPonds?.ponds?.find(p => p.id === 'BP-ORS');
  if (wtp) {
    checkAlarm(
      'ALM-WTP-NONCOMPLIANT',
      'U-700',
      'Traitement des Eaux (WTP)',
      !wtp.dischargeCompliant,
      !wtp.clarifierRunning ? 'CRITICAL' : 'WARNING',
      'PROCESS',
      `Qualité eau traitée WTP hors norme (TDS ${wtp.treatedTdsPpm} ppm · Cu ${wtp.treatedCuPpm.toFixed(2)} ppm)`,
      `WTP treated water out of spec (TDS ${wtp.treatedTdsPpm} ppm · Cu ${wtp.treatedCuPpm.toFixed(2)} ppm)`,
      'TDS > 500 ppm or Cu > 0.15 ppm',
      wtp.treatedTdsPpm,
      500,
      'ppm'
    );
  }
  if (stormPond) {
    checkAlarm(
      'ALM-POND-STORM-HIGH',
      'BP-ORS',
      'Bassin Orage & Secours (BP-ORS)',
      stormPond.levelPct > 84,
      stormPond.levelPct > 90 ? 'CRITICAL' : 'WARNING',
      'HYDRAULIC',
      `Niveau haut Bassin d’Orage BP-ORS (${stormPond.levelPct.toFixed(1)}% > 84%)`,
      `High level on Storm/Emergency Pond BP-ORS (${stormPond.levelPct.toFixed(1)}% > 84%)`,
      'Level > 84%',
      Number(stormPond.levelPct.toFixed(1)),
      84,
      '%'
    );
  }
  const pondsState = fullPlant.solutionPonds;
  if (pondsState) {
    checkAlarm(
      'ALM-P701-PLS-STOP',
      'BP-PLS',
      'Pompe Bassin PLS → SX (P-701)',
      !pondsState.plsPondTransferPumpOn,
      'CRITICAL',
      'EQUIPMENT',
      'Pompe P-701 (Bassin PLS → SX) arrêtée — Alimentation U-300 SX interrompue',
      'Pump P-701 (BP-PLS → SX) stopped — U-300 SX feed interrupted',
      'Pump P-701 OFF',
      0,
      1,
      'status'
    );
    checkAlarm(
      'ALM-P702-RAF-STOP',
      'BP-RAF',
      'Pompe Bassin Raffinat → Cobalt (P-702)',
      !pondsState.raffinateReturnPumpOn,
      'CRITICAL',
      'EQUIPMENT',
      'Pompe P-702 (Bassin Raffinat → Cobalt/Lixiv.) arrêtée — Alimentation U-500 Cobalt interrompue',
      'Pump P-702 (BP-RAF → Cobalt/Leach) stopped — U-500 Cobalt feed interrupted',
      'Pump P-702 OFF',
      0,
      1,
      'status'
    );
  }
  const feMn = fullPlant.ironMnRemoval;
  if (feMn) {
    checkAlarm(
      'ALM-FEMN-IMPURITY',
      'U-450',
      'Déferrage & Démanganésage',
      feMn.outletFePpm > 30 || feMn.outletMnPpm > 75 || feMn.coCoPrecipitationLossPct > 5.0,
      feMn.outletFePpm > 80 || feMn.outletMnPpm > 150 ? 'CRITICAL' : 'WARNING',
      'PROCESS',
      `Fuite Fe/Mn ou perte Co en U-450 (Fe ${feMn.outletFePpm.toFixed(0)} ppm · Mn ${feMn.outletMnPpm.toFixed(0)} ppm · Perte Co ${feMn.coCoPrecipitationLossPct.toFixed(1)}%)`,
      `High Fe/Mn slip or Co loss in U-450 (Fe ${feMn.outletFePpm.toFixed(0)} ppm · Mn ${feMn.outletMnPpm.toFixed(0)} ppm · Co loss ${feMn.coCoPrecipitationLossPct.toFixed(1)}%)`,
      'Fe > 30 ppm or Mn > 75 ppm',
      Number(Math.max(feMn.outletFePpm, feMn.outletMnPpm).toFixed(1)),
      75,
      'ppm'
    );
  }
}
