import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import {
  SimulationState,
  SimulationSnapshot,
  SimulationEvent,
  ProcessPreset,
} from '../types/simulation';
import {
  DecanterState,
  GlobalProcessInputs,
  Language,
  Theme,
  FeedSectionState,
  NeutralizationSectionState,
  NeutralizationTankState,
  LeachingSectionState,
  LeachingTankState,
  FlotationSectionState,
  FiltrationSectionState,
  ControlMode,
  SxSectionState,
  EwSectionState,
  IronMnRemovalState,
  CobaltCircuitState,
  CobaltFiltrationDryingState,
  SolutionPondsState,
  WaterTreatmentState,
} from '../types/process';
import { createInitialSimulationState, stepSimulation, updateFullPlantMetrics } from '../simulation/engine';
import { createDefaultFullPlantState } from '../simulation/defaultState';
import { calculateNeutralizationSpeciesBalance } from '../simulation/massBalance';
import { PREDEFINED_SCENARIOS } from '../simulation/scenariosData';
import { ProcessAlertLogEntry, RecoveryThresholdConfig } from '../types/alarms';
import {
  DEFAULT_RECOVERY_THRESHOLDS,
  STRICT_RECOVERY_THRESHOLDS,
  evaluateConcentrationAndRecoveryChecks,
} from '../simulation/processAlerts';
import {
  applyProcessPresetToState,
  capturePresetResults,
  extractProcessPresetFromState,
  loadStoredProcessPresets,
  saveStoredProcessPresets,
} from '../simulation/presets';
import { EconomicAssumptions, DEFAULT_ECONOMIC_ASSUMPTIONS } from '../simulation/economics';

const ECON_STORAGE_KEY = 'ccd_sim_economic_assumptions_v1';

export type AppView =
  | 'plant'
  | 'synoptic'
  | 'equipment'
  | 'trends'
  | 'alarms'
  | 'scenarios'
  | 'training'
  | 'analytics'
  | 'modelSettings';

export type ReactorDockTab =
  | 'all'
  | 'both'
  | 'comminution'
  | 'flotation'
  | 'filtration'
  | 'leaching'
  | 'ccd'
  | 'sx'
  | 'ew'
  | 'ironMnRemoval'
  | 'cobalt'
  | 'cobaltFiltration'
  | 'neutralization'
  | 'waterTreatment';

interface SimulationContextType {
  state: SimulationState;
  view: AppView;
  setView: (v: AppView) => void;
  language: Language;
  setLanguage: (lang: Language) => void;
  theme: Theme;
  setTheme: (theme: Theme) => void;
  selectedDecanterId: string | null;
  setSelectedDecanterId: (id: string | null) => void;
  selectedSection: 'feed' | 'neutralization' | 'washRatio' | null;
  setSelectedSection: (sec: 'feed' | 'neutralization' | 'washRatio' | null) => void;
  activeDockTab: ReactorDockTab;
  setActiveDockTab: (tab: ReactorDockTab) => void;
  dockOpen: boolean;
  setDockOpen: (open: boolean) => void;
  focusDockSection: (tab: ReactorDockTab) => void;
  isMuted: boolean;
  setIsMuted: (m: boolean) => void;

  // Simulation controls
  togglePlayPause: () => void;
  singleStep: () => void;
  resetSimulation: () => void;
  setSpeedMultiplier: (multiplier: number) => void;
  updateGlobalInputs: (inputs: Partial<GlobalProcessInputs>) => void;
  updateDecanter: (id: string, updates: Partial<DecanterState>) => void;
  setDecanterManualFlow: (id: string, flowM3h: number) => void;
  setAllDecantersMode: (mode: 'AUTO' | 'MANUAL') => void;
  updateFeedSection: (updates: Partial<FeedSectionState>) => void;
  updateNeutralizationSection: (updates: Partial<NeutralizationSectionState>) => void;
  updateNeutralizationTank: (tankId: string, updates: Partial<NeutralizationTankState>) => void;
  updateLeachingTank: (tankId: string, updates: Partial<LeachingTankState>) => void;
  setLeachingControlMode: (mode: ControlMode) => void;
  updateFullPlant: (updates: {
    flotation?: Partial<FlotationSectionState>;
    filtration?: Partial<FiltrationSectionState>;
    leaching?: Partial<LeachingSectionState>;
    sx?: Partial<SxSectionState>;
    ew?: Partial<EwSectionState>;
    ironMnRemoval?: Partial<IronMnRemovalState>;
    cobalt?: Partial<CobaltCircuitState>;
    cobaltFiltration?: Partial<CobaltFiltrationDryingState>;
    solutionPonds?: Partial<SolutionPondsState>;
    waterTreatment?: Partial<WaterTreatmentState>;
  }) => void;
  setMasterAutoRatioEnabled: (enabled: boolean) => void;
  setTargetWashRatio: (ratio: number) => void;
  setManualWashWaterFlow: (flowM3h: number) => void;
  setTargetUnderflowDensityPct: (density: number) => void;
  applyScenario: (scenarioId: string) => void;
  clearActiveScenario: () => void;

  // Alarms
  acknowledgeAlarm: (id: string) => void;
  acknowledgeAllAlarms: () => void;
  resetClearedAlarms: () => void;

  // ProcessAlertSystem (Concentration & Cu/Co Recovery Monitoring)
  alertThresholds: RecoveryThresholdConfig;
  updateAlertThresholds: (updates: Partial<RecoveryThresholdConfig>) => void;
  applyAlertPreset: (preset: 'NOMINAL' | 'STRICT') => void;
  processAlertLogs: ProcessAlertLogEntry[];
  activeToastIds: string[];
  acknowledgeProcessAlertLog: (id: string) => void;
  acknowledgeAllProcessAlertLogs: () => void;
  dismissToastAlert: (id: string) => void;
  clearResolvedProcessAlertLogs: () => void;

  // Snapshots
  createSnapshot: (name?: string) => void;
  restoreSnapshot: (id: string) => void;

  // Scenario Manager (Process Presets)
  processPresets: ProcessPreset[];
  activePresetId: string | null;
  saveProcessPreset: (name: string, notes?: string) => ProcessPreset;
  loadProcessPreset: (id: string) => void;
  refreshProcessPresetResults: (id: string) => void;
  deleteProcessPreset: (id: string) => void;

  // Techno-Economics
  economicAssumptions: EconomicAssumptions;
  updateEconomicAssumptions: (updates: Partial<EconomicAssumptions>) => void;
  resetEconomicAssumptions: () => void;
}

const SimulationContext = createContext<SimulationContextType | null>(null);

export const SimulationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<SimulationState>(createInitialSimulationState);
  const [view, setView] = useState<AppView>('synoptic');
  const [language, setLanguage] = useState<Language>('fr');
  const [theme, setTheme] = useState<Theme>('dark');
  const [selectedDecanterId, setSelectedDecanterId] = useState<string | null>(null);
  const [selectedSection, setSelectedSection] = useState<'feed' | 'neutralization' | 'washRatio' | null>(null);
  const [activeDockTab, setActiveDockTab] = useState<ReactorDockTab>('all');
  const [dockOpen, setDockOpen] = useState<boolean>(true);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [alertThresholds, setAlertThresholds] = useState<RecoveryThresholdConfig>(DEFAULT_RECOVERY_THRESHOLDS);
  const [processAlertLogs, setProcessAlertLogs] = useState<ProcessAlertLogEntry[]>([]);
  const [activeToastIds, setActiveToastIds] = useState<string[]>([]);
  const prevBreachedMapRef = useRef<Record<string, boolean>>({});
  const userTunedThresholdsRef = useRef<boolean>(false);
  const [processPresets, setProcessPresets] = useState<ProcessPreset[]>(() =>
    loadStoredProcessPresets(createInitialSimulationState())
  );
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [economicAssumptions, setEconomicAssumptions] = useState<EconomicAssumptions>(() => {
    try {
      const saved = typeof window !== 'undefined' ? window.localStorage.getItem(ECON_STORAGE_KEY) : null;
      if (saved) {
        return { ...DEFAULT_ECONOMIC_ASSUMPTIONS, ...JSON.parse(saved) };
      }
    } catch {
      // Ignore storage read errors
    }
    return DEFAULT_ECONOMIC_ASSUMPTIONS;
  });

  const focusDockSection = useCallback((tab: ReactorDockTab) => {
    setDockOpen(true);
    setActiveDockTab(tab);
    setTimeout(() => {
      const targetId = tab === 'all' || tab === 'both' ? 'plant-sections-dock' : `dock-${tab}`;
      const el = document.getElementById(targetId) || document.getElementById('plant-sections-dock');
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  }, []);

  // Synchronize HTML class for theme
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Simulation timer loop
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    let intervalId: any = null;

    if (state.isRunning) {
      // Tick every 200ms of wall clock time
      intervalId = setInterval(() => {
        setState(prev => {
          if (!prev.isRunning) return prev;
          // Step dynamic calculation: base 1s per tick * speedMultiplier
          const dt = 1.0 * prev.speedMultiplier;
          return stepSimulation(prev, dt);
        });
      }, 200);
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [state.isRunning, state.speedMultiplier]);

  const togglePlayPause = useCallback(() => {
    setState(prev => {
      const willRun = !prev.isRunning;
      const event: SimulationEvent = {
        id: `evt-${Date.now()}`,
        simTimeSeconds: prev.simTimeSeconds,
        timestamp: new Date().toLocaleTimeString(),
        type: 'SYSTEM',
        messageFr: willRun ? 'Reprise de la simulation.' : 'Simulation mise en pause.',
        messageEn: willRun ? 'Simulation resumed.' : 'Simulation paused.',
      };
      return {
        ...prev,
        isRunning: willRun,
        events: [...prev.events, event],
      };
    });
  }, []);

  const singleStep = useCallback(() => {
    setState(prev => {
      const dt = 5.0; // 5s step
      const stepped = stepSimulation({ ...prev, isRunning: false }, dt);
      const event: SimulationEvent = {
        id: `evt-${Date.now()}`,
        simTimeSeconds: stepped.simTimeSeconds,
        timestamp: new Date().toLocaleTimeString(),
        type: 'SYSTEM',
        messageFr: 'Avance d\'un pas de calcul (+5 s).',
        messageEn: 'Executed single calculation step (+5 s).',
      };
      return {
        ...stepped,
        events: [...stepped.events, event],
      };
    });
  }, []);

  const resetSimulation = useCallback(() => {
    setState(createInitialSimulationState());
  }, []);

  const setSpeedMultiplier = useCallback((multiplier: number) => {
    setState(prev => ({
      ...prev,
      speedMultiplier: multiplier,
    }));
  }, []);

  const updateGlobalInputs = useCallback((newInputs: Partial<GlobalProcessInputs>) => {
    setState(prev => {
      const updated = { ...prev.inputs, ...newInputs };
      if (newInputs.feedSlurryFlowM3h !== undefined) {
        updated.feedSlurryFlowM3h = Math.max(250.0, Math.min(1200.0, newInputs.feedSlurryFlowM3h));
      }
      const event: SimulationEvent = {
        id: `evt-${Date.now()}`,
        simTimeSeconds: prev.simTimeSeconds,
        timestamp: new Date().toLocaleTimeString(),
        type: 'USER_ACTION',
        messageFr: 'Modification des consignes globales d\'alimentation.',
        messageEn: 'Global feed inputs updated.',
      };
      return {
        ...prev,
        inputs: updated,
        feedSection: {
          ...prev.feedSection,
          feedFlowM3h: updated.feedSlurryFlowM3h,
          slurryFlowM3h: updated.feedSlurryFlowM3h,
        },
        events: [...prev.events, event],
      };
    });
  }, []);

  const updateDecanter = useCallback((id: string, updates: Partial<DecanterState>) => {
    setState(prev => {
      const nextDecanters = prev.decanters.map(d => (d.id === id ? { ...d, ...updates } : d));
      const event: SimulationEvent = {
        id: `evt-${Date.now()}`,
        simTimeSeconds: prev.simTimeSeconds,
        timestamp: new Date().toLocaleTimeString(),
        type: 'USER_ACTION',
        messageFr: `Paramètres modifiés sur ${id}.`,
        messageEn: `Parameters updated on ${id}.`,
      };
      return {
        ...prev,
        decanters: nextDecanters,
        events: [...prev.events, event],
      };
    });
  }, []);

  const setDecanterManualFlow = useCallback((id: string, flowM3h: number) => {
    setState(prev => {
      const nextDecanters = prev.decanters.map(d => {
        if (d.id === id) {
          const clamped = Math.max(0, Math.min(800, flowM3h));
          return {
            ...d,
            controlMode: 'MANUAL' as const,
            manualFlowSetpointM3h: clamped,
            underflowTargetFlowM3h: clamped,
            underflowActualFlowM3h: clamped,
            underflowPumpSpeedPct: Math.min(100, (clamped / 750.0) * 100),
          };
        }
        return d;
      });
      const event: SimulationEvent = {
        id: `evt-${Date.now()}`,
        simTimeSeconds: prev.simTimeSeconds,
        timestamp: new Date().toLocaleTimeString(),
        type: 'USER_ACTION',
        messageFr: `Consigne manuelle de débit fixée à ${flowM3h.toFixed(1)} m³/h sur ${id}.`,
        messageEn: `Manual flow setpoint set to ${flowM3h.toFixed(1)} m³/h on ${id}.`,
      };
      return {
        ...prev,
        decanters: nextDecanters,
        events: [...prev.events, event],
      };
    });
  }, []);

  const setAllDecantersMode = useCallback((mode: 'AUTO' | 'MANUAL') => {
    setState(prev => {
      const nextDecanters = prev.decanters.map(d => ({
        ...d,
        controlMode: mode,
      }));
      const event: SimulationEvent = {
        id: `evt-${Date.now()}`,
        simTimeSeconds: prev.simTimeSeconds,
        timestamp: new Date().toLocaleTimeString(),
        type: 'USER_ACTION',
        messageFr: `Basculement de tous les décanteurs en mode ${mode}.`,
        messageEn: `Switched all decanters to ${mode} mode.`,
      };
      return {
        ...prev,
        decanters: nextDecanters,
        events: [...prev.events, event],
      };
    });
  }, []);

  const updateFeedSection = useCallback((updates: Partial<FeedSectionState>) => {
    setState(prev => {
      let flow = updates.feedFlowM3h !== undefined ? updates.feedFlowM3h : updates.slurryFlowM3h;
      if (flow !== undefined) {
        flow = Math.max(250.0, Math.min(1200.0, flow));
        updates.feedFlowM3h = flow;
        updates.slurryFlowM3h = flow;
      }
      const updatedFeed = { ...prev.feedSection, ...updates };
      const updatedInputs = { ...prev.inputs };
      if (flow !== undefined) updatedInputs.feedSlurryFlowM3h = flow;
      if (updates.feedSolidsTph !== undefined) updatedInputs.feedSolidsTph = updates.feedSolidsTph;
      if (updates.feedSolidsDensityPct !== undefined) updatedInputs.feedSolidsDensityPct = updates.feedSolidsDensityPct;
      if (updates.feedCuGl !== undefined) updatedInputs.feedCuGl = updates.feedCuGl;
      if (updates.feedCoGl !== undefined) updatedInputs.feedCoGl = updates.feedCoGl;

      const event: SimulationEvent = {
        id: `evt-${Date.now()}`,
        simTimeSeconds: prev.simTimeSeconds,
        timestamp: new Date().toLocaleTimeString(),
        type: 'USER_ACTION',
        messageFr: `Paramètres modifiés dans la Section d'Alimentation CCD (Débit: ${updatedFeed.feedFlowM3h.toFixed(1)} m³/h).`,
        messageEn: `Parameters updated in CCD Feed Section (Flow: ${updatedFeed.feedFlowM3h.toFixed(1)} m³/h).`,
      };
      return {
        ...prev,
        feedSection: updatedFeed,
        inputs: updatedInputs,
        events: [...prev.events, event],
      };
    });
  }, []);

  const updateNeutralizationSection = useCallback((updates: Partial<NeutralizationSectionState>) => {
    setState(prev => {
      const nextMode = updates.controlMode ?? updates.masterControlMode ?? updates.limeControlMode;
      const updatedTanks = nextMode
        ? (prev.neutralizationSection.tanks || []).map(t => ({ ...t, controlMode: nextMode }))
        : prev.neutralizationSection.tanks;

      const updatedNeut: NeutralizationSectionState = {
        ...prev.neutralizationSection,
        ...updates,
        controlMode: nextMode ?? prev.neutralizationSection.controlMode,
        masterControlMode: nextMode ?? prev.neutralizationSection.masterControlMode,
        limeControlMode: nextMode ?? prev.neutralizationSection.limeControlMode,
        tanks: updatedTanks,
      };
      const event: SimulationEvent = {
        id: `evt-${Date.now()}`,
        simTimeSeconds: prev.simTimeSeconds,
        timestamp: new Date().toLocaleTimeString(),
        type: 'USER_ACTION',
        messageFr: 'Paramètres modifiés dans la Section Neutralisation (Cascade 4 Bâches TK-201..204).',
        messageEn: 'Parameters updated in Neutralization Section (4-Tank Train TK-201..204).',
      };
      return {
        ...prev,
        neutralizationSection: updatedNeut,
        events: [...prev.events, event].slice(-50),
      };
    });
  }, []);

  const updateNeutralizationTank = useCallback((tankId: string, updates: Partial<NeutralizationTankState>) => {
    setState(prev => {
      const limeDensityPct = prev.neutralizationSection.limeMilkDensityPct || 20.0;
      const kgDryPerM3 = (limeDensityPct / 100) * 1150;

      const updatedTanks = (prev.neutralizationSection.tanks || []).map(tank => {
        if (tank.id !== tankId) return tank;
        const merged = { ...tank, ...updates };
        if (updates.targetPhSetpoint !== undefined || updates.targetPh !== undefined) {
          const sp = updates.targetPhSetpoint ?? updates.targetPh ?? tank.targetPhSetpoint;
          merged.targetPhSetpoint = sp;
          merged.targetPh = sp;
        }
        if (updates.precipitantDosingKgH !== undefined || updates.limeDosingRateKgH !== undefined) {
          const kgH = updates.precipitantDosingKgH ?? updates.limeDosingRateKgH ?? tank.precipitantDosingKgH;
          merged.precipitantDosingKgH = kgH;
          merged.limeDosingRateKgH = kgH;
          merged.precipitantFlowM3h = Number((kgH / kgDryPerM3).toFixed(2));
        } else if (updates.precipitantFlowM3h !== undefined) {
          const kgH = Number((updates.precipitantFlowM3h * kgDryPerM3).toFixed(1));
          merged.precipitantDosingKgH = kgH;
          merged.limeDosingRateKgH = kgH;
        }
        return merged;
      });

      const { speciesBalance, updatedTanks: balancedTanks } = calculateNeutralizationSpeciesBalance(
        prev.neutralizationSection.inflowM3h,
        prev.neutralizationSection.inflowSolidsTph,
        prev.neutralizationSection.inflowCuGl,
        prev.neutralizationSection.inflowCoGl,
        2.5,
        updatedTanks,
        limeDensityPct
      );

      const finalTank = balancedTanks[3] || balancedTanks[balancedTanks.length - 1];
      const event: SimulationEvent = {
        id: `evt-${Date.now()}`,
        simTimeSeconds: prev.simTimeSeconds,
        timestamp: new Date().toLocaleTimeString(),
        type: 'USER_ACTION',
        messageFr: `Consigne modifiée sur la Bâche de Neutralisation ${tankId}.`,
        messageEn: `Setpoint updated on Neutralization Tank ${tankId}.`,
      };
      return {
        ...prev,
        neutralizationSection: {
          ...prev.neutralizationSection,
          tanks: balancedTanks,
          speciesBalance,
          limeFeedRateM3h: speciesBalance.totalLimeMilkM3h,
          limeDosingRateKgH: speciesBalance.totalDryLimeKgH,
          masterPrecipitantFlowM3h: speciesBalance.totalLimeMilkM3h,
          masterDryLimeKgH: speciesBalance.totalDryLimeKgH,
          effluentCuPpm: speciesBalance.effluentCuPpm,
          effluentCoPpm: speciesBalance.effluentCoPpm,
          precipitatedCuPct: speciesBalance.cuPrecipitationPct,
          metalPrecipitationEfficiencyPct: speciesBalance.cuPrecipitationPct,
          precipitatedCoPct: speciesBalance.coPrecipitationPct,
          precipitatedGypsumTph: speciesBalance.gypsumPrecipitatedTph,
          currentPh: finalTank?.currentPh ?? prev.neutralizationSection.currentPh,
          tailingsDischargeM3h: finalTank?.outflowM3h ?? prev.neutralizationSection.tailingsDischargeM3h,
        },
        events: [...prev.events, event].slice(-50),
      };
    });
  }, []);

  const updateLeachingTank = useCallback((tankId: string, updates: Partial<LeachingTankState>) => {
    setState(prev => {
      const updatedTanks = (prev.fullPlant.leaching.tanks || []).map(tank =>
        tank.id === tankId ? { ...tank, ...updates } : tank
      );
      const merged = {
        ...prev.fullPlant,
        leaching: {
          ...prev.fullPlant.leaching,
          tanks: updatedTanks,
        },
      };
      const recalculated = updateFullPlantMetrics(merged, prev.inputs, prev.feedSection, prev.kpis);
      const event: SimulationEvent = {
        id: `evt-${Date.now()}`,
        simTimeSeconds: prev.simTimeSeconds,
        timestamp: new Date().toLocaleTimeString(),
        type: 'USER_ACTION',
        messageFr: `Consigne modifiée sur la Cuve de Lixiviation ${tankId}.`,
        messageEn: `Setpoint updated on Leaching Tank ${tankId}.`,
      };
      return {
        ...prev,
        fullPlant: recalculated,
        events: [...prev.events, event].slice(-50),
      };
    });
  }, []);

  const setLeachingControlMode = useCallback((mode: ControlMode) => {
    setState(prev => {
      const updatedTanks = (prev.fullPlant.leaching.tanks || []).map(tank => ({
        ...tank,
        controlMode: mode,
      }));
      const merged = {
        ...prev.fullPlant,
        leaching: {
          ...prev.fullPlant.leaching,
          controlMode: mode,
          tanks: updatedTanks,
        },
      };
      const recalculated = updateFullPlantMetrics(merged, prev.inputs, prev.feedSection, prev.kpis);
      return {
        ...prev,
        fullPlant: recalculated,
      };
    });
  }, []);

  const updateFullPlant = useCallback((updates: {
    flotation?: Partial<FlotationSectionState>;
    filtration?: Partial<FiltrationSectionState>;
    leaching?: Partial<LeachingSectionState>;
    sx?: Partial<SxSectionState>;
    ew?: Partial<EwSectionState>;
    ironMnRemoval?: Partial<IronMnRemovalState>;
    cobalt?: Partial<CobaltCircuitState>;
    cobaltFiltration?: Partial<CobaltFiltrationDryingState>;
    solutionPonds?: Partial<SolutionPondsState>;
    waterTreatment?: Partial<WaterTreatmentState>;
  }) => {
    setState(prev => {
      const defaults = createDefaultFullPlantState();
      const baseFlot = prev.fullPlant.flotation ?? defaults.flotation!;
      const baseFilt = prev.fullPlant.filtration ?? defaults.filtration!;
      const baseFeMn = prev.fullPlant.ironMnRemoval ?? defaults.ironMnRemoval!;
      const baseCoFilt = prev.fullPlant.cobaltFiltration ?? defaults.cobaltFiltration!;
      const basePonds = prev.fullPlant.solutionPonds ?? defaults.solutionPonds;
      const baseWtp = prev.fullPlant.waterTreatment ?? defaults.waterTreatment;
      const merged = {
        ...prev.fullPlant,
        flotation: updates.flotation ? { ...baseFlot, ...updates.flotation } : baseFlot,
        filtration: updates.filtration ? { ...baseFilt, ...updates.filtration } : baseFilt,
        leaching: updates.leaching ? { ...prev.fullPlant.leaching, ...updates.leaching } : prev.fullPlant.leaching,
        sx: updates.sx ? { ...prev.fullPlant.sx, ...updates.sx } : prev.fullPlant.sx,
        ew: updates.ew ? { ...prev.fullPlant.ew, ...updates.ew } : prev.fullPlant.ew,
        ironMnRemoval: updates.ironMnRemoval ? { ...baseFeMn, ...updates.ironMnRemoval } : baseFeMn,
        cobalt: updates.cobalt ? { ...prev.fullPlant.cobalt, ...updates.cobalt } : prev.fullPlant.cobalt,
        cobaltFiltration: updates.cobaltFiltration ? { ...baseCoFilt, ...updates.cobaltFiltration } : baseCoFilt,
        solutionPonds: updates.solutionPonds ? { ...basePonds, ...updates.solutionPonds } : basePonds,
        waterTreatment: updates.waterTreatment ? { ...baseWtp, ...updates.waterTreatment } : baseWtp,
      };
      const recalculated = updateFullPlantMetrics(
        merged,
        prev.inputs,
        prev.feedSection,
        prev.kpis,
        prev.neutralizationSection
      );
      const event: SimulationEvent = {
        id: `evt-${Date.now()}`,
        simTimeSeconds: prev.simTimeSeconds,
        timestamp: new Date().toLocaleTimeString(),
        type: 'USER_ACTION',
        messageFr: 'Consignes usine complète Cu/Co mises à jour (Lixiviation / SX / EW / Cobalt / Eaux).',
        messageEn: 'Full Cu/Co plant setpoints updated (Leach / SX / EW / Cobalt / Water).',
      };
      return {
        ...prev,
        fullPlant: recalculated,
        events: [...prev.events, event].slice(-50),
      };
    });
  }, []);

  const setMasterAutoRatioEnabled = useCallback((enabled: boolean) => {
    setState(prev => {
      // When turning ON master auto ratio, also place all decanters into AUTO mode so "tout marche de soit"
      const nextDecanters = enabled
        ? prev.decanters.map(d => ({ ...d, controlMode: 'AUTO' as const }))
        : prev.decanters;

      const event: SimulationEvent = {
        id: `evt-${Date.now()}`,
        simTimeSeconds: prev.simTimeSeconds,
        timestamp: new Date().toLocaleTimeString(),
        type: 'USER_ACTION',
        messageFr: enabled
          ? 'Mode automatique activé : asservissement global par ratio (W/Lu) & équilibrage automatique des décanteurs.'
          : 'Mode ratio automatique désactivé : contrôle manuel/décentralisé actif.',
        messageEn: enabled
          ? 'Master Auto-Ratio enabled: automatic wash ratio & stage balancing.'
          : 'Master Auto-Ratio disabled.',
      };
      return {
        ...prev,
        masterAutoRatioEnabled: enabled,
        decanters: nextDecanters,
        events: [...prev.events, event],
      };
    });
  }, []);

  const setTargetWashRatio = useCallback((ratio: number) => {
    setState(prev => {
      const event: SimulationEvent = {
        id: `evt-${Date.now()}`,
        simTimeSeconds: prev.simTimeSeconds,
        timestamp: new Date().toLocaleTimeString(),
        type: 'USER_ACTION',
        messageFr: `Consigne ratio de lavage W/Lu fixée à ${ratio.toFixed(2)} (Régulation automatique).`,
        messageEn: `Target wash ratio set to ${ratio.toFixed(2)} (Automatic control).`,
      };
      return {
        ...prev,
        targetWashRatio: ratio,
        events: [...prev.events, event],
      };
    });
  }, []);

  const setManualWashWaterFlow = useCallback((flowM3h: number) => {
    setState(prev => {
      const clamped = Math.max(30, Math.min(1200, flowM3h));
      const event: SimulationEvent = {
        id: `evt-${Date.now()}`,
        simTimeSeconds: prev.simTimeSeconds,
        timestamp: new Date().toLocaleTimeString(),
        type: 'USER_ACTION',
        messageFr: `Mode Manuel : Débit d'eau de lavage fixé à ${clamped.toFixed(0)} m³/h.`,
        messageEn: `Manual Mode: Wash water flow fixed to ${clamped.toFixed(0)} m³/h.`,
      };
      return {
        ...prev,
        masterAutoRatioEnabled: false,
        inputs: {
          ...prev.inputs,
          washWaterFlowM3h: clamped,
          manualWashWaterFlowM3h: clamped,
          washControlMode: 'MANUAL',
        },
        events: [...prev.events, event],
      };
    });
  }, []);

  const setTargetUnderflowDensityPct = useCallback((density: number) => {
    setState(prev => ({
      ...prev,
      targetUnderflowDensityPct: density,
    }));
  }, []);

  const applyScenario = useCallback((scenarioId: string) => {
    const scenario = PREDEFINED_SCENARIOS.find(s => s.id === scenarioId);
    if (!scenario) return;

    setState(prev => {
      const result = scenario.applyChanges(prev.inputs, prev.decanters);
      const event: SimulationEvent = {
        id: `evt-${Date.now()}`,
        simTimeSeconds: prev.simTimeSeconds,
        timestamp: new Date().toLocaleTimeString(),
        type: 'SCENARIO_TRIGGER',
        messageFr: `Injection Scénario : ${scenario.nameFr}. ${result.explanationFr}`,
        messageEn: `Injected Scenario: ${scenario.nameEn}. ${result.explanationEn}`,
      };
      return {
        ...prev,
        inputs: result.inputs,
        decanters: result.decanters,
        activeScenarioId: scenarioId,
        events: [...prev.events, event],
      };
    });
  }, []);

  const clearActiveScenario = useCallback(() => {
    applyScenario('SCENARIO-01');
  }, [applyScenario]);

  const acknowledgeAlarm = useCallback((id: string) => {
    const ts = new Date().toLocaleTimeString();
    setState(prev => ({
      ...prev,
      alarms: prev.alarms.map(a => (a.id === id ? { ...a, acknowledged: true, acknowledgedAt: ts } : a)),
      alarmHistory: prev.alarmHistory.map(a => (a.id === id ? { ...a, acknowledged: true, acknowledgedAt: ts } : a)),
    }));
  }, []);

  const acknowledgeAllAlarms = useCallback(() => {
    const ts = new Date().toLocaleTimeString();
    setState(prev => ({
      ...prev,
      alarms: prev.alarms.map(a => ({ ...a, acknowledged: true, acknowledgedAt: ts })),
      alarmHistory: prev.alarmHistory.map(a => ({ ...a, acknowledged: true, acknowledgedAt: ts })),
    }));
  }, []);

  const resetClearedAlarms = useCallback(() => {
    setState(prev => ({
      ...prev,
      alarms: prev.alarms.filter(a => !a.cleared),
    }));
  }, []);

  const updateAlertThresholds = useCallback((updates: Partial<RecoveryThresholdConfig>) => {
    userTunedThresholdsRef.current = true;
    setAlertThresholds(prev => ({ ...prev, ...updates }));
  }, []);

  const applyAlertPreset = useCallback((preset: 'NOMINAL' | 'STRICT') => {
    userTunedThresholdsRef.current = true;
    setAlertThresholds(preset === 'STRICT' ? { ...STRICT_RECOVERY_THRESHOLDS } : { ...DEFAULT_RECOVERY_THRESHOLDS });
  }, []);

  const acknowledgeProcessAlertLog = useCallback((id: string) => {
    setProcessAlertLogs(prev => prev.map(entry => (entry.id === id ? { ...entry, acknowledged: true } : entry)));
    setActiveToastIds(prev => prev.filter(tid => tid !== id));
  }, []);

  const acknowledgeAllProcessAlertLogs = useCallback(() => {
    setProcessAlertLogs(prev => prev.map(entry => ({ ...entry, acknowledged: true })));
    setActiveToastIds([]);
  }, []);

  const dismissToastAlert = useCallback((id: string) => {
    setActiveToastIds(prev => prev.filter(tid => tid !== id));
  }, []);

  const clearResolvedProcessAlertLogs = useCallback(() => {
    setProcessAlertLogs(prev => prev.filter(entry => entry.active));
  }, []);

  // Live Concentration & Cu/Co Recovery Monitoring across 7-Stage CCD, Leaching, SX, EW, Neutralization
  useEffect(() => {
    // Wait past initial steady-state convergence (simTimeSeconds >= 10) unless operator explicitly tuned thresholds
    if (state.simTimeSeconds < 10 && !userTunedThresholdsRef.current) {
      return;
    }

    const checks = evaluateConcentrationAndRecoveryChecks(state, alertThresholds);
    const nowTime = new Date().toLocaleTimeString();
    const newToasts: string[] = [];

    setProcessAlertLogs(prevLogs => {
      let nextLogs = [...prevLogs];
      let changed = false;

      checks.forEach(chk => {
        const wasBreached = prevBreachedMapRef.current[chk.ruleId] ?? false;

        if (chk.breached && !wasBreached) {
          const entryId = `palert-${chk.ruleId}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
          const newEntry: ProcessAlertLogEntry = {
            id: entryId,
            ruleId: chk.ruleId,
            section: chk.section,
            unitId: chk.unitId,
            metal: chk.metal,
            severity: chk.severity,
            parameterFr: chk.parameterFr,
            parameterEn: chk.parameterEn,
            messageFr: chk.messageFr,
            messageEn: chk.messageEn,
            measuredValue: chk.measuredValue,
            thresholdValue: chk.thresholdValue,
            comparator: chk.comparator,
            unit: chk.unit,
            timestamp: nowTime,
            simTimeSeconds: Math.round(state.simTimeSeconds),
            active: true,
            acknowledged: false,
          };
          nextLogs = [newEntry, ...nextLogs].slice(0, 120);
          newToasts.push(entryId);
          changed = true;
        } else if (chk.breached && wasBreached) {
          // Update active entry live value & severity
          const idx = nextLogs.findIndex(l => l.ruleId === chk.ruleId && l.active);
          if (idx !== -1 && nextLogs[idx].measuredValue !== chk.measuredValue) {
            nextLogs[idx] = {
              ...nextLogs[idx],
              measuredValue: chk.measuredValue,
              severity: chk.severity,
              messageFr: chk.messageFr,
              messageEn: chk.messageEn,
            };
            changed = true;
          }
        } else if (!chk.breached && wasBreached) {
          const idx = nextLogs.findIndex(l => l.ruleId === chk.ruleId && l.active);
          if (idx !== -1) {
            nextLogs[idx] = {
              ...nextLogs[idx],
              active: false,
              resolvedAt: nowTime,
            };
            changed = true;
          }
        }

        prevBreachedMapRef.current[chk.ruleId] = chk.breached;
      });

      return changed ? nextLogs : prevLogs;
    });

    if (newToasts.length > 0) {
      setActiveToastIds(prev => [...newToasts, ...prev].slice(0, 4));
    }
  }, [state, alertThresholds]);

  const createSnapshot = useCallback((name?: string) => {
    setState(prev => {
      const snapName = name || `Instantané t=${Math.round(prev.simTimeSeconds)}s`;
      const snap: SimulationSnapshot = {
        id: `snap-${Date.now()}`,
        name: snapName,
        simTimeSeconds: prev.simTimeSeconds,
        timestamp: new Date().toLocaleTimeString(),
        inputs: { ...prev.inputs },
        decanters: prev.decanters.map(d => ({ ...d })),
        activeScenarioId: prev.activeScenarioId,
      };
      return {
        ...prev,
        snapshots: [snap, ...prev.snapshots],
      };
    });
  }, []);

  const restoreSnapshot = useCallback((id: string) => {
    setState(prev => {
      const snap = prev.snapshots.find(s => s.id === id);
      if (!snap) return prev;
      return {
        ...prev,
        simTimeSeconds: snap.simTimeSeconds,
        inputs: { ...snap.inputs },
        decanters: snap.decanters.map(d => ({ ...d })),
        activeScenarioId: snap.activeScenarioId,
      };
    });
  }, []);

  const saveProcessPreset = useCallback(
    (name: string, notes?: string) => {
      const preset = extractProcessPresetFromState(state, name, notes, false);
      setProcessPresets(prev => {
        const next = [preset, ...prev];
        saveStoredProcessPresets(next);
        return next;
      });
      setActivePresetId(preset.id);
      return preset;
    },
    [state]
  );

  const loadProcessPreset = useCallback(
    (id: string) => {
      const target = processPresets.find(p => p.id === id);
      if (!target) return;
      setState(prev => applyProcessPresetToState(prev, target));
      setActivePresetId(id);
    },
    [processPresets]
  );

  const refreshProcessPresetResults = useCallback(
    (id: string) => {
      const latestResults = capturePresetResults(state);
      setProcessPresets(prev => {
        const next = prev.map(p =>
          p.id === id
            ? {
                ...p,
                simTimeSeconds: Math.round(state.simTimeSeconds),
                results: latestResults,
              }
            : p
        );
        saveStoredProcessPresets(next);
        return next;
      });
    },
    [state]
  );

  const deleteProcessPreset = useCallback((id: string) => {
    setProcessPresets(prev => {
      const next = prev.filter(p => p.id !== id);
      saveStoredProcessPresets(next);
      return next;
    });
    setActivePresetId(prev => (prev === id ? null : prev));
  }, []);

  const updateEconomicAssumptions = useCallback((updates: Partial<EconomicAssumptions>) => {
    setEconomicAssumptions(prev => {
      const next = { ...prev, ...updates };
      try {
        window.localStorage.setItem(ECON_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage write errors
      }
      return next;
    });
  }, []);

  const resetEconomicAssumptions = useCallback(() => {
    setEconomicAssumptions(DEFAULT_ECONOMIC_ASSUMPTIONS);
    try {
      window.localStorage.setItem(ECON_STORAGE_KEY, JSON.stringify(DEFAULT_ECONOMIC_ASSUMPTIONS));
    } catch {
      // Ignore storage write errors
    }
  }, []);

  return (
    <SimulationContext.Provider
      value={{
        state,
        view,
        setView,
        language,
        setLanguage,
        theme,
        setTheme,
        selectedDecanterId,
        setSelectedDecanterId,
        selectedSection,
        setSelectedSection,
        activeDockTab,
        setActiveDockTab,
        dockOpen,
        setDockOpen,
        focusDockSection,
        isMuted,
        setIsMuted,
        togglePlayPause,
        singleStep,
        resetSimulation,
        setSpeedMultiplier,
        updateGlobalInputs,
        updateDecanter,
        setDecanterManualFlow,
        setAllDecantersMode,
        updateFeedSection,
        updateNeutralizationSection,
        updateNeutralizationTank,
        updateLeachingTank,
        setLeachingControlMode,
        updateFullPlant,
        setMasterAutoRatioEnabled,
        setTargetWashRatio,
        setManualWashWaterFlow,
        setTargetUnderflowDensityPct,
        applyScenario,
        clearActiveScenario,
        acknowledgeAlarm,
        acknowledgeAllAlarms,
        resetClearedAlarms,
        alertThresholds,
        updateAlertThresholds,
        applyAlertPreset,
        processAlertLogs,
        activeToastIds,
        acknowledgeProcessAlertLog,
        acknowledgeAllProcessAlertLogs,
        dismissToastAlert,
        clearResolvedProcessAlertLogs,
        createSnapshot,
        restoreSnapshot,
        processPresets,
        activePresetId,
        saveProcessPreset,
        loadProcessPreset,
        refreshProcessPresetResults,
        deleteProcessPreset,
        economicAssumptions,
        updateEconomicAssumptions,
        resetEconomicAssumptions,
      }}
    >
      {children}
    </SimulationContext.Provider>
  );
};

export const useSimulation = () => {
  const context = useContext(SimulationContext);
  if (!context) {
    throw new Error('useSimulation must be used within SimulationProvider');
  }
  return context;
};
