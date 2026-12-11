import React from 'react';
import { useSimulation } from '../../context/SimulationContext';
import { createDefaultFullPlantState } from '../../simulation/defaultState';
import { Flame, Filter, Power } from 'lucide-react';
import { AnimatedFlowPath } from '../pfd/AnimatedFlowPath';

export const CobaltFiltrationDryingSection: React.FC = () => {
  const { state, language, updateFullPlant } = useSimulation();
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
                U-520 · {isFr ? 'FILTRATION & SÉCHAGE Co(OH)₂' : 'Co(OH)₂ FILTRATION & DRYING'}
              </h3>
              <span className="text-xs text-slate-400">·</span>
              <span className="text-xs font-bold text-indigo-300 tabular-nums">
                {coFilt.driedCakeProductionTpd.toFixed(1)} t/j @ {coFilt.driedCakeMoisturePct.toFixed(1)}% H₂O
              </span>
            </div>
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
        <div className="xl:col-span-8 bg-[#070B14] border border-slate-800 rounded-lg p-3 overflow-hidden">
          <svg viewBox="0 0 760 232" preserveAspectRatio="xMidYMid meet" className="w-full h-auto max-h-[300px] select-none">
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
              d="M 192 206 L 348 206"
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
              d="M 178 58 L 178 30 L 194 30 L 194 206"
              stroke="#22d3ee"
              strokeWidth={1.6}
              dashArray="6 4"
              dashCycle={10}
              duration={liquidDur}
              active={filtActive}
            />
            <AnimatedFlowPath
              d="M 292 144 L 292 206"
              stroke="#22d3ee"
              strokeWidth={1.6}
              dashArray="6 4"
              dashCycle={10}
              duration={liquidDur}
              active={filtActive}
            />
            <text x="276" y="196" fill="#67e8f9" fontSize="7.6" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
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

            {/* DR-520 Rotary / Flash Dryer with Riding Tyres & Burner */}
            <rect
              x="416"
              y="64"
              width="162"
              height="68"
              rx="6"
              fill="url(#coFiltSteel)"
              stroke={coFilt.dryerRunning ? '#f59e0b' : '#475569'}
              strokeWidth="1.7"
            />
            {coFilt.dryerRunning && (
              <rect x="420" y="68" width="154" height="60" rx="4" fill="url(#coDryerHeat)" />
            )}
            {/* Riding Tyres & Roller Piers */}
            <rect x="444" y="60" width="7" height="76" rx="1.5" fill="#334155" stroke="#94a3b8" strokeWidth="1" />
            <rect x="543" y="60" width="7" height="76" rx="1.5" fill="#334155" stroke="#94a3b8" strokeWidth="1" />
            <rect x="438" y="136" width="18" height="6" rx="1" fill="#1e293b" stroke="#64748b" strokeWidth="1" />
            <rect x="537" y="136" width="18" height="6" rx="1" fill="#1e293b" stroke="#64748b" strokeWidth="1" />
            {/* Internal rotating flights */}
            {[0, 1, 2, 3].map(f => (
              <line
                key={f}
                x1={458 + f * 22}
                y1="74"
                x2={466 + f * 22}
                y2="122"
                stroke={coFilt.dryerRunning ? '#fbbf24' : '#475569'}
                strokeWidth="1.2"
                strokeDasharray="4 3"
              />
            ))}
            {coFilt.dryerRunning && (
              <polygon points="418,98 438,87 438,109" fill="#f97316" fillOpacity="0.65" />
            )}
            <text x="497" y="51" fill="#fcd34d" fontSize="8.8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              DR-520 SÉCHEUR ({coFilt.dryerTemperatureC.toFixed(0)} °C)
            </text>
            <rect x="454" y="81" width="86" height="34" rx="3" fill="#0b1120" fillOpacity="0.78" />
            <text x="497" y="95" fill="#ffffff" fontSize="9.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              {coFilt.dryerThermalPowerMw.toFixed(2)} MWth
            </text>
            <text x="497" y="110" fill="#fde68a" fontSize="7.6" textAnchor="middle" fontFamily="monospace">
              {coFilt.dryerSteamConsumptionKgH.toFixed(0)} kg/h vap.
            </text>

            {/* Evaporated Vapor Stack */}
            <AnimatedFlowPath
              d="M 497 64 L 497 22"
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
            <rect x="624" y="54" width="124" height="96" rx="4" fill="url(#coFiltSteel)" stroke="#818cf8" strokeWidth="1.7" />
            <rect x="624" y="54" width="124" height="5" fill="#6366f1" />
            {/* Mini FIBC bag silhouette */}
            <g transform="translate(634, 68)" opacity="0.85">
              <path d="M 3 5 Q 3 1 6 1 Q 9 1 9 5 M 15 5 Q 15 1 18 1 Q 21 1 21 5" fill="none" stroke="#c7d2fe" strokeWidth="1.2" />
              <rect x="2" y="5" width="20" height="22" rx="3" fill="#4f46e5" stroke="#a5b4fc" strokeWidth="1" />
            </g>
            <text x="698" y="76" fill="#c7d2fe" fontSize="8.2" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              BG-520 · FIBC
            </text>
            <text x="686" y="106" fill="#ffffff" fontSize="11.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              {coFilt.driedCakeProductionTpd.toFixed(1)} t/j
            </text>
            <text x="686" y="121" fill="#a5b4fc" fontSize="7.8" textAnchor="middle" fontFamily="monospace">
              H₂O {coFilt.driedCakeMoisturePct.toFixed(1)}% · {coFilt.cobaltBaggedGradePct.toFixed(1)}% Co
            </text>
            <text x="686" y="137" fill="#34d399" fontSize="7.4" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              {coFilt.baggingRateBagsPerHour.toFixed(1)} sacs/h ({cobalt.coMetalProductionTpd.toFixed(1)} t/j Co)
            </text>

            {/* Dry basis footnote inside SVG */}
            <text x="497" y="159" fill="#94a3b8" fontSize="7.6" textAnchor="middle" fontFamily="monospace">
              {isFr ? 'Base sèche' : 'Dry basis'}: {coFilt.dryBasisCakeTpd.toFixed(1)} t/j Co(OH)₂ ({coFilt.driedCakeSolidsPct.toFixed(1)}% {isFr ? 'solides' : 'solids'})
            </text>
          </svg>
        </div>

        {/* Compact Interactive Controls */}
        <div className="xl:col-span-4 space-y-2.5">
          <div className="space-y-3 bg-slate-950 p-3 rounded-lg border border-slate-800 font-mono text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-2.5">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-400">FP-520</span>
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
                  <span className="text-slate-400">{isFr ? 'Lavage' : 'Wash'}</span>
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
                  <span className="text-slate-400">DR-520</span>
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
                  <span className="text-slate-400">H₂O</span>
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
        </div>
      </div>
    </section>
  );
};
