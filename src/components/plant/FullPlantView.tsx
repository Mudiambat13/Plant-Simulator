import React, { useState } from 'react';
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
import {
  Droplets,
  FlaskConical,
  ArrowUpRight,
  AlertTriangle,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

const ZOOM_STEPS = [75, 100, 125, 150];

export const FullPlantView: React.FC = () => {
  const {
    state,
    language,
    setView,
    setSelectedDecanterId,
    setSelectedSection,
  } = useSimulation();

  const isFr = language === 'fr';
  const prefersReducedMotion = useReducedMotion();
  const [activeUnit, setActiveUnit] = useState<PlantUnitId>('ccd');
  const [inspectedStage, setInspectedStage] = useState<number>(1);
  const [circuitFocus, setCircuitFocus] = useState<CircuitFocus>('all');
  const [zoomPct, setZoomPct] = useState<number>(100);

  const fp = state.fullPlant;
  const defaults = createDefaultFullPlantState();
  const { ew, cobalt } = fp;
  const coFilt = fp.cobaltFiltration ?? defaults.cobaltFiltration!;
  const activeAlarms = state.alarms.filter(a => !a.cleared);

  const units: { id: PlantUnitId; code: string; nameFr: string; nameEn: string }[] = [
    { id: 'comminution', code: 'U-010/020', nameFr: 'Mine & Broyage', nameEn: 'Mine & Mill' },
    { id: 'flotation', code: 'U-050', nameFr: 'Flottation', nameEn: 'Flotation' },
    { id: 'filtration', code: 'U-080', nameFr: 'Filtration', nameEn: 'Filtration' },
    { id: 'leaching', code: 'U-100', nameFr: 'Lixiviation', nameEn: 'Leaching' },
    { id: 'ccd', code: 'U-200', nameFr: 'CCD ×7', nameEn: 'CCD ×7' },
    { id: 'sx', code: 'U-300/510', nameFr: 'SX Cu/Co', nameEn: 'SX Cu/Co' },
    { id: 'ew', code: 'U-400', nameFr: 'Électrolyse', nameEn: 'EW' },
    { id: 'ironMnRemoval', code: 'U-450', nameFr: 'Fe/Mn', nameEn: 'Fe/Mn' },
    { id: 'cobalt', code: 'U-500', nameFr: 'Précip. Co', nameEn: 'Co Precip.' },
    { id: 'cobaltFiltration', code: 'U-520', nameFr: 'Filt/Séch Co', nameEn: 'Co Filt/Dry' },
    { id: 'neutralization', code: 'U-600', nameFr: 'Neut. & TSF', nameEn: 'Neut. & TSF' },
    { id: 'waterTreatment', code: 'U-700', nameFr: 'Bassins & WTP', nameEn: 'Ponds & WTP' },
  ];

  const focusOptions: { id: CircuitFocus; labelFr: string; labelEn: string }[] = [
    { id: 'all', labelFr: 'Tout', labelEn: 'All' },
    { id: 'copper', labelFr: 'Cu', labelEn: 'Cu' },
    { id: 'cobalt', labelFr: 'Co', labelEn: 'Co' },
    { id: 'water', labelFr: 'H₂O', labelEn: 'H₂O' },
  ];

  const activeDecanter = state.decanters[inspectedStage - 1] || state.decanters[0];

  const stepZoom = (dir: -1 | 1) => {
    const idx = ZOOM_STEPS.indexOf(zoomPct);
    const nextIdx = Math.max(0, Math.min(ZOOM_STEPS.length - 1, idx + dir));
    setZoomPct(ZOOM_STEPS[nextIdx]);
  };

  return (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100 p-2.5 lg:p-3 space-y-2.5 lg:space-y-3 overflow-y-auto">
      {/* 1. Primary Hero SVG Flowsheet & Compact Schematic HUD */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-2.5 lg:p-3 space-y-2">
        {/* Compact Single-Line Schematic Controls + Telemetry */}
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
          {/* Numeric Telemetry Readouts (Clickable to jump to unit) */}
          <div className="flex flex-wrap items-center gap-3 tabular-nums">
            <button
              type="button"
              onClick={() => setActiveUnit('ew')}
              className="inline-flex items-baseline gap-1.5 hover:opacity-85 transition-opacity"
            >
              <span className="text-[11px] text-slate-400">Cu</span>
              <span className="text-sm font-bold text-amber-300">{ew.cathodeCuProductionTpd.toFixed(1)}</span>
              <span className="text-[10px] text-slate-400">t/j</span>
            </button>
            <span className="text-slate-700">·</span>
            <button
              type="button"
              onClick={() => setActiveUnit('cobaltFiltration')}
              className="inline-flex items-baseline gap-1.5 hover:opacity-85 transition-opacity"
            >
              <span className="text-[11px] text-slate-400">Co</span>
              <span className="text-sm font-bold text-indigo-300">{cobalt.coMetalProductionTpd.toFixed(1)}</span>
              <span className="text-[10px] text-slate-400">t/j ({coFilt.driedCakeProductionTpd.toFixed(0)} t/j)</span>
            </button>
            <span className="text-slate-700">·</span>
            <span className="inline-flex items-baseline gap-1 text-[11px] text-slate-300">
              <span>{fp.totalPlantPowerMw.toFixed(1)}</span>
              <span className="text-slate-500">MW</span>
            </span>

            {/* Minimal Color Legend Dots */}
            <div className="hidden lg:flex items-center gap-3 pl-3 border-l border-slate-800 text-[10px] text-slate-400">
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-1 bg-amber-400 rounded-xs" />Pulpe</span>
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-1 bg-emerald-400 rounded-xs" />PLS</span>
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-1 bg-indigo-400 rounded-xs" />Co</span>
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-1 bg-cyan-400 rounded-xs" />H₂O</span>
            </div>
          </div>

          {/* Right Action Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Circuit Isolation */}
            <div
              className="flex items-center gap-0.5 bg-slate-950 p-0.5 rounded border border-slate-800"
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
                    className={`px-2 py-1 rounded text-[11px] transition-colors whitespace-nowrap shrink-0 ${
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

            {/* Zoom */}
            <div
              className="flex items-center gap-0.5 bg-slate-950 p-0.5 rounded border border-slate-800"
              role="group"
              aria-label="Zoom"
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
                  className={`px-1.5 py-1 rounded text-[10px] tabular-nums transition-colors whitespace-nowrap shrink-0 ${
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

            <button
              type="button"
              onClick={() => setSelectedSection('washRatio')}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-[11px] text-cyan-300 whitespace-nowrap shrink-0"
            >
              <Droplets className="w-3 h-3" />
              <span>W/Lu {state.kpis.washRatio.toFixed(2)}</span>
            </button>

            {activeAlarms.length > 0 && (
              <button
                type="button"
                onClick={() => setView('alarms')}
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-[11px] text-rose-300 whitespace-nowrap shrink-0 tabular-nums"
              >
                <AlertTriangle className="w-3 h-3" />
                <span>{activeAlarms.length}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setView('synoptic')}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] text-slate-200 whitespace-nowrap shrink-0"
            >
              <span>P&ID</span>
              <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Full Architectural Cutaway SVG Schematic */}
        <div className={zoomPct > 100 ? 'overflow-x-auto' : 'overflow-hidden'}>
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

      {/* 2. Compact Unit Switcher Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-1 p-1.5 bg-slate-900 border border-slate-800 rounded-lg">
        {units.map(u => {
          const active = activeUnit === u.id;
          return (
            <button
              key={u.id}
              type="button"
              onClick={() => setActiveUnit(u.id)}
              className={`px-2 py-1.5 rounded text-[11px] font-mono transition-colors whitespace-nowrap flex items-center justify-center gap-1 min-w-0 truncate ${
                active
                  ? 'bg-amber-500 text-slate-950 font-bold'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
              title={`${u.code} · ${isFr ? u.nameFr : u.nameEn}`}
            >
              <span className="shrink-0">{u.code}</span>
              <span aria-hidden="true" className="opacity-60 shrink-0">·</span>
              <span className="truncate">{isFr ? u.nameFr : u.nameEn}</span>
            </button>
          );
        })}
      </div>

      {/* 3. Active Unit SVG Schematic & Control Panel */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeUnit}
          initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.16, ease: 'easeOut' }}
        >
          {activeUnit === 'ccd' && (
            <div className="space-y-3">
              <CcdPipelineSection />
              <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold font-mono text-cyan-300">
                    U-200 · {state.decanters[inspectedStage - 1]?.id ?? 'CCD-01'}
                  </span>
                  <div className="flex items-center gap-1 bg-slate-950 p-1 rounded border border-slate-800">
                    {state.decanters.map(d => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setInspectedStage(d.stageNumber)}
                        className={`px-2 py-0.5 rounded text-[11px] font-mono transition-colors whitespace-nowrap shrink-0 ${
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

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
                  <div className="lg:col-span-5">
                    <StageComponent
                      decanter={activeDecanter}
                      onSelect={id => setSelectedDecanterId(id)}
                    />
                  </div>

                  <div className="lg:col-span-7 bg-slate-950 border border-slate-800 rounded-lg p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono font-bold text-slate-300">
                        CCD-01..07
                      </span>
                      <button
                        type="button"
                        onClick={() => setView('equipment')}
                        className="text-[11px] font-mono text-amber-400 hover:underline whitespace-nowrap shrink-0"
                      >
                        {isFr ? '7 étages →' : 'All 7 →'}
                      </button>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-xs font-mono">
                        <thead>
                          <tr className="text-slate-400 border-b border-slate-800 text-left">
                            <th className="py-1.5 pr-2">ID</th>
                            <th className="py-1.5 px-2 text-right">OVF</th>
                            <th className="py-1.5 px-2 text-right">UND</th>
                            <th className="py-1.5 px-2 text-right">Cu g/L</th>
                            <th className="py-1.5 px-2 text-right">Co g/L</th>
                            <th className="py-1.5 pl-2 text-right">LT m</th>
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
                              <td className="py-1.5 pr-2 font-bold">{d.id}</td>
                              <td className="py-1.5 px-2 text-right text-emerald-300">{d.overflowFlowM3h.toFixed(1)}</td>
                              <td className="py-1.5 px-2 text-right text-amber-300">{d.underflowActualFlowM3h.toFixed(1)}</td>
                              <td className="py-1.5 px-2 text-right font-bold text-cyan-300">{d.cuConcentrationGl.toFixed(2)}</td>
                              <td className="py-1.5 px-2 text-right text-indigo-300">{d.coConcentrationGl.toFixed(3)}</td>
                              <td className="py-1.5 pl-2 text-right">{d.bedLevelM.toFixed(2)}</td>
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
            <div className="space-y-3">
              <NeutralizationSection />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedSection('neutralization')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-xs font-mono font-bold transition-colors whitespace-nowrap shrink-0"
                >
                  <FlaskConical className="w-3.5 h-3.5" />
                  <span>TK-201..204</span>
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
