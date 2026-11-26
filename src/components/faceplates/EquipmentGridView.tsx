import React from 'react';
import { useSimulation } from '../../context/SimulationContext';
import { StageComponent } from '../StageComponent';
import { CcdPipelineSection } from '../sections/CcdPipelineSection';
import {
  Sliders,
  Layers,
  ArrowUpRight,
  FlaskConical,
  Droplets,
} from 'lucide-react';

export const EquipmentGridView: React.FC = () => {
  const {
    state,
    language,
    setSelectedDecanterId,
    setSelectedSection,
  } = useSimulation();
  const isFr = language === 'fr';

  return (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100 p-4 space-y-4 overflow-y-auto">
      {/* Header */}
      <div className="bg-slate-900 border border-slate-800 p-4 rounded-lg flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <Sliders className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-100 font-mono">
              {isFr
                ? 'ÉTAGES DE DÉCANTATION (CCD-01..07) & SECTIONS DU PROCÉDÉ'
                : 'DECANTATION STAGES (CCD-01..07) & PROCESS SECTIONS'}
            </h2>
            <p className="text-xs text-slate-400">
              {isFr
                ? 'Flux entrants/sortants, profils de concentration Cu/Co et régulation directe par étage'
                : 'Input/output flow indicators, Cu/Co concentration levels, and direct stage regulation'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setSelectedSection('feed')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 font-mono text-xs transition-colors whitespace-nowrap shrink-0"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>{isFr ? 'Alimentation (TK-101)' : 'Feed (TK-101)'}</span>
          </button>
          <button
            onClick={() => setSelectedSection('washRatio')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 font-mono text-xs transition-colors whitespace-nowrap shrink-0"
          >
            <Droplets className="w-3.5 h-3.5" />
            <span>{isFr ? 'Ratio Lavage (CCD-07)' : 'Wash Ratio (CCD-07)'}</span>
          </button>
          <button
            onClick={() => setSelectedSection('neutralization')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 font-mono text-xs transition-colors whitespace-nowrap shrink-0"
          >
            <FlaskConical className="w-3.5 h-3.5" />
            <span>{isFr ? 'Neutralisation (TK-201..204)' : 'Neutralization (TK-201..204)'}</span>
          </button>
        </div>
      </div>

      {/* Upstream / Downstream Overview Banners */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Feed Section Quick Card */}
        <div
          onClick={() => setSelectedSection('feed')}
          className="p-3.5 rounded-lg bg-slate-900 border border-slate-800 hover:border-amber-400/60 cursor-pointer transition-all flex items-center justify-between group"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2 font-mono">
                <h3 className="text-sm font-bold text-amber-300">
                  {isFr ? 'SECTION ALIMENTATION (TK-101)' : 'FEED SECTION (TK-101)'}
                </h3>
                <span className="text-xs text-slate-400">
                  {state.feedSection.pumpRunning ? 'P-101 ON' : 'P-101 OFF'} ·{' '}
                  <strong className="text-amber-300 tabular-nums">{state.feedSection.feedFlowM3h.toFixed(0)} m³/h</strong>
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono tabular-nums mt-0.5">
                {state.feedSection.feedSolidsTph.toFixed(0)} t/h · {state.feedSection.feedSolidsDensityPct.toFixed(1)}% S · Cu: {state.feedSection.feedCuGl.toFixed(2)} g/L
              </p>
            </div>
          </div>
          <span className="text-xs font-mono text-amber-400 group-hover:translate-x-1 transition-transform flex items-center gap-1 whitespace-nowrap shrink-0">
            <span>{isFr ? 'Régler' : 'Configure'}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </span>
        </div>

        {/* Neutralization Quick Card (4 Tanks Cascade Overview) */}
        <div
          onClick={() => setSelectedSection('neutralization')}
          className="p-3.5 rounded-lg bg-slate-900 border border-slate-800 hover:border-emerald-400/60 cursor-pointer transition-all flex flex-col justify-between group gap-2"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <FlaskConical className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2 font-mono">
                  <h3 className="text-sm font-bold text-emerald-300">
                    {isFr ? 'SECTION NEUTRALISATION (4 RÉACTEURS)' : 'NEUTRALIZATION SECTION (4 TANKS)'}
                  </h3>
                  <span className="text-xs text-emerald-300 font-bold tabular-nums">
                    pH {state.neutralizationSection.currentPh.toFixed(2)}
                  </span>
                </div>
                <p className="text-xs text-slate-400 font-mono tabular-nums mt-0.5">
                  {isFr ? 'Chaux' : 'Lime'}: {state.neutralizationSection.limeDosingRateKgH.toFixed(0)} kg/h · {isFr ? 'Précip Cu' : 'Cu Precip'}: {state.neutralizationSection.metalPrecipitationEfficiencyPct.toFixed(1)}%
                </p>
              </div>
            </div>
            <span className="text-xs font-mono text-emerald-400 group-hover:translate-x-1 transition-transform flex items-center gap-1 whitespace-nowrap shrink-0">
              <span>{isFr ? 'Régler' : 'Configure'}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </div>

          <div className="grid grid-cols-4 gap-1.5 pt-1 border-t border-slate-800">
            {(state.neutralizationSection.tanks || []).map((tank, tIdx) => (
              <div
                key={tank.id || tIdx}
                className="bg-slate-950 p-1.5 rounded border border-slate-800 flex flex-col text-[10px] font-mono"
              >
                <div className="flex justify-between text-slate-400 font-bold">
                  <span>{tank.id}</span>
                  <span className={tank.currentPh >= 8.0 ? 'text-emerald-300' : tank.currentPh >= 6.0 ? 'text-amber-300' : 'text-rose-300'}>
                    pH {tank.currentPh.toFixed(1)}
                  </span>
                </div>
                <span className="text-[9px] text-slate-500 truncate">{tank.roleFr}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 7-Stage CCD Process Pipeline Visual */}
      <CcdPipelineSection />

      {/* Grid of 7 Decanters rendered with StageComponent */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {state.decanters.map(d => (
          <StageComponent
            key={d.id}
            decanter={d}
            onSelect={id => setSelectedDecanterId(id)}
          />
        ))}
      </div>
    </div>
  );
};

