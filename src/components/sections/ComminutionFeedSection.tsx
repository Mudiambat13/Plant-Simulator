import React from 'react';
import { useSimulation } from '../../context/SimulationContext';
import {
  Layers,
  Power,
  RotateCw,
  ArrowRight,
  Sliders,
} from 'lucide-react';
import { AnimatedFlowPath } from '../pfd/AnimatedFlowPath';

export const ComminutionFeedSection: React.FC = () => {
  const {
    state,
    language,
    updateFeedSection,
    updateFullPlant,
    setSelectedSection,
  } = useSimulation();

  const isFr = language === 'fr';
  const feed = state.feedSection;
  const leaching = state.fullPlant.leaching;
  const simSpeed = Math.max(0.5, Math.min(3, state.speedMultiplier || 1));
  const isFlowActive = state.isRunning;
  const slurryDur = 1.25 / simSpeed;
  const liquidDur = 1.0 / simSpeed;

  return (
    <section
      aria-label="Comminution Milling and CCD Feed Surge Tank TK-101"
      className="bg-slate-900 border border-slate-800 rounded-lg p-4 space-y-4 text-slate-100"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 font-mono">
              <h3 className="text-sm font-bold text-slate-100">
                {isFr
                  ? 'U-010/020 · MINE (ROM) & BROYAGE M-101 / CY-101 (+ BÂCHE CCD TK-101)'
                  : 'U-010/020 · MINE (ROM) & COMMINUTION M-101 / CY-101 (+ CCD SURGE TK-101)'}
              </h3>
              <span className="text-xs text-slate-400">·</span>
              <span className="text-xs font-bold text-amber-300 tabular-nums">
                ROM {(state.fullPlant.flotation?.romSolidsTph ?? 918).toFixed(0)} t/h · P80 {leaching.p80Microns}µm
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {isFr
                ? `Mine (ROM ${(state.fullPlant.flotation?.romSolidsTph ?? 918).toFixed(0)} t/h) → Broyage M-101/CY-101 → Flottation U-050 → Filtration U-080 → Lixiviation U-100 → Bâche TK-101 (${feed.feedSolidsTph.toFixed(0)} t/h conc.)`
                : `Mine (ROM ${(state.fullPlant.flotation?.romSolidsTph ?? 918).toFixed(0)} t/h) → M-101/CY-101 Grinding → U-050 Flotation → U-080 Filtration → U-100 Leach → TK-101 (${feed.feedSolidsTph.toFixed(0)} t/h conc.)`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() =>
              updateFeedSection({
                slurryFeedPumpRunning: !feed.pumpRunning,
                pumpRunning: !feed.pumpRunning,
              })
            }
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-mono font-semibold border transition-colors whitespace-nowrap shrink-0 ${
              feed.pumpRunning
                ? 'bg-emerald-600/20 text-emerald-300 border-emerald-500/40 hover:bg-rose-600/20 hover:text-rose-300'
                : 'bg-rose-600/20 text-rose-300 border-rose-500/40 hover:bg-emerald-600/20 hover:text-emerald-300'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span>{feed.pumpRunning ? 'Pompe P-101 ON' : 'Pompe P-101 OFF'}</span>
          </button>

          <button
            type="button"
            onClick={() => updateFeedSection({ agitatorRunning: !feed.agitatorRunning })}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-mono font-semibold border transition-colors whitespace-nowrap shrink-0 ${
              feed.agitatorRunning
                ? 'bg-slate-800 text-amber-300 border-slate-700 hover:border-rose-500/40'
                : 'bg-rose-950/40 text-rose-300 border-rose-500/40'
            }`}
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>{feed.agitatorRunning ? 'AG-101 ON' : 'AG-101 OFF'}</span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedSection('feed')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-mono font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>{isFr ? 'Faceplate TK-101' : 'TK-101 Faceplate'}</span>
          </button>
        </div>
      </div>

      {/* Industrial SVG Schematic + Parameters */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Visual Flowsheet */}
        <div className="xl:col-span-7 bg-[#070B14] border border-slate-800 rounded-lg p-3 overflow-hidden">
          <svg viewBox="0 0 760 220" preserveAspectRatio="xMidYMid meet" className="w-full h-auto max-h-[290px] select-none">
            <defs>
              <pattern id="cfCadGrid" width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1e293b" strokeWidth="0.45" strokeOpacity="0.45" />
              </pattern>
              <linearGradient id="cfSteelShell" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#334155" />
                <stop offset="45%" stopColor="#1e293b" />
                <stop offset="100%" stopColor="#0f172a" />
              </linearGradient>
              <linearGradient id="cfOreFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#d97706" stopOpacity="0.65" />
                <stop offset="100%" stopColor="#78350f" stopOpacity="0.85" />
              </linearGradient>
              <linearGradient id="cfSlurryFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.42" />
                <stop offset="100%" stopColor="#92400e" stopOpacity="0.65" />
              </linearGradient>
              <marker id="cfArrowAmber" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                <path d="M 0 1 L 8 5 L 0 9 z" fill="#f59e0b" />
              </marker>
              <marker id="cfArrowCyan" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                <path d="M 0 1 L 8 5 L 0 9 z" fill="#22d3ee" />
              </marker>
            </defs>

            {/* CAD Blueprint Grid & Border */}
            <rect x="2" y="2" width="756" height="216" rx="4" fill="#070B14" stroke="#1e293b" strokeWidth="1" />
            <rect x="4" y="4" width="752" height="212" fill="url(#cfCadGrid)" />

            {/* Ore Bin & Apron Feeder */}
            <rect x="20" y="34" width="90" height="8" rx="1" fill="#334155" stroke="#64748b" strokeWidth="1" />
            <polygon points="22,42 108,42 90,104 40,104" fill="url(#cfSteelShell)" stroke="#64748b" strokeWidth="1.5" />
            <polygon points="29,60 101,60 88,101 42,101" fill="url(#cfOreFill)" />
            <text x="65" y="25" fill="#cbd5e1" fontSize="8.2" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              MINE · TRÉMIE ROM
            </text>
            <text x="65" y="84" fill="#fef3c7" fontSize="9.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              {(state.fullPlant.flotation?.romSolidsTph ?? 918).toFixed(0)} t/h
            </text>
            <text x="65" y="120" fill="#94a3b8" fontSize="7.6" textAnchor="middle" fontFamily="monospace">
              Cu {(state.fullPlant.flotation?.romGradeCuPct ?? 0.79).toFixed(2)}% · Co {(state.fullPlant.flotation?.romGradeCoPct ?? 0.14).toFixed(2)}%
            </text>

            {/* Conveyor Belt with Idlers to Ball Mill */}
            <line x1="94" y1="103" x2="154" y2="126" stroke="#334155" strokeWidth="6" strokeLinecap="round" />
            <AnimatedFlowPath
              d="M 94 103 L 154 126"
              stroke="#f59e0b"
              strokeWidth={2.6}
              dashArray="8 5"
              dashCycle={13}
              duration={slurryDur}
              active={isFlowActive}
              markerEnd="url(#cfArrowAmber)"
            />

            {/* Ball Mill M-101 with Girth Gear & Trunnions */}
            <rect x="150" y="118" width="12" height="16" rx="1" fill="#475569" stroke="#94a3b8" strokeWidth="1" />
            <rect x="276" y="118" width="12" height="16" rx="1" fill="#475569" stroke="#94a3b8" strokeWidth="1" />
            <rect x="160" y="90" width="118" height="72" rx="6" fill="url(#cfSteelShell)" stroke="#f59e0b" strokeWidth="1.8" />
            {/* Girth gear */}
            <rect x="206" y="84" width="10" height="84" rx="1" fill="#334155" stroke="#fbbf24" strokeWidth="1" />
            {/* Liner ribs */}
            <line x1="176" y1="92" x2="176" y2="160" stroke="#475569" strokeWidth="1.2" strokeDasharray="3 2" />
            <line x1="262" y1="92" x2="262" y2="160" stroke="#475569" strokeWidth="1.2" strokeDasharray="3 2" />
            <text x="219" y="112" fill="#fcd34d" fontSize="9.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              BROYEUR M-101
            </text>
            <text x="219" y="129" fill="#e2e8f0" fontSize="8.5" textAnchor="middle" fontFamily="monospace">
              SAG + Boulets
            </text>
            <text x="219" y="147" fill="#38bdf8" fontSize="8.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              P80: {leaching.p80Microns} µm
            </text>

            {/* Mill to Hydrocyclone CY-101 */}
            <AnimatedFlowPath
              d="M 288 126 L 326 126 L 326 66 L 348 66"
              stroke="#f59e0b"
              casingColor="#78350f"
              strokeWidth={2.8}
              dashArray="10 6"
              dashCycle={16}
              duration={slurryDur}
              active={isFlowActive}
              markerEnd="url(#cfArrowAmber)"
            />

            {/* Hydrocyclone CY-101 Cutaway */}
            <rect x="350" y="34" width="60" height="32" rx="2" fill="url(#cfSteelShell)" stroke="#22d3ee" strokeWidth="1.6" />
            <rect x="373" y="22" width="14" height="12" fill="#0f172a" stroke="#22d3ee" strokeWidth="1.2" />
            <polygon points="354,66 406,66 385,114 375,114" fill="#083344" stroke="#22d3ee" strokeWidth="1.6" />
            <path d="M 366 72 L 380 106 L 394 72" stroke="#22d3ee" strokeWidth="0.9" strokeOpacity="0.5" fill="none" />
            <text x="380" y="54" fill="#67e8f9" fontSize="9" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              CY-101
            </text>

            {/* Underflow recycle back to mill */}
            <AnimatedFlowPath
              d="M 380 114 L 380 186 L 219 186 L 219 164"
              stroke="#94a3b8"
              casingColor="#334155"
              strokeWidth={1.9}
              dashArray="7 5"
              dashCycle={12}
              duration={slurryDur * 1.1}
              active={isFlowActive}
              markerEnd="url(#cfArrowAmber)"
            />
            <rect x="232" y="189" width="136" height="14" rx="2" fill="#0f172a" stroke="#334155" strokeWidth="0.8" />
            <text x="300" y="199" fill="#94a3b8" fontSize="7.5" textAnchor="middle" fontFamily="monospace">
              {isFr ? 'Recircul. Sousverse (+75 µm)' : 'Oversize Recycle (+75 µm)'}
            </text>

            {/* Cyclone Overflow -> Flotation U-050 -> Filtration U-080 -> Leach LT-101..104 */}
            <AnimatedFlowPath
              d="M 410 48 L 456 48"
              stroke="#22d3ee"
              casingColor="#0e7490"
              strokeWidth={2.8}
              dashArray="9 5"
              dashCycle={14}
              duration={liquidDur}
              active={isFlowActive}
              markerEnd="url(#cfArrowCyan)"
            />
            <rect x="458" y="24" width="118" height="66" rx="4" fill="url(#cfSteelShell)" stroke="#2dd4bf" strokeWidth="1.5" />
            <rect x="460" y="32" width="114" height="56" rx="2" fill="#2dd4bf" fillOpacity="0.08" />
            <text x="517" y="42" fill="#5eead4" fontSize="8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              U-050 FLOT → U-080 FILT
            </text>
            <text x="517" y="57" fill="#fcd34d" fontSize="8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              → U-100 (LT-101..104)
            </text>
            <text x="517" y="73" fill="#34d399" fontSize="7.6" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              Conc {feed.feedSolidsTph.toFixed(0)} t/h · Ext {(leaching.effectiveCuExtractionPct ?? leaching.leachCuExtractionPct).toFixed(1)}%
            </text>

            {/* Leach -> TK-101 Feed Tank */}
            <AnimatedFlowPath
              d="M 517 90 L 517 120 L 575 120"
              stroke="#f59e0b"
              casingColor="#78350f"
              strokeWidth={3}
              dashArray="10 6"
              dashCycle={16}
              duration={slurryDur}
              active={isFlowActive}
              markerEnd="url(#cfArrowAmber)"
            />

            {/* TK-101 Surge Tank Cutaway */}
            <rect x="578" y="80" width="90" height="86" rx="4" fill="url(#cfSteelShell)" stroke="#f59e0b" strokeWidth="1.8" />
            <rect
              x="580"
              y={164 - (feed.tankLevelPct / 100) * 80}
              width="86"
              height={(feed.tankLevelPct / 100) * 80}
              rx="2"
              fill="url(#cfSlurryFill)"
            />
            {/* Internal baffles + Agitator */}
            <line x1="584" y1="88" x2="584" y2="160" stroke="#475569" strokeWidth="1.2" />
            <line x1="662" y1="88" x2="662" y2="160" stroke="#475569" strokeWidth="1.2" />
            <rect x="615" y="60" width="16" height="10" rx="1.5" fill="#1e293b" stroke={feed.agitatorRunning ? '#10b981' : '#ef4444'} strokeWidth="1.2" />
            <line x1="623" y1="70" x2="623" y2="152" stroke="#94a3b8" strokeWidth="2" />
            <line x1="603" y1="146" x2="643" y2="146" stroke="#fbbf24" strokeWidth="2.4" />
            <line x1="608" y1="126" x2="638" y2="126" stroke="#f59e0b" strokeWidth="1.6" />
            <text x="623" y="96" fill="#fcd34d" fontSize="9.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              TK-101
            </text>
            <text x="623" y="112" fill="#ffffff" fontSize="9" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              {feed.feedSolidsDensityPct.toFixed(1)}% S
            </text>
            <text x="623" y="139" fill="#e2e8f0" fontSize="8" textAnchor="middle" fontFamily="monospace">
              Niv {feed.tankLevelPct.toFixed(0)}%
            </text>

            {/* Pump P-101 Centrifugal Symbol & Discharge to CCD-01 */}
            <AnimatedFlowPath
              d="M 668 142 L 692 142"
              stroke="#f59e0b"
              casingColor="#78350f"
              strokeWidth={3}
              dashArray="7 4"
              dashCycle={11}
              duration={slurryDur}
              active={isFlowActive && feed.pumpRunning}
            />
            <circle
              cx="704"
              cy="142"
              r="11"
              fill={feed.pumpRunning ? '#064e3b' : '#450a0a'}
              stroke={feed.pumpRunning ? '#10b981' : '#ef4444'}
              strokeWidth="2"
            />
            <polygon points="699,137 711,142 699,147" fill={feed.pumpRunning ? '#34d399' : '#f87171'} />
            <text x="704" y="164" fill="#cbd5e1" fontSize="8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              P-101
            </text>
            <AnimatedFlowPath
              d="M 716 142 L 750 142"
              stroke="#f59e0b"
              casingColor="#78350f"
              strokeWidth={3}
              dashArray="8 5"
              dashCycle={13}
              duration={slurryDur}
              active={isFlowActive && feed.pumpRunning}
              markerEnd="url(#cfArrowAmber)"
            />
            <text x="734" y="128" fill="#fcd34d" fontSize="8.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              CCD-01
            </text>
          </svg>
        </div>

        {/* Interactive Controls */}
        <div className="xl:col-span-5 space-y-3 bg-slate-950 border border-slate-800 rounded-lg p-3.5 font-mono text-xs">
          <div>
            <div className="flex justify-between mb-1">
              <span className="text-slate-400">{isFr ? 'Débit Pulpe Alimentation CCD (m³/h)' : 'CCD Slurry Feed Flow (m³/h)'}</span>
              <span className="text-amber-300 font-bold tabular-nums">{feed.feedFlowM3h.toFixed(0)} m³/h</span>
            </div>
            <input
              type="range"
              min="250"
              max="1200"
              step="10"
              value={feed.feedFlowM3h}
              onChange={e => updateFeedSection({ feedFlowM3h: parseFloat(e.target.value) })}
              className="w-full accent-amber-400 cursor-pointer"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-400">{isFr ? 'Extraction Cu (%)' : 'Cu Leach Ext. (%)'}</span>
                <span className="text-emerald-300 font-bold tabular-nums">{leaching.leachCuExtractionPct.toFixed(1)}%</span>
              </div>
              <input
                type="range"
                min="78"
                max="97"
                step="0.5"
                value={leaching.leachCuExtractionPct}
                onChange={e => updateFullPlant({ leaching: { leachCuExtractionPct: parseFloat(e.target.value) } })}
                className="w-full accent-emerald-400 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-400">{isFr ? 'Extraction Co (%)' : 'Co Leach Ext. (%)'}</span>
                <span className="text-indigo-300 font-bold tabular-nums">{leaching.leachCoExtractionPct.toFixed(1)}%</span>
              </div>
              <input
                type="range"
                min="70"
                max="95"
                step="0.5"
                value={leaching.leachCoExtractionPct}
                onChange={e => updateFullPlant({ leaching: { leachCoExtractionPct: parseFloat(e.target.value) } })}
                className="w-full accent-indigo-400 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-400">{isFr ? 'Acide H₂SO₄ (kg/t)' : 'Acid H₂SO₄ (kg/t)'}</span>
                <span className="text-cyan-300 font-bold tabular-nums">{leaching.acidAdditionKgPerTonne.toFixed(0)} kg/t</span>
              </div>
              <input
                type="range"
                min="20"
                max="70"
                step="1"
                value={leaching.acidAdditionKgPerTonne}
                onChange={e => updateFullPlant({ leaching: { acidAdditionKgPerTonne: parseFloat(e.target.value) } })}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-400">{isFr ? 'Finesse Broyage P80' : 'Grind Size P80'}</span>
                <span className="text-slate-200 font-bold tabular-nums">{leaching.p80Microns} µm</span>
              </div>
              <input
                type="range"
                min="53"
                max="125"
                step="2"
                value={leaching.p80Microns}
                onChange={e => updateFullPlant({ leaching: { p80Microns: parseFloat(e.target.value) } })}
                className="w-full accent-slate-300 cursor-pointer"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400 tabular-nums">
            <span>
              {isFr ? 'Solides Secs' : 'Dry Solids'}: <strong className="text-slate-100">{feed.feedSolidsTph.toFixed(0)} t/h</strong>
            </span>
            <span className="inline-flex items-center gap-1 text-amber-300">
              <span>Cu {feed.feedCuGl.toFixed(2)} g/L · Co {feed.feedCoGl.toFixed(2)} g/L</span>
              <ArrowRight className="w-3 h-3" />
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
