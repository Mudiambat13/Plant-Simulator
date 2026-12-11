import React, { useEffect, useRef } from 'react';
import { useSimulation, ReactorDockTab } from '../context/SimulationContext';
import { Header } from './Header';
import { KPIOverviewBar } from './KPIOverviewBar';
import { ProcessFlowDiagram } from './pfd/ProcessFlowDiagram';
import { CcdCounterCurrentVisualizer } from './pfd/CcdCounterCurrentVisualizer';
import { FullPlantView } from './plant/FullPlantView';
import { EquipmentGridView } from './faceplates/EquipmentGridView';
import { DecanterFaceplateModal } from './faceplates/DecanterFaceplateModal';
import { FeedSectionModal } from './faceplates/FeedSectionModal';
import { NeutralizationModal } from './faceplates/NeutralizationModal';
import { WashRatioModal } from './faceplates/WashRatioModal';
import { ComminutionFeedSection } from './sections/ComminutionFeedSection';
import { FlotationSection } from './sections/FlotationSection';
import { FiltrationSection } from './sections/FiltrationSection';
import { LeachingTankSection } from './sections/LeachingTankSection';
import { CcdPipelineSection } from './sections/CcdPipelineSection';
import { SxSection } from './sections/SxSection';
import { EwSection } from './sections/EwSection';
import { IronMnSection } from './sections/IronMnSection';
import { CobaltSection } from './sections/CobaltSection';
import { CobaltFiltrationDryingSection } from './sections/CobaltFiltrationDryingSection';
import { NeutralizationSection } from './sections/NeutralizationSection';
import { WaterTreatmentSection } from './sections/WaterTreatmentSection';
import { TrendPanel } from './trends/TrendPanel';
import { AlarmPanel } from './alarms/AlarmPanel';
import { ProcessAlertSystem } from './alarms/ProcessAlertSystem';
import { ScenarioPanel } from './scenarios/ScenarioPanel';
import { TrainingPanel } from './training/TrainingPanel';
import { AnalyticsPanel } from './analytics/AnalyticsPanel';
import { ModelSettingsPanel } from './settings/ModelSettingsPanel';
import { ChevronDown, ChevronUp, Flame, FlaskConical } from 'lucide-react';

export const MainLayout: React.FC = () => {
  const {
    state,
    view,
    language,
    isMuted,
    theme,
    activeDockTab: reactorTab,
    setActiveDockTab: setReactorTab,
    dockOpen: reactorPanelOpen,
    setDockOpen: setReactorPanelOpen,
  } = useSimulation();
  const isFr = language === 'fr';
  const audioContextRef = useRef<AudioContext | null>(null);
  const lastCritAlarmsRef = useRef<number>(0);

  // Industrial Buzzer sound for new critical alarms
  useEffect(() => {
    if (isMuted) return;

    const criticalCount = state.alarms.filter(a => !a.cleared && a.severity === 'CRITICAL').length;
    if (criticalCount > lastCritAlarmsRef.current) {
      try {
        if (!audioContextRef.current) {
          const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
          if (AudioContextClass) {
            audioContextRef.current = new AudioContextClass();
          }
        }
        if (audioContextRef.current && audioContextRef.current.state === 'suspended') {
          audioContextRef.current.resume();
        }
        if (audioContextRef.current) {
          const ctx = audioContextRef.current;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();

          osc.type = 'square';
          osc.frequency.setValueAtTime(880, ctx.currentTime);
          osc.frequency.setValueAtTime(440, ctx.currentTime + 0.12);

          gain.gain.setValueAtTime(0.08, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);

          osc.connect(gain);
          gain.connect(ctx.destination);

          osc.start();
          osc.stop(ctx.currentTime + 0.36);
        }
      } catch (e) {
        // Audio policy ignore
      }
    }
    lastCritAlarmsRef.current = criticalCount;
  }, [state.alarms, isMuted]);

  return (
    <div
      className={`min-h-screen w-full overflow-x-hidden flex flex-col font-sans transition-colors duration-200 ${
        theme === 'dark' ? 'bg-slate-950 text-slate-100' : 'bg-slate-100 text-slate-900'
      }`}
    >
      {/* 1. SCADA Header Bar */}
      <Header />

      {/* 2. Process Key Performance Indicators Ribbon */}
      <KPIOverviewBar />

      {/* 3. Main Operational Viewport */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        {view === 'synoptic' && <ProcessFlowDiagram />}
        {view === 'plant' && <FullPlantView />}
        {view === 'equipment' && <EquipmentGridView />}
        {view === 'trends' && <TrendPanel />}
        {view === 'alarms' && <AlarmPanel />}
        {view === 'scenarios' && <ScenarioPanel />}
        {view === 'training' && <TrainingPanel />}
        {view === 'analytics' && <AnalyticsPanel />}
        {view === 'modelSettings' && <ModelSettingsPanel />}
      </main>

      {/* 3a. 7-Stage Counter-Current CCD Phase Visualizer (Liquid 7→1 vs Solid 1→7) */}
      {(view === 'synoptic' || view === 'plant' || view === 'equipment') && (
        <CcdCounterCurrentVisualizer />
      )}

      {/* 3b. Integrated Plant Sections (Comminution, Leaching, SX, EW, Cobalt & Neutralization) */}
      {(view === 'synoptic' || view === 'equipment') && (
        <section
          id="plant-sections-dock"
          aria-label="Integrated Plant Unit Sections"
          className="border-t border-slate-800 bg-slate-950"
        >
          <div className="px-4 py-2 bg-slate-900/90 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="font-bold text-slate-200 uppercase tracking-wider">
                {isFr ? 'Sections de l’Usine Cu / Co' : 'Cu / Co Plant Sections'}
              </span>
              <span className="text-slate-500 hidden sm:inline">|</span>
              <span className="inline-flex items-center gap-1.5 text-amber-300 tabular-nums">
                <Flame className="w-3.5 h-3.5" />
                <span>
                  LT-101..104: pH {state.fullPlant.leaching.tanks?.[3]?.currentPh.toFixed(2) ?? '1.94'} · H₂SO₄ {state.fullPlant.leaching.acidConsumptionKgH.toFixed(0)} kg/h
                </span>
              </span>
              <span className="text-slate-600 hidden sm:inline">·</span>
              <span className="inline-flex items-center gap-1.5 text-emerald-300 tabular-nums">
                <FlaskConical className="w-3.5 h-3.5" />
                <span>
                  TK-201..204: pH {state.neutralizationSection.currentPh.toFixed(2)} · Ca(OH)₂ {state.neutralizationSection.limeDosingRateKgH.toFixed(0)} kg/h
                </span>
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {reactorPanelOpen && (
                <div className="flex flex-wrap items-center gap-1 p-0.5 bg-slate-950 rounded border border-slate-800">
                  {(
                    [
                      { id: 'all', labelFr: 'Toutes Sections', labelEn: 'All Sections' },
                      { id: 'comminution', labelFr: 'Mine & Broyage (U-010/020)', labelEn: 'Mine & Grind' },
                      { id: 'flotation', labelFr: 'Flottation (U-050)', labelEn: 'Flotation (U-050)' },
                      { id: 'filtration', labelFr: 'Filtration (U-080)', labelEn: 'Filtration (U-080)' },
                      { id: 'leaching', labelFr: 'Lixiviation (4)', labelEn: 'Leaching (4)' },
                      { id: 'ccd', labelFr: 'Pipeline CCD (7)', labelEn: 'CCD Pipeline (7)' },
                      { id: 'sx', labelFr: 'SX Cu / Flot / Co', labelEn: 'SX Cu / Flot / Co' },
                      { id: 'ew', labelFr: 'Électrolyse EW', labelEn: 'Copper EW' },
                      { id: 'ironMnRemoval', labelFr: 'Déferrage / Démang.', labelEn: 'Fe & Mn Removal' },
                      { id: 'cobalt', labelFr: 'Circuit Cobalt', labelEn: 'Cobalt Circuit' },
                      { id: 'cobaltFiltration', labelFr: 'Filtration & Séchage Co', labelEn: 'Co Filtration & Drying' },
                      { id: 'neutralization', labelFr: 'Neutralisation (4)', labelEn: 'Neutralization (4)' },
                      { id: 'waterTreatment', labelFr: 'Bassins & Eaux (U-700)', labelEn: 'Ponds & WTP (U-700)' },
                      { id: 'both', labelFr: 'Lixiv. + Neut.', labelEn: 'Leach + Neut' },
                    ] as const
                  ).map(tab => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setReactorTab(tab.id as ReactorDockTab)}
                      className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        reactorTab === tab.id
                          ? 'bg-amber-500 text-slate-950'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {isFr ? tab.labelFr : tab.labelEn}
                    </button>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => setReactorPanelOpen(!reactorPanelOpen)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <span>{reactorPanelOpen ? (isFr ? 'Réduire' : 'Collapse') : isFr ? 'Afficher Sections' : 'Expand Sections'}</span>
                {reactorPanelOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {reactorPanelOpen && (
            <div className="p-4 space-y-4">
              {(reactorTab === 'all' || reactorTab === 'comminution') && (
                <div id="dock-comminution"><ComminutionFeedSection /></div>
              )}
              {(reactorTab === 'all' || reactorTab === 'flotation') && (
                <div id="dock-flotation"><FlotationSection /></div>
              )}
              {(reactorTab === 'all' || reactorTab === 'filtration') && (
                <div id="dock-filtration"><FiltrationSection /></div>
              )}
              {(reactorTab === 'all' || reactorTab === 'both' || reactorTab === 'leaching') && (
                <div id="dock-leaching"><LeachingTankSection /></div>
              )}
              {(reactorTab === 'all' || reactorTab === 'ccd') && (
                <div id="dock-ccd"><CcdPipelineSection /></div>
              )}
              {(reactorTab === 'all' || reactorTab === 'sx') && (
                <div id="dock-sx"><SxSection /></div>
              )}
              {(reactorTab === 'all' || reactorTab === 'ew') && (
                <div id="dock-ew"><EwSection /></div>
              )}
              {(reactorTab === 'all' || reactorTab === 'ironMnRemoval') && (
                <div id="dock-ironMnRemoval"><IronMnSection /></div>
              )}
              {(reactorTab === 'all' || reactorTab === 'cobalt') && (
                <div id="dock-cobalt"><CobaltSection /></div>
              )}
              {(reactorTab === 'all' || reactorTab === 'cobaltFiltration') && (
                <div id="dock-cobaltFiltration"><CobaltFiltrationDryingSection /></div>
              )}
              {(reactorTab === 'all' || reactorTab === 'both' || reactorTab === 'neutralization') && (
                <div id="dock-neutralization"><NeutralizationSection /></div>
              )}
              {(reactorTab === 'all' || reactorTab === 'waterTreatment') && (
                <div id="dock-waterTreatment"><WaterTreatmentSection /></div>
              )}
            </div>
          )}
        </section>
      )}

      {/* 4. Equipment Detail Faceplate Modals */}
      <DecanterFaceplateModal />
      <FeedSectionModal />
      <NeutralizationModal />
      <WashRatioModal />

      {/* 4b. Live Concentration & Cu/Co Recovery Breach Notifier */}
      <ProcessAlertSystem mode="notifier" />

      {/* 5. Industrial SCADA Status Footer Bar */}
      <footer className="border-t border-slate-800 bg-slate-950 px-4 py-1.5 flex flex-wrap items-center justify-between text-[11px] font-mono text-slate-400 select-none z-30">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block"></span>
            <span>SIMULATEUR NUMÉRIQUE ODE ACTIF</span>
          </span>
          <span className="text-slate-600">|</span>
          <span>SOLVEUR: ALGORITHME TRIDIAGONAL DE THOMAS</span>
          <span className="text-slate-600">|</span>
          <span className="hidden sm:inline">PAS DE TEMPS: Δt = 0.05 h (dt/step = 200 ms)</span>
        </div>

        <div className="flex items-center gap-3">
          <span>ALARMES ISA-18.2: {state.alarms.filter(a => !a.cleared).length} ACTIVES</span>
          <span className="text-slate-600">|</span>
          <span className="text-slate-500">CCD-01..07 CU-CO HYDROMETALLURGY</span>
        </div>
      </footer>
    </div>
  );
};
