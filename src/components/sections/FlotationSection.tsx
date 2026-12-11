import React from 'react';
import { useSimulation } from '../../context/SimulationContext';
import { createDefaultFullPlantState } from '../../simulation/defaultState';
import { Filter, Power, ArrowRight } from 'lucide-react';
import { AnimatedFlowPath } from '../pfd/AnimatedFlowPath';

export const FlotationSection: React.FC = () => {
  const { state, language, updateFullPlant, focusDockSection } = useSimulation();
  const isFr = language === 'fr';
  const flot = state.fullPlant.flotation ?? createDefaultFullPlantState().flotation!;
  const chain = state.fullPlant.recoveryChain;
  const cuUpgradeRatio = flot.romGradeCuPct > 0 ? flot.concentrateGradeCuPct / flot.romGradeCuPct : 1;
  const simSpeed = Math.max(0.5, Math.min(3, state.speedMultiplier || 1));
  const isFlowActive = state.isRunning;
  const flotActive = isFlowActive && flot.flotationEnabled;
  const slurryDur = 1.25 / simSpeed;
  const frothDur = 0.95 / simSpeed;

  return (
    <section
      aria-label="Flotation and Concentration U-050"
      className="bg-slate-900 border border-slate-800 rounded-lg p-4 space-y-4 text-slate-100"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded bg-teal-500/10 border border-teal-500/30 flex items-center justify-center text-teal-400 shrink-0">
            <Filter className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 font-mono flex-wrap">
              <h3 className="text-sm font-bold text-slate-100">
                {isFr
                  ? 'U-050 · FLOTTATION & ENRICHISSEMENT Cu/Co (ÉBAUCHAGE / ÉPUISAGE / FINISSAGE)'
                  : 'U-050 · Cu/Co FLOTATION & CONCENTRATION (ROUGHER / SCAVENGER / CLEANER)'}
              </h3>
              <span className="text-xs text-slate-400">·</span>
              <span className="text-xs font-bold text-teal-300 tabular-nums">
                ROM {flot.romSolidsTph.toFixed(0)} t/h → {flot.concentrateTph.toFixed(0)} t/h Conc. ({cuUpgradeRatio.toFixed(1)}× Cu)
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {isFr
                ? 'Alimentée par Broyage M-101/CY-101 · Sulfhydratation NaHS + PAX + MIBC → Concentré envoyé vers Filtration U-080'
                : 'Fed from M-101/CY-101 Grinding · NaHS + PAX + MIBC → Concentrate routed to U-080 Filtration'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap font-mono text-xs">
          <button
            type="button"
            onClick={() =>
              updateFullPlant({
                flotation: {
                  flotationEnabled: !flot.flotationEnabled,
                },
              })
            }
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-semibold border transition-colors whitespace-nowrap shrink-0 ${
              flot.flotationEnabled
                ? 'bg-emerald-600/20 text-emerald-300 border-emerald-500/40 hover:bg-amber-600/20 hover:text-amber-300'
                : 'bg-amber-600/20 text-amber-300 border-amber-500/40 hover:bg-emerald-600/20 hover:text-emerald-300'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span>
              {flot.flotationEnabled
                ? isFr ? 'Flottation ACTIVE' : 'Flotation ACTIVE'
                : isFr ? 'Mode BYPASS (Direct)' : 'BYPASS Mode'}
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              updateFullPlant({
                flotation: { controlMode: flot.controlMode === 'AUTO' ? 'MANUAL' : 'AUTO' },
              })
            }
            className={`px-3 py-1.5 rounded font-bold border transition-colors whitespace-nowrap shrink-0 ${
              flot.controlMode === 'AUTO'
                ? 'bg-teal-500/15 text-teal-300 border-teal-500/40'
                : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
            }`}
          >
            {flot.controlMode}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* CAD SVG Flowsheet */}
        <div className="xl:col-span-7 bg-[#070B14] border border-slate-800 rounded-lg p-3 overflow-hidden">
          <svg viewBox="0 0 760 238" preserveAspectRatio="xMidYMid meet" className="w-full h-auto max-h-[300px] select-none">
            <defs>
              <pattern id="flotCadGrid" width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1e293b" strokeWidth="0.45" strokeOpacity="0.45" />
              </pattern>
              <linearGradient id="flotFrothGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2dd4bf" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#0f766e" stopOpacity="0.18" />
              </linearGradient>
              <linearGradient id="flotPulpGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#1e3a8a" stopOpacity="0.40" />
              </linearGradient>
              <marker id="flotArrowTeal" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                <path d="M 0 1 L 8 5 L 0 9 z" fill="#2dd4bf" />
              </marker>
              <marker id="flotArrowAmber" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                <path d="M 0 1 L 8 5 L 0 9 z" fill="#f59e0b" />
              </marker>
              <marker id="flotArrowSlate" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                <path d="M 0 1 L 8 5 L 0 9 z" fill="#94a3b8" />
              </marker>
            </defs>

            <rect x="2" y="2" width="756" height="234" rx="4" fill="#070B14" stroke="#1e293b" strokeWidth="1" />
            <rect x="4" y="4" width="752" height="230" fill="url(#flotCadGrid)" />

            {/* Pulpe Broyée Feed from M-101 / CY-101 */}
            <AnimatedFlowPath
              d="M 14 106 L 84 106"
              stroke="#f59e0b"
              casingColor="#78350f"
              strokeWidth={3}
              dashArray="10 6"
              dashCycle={16}
              duration={slurryDur}
              active={isFlowActive}
              markerEnd="url(#flotArrowAmber)"
            />
            <text x="48" y="84" fill="#fcd34d" fontSize="8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              BROYAGE M-101
            </text>
            <text x="48" y="96" fill="#fef3c7" fontSize="8.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              {flot.romSolidsTph.toFixed(0)} t/h
            </text>
            <text x="48" y="122" fill="#94a3b8" fontSize="7.5" textAnchor="middle" fontFamily="monospace">
              Cu {flot.romGradeCuPct.toFixed(2)}%
            </text>
            <text x="48" y="133" fill="#a5b4fc" fontSize="7.5" textAnchor="middle" fontFamily="monospace">
              Co {flot.romGradeCoPct.toFixed(2)}%
            </text>

            {/* TK-050 Conditioner */}
            <rect x="88" y="68" width="96" height="82" rx="4" fill="#0b1120" stroke="#2dd4bf" strokeWidth="1.6" />
            <rect x="90" y="92" width="92" height="56" fill="url(#flotPulpGrad)" />
            <rect x="129" y="56" width="14" height="10" rx="1" fill="#334155" stroke="#10b981" strokeWidth="1" />
            <line x1="136" y1="66" x2="136" y2="140" stroke="#94a3b8" strokeWidth="1.6" />
            <line x1="120" y1="136" x2="152" y2="136" stroke="#2dd4bf" strokeWidth="2.2" />
            <text x="136" y="84" fill="#5eead4" fontSize="8.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              TK-050 COND.
            </text>
            <text x="136" y="106" fill="#ffffff" fontSize="8.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              pH {flot.currentPulpPh.toFixed(2)}
            </text>
            <text x="136" y="122" fill="#cbd5e1" fontSize="7.2" textAnchor="middle" fontFamily="monospace">
              PAX {flot.collectorDosingGpt.toFixed(0)} · NaHS {flot.sulfidizerDosingGpt.toFixed(0)}
            </text>

            {/* Arrow TK-050 -> FL-051 */}
            <AnimatedFlowPath
              d="M 184 114 L 220 114"
              stroke="#2dd4bf"
              casingColor="#115e59"
              strokeWidth={2.5}
              dashArray="8 5"
              dashCycle={13}
              duration={slurryDur}
              active={flotActive}
              markerEnd="url(#flotArrowTeal)"
            />

            {/* FL-051 Rougher */}
            <rect x="224" y="64" width="118" height="88" rx="4" fill="#0b1120" stroke="#2dd4bf" strokeWidth="1.6" />
            <rect x="226" y="66" width="114" height="24" fill="url(#flotFrothGrad)" />
            <rect x="226" y="90" width="114" height="60" fill="url(#flotPulpGrad)" />
            <text x="283" y="82" fill="#99f6e4" fontSize="8.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              FL-051 ÉBAUCHAGE
            </text>
            <text x="283" y="108" fill="#ffffff" fontSize="9.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              Cu {flot.rougherCuRecPct.toFixed(1)}%
            </text>
            <text x="283" y="124" fill="#94a3b8" fontSize="7.5" textAnchor="middle" fontFamily="monospace">
              Air {flot.airFlowRateM3h.toFixed(0)} m³/h
            </text>
            <text x="283" y="138" fill="#a7f3d0" fontSize="7.5" textAnchor="middle" fontFamily="monospace">
              MIBC {flot.frotherDosingGpt.toFixed(0)} g/t
            </text>

            {/* Arrow FL-051 -> FL-052 Scavenger */}
            <AnimatedFlowPath
              d="M 342 126 L 378 126"
              stroke="#38bdf8"
              casingColor="#075985"
              strokeWidth={2.2}
              dashArray="8 5"
              dashCycle={13}
              duration={slurryDur}
              active={flotActive}
              markerEnd="url(#flotArrowTeal)"
            />

            {/* FL-052 Scavenger */}
            <rect x="382" y="88" width="112" height="74" rx="4" fill="#0b1120" stroke="#38bdf8" strokeWidth="1.5" />
            <rect x="384" y="90" width="108" height="20" fill="url(#flotFrothGrad)" />
            <rect x="384" y="110" width="108" height="50" fill="url(#flotPulpGrad)" />
            <text x="438" y="103" fill="#bae6fd" fontSize="8.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              FL-052 ÉPUISAGE
            </text>
            <text x="438" y="127" fill="#ffffff" fontSize="9" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              Rdt {flot.scavengerCuRecPct.toFixed(1)}%
            </text>
            <text x="438" y="143" fill="#cbd5e1" fontSize="7.5" textAnchor="middle" fontFamily="monospace">
              {isFr ? 'Récup. Mixtes' : 'Middlings Cap.'}
            </text>

            {/* Tailings Discharge */}
            <AnimatedFlowPath
              d="M 438 162 L 438 206 L 560 206"
              stroke="#64748b"
              casingColor="#1e293b"
              strokeWidth={2.2}
              dashArray="8 5"
              dashCycle={13}
              duration={slurryDur * 1.1}
              active={flotActive}
              markerEnd="url(#flotArrowSlate)"
            />
            <text x="580" y="209" fill="#94a3b8" fontSize="8" fontWeight="bold" textAnchor="start" fontFamily="monospace">
              Rejets: {flot.flotationTailingsTph.toFixed(0)} t/h ({(100 - flot.massPullPct).toFixed(0)}%)
            </text>

            {/* Froth Launder FL-051 + FL-052 -> FL-053 Cleaner */}
            <AnimatedFlowPath
              d="M 283 64 L 283 34 L 548 34 L 548 56"
              stroke="#2dd4bf"
              casingColor="#134e4a"
              strokeWidth={2.6}
              dashArray="10 6"
              dashCycle={16}
              duration={frothDur}
              active={flotActive}
              markerEnd="url(#flotArrowTeal)"
            />
            <AnimatedFlowPath
              d="M 438 88 L 438 56 L 520 56"
              stroke="#2dd4bf"
              casingColor="#134e4a"
              strokeWidth={2}
              dashArray="7 4"
              dashCycle={11}
              duration={frothDur}
              active={flotActive}
              markerEnd="url(#flotArrowTeal)"
            />
            <text x="408" y="26" fill="#5eead4" fontSize="8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              PRÉ-CONCENTRÉ ÉCUME Cu/Co
            </text>

            {/* FL-053 Cleaner */}
            <rect x="520" y="58" width="114" height="88" rx="4" fill="#0b1120" stroke="#10b981" strokeWidth="1.8" />
            <rect x="522" y="60" width="110" height="26" fill="url(#flotFrothGrad)" />
            <rect x="522" y="86" width="110" height="58" fill="url(#flotPulpGrad)" />
            <text x="577" y="77" fill="#6ee7b7" fontSize="8.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              FL-053 FINISSAGE
            </text>
            <text x="577" y="104" fill="#ffffff" fontSize="10" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              {flot.concentrateTph.toFixed(0)} t/h
            </text>
            <text x="577" y="120" fill="#fcd34d" fontSize="8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              Cu {flot.concentrateGradeCuPct.toFixed(2)}% · Co {flot.concentrateGradeCoPct.toFixed(2)}%
            </text>
            <text x="577" y="135" fill="#99f6e4" fontSize="7.5" textAnchor="middle" fontFamily="monospace">
              Pull {flot.massPullPct.toFixed(1)}% · Rdt {flot.flotationCuRecoveryPct.toFixed(1)}%
            </text>

            {/* Output 1: Main Concentrate -> U-080 Filtration -> U-100 Leach */}
            <AnimatedFlowPath
              d="M 634 86 L 672 86"
              stroke="#f59e0b"
              casingColor="#78350f"
              strokeWidth={2.8}
              dashArray="8 5"
              dashCycle={13}
              duration={slurryDur}
              active={isFlowActive}
              markerEnd="url(#flotArrowAmber)"
            />
            <rect x="674" y="64" width="76" height="42" rx="3" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.4" />
            <text x="712" y="81" fill="#7dd3fc" fontSize="7.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              → U-080 FILT.
            </text>
            <text x="712" y="96" fill="#fef3c7" fontSize="8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              {flot.concentrateToLeachTph.toFixed(0)} t/h
            </text>

            {/* Output 2: Cleaner Flash Conc -> U-080 Filtration -> U-300F */}
            <AnimatedFlowPath
              d="M 634 128 L 672 128"
              stroke="#2dd4bf"
              casingColor="#134e4a"
              strokeWidth={2.4}
              dashArray="8 5"
              dashCycle={13}
              duration={frothDur}
              active={flotActive}
              markerEnd="url(#flotArrowTeal)"
            />
            <rect x="674" y="112" width="76" height="42" rx="3" fill="#0f172a" stroke="#2dd4bf" strokeWidth="1.4" />
            <text x="712" y="129" fill="#5eead4" fontSize="7.3" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              → FILT./300F
            </text>
            <text x="712" y="144" fill="#ccfbf1" fontSize="8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              {flot.concentrateToFlotSxTph.toFixed(1)} t/h
            </text>
          </svg>
        </div>

        {/* Interactive Controls */}
        <div className="xl:col-span-5 space-y-3">
          <div className="space-y-3 bg-slate-950 p-3.5 rounded-lg border border-slate-800 font-mono text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-400">{isFr ? 'Tirage Massique (%)' : 'Mass Pull (%)'}</span>
                  <span className="text-teal-300 font-bold tabular-nums">{flot.massPullPct.toFixed(1)}%</span>
                </div>
                <input
                  type="range"
                  min="12"
                  max="36"
                  step="0.5"
                  value={flot.massPullPct}
                  onChange={e => updateFullPlant({ flotation: { massPullPct: parseFloat(e.target.value) } })}
                  className="w-full accent-teal-400 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-400">{isFr ? 'pH Pulpe Flot.' : 'Pulp pH'}</span>
                  <span className="text-cyan-300 font-bold tabular-nums">{flot.pulpPhSetpoint.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min="7.8"
                  max="10.8"
                  step="0.1"
                  value={flot.pulpPhSetpoint}
                  onChange={e => updateFullPlant({ flotation: { pulpPhSetpoint: parseFloat(e.target.value) } })}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-400">PAX (g/t)</span>
                  <span className="text-amber-300 font-bold tabular-nums">{flot.collectorDosingGpt.toFixed(0)}</span>
                </div>
                <input
                  type="range"
                  min="25"
                  max="115"
                  step="5"
                  value={flot.collectorDosingGpt}
                  onChange={e => updateFullPlant({ flotation: { collectorDosingGpt: parseFloat(e.target.value) } })}
                  className="w-full accent-amber-400 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-400">NaHS (g/t)</span>
                  <span className="text-emerald-300 font-bold tabular-nums">{flot.sulfidizerDosingGpt.toFixed(0)}</span>
                </div>
                <input
                  type="range"
                  min="150"
                  max="800"
                  step="25"
                  value={flot.sulfidizerDosingGpt}
                  onChange={e => updateFullPlant({ flotation: { sulfidizerDosingGpt: parseFloat(e.target.value) } })}
                  className="w-full accent-emerald-400 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-400">MIBC (g/t)</span>
                  <span className="text-sky-300 font-bold tabular-nums">{flot.frotherDosingGpt.toFixed(0)}</span>
                </div>
                <input
                  type="range"
                  min="12"
                  max="50"
                  step="2"
                  value={flot.frotherDosingGpt}
                  onChange={e => updateFullPlant({ flotation: { frotherDosingGpt: parseFloat(e.target.value) } })}
                  className="w-full accent-sky-400 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-400">{isFr ? 'Air Cellules' : 'Cell Air'}</span>
                  <span className="text-slate-200 font-bold tabular-nums">{flot.airFlowRateM3h.toFixed(0)} m³/h</span>
                </div>
                <input
                  type="range"
                  min="1200"
                  max="3600"
                  step="100"
                  value={flot.airFlowRateM3h}
                  onChange={e => updateFullPlant({ flotation: { airFlowRateM3h: parseFloat(e.target.value) } })}
                  className="w-full accent-slate-300 cursor-pointer"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 font-mono text-xs tabular-nums">
            <div className="p-2.5 rounded bg-slate-950 border border-slate-800">
              <span className="text-slate-400 block">{isFr ? 'Récupération Flottation' : 'Flotation Recovery'}</span>
              <span className="text-base font-bold text-teal-300">
                Cu {flot.flotationCuRecoveryPct.toFixed(1)}% · Co {flot.flotationCoRecoveryPct.toFixed(1)}%
              </span>
              <span className="text-[11px] text-slate-400 block">
                {isFr ? 'Enrichissement' : 'Upgrade'}: {cuUpgradeRatio.toFixed(1)}× · {flot.flotationPowerMw.toFixed(2)} MW
              </span>
            </div>

            <div className="p-2.5 rounded bg-slate-950 border border-slate-800 flex flex-col justify-between">
              <div>
                <span className="text-slate-400 block">{isFr ? 'Chaîne Harmonisée Usine' : 'Harmonized Ore→Metal'}</span>
                <span className="text-base font-bold text-emerald-300">
                  Cu {(chain?.oreToMetalCuPct ?? state.fullPlant.overallCuRecoveryPct).toFixed(1)}% · Co {(chain?.oreToMetalCoPct ?? state.fullPlant.overallCoRecoveryPct).toFixed(1)}%
                </span>
              </div>
              <button
                type="button"
                onClick={() => focusDockSection('filtration')}
                className="mt-1 inline-flex items-center gap-1 text-[11px] text-sky-300 hover:text-sky-200 whitespace-nowrap"
              >
                <span>{isFr ? 'Vers Filtration U-080' : 'Proceed to U-080 Filtration'}</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
