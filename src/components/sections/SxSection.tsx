import React, { useState } from 'react';
import { useSimulation } from '../../context/SimulationContext';
import { createDefaultFullPlantState } from '../../simulation/defaultState';
import { SxStageDetail } from '../../types/process';
import { Droplets, ArrowRight, Power } from 'lucide-react';
import { AnimatedFlowPath } from '../pfd/AnimatedFlowPath';

type SxCircuitTab = 'cu' | 'flotation' | 'cobalt' | 'combined';

export const SxSection: React.FC = () => {
  const { state, language, updateFullPlant } = useSimulation();
  const isFr = language === 'fr';
  const [activeCircuit, setActiveCircuit] = useState<SxCircuitTab>('cu');

  const defaults = createDefaultFullPlantState();
  const sx = state.fullPlant.sx;
  const copperStages = sx.copperStages ?? defaults.sx.copperStages!;
  const flotSx = sx.flotationSx ?? defaults.sx.flotationSx!;
  const cobaltSx = sx.cobaltSx ?? defaults.sx.cobaltSx!;
  const cobalt = state.fullPlant.cobalt;
  const ew = state.fullPlant.ew;

  const recycleFlow = Math.max(0, sx.raffinateFlowM3h - (state.fullPlant.ironMnRemoval?.inflowM3h ?? 0));
  const totalCuSxTph = sx.totalCuTransferredTph ?? sx.cuTransferredTph + flotSx.cuTransferredTph;
  const simSpeed = Math.max(0.5, Math.min(3, state.speedMultiplier || 1));
  const isFlowActive = state.isRunning;
  const liquidDur = 1.0 / simSpeed;
  const orgDur = 1.15 / simSpeed;

  const renderStagesTable = (stages: SxStageDetail[], metalUnit: 'Cu' | 'Co') => (
    <div className="bg-slate-950 border border-slate-800 rounded-lg overflow-x-auto">
      <table className="w-full text-left font-mono text-[11px] border-collapse tabular-nums">
        <thead>
          <tr className="bg-slate-900/90 border-b border-slate-800 text-slate-400">
            <th className="py-1.5 px-2.5">{isFr ? 'Étage' : 'Stage'}</th>
            <th className="py-1.5 px-2.5">{isFr ? 'Opération' : 'Operation'}</th>
            <th className="py-1.5 px-2.5 text-right">O/A</th>
            <th className="py-1.5 px-2.5 text-right">{isFr ? 'Aq In → Out' : 'Aq In → Out'}</th>
            <th className="py-1.5 px-2.5 text-right">{isFr ? 'Org In → Out' : 'Org In → Out'}</th>
            <th className="py-1.5 px-2.5 text-right">{isFr ? 'Eff. Étage' : 'Stage Eff.'}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/70">
          {stages.map(st => {
            const badgeCls =
              st.stageType === 'EXTRACTION'
                ? 'text-emerald-300'
                : st.stageType === 'SCRUBBING'
                ? 'text-amber-300'
                : 'text-cyan-300';
            return (
              <tr key={st.stageId} className="hover:bg-slate-900/50">
                <td className={`py-1.5 px-2.5 font-bold whitespace-nowrap ${badgeCls}`}>{st.stageId}</td>
                <td className="py-1.5 px-2.5 text-slate-300">{isFr ? st.nameFr : st.nameEn}</td>
                <td className="py-1.5 px-2.5 text-right text-slate-300">{st.oaRatio.toFixed(2)}</td>
                <td className="py-1.5 px-2.5 text-right text-slate-200 whitespace-nowrap">
                  {st.aqInGl.toFixed(2)} → <span className="text-emerald-300 font-semibold">{st.aqOutGl.toFixed(2)}</span> g/L {metalUnit}
                </td>
                <td className="py-1.5 px-2.5 text-right text-slate-200 whitespace-nowrap">
                  {st.orgInGl.toFixed(2)} → <span className="text-amber-300 font-semibold">{st.orgOutGl.toFixed(2)}</span> g/L {metalUnit}
                </td>
                <td className="py-1.5 px-2.5 text-right font-bold text-cyan-300">{st.efficiencyPct.toFixed(1)}%</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );

  return (
    <section
      aria-label="Solvent Extraction Cu Flotation Cobalt U-300 U-300F U-510"
      className="bg-slate-900 border border-slate-800 rounded-lg p-4 space-y-4 text-slate-100"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
            <Droplets className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 font-mono flex-wrap">
              <h3 className="text-sm font-bold text-slate-100">
                {isFr
                  ? 'EXTRACTION PAR SOLVANT MULTI-CIRCUITS — Cu (U-300) · Flottation (U-300F) · Cobalt (U-510)'
                  : 'MULTI-CIRCUIT SOLVENT EXTRACTION — Cu (U-300) · Flotation (U-300F) · Cobalt (U-510)'}
              </h3>
              <span className="text-xs text-slate-400">·</span>
              <span className="text-xs font-bold text-emerald-300 tabular-nums">
                Total SX → EW: {totalCuSxTph.toFixed(2)} t/h Cu · Co-SX → U-500: {cobaltSx.coTransferredKgH.toFixed(1)} kg/h Co
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {isFr
                ? 'Étages d’Extraction (E1/E2), Lavage (W1) et Stripping (S1/S2) pour Cu PLS, Concentré Flottation et Cobalt Cyanex 272'
                : 'Extraction (E1/E2), Scrubbing (W1) & Stripping (S1/S2) stages across Main PLS Cu, Flotation Conc., and Cyanex 272 Cobalt'}
            </p>
          </div>
        </div>

        {/* Sub-circuit Selector Tabs */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-950 rounded border border-slate-800 font-mono text-xs">
          {(
            [
              { id: 'cu', labelFr: `Cu-SX U-300 (${sx.cuTransferredTph.toFixed(2)} t/h)`, labelEn: `Cu-SX U-300 (${sx.cuTransferredTph.toFixed(2)} t/h)` },
              { id: 'flotation', labelFr: `Flot-SX U-300F (${flotSx.cuTransferredTph.toFixed(2)} t/h)`, labelEn: `Flot-SX U-300F (${flotSx.cuTransferredTph.toFixed(2)} t/h)` },
              { id: 'cobalt', labelFr: `Co-SX U-510 (${cobaltSx.coTransferredKgH.toFixed(0)} kg/h)`, labelEn: `Co-SX U-510 (${cobaltSx.coTransferredKgH.toFixed(0)} kg/h)` },
              { id: 'combined', labelFr: 'Vue 3 Circuits', labelEn: '3-Circuit Overview' },
            ] as const
          ).map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveCircuit(tab.id)}
              className={`px-2.5 py-1 rounded font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeCircuit === tab.id
                  ? 'bg-emerald-500 text-slate-950 font-bold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {isFr ? tab.labelFr : tab.labelEn}
            </button>
          ))}
        </div>
      </div>

      {/* CIRCUIT 1: MAIN COPPER SX (U-300) */}
      {activeCircuit === 'cu' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
            <div className="xl:col-span-7 bg-[#070B14] border border-slate-800 rounded-lg p-3 overflow-hidden">
              <svg viewBox="0 0 760 250" preserveAspectRatio="xMidYMid meet" className="w-full h-auto max-h-[300px] select-none">
                <defs>
                  <pattern id="sxCadGrid" width="20" height="20" patternUnits="userSpaceOnUse">
                    <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1e293b" strokeWidth="0.45" strokeOpacity="0.45" />
                  </pattern>
                  <linearGradient id="sxOrgLayer" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.32" />
                    <stop offset="100%" stopColor="#b45309" stopOpacity="0.20" />
                  </linearGradient>
                  <linearGradient id="sxAqLayer" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#065f46" stopOpacity="0.35" />
                  </linearGradient>
                  <linearGradient id="sxElecLayer" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="#0e7490" stopOpacity="0.42" />
                  </linearGradient>
                  <marker id="sxArrowGreen" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                    <path d="M 0 1 L 8 5 L 0 9 z" fill="#34d399" />
                  </marker>
                  <marker id="sxArrowAmber" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                    <path d="M 0 1 L 8 5 L 0 9 z" fill="#f59e0b" />
                  </marker>
                  <marker id="sxArrowCyan" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                    <path d="M 0 1 L 8 5 L 0 9 z" fill="#22d3ee" />
                  </marker>
                  <marker id="sxArrowIndigo" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                    <path d="M 0 1 L 8 5 L 0 9 z" fill="#818cf8" />
                  </marker>
                </defs>

                <rect x="2" y="2" width="756" height="246" rx="4" fill="#070B14" stroke="#1e293b" strokeWidth="1" />
                <rect x="4" y="4" width="752" height="242" fill="url(#sxCadGrid)" />

                {/* PLS Inlet */}
                <AnimatedFlowPath
                  d="M 14 110 L 82 110"
                  stroke="#34d399"
                  casingColor="#065f46"
                  strokeWidth={3}
                  dashArray="10 6"
                  dashCycle={16}
                  duration={liquidDur}
                  active={isFlowActive}
                  markerEnd="url(#sxArrowGreen)"
                />
                <text x="48" y="88" fill="#6ee7b7" fontSize="8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                  BP-PLS (P-701)
                </text>
                <text x="48" y="100" fill="#a7f3d0" fontSize="8" textAnchor="middle" fontFamily="monospace">
                  {sx.plsInflowM3h.toFixed(0)} m³/h
                </text>
                <text x="48" y="124" fill="#6ee7b7" fontSize="7.5" textAnchor="middle" fontFamily="monospace">
                  {sx.plsCuGl.toFixed(1)} g/L Cu
                </text>

                {/* E-1 */}
                <rect x="84" y="72" width="110" height="76" rx="3" fill="#0b1120" stroke="#34d399" strokeWidth="1.6" />
                <rect x="86" y="74" width="106" height="28" fill="url(#sxOrgLayer)" />
                <rect x="86" y="102" width="106" height="44" fill="url(#sxAqLayer)" />
                <text x="139" y="91" fill="#fcd34d" fontSize="9" fontWeight="bold" textAnchor="middle" fontFamily="monospace">E-1 EXTR.</text>
                <text x="139" y="117" fill="#cbd5e1" fontSize="7.5" textAnchor="middle" fontFamily="monospace">
                  LO {(sx.loadedOrganicCuGl ?? 11.4).toFixed(1)} g/L
                </text>
                <text x="139" y="135" fill="#6ee7b7" fontSize="7.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                  Aq {copperStages[0]?.aqOutGl.toFixed(2)} g/L
                </text>

                <AnimatedFlowPath
                  d="M 194 124 L 218 124"
                  stroke="#34d399"
                  casingColor="#065f46"
                  strokeWidth={2.4}
                  dashArray="7 4"
                  dashCycle={11}
                  duration={liquidDur}
                  active={isFlowActive}
                  markerEnd="url(#sxArrowGreen)"
                />

                {/* E-2 */}
                <rect x="220" y="72" width="110" height="76" rx="3" fill="#0b1120" stroke="#34d399" strokeWidth="1.6" />
                <rect x="222" y="74" width="106" height="28" fill="url(#sxOrgLayer)" />
                <rect x="222" y="102" width="106" height="44" fill="url(#sxAqLayer)" />
                <text x="275" y="91" fill="#fcd34d" fontSize="9" fontWeight="bold" textAnchor="middle" fontFamily="monospace">E-2 EXTR.</text>
                <text x="275" y="117" fill="#cbd5e1" fontSize="7.5" textAnchor="middle" fontFamily="monospace">
                  O/A {sx.oaRatio.toFixed(2)}
                </text>
                <text x="275" y="135" fill="#a5b4fc" fontSize="7.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                  Raf {sx.raffinateCuGl.toFixed(2)} g/L
                </text>

                {/* Raffinate split */}
                <AnimatedFlowPath
                  d="M 275 148 L 275 205 L 110 205"
                  stroke="#38bdf8"
                  casingColor="#075985"
                  strokeWidth={2.2}
                  dashArray="9 5"
                  dashCycle={14}
                  duration={liquidDur}
                  active={isFlowActive}
                  markerEnd="url(#sxArrowCyan)"
                />
                <text x="188" y="198" fill="#7dd3fc" fontSize="7.5" textAnchor="middle" fontFamily="monospace">
                  BP-RAF → Leach: {recycleFlow.toFixed(0)} m³/h
                </text>
                <AnimatedFlowPath
                  d="M 275 148 L 275 228 L 490 228"
                  stroke="#818cf8"
                  casingColor="#312e81"
                  strokeWidth={2.4}
                  dashArray="9 5"
                  dashCycle={14}
                  duration={liquidDur}
                  active={isFlowActive}
                  markerEnd="url(#sxArrowIndigo)"
                />
                <text x="392" y="221" fill="#a5b4fc" fontSize="7.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                  BP-RAF ({sx.raffinateBleedPct.toFixed(0)}%) → U-450/U-510: {cobaltSx.inflowM3h.toFixed(0)} m³/h
                </text>

                {/* Loaded Organic -> W-1 */}
                <AnimatedFlowPath
                  d="M 220 86 L 196 86"
                  stroke="#f59e0b"
                  casingColor="#78350f"
                  strokeWidth={2.2}
                  dashArray="7 4"
                  dashCycle={11}
                  duration={orgDur}
                  active={isFlowActive}
                  markerEnd="url(#sxArrowAmber)"
                />
                <AnimatedFlowPath
                  d="M 139 72 L 139 34 L 395 34 L 395 70"
                  stroke="#f59e0b"
                  casingColor="#78350f"
                  strokeWidth={2.6}
                  dashArray="10 6"
                  dashCycle={16}
                  duration={orgDur}
                  active={isFlowActive}
                  markerEnd="url(#sxArrowAmber)"
                />
                <text x="270" y="25" fill="#fcd34d" fontSize="8.2" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                  ORGANIQUE CHARGÉ ({(sx.loadedOrganicCuGl ?? 11.4).toFixed(1)} g/L Cu)
                </text>

                {/* W-1 Scrub */}
                <rect x="355" y="72" width="84" height="76" rx="3" fill="#0b1120" stroke="#fbbf24" strokeWidth="1.5" />
                <rect x="357" y="74" width="80" height="28" fill="url(#sxOrgLayer)" />
                <text x="397" y="91" fill="#fde68a" fontSize="8.8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">W-1 SCRUB</text>
                <text x="397" y="117" fill="#94a3b8" fontSize="7.5" textAnchor="middle" fontFamily="monospace">Fe/Cl⁻ Wash</text>
                <text x="397" y="135" fill="#cbd5e1" fontSize="7.5" textAnchor="middle" fontFamily="monospace">99.1% Sel.</text>

                <AnimatedFlowPath
                  d="M 439 92 L 463 92"
                  stroke="#f59e0b"
                  casingColor="#78350f"
                  strokeWidth={2.5}
                  dashArray="7 4"
                  dashCycle={11}
                  duration={orgDur}
                  active={isFlowActive}
                  markerEnd="url(#sxArrowAmber)"
                />

                {/* S-1 Stripping */}
                <rect x="465" y="72" width="102" height="76" rx="3" fill="#0b1120" stroke="#22d3ee" strokeWidth="1.6" />
                <rect x="467" y="74" width="98" height="28" fill="url(#sxOrgLayer)" />
                <rect x="467" y="102" width="98" height="44" fill="url(#sxElecLayer)" />
                <text x="516" y="91" fill="#67e8f9" fontSize="8.8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">S-1 STRIP</text>
                <text x="516" y="117" fill="#ffffff" fontSize="8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                  {sx.cuTransferredTph.toFixed(2)} t/h
                </text>
                <text x="516" y="135" fill="#bae6fd" fontSize="7.5" textAnchor="middle" fontFamily="monospace">
                  Adv {sx.advanceElectrolyteCuGl.toFixed(0)} g/L
                </text>

                <AnimatedFlowPath
                  d="M 567 92 L 591 92"
                  stroke="#f59e0b"
                  casingColor="#78350f"
                  strokeWidth={2.2}
                  dashArray="7 4"
                  dashCycle={11}
                  duration={orgDur}
                  active={isFlowActive}
                  markerEnd="url(#sxArrowAmber)"
                />

                {/* S-2 Stripping */}
                <rect x="593" y="72" width="102" height="76" rx="3" fill="#0b1120" stroke="#22d3ee" strokeWidth="1.6" />
                <rect x="595" y="74" width="98" height="28" fill="url(#sxOrgLayer)" />
                <rect x="595" y="102" width="98" height="44" fill="url(#sxElecLayer)" />
                <text x="644" y="91" fill="#67e8f9" fontSize="8.8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">S-2 STRIP</text>
                <text x="644" y="117" fill="#cbd5e1" fontSize="7.5" textAnchor="middle" fontFamily="monospace">
                  H⁺ {(sx.strippingAcidGl ?? 175).toFixed(0)} g/L
                </text>
                <text x="644" y="135" fill="#fde68a" fontSize="7.5" textAnchor="middle" fontFamily="monospace">
                  BO {(sx.barrenOrganicCuGl ?? 2.1).toFixed(2)} g/L
                </text>

                {/* Barren Organic Return S-2 -> E-2 */}
                <AnimatedFlowPath
                  d="M 644 148 L 644 172 L 296 172 L 296 150"
                  stroke="#f59e0b"
                  casingColor="#78350f"
                  strokeWidth={2.2}
                  dashArray="9 5"
                  dashCycle={14}
                  duration={orgDur}
                  active={isFlowActive}
                  markerEnd="url(#sxArrowAmber)"
                />
                <text x="476" y="166" fill="#fbbf24" fontSize="7.6" textAnchor="middle" fontFamily="monospace">
                  ORGANIQUE PAUVRE ({(sx.barrenOrganicCuGl ?? 2.1).toFixed(2)} g/L Cu) → E-2
                </text>

                {/* Advance & Spent Electrolyte */}
                <AnimatedFlowPath
                  d="M 695 126 L 748 126"
                  stroke="#22d3ee"
                  casingColor="#0e7490"
                  strokeWidth={2.8}
                  dashArray="9 5"
                  dashCycle={14}
                  duration={liquidDur}
                  active={isFlowActive}
                  markerEnd="url(#sxArrowCyan)"
                />
                <text x="724" y="116" fill="#67e8f9" fontSize="7.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">→ EW</text>
                <AnimatedFlowPath
                  d="M 748 84 L 697 84"
                  stroke="#94a3b8"
                  casingColor="#334155"
                  strokeWidth={2}
                  dashArray="7 4"
                  dashCycle={11}
                  duration={liquidDur}
                  active={isFlowActive}
                  markerEnd="url(#sxArrowCyan)"
                />
                <text x="723" y="76" fill="#94a3b8" fontSize="7.2" textAnchor="middle" fontFamily="monospace">Spent</text>
              </svg>
            </div>

            {/* Cu-SX Extraction + Stripping Sliders */}
            <div className="xl:col-span-5 space-y-3">
              <div className="space-y-3 bg-slate-950 p-3.5 rounded-lg border border-slate-800 font-mono text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-400">{isFr ? 'Consigne Ext. Cu' : 'Cu Ext. Target'}</span>
                      <span className="text-emerald-300 font-bold tabular-nums">{sx.extractionEfficiencyPct.toFixed(1)}%</span>
                    </div>
                    <input
                      type="range"
                      min="82"
                      max="98"
                      step="0.2"
                      value={sx.extractionEfficiencyPct}
                      onChange={e => updateFullPlant({ sx: { extractionEfficiencyPct: parseFloat(e.target.value) } })}
                      className="w-full accent-emerald-400 cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-400">{isFr ? 'Bleed vers Co' : 'Bleed to Co'}</span>
                      <span className="text-indigo-300 font-bold tabular-nums">{sx.raffinateBleedPct.toFixed(0)}%</span>
                    </div>
                    <input
                      type="range"
                      min="15"
                      max="85"
                      step="1"
                      value={sx.raffinateBleedPct}
                      onChange={e => updateFullPlant({ sx: { raffinateBleedPct: parseFloat(e.target.value) } })}
                      className="w-full accent-indigo-400 cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-400">O/A Extraction</span>
                      <span className="text-cyan-300 font-bold tabular-nums">{sx.oaRatio.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min="0.9"
                      max="1.5"
                      step="0.05"
                      value={sx.oaRatio}
                      onChange={e => updateFullPlant({ sx: { oaRatio: parseFloat(e.target.value) } })}
                      className="w-full accent-cyan-400 cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-400">LIX 984N (% v/v)</span>
                      <span className="text-amber-300 font-bold tabular-nums">{sx.extractantVolPct.toFixed(0)}%</span>
                    </div>
                    <input
                      type="range"
                      min="14"
                      max="28"
                      step="1"
                      value={sx.extractantVolPct}
                      onChange={e => updateFullPlant({ sx: { extractantVolPct: parseFloat(e.target.value) } })}
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-400">{isFr ? 'Acide Strip (g/L)' : 'Strip H₂SO₄ (g/L)'}</span>
                      <span className="text-cyan-300 font-bold tabular-nums">{(sx.strippingAcidGl ?? 175).toFixed(0)}</span>
                    </div>
                    <input
                      type="range"
                      min="135"
                      max="205"
                      step="5"
                      value={sx.strippingAcidGl ?? 175}
                      onChange={e => updateFullPlant({ sx: { strippingAcidGl: parseFloat(e.target.value) } })}
                      className="w-full accent-cyan-400 cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-400">O/A Stripping</span>
                      <span className="text-sky-300 font-bold tabular-nums">{(sx.stripOaRatio ?? 1.25).toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min="0.9"
                      max="1.6"
                      step="0.05"
                      value={sx.stripOaRatio ?? 1.25}
                      onChange={e => updateFullPlant({ sx: { stripOaRatio: parseFloat(e.target.value) } })}
                      className="w-full accent-sky-400 cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 font-mono text-xs tabular-nums">
                <div className="p-2.5 rounded bg-slate-950 border border-slate-800">
                  <span className="text-slate-400 block">{isFr ? 'Cu Strippé U-300 → EW' : 'U-300 Stripped → EW'}</span>
                  <span className="text-base font-bold text-amber-300">{sx.cuTransferredTph.toFixed(2)} t/h Cu</span>
                  <span className="text-[11px] text-slate-400 block">Strip Eff: {(sx.stripEfficiencyPct ?? 98.2).toFixed(1)}%</span>
                </div>
                <div className="p-2.5 rounded bg-slate-950 border border-slate-800">
                  <span className="text-slate-400 block">{isFr ? 'Raffinat Mixte BP-RAF' : 'Mixed BP-RAF Raffinate'}</span>
                  <span className="text-base font-bold text-indigo-300 flex items-center gap-1">
                    <span>{sx.raffinateCoGl.toFixed(2)} g/L Co</span>
                    <ArrowRight className="w-3 h-3" />
                  </span>
                  <span className="text-[11px] text-slate-400 block">Cu {sx.raffinateCuGl.toFixed(2)} g/L · {sx.raffinateAcidGl.toFixed(1)} g/L H⁺</span>
                </div>
              </div>
            </div>
          </div>

          {renderStagesTable(copperStages, 'Cu')}
        </div>
      )}

      {/* CIRCUIT 2: FLOTATION CONCENTRATE SX (U-300F) */}
      {activeCircuit === 'flotation' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2.5 font-mono text-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-teal-300">U-300F · FLOTATION CONCENTRATE FLASH-LEACH & SX (LIX 984N High-Grade)</span>
              <span className="text-slate-500">·</span>
              <span className="text-slate-300 tabular-nums">
                {flotSx.concentrateFeedTph.toFixed(1)} t/h conc. → {flotSx.inflowM3h.toFixed(1)} m³/h @ {flotSx.inflowCuGl.toFixed(2)} g/L Cu, {flotSx.inflowCoGl.toFixed(2)} g/L Co
              </span>
            </div>
            <button
              type="button"
              onClick={() => updateFullPlant({ sx: { flotationSx: { ...flotSx, enabled: !flotSx.enabled } } })}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded font-semibold border whitespace-nowrap shrink-0 ${
                flotSx.enabled
                  ? 'bg-teal-600/20 text-teal-300 border-teal-500/40'
                  : 'bg-slate-800 text-slate-400 border-slate-700'
              }`}
            >
              <Power className="w-3.5 h-3.5" />
              <span>{flotSx.enabled ? 'U-300F ACTIVE' : 'U-300F OFF'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
            <div className="xl:col-span-7">
              {renderStagesTable(flotSx.stages, 'Cu')}
            </div>

            <div className="xl:col-span-5 space-y-3">
              <div className="space-y-3 bg-slate-950 p-3.5 rounded-lg border border-slate-800 font-mono text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-400">O/A Flot-SX</span>
                      <span className="text-teal-300 font-bold tabular-nums">{flotSx.oaRatio.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min="0.9"
                      max="1.7"
                      step="0.05"
                      value={flotSx.oaRatio}
                      onChange={e => updateFullPlant({ sx: { flotationSx: { ...flotSx, oaRatio: parseFloat(e.target.value) } } })}
                      className="w-full accent-teal-400 cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-400">LIX 984N (% v/v)</span>
                      <span className="text-amber-300 font-bold tabular-nums">{flotSx.extractantVolPct.toFixed(0)}%</span>
                    </div>
                    <input
                      type="range"
                      min="18"
                      max="34"
                      step="1"
                      value={flotSx.extractantVolPct}
                      onChange={e => updateFullPlant({ sx: { flotationSx: { ...flotSx, extractantVolPct: parseFloat(e.target.value) } } })}
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-400">{isFr ? 'Acide Strip (g/L)' : 'Strip H₂SO₄ (g/L)'}</span>
                      <span className="text-cyan-300 font-bold tabular-nums">{flotSx.strippingAcidGl.toFixed(0)}</span>
                    </div>
                    <input
                      type="range"
                      min="145"
                      max="215"
                      step="5"
                      value={flotSx.strippingAcidGl}
                      onChange={e => updateFullPlant({ sx: { flotationSx: { ...flotSx, strippingAcidGl: parseFloat(e.target.value) } } })}
                      className="w-full accent-cyan-400 cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-400">O/A Stripping</span>
                      <span className="text-sky-300 font-bold tabular-nums">{flotSx.stripOaRatio.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min="1.0"
                      max="1.8"
                      step="0.05"
                      value={flotSx.stripOaRatio}
                      onChange={e => updateFullPlant({ sx: { flotationSx: { ...flotSx, stripOaRatio: parseFloat(e.target.value) } } })}
                      className="w-full accent-sky-400 cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 font-mono text-xs tabular-nums">
                <div className="p-2.5 rounded bg-slate-950 border border-slate-800">
                  <span className="text-slate-400 block">{isFr ? 'Cu Transféré vers EW' : 'Cu Stripped to EW'}</span>
                  <span className="text-base font-bold text-teal-300">{flotSx.cuTransferredTph.toFixed(2)} t/h Cu</span>
                  <span className="text-[11px] text-slate-400 block">
                    Ext {flotSx.extractionEfficiencyPct.toFixed(1)}% · Strip {flotSx.stripEfficiencyPct.toFixed(1)}%
                  </span>
                </div>
                <div className="p-2.5 rounded bg-slate-950 border border-slate-800">
                  <span className="text-slate-400 block">{isFr ? 'Raffinat Co → BP-RAF' : 'Co Raffinate → BP-RAF'}</span>
                  <span className="text-base font-bold text-indigo-300">{flotSx.raffinateFlowM3h.toFixed(1)} m³/h</span>
                  <span className="text-[11px] text-slate-400 block">
                    Co {flotSx.raffinateCoGl.toFixed(2)} g/L · Cu {flotSx.raffinateCuGl.toFixed(2)} g/L
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CIRCUIT 3: COBALT SELECTIVE SX (U-510 CYANEX 272) */}
      {activeCircuit === 'cobalt' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2.5 font-mono text-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-indigo-300">U-510 · COBALT SELECTIVE SX (CYANEX 272 · {cobaltSx.extractantVolPct.toFixed(0)}% v/v)</span>
              <span className="text-slate-500">·</span>
              <span className="text-slate-300 tabular-nums">
                U-450 Feed: {cobaltSx.inflowM3h.toFixed(1)} m³/h ({cobaltSx.inflowCoGl.toFixed(2)} g/L) → Strip: {cobaltSx.stripLiquorFlowM3h.toFixed(1)} m³/h @ {cobaltSx.stripLiquorCoGl.toFixed(1)} g/L Co
              </span>
            </div>
            <button
              type="button"
              onClick={() => updateFullPlant({ sx: { cobaltSx: { ...cobaltSx, enabled: !cobaltSx.enabled } } })}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded font-semibold border whitespace-nowrap shrink-0 ${
                cobaltSx.enabled
                  ? 'bg-indigo-600/20 text-indigo-300 border-indigo-500/40'
                  : 'bg-amber-600/20 text-amber-300 border-amber-500/40'
              }`}
            >
              <Power className="w-3.5 h-3.5" />
              <span>{cobaltSx.enabled ? 'U-510 Co-SX ACTIVE' : 'BYPASS (Direct U-500)'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
            <div className="xl:col-span-7">
              {renderStagesTable(cobaltSx.stages, 'Co')}
            </div>

            <div className="xl:col-span-5 space-y-3">
              <div className="space-y-3 bg-slate-950 p-3.5 rounded-lg border border-slate-800 font-mono text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-400">Cyanex 272 (% v/v)</span>
                      <span className="text-indigo-300 font-bold tabular-nums">{cobaltSx.extractantVolPct.toFixed(0)}%</span>
                    </div>
                    <input
                      type="range"
                      min="10"
                      max="22"
                      step="1"
                      value={cobaltSx.extractantVolPct}
                      onChange={e => updateFullPlant({ sx: { cobaltSx: { ...cobaltSx, extractantVolPct: parseFloat(e.target.value) } } })}
                      className="w-full accent-indigo-400 cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-400">O/A Co-SX</span>
                      <span className="text-cyan-300 font-bold tabular-nums">{cobaltSx.oaRatio.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min="0.9"
                      max="1.7"
                      step="0.05"
                      value={cobaltSx.oaRatio}
                      onChange={e => updateFullPlant({ sx: { cobaltSx: { ...cobaltSx, oaRatio: parseFloat(e.target.value) } } })}
                      className="w-full accent-cyan-400 cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-400">{isFr ? 'pH Extraction Co' : 'Co Ext. pH'}</span>
                      <span className="text-emerald-300 font-bold tabular-nums">{cobaltSx.operatingPh.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min="4.4"
                      max="5.8"
                      step="0.05"
                      value={cobaltSx.operatingPh}
                      onChange={e => updateFullPlant({ sx: { cobaltSx: { ...cobaltSx, operatingPh: parseFloat(e.target.value) } } })}
                      className="w-full accent-emerald-400 cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-400">{isFr ? 'Acide Strip (g/L)' : 'Strip H₂SO₄ (g/L)'}</span>
                      <span className="text-amber-300 font-bold tabular-nums">{cobaltSx.strippingAcidGl.toFixed(0)}</span>
                    </div>
                    <input
                      type="range"
                      min="125"
                      max="200"
                      step="5"
                      value={cobaltSx.strippingAcidGl}
                      onChange={e => updateFullPlant({ sx: { cobaltSx: { ...cobaltSx, strippingAcidGl: parseFloat(e.target.value) } } })}
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 font-mono text-xs tabular-nums">
                <div className="p-2.5 rounded bg-slate-950 border border-slate-800">
                  <span className="text-slate-400 block">{isFr ? 'Co Transféré → U-500' : 'Co Stripped → U-500'}</span>
                  <span className="text-base font-bold text-indigo-300">{cobaltSx.coTransferredKgH.toFixed(1)} kg/h Co</span>
                  <span className="text-[11px] text-slate-400 block">
                    Ext {cobaltSx.coExtractionEfficiencyPct.toFixed(1)}% · Strip {cobaltSx.coStripEfficiencyPct.toFixed(1)}%
                  </span>
                </div>
                <div className="p-2.5 rounded bg-slate-950 border border-slate-800">
                  <span className="text-slate-400 block">{isFr ? 'Liqueur Riche → Co(OH)₂' : 'Concentrated Co Strip'}</span>
                  <span className="text-base font-bold text-emerald-300">{cobaltSx.stripLiquorCoGl.toFixed(1)} g/L Co</span>
                  <span className="text-[11px] text-slate-400 block">
                    Raf {cobaltSx.raffinateCoGl.toFixed(3)} g/L · {cobalt.coMetalProductionTpd.toFixed(2)} t/j Co
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* COMBINED 3-CIRCUIT OVERVIEW */}
      {activeCircuit === 'combined' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 font-mono text-xs tabular-nums">
          <div className="p-3.5 rounded-lg bg-slate-950 border border-emerald-500/30 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-emerald-300">U-300 · Cu-SX (LIX 984N)</span>
              <span className="text-slate-400">{sx.plsInflowM3h.toFixed(0)} m³/h PLS</span>
            </div>
            <div className="text-slate-300 space-y-1 text-[11px]">
              <div className="flex justify-between"><span>{isFr ? 'Extraction E1/E2' : 'Extraction E1/E2'}:</span><strong className="text-emerald-300">{sx.extractionEfficiencyPct.toFixed(1)}%</strong></div>
              <div className="flex justify-between"><span>{isFr ? 'Stripping S1/S2' : 'Stripping S1/S2'}:</span><strong className="text-cyan-300">{(sx.stripEfficiencyPct ?? 98.2).toFixed(1)}%</strong></div>
              <div className="flex justify-between"><span>Cu → U-400 EW:</span><strong className="text-amber-300">{sx.cuTransferredTph.toFixed(2)} t/h</strong></div>
              <div className="flex justify-between"><span>{isFr ? 'Raffinat → BP-RAF' : 'Raffinate → BP-RAF'}:</span><span>{sx.raffinateCuGl.toFixed(2)} g/L Cu</span></div>
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-slate-950 border border-teal-500/30 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-teal-300">U-300F · Flotation-SX</span>
              <span className={flotSx.enabled ? 'text-teal-300' : 'text-slate-500'}>{flotSx.enabled ? 'ACTIVE' : 'OFF'}</span>
            </div>
            <div className="text-slate-300 space-y-1 text-[11px]">
              <div className="flex justify-between"><span>{isFr ? 'Extraction FL-E1/E2' : 'Extraction FL-E1/E2'}:</span><strong className="text-teal-300">{flotSx.extractionEfficiencyPct.toFixed(1)}%</strong></div>
              <div className="flex justify-between"><span>{isFr ? 'Stripping FL-S1/S2' : 'Stripping FL-S1/S2'}:</span><strong className="text-cyan-300">{flotSx.stripEfficiencyPct.toFixed(1)}%</strong></div>
              <div className="flex justify-between"><span>Cu → U-400 EW:</span><strong className="text-amber-300">{flotSx.cuTransferredTph.toFixed(2)} t/h</strong></div>
              <div className="flex justify-between"><span>{isFr ? 'Co Raff. → BP-RAF' : 'Co Raff. → BP-RAF'}:</span><strong className="text-indigo-300">{flotSx.raffinateCoGl.toFixed(2)} g/L Co</strong></div>
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-slate-950 border border-indigo-500/30 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-indigo-300">U-510 · Co-SX (Cyanex 272)</span>
              <span className={cobaltSx.enabled ? 'text-indigo-300' : 'text-amber-300'}>{cobaltSx.enabled ? 'ACTIVE' : 'BYPASS'}</span>
            </div>
            <div className="text-slate-300 space-y-1 text-[11px]">
              <div className="flex justify-between"><span>{isFr ? 'Extraction Co-E1/E2' : 'Extraction Co-E1/E2'}:</span><strong className="text-indigo-300">{cobaltSx.coExtractionEfficiencyPct.toFixed(1)}%</strong></div>
              <div className="flex justify-between"><span>{isFr ? 'Stripping Co-S1/S2' : 'Stripping Co-S1/S2'}:</span><strong className="text-cyan-300">{cobaltSx.coStripEfficiencyPct.toFixed(1)}%</strong></div>
              <div className="flex justify-between"><span>Co → U-500 Co(OH)₂:</span><strong className="text-emerald-300">{cobaltSx.coTransferredKgH.toFixed(1)} kg/h</strong></div>
              <div className="flex justify-between"><span>{isFr ? 'Cathodes EW Total' : 'Total EW Cathodes'}:</span><strong className="text-amber-300">{ew.cathodeCuProductionTpd.toFixed(1)} t/j Cu</strong></div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
