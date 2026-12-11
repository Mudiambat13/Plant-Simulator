import React from 'react';
import { useSimulation } from '../../context/SimulationContext';
import { createDefaultFullPlantState } from '../../simulation/defaultState';
import { ShieldCheck, Power, Sliders, Zap } from 'lucide-react';
import { AnimatedFlowPath } from '../pfd/AnimatedFlowPath';

export const IronMnSection: React.FC = () => {
  const { state, language, updateFullPlant } = useSimulation();
  const isFr = language === 'fr';
  const defaults = createDefaultFullPlantState();
  const feMn = state.fullPlant.ironMnRemoval ?? defaults.ironMnRemoval!;

  const feCompliant = feMn.outletFePpm <= 30;
  const mnCompliant = feMn.outletMnPpm <= 75;
  const simSpeed = Math.max(0.5, Math.min(3, state.speedMultiplier || 1));
  const isFlowActive = state.isRunning;
  const liquidDur = 1.0 / simSpeed;
  const sludgeDur = 1.35 / simSpeed;

  return (
    <section
      aria-label={isFr ? 'Section Déferrage et Démanganésage U-450' : 'Iron and Manganese Removal Section U-450'}
      className="bg-slate-900 border border-slate-800 rounded-lg p-4 space-y-4 text-slate-100"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2 font-mono">
              <h3 className="text-sm font-bold text-slate-100">
                {isFr
                  ? 'U-450 · SECTION DÉFERRAGE & DÉMANGANÉSAGE (BP-RAF → COBALT U-500)'
                  : 'U-450 · IRON & MANGANESE REMOVAL SECTION (BP-RAF → COBALT U-500)'}
              </h3>
              <span className="text-xs text-slate-500">·</span>
              <span className="text-xs font-bold text-amber-300 tabular-nums">
                Fe -{feMn.feRemovalPct.toFixed(1)}% ({feMn.outletFePpm.toFixed(0)} ppm)
              </span>
              <span className="text-xs text-slate-500">·</span>
              <span className="text-xs font-bold text-cyan-300 tabular-nums">
                Mn -{feMn.mnRemovalPct.toFixed(1)}% ({feMn.outletMnPpm.toFixed(0)} ppm)
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {isFr
                ? 'Étape 1 : Oxydation Air/O₂ & précipitation Fe(OH)₃/Al par CaCO₃ (pH ~4.15) · Étape 2 : Précipitation oxydative MnO₂ par SO₂/Air & chaux (pH ~5.35)'
                : 'Stage 1: Air/O₂ oxidation & Fe(OH)₃/Al precipitation via CaCO₃ (pH ~4.15) · Stage 2: Oxidative MnO₂ removal via SO₂/Air & lime (pH ~5.35)'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          <button
            type="button"
            onClick={() =>
              updateFullPlant({
                ironMnRemoval: {
                  controlMode: feMn.controlMode === 'AUTO' ? 'MANUAL' : 'AUTO',
                },
              })
            }
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-semibold border transition-colors whitespace-nowrap shrink-0 ${
              feMn.controlMode === 'AUTO'
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25'
                : 'bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25'
            }`}
          >
            {feMn.controlMode === 'AUTO' ? <Zap className="w-3.5 h-3.5" /> : <Sliders className="w-3.5 h-3.5" />}
            <span>
              {feMn.controlMode === 'AUTO'
                ? 'AUTO (pH)'
                : isFr
                ? 'MANUEL (DOSAGE)'
                : 'MANUAL (DOSING)'}
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              updateFullPlant({
                ironMnRemoval: { feClarifierRunning: !feMn.feClarifierRunning },
              })
            }
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded font-semibold border transition-colors whitespace-nowrap shrink-0 ${
              feMn.feClarifierRunning
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span>CL-451 Fe {feMn.feClarifierRunning ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              updateFullPlant({
                ironMnRemoval: { mnClarifierRunning: !feMn.mnClarifierRunning },
              })
            }
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded font-semibold border transition-colors whitespace-nowrap shrink-0 ${
              feMn.mnClarifierRunning
                ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'
                : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span>CL-452 Mn {feMn.mnClarifierRunning ? 'ON' : 'OFF'}</span>
          </button>
        </div>
      </div>

      {/* CAD Schematic (7 cols) + Controls & KPIs (5 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <div className="xl:col-span-7 bg-[#070B14] border border-slate-800 rounded-lg p-3 overflow-hidden">
          <svg
            viewBox="0 0 800 250"
            preserveAspectRatio="xMidYMid meet"
            className="w-full h-auto max-h-[300px] select-none"
            role="img"
            aria-label={isFr ? 'Schéma Déferrage et Démanganésage' : 'Iron and Manganese Removal Flowsheet'}
          >
            <defs>
              <pattern id="femnCadGrid" width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1e293b" strokeWidth="0.45" strokeOpacity="0.45" />
              </pattern>
              <linearGradient id="femnShell" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1e293b" />
                <stop offset="100%" stopColor="#0b1120" />
              </linearGradient>
              <linearGradient id="femnIronBath" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.34" />
                <stop offset="100%" stopColor="#9a3412" stopOpacity="0.52" />
              </linearGradient>
              <linearGradient id="femnMnBath" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.30" />
                <stop offset="100%" stopColor="#312e81" stopOpacity="0.52" />
              </linearGradient>
              <marker id="femnArrowAmber" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                <path d="M 0 1 L 8.5 5 L 0 9 z" fill="#f59e0b" />
              </marker>
              <marker id="femnArrowCyan" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                <path d="M 0 1 L 8.5 5 L 0 9 z" fill="#22d3ee" />
              </marker>
              <marker id="femnArrowIndigo" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                <path d="M 0 1 L 8.5 5 L 0 9 z" fill="#818cf8" />
              </marker>
            </defs>

            <rect x="2" y="2" width="796" height="246" rx="4" fill="#070B14" stroke="#1e293b" />
            <rect x="4" y="4" width="792" height="242" fill="url(#femnCadGrid)" />

            {/* Zone Dividers */}
            <line x1="395" y1="12" x2="395" y2="236" stroke="#1e293b" strokeDasharray="4 4" />
            <text x="220" y="20" fill="#fbbf24" fontSize="8.8" fontWeight="bold" fontFamily="monospace" textAnchor="middle" letterSpacing="0.8">
              {isFr ? 'ÉTAPE 1 · DÉFERRAGE (Fe²⁺ → Fe(OH)₃)' : 'STAGE 1 · DE-IRONING (Fe²⁺ → Fe(OH)₃)'}
            </text>
            <text x="580" y="20" fill="#67e8f9" fontSize="8.8" fontWeight="bold" fontFamily="monospace" textAnchor="middle" letterSpacing="0.8">
              {isFr ? 'ÉTAPE 2 · DÉMANGANÉSAGE (Mn²⁺ → MnO₂)' : 'STAGE 2 · DEMANGANIZATION (Mn²⁺ → MnO₂)'}
            </text>

            {/* Inflow from BP-RAF (P-702) */}
            <AnimatedFlowPath
              d="M 10 108 L 76 108"
              stroke="#38bdf8"
              casingColor="#075985"
              strokeWidth={2.8}
              dashArray="9 5"
              dashCycle={14}
              duration={liquidDur}
              active={isFlowActive}
              markerEnd="url(#femnArrowCyan)"
            />
            <text x="42" y="88" fill="#7dd3fc" fontSize="8" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
              BP-RAF (P-702)
            </text>
            <text x="42" y="100" fill="#ffffff" fontSize="8" fontFamily="monospace" textAnchor="middle">
              {feMn.inflowM3h.toFixed(0)} m³/h
            </text>
            <text x="42" y="124" fill="#fcd34d" fontSize="7.2" fontFamily="monospace" textAnchor="middle">
              Fe {feMn.inflowFeGl.toFixed(1)} · Mn {feMn.inflowMnGl.toFixed(1)}
            </text>

            {/* TK-451 & TK-452: De-ironing Reactors */}
            {[
              { id: 'TK-451', sub: 'Ox. Fe²⁺/Air', metric: `${feMn.airSpargingNm3h.toFixed(0)} Nm³/h`, x: 80 },
              { id: 'TK-452', sub: 'CaCO₃ Neut.', metric: `pH ${feMn.deironingCurrentPh.toFixed(2)}`, x: 174 },
            ].map((tk, i) => (
              <g key={tk.id}>
                <rect x={tk.x} y="66" width="76" height="82" rx="3" fill="url(#femnShell)" stroke="#f59e0b" strokeWidth="1.5" />
                <rect x={tk.x + 2} y="92" width="72" height="54" fill="url(#femnIronBath)" />
                <rect x={tk.x + 31} y="52" width="14" height="8" rx="1" fill="#334155" stroke="#10b981" strokeWidth="0.9" />
                <line x1={tk.x + 38} y1="60" x2={tk.x + 38} y2="136" stroke="#94a3b8" strokeWidth="1.6" />
                <line x1={tk.x + 22} y1="132" x2={tk.x + 54} y2="132" stroke="#fbbf24" strokeWidth="2" />
                {i === 0 && (
                  <AnimatedFlowPath
                    d={`M ${tk.x + 14} 42 L ${tk.x + 14} 136`}
                    stroke="#22d3ee"
                    strokeWidth={1.5}
                    dashArray="5 4"
                    dashCycle={9}
                    duration={liquidDur * 0.9}
                    active={isFlowActive}
                  />
                )}
                {i === 1 && (
                  <AnimatedFlowPath
                    d={`M ${tk.x + 58} 42 L ${tk.x + 58} 70`}
                    stroke="#fde68a"
                    strokeWidth={1.6}
                    dashArray="4 3"
                    dashCycle={7}
                    duration={liquidDur * 0.9}
                    active={isFlowActive}
                  />
                )}
                <text x={tk.x + 38} y="82" fill="#fcd34d" fontSize="8.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
                  {tk.id}
                </text>
                <text x={tk.x + 38} y="107" fill="#ffffff" fontSize="8" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
                  {tk.metric}
                </text>
                <text x={tk.x + 38} y="121" fill="#fde68a" fontSize="7" fontFamily="monospace" textAnchor="middle">
                  {tk.sub}
                </text>
                <AnimatedFlowPath
                  d={`M ${tk.x + 76} 108 L ${tk.x + 92} 108`}
                  stroke="#f59e0b"
                  casingColor="#78350f"
                  strokeWidth={2.2}
                  dashArray="6 4"
                  dashCycle={10}
                  duration={liquidDur}
                  active={isFlowActive}
                  markerEnd="url(#femnArrowAmber)"
                />
              </g>
            ))}

            <text x="118" y="38" fill="#67e8f9" fontSize="7.2" fontFamily="monospace" textAnchor="middle">
              Air/O₂
            </text>
            <text x="232" y="38" fill="#fde68a" fontSize="7.2" fontFamily="monospace" textAnchor="middle">
              CaCO₃ {feMn.limestoneDosingKgH.toFixed(0)} kg/h
            </text>

            {/* CL-451: Iron Thickener / Clarifier */}
            <polygon
              points="268,74 378,74 378,122 332,150 314,150 268,122"
              fill="url(#femnShell)"
              stroke={feMn.feClarifierRunning ? '#f59e0b' : '#ef4444'}
              strokeWidth="1.6"
            />
            <polygon
              points="271,82 375,82 375,120 331,146 315,146 271,120"
              fill="url(#femnIronBath)"
              opacity="0.7"
            />
            <text x="323" y="96" fill="#fcd34d" fontSize="8.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
              CL-451 Fe
            </text>
            <text x="323" y="112" fill="#ffffff" fontSize="8" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
              -{feMn.feRemovalPct.toFixed(1)}% Fe
            </text>
            <text x="323" y="126" fill={feCompliant ? '#6ee7b7' : '#fda4af'} fontSize="7.3" fontFamily="monospace" textAnchor="middle">
              {feMn.outletFePpm.toFixed(0)} ppm Fe
            </text>

            {/* Fe Sludge Bleed */}
            <AnimatedFlowPath
              d="M 323 150 L 323 200"
              stroke="#b45309"
              casingColor="#451a03"
              strokeWidth={2}
              dashArray="6 4"
              dashCycle={10}
              duration={sludgeDur}
              active={isFlowActive && feMn.feClarifierRunning}
              markerEnd="url(#femnArrowAmber)"
            />
            <text x="323" y="216" fill="#fbbf24" fontSize="7.2" fontFamily="monospace" textAnchor="middle">
              Fe(OH)₃ + Gypse
            </text>

            {/* Interstage Overflow CL-451 -> TK-453 */}
            <AnimatedFlowPath
              d="M 378 96 L 414 96"
              stroke="#22d3ee"
              casingColor="#0e7490"
              strokeWidth={2.5}
              dashArray="8 5"
              dashCycle={13}
              duration={liquidDur}
              active={isFlowActive && feMn.feClarifierRunning}
              markerEnd="url(#femnArrowCyan)"
            />

            {/* TK-453 & TK-454: Demanganization Reactors */}
            {[
              { id: 'TK-453', sub: 'SO₂/Air Mn', metric: `${feMn.so2AirDosingKgH.toFixed(0)} kg/h`, x: 416 },
              { id: 'TK-454', sub: 'Ca(OH)₂ pH', metric: `pH ${feMn.demanganizationCurrentPh.toFixed(2)}`, x: 510 },
            ].map((tk, i) => (
              <g key={tk.id}>
                <rect x={tk.x} y="66" width="76" height="82" rx="3" fill="url(#femnShell)" stroke="#22d3ee" strokeWidth="1.5" />
                <rect x={tk.x + 2} y="92" width="72" height="54" fill="url(#femnMnBath)" />
                <rect x={tk.x + 31} y="52" width="14" height="8" rx="1" fill="#334155" stroke="#10b981" strokeWidth="0.9" />
                <line x1={tk.x + 38} y1="60" x2={tk.x + 38} y2="136" stroke="#94a3b8" strokeWidth="1.6" />
                <line x1={tk.x + 22} y1="132" x2={tk.x + 54} y2="132" stroke="#67e8f9" strokeWidth="2" />
                {i === 0 && (
                  <AnimatedFlowPath
                    d={`M ${tk.x + 14} 42 L ${tk.x + 14} 136`}
                    stroke="#a5b4fc"
                    strokeWidth={1.5}
                    dashArray="5 4"
                    dashCycle={9}
                    duration={liquidDur * 0.9}
                    active={isFlowActive}
                  />
                )}
                {i === 1 && (
                  <AnimatedFlowPath
                    d={`M ${tk.x + 58} 42 L ${tk.x + 58} 70`}
                    stroke="#67e8f9"
                    strokeWidth={1.6}
                    dashArray="4 3"
                    dashCycle={7}
                    duration={liquidDur * 0.9}
                    active={isFlowActive}
                  />
                )}
                <text x={tk.x + 38} y="82" fill="#67e8f9" fontSize="8.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
                  {tk.id}
                </text>
                <text x={tk.x + 38} y="107" fill="#ffffff" fontSize="8" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
                  {tk.metric}
                </text>
                <text x={tk.x + 38} y="121" fill="#bae6fd" fontSize="7" fontFamily="monospace" textAnchor="middle">
                  {tk.sub}
                </text>
                <AnimatedFlowPath
                  d={`M ${tk.x + 76} 108 L ${tk.x + 92} 108`}
                  stroke="#22d3ee"
                  casingColor="#0e7490"
                  strokeWidth={2.2}
                  dashArray="6 4"
                  dashCycle={10}
                  duration={liquidDur}
                  active={isFlowActive}
                  markerEnd="url(#femnArrowCyan)"
                />
              </g>
            ))}

            <text x="448" y="38" fill="#a5b4fc" fontSize="7.2" fontFamily="monospace" textAnchor="middle">
              SO₂ / Air
            </text>
            <text x="568" y="38" fill="#67e8f9" fontSize="7.2" fontFamily="monospace" textAnchor="middle">
              Chaux {feMn.limeDosingKgH.toFixed(0)} kg/h
            </text>

            {/* CL-452: Manganese Thickener / Filter */}
            <polygon
              points="604,74 714,74 714,122 668,150 650,150 604,122"
              fill="url(#femnShell)"
              stroke={feMn.mnClarifierRunning ? '#22d3ee' : '#ef4444'}
              strokeWidth="1.6"
            />
            <polygon
              points="607,82 711,82 711,120 667,146 651,146 607,120"
              fill="url(#femnMnBath)"
              opacity="0.7"
            />
            <text x="659" y="96" fill="#67e8f9" fontSize="8.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
              CL-452 Mn
            </text>
            <text x="659" y="112" fill="#ffffff" fontSize="8" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
              -{feMn.mnRemovalPct.toFixed(1)}% Mn
            </text>
            <text x="659" y="126" fill={mnCompliant ? '#6ee7b7' : '#fda4af'} fontSize="7.3" fontFamily="monospace" textAnchor="middle">
              {feMn.outletMnPpm.toFixed(0)} ppm Mn
            </text>

            {/* Mn Sludge Bleed */}
            <AnimatedFlowPath
              d="M 659 150 L 659 200"
              stroke="#6366f1"
              casingColor="#312e81"
              strokeWidth={2}
              dashArray="6 4"
              dashCycle={10}
              duration={sludgeDur}
              active={isFlowActive && feMn.mnClarifierRunning}
              markerEnd="url(#femnArrowIndigo)"
            />
            <text x="659" y="216" fill="#a5b4fc" fontSize="7.2" fontFamily="monospace" textAnchor="middle">
              MnO₂ / Co {feMn.coCoPrecipitationLossPct.toFixed(1)}%
            </text>

            {/* Purified Co Outlet -> U-500 Cobalt */}
            <AnimatedFlowPath
              d="M 714 96 L 788 96"
              stroke="#818cf8"
              casingColor="#312e81"
              strokeWidth={3}
              dashArray="10 6"
              dashCycle={16}
              duration={liquidDur}
              active={isFlowActive && feMn.mnClarifierRunning}
              markerEnd="url(#femnArrowIndigo)"
            />
            <text x="754" y="84" fill="#c7d2fe" fontSize="8" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
              → U-500 Co
            </text>
            <text x="754" y="114" fill="#a5b4fc" fontSize="7.5" fontFamily="monospace" textAnchor="middle">
              {feMn.purifiedCoGl.toFixed(2)} g/L Co
            </text>

            {/* Combined Sludge Header */}
            <path d="M 323 224 L 659 224" stroke="#475569" strokeWidth="1" strokeDasharray="3 3" />
            <text x="491" y="238" fill="#cbd5e1" fontSize="7.5" fontFamily="monospace" textAnchor="middle">
              {isFr ? 'Boues Fe/Mn totales vers TSF' : 'Combined Fe/Mn Sludge to TSF'}: {feMn.feMnSludgeTpd.toFixed(1)} t/j
            </text>
          </svg>
        </div>

        {/* Interactive Controls & KPIs */}
        <div className="xl:col-span-5 space-y-3">
          <div className="bg-slate-950 border border-slate-800 rounded-lg p-3.5 space-y-3 font-mono text-xs">
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 block">
                <div className="flex justify-between">
                  <span className="text-slate-400">{isFr ? 'pH Déferrage' : 'De-ironing pH'}</span>
                  <span className="text-amber-300 font-bold tabular-nums">{feMn.deironingPhSetpoint.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={3.5}
                  max={4.7}
                  step={0.05}
                  value={feMn.deironingPhSetpoint}
                  onChange={e => updateFullPlant({ ironMnRemoval: { deironingPhSetpoint: Number(e.target.value) } })}
                  className="w-full accent-amber-400 cursor-pointer"
                />
              </label>

              <label className="space-y-1 block">
                <div className="flex justify-between">
                  <span className="text-slate-400">{isFr ? 'pH Démang.' : 'De-Mn pH'}</span>
                  <span className="text-cyan-300 font-bold tabular-nums">{feMn.demanganizationPhSetpoint.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={4.7}
                  max={6.1}
                  step={0.05}
                  value={feMn.demanganizationPhSetpoint}
                  onChange={e => updateFullPlant({ ironMnRemoval: { demanganizationPhSetpoint: Number(e.target.value) } })}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </label>

              <label className="space-y-1 block">
                <div className="flex justify-between">
                  <span className="text-slate-400">{isFr ? 'Air Oxydation' : 'Oxidation Air'}</span>
                  <span className="text-sky-300 font-bold tabular-nums">{feMn.airSpargingNm3h.toFixed(0)} Nm³/h</span>
                </div>
                <input
                  type="range"
                  min={200}
                  max={900}
                  step={10}
                  value={feMn.airSpargingNm3h}
                  onChange={e => updateFullPlant({ ironMnRemoval: { airSpargingNm3h: Number(e.target.value) } })}
                  className="w-full accent-sky-400 cursor-pointer"
                />
              </label>

              <label className="space-y-1 block">
                <div className="flex justify-between">
                  <span className="text-slate-400">{isFr ? 'Dosage SO₂/Air' : 'SO₂/Air Oxidant'}</span>
                  <span className="text-indigo-300 font-bold tabular-nums">{feMn.so2AirDosingKgH.toFixed(0)} kg/h</span>
                </div>
                <input
                  type="range"
                  min={80}
                  max={900}
                  step={10}
                  value={feMn.so2AirDosingKgH}
                  onChange={e => updateFullPlant({ ironMnRemoval: { so2AirDosingKgH: Number(e.target.value) } })}
                  className="w-full accent-indigo-400 cursor-pointer"
                />
              </label>

              <label className="space-y-1 block">
                <div className="flex justify-between">
                  <span className="text-slate-400">CaCO₃</span>
                  <span className="text-amber-200 font-bold tabular-nums">{feMn.limestoneDosingKgH.toFixed(0)} kg/h</span>
                </div>
                <input
                  type="range"
                  min={200}
                  max={3500}
                  step={25}
                  disabled={feMn.controlMode === 'AUTO'}
                  value={feMn.limestoneDosingKgH}
                  onChange={e => updateFullPlant({ ironMnRemoval: { limestoneDosingKgH: Number(e.target.value) } })}
                  className="w-full accent-amber-300 disabled:opacity-45"
                />
              </label>

              <label className="space-y-1 block">
                <div className="flex justify-between">
                  <span className="text-slate-400">Ca(OH)₂</span>
                  <span className="text-cyan-200 font-bold tabular-nums">{feMn.limeDosingKgH.toFixed(0)} kg/h</span>
                </div>
                <input
                  type="range"
                  min={100}
                  max={1800}
                  step={10}
                  disabled={feMn.controlMode === 'AUTO'}
                  value={feMn.limeDosingKgH}
                  onChange={e => updateFullPlant({ ironMnRemoval: { limeDosingKgH: Number(e.target.value) } })}
                  className="w-full accent-cyan-300 disabled:opacity-45"
                />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 font-mono text-xs tabular-nums">
            <div className="p-2.5 rounded bg-slate-950 border border-slate-800">
              <span className="text-slate-400 block">{isFr ? 'Fer Résiduel Sortie' : 'Outlet Iron Slip'}</span>
              <span className={`text-base font-bold ${feCompliant ? 'text-emerald-300' : 'text-rose-400'}`}>
                {feMn.outletFePpm.toFixed(1)} ppm Fe
              </span>
              <span className="text-[11px] text-slate-400 block">
                {isFr ? 'Élim.' : 'Rem.'} {feMn.feRemovalPct.toFixed(2)}% (Spec &lt; 30 ppm)
              </span>
            </div>

            <div className="p-2.5 rounded bg-slate-950 border border-slate-800">
              <span className="text-slate-400 block">{isFr ? 'Manganèse Résiduel' : 'Outlet Manganese'}</span>
              <span className={`text-base font-bold ${mnCompliant ? 'text-cyan-300' : 'text-rose-400'}`}>
                {feMn.outletMnPpm.toFixed(1)} ppm Mn
              </span>
              <span className="text-[11px] text-slate-400 block">
                {isFr ? 'Élim.' : 'Rem.'} {feMn.mnRemovalPct.toFixed(2)}% (Spec &lt; 75 ppm)
              </span>
            </div>

            <div className="p-2.5 rounded bg-slate-950 border border-slate-800">
              <span className="text-slate-400 block">{isFr ? 'Co-précipitation Co' : 'Co Co-Precipitation'}</span>
              <span className={`text-base font-bold ${feMn.coCoPrecipitationLossPct > 4 ? 'text-amber-300' : 'text-indigo-300'}`}>
                {feMn.coCoPrecipitationLossPct.toFixed(2)} %
              </span>
              <span className="text-[11px] text-slate-400 block">
                {isFr ? 'Vers U-500' : 'To U-500'}: {feMn.purifiedCoGl.toFixed(3)} g/L Co
              </span>
            </div>

            <div className="p-2.5 rounded bg-slate-950 border border-slate-800">
              <span className="text-slate-400 block">{isFr ? 'Boues Fe/Mn & Cu' : 'Fe/Mn Sludge & Cu'}</span>
              <span className="text-base font-bold text-slate-100">{feMn.feMnSludgeTpd.toFixed(1)} t/j</span>
              <span className="text-[11px] text-slate-400 block">
                Cu {isFr ? 'sortie' : 'out'}: {feMn.outletCuPpm.toFixed(1)} ppm
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
