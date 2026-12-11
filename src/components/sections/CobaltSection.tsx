import React from 'react';
import { useSimulation } from '../../context/SimulationContext';
import { createDefaultFullPlantState } from '../../simulation/defaultState';
import { Sparkles } from 'lucide-react';
import { AnimatedFlowPath } from '../pfd/AnimatedFlowPath';

export const CobaltSection: React.FC = () => {
  const { state, language, updateFullPlant } = useSimulation();
  const isFr = language === 'fr';
  const cobalt = state.fullPlant.cobalt;
  const ironMn = state.fullPlant.ironMnRemoval ?? createDefaultFullPlantState().ironMnRemoval!;
  const coSx = state.fullPlant.sx.cobaltSx ?? createDefaultFullPlantState().sx.cobaltSx!;
  const chain = state.fullPlant.recoveryChain;
  const simSpeed = Math.max(0.5, Math.min(3, state.speedMultiplier || 1));
  const isFlowActive = state.isRunning;
  const liquidDur = 1.0 / simSpeed;

  return (
    <section
      aria-label="Cobalt Purification and Hydroxide Precipitation U-500"
      className="bg-slate-900 border border-slate-800 rounded-lg p-4 space-y-4 text-slate-100"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 font-mono">
              <h3 className="text-sm font-bold text-slate-100">
                {isFr
                  ? 'U-500 · PURIFICATION & PRÉCIPITATION COBALT Co(OH)₂'
                  : 'U-500 · COBALT PURIFICATION & Co(OH)₂ PRECIPITATION'}
              </h3>
              <span className="text-xs text-slate-400">·</span>
              <span className="text-xs font-bold text-indigo-300 tabular-nums">
                {cobalt.coMetalProductionTpd.toFixed(2)} t/j Co ({cobalt.coHydroxideCakeTpd.toFixed(1)} t/j cake)
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {isFr
                ? `Alimentée depuis Co-SX U-510 (${coSx.enabled ? `Cyanex 272 : ${coSx.stripLiquorCoGl.toFixed(1)} g/L Co` : `Direct U-450 Fe ${ironMn.outletFePpm.toFixed(0)} · Mn ${ironMn.outletMnPpm.toFixed(0)} ppm`}) · Bilan Co ${(chain?.coMassBalanceClosurePct ?? 100).toFixed(1)}%`
                : `Fed from Co-SX U-510 (${coSx.enabled ? `Cyanex 272: ${coSx.stripLiquorCoGl.toFixed(1)} g/L Co` : `Direct U-450 Fe ${ironMn.outletFePpm.toFixed(0)} · Mn ${ironMn.outletMnPpm.toFixed(0)} ppm`}) · Co balance ${(chain?.coMassBalanceClosurePct ?? 100).toFixed(1)}%`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-950 rounded border border-slate-800 font-mono text-xs">
          {(['MgO', 'Ca(OH)2'] as const).map(r => (
            <button
              key={r}
              type="button"
              onClick={() => updateFullPlant({ cobalt: { reagentType: r } })}
              className={`px-2.5 py-1 rounded font-bold transition-colors whitespace-nowrap shrink-0 ${
                cobalt.reagentType === r ? 'bg-indigo-500 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Visual Flowsheet */}
        <div className="xl:col-span-7 bg-[#070B14] border border-slate-800 rounded-lg p-3 overflow-hidden">
          <svg viewBox="0 0 760 230" preserveAspectRatio="xMidYMid meet" className="w-full h-auto max-h-[290px] select-none">
            <defs>
              <pattern id="coCadGrid" width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1e293b" strokeWidth="0.45" strokeOpacity="0.45" />
              </pattern>
              <linearGradient id="coSteelShell" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1e293b" />
                <stop offset="100%" stopColor="#0b1120" />
              </linearGradient>
              <linearGradient id="coSlurryAmber" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#92400e" stopOpacity="0.40" />
              </linearGradient>
              <linearGradient id="coSlurryIndigo" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#818cf8" stopOpacity="0.34" />
                <stop offset="100%" stopColor="#3730a3" stopOpacity="0.48" />
              </linearGradient>
              <marker id="coArrowIndigo" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                <path d="M 0 1 L 8 5 L 0 9 z" fill="#818cf8" />
              </marker>
              <marker id="coArrowCyan" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                <path d="M 0 1 L 8 5 L 0 9 z" fill="#22d3ee" />
              </marker>
            </defs>

            <rect x="2" y="2" width="756" height="226" rx="4" fill="#070B14" stroke="#1e293b" strokeWidth="1" />
            <rect x="4" y="4" width="752" height="222" fill="url(#coCadGrid)" />

            {/* Purified Cobalt Liquor Inflow (from U-510 Co-SX / U-450) */}
            <AnimatedFlowPath
              d="M 15 110 L 82 110"
              stroke="#818cf8"
              casingColor="#312e81"
              strokeWidth={3}
              dashArray="10 6"
              dashCycle={16}
              duration={liquidDur}
              active={isFlowActive}
              markerEnd="url(#coArrowIndigo)"
            />
            <text x="48" y="90" fill="#a5b4fc" fontSize="8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              {coSx.enabled ? 'U-510 Co-SX' : 'U-450 Fe/Mn'}
            </text>
            <text x="48" y="102" fill="#e0e7ff" fontSize="8" textAnchor="middle" fontFamily="monospace">
              {cobalt.bleedInflowM3h.toFixed(1)} m³/h
            </text>
            <text x="48" y="126" fill="#94a3b8" fontSize="7.5" textAnchor="middle" fontFamily="monospace">
              {cobalt.inflowCoGl.toFixed(1)} g/L Co
            </text>

            {/* Stage 510: Impurity Removal Stirred Reactors (TK-501 / TK-502) */}
            {[0, 1].map(idx => {
              const tx = 86 + idx * 96;
              return (
                <g key={idx}>
                  <rect x={tx} y="66" width="76" height="84" rx="3" fill="url(#coSteelShell)" stroke="#f59e0b" strokeWidth="1.6" />
                  <rect x={tx + 2} y="92" width="72" height="56" fill="url(#coSlurryAmber)" />
                  <rect x={tx + 31} y="50" width="14" height="9" rx="1" fill="#334155" stroke="#10b981" strokeWidth="1" />
                  <line x1={tx + 38} y1="59" x2={tx + 38} y2="138" stroke="#94a3b8" strokeWidth="1.8" />
                  <line x1={tx + 22} y1="134" x2={tx + 54} y2="134" stroke="#fbbf24" strokeWidth="2.2" />
                  <text x={tx + 38} y="82" fill="#fcd34d" fontSize="8.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                    TK-50{idx + 1}
                  </text>
                  <text x={tx + 38} y="108" fill="#ffffff" fontSize="8.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                    pH {cobalt.impurityRemovalPh.toFixed(2)}
                  </text>
                  <text x={tx + 38} y="123" fill="#cbd5e1" fontSize="7.5" textAnchor="middle" fontFamily="monospace">
                    {idx === 0 ? 'Fe/Al Rem.' : 'De-Cu'}
                  </text>
                  <AnimatedFlowPath
                    d={`M ${tx + 76} 108 L ${tx + 96} 108`}
                    stroke="#818cf8"
                    casingColor="#312e81"
                    strokeWidth={2.4}
                    dashArray="6 4"
                    dashCycle={10}
                    duration={liquidDur}
                    active={isFlowActive}
                    markerEnd="url(#coArrowIndigo)"
                  />
                </g>
              );
            })}

            {/* Stage 520: Co(OH)2 Precipitation Tanks (TK-503 / TK-504) */}
            {[0, 1].map(idx => {
              const tx = 278 + idx * 96;
              return (
                <g key={idx}>
                  <rect x={tx} y="66" width="76" height="84" rx="3" fill="url(#coSteelShell)" stroke="#818cf8" strokeWidth="1.8" />
                  <rect x={tx + 2} y="88" width="72" height="60" fill="url(#coSlurryIndigo)" />
                  <rect x={tx + 31} y="50" width="14" height="9" rx="1" fill="#334155" stroke="#10b981" strokeWidth="1" />
                  <line x1={tx + 38} y1="59" x2={tx + 38} y2="138" stroke="#94a3b8" strokeWidth="1.8" />
                  <line x1={tx + 22} y1="134" x2={tx + 54} y2="134" stroke="#a5b4fc" strokeWidth="2.2" />
                  <AnimatedFlowPath
                    d={`M ${tx + 58} 40 L ${tx + 58} 68`}
                    stroke="#22d3ee"
                    strokeWidth={1.6}
                    dashArray="4 3"
                    dashCycle={7}
                    duration={liquidDur * 0.85}
                    active={isFlowActive}
                  />
                  <text x={tx + 38} y="82" fill="#c7d2fe" fontSize="8.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                    TK-50{idx + 3}
                  </text>
                  <text x={tx + 38} y="108" fill="#ffffff" fontSize="8.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                    pH {cobalt.coPrecipitationPh.toFixed(2)}
                  </text>
                  <text x={tx + 38} y="123" fill="#a5b4fc" fontSize="7.5" textAnchor="middle" fontFamily="monospace">
                    {cobalt.reagentType}
                  </text>
                  <AnimatedFlowPath
                    d={`M ${tx + 76} 108 L ${tx + 96} 108`}
                    stroke="#818cf8"
                    casingColor="#312e81"
                    strokeWidth={2.4}
                    dashArray="6 4"
                    dashCycle={10}
                    duration={liquidDur}
                    active={isFlowActive}
                    markerEnd="url(#coArrowIndigo)"
                  />
                </g>
              );
            })}

            {/* Overhead Reagent Header */}
            <AnimatedFlowPath
              d="M 336 40 L 432 40"
              stroke="#22d3ee"
              casingColor="#0e7490"
              strokeWidth={2}
              dashArray="8 4"
              dashCycle={12}
              duration={liquidDur}
              active={isFlowActive}
            />
            <text x="384" y="32" fill="#67e8f9" fontSize="8.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              {cobalt.reagentType}: {cobalt.reagentConsumptionKgH.toFixed(0)} kg/h
            </text>

            {/* Clarifier + Filter Press FP-501 with Hydraulic Tie-Bars */}
            <rect x="472" y="66" width="122" height="84" rx="3" fill="url(#coSteelShell)" stroke="#6366f1" strokeWidth="1.8" />
            <line x1="478" y1="86" x2="588" y2="86" stroke="#475569" strokeWidth="2" />
            <line x1="478" y1="132" x2="588" y2="132" stroke="#475569" strokeWidth="2" />
            {[0, 1, 2, 3, 4].map(plate => (
              <rect
                key={plate}
                x={488 + plate * 18}
                y="88"
                width="10"
                height="42"
                rx="1"
                fill="url(#coSlurryIndigo)"
                stroke="#818cf8"
                strokeWidth="1"
              />
            ))}
            <text x="533" y="80" fill="#c7d2fe" fontSize="9" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              FILTRE PRESSE FP-501
            </text>
            <text x="533" y="144" fill="#94a3b8" fontSize="7.5" textAnchor="middle" fontFamily="monospace">
              Rdt {cobalt.coPrecipitationYieldPct.toFixed(1)}% · H₂O {cobalt.cobaltCakeMoisturePct.toFixed(0)}%
            </text>

            {/* Cake Output -> Co(OH)2 */}
            <AnimatedFlowPath
              d="M 594 108 L 626 108"
              stroke="#818cf8"
              casingColor="#312e81"
              strokeWidth={3}
              dashArray="8 5"
              dashCycle={13}
              duration={liquidDur * 1.15}
              active={isFlowActive}
              markerEnd="url(#coArrowIndigo)"
            />
            <rect x="628" y="66" width="118" height="84" rx="4" fill="url(#coSteelShell)" stroke="#818cf8" strokeWidth="1.8" />
            <rect x="628" y="66" width="118" height="5" fill="#6366f1" />
            <text x="687" y="86" fill="#a5b4fc" fontSize="9" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              CAKE Co(OH)₂
            </text>
            <text x="687" y="106" fill="#ffffff" fontSize="12" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              {cobalt.coMetalProductionTpd.toFixed(2)} t/j Co
            </text>
            <text x="687" y="123" fill="#c7d2fe" fontSize="8.5" textAnchor="middle" fontFamily="monospace">
              {cobalt.coHydroxideCakeTpd.toFixed(1)} t/j @ {cobalt.cobaltCakeCoPct.toFixed(1)}%
            </text>

            {/* Barren Liquor Effluent */}
            <AnimatedFlowPath
              d="M 533 150 L 533 196 L 626 196"
              stroke="#22d3ee"
              casingColor="#0e7490"
              strokeWidth={2.2}
              dashArray="9 5"
              dashCycle={14}
              duration={liquidDur}
              active={isFlowActive}
              markerEnd="url(#coArrowCyan)"
            />
            <text x="682" y="199" fill="#67e8f9" fontSize="8" textAnchor="middle" fontFamily="monospace">
              Barren: {cobalt.barrenCoPpm.toFixed(1)} ppm Co
            </text>
          </svg>
        </div>

        {/* Interactive Controls + Output Cards */}
        <div className="xl:col-span-5 space-y-3">
          <div className="space-y-3 bg-slate-950 p-3.5 rounded-lg border border-slate-800 font-mono text-xs">
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-400">{isFr ? 'pH Précipitation Cobalt (520)' : 'Cobalt Precipitation pH (520)'}</span>
                <span className="text-indigo-300 font-bold tabular-nums">pH {cobalt.coPrecipitationPh.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="7.6"
                max="8.8"
                step="0.05"
                value={cobalt.coPrecipitationPh}
                onChange={e => updateFullPlant({ cobalt: { coPrecipitationPh: parseFloat(e.target.value) } })}
                className="w-full accent-indigo-400 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-400">{isFr ? 'pH Élimination Impuretés (510)' : 'Impurity Removal pH (510)'}</span>
                <span className="text-amber-300 font-bold tabular-nums">pH {cobalt.impurityRemovalPh.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="4.4"
                max="5.8"
                step="0.05"
                value={cobalt.impurityRemovalPh}
                onChange={e => updateFullPlant({ cobalt: { impurityRemovalPh: parseFloat(e.target.value) } })}
                className="w-full accent-amber-400 cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-400">{isFr ? 'Teneur Co (%)' : 'Co Grade (%)'}</span>
                  <span className="text-cyan-300 font-bold tabular-nums">{cobalt.cobaltCakeCoPct.toFixed(1)}%</span>
                </div>
                <input
                  type="range"
                  min="24"
                  max="38"
                  step="0.5"
                  value={cobalt.cobaltCakeCoPct}
                  onChange={e => updateFullPlant({ cobalt: { cobaltCakeCoPct: parseFloat(e.target.value) } })}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-400">{isFr ? 'Humidité (%)' : 'Moisture (%)'}</span>
                  <span className="text-slate-200 font-bold tabular-nums">{cobalt.cobaltCakeMoisturePct.toFixed(0)}%</span>
                </div>
                <input
                  type="range"
                  min="35"
                  max="55"
                  step="1"
                  value={cobalt.cobaltCakeMoisturePct}
                  onChange={e => updateFullPlant({ cobalt: { cobaltCakeMoisturePct: parseFloat(e.target.value) } })}
                  className="w-full accent-slate-300 cursor-pointer"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 font-mono text-xs tabular-nums">
            <div className="p-2.5 rounded bg-slate-950 border border-slate-800">
              <span className="text-slate-400 block">{isFr ? 'Co Métal / Cake Sec' : 'Co Metal / Dry Cake'}</span>
              <span className="text-base font-bold text-indigo-300">{cobalt.coMetalProductionTpd.toFixed(2)} t/j Co</span>
              <span className="text-[11px] text-slate-400 block">{cobalt.coHydroxideCakeTpd.toFixed(1)} t/j Co(OH)₂</span>
            </div>
            <div className="p-2.5 rounded bg-slate-950 border border-slate-800">
              <span className="text-slate-400 block">{isFr ? 'Rendement & Barren' : 'Yield & Barren'}</span>
              <span className="text-base font-bold text-emerald-300">{cobalt.coPrecipitationYieldPct.toFixed(1)}%</span>
              <span className="text-[11px] text-slate-400 block">Barren: {cobalt.barrenCoPpm.toFixed(1)} ppm Co</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
