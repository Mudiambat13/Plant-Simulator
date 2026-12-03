import React from 'react';
import { useSimulation } from '../../context/SimulationContext';
import { createDefaultFullPlantState } from '../../simulation/defaultState';
import { Flame, Filter, Power, Droplets, PackageCheck } from 'lucide-react';
import { AnimatedFlowPath } from '../pfd/AnimatedFlowPath';

export const CobaltFiltrationDryingSection: React.FC = () => {
  const { state, language, updateFullPlant, focusDockSection } = useSimulation();
  const isFr = language === 'fr';
  const defaults = createDefaultFullPlantState();
  const coFilt = state.fullPlant.cobaltFiltration ?? defaults.cobaltFiltration!;
  const cobalt = state.fullPlant.cobalt;
  const simSpeed = Math.max(0.5, Math.min(3, state.speedMultiplier || 1));
  const isFlowActive = state.isRunning;
  const filtActive = isFlowActive && coFilt.filtrationEnabled;
  const dryerActive = isFlowActive && coFilt.dryerRunning;
  const slurryDur = 1.25 / simSpeed;
  const liquidDur = 1.0 / simSpeed;

  const moistureSpecOk = coFilt.driedCakeMoisturePct <= 15.0;

  return (
    <section
      aria-label="Cobalt Filtration, Cake Washing and Drying U-520"
      className="bg-slate-900 border border-slate-800 rounded-lg p-4 space-y-4 text-slate-100"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-300 shrink-0">
            <Filter className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 font-mono flex-wrap">
              <h3 className="text-sm font-bold text-slate-100">
                {isFr
                  ? 'U-520 · FILTRATION, LAVAGE & SÉCHAGE COBALT Co(OH)₂'
                  : 'U-520 · COBALT Co(OH)₂ FILTRATION, WASHING & DRYING'}
              </h3>
              <span className="text-xs text-slate-400">·</span>
              <span className="text-xs font-bold text-indigo-300 tabular-nums">
                {coFilt.driedCakeProductionTpd.toFixed(1)} t/j {isFr ? 'emballés' : 'packed'} @ {coFilt.driedCakeMoisturePct.toFixed(1)}% H₂O
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {isFr
                ? `Alimentation pulpe Co(OH)₂ depuis U-500 (${coFilt.feedSolidsTph.toFixed(2)} t/h sec) · Épaississeur EP-520 → Filtre-Presse FP-520 → Sécheur DR-520 → Ensachage BG-520`
                : `Co(OH)₂ slurry feed from U-500 (${coFilt.feedSolidsTph.toFixed(2)} t/h dry) · Thickener EP-520 → Filter Press FP-520 → Dryer DR-520 → Bagging BG-520`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap font-mono text-xs">
          <button
            type="button"
            onClick={() =>
              updateFullPlant({
                cobaltFiltration: { filtrationEnabled: !coFilt.filtrationEnabled },
              })
            }
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-semibold border transition-colors whitespace-nowrap shrink-0 ${
              coFilt.filtrationEnabled
                ? 'bg-emerald-600/20 text-emerald-300 border-emerald-500/40 hover:bg-amber-600/20 hover:text-amber-300'
                : 'bg-amber-600/20 text-amber-300 border-amber-500/40 hover:bg-emerald-600/20 hover:text-emerald-300'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span>
              {coFilt.filtrationEnabled
                ? isFr ? 'Filtre FP-520 ON' : 'Filter FP-520 ON'
                : isFr ? 'Filtre BYPASS' : 'Filter BYPASS'}
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              updateFullPlant({
                cobaltFiltration: { dryerRunning: !coFilt.dryerRunning },
              })
            }
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-semibold border transition-colors whitespace-nowrap shrink-0 ${
              coFilt.dryerRunning
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-rose-500/20 hover:text-rose-300'
                : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-amber-500/20 hover:text-amber-300'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>
              {coFilt.dryerRunning
                ? isFr ? 'Sécheur DR-520 ON' : 'Dryer DR-520 ON'
                : isFr ? 'Sécheur OFF' : 'Dryer OFF'}
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              updateFullPlant({
                cobaltFiltration: { controlMode: coFilt.controlMode === 'AUTO' ? 'MANUAL' : 'AUTO' },
              })
            }
            className={`px-3 py-1.5 rounded font-bold border transition-colors whitespace-nowrap shrink-0 ${
              coFilt.controlMode === 'AUTO'
                ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40'
                : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
            }`}
          >
            {coFilt.controlMode}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* CAD SVG Schematic */}
        <div className="xl:col-span-7 bg-[#070B14] border border-slate-800 rounded-lg p-3 overflow-x-auto">
          <svg viewBox="0 0 760 232" className="w-full min-w-[600px] h-[222px] select-none">
            <defs>
              <pattern id="coFiltGrid" width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1e293b" strokeWidth="0.45" strokeOpacity="0.45" />
              </pattern>
              <linearGradient id="coFiltSteel" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1e293b" />
                <stop offset="100%" stopColor="#0b1120" />
              </linearGradient>
              <linearGradient id="coFiltCake" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#a5b4fc" stopOpacity="0.72" />
                <stop offset="100%" stopColor="#4338ca" stopOpacity="0.90" />
              </linearGradient>
              <linearGradient id="coDryerHeat" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.42" />
                <stop offset="50%" stopColor="#ea580c" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#818cf8" stopOpacity="0.32" />
              </linearGradient>
              <marker id="coFiltArrowIndigo" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                <path d="M 0 1 L 8 5 L 0 9 z" fill="#818cf8" />
              </marker>
              <marker id="coFiltArrowCyan" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                <path d="M 0 1 L 8 5 L 0 9 z" fill="#22d3ee" />
              </marker>
              <marker id="coFiltArrowAmber" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                <path d="M 0 1 L 8 5 L 0 9 z" fill="#f59e0b" />
              </marker>
            </defs>

            <rect x="2" y="2" width="756" height="228" rx="4" fill="#070B14" stroke="#1e293b" strokeWidth="1" />
            <rect x="4" y="4" width="752" height="224" fill="url(#coFiltGrid)" />

            {/* Feed Slurry from U-500 TK-503/504 */}
            <AnimatedFlowPath
              d="M 12 96 L 84 96"
              stroke="#818cf8"
              casingColor="#312e81"
              strokeWidth={3}
              dashArray="10 6"
              dashCycle={16}
              duration={slurryDur}
              active={isFlowActive}
              markerEnd="url(#coFiltArrowIndigo)"
            />
            <text x="48" y="74" fill="#a5b4fc" fontSize="8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              DEPUIS U-500
            </text>
            <text x="48" y="87" fill="#e0e7ff" fontSize="8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              {coFilt.feedSlurryM3h.toFixed(1)} m³/h
            </text>
            <text x="48" y="113" fill="#94a3b8" fontSize="7.5" textAnchor="middle" fontFamily="monospace">
              {coFilt.feedSolidsTph.toFixed(2)} t/h sec
            </text>

            {/* EP-520 Cobalt Hydroxide Thickener */}
            <line x1="88" y1="56" x2="188" y2="56" stroke="#64748b" strokeWidth="2" />
            <rect x="131" y="47" width="14" height="9" rx="1" fill="#334155" stroke="#818cf8" strokeWidth="1" />
            <polygon points="92,58 184,58 184,104 138,136 92,104" fill="#0b1120" stroke="#818cf8" strokeWidth="1.5" />
            <polygon points="94,65 182,65 182,103 138,133 94,103" fill="#4f46e5" fillOpacity="0.28" />
            <polygon points="106,112 170,112 138,134" fill="#6366f1" fillOpacity="0.72" />
            <line x1="138" y1="56" x2="138" y2="128" stroke="#cbd5e1" strokeWidth="1.2" />
            <text x="138" y="79" fill="#c7d2fe" fontSize="8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              EP-520
            </text>
            <text x="138" y="96" fill="#ffffff" fontSize="8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              {coFilt.thickenerUnderflowPct.toFixed(0)}% S
            </text>

            {/* Thickener Underflow -> FP-520 */}
            <AnimatedFlowPath
              d="M 138 136 L 138 152 L 204 152 L 204 98 L 222 98"
              stroke="#818cf8"
              casingColor="#312e81"
              strokeWidth={2.5}
              dashArray="8 5"
              dashCycle={13}
              duration={slurryDur}
              active={filtActive}
              markerEnd="url(#coFiltArrowIndigo)"
            />

            {/* FP-520 Membrane Filter Press + Cake Wash */}
            <rect x="224" y="56" width="136" height="88" rx="4" fill="url(#coFiltSteel)" stroke="#818cf8" strokeWidth="1.6" />
            <rect x="231" y="68" width="12" height="58" rx="1.5" fill="#334155" stroke="#94a3b8" strokeWidth="1" />
            <rect x="341" y="68" width="12" height="58" rx="1.5" fill="#334155" stroke="#94a3b8" strokeWidth="1" />
            {[0, 1, 2, 3, 4].map(i => (
              <g key={i}>
                <rect x={249 + i * 18} y="70" width="9" height="54" rx="1" fill="#1e293b" stroke="#64748b" strokeWidth="0.9" />
                {coFilt.filtrationEnabled && (
                  <rect x={251 + i * 18} y="73" width="5" height="48" rx="0.8" fill="url(#coFiltCake)" />
                )}
              </g>
            ))}
            <text x="292" y="48" fill="#c7d2fe" fontSize="8.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              FP-520 FILTRE &amp; LAVAGE ({coFilt.filterPressureBar.toFixed(1)} bar)
            </text>
            <text x="292" y="159" fill="#a5b4fc" fontSize="7.8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              {isFr ? 'Gâteau humide' : 'Wet cake'}: {coFilt.washedCakeMoisturePct.toFixed(1)}% H₂O
            </text>

            {/* Cake Wash Water Header */}
            <AnimatedFlowPath
              d="M 292 24 L 292 56"
              stroke="#22d3ee"
              strokeWidth={1.8}
              dashArray="5 3"
              dashCycle={8}
              duration={liquidDur}
              active={filtActive}
              markerEnd="url(#coFiltArrowCyan)"
            />
            <text x="292" y="18" fill="#67e8f9" fontSize="7.3" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              Eau lavage: {coFilt.cakeWashWaterM3h.toFixed(1)} m³/h ({coFilt.cakeWashWaterRatio.toFixed(1)} m³/t)
            </text>

            {/* Filtrate Return to U-700 WTP / U-500 */}
            <AnimatedFlowPath
              d="M 138 176 L 138 206 L 348 206"
              stroke="#22d3ee"
              casingColor="#083344"
              strokeWidth={2}
              dashArray="8 4"
              dashCycle={12}
              duration={liquidDur}
              active={filtActive}
              markerEnd="url(#coFiltArrowCyan)"
            />
            <AnimatedFlowPath
              d="M 138 58 L 138 30 L 42 30 L 42 206 L 138 206"
              stroke="#22d3ee"
              strokeWidth={1.5}
              dashArray="6 4"
              dashCycle={10}
              duration={liquidDur}
              active={filtActive}
            />
            <AnimatedFlowPath
              d="M 292 144 L 292 206"
              stroke="#22d3ee"
              strokeWidth={1.5}
              dashArray="6 4"
              dashCycle={10}
              duration={liquidDur}
              active={filtActive}
            />
            <text x="234" y="198" fill="#67e8f9" fontSize="7.6" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              Filtrat → U-700 WTP: {coFilt.filtrateRecoveredM3h.toFixed(1)} m³/h
            </text>

            {/* Wet Cake Conveyor FP-520 -> DR-520 Dryer */}
            <AnimatedFlowPath
              d="M 360 98 L 414 98"
              stroke="#818cf8"
              casingColor="#312e81"
              strokeWidth={2.8}
              dashArray="7 4"
              dashCycle={11}
              duration={slurryDur}
              active={isFlowActive}
              markerEnd="url(#coFiltArrowIndigo)"
            />

            {/* DR-520 Rotary / Flash Dryer */}
            <rect
              x="416"
              y="62"
              width="162"
              height="74"
              rx="6"
              fill="url(#coFiltSteel)"
              stroke={coFilt.dryerRunning ? '#f59e0b' : '#475569'}
              strokeWidth="1.7"
            />
            {coFilt.dryerRunning && (
              <rect x="420" y="66" width="154" height="66" rx="4" fill="url(#coDryerHeat)" />
            )}
            {/* Internal rotating flights */}
            {[0, 1, 2, 3, 4].map(f => (
              <line
                key={f}
                x1={436 + f * 28}
                y1="74"
                x2={446 + f * 28}
                y2="124"
                stroke={coFilt.dryerRunning ? '#fbbf24' : '#475569'}
                strokeWidth="1.2"
                strokeDasharray="4 3"
              />
            ))}
            <text x="497" y="52" fill="#fcd34d" fontSize="8.8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              DR-520 SÉCHEUR ({coFilt.dryerTemperatureC.toFixed(0)} °C)
            </text>
            <text x="497" y="95" fill="#ffffff" fontSize="9.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              {coFilt.dryerThermalPowerMw.toFixed(2)} MWth
            </text>
            <text x="497" y="112" fill="#fde68a" fontSize="7.6" textAnchor="middle" fontFamily="monospace">
              {coFilt.dryerSteamConsumptionKgH.toFixed(0)} kg/h vap.
            </text>

            {/* Evaporated Vapor Stack */}
            <AnimatedFlowPath
              d="M 497 62 L 497 22"
              stroke="#fbbf24"
              strokeWidth={2}
              dashArray="4 3"
              dashCycle={7}
              duration={liquidDur * 0.8}
              active={dryerActive}
              markerEnd="url(#coFiltArrowAmber)"
            />
            <text x="510" y="25" fill="#fde68a" fontSize="7.5" fontWeight="bold" fontFamily="monospace">
              Buées H₂O: {coFilt.evaporatedWaterTph.toFixed(2)} t/h
            </text>

            {/* Dried Co(OH)2 Product -> BG-520 Bagging */}
            <AnimatedFlowPath
              d="M 578 98 L 622 98"
              stroke="#818cf8"
              casingColor="#312e81"
              strokeWidth={3}
              dashArray="8 4"
              dashCycle={12}
              duration={slurryDur}
              active={isFlowActive}
              markerEnd="url(#coFiltArrowIndigo)"
            />

            {/* BG-520 Bagging FIBC Jumbo Bags */}
            <rect x="624" y="56" width="124" height="92" rx="4" fill="url(#coFiltSteel)" stroke="#818cf8" strokeWidth="1.7" />
            <rect x="624" y="56" width="124" height="5" fill="#6366f1" />
            <text x="686" y="75" fill="#c7d2fe" fontSize="8.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              BG-520 · BIG-BAGS
            </text>
            <text x="686" y="96" fill="#ffffff" fontSize="11.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              {coFilt.driedCakeProductionTpd.toFixed(1)} t/j
            </text>
            <text x="686" y="112" fill="#a5b4fc" fontSize="8" textAnchor="middle" fontFamily="monospace">
              H₂O {coFilt.driedCakeMoisturePct.toFixed(1)}% · {coFilt.cobaltBaggedGradePct.toFixed(1)}% Co
            </text>
            <text x="686" y="128" fill="#34d399" fontSize="7.6" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              {coFilt.baggingRateBagsPerHour.toFixed(1)} sacs/h ({cobalt.coMetalProductionTpd.toFixed(1)} t/j Co)
            </text>

            {/* Dry basis footnote inside SVG */}
            <text x="497" y="159" fill="#94a3b8" fontSize="7.6" textAnchor="middle" fontFamily="monospace">
              {isFr ? 'Base sèche' : 'Dry basis'}: {coFilt.dryBasisCakeTpd.toFixed(1)} t/j Co(OH)₂ ({coFilt.driedCakeSolidsPct.toFixed(1)}% {isFr ? 'solides' : 'solids'})
            </text>
          </svg>
        </div>

        {/* Interactive Controls & KPI Readout */}
        <div className="xl:col-span-5 space-y-3">
          <div className="space-y-3 bg-slate-950 p-3.5 rounded-lg border border-slate-800 font-mono text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-400">{isFr ? 'Pression FP-520' : 'FP-520 Pressure'}</span>
                  <span className="text-indigo-300 font-bold tabular-nums">{coFilt.filterPressureBar.toFixed(1)} bar</span>
                </div>
                <input
                  type="range"
                  min="4.0"
                  max="12.0"
                  step="0.5"
                  value={coFilt.filterPressureBar}
                  onChange={e =>
                    updateFullPlant({ cobaltFiltration: { filterPressureBar: parseFloat(e.target.value) } })
                  }
                  className="w-full accent-indigo-400 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-400">{isFr ? 'Lavage Gâteau (m³/t)' : 'Cake Wash (m³/t)'}</span>
                  <span className="text-cyan-300 font-bold tabular-nums">{coFilt.cakeWashWaterRatio.toFixed(1)} m³/t</span>
                </div>
                <input
                  type="range"
                  min="0.4"
                  max="2.8"
                  step="0.1"
                  value={coFilt.cakeWashWaterRatio}
                  onChange={e =>
                    updateFullPlant({ cobaltFiltration: { cakeWashWaterRatio: parseFloat(e.target.value) } })
                  }
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-400">{isFr ? 'Temp. Sécheur DR-520' : 'Dryer Temp DR-520'}</span>
                  <span className="text-amber-300 font-bold tabular-nums">{coFilt.dryerTemperatureC.toFixed(0)} °C</span>
                </div>
                <input
                  type="range"
                  min="95"
                  max="185"
                  step="2"
                  value={coFilt.dryerTemperatureC}
                  onChange={e =>
                    updateFullPlant({ cobaltFiltration: { dryerTemperatureC: parseFloat(e.target.value) } })
                  }
                  className="w-full accent-amber-400 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-400">{isFr ? 'Cible Humidité (%)' : 'Target Moisture (%)'}</span>
                  <span className={`font-bold tabular-nums ${moistureSpecOk ? 'text-emerald-300' : 'text-amber-300'}`}>
                    {coFilt.targetDriedMoisturePct.toFixed(1)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="6.0"
                  max="25.0"
                  step="0.5"
                  value={coFilt.targetDriedMoisturePct}
                  onChange={e =>
                    updateFullPlant({
                      cobaltFiltration: {
                        targetDriedMoisturePct: parseFloat(e.target.value),
                        driedCakeMoisturePct: parseFloat(e.target.value),
                      },
                    })
                  }
                  className="w-full accent-emerald-400 cursor-pointer"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 font-mono text-xs tabular-nums">
            <div className="p-2.5 rounded bg-slate-950 border border-slate-800">
              <span className="text-slate-400 flex items-center gap-1">
                <PackageCheck className="w-3.5 h-3.5 text-indigo-400" />
                <span>{isFr ? 'Produit Emballé' : 'Bagged Output'}</span>
              </span>
              <span className="text-base font-bold text-indigo-300 block mt-0.5">
                {coFilt.driedCakeProductionTpd.toFixed(1)} t/j ({coFilt.baggingRateBagsPerHour.toFixed(1)} sacs/h)
              </span>
              <span className="text-[11px] text-slate-400 block">
                {coFilt.dryBasisCakeTpd.toFixed(1)} t/j sec · H₂O {coFilt.driedCakeMoisturePct.toFixed(1)}%
              </span>
            </div>

            <div className="p-2.5 rounded bg-slate-950 border border-slate-800">
              <span className="text-slate-400 flex items-center gap-1">
                <Droplets className="w-3.5 h-3.5 text-cyan-400" />
                <span>{isFr ? 'Évaporation & Filtrat' : 'Evap. & Filtrate'}</span>
              </span>
              <span className="text-base font-bold text-amber-300 block mt-0.5">
                {coFilt.evaporatedWaterTph.toFixed(2)} t/h H₂O ({coFilt.dryerThermalPowerMw.toFixed(1)} MWth)
              </span>
              <button
                type="button"
                onClick={() => focusDockSection('waterTreatment')}
                className="text-[11px] text-cyan-300 hover:underline block text-left"
              >
                {isFr ? 'Filtrat vers U-700' : 'Filtrate to U-700'}: {coFilt.filtrateRecoveredM3h.toFixed(1)} m³/h
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
