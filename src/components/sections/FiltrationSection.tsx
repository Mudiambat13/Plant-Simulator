import React from 'react';
import { useSimulation } from '../../context/SimulationContext';
import { createDefaultFullPlantState } from '../../simulation/defaultState';
import { Filter, Power, ArrowRight, Droplets } from 'lucide-react';
import { AnimatedFlowPath } from '../pfd/AnimatedFlowPath';

export const FiltrationSection: React.FC = () => {
  const { state, language, updateFullPlant, focusDockSection } = useSimulation();
  const isFr = language === 'fr';
  const defaults = createDefaultFullPlantState();
  const filt = state.fullPlant.filtration ?? defaults.filtration!;
  const flot = state.fullPlant.flotation ?? defaults.flotation!;
  const simSpeed = Math.max(0.5, Math.min(3, state.speedMultiplier || 1));
  const isFlowActive = state.isRunning;
  const filtActive = isFlowActive && filt.filtrationEnabled;
  const slurryDur = 1.25 / simSpeed;
  const liquidDur = 1.0 / simSpeed;

  return (
    <section
      aria-label="Concentrate Thickening and Filtration U-080"
      className="bg-slate-900 border border-slate-800 rounded-lg p-4 space-y-4 text-slate-100"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-400 shrink-0">
            <Filter className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 font-mono flex-wrap">
              <h3 className="text-sm font-bold text-slate-100">
                {isFr
                  ? 'U-080 · ÉPAISSISSAGE & FILTRATION CONCENTRÉ (EP-080 / FILTRE PRESSE FP-081)'
                  : 'U-080 · CONCENTRATE THICKENING & FILTRATION (EP-080 / FILTER PRESS FP-081)'}
              </h3>
              <span className="text-xs text-slate-400">·</span>
              <span className="text-xs font-bold text-sky-300 tabular-nums">
                {filt.feedSolidsTph.toFixed(0)} t/h · {filt.cakeSolidsPct.toFixed(1)}% {isFr ? 'solides gâteau' : 'cake solids'}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {isFr
                ? 'Égouttage pulpe de flottation U-050 → Recyclage filtrat alcalin vers U-050/Eau · Gâteau repulpé vers Lixiviation U-100 & Flotation-SX U-300F'
                : 'Dewatering U-050 flotation concentrate → Alkaline filtrate recycled to U-050/Water · Filter cake repulped to U-100 Leach & U-300F Flotation-SX'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap font-mono text-xs">
          <button
            type="button"
            onClick={() =>
              updateFullPlant({
                filtration: { filtrationEnabled: !filt.filtrationEnabled },
              })
            }
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-semibold border transition-colors whitespace-nowrap shrink-0 ${
              filt.filtrationEnabled
                ? 'bg-emerald-600/20 text-emerald-300 border-emerald-500/40 hover:bg-amber-600/20 hover:text-amber-300'
                : 'bg-amber-600/20 text-amber-300 border-amber-500/40 hover:bg-emerald-600/20 hover:text-emerald-300'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span>
              {filt.filtrationEnabled
                ? isFr ? 'Filtration ACTIVE' : 'Filtration ACTIVE'
                : isFr ? 'Bypass Filtration' : 'Filtration BYPASS'}
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              updateFullPlant({
                filtration: { controlMode: filt.controlMode === 'AUTO' ? 'MANUAL' : 'AUTO' },
              })
            }
            className={`px-3 py-1.5 rounded font-bold border transition-colors whitespace-nowrap shrink-0 ${
              filt.controlMode === 'AUTO'
                ? 'bg-sky-500/15 text-sky-300 border-sky-500/40'
                : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
            }`}
          >
            {filt.controlMode}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* CAD SVG Schematic */}
        <div className="xl:col-span-7 bg-[#070B14] border border-slate-800 rounded-lg p-3 overflow-hidden">
          <svg viewBox="0 0 760 226" preserveAspectRatio="xMidYMid meet" className="w-full h-auto max-h-[290px] select-none">
            <defs>
              <pattern id="filtCadGrid" width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1e293b" strokeWidth="0.45" strokeOpacity="0.45" />
              </pattern>
              <linearGradient id="filtThickGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#1e3a8a" stopOpacity="0.55" />
              </linearGradient>
              <linearGradient id="filtCakeGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.82" />
                <stop offset="100%" stopColor="#92400e" stopOpacity="0.92" />
              </linearGradient>
              <marker id="filtArrowTeal" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                <path d="M 0 1 L 8 5 L 0 9 z" fill="#2dd4bf" />
              </marker>
              <marker id="filtArrowCyan" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                <path d="M 0 1 L 8 5 L 0 9 z" fill="#38bdf8" />
              </marker>
              <marker id="filtArrowAmber" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                <path d="M 0 1 L 8 5 L 0 9 z" fill="#f59e0b" />
              </marker>
            </defs>

            <rect x="2" y="2" width="756" height="222" rx="4" fill="#070B14" stroke="#1e293b" strokeWidth="1" />
            <rect x="4" y="4" width="752" height="218" fill="url(#filtCadGrid)" />

            {/* Feed from U-050 Flotation */}
            <AnimatedFlowPath
              d="M 14 92 L 106 92"
              stroke="#2dd4bf"
              casingColor="#134e4a"
              strokeWidth={3}
              dashArray="10 6"
              dashCycle={16}
              duration={slurryDur}
              active={isFlowActive}
              markerEnd="url(#filtArrowTeal)"
            />
            <text x="60" y="72" fill="#5eead4" fontSize="8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              DEPUIS U-050 FLOT.
            </text>
            <text x="60" y="84" fill="#e2e8f0" fontSize="8.2" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              {filt.feedSolidsTph.toFixed(0)} t/h · {filt.feedSolidsPct.toFixed(0)}%S
            </text>
            <text x="60" y="109" fill="#94a3b8" fontSize="7.4" textAnchor="middle" fontFamily="monospace">
              {filt.feedSlurryM3h.toFixed(0)} m³/h
            </text>

            {/* EP-080 Concentrate Thickener */}
            <line x1="112" y1="54" x2="238" y2="54" stroke="#64748b" strokeWidth="2" />
            <rect x="167" y="44" width="16" height="10" rx="1" fill="#334155" stroke="#38bdf8" strokeWidth="1" />
            <polygon points="116,56 234,56 234,104 175,138 116,104" fill="#0b1120" stroke="#38bdf8" strokeWidth="1.6" />
            <polygon points="118,62 232,62 232,103 175,135 118,103" fill="url(#filtThickGrad)" />
            <polygon points="134,114 216,114 175,136" fill="#d97706" fillOpacity="0.65" />
            <line x1="175" y1="54" x2="175" y2="132" stroke="#cbd5e1" strokeWidth="1.3" />
            <text x="175" y="79" fill="#bae6fd" fontSize="8.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              EP-080 ÉPAISSISSEUR
            </text>
            <text x="175" y="96" fill="#ffffff" fontSize="8.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              58% S Sousverse
            </text>

            {/* Underflow Thickener -> FP-081 Filter Press */}
            <AnimatedFlowPath
              d="M 175 138 L 175 154 L 304 154 L 304 98 L 328 98"
              stroke="#f59e0b"
              casingColor="#78350f"
              strokeWidth={2.8}
              dashArray="10 6"
              dashCycle={16}
              duration={slurryDur}
              active={filtActive}
              markerEnd="url(#filtArrowAmber)"
            />
            <text x="242" y="149" fill="#fcd34d" fontSize="7.4" textAnchor="middle" fontFamily="monospace">
              Pulpe épaissie
            </text>

            {/* FP-081 Automatic Membrane Filter Press */}
            <rect x="332" y="54" width="174" height="92" rx="4" fill="#0b1120" stroke="#f59e0b" strokeWidth="1.7" />
            <rect x="342" y="66" width="16" height="62" rx="2" fill="#334155" stroke="#94a3b8" strokeWidth="1" />
            <rect x="480" y="66" width="16" height="62" rx="2" fill="#334155" stroke="#94a3b8" strokeWidth="1" />
            {[0, 1, 2, 3, 4, 5, 6].map(i => (
              <g key={i}>
                <rect x={364 + i * 16} y="68" width="10" height="58" rx="1" fill="#1e293b" stroke="#64748b" strokeWidth="1" />
                {filt.filtrationEnabled && (
                  <rect x={366 + i * 16} y="72" width="6" height="50" rx="1" fill="url(#filtCakeGrad)" />
                )}
              </g>
            ))}
            <text x="419" y="46" fill="#fcd34d" fontSize="9" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              FP-081 FILTRE PRESSE ({filt.filterPressureBar.toFixed(1)} bar)
            </text>
            <text x="419" y="160" fill="#fde68a" fontSize="8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              {isFr ? 'Gâteau' : 'Cake'}: {filt.cakeSolidsPct.toFixed(1)}% S · H₂O {filt.cakeMoisturePct.toFixed(1)}%
            </text>

            {/* Filtrate Return Header (EP-080 + FP-081 -> U-050 / BP-EAU) */}
            <AnimatedFlowPath
              d="M 175 56 L 175 26 L 300 26"
              stroke="#38bdf8"
              casingColor="#0c4a6e"
              strokeWidth={1.9}
              dashArray="7 4"
              dashCycle={11}
              duration={liquidDur}
              active={filtActive}
            />
            <AnimatedFlowPath
              d="M 419 54 L 419 26 L 300 26"
              stroke="#38bdf8"
              casingColor="#0c4a6e"
              strokeWidth={1.9}
              dashArray="7 4"
              dashCycle={11}
              duration={liquidDur}
              active={filtActive}
            />
            <AnimatedFlowPath
              d="M 300 26 L 300 18 L 106 18"
              stroke="#38bdf8"
              casingColor="#0c4a6e"
              strokeWidth={2.4}
              dashArray="9 5"
              dashCycle={14}
              duration={liquidDur}
              active={filtActive}
              markerEnd="url(#filtArrowCyan)"
            />
            <rect x="130" y="10" width="218" height="16" rx="2" fill="#082f49" stroke="#0284c7" strokeWidth="0.9" />
            <text x="239" y="21" fill="#7dd3fc" fontSize="7.4" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              Filtrat → Recyclage Eau U-050 ({filt.filtrateRecoveredM3h.toFixed(0)} m³/h · {filt.filtrateRecoveryPct.toFixed(0)}%)
            </text>

            {/* Repulping & Conveyor Splitter -> U-100 Leach & U-300F */}
            <AnimatedFlowPath
              d="M 506 84 L 584 84"
              stroke="#f59e0b"
              casingColor="#78350f"
              strokeWidth={3}
              dashArray="10 6"
              dashCycle={16}
              duration={slurryDur}
              active={isFlowActive}
              markerEnd="url(#filtArrowAmber)"
            />
            <rect x="588" y="56" width="154" height="52" rx="4" fill="#0f172a" stroke="#f59e0b" strokeWidth="1.5" />
            <text x="665" y="75" fill="#fcd34d" fontSize="8.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              → U-100 LIXIVIATION
            </text>
            <text x="665" y="92" fill="#fef3c7" fontSize="8.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              {filt.cakeToLeachTph.toFixed(0)} t/h ({flot.concentrateGradeCuPct.toFixed(2)}% Cu)
            </text>

            <AnimatedFlowPath
              d="M 506 126 L 542 126 L 542 152 L 584 152"
              stroke="#2dd4bf"
              casingColor="#134e4a"
              strokeWidth={2.4}
              dashArray="9 5"
              dashCycle={14}
              duration={slurryDur}
              active={isFlowActive}
              markerEnd="url(#filtArrowTeal)"
            />
            <rect x="588" y="124" width="154" height="52" rx="4" fill="#0f172a" stroke="#2dd4bf" strokeWidth="1.5" />
            <text x="665" y="143" fill="#5eead4" fontSize="8.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              → U-300F FLOTATION-SX
            </text>
            <text x="665" y="160" fill="#ccfbf1" fontSize="8.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              {filt.cakeToFlotSxTph.toFixed(1)} t/h ({isFr ? 'Finissage' : 'Cleaner'})
            </text>
          </svg>
        </div>

        {/* Interactive Controls */}
        <div className="xl:col-span-5 space-y-3">
          <div className="space-y-3 bg-slate-950 p-3.5 rounded-lg border border-slate-800 font-mono text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-400">{isFr ? 'Pression Filtre (bar)' : 'Filter Pressure (bar)'}</span>
                  <span className="text-sky-300 font-bold tabular-nums">{filt.filterPressureBar.toFixed(1)} bar</span>
                </div>
                <input
                  type="range"
                  min="4.0"
                  max="12.0"
                  step="0.5"
                  value={filt.filterPressureBar}
                  onChange={e => updateFullPlant({ filtration: { filterPressureBar: parseFloat(e.target.value) } })}
                  className="w-full accent-sky-400 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-400">{isFr ? 'Humidité Gâteau (%)' : 'Cake Moisture (%)'}</span>
                  <span className="text-amber-300 font-bold tabular-nums">{filt.cakeMoisturePct.toFixed(1)}%</span>
                </div>
                <input
                  type="range"
                  min="8.0"
                  max="24.0"
                  step="0.5"
                  value={filt.cakeMoisturePct}
                  onChange={e =>
                    updateFullPlant({
                      filtration: { controlMode: 'MANUAL', cakeMoisturePct: parseFloat(e.target.value) },
                    })
                  }
                  className="w-full accent-amber-400 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-400">{isFr ? 'Densité Épaiss. (%S)' : 'Thickener Feed (%S)'}</span>
                  <span className="text-teal-300 font-bold tabular-nums">{filt.feedSolidsPct.toFixed(0)}%</span>
                </div>
                <input
                  type="range"
                  min="18"
                  max="42"
                  step="1"
                  value={filt.feedSolidsPct}
                  onChange={e => updateFullPlant({ filtration: { feedSolidsPct: parseFloat(e.target.value) } })}
                  className="w-full accent-teal-400 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-400">{isFr ? 'Lavage Toiles (m³/h)' : 'Cloth Wash (m³/h)'}</span>
                  <span className="text-cyan-300 font-bold tabular-nums">{filt.clothWashM3h.toFixed(0)} m³/h</span>
                </div>
                <input
                  type="range"
                  min="4"
                  max="25"
                  step="1"
                  value={filt.clothWashM3h}
                  onChange={e => updateFullPlant({ filtration: { clothWashM3h: parseFloat(e.target.value) } })}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 font-mono text-xs tabular-nums">
            <div className="p-2.5 rounded bg-slate-950 border border-slate-800">
              <span className="text-slate-400 flex items-center gap-1">
                <Droplets className="w-3.5 h-3.5 text-sky-400" />
                <span>{isFr ? 'Filtrat Récupéré' : 'Filtrate Recovered'}</span>
              </span>
              <span className="text-base font-bold text-sky-300 block mt-0.5">
                {filt.filtrateRecoveredM3h.toFixed(0)} m³/h ({filt.filtrateRecoveryPct.toFixed(1)}%)
              </span>
              <span className="text-[11px] text-slate-400 block">
                {filt.filtrationPowerMw.toFixed(2)} MW · {isFr ? 'Évite dilution PLS' : 'Prevents PLS dilution'}
              </span>
            </div>

            <div className="p-2.5 rounded bg-slate-950 border border-slate-800 flex flex-col justify-between">
              <div>
                <span className="text-slate-400 block">{isFr ? 'Gâteau Filtré Sortie' : 'Dewatered Cake Output'}</span>
                <span className="text-base font-bold text-amber-300">
                  {filt.cakeToLeachTph.toFixed(0)} + {filt.cakeToFlotSxTph.toFixed(1)} t/h
                </span>
              </div>
              <button
                type="button"
                onClick={() => focusDockSection('leaching')}
                className="mt-1 inline-flex items-center gap-1 text-[11px] text-amber-300 hover:text-amber-200 whitespace-nowrap"
              >
                <span>{isFr ? 'Vers Lixiviation U-100' : 'Proceed to U-100 Leach'}</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
