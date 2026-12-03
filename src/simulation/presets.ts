import {
  ProcessPreset,
  ProcessPresetResults,
  ProcessPresetSetpoints,
  SimulationEvent,
  SimulationState,
} from '../types/simulation';
import { calculateNeutralizationSpeciesBalance } from './massBalance';
import { updateFullPlantMetrics } from './engine';

export const PROCESS_PRESETS_STORAGE_KEY = 'ccd-sim-process-presets-v2';

export function capturePresetResults(state: SimulationState): ProcessPresetResults {
  const { kpis, massBalance, fullPlant, neutralizationSection } = state;
  return {
    flotationCuRecoveryPct: Number((fullPlant.flotation?.flotationCuRecoveryPct ?? 100).toFixed(1)),
    flotationCoRecoveryPct: Number((fullPlant.flotation?.flotationCoRecoveryPct ?? 100).toFixed(1)),
    ccdCuRecoveryPct: Number(kpis.cuRecoveryPct.toFixed(2)),
    ccdCoRecoveryPct: Number(kpis.coRecoveryPct.toFixed(2)),
    overallCuRecoveryPct: Number(fullPlant.overallCuRecoveryPct.toFixed(2)),
    overallCoRecoveryPct: Number(fullPlant.overallCoRecoveryPct.toFixed(2)),
    washRatio: Number(kpis.washRatio.toFixed(2)),
    plsFlowM3h: Number(kpis.plsFlowM3h.toFixed(1)),
    plsCuGl: Number(kpis.plsCuGl.toFixed(2)),
    plsCoGl: Number(kpis.plsCoGl.toFixed(3)),
    tailingsCuLossGl: Number(kpis.tailingsCuLossGl.toFixed(3)),
    tailingsCoLossGl: Number(kpis.tailingsCoLossGl.toFixed(3)),
    tailingsCuLossKgH: Number(kpis.tailingsCuLossKgH.toFixed(1)),
    cathodeCuTpd: Number(fullPlant.ew.cathodeCuProductionTpd.toFixed(1)),
    coMetalTpd: Number(fullPlant.cobalt.coMetalProductionTpd.toFixed(2)),
    coHydroxideCakeTpd: Number(fullPlant.cobalt.coHydroxideCakeTpd.toFixed(1)),
    leachAcidConsumptionKgH: Number(fullPlant.leaching.acidConsumptionKgH.toFixed(0)),
    neutFinalPh: Number(neutralizationSection.currentPh.toFixed(2)),
    neutDryLimeKgH: Number(neutralizationSection.limeDosingRateKgH.toFixed(0)),
    neutEffluentCuPpm: Number(neutralizationSection.effluentCuPpm.toFixed(2)),
    neutEffluentCoPpm: Number(neutralizationSection.effluentCoPpm.toFixed(2)),
    neutGypsumTph: Number(neutralizationSection.precipitatedGypsumTph.toFixed(2)),
    totalPlantPowerMw: Number(fullPlant.totalPlantPowerMw.toFixed(1)),
    massBalanceErrorPct: Number(
      Math.max(massBalance.solidsBalanceErrorPct, massBalance.cuBalanceErrorPct).toFixed(2)
    ),
  };
}

export function capturePresetSetpoints(state: SimulationState): ProcessPresetSetpoints {
  const { inputs, feedSection, decanters, neutralizationSection, fullPlant } = state;
  const { flotation, leaching, sx, ew, cobalt } = fullPlant;

  return {
    masterAutoRatioEnabled: state.masterAutoRatioEnabled,
    targetWashRatio: state.targetWashRatio,
    targetUnderflowDensityPct: state.targetUnderflowDensityPct,
    feedFlowM3h: inputs.feedSlurryFlowM3h,
    feedSolidsDensityPct: inputs.feedSolidsDensityPct,
    feedCuGl: inputs.feedCuGl,
    feedCoGl: inputs.feedCoGl,
    washWaterFlowM3h: inputs.washWaterFlowM3h,
    flocculantTotalKgH: inputs.flocculantTotalKgH,
    feedControlMode: feedSection.controlMode,
    feedPumpRunning: feedSection.slurryFeedPumpRunning,
    feedFlocculantGpt: feedSection.primaryFlocculantDoseGpt,
    feedFreeAcidGl: feedSection.freeAcidGl,
    flotationEnabled: flotation?.flotationEnabled ?? true,
    flotationMassPullPct: flotation?.massPullPct ?? 22.0,
    flotationCollectorGpt: flotation?.collectorDosingGpt ?? 65.0,
    flotationSulfidizerGpt: flotation?.sulfidizerDosingGpt ?? 450.0,
    flotationFrotherGpt: flotation?.frotherDosingGpt ?? 28.0,
    flotationPulpPh: flotation?.pulpPhSetpoint ?? 9.4,
    flotationAirFlowM3h: flotation?.airFlowRateM3h ?? 2400.0,
    leachControlMode: leaching.controlMode,
    leachAcidAdditionKgPerTonne: leaching.acidAdditionKgPerTonne,
    leachSmbsDosingKgH: leaching.smbsDosingKgH,
    leachTemperatureC: leaching.leachTemperatureC,
    leachP80Microns: leaching.p80Microns,
    leachTanks: (leaching.tanks ?? []).map(t => ({
      id: t.id,
      controlMode: t.controlMode,
      targetPhSetpoint: t.targetPhSetpoint,
      dosingRateKgH: t.acidDosingKgH,
      secondaryDosingKgH: t.precipitantDosingKgH,
      precipitantType: t.precipitantType,
      agitatorRunning: t.agitatorRunning,
    })),
    decanters: decanters.map(d => ({
      id: d.id,
      controlMode: d.controlMode,
      bedLevelSetpointM: d.bedLevelSetpointM,
      manualFlowSetpointM3h: d.manualFlowSetpointM3h,
      flocculantDoseGpt: d.flocculantDoseGpt,
      underflowPumpRunning: d.underflowPumpRunning,
    })),
    neutMasterControlMode: neutralizationSection.masterControlMode,
    neutMasterTargetPh: neutralizationSection.masterTargetPh,
    neutLimeFeedRateM3h: neutralizationSection.limeFeedRateM3h,
    neutLimeDosingRateKgH: neutralizationSection.limeDosingRateKgH,
    neutTanks: (neutralizationSection.tanks ?? []).map(t => ({
      id: t.id,
      controlMode: t.controlMode,
      targetPhSetpoint: t.targetPhSetpoint,
      dosingRateKgH: t.precipitantDosingSetpointKgH,
      secondaryDosingKgH: t.precipitantFlowM3h,
      precipitantType: t.precipitantType,
      agitatorRunning: t.agitatorRunning,
    })),
    sxOaRatio: sx.oaRatio,
    sxExtractantVolPct: sx.extractantVolPct,
    sxExtractionEfficiencyPct: sx.extractionEfficiencyPct,
    sxRaffinateBleedPct: sx.raffinateBleedPct,
    sxStrippingAcidGl: sx.strippingAcidGl ?? 175.0,
    sxStripOaRatio: sx.stripOaRatio ?? 1.25,
    flotationSxEnabled: sx.flotationSx?.enabled ?? true,
    flotationSxOaRatio: sx.flotationSx?.oaRatio ?? 1.30,
    flotationSxExtractantVolPct: sx.flotationSx?.extractantVolPct ?? 28.0,
    flotationSxStrippingAcidGl: sx.flotationSx?.strippingAcidGl ?? 185.0,
    cobaltSxEnabled: sx.cobaltSx?.enabled ?? true,
    cobaltSxOaRatio: sx.cobaltSx?.oaRatio ?? 1.25,
    cobaltSxCyanexPct: sx.cobaltSx?.extractantVolPct ?? 16.0,
    cobaltSxOperatingPh: sx.cobaltSx?.operatingPh ?? 5.15,
    cobaltSxStrippingAcidGl: sx.cobaltSx?.strippingAcidGl ?? 165.0,
    ewRectifierRunning: ew.rectifierRunning,
    ewCurrentDensityAm2: ew.currentDensityAm2,
    ewCurrentEfficiencyPct: ew.currentEfficiencyPct,
    ewActiveCellsCount: ew.activeCellsCount,
    ewAcidMistSuppressionOn: ew.acidMistSuppressionOn,
    cobaltReagentType: cobalt.reagentType,
    cobaltImpurityRemovalPh: cobalt.impurityRemovalPh,
    cobaltCoPrecipitationPh: cobalt.coPrecipitationPh,
    cobaltCakeCoPct: cobalt.cobaltCakeCoPct,
    cobaltCakeMoisturePct: cobalt.cobaltCakeMoisturePct,
    cobaltFiltrationEnabled: fullPlant.cobaltFiltration?.filtrationEnabled ?? true,
    cobaltDryerRunning: fullPlant.cobaltFiltration?.dryerRunning ?? true,
    cobaltFilterPressureBar: fullPlant.cobaltFiltration?.filterPressureBar ?? 8.5,
    cobaltDryerTemperatureC: fullPlant.cobaltFiltration?.dryerTemperatureC ?? 135.0,
    cobaltTargetDriedMoisturePct: fullPlant.cobaltFiltration?.targetDriedMoisturePct ?? 12.0,
  };
}

export function extractProcessPresetFromState(
  state: SimulationState,
  name: string,
  notes?: string,
  isBuiltIn?: boolean
): ProcessPreset {
  return {
    id: `preset-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    name: name.trim() || `Process Preset (${new Date().toLocaleTimeString()})`,
    notes: notes?.trim() || undefined,
    createdAt: new Date().toLocaleString(),
    simTimeSeconds: Math.round(state.simTimeSeconds),
    isBuiltIn,
    setpoints: capturePresetSetpoints(state),
    results: capturePresetResults(state),
  };
}

export function applyProcessPresetToState(
  prev: SimulationState,
  preset: ProcessPreset
): SimulationState {
  const sp = preset.setpoints;

  const nextInputs = {
    ...prev.inputs,
    feedSlurryFlowM3h: sp.feedFlowM3h,
    feedFlowM3h: sp.feedFlowM3h,
    feedSolidsDensityPct: sp.feedSolidsDensityPct,
    feedCuGl: sp.feedCuGl,
    feedCoGl: sp.feedCoGl,
    washWaterFlowM3h: sp.washWaterFlowM3h,
    manualWashWaterFlowM3h: sp.washWaterFlowM3h,
    washControlMode: sp.masterAutoRatioEnabled ? ('AUTO' as const) : ('MANUAL' as const),
    flocculantTotalKgH: sp.flocculantTotalKgH,
  };

  const nextFeedSection = {
    ...prev.feedSection,
    controlMode: sp.feedControlMode,
    slurryFeedPumpRunning: sp.feedPumpRunning,
    pumpRunning: sp.feedPumpRunning,
    feedFlowM3h: sp.feedFlowM3h,
    slurryFlowM3h: sp.feedFlowM3h,
    feedSolidsDensityPct: sp.feedSolidsDensityPct,
    feedCuGl: sp.feedCuGl,
    feedCoGl: sp.feedCoGl,
    primaryFlocculantDoseGpt: sp.feedFlocculantGpt,
    freeAcidGl: sp.feedFreeAcidGl,
  };

  const nextDecanters = prev.decanters.map(d => {
    const saved = sp.decanters.find(s => s.id === d.id);
    if (!saved) return d;
    return {
      ...d,
      controlMode: saved.controlMode,
      bedLevelSetpointM: saved.bedLevelSetpointM,
      manualFlowSetpointM3h: saved.manualFlowSetpointM3h,
      flocculantDoseGpt: saved.flocculantDoseGpt,
      underflowPumpRunning: saved.underflowPumpRunning,
    };
  });

  const nextLeachTanks = (prev.fullPlant.leaching.tanks ?? []).map(t => {
    const saved = sp.leachTanks.find(s => s.id === t.id);
    if (!saved) return t;
    return {
      ...t,
      controlMode: saved.controlMode,
      targetPhSetpoint: saved.targetPhSetpoint,
      acidDosingKgH: saved.dosingRateKgH,
      precipitantDosingKgH: saved.secondaryDosingKgH ?? t.precipitantDosingKgH,
      precipitantType: (saved.precipitantType as typeof t.precipitantType) ?? t.precipitantType,
      agitatorRunning: saved.agitatorRunning,
    };
  });

  const nextNeutTanks = (prev.neutralizationSection.tanks ?? []).map(t => {
    const saved = sp.neutTanks.find(s => s.id === t.id);
    if (!saved) return t;
    return {
      ...t,
      controlMode: saved.controlMode,
      targetPhSetpoint: saved.targetPhSetpoint,
      targetPh: saved.targetPhSetpoint,
      precipitantDosingSetpointKgH: saved.dosingRateKgH,
      precipitantDosingKgH: saved.dosingRateKgH,
      limeDosingRateKgH: saved.dosingRateKgH,
      precipitantFlowM3h: saved.secondaryDosingKgH ?? t.precipitantFlowM3h,
      precipitantType: (saved.precipitantType as typeof t.precipitantType) ?? t.precipitantType,
      agitatorRunning: saved.agitatorRunning,
    };
  });

  const { speciesBalance, updatedTanks: balancedNeutTanks } = calculateNeutralizationSpeciesBalance(
    prev.neutralizationSection.inflowM3h,
    prev.neutralizationSection.inflowSolidsTph,
    prev.neutralizationSection.inflowCuGl,
    prev.neutralizationSection.inflowCoGl,
    2.5,
    nextNeutTanks,
    prev.neutralizationSection.limeMilkDensityPct || 20.0
  );
  const nextNeutSection = {
    ...prev.neutralizationSection,
    masterControlMode: sp.neutMasterControlMode,
    limeControlMode: sp.neutMasterControlMode,
    controlMode: sp.neutMasterControlMode,
    masterTargetPh: sp.neutMasterTargetPh,
    targetPhSetpoint: sp.neutMasterTargetPh,
    targetPh: sp.neutMasterTargetPh,
    limeFeedRateM3h: sp.neutLimeFeedRateM3h,
    limeDosingRateKgH: sp.neutLimeDosingRateKgH,
    tanks: balancedNeutTanks,
    speciesBalance,
  };

  const nextFullPlantDraft = {
    ...prev.fullPlant,
    flotation: prev.fullPlant.flotation
      ? {
          ...prev.fullPlant.flotation,
          flotationEnabled: sp.flotationEnabled ?? prev.fullPlant.flotation.flotationEnabled,
          massPullPct: sp.flotationMassPullPct ?? prev.fullPlant.flotation.massPullPct,
          collectorDosingGpt: sp.flotationCollectorGpt ?? prev.fullPlant.flotation.collectorDosingGpt,
          sulfidizerDosingGpt: sp.flotationSulfidizerGpt ?? prev.fullPlant.flotation.sulfidizerDosingGpt,
          frotherDosingGpt: sp.flotationFrotherGpt ?? prev.fullPlant.flotation.frotherDosingGpt,
          pulpPhSetpoint: sp.flotationPulpPh ?? prev.fullPlant.flotation.pulpPhSetpoint,
          airFlowRateM3h: sp.flotationAirFlowM3h ?? prev.fullPlant.flotation.airFlowRateM3h,
        }
      : prev.fullPlant.flotation,
    leaching: {
      ...prev.fullPlant.leaching,
      controlMode: sp.leachControlMode,
      acidAdditionKgPerTonne: sp.leachAcidAdditionKgPerTonne,
      smbsDosingKgH: sp.leachSmbsDosingKgH,
      leachTemperatureC: sp.leachTemperatureC,
      p80Microns: sp.leachP80Microns,
      tanks: nextLeachTanks,
    },
    sx: {
      ...prev.fullPlant.sx,
      oaRatio: sp.sxOaRatio,
      extractantVolPct: sp.sxExtractantVolPct,
      extractionEfficiencyPct: sp.sxExtractionEfficiencyPct,
      raffinateBleedPct: sp.sxRaffinateBleedPct,
      strippingAcidGl: sp.sxStrippingAcidGl ?? prev.fullPlant.sx.strippingAcidGl,
      stripOaRatio: sp.sxStripOaRatio ?? prev.fullPlant.sx.stripOaRatio,
      flotationSx: prev.fullPlant.sx.flotationSx
        ? {
            ...prev.fullPlant.sx.flotationSx,
            enabled: sp.flotationSxEnabled ?? prev.fullPlant.sx.flotationSx.enabled,
            oaRatio: sp.flotationSxOaRatio ?? prev.fullPlant.sx.flotationSx.oaRatio,
            extractantVolPct: sp.flotationSxExtractantVolPct ?? prev.fullPlant.sx.flotationSx.extractantVolPct,
            strippingAcidGl: sp.flotationSxStrippingAcidGl ?? prev.fullPlant.sx.flotationSx.strippingAcidGl,
          }
        : prev.fullPlant.sx.flotationSx,
      cobaltSx: prev.fullPlant.sx.cobaltSx
        ? {
            ...prev.fullPlant.sx.cobaltSx,
            enabled: sp.cobaltSxEnabled ?? prev.fullPlant.sx.cobaltSx.enabled,
            oaRatio: sp.cobaltSxOaRatio ?? prev.fullPlant.sx.cobaltSx.oaRatio,
            extractantVolPct: sp.cobaltSxCyanexPct ?? prev.fullPlant.sx.cobaltSx.extractantVolPct,
            operatingPh: sp.cobaltSxOperatingPh ?? prev.fullPlant.sx.cobaltSx.operatingPh,
            strippingAcidGl: sp.cobaltSxStrippingAcidGl ?? prev.fullPlant.sx.cobaltSx.strippingAcidGl,
          }
        : prev.fullPlant.sx.cobaltSx,
    },
    ew: {
      ...prev.fullPlant.ew,
      rectifierRunning: sp.ewRectifierRunning,
      currentDensityAm2: sp.ewCurrentDensityAm2,
      currentEfficiencyPct: sp.ewCurrentEfficiencyPct,
      activeCellsCount: sp.ewActiveCellsCount,
      acidMistSuppressionOn: sp.ewAcidMistSuppressionOn,
    },
    cobalt: {
      ...prev.fullPlant.cobalt,
      reagentType: sp.cobaltReagentType,
      impurityRemovalPh: sp.cobaltImpurityRemovalPh,
      coPrecipitationPh: sp.cobaltCoPrecipitationPh,
      cobaltCakeCoPct: sp.cobaltCakeCoPct,
      cobaltCakeMoisturePct: sp.cobaltCakeMoisturePct,
    },
    cobaltFiltration: prev.fullPlant.cobaltFiltration
      ? {
          ...prev.fullPlant.cobaltFiltration,
          filtrationEnabled: sp.cobaltFiltrationEnabled ?? prev.fullPlant.cobaltFiltration.filtrationEnabled,
          dryerRunning: sp.cobaltDryerRunning ?? prev.fullPlant.cobaltFiltration.dryerRunning,
          filterPressureBar: sp.cobaltFilterPressureBar ?? prev.fullPlant.cobaltFiltration.filterPressureBar,
          dryerTemperatureC: sp.cobaltDryerTemperatureC ?? prev.fullPlant.cobaltFiltration.dryerTemperatureC,
          targetDriedMoisturePct:
            sp.cobaltTargetDriedMoisturePct ?? prev.fullPlant.cobaltFiltration.targetDriedMoisturePct,
        }
      : prev.fullPlant.cobaltFiltration,
  };

  const nextFullPlant = updateFullPlantMetrics(
    nextFullPlantDraft,
    nextInputs,
    nextFeedSection,
    prev.kpis,
    nextNeutSection
  );

  const evt: SimulationEvent = {
    id: `evt-${Date.now()}`,
    simTimeSeconds: prev.simTimeSeconds,
    timestamp: new Date().toLocaleTimeString(),
    type: 'USER_ACTION',
    messageFr: `Process Preset chargé : "${preset.name}" (consignes cuves & dosages appliqués).`,
    messageEn: `Process Preset loaded: "${preset.name}" (tank setpoints & dosing rates applied).`,
  };

  return {
    ...prev,
    masterAutoRatioEnabled: sp.masterAutoRatioEnabled,
    targetWashRatio: sp.targetWashRatio,
    targetUnderflowDensityPct: sp.targetUnderflowDensityPct,
    inputs: nextInputs,
    feedSection: nextFeedSection,
    decanters: nextDecanters,
    neutralizationSection: nextNeutSection,
    fullPlant: nextFullPlant,
    events: [...prev.events, evt].slice(-50),
  };
}

export function createBuiltInProcessPresets(initialState: SimulationState): ProcessPreset[] {
  const nominal = extractProcessPresetFromState(
    initialState,
    'Baseline Nominal 400/85 (W/Lu 1.65 · pH 8.8)',
    'Design reference (400 t/d Cu · 85 t/d Co): U-050 22% pull, 709 m³/h leach feed (400 t/h), W/Lu = 1.65, H₂SO₄ 42 kg/t, Neut pH 8.8.',
    true
  );
  nominal.id = 'preset-builtin-nominal';

  const highWash: ProcessPreset = {
    ...nominal,
    id: 'preset-builtin-high-wash',
    name: 'High Wash Recovery (W/Lu 1.95 · pH 9.0)',
    notes: 'Optimized metal capture (400+ t/d Cu · 85+ t/d Co): Flotation 24% pull, W/Lu = 1.95, H₂SO₄ 46 kg/t, SX O/A = 1.25, TK-204 pH 9.0.',
    isBuiltIn: true,
    setpoints: {
      ...nominal.setpoints,
      flotationMassPullPct: 24.0,
      flotationCollectorGpt: 75.0,
      targetWashRatio: 1.95,
      washWaterFlowM3h: 743,
      leachAcidAdditionKgPerTonne: 46,
      sxOaRatio: 1.25,
      sxExtractionEfficiencyPct: 96.8,
      neutMasterTargetPh: 9.0,
      neutLimeDosingRateKgH: 8560,
      neutLimeFeedRateM3h: 37.2,
      neutTanks: nominal.setpoints.neutTanks.map((t, idx) =>
        idx === 3 ? { ...t, targetPhSetpoint: 9.0, dosingRateKgH: 760 } : t
      ),
    },
    results: {
      ...nominal.results,
      flotationCuRecoveryPct: 97.6,
      flotationCoRecoveryPct: 96.2,
      ccdCuRecoveryPct: 99.6,
      ccdCoRecoveryPct: 99.6,
      overallCuRecoveryPct: 86.1,
      overallCoRecoveryPct: 81.2,
      washRatio: 1.95,
      plsFlowM3h: 933.5,
      plsCuGl: 17.3,
      plsCoGl: 5.71,
      tailingsCuLossGl: 0.14,
      tailingsCoLossGl: 0.045,
      tailingsCuLossKgH: 53.3,
      cathodeCuTpd: 403.5,
      coMetalTpd: 85.7,
      neutFinalPh: 9.0,
      neutDryLimeKgH: 8560,
      neutEffluentCuPpm: 0.08,
      neutEffluentCoPpm: 0.22,
    },
  };

  return [nominal, highWash];
}

export function loadStoredProcessPresets(initialState: SimulationState): ProcessPreset[] {
  try {
    const raw = localStorage.getItem(PROCESS_PRESETS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fallback to built-in presets
  }
  return createBuiltInProcessPresets(initialState);
}

export function saveStoredProcessPresets(presets: ProcessPreset[]): void {
  try {
    localStorage.setItem(PROCESS_PRESETS_STORAGE_KEY, JSON.stringify(presets));
  } catch {
    // Ignore storage quota errors
  }
}
