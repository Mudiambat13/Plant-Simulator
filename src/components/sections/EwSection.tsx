import React from 'react';
import { useSimulation } from '../../context/SimulationContext';
import { Zap, Power, ShieldCheck, ShieldAlert } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { AnimatedFlowPath } from '../pfd/AnimatedFlowPath';

export const EwSection: React.FC = () => {
  const { state, language, updateFullPlant } = useSimulation();
  const isFr = language === 'fr';
  const ew = state.fullPlant.ew;
  const sx = state.fullPlant.sx;
  const prefersReducedMotion = useReducedMotion();
  const simSpeed = Math.max(0.5, Math.min(3, state.speedMultiplier || 1));
  const isFlowActive = state.isRunning;
  const liquidDur = 1.0 / simSpeed;

  const electrodePairs = [0, 1, 2, 3, 4, 5];

  return (
    <section
      aria-label="Copper Electrowinning Cellhouse U-400"
      className="bg-slate-900 border border-slate-800 rounded-lg p-4 space-y-4 text-slate-100"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
            <Zap className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 font-mono">
              <h3 className="text-sm font-bold text-slate-100">
                {isFr
                  ? 'U-400 · SALLE D’ÉLECTROLYSE CUIVRE (EW) — REDRESSEUR & CELLULES'
                  : 'U-400 · COPPER ELECTROWINNING CELLHOUSE (EW) — RECTIFIER & CELLS'}
              </h3>
              <span className="text-xs text-slate-400">·</span>
              <span className="text-xs font-bold text-amber-300 tabular-nums">
                {ew.cathodeCuProductionTpd.toFixed(1)} t/j LME Grade A
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {isFr
                ? 'Électrodéposition cathodique Cu²⁺ + 2e⁻ → Cu⁰ sur ébauches 316L et dégagement O₂ aux anodes Pb-Ca-Sn'
                : 'Cathodic copper plating Cu²⁺ + 2e⁻ → Cu⁰ on 316L blanks with O₂ evolution at Pb-Ca-Sn anodes'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => updateFullPlant({ ew: { acidMistSuppressionOn: !ew.acidMistSuppressionOn } })}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-mono font-semibold border transition-colors whitespace-nowrap shrink-0 ${
              ew.acidMistSuppressionOn
                ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'
                : 'bg-amber-500/15 border-amber-500/40 text-amber-300'
            }`}
          >
            {ew.acidMistSuppressionOn ? <ShieldCheck className="w-3.5 h-3.5" /> : <ShieldAlert className="w-3.5 h-3.5" />}
            <span>{ew.acidMistSuppressionOn ? (isFr ? 'Capotage Brouillard ON' : 'Acid Mist Hood ON') : (isFr ? 'Capotage OFF' : 'Mist Hood OFF')}</span>
          </button>

          <button
            type="button"
            onClick={() => updateFullPlant({ ew: { rectifierRunning: !ew.rectifierRunning } })}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-mono font-bold border transition-colors whitespace-nowrap shrink-0 ${
              ew.rectifierRunning
                ? 'bg-emerald-600/20 border-emerald-500/40 text-emerald-300 hover:bg-rose-600/20 hover:border-rose-500/40 hover:text-rose-300'
                : 'bg-rose-600/20 border-rose-500/40 text-rose-300 hover:bg-emerald-600/20 hover:border-emerald-500/40 hover:text-emerald-300'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span>{ew.rectifierRunning ? (isFr ? 'Redresseur ON' : 'Rectifier ON') : (isFr ? 'Redresseur OFF' : 'Rectifier OFF')}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Cellhouse & Rectifier Visual */}
        <div className="xl:col-span-7 bg-[#070B14] border border-slate-800 rounded-lg p-3 overflow-hidden">
          <svg viewBox="0 0 760 230" preserveAspectRatio="xMidYMid meet" className="w-full h-auto max-h-[290px] select-none">
            <defs>
              <pattern id="ewCadGrid" width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1e293b" strokeWidth="0.45" strokeOpacity="0.45" />
              </pattern>
              <linearGradient id="ewElectrolyte" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.30" />
                <stop offset="100%" stopColor="#0369a1" stopOpacity="0.45" />
              </linearGradient>
              <linearGradient id="ewCopperSheen" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#b45309" />
                <stop offset="50%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#92400e" />
              </linearGradient>
              <linearGradient id="ewSteelShell" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1e293b" />
                <stop offset="100%" stopColor="#0b1120" />
              </linearGradient>
              <marker id="ewArrowCyan" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                <path d="M 0 1 L 8 5 L 0 9 z" fill="#22d3ee" />
              </marker>
            </defs>

            <rect x="2" y="2" width="756" height="226" rx="4" fill="#070B14" stroke="#1e293b" strokeWidth="1" />
            <rect x="4" y="4" width="752" height="222" fill="url(#ewCadGrid)" />

            {/* Transformer-Rectifier TR-401 with Cooling Fins */}
            <rect
              x="20"
              y="32"
              width="145"
              height="92"
              rx="4"
              fill="url(#ewSteelShell)"
              stroke={ew.rectifierRunning ? '#10b981' : '#ef4444'}
              strokeWidth="1.8"
            />
            {[42, 54, 66, 78, 90, 102].map(ry => (
              <line key={ry} x1="14" y1={ry} x2="20" y2={ry} stroke="#475569" strokeWidth="2.2" />
            ))}
            <text x="92" y="54" fill="#e2e8f0" fontSize="9.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              REDRESSEUR TR-401
            </text>
            <text x="92" y="75" fill={ew.rectifierRunning ? '#34d399' : '#f87171'} fontSize="13" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              {ew.rectifierPowerMw.toFixed(2)} MW DC
            </text>
            <text x="92" y="94" fill="#fcd34d" fontSize="9" textAnchor="middle" fontFamily="monospace">
              {ew.currentDensityAm2} A/m² · {ew.cellVoltageV.toFixed(2)} V
            </text>
            <text x="92" y="111" fill="#94a3b8" fontSize="8" textAnchor="middle" fontFamily="monospace">
              {ew.activeCellsCount} {isFr ? 'Cellules Actives' : 'Active Cells'}
            </text>

            {/* DC Busbars (+ Red Anode Bus, - Amber Cathode Bus) */}
            <path d="M 165 55 L 250 55" stroke="#ef4444" strokeWidth="4" />
            <text x="206" y="46" fill="#fca5a5" fontSize="8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              BUS + (Anodes)
            </text>
            <path d="M 165 95 L 250 95" stroke="#f59e0b" strokeWidth="4" />
            <text x="206" y="111" fill="#fcd34d" fontSize="8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              BUS − (Cathodes Cu)
            </text>

            {/* Electrolytic Tankhouse Cell Cross-Section */}
            <rect x="250" y="34" width="350" height="145" rx="4" fill="#0b1120" stroke="#475569" strokeWidth="1.8" />
            <rect x="254" y="64" width="342" height="110" rx="2" fill="url(#ewElectrolyte)" />
            <line x1="254" y1="64" x2="596" y2="64" stroke="#38bdf8" strokeWidth="1" strokeOpacity="0.6" />

            {/* Acid Mist Hood */}
            {ew.acidMistSuppressionOn && (
              <rect x="256" y="21" width="338" height="11" rx="2" fill="#083344" stroke="#22d3ee" strokeWidth="1" />
            )}
            <text x="425" y="50" fill="#bae6fd" fontSize="9" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              CELLULES ÉLECTROLYSE CuSO₄ / H₂SO₄ ({ew.cathodePurityPct.toFixed(3)}% Cu)
            </text>

            {/* Alternating Pb-Ca-Sn Anodes & Plated Cu Cathodes */}
            {electrodePairs.map(idx => {
              const ax = 282 + idx * 52;
              const cx = ax + 24;
              return (
                <g key={idx}>
                  {/* Hanger bars */}
                  <rect x={ax - 2} y="62" width="13" height="4" fill="#ef4444" />
                  <rect x={cx - 2} y="62" width="15" height="4" fill="#f59e0b" />
                  {/* Anode (Pb-Ca-Sn) */}
                  <rect x={ax} y="66" width="9" height="94" rx="1" fill="#64748b" stroke="#94a3b8" strokeWidth="1" />
                  {ew.rectifierRunning && (
                    isFlowActive && !prefersReducedMotion ? (
                      <>
                        <motion.circle
                          cx={ax + 4.5}
                          r="1.4"
                          fill="#e2e8f0"
                          initial={{ cy: 145, opacity: 0.9 }}
                          animate={{ cy: [145, 70], opacity: [0.9, 0.2] }}
                          transition={{ duration: 1.4 / simSpeed, repeat: Infinity, ease: 'linear', delay: idx * 0.2 }}
                        />
                        <motion.circle
                          cx={ax + 4.5}
                          r="1.4"
                          fill="#e2e8f0"
                          initial={{ cy: 120, opacity: 0.85 }}
                          animate={{ cy: [145, 70], opacity: [0.9, 0.2] }}
                          transition={{ duration: 1.4 / simSpeed, repeat: Infinity, ease: 'linear', delay: idx * 0.2 + 0.7 }}
                        />
                      </>
                    ) : (
                      <>
                        <circle cx={ax + 4.5} cy="75" r="1.4" fill="#e2e8f0" />
                        <circle cx={ax + 4.5} cy="96" r="1.4" fill="#e2e8f0" />
                      </>
                    )
                  )}
                  {/* Cathode (Copper Plate) */}
                  <rect
                    x={cx}
                    y="66"
                    width="11"
                    height="94"
                    rx="1"
                    fill={ew.rectifierRunning ? 'url(#ewCopperSheen)' : '#78350f'}
                    stroke="#fbbf24"
                    strokeWidth="1.2"
                  />
                </g>
              );
            })}

            {/* Electrolyte Circulation Loop */}
            <AnimatedFlowPath
              d="M 190 162 L 248 162"
              stroke="#22d3ee"
              casingColor="#0e7490"
              strokeWidth={2.8}
              dashArray="9 5"
              dashCycle={14}
              duration={liquidDur}
              active={isFlowActive}
              markerEnd="url(#ewArrowCyan)"
            />
            <text x="125" y="156" fill="#67e8f9" fontSize="8.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              Électrolyte Riche (SX): {sx.advanceElectrolyteCuGl.toFixed(0)} g/L Cu
            </text>
            <text x="125" y="172" fill="#94a3b8" fontSize="8" textAnchor="middle" fontFamily="monospace">
              {sx.advanceElectrolyteFlowM3h.toFixed(0)} m³/h
            </text>

            <AnimatedFlowPath
              d="M 600 162 L 668 162"
              stroke="#94a3b8"
              casingColor="#334155"
              strokeWidth={2.5}
              dashArray="8 5"
              dashCycle={13}
              duration={liquidDur}
              active={isFlowActive}
              markerEnd="url(#ewArrowCyan)"
            />
            <text x="682" y="150" fill="#cbd5e1" fontSize="8" textAnchor="middle" fontFamily="monospace">
              Spent → SX
            </text>
            <text x="682" y="177" fill="#94a3b8" fontSize="8" textAnchor="middle" fontFamily="monospace">
              {sx.spentElectrolyteCuGl.toFixed(0)} g/L Cu
            </text>

            {/* Cathode Stripping & LME Output Card */}
            <rect x="620" y="34" width="125" height="92" rx="4" fill="url(#ewSteelShell)" stroke="#f59e0b" strokeWidth="1.8" />
            <rect x="620" y="34" width="125" height="5" fill="url(#ewCopperSheen)" />
            <text x="682" y="55" fill="#fcd34d" fontSize="9" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              CATHODES Cu
            </text>
            <text x="682" y="77" fill="#ffffff" fontSize="13" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              {ew.cathodeCuProductionTpd.toFixed(1)} t/j
            </text>
            <text x="682" y="95" fill="#fbbf24" fontSize="9" textAnchor="middle" fontFamily="monospace">
              {ew.cathodeCuProductionTph.toFixed(2)} t/h
            </text>
            <text x="682" y="112" fill="#34d399" fontSize="8" textAnchor="middle" fontFamily="monospace">
              {ew.specificEnergyKwhPerKg.toFixed(2)} kWh/kg
            </text>
          </svg>
        </div>

        {/* Interactive Controls + Telemetry */}
        <div className="xl:col-span-5 space-y-3">
          <div className="space-y-3 bg-slate-950 p-3.5 rounded-lg border border-slate-800 font-mono text-xs">
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-400">{isFr ? 'Densité de Courant (A/m²)' : 'Current Density (A/m²)'}</span>
                <span className="text-amber-300 font-bold tabular-nums">{ew.currentDensityAm2} A/m²</span>
              </div>
              <input
                type="range"
                min="220"
                max="360"
                step="5"
                value={ew.currentDensityAm2}
                onChange={e => updateFullPlant({ ew: { currentDensityAm2: parseFloat(e.target.value) } })}
                className="w-full accent-amber-400 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-400">{isFr ? 'Rendement Faraday / Courant (%)' : 'Current Efficiency (%)'}</span>
                <span className="text-emerald-300 font-bold tabular-nums">{ew.currentEfficiencyPct.toFixed(1)}%</span>
              </div>
              <input
                type="range"
                min="84"
                max="96"
                step="0.2"
                value={ew.currentEfficiencyPct}
                onChange={e => updateFullPlant({ ew: { currentEfficiencyPct: parseFloat(e.target.value) } })}
                className="w-full accent-emerald-400 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-400">{isFr ? 'Nombre de Cellules En Service' : 'Active Electrolytic Cells'}</span>
                <span className="text-cyan-300 font-bold tabular-nums">{ew.activeCellsCount}</span>
              </div>
              <input
                type="range"
                min="80"
                max="240"
                step="2"
                value={ew.activeCellsCount}
                onChange={e => updateFullPlant({ ew: { activeCellsCount: parseInt(e.target.value, 10) } })}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 font-mono text-xs tabular-nums">
            <div className="p-2.5 rounded bg-slate-950 border border-slate-800">
              <span className="text-slate-400 block">{isFr ? 'Puissance Redresseur' : 'Rectifier Power'}</span>
              <span className="text-base font-bold text-cyan-300">{ew.rectifierPowerMw.toFixed(2)} MW</span>
              <span className="text-[11px] text-slate-400 block">{ew.cellVoltageV.toFixed(2)} V / cell</span>
            </div>
            <div className="p-2.5 rounded bg-slate-950 border border-slate-800">
              <span className="text-slate-400 block">{isFr ? 'Énergie Spécifique' : 'Specific Energy'}</span>
              <span className="text-base font-bold text-slate-100">{ew.specificEnergyKwhPerKg.toFixed(2)} kWh/kg</span>
              <span className="text-[11px] text-emerald-400 block">Pureté {ew.cathodePurityPct.toFixed(3)}%</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
