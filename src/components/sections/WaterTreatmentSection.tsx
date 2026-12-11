import React from 'react';
import { useSimulation } from '../../context/SimulationContext';
import { createDefaultFullPlantState } from '../../simulation/defaultState';
import { Droplets, CheckCircle2, AlertTriangle, Waves, Power } from 'lucide-react';
import { AnimatedFlowPath } from '../pfd/AnimatedFlowPath';

export const WaterTreatmentSection: React.FC = () => {
  const { state, language, updateFullPlant } = useSimulation();
  const isFr = language === 'fr';
  const defaults = createDefaultFullPlantState();
  const pondsState = state.fullPlant.solutionPonds ?? defaults.solutionPonds;
  const wtp = state.fullPlant.waterTreatment ?? defaults.waterTreatment;
  const ponds = pondsState.ponds ?? defaults.solutionPonds.ponds;

  const bpPls = ponds.find(p => p.id === 'BP-PLS') ?? ponds[0];
  const bpRaf = ponds.find(p => p.id === 'BP-RAF') ?? ponds[1];
  const bpOrs = ponds.find(p => p.id === 'BP-ORS') ?? ponds[2];
  const bpEau = ponds.find(p => p.id === 'BP-EAU') ?? ponds[3];

  const simSpeed = Math.max(0.5, Math.min(3, state.speedMultiplier || 1));
  const isFlowActive = state.isRunning;
  const waterDur = 1.0 / simSpeed;
  const sludgeDur = 1.35 / simSpeed;

  const pondColors: Record<string, { stroke: string; fillTop: string; fillBot: string; text: string }> = {
    'BP-PLS': { stroke: '#10b981', fillTop: '#10b981', fillBot: '#065f46', text: '#6ee7b7' },
    'BP-RAF': { stroke: '#0ea5e9', fillTop: '#38bdf8', fillBot: '#0369a1', text: '#7dd3fc' },
    'BP-ORS': { stroke: '#f59e0b', fillTop: '#f59e0b', fillBot: '#92400e', text: '#fcd34d' },
    'BP-EAU': { stroke: '#22d3ee', fillTop: '#22d3ee', fillBot: '#0e7490', text: '#a5f3fc' },
  };

  return (
    <section
      aria-label="Solution Ponds and Water Treatment Plant U-700"
      className="bg-slate-900 border border-slate-800 rounded-lg p-4 space-y-4 text-slate-100"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0">
            <Waves className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 font-mono flex-wrap">
              <h3 className="text-sm font-bold text-slate-100">
                {isFr
                  ? 'U-700 · BASSINS DE SOLUTIONS & TRAITEMENT DES EAUX (WTP)'
                  : 'U-700 · SOLUTION PONDS & WATER TREATMENT PLANT (WTP)'}
              </h3>
              <span className="text-xs text-slate-500">·</span>
              <span className="text-xs font-bold text-cyan-300 tabular-nums">
                {isFr ? 'Recyclage' : 'Reclaim'} {wtp.totalWaterReclaimPct.toFixed(1)}% · {wtp.treatedPermeateFlowM3h.toFixed(0)} m³/h
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {isFr
                ? '4 bassins géomembrane HDPE (PLS, Raffinat, Orage, Eau Procédé) · Coagulation/Clarification Lamellaire · Filtration · Osmose Inverse (RO)'
                : '4 HDPE-lined ponds (PLS, Raffinate, Storm, Process Water) · Coagulation/Lamella Clarifier · Filtration · Reverse Osmosis (RO)'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap font-mono text-xs">
          {/* Auto/Manual Water Balance Toggle */}
          <div className="flex items-center gap-1 p-0.5 bg-slate-950 rounded border border-slate-800">
            {(['AUTO', 'MANUAL'] as const).map(mode => (
              <button
                key={mode}
                type="button"
                onClick={() => updateFullPlant({ waterTreatment: { controlMode: mode } })}
                className={`px-2.5 py-1 rounded font-bold transition-colors whitespace-nowrap shrink-0 ${
                  wtp.controlMode === mode
                    ? 'bg-cyan-500 text-slate-950'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {mode === 'AUTO' ? (isFr ? 'AUTO APPOINT' : 'AUTO MAKEUP') : isFr ? 'MANUEL' : 'MANUAL'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => updateFullPlant({ waterTreatment: { clarifierRunning: !wtp.clarifierRunning } })}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded font-bold border transition-colors whitespace-nowrap shrink-0 ${
              wtp.clarifierRunning
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25'
                : 'bg-rose-500/15 border-rose-500/40 text-rose-300 hover:bg-rose-500/25'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span>CL-701 {wtp.clarifierRunning ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={() => updateFullPlant({ waterTreatment: { roSkidRunning: !wtp.roSkidRunning } })}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded font-bold border transition-colors whitespace-nowrap shrink-0 ${
              wtp.roSkidRunning
                ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/25'
                : 'bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25'
            }`}
          >
            <Droplets className="w-3.5 h-3.5" />
            <span>RO-701 {wtp.roSkidRunning ? 'ON' : 'BYPASS'}</span>
          </button>
        </div>
      </div>

      {/* Main Blueprint CAD + Interactive Controls */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* CAD SVG Schematic (7 cols) */}
        <div className="xl:col-span-7 bg-[#070B14] border border-slate-800 rounded-lg p-3 overflow-hidden">
          <svg viewBox="0 0 820 310" preserveAspectRatio="xMidYMid meet" className="w-full h-auto max-h-[340px] select-none">
            <defs>
              <pattern id="wtpCadGrid" width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1e293b" strokeWidth="0.45" strokeOpacity="0.45" />
              </pattern>
              <linearGradient id="wtpSteel" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1e293b" />
                <stop offset="100%" stopColor="#0b1120" />
              </linearGradient>
              <linearGradient id="wtpCleanWater" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.42" />
                <stop offset="100%" stopColor="#0891b2" stopOpacity="0.65" />
              </linearGradient>
              <marker id="wtpArrowCyan" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                <path d="M 0 1 L 8.5 5 L 0 9 z" fill="#22d3ee" />
              </marker>
              <marker id="wtpArrowAmber" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                <path d="M 0 1 L 8.5 5 L 0 9 z" fill="#f59e0b" />
              </marker>
              <marker id="wtpArrowEmerald" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                <path d="M 0 1 L 8.5 5 L 0 9 z" fill="#34d399" />
              </marker>
            </defs>

            <rect x="2" y="2" width="816" height="306" rx="4" fill="#070B14" stroke="#1e293b" strokeWidth="1" />
            <rect x="4" y="4" width="812" height="302" fill="url(#wtpCadGrid)" />

            {/* Zone Divider */}
            <line x1="336" y1="14" x2="336" y2="296" stroke="#1e293b" strokeDasharray="4 4" />
            <text x="168" y="22" fill="#38bdf8" fontSize="9" fontWeight="bold" fontFamily="monospace" textAnchor="middle" letterSpacing="1">
              {isFr ? 'BASSINS DE SOLUTIONS (GÉOMEMBRANE HDPE)' : 'ENGINEERED SOLUTION PONDS (HDPE LINED)'}
            </text>
            <text x="576" y="22" fill="#22d3ee" fontSize="9" fontWeight="bold" fontFamily="monospace" textAnchor="middle" letterSpacing="1">
              {isFr ? 'USINE DE TRAITEMENT DES EAUX (U-700 WTP)' : 'WATER TREATMENT PLANT (U-700 WTP)'}
            </text>

            {/* LEFT ZONE: 4 HDPE-LINED SOLUTION PONDS IN 2x2 GRID */}
            {[bpPls, bpRaf, bpOrs, bpEau].map((pond, idx) => {
              const col = idx % 2;
              const row = Math.floor(idx / 2);
              const px = 16 + col * 158;
              const py = 34 + row * 132;
              const c = pondColors[pond.id];
              const fillFrac = Math.max(0.15, Math.min(0.92, pond.levelPct / 100));
              const basinTopY = py + 34;
              const basinBotY = py + 84;
              const basinH = basinBotY - basinTopY;
              const liqTopY = basinBotY - basinH * fillFrac;
              const topShrink = (1 - fillFrac) * 8;

              return (
                <g key={pond.id}>
                  <rect
                    x={px}
                    y={py}
                    width="146"
                    height="120"
                    rx="4"
                    fill="#0b1220"
                    stroke={pond.status === 'ALARM' ? '#ef4444' : c.stroke}
                    strokeWidth="1.4"
                  />
                  <text x={px + 8} y={py + 15} fill={c.text} fontSize="8.5" fontWeight="bold" fontFamily="monospace">
                    {pond.id}
                  </text>
                  <text x={px + 138} y={py + 15} fill="#e2e8f0" fontSize="8.5" fontWeight="bold" fontFamily="monospace" textAnchor="end">
                    {pond.levelPct.toFixed(0)}%
                  </text>
                  <text x={px + 8} y={py + 26} fill="#94a3b8" fontSize="7" fontFamily="monospace">
                    {pond.capacityM3.toLocaleString()} m³ · pH {pond.ph.toFixed(1)}
                  </text>

                  {/* Trapezoidal HDPE Lined Basin Cross-Section */}
                  <polygon
                    points={`${px + 14},${basinTopY} ${px + 132},${basinTopY} ${px + 120},${basinBotY} ${px + 26},${basinBotY}`}
                    fill="#020617"
                    stroke="#475569"
                    strokeWidth="1.4"
                  />
                  {/* Dynamic Liquid Surface */}
                  <polygon
                    points={`${px + 15 + topShrink},${liqTopY} ${px + 131 - topShrink},${liqTopY} ${px + 119},${basinBotY - 1} ${px + 27},${basinBotY - 1}`}
                    fill={c.fillTop}
                    fillOpacity="0.42"
                    stroke={c.fillTop}
                    strokeWidth="0.9"
                  />
                  <text x={px + 73} y={py + 66} fill="#ffffff" fontSize="8.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
                    {pond.volumeM3.toLocaleString()} m³
                  </text>

                  {/* Pond Inflow / Outflow & Chemistry */}
                  <text x={px + 8} y={py + 98} fill="#cbd5e1" fontSize="7.2" fontFamily="monospace">
                    In {pond.inflowM3h.toFixed(0)} · Out {pond.outflowM3h.toFixed(0)} m³/h
                  </text>
                  <text x={px + 8} y={py + 110} fill={c.text} fontSize="7.2" fontFamily="monospace">
                    {pond.id === 'BP-EAU'
                      ? `TDS ${pond.tdsPpm} ppm · Cu ${(pond.cuGl * 1000).toFixed(2)} ppm`
                      : `Cu ${pond.cuGl.toFixed(2)} · Co ${pond.coGl.toFixed(2)} g/L`}
                  </text>
                </g>
              );
            })}

            {/* RIGHT ZONE: WTP PROCESS TRAIN (U-700) */}
            {/* Feed Headers entering WTP */}
            <AnimatedFlowPath
              d="M 352 68 L 414 68"
              stroke="#10b981"
              casingColor="#064e3b"
              strokeWidth={2.4}
              dashArray="8 5"
              dashCycle={13}
              duration={waterDur}
              active={isFlowActive}
              markerEnd="url(#wtpArrowEmerald)"
            />
            <text x="382" y="53" fill="#6ee7b7" fontSize="7.2" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
              TSF Décant.
            </text>
            <text x="382" y="63" fill="#cbd5e1" fontSize="7.2" fontFamily="monospace" textAnchor="middle">
              {wtp.tsfDecantReclaimFlowM3h.toFixed(0)} m³/h
            </text>

            <AnimatedFlowPath
              d="M 352 106 L 414 106"
              stroke="#818cf8"
              casingColor="#312e81"
              strokeWidth={2.2}
              dashArray="8 5"
              dashCycle={13}
              duration={waterDur}
              active={isFlowActive}
              markerEnd="url(#wtpArrowCyan)"
            />
            <text x="382" y="92" fill="#a5b4fc" fontSize="7.2" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
              Barren Co
            </text>
            <text x="382" y="102" fill="#cbd5e1" fontSize="7.2" fontFamily="monospace" textAnchor="middle">
              {wtp.cobaltBarrenInflowM3h.toFixed(0)} m³/h
            </text>

            {/* Storm pond bleed pipe from BP-ORS (bottom-left) to WTP mixer */}
            <AnimatedFlowPath
              d="M 162 215 L 368 215 L 368 140 L 414 140"
              stroke="#f59e0b"
              casingColor="#78350f"
              strokeWidth={2}
              dashArray="8 5"
              dashCycle={13}
              duration={waterDur}
              active={isFlowActive && pondsState.emergencyBleedToWtpM3h > 0}
              markerEnd="url(#wtpArrowAmber)"
            />
            <text x="388" y="135" fill="#fcd34d" fontSize="7.2" fontFamily="monospace" textAnchor="middle">
              Orage {wtp.stormPondInflowM3h.toFixed(0)}
            </text>

            {/* Stage 710: Flash Mix + Lamella Clarifier CL-701 */}
            <rect x="416" y="48" width="112" height="122" rx="4" fill="url(#wtpSteel)" stroke={wtp.clarifierRunning ? '#10b981' : '#ef4444'} strokeWidth="1.6" />
            <text x="472" y="63" fill="#6ee7b7" fontSize="8" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
              CL-701 LAMELLAIRE
            </text>
            {/* Lamella inclined plates cutaway */}
            <rect x="428" y="72" width="88" height="58" rx="2" fill="#064e3b" fillOpacity="0.4" stroke="#10b981" strokeWidth="1" />
            {[0, 1, 2, 3, 4].map(i => (
              <line key={i} x1={438 + i * 14} y1="76" x2={450 + i * 14} y2="124" stroke="#34d399" strokeWidth="1.4" opacity="0.7" />
            ))}
            {/* Clarifier bottom hopper */}
            <polygon points="428,130 516,130 486,152 458,152" fill="#065f46" fillOpacity="0.55" stroke="#10b981" strokeWidth="1" />
            <text x="472" y="164" fill="#cbd5e1" fontSize="7.2" fontFamily="monospace" textAnchor="middle">
              pH {wtp.clarifierCurrentPh.toFixed(2)} · FeCl₃ {wtp.coagulantDosingPpm.toFixed(0)} ppm
            </text>
            {/* Sludge bleed arrow */}
            <AnimatedFlowPath
              d="M 472 170 L 472 196"
              stroke="#f59e0b"
              casingColor="#78350f"
              strokeWidth={1.9}
              dashArray="6 4"
              dashCycle={10}
              duration={sludgeDur}
              active={isFlowActive && wtp.clarifierRunning}
              markerEnd="url(#wtpArrowAmber)"
            />
            <text x="472" y="207" fill="#fcd34d" fontSize="7" fontFamily="monospace" textAnchor="middle">
              Boues → TSF ({wtp.clarifierSludgeBleedM3h.toFixed(1)} m³/h)
            </text>

            {/* Pipe CL-701 -> FT-701 */}
            <AnimatedFlowPath
              d="M 528 102 L 552 102"
              stroke="#22d3ee"
              casingColor="#0e7490"
              strokeWidth={2.4}
              dashArray="6 4"
              dashCycle={10}
              duration={waterDur}
              active={isFlowActive}
              markerEnd="url(#wtpArrowCyan)"
            />

            {/* Stage 720: Dual-Media Sand & Carbon Filters FT-701 */}
            <rect x="554" y="54" width="90" height="112" rx="4" fill="url(#wtpSteel)" stroke="#38bdf8" strokeWidth="1.5" />
            <text x="599" y="69" fill="#7dd3fc" fontSize="8" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
              FT-701 FILTRES
            </text>
            {/* Two vertical pressure media filter vessels */}
            {[0, 1].map(f => (
              <g key={f}>
                <rect x={565 + f * 38} y="78" width="30" height="58" rx="6" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.2" />
                <rect x={567 + f * 38} y="92" width="26" height="16" fill="#334155" />
                <rect x={567 + f * 38} y="108" width="26" height="22" fill="#92400e" fillOpacity="0.55" />
              </g>
            ))}
            <text x="599" y="150" fill="#e2e8f0" fontSize="7.2" fontFamily="monospace" textAnchor="middle">
              {wtp.filterTurbidityNtu.toFixed(2)} NTU
            </text>
            <text x="599" y="161" fill="#94a3b8" fontSize="7" fontFamily="monospace" textAnchor="middle">
              ΔP {wtp.filterDpBar.toFixed(2)} bar
            </text>

            {/* Pipe FT-701 -> RO-701 */}
            <AnimatedFlowPath
              d="M 644 102 L 668 102"
              stroke="#22d3ee"
              casingColor="#0e7490"
              strokeWidth={2.4}
              dashArray="6 4"
              dashCycle={10}
              duration={waterDur}
              active={isFlowActive}
              markerEnd="url(#wtpArrowCyan)"
            />

            {/* Stage 730: Reverse Osmosis Membrane Skids RO-701 */}
            <rect x="670" y="48" width="134" height="122" rx="4" fill="url(#wtpSteel)" stroke={wtp.roSkidRunning ? '#22d3ee' : '#f59e0b'} strokeWidth="1.6" />
            <text x="737" y="63" fill="#22d3ee" fontSize="8" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
              RO-701 OSMOSE INV.
            </text>
            {/* 3 horizontal spiral-wound RO pressure vessels */}
            {[0, 1, 2].map(m => (
              <g key={m}>
                <rect x="684" y={74 + m * 22} width="106" height="14" rx="5" fill="url(#wtpCleanWater)" stroke="#22d3ee" strokeWidth="1.1" />
                <AnimatedFlowPath
                  d={`M 696 ${81 + m * 22} L 778 ${81 + m * 22}`}
                  stroke="#e0f2fe"
                  strokeWidth={1.1}
                  dashArray="6 4"
                  dashCycle={10}
                  duration={waterDur * 0.85}
                  active={isFlowActive && wtp.roSkidRunning}
                />
              </g>
            ))}
            <text x="737" y="148" fill="#ffffff" fontSize="7.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
              {wtp.roSkidRunning ? `Rdt ${wtp.roRecoveryPct.toFixed(0)}% · ${wtp.roFeedPressureBar.toFixed(1)} bar` : 'BYPASS RO ACTIF'}
            </text>
            <text x="737" y="161" fill="#a5f3fc" fontSize="7.2" fontFamily="monospace" textAnchor="middle">
              Perméat {wtp.treatedPermeateFlowM3h.toFixed(0)} m³/h
            </text>

            {/* RO Brine Reject Pipe -> TSF */}
            <AnimatedFlowPath
              d="M 737 170 L 737 198"
              stroke="#f59e0b"
              casingColor="#78350f"
              strokeWidth={1.9}
              dashArray="6 4"
              dashCycle={10}
              duration={sludgeDur}
              active={isFlowActive && wtp.roSkidRunning}
              markerEnd="url(#wtpArrowAmber)"
            />
            <text x="737" y="210" fill="#fcd34d" fontSize="7" fontFamily="monospace" textAnchor="middle">
              Saumure RO → TSF ({wtp.roBrineRejectFlowM3h.toFixed(0)} m³/h)
            </text>

            {/* Treated Permeate Return Pipe -> BP-EAU (Process Water Pond) */}
            <AnimatedFlowPath
              d="M 780 170 L 780 256 L 322 256"
              stroke="#22d3ee"
              casingColor="#0e7490"
              strokeWidth={2.8}
              dashArray="10 6"
              dashCycle={16}
              duration={waterDur}
              active={isFlowActive}
              markerEnd="url(#wtpArrowCyan)"
            />
            <rect x="448" y="226" width="234" height="58" rx="4" fill="#06202e" stroke={wtp.dischargeCompliant ? '#22d3ee' : '#f43f5e'} strokeWidth="1.4" />
            <text x="565" y="241" fill="#67e8f9" fontSize="8" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
              {isFr ? 'EAU TRAITÉE RECYCLÉE → BP-EAU / CCD-07' : 'RECLAIMED WATER → BP-EAU / CCD-07'}
            </text>
            <text x="565" y="255" fill="#ffffff" fontSize="8.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
              Recyclé {wtp.recycleToWashPondM3h.toFixed(0)} m³/h · Rejet {wtp.environmentalDischargeM3h.toFixed(0)} m³/h
            </text>
            <text x="565" y="270" fill={wtp.dischargeCompliant ? '#6ee7b7' : '#fda4af'} fontSize="7.5" fontFamily="monospace" textAnchor="middle">
              TDS {wtp.treatedTdsPpm} ppm · Cu {wtp.treatedCuPpm.toFixed(3)} · Co {wtp.treatedCoPpm.toFixed(3)} ppm
            </text>
          </svg>
        </div>

        {/* Interactive Controls & Telemetry (5 cols) */}
        <div className="xl:col-span-5 space-y-3">
          {/* Sliders Card */}
          <div className="bg-slate-950 border border-slate-800 rounded-lg p-3.5 space-y-3">
            <div className="text-[11px] font-mono font-bold text-cyan-300 uppercase tracking-wider">
              {isFr ? 'Consignes Bassins & Station WTP (U-700)' : 'Pond & WTP Setpoints (U-700)'}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
              <label className="space-y-1 block">
                <div className="flex justify-between text-slate-300">
                  <span>{isFr ? 'Reprise Décant. TSF' : 'TSF Decant Reclaim'}</span>
                  <span className="text-emerald-300 font-bold tabular-nums">{wtp.tsfDecantReclaimFlowM3h.toFixed(0)} m³/h</span>
                </div>
                <input
                  type="range"
                  min={80}
                  max={650}
                  step={5}
                  value={wtp.tsfDecantReclaimFlowM3h}
                  onChange={e => updateFullPlant({ waterTreatment: { tsfDecantReclaimFlowM3h: Number(e.target.value) } })}
                  className="w-full accent-emerald-400"
                />
              </label>

              <label className="space-y-1 block">
                <div className="flex justify-between text-slate-300">
                  <span>{isFr ? 'Taux Conversion RO' : 'RO Recovery %'}</span>
                  <span className="text-cyan-300 font-bold tabular-nums">{wtp.roRecoveryPct.toFixed(0)}%</span>
                </div>
                <input
                  type="range"
                  min={60}
                  max={88}
                  step={1}
                  value={wtp.roRecoveryPct}
                  onChange={e => updateFullPlant({ waterTreatment: { roRecoveryPct: Number(e.target.value) } })}
                  className="w-full accent-cyan-400"
                />
              </label>

              <label className="space-y-1 block">
                <div className="flex justify-between text-slate-300">
                  <span>{isFr ? 'Barren Co → WTP' : 'Co Barren → WTP'}</span>
                  <span className="text-indigo-300 font-bold tabular-nums">{wtp.cobaltBarrenToWtpPct.toFixed(0)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={wtp.cobaltBarrenToWtpPct}
                  onChange={e => updateFullPlant({ waterTreatment: { cobaltBarrenToWtpPct: Number(e.target.value) } })}
                  className="w-full accent-indigo-400"
                />
              </label>

              <label className="space-y-1 block">
                <div className="flex justify-between text-slate-300">
                  <span>{isFr ? 'Purge Bassin Orage' : 'Storm Pond Bleed'}</span>
                  <span className="text-amber-300 font-bold tabular-nums">{pondsState.emergencyBleedToWtpM3h.toFixed(0)} m³/h</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={2}
                  value={pondsState.emergencyBleedToWtpM3h}
                  onChange={e => updateFullPlant({ solutionPonds: { emergencyBleedToWtpM3h: Number(e.target.value) } })}
                  className="w-full accent-amber-400"
                />
              </label>

              <label className="space-y-1 block">
                <div className="flex justify-between text-slate-300">
                  <span>{isFr ? 'Coagulant FeCl₃' : 'FeCl₃ Coagulant'}</span>
                  <span className="text-emerald-300 font-bold tabular-nums">{wtp.coagulantDosingPpm.toFixed(0)} ppm</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={80}
                  step={2}
                  value={wtp.coagulantDosingPpm}
                  onChange={e => updateFullPlant({ waterTreatment: { coagulantDosingPpm: Number(e.target.value) } })}
                  className="w-full accent-emerald-400"
                />
              </label>

              <label className="space-y-1 block">
                <div className="flex justify-between text-slate-300">
                  <span>{isFr ? 'Appoint Eau Brute' : 'Raw Water Makeup'}</span>
                  <span className="text-sky-300 font-bold tabular-nums">{pondsState.rawWaterMakeupM3h.toFixed(0)} m³/h</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={400}
                  step={5}
                  disabled={wtp.controlMode === 'AUTO'}
                  value={pondsState.rawWaterMakeupM3h}
                  onChange={e => updateFullPlant({ solutionPonds: { rawWaterMakeupM3h: Number(e.target.value) } })}
                  className="w-full accent-sky-400 disabled:opacity-45"
                />
              </label>
            </div>

            {/* Pump Controls Strip */}
            <div className="pt-2 border-t border-slate-800/80 flex flex-wrap gap-1.5 font-mono text-[11px]">
              {[
                {
                  key: 'plsPondTransferPumpOn' as const,
                  label: isFr ? 'P-701 BP-PLS → SX' : 'P-701 BP-PLS → SX',
                  on: pondsState.plsPondTransferPumpOn,
                },
                {
                  key: 'raffinateReturnPumpOn' as const,
                  label: isFr ? 'P-702 BP-RAF → Co/Lix' : 'P-702 BP-RAF → Co/Leach',
                  on: pondsState.raffinateReturnPumpOn,
                },
                {
                  key: 'emergencyReturnPumpOn' as const,
                  label: isFr ? 'P-703 Orage' : 'P-703 Storm',
                  on: pondsState.emergencyReturnPumpOn,
                },
                {
                  key: 'processWaterSupplyPumpOn' as const,
                  label: isFr ? 'P-704 Eau Lavage' : 'P-704 Wash Water',
                  on: pondsState.processWaterSupplyPumpOn,
                },
              ].map(pump => (
                <button
                  key={pump.key}
                  type="button"
                  onClick={() => updateFullPlant({ solutionPonds: { [pump.key]: !pump.on } })}
                  className={`px-2.5 py-1 rounded border font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    pump.on
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : 'bg-slate-900 border-slate-700 text-slate-400'
                  }`}
                >
                  {pump.label}: {pump.on ? 'ON' : 'OFF'}
                </button>
              ))}
            </div>
          </div>

          {/* Water Quality & Footprint KPI Grid */}
          <div className="grid grid-cols-2 gap-2.5 font-mono">
            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-1">
              <div className="text-[10px] text-slate-400 uppercase">
                {isFr ? 'Économie Eau Fraîche' : 'Fresh Water Savings'}
              </div>
              <div className="flex items-baseline">
                <span className="text-2xl font-bold text-cyan-300 tabular-nums">
                  {wtp.freshWaterSavingsPct.toFixed(1)}
                </span>
                <span className="text-xs text-slate-400 ml-1">%</span>
              </div>
              <div className="text-[11px] text-slate-400 tabular-nums">
                {wtp.specificWaterM3PerTonne.toFixed(2)} m³/t {isFr ? 'minerai' : 'ore'}
              </div>
            </div>

            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-1">
              <div className="text-[10px] text-slate-400 uppercase">
                {isFr ? 'Qualité Perméat / Rejet' : 'Treated Quality'}
              </div>
              <div className="flex items-baseline">
                <span className="text-2xl font-bold text-emerald-300 tabular-nums">
                  {wtp.treatedTdsPpm}
                </span>
                <span className="text-xs text-slate-400 ml-1">ppm TDS</span>
              </div>
              <div className="text-[11px] text-slate-400 tabular-nums">
                Cu {wtp.treatedCuPpm.toFixed(3)} · Co {wtp.treatedCoPpm.toFixed(3)} ppm
              </div>
            </div>
          </div>

          {/* Compliance Bar */}
          <div
            className={`px-3 py-2 rounded-lg border flex items-center justify-between text-xs font-mono ${
              wtp.dischargeCompliant
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
            }`}
          >
            <span className="inline-flex items-center gap-1.5 font-bold">
              {wtp.dischargeCompliant ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
              <span>
                {wtp.dischargeCompliant
                  ? isFr
                    ? 'NORME ENVIRONNEMENTALE & RECYCLAGE CONFORME'
                    : 'RECYCLE & ENVIRONMENTAL DISCHARGE COMPLIANT'
                  : isFr
                    ? 'ALERTE QUALITÉ EAU TRAITÉE HORS NORME'
                    : 'TREATED WATER OUT OF COMPLIANCE'}
              </span>
            </span>
            <span className="tabular-nums text-slate-300">{wtp.waterTreatmentPowerMw.toFixed(2)} MW</span>
          </div>
        </div>
      </div>
    </section>
  );
};
