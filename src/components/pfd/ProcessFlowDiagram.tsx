import React, { useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useSimulation } from '../../context/SimulationContext';
import { translations } from '../../i18n/translations';
import { PfdLegend } from './PfdLegend';
import { ProcessControlBar } from './ProcessControlBar';
import { MassBalanceInspector, MassBalanceTarget } from './MassBalanceInspector';
import { AnimatedFlowPath } from './AnimatedFlowPath';
import { SlurryPumpSvg, SlurryValveSvg } from './SlurryTransferIndicators';
import { ProcessAlertSystem } from '../alarms/ProcessAlertSystem';
import { evaluateConcentrationAndRecoveryChecks } from '../../simulation/processAlerts';
import { createDefaultFullPlantState } from '../../simulation/defaultState';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Crosshair,
  Activity,
  BellRing,
} from 'lucide-react';

export const ProcessFlowDiagram: React.FC = () => {
  const {
    state,
    language,
    setView,
    selectedDecanterId,
    setSelectedDecanterId,
    setSelectedSection,
    updateDecanter,
    focusDockSection,
    alertThresholds,
  } = useSimulation();
  const t = translations[language];
  const [zoomLevel, setZoomLevel] = useState<number>(0.65);
  const [fitToWidth, setFitToWidth] = useState<boolean>(false);
  const [showAlertConsole, setShowAlertConsole] = useState<boolean>(false);
  const [inspectedTarget, setInspectedTarget] = useState<MassBalanceTarget | null>(null);
  const panScrollRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{ active: boolean; startX: number; startY: number; scrollLeft: number; scrollTop: number }>({
    active: false,
    startX: 0,
    startY: 0,
    scrollLeft: 0,
    scrollTop: 0,
  });

  const activeBreachCount = evaluateConcentrationAndRecoveryChecks(state, alertThresholds).filter(
    c => c.breached
  ).length;

  const decanters = state.decanters;
  const defaultFp = createDefaultFullPlantState();
  const { leaching, sx, ew, cobalt } = state.fullPlant;
  const flot = state.fullPlant.flotation ?? defaultFp.flotation!;
  const filt = state.fullPlant.filtration ?? defaultFp.filtration!;
  const flotSx = sx.flotationSx ?? defaultFp.sx.flotationSx!;
  const cobaltSx = sx.cobaltSx ?? defaultFp.sx.cobaltSx!;
  const ironMn = state.fullPlant.ironMnRemoval ?? defaultFp.ironMnRemoval!;
  const pondsState = state.fullPlant.solutionPonds ?? defaultFp.solutionPonds;
  const wtp = state.fullPlant.waterTreatment ?? defaultFp.waterTreatment;
  const ponds = pondsState.ponds ?? defaultFp.solutionPonds.ponds;
  const leachTanks = leaching.tanks && leaching.tanks.length === 4 ? leaching.tanks : [];
  const prefersReducedMotion = useReducedMotion();
  const simSpeed = Math.max(0.5, Math.min(3, state.speedMultiplier || 1));
  const isFlowActive = state.isRunning;
  const slurryDur = 1.25 / simSpeed;
  const liquidDur = 1.0 / simSpeed;
  const washDur = 0.95 / simSpeed;
  const stageWidth = 190;
  const startX = 180;

  const getDecanterX = (index: number) => startX + index * stageWidth;

  const handleZoom = (delta: number) => {
    setFitToWidth(false);
    setZoomLevel(prev => Math.min(1.5, Math.max(0.45, Number((prev + delta).toFixed(2)))));
  };

  const resetZoom = () => {
    setFitToWidth(false);
    setZoomLevel(0.65);
  };

  const handlePanStart = (e: React.MouseEvent<HTMLDivElement>) => {
    if (fitToWidth || e.button !== 0 || !panScrollRef.current) return;
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      scrollLeft: panScrollRef.current.scrollLeft,
      scrollTop: panScrollRef.current.scrollTop,
    };
  };

  const handlePanMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active || !panScrollRef.current) return;
    const dx = e.clientX - dragStateRef.current.startX;
    const dy = e.clientY - dragStateRef.current.startY;
    panScrollRef.current.scrollLeft = dragStateRef.current.scrollLeft - dx;
    panScrollRef.current.scrollTop = dragStateRef.current.scrollTop - dy;
  };

  const handlePanEnd = () => {
    dragStateRef.current.active = false;
  };

  const isPipeSelected = (pipeId: string) =>
    inspectedTarget?.kind === 'PIPE' && inspectedTarget.pipeId === pipeId;

  const selectPipe = (e: React.MouseEvent, pipeId: string) => {
    e.stopPropagation();
    setInspectedTarget({ kind: 'PIPE', pipeId });
  };

  const selectTarget = (e: React.MouseEvent, next: MassBalanceTarget) => {
    e.stopPropagation();
    setInspectedTarget(next);
  };

  return (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100 relative overflow-hidden">
      {/* PFD Toolbar */}
      <div className="px-4 py-2 bg-slate-900/90 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 font-mono text-amber-400 font-bold">
            <Crosshair className="w-4 h-4" />
            <span>P&ID · U-010..700</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAlertConsole(prev => !prev)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-mono font-semibold border transition-colors whitespace-nowrap shrink-0 ${
              activeBreachCount > 0
                ? 'bg-rose-500/15 text-rose-300 border-rose-500/50 hover:bg-rose-500/25'
                : showAlertConsole
                ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
            }`}
          >
            <BellRing className="w-3.5 h-3.5" />
            <span>
              {activeBreachCount > 0
                ? `${language === 'fr' ? 'Seuils Cu/Co' : 'Cu/Co Watch'} (${activeBreachCount})`
                : language === 'fr'
                  ? 'Surveillance Cu/Co'
                  : 'Cu/Co Watch'}
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              setInspectedTarget(prev =>
                prev ? null : { kind: 'CCD_STAGE', id: 'CCD-01', stageNumber: 1 }
              )
            }
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-mono font-semibold border transition-colors whitespace-nowrap shrink-0 ${
              inspectedTarget
                ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40 hover:bg-cyan-500/25'
                : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>
              {inspectedTarget
                ? language === 'fr'
                  ? 'Inspecteur Bilan ON'
                  : 'Balance Inspector ON'
                : language === 'fr'
                  ? 'Ouvrir Inspecteur'
                  : 'Open Inspector'}
            </span>
          </button>

          <div className="flex items-center gap-1 flex-wrap">
            <button
              type="button"
              onClick={() => setFitToWidth(prev => !prev)}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-mono border transition-colors whitespace-nowrap ${
                fitToWidth
                  ? 'bg-cyan-500 text-slate-950 border-cyan-400 font-bold'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
              }`}
              title={t.pfd.fitView}
            >
              <Maximize2 className="w-3 h-3" />
              <span>{language === 'fr' ? 'Ajuster' : 'Fit'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleZoom(-0.15)}
              className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
              title={t.pfd.zoomOut}
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={resetZoom}
              className={`px-2 py-1 rounded text-[11px] font-mono transition-colors ${
                !fitToWidth
                  ? 'bg-slate-700 text-amber-300 font-bold'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
              }`}
              title={t.pfd.fitView}
            >
              {fitToWidth ? 'FIT' : `${Math.round(zoomLevel * 100)}%`}
            </button>
            <button
              type="button"
              onClick={() => handleZoom(0.15)}
              className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
              title={t.pfd.zoomIn}
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Industrial Master Ratio & Section Bar */}
      <ProcessControlBar />

      {/* Collapsible ProcessAlertSystem Console Drawer */}
      {showAlertConsole && (
        <div className="px-4 py-3 bg-slate-950 border-b border-slate-800">
          <ProcessAlertSystem mode="console" />
        </div>
      )}

      {/* Main Flowsheet + Mass Balance Inspector Split */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden h-[clamp(390px,54vh,680px)] min-h-[360px]">
        <div
          ref={panScrollRef}
          onMouseDown={handlePanStart}
          onMouseMove={handlePanMove}
          onMouseUp={handlePanEnd}
          onMouseLeave={handlePanEnd}
          className={`flex-1 relative p-3 lg:p-4 ${
            fitToWidth ? 'overflow-hidden flex items-center justify-center' : 'overflow-auto cursor-grab active:cursor-grabbing'
          }`}
        >
          <div className={fitToWidth ? 'w-full h-full flex items-center justify-center' : 'min-w-fit mx-auto'}>
            <svg
              viewBox="-1400 -135 3760 930"
              preserveAspectRatio="xMidYMid meet"
              width={fitToWidth ? undefined : Math.round(3760 * zoomLevel)}
              height={fitToWidth ? undefined : Math.round(930 * zoomLevel)}
              className={`${
                fitToWidth ? 'w-full h-auto max-h-full' : ''
              } drop-shadow-2xl select-none transition-all duration-150 ease-out`}
            >
            <defs>
              {/* Gradients */}
              <linearGradient id="mudGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#d97706" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#78350f" stopOpacity="0.85" />
              </linearGradient>

              <linearGradient id="liquorGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#0891b2" stopOpacity="0.10" />
              </linearGradient>

              {/* Flow Arrows */}
              <marker
                id="arrowSolids"
                viewBox="0 0 10 10"
                refX="6"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 8 5 L 0 9 z" fill="#f59e0b" />
              </marker>

              <marker
                id="arrowLiquid"
                viewBox="0 0 10 10"
                refX="6"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 8 5 L 0 9 z" fill="#22d3ee" />
              </marker>

              <marker
                id="arrowPls"
                viewBox="0 0 10 10"
                refX="6"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 8 5 L 0 9 z" fill="#34d399" />
              </marker>

              <marker
                id="arrowWash"
                viewBox="0 0 10 10"
                refX="6"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 8 5 L 0 9 z" fill="#38bdf8" />
              </marker>
              <marker
                id="arrowIndigo"
                viewBox="0 0 10 10"
                refX="6"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 8 5 L 0 9 z" fill="#818cf8" />
              </marker>
            </defs>

            {/* Background Grid Pattern */}
            <g stroke="#1e293b" strokeWidth="0.5" opacity="0.4">
              {Array.from({ length: 76 }).map((_, i) => (
                <line key={`v-${i}`} x1={-1390 + i * 50} y1="-135" x2={-1390 + i * 50} y2="795" />
              ))}
              {Array.from({ length: 20 }).map((_, i) => (
                <line key={`h-${i}`} x1="-1400" y1={-100 + i * 50} x2="2360" y2={-100 + i * 50} />
              ))}
            </g>

            {/* ======================================================= */}
            {/* 00A. U-010 MINE ROM -> U-020 BROYAGE M-101 / CY-101     */}
            {/* ======================================================= */}
            <g
              onClick={e => selectTarget(e, { kind: 'COMMINUTION', id: 'MINE-ROM' })}
              onDoubleClick={() => focusDockSection('comminution')}
              className="cursor-pointer group"
            >
              <rect
                x="-1380"
                y="212"
                width="120"
                height="86"
                rx="5"
                fill="#0f172a"
                stroke={inspectedTarget?.kind === 'COMMINUTION' && inspectedTarget.id === 'MINE-ROM' ? '#22d3ee' : '#fbbf24'}
                strokeWidth={inspectedTarget?.kind === 'COMMINUTION' && inspectedTarget.id === 'MINE-ROM' ? '2.6' : '1.8'}
                className="group-hover:stroke-amber-300 transition-colors"
              />
              <rect x="-1374" y="218" width="108" height="16" rx="2" fill="#1e293b" />
              <text x="-1320" y="229" fill="#fcd34d" fontSize="8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                U-010 · MINE ROM
              </text>
              <text x="-1320" y="249" fill="#ffffff" fontSize="9.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                {flot.romSolidsTph.toFixed(0)} t/h ROM
              </text>
              <text x="-1320" y="268" fill="#cbd5e1" fontSize="8" textAnchor="middle" fontFamily="monospace">
                Cu {flot.romGradeCuPct.toFixed(2)}% · Co {flot.romGradeCoPct.toFixed(2)}%
              </text>
            </g>

            {/* Pipe Mine ROM -> Broyage M-101 */}
            <g onClick={e => selectPipe(e, 'PIPE-MINE-MILL')} className="cursor-pointer">
              {isPipeSelected('PIPE-MINE-MILL') && (
                <path d="M -1260 256 L -1220 256" fill="none" stroke="#22d3ee" strokeWidth="8" opacity="0.45" />
              )}
              <AnimatedFlowPath
                d="M -1260 256 L -1220 256"
                stroke={isPipeSelected('PIPE-MINE-MILL') ? '#22d3ee' : '#f59e0b'}
                casingColor="#78350f"
                strokeWidth={3.2}
                dashArray="9 5"
                dashCycle={14}
                duration={slurryDur}
                active={isFlowActive}
                markerEnd="url(#arrowSolids)"
              />
              <path d="M -1260 256 L -1220 256" fill="none" stroke="transparent" strokeWidth="14" />
            </g>

            {/* 00B. U-020 Comminution (M-101 / CY-101) */}
            <g
              onClick={e => selectTarget(e, { kind: 'COMMINUTION', id: 'M-101' })}
              onDoubleClick={() => focusDockSection('comminution')}
              className="cursor-pointer group"
            >
              <rect
                x="-1220"
                y="212"
                width="135"
                height="86"
                rx="5"
                fill="#0f172a"
                stroke={inspectedTarget?.kind === 'COMMINUTION' && inspectedTarget.id === 'M-101' ? '#22d3ee' : '#f59e0b'}
                strokeWidth={inspectedTarget?.kind === 'COMMINUTION' && inspectedTarget.id === 'M-101' ? '2.6' : '1.8'}
                className="group-hover:stroke-amber-300 transition-colors"
              />
              <rect x="-1214" y="218" width="123" height="16" rx="2" fill="#1e293b" />
              <text x="-1152" y="229" fill="#fcd34d" fontSize="8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                U-020 · BROYAGE M-101
              </text>
              <text x="-1152" y="249" fill="#ffffff" fontSize="9.2" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                {leaching.crushingMillingThroughputTph.toFixed(0)} t/h · P80 {leaching.p80Microns}µm
              </text>
              <text x="-1152" y="268" fill="#67e8f9" fontSize="7.8" textAnchor="middle" fontFamily="monospace">
                CY-101 → U-050
              </text>
            </g>

            {/* Pipe Broyage M-101 -> Flotation U-050 */}
            <g onClick={e => selectPipe(e, 'PIPE-MILL-FLOT')} className="cursor-pointer">
              {isPipeSelected('PIPE-MILL-FLOT') && (
                <path d="M -1085 256 L -1045 256" fill="none" stroke="#22d3ee" strokeWidth="8" opacity="0.45" />
              )}
              <AnimatedFlowPath
                d="M -1085 256 L -1045 256"
                stroke={isPipeSelected('PIPE-MILL-FLOT') ? '#22d3ee' : '#f59e0b'}
                casingColor="#78350f"
                strokeWidth={3.2}
                dashArray="9 5"
                dashCycle={14}
                duration={slurryDur}
                active={isFlowActive}
                markerEnd="url(#arrowSolids)"
              />
              <path d="M -1085 256 L -1045 256" fill="none" stroke="transparent" strokeWidth="14" />
            </g>

            {/* ======================================================= */}
            {/* 00C. UPSTREAM U-050: FLOTATION & Cu/Co CONCENTRATION    */}
            {/* ======================================================= */}
            <g
              onClick={e => selectTarget(e, { kind: 'FLOTATION', id: 'U-050' })}
              onDoubleClick={() => focusDockSection('flotation')}
              className="cursor-pointer group"
            >
              <rect
                x="-1045"
                y="196"
                width="244"
                height="118"
                rx="6"
                fill="#0f172a"
                stroke={inspectedTarget?.kind === 'FLOTATION' ? '#22d3ee' : '#2dd4bf'}
                strokeWidth={inspectedTarget?.kind === 'FLOTATION' ? '2.6' : '1.8'}
                className="group-hover:stroke-teal-300 transition-colors"
              />
              <rect x="-1037" y="202" width="228" height="16" rx="2" fill="#042f2e" />
              <text x="-923" y="213" fill="#5eead4" fontSize="8.3" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                U-050 · FLOTTATION Cu/Co ({flot.flotationEnabled ? 'ON' : 'BYPASS'})
              </text>

              {[
                { id: 'TK50', x: -1037, col: '#38bdf8', val: `pH${flot.currentPulpPh.toFixed(1)}` },
                { id: 'FL51', x: -981, col: '#2dd4bf', val: `${flot.rougherCuRecPct.toFixed(0)}%` },
                { id: 'FL52', x: -925, col: '#22d3ee', val: `${flot.scavengerCuRecPct.toFixed(0)}%` },
                { id: 'FL53', x: -869, col: '#10b981', val: `${flot.cleanerCuRecPct.toFixed(0)}%` },
              ].map(cell => (
                <g key={cell.id}>
                  <rect x={cell.x} y="224" width="50" height="52" rx="3" fill="#1e293b" stroke={cell.col} strokeWidth="1.2" />
                  <rect x={cell.x + 2} y="226" width="46" height="13" fill="#2dd4bf" fillOpacity="0.22" />
                  <text x={cell.x + 25} y="236" fill="#99f6e4" fontSize="7.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                    {cell.id}
                  </text>
                  <text x={cell.x + 25} y="256" fill="#ffffff" fontSize="8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                    {cell.val}
                  </text>
                  <text x={cell.x + 25} y="270" fill="#94a3b8" fontSize="6.5" textAnchor="middle" fontFamily="monospace">
                    Flot
                  </text>
                </g>
              ))}

              <text x="-923" y="292" fill="#fcd34d" fontSize="8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                ROM {flot.romSolidsTph.toFixed(0)} → Conc {flot.concentrateTph.toFixed(0)} t/h ({flot.concentrateGradeCuPct.toFixed(1)}% Cu)
              </text>
              <text x="-923" y="305" fill="#5eead4" fontSize="7.5" textAnchor="middle" fontFamily="monospace">
                Rdt Cu {flot.flotationCuRecoveryPct.toFixed(1)}% · Co {flot.flotationCoRecoveryPct.toFixed(1)}% · Rejets {flot.flotationTailingsTph.toFixed(0)} t/h
              </text>
            </g>

            {/* Pipe U-050 Flotation -> U-080 Filtration */}
            <g onClick={e => selectPipe(e, 'PIPE-FLOT-FILT')} className="cursor-pointer">
              {isPipeSelected('PIPE-FLOT-FILT') && (
                <path d="M -801 256 L -758 256" fill="none" stroke="#22d3ee" strokeWidth="8" opacity="0.45" />
              )}
              <AnimatedFlowPath
                d="M -801 256 L -758 256"
                stroke={isPipeSelected('PIPE-FLOT-FILT') ? '#22d3ee' : '#2dd4bf'}
                casingColor="#115e59"
                strokeWidth={3.2}
                dashArray="9 5"
                dashCycle={14}
                duration={slurryDur}
                active={isFlowActive && flot.flotationEnabled}
                markerEnd="url(#arrowPls)"
              />
              <path d="M -801 256 L -758 256" fill="none" stroke="transparent" strokeWidth="14" />
            </g>

            {/* ======================================================= */}
            {/* 00D. U-080: CONCENTRATE THICKENING & FILTRATION         */}
            {/* ======================================================= */}
            <g
              onClick={e => selectTarget(e, { kind: 'FILTRATION', id: 'U-080' })}
              onDoubleClick={() => focusDockSection('filtration')}
              className="cursor-pointer group"
            >
              <rect
                x="-758"
                y="200"
                width="230"
                height="110"
                rx="6"
                fill="#0f172a"
                stroke={inspectedTarget?.kind === 'FILTRATION' ? '#22d3ee' : '#38bdf8'}
                strokeWidth={inspectedTarget?.kind === 'FILTRATION' ? '2.6' : '1.8'}
                className="group-hover:stroke-sky-300 transition-colors"
              />
              <rect x="-750" y="206" width="214" height="16" rx="2" fill="#082f49" />
              <text x="-643" y="217" fill="#7dd3fc" fontSize="8.2" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                U-080 · FILTRATION CONCENTRÉ ({filt.filtrationEnabled ? 'ON' : 'BYPASS'})
              </text>

              {/* EP-080 Thickener + FP-081 Filter Press */}
              <rect x="-748" y="228" width="98" height="46" rx="4" fill="#1e293b" stroke="#38bdf8" strokeWidth="1.2" />
              <text x="-699" y="242" fill="#7dd3fc" fontSize="7.6" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                EP-080 Épaiss.
              </text>
              <text x="-699" y="255" fill="#e2e8f0" fontSize="7.5" textAnchor="middle" fontFamily="monospace">
                Filtrat {filt.filtrateRecoveredM3h.toFixed(0)} m³/h
              </text>
              <text x="-699" y="267" fill="#34d399" fontSize="7" textAnchor="middle" fontFamily="monospace">
                Rec {filt.filtrateRecoveryPct.toFixed(0)}%
              </text>

              <AnimatedFlowPath
                d="M -650 251 L -634 251"
                stroke="#f59e0b"
                strokeWidth={2}
                dashArray="6 3"
                dashCycle={9}
                duration={slurryDur}
                active={isFlowActive && filt.filtrationEnabled}
                markerEnd="url(#arrowSolids)"
              />

              <rect x="-634" y="228" width="96" height="46" rx="4" fill="#1e293b" stroke="#fbbf24" strokeWidth="1.2" />
              <text x="-586" y="242" fill="#fcd34d" fontSize="7.6" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                FP-081 Presse
              </text>
              <text x="-586" y="255" fill="#ffffff" fontSize="7.8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                {filt.cakeSolidsPct.toFixed(1)}% S (H₂O {filt.cakeMoisturePct.toFixed(1)}%)
              </text>
              <text x="-586" y="267" fill="#fde68a" fontSize="7" textAnchor="middle" fontFamily="monospace">
                {filt.filterPressureBar.toFixed(1)} bar
              </text>

              <text x="-643" y="294" fill="#fcd34d" fontSize="7.7" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                → U-100: {filt.cakeToLeachTph.toFixed(0)} t/h · U-300F: {filt.cakeToFlotSxTph.toFixed(1)} t/h
              </text>
            </g>

            {/* Filtrate Return Loop U-080 -> U-050 */}
            <AnimatedFlowPath
              d="M -700 310 L -700 330 L -890 330 L -890 314"
              stroke="#22d3ee"
              casingColor="#083344"
              strokeWidth={1.8}
              dashArray="7 4"
              dashCycle={11}
              duration={washDur}
              active={isFlowActive && filt.filtrationEnabled}
              markerEnd="url(#arrowWash)"
            />

            {/* Pipe U-080 Filtered Cake -> U-300F Cleaner Flash Leach/SX */}
            <g onClick={e => selectPipe(e, 'PIPE-FILT-FLOTSX')} className="cursor-pointer">
              {isPipeSelected('PIPE-FILT-FLOTSX') && (
                <path d="M -586 200 L -586 -25 L -205 -25" fill="none" stroke="#22d3ee" strokeWidth="8" opacity="0.45" />
              )}
              <AnimatedFlowPath
                d="M -586 200 L -586 -25 L -205 -25"
                stroke={isPipeSelected('PIPE-FILT-FLOTSX') ? '#22d3ee' : '#2dd4bf'}
                casingColor="#115e59"
                strokeWidth={2.8}
                dashArray="9 5"
                dashCycle={14}
                duration={slurryDur}
                active={isFlowActive && flotSx.enabled}
                markerEnd="url(#arrowPls)"
              />
              <path d="M -586 200 L -586 -25 L -205 -25" fill="none" stroke="transparent" strokeWidth="14" />
              <rect x="-530" y="-36" width="262" height="19" rx="3" fill="#042f2e" stroke="#14b8a6" strokeWidth="1.1" />
              <text x="-399" y="-23" fill="#5eead4" fontSize="7.6" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                Gâteau Filtré Finissage → U-300F ({filt.cakeToFlotSxTph.toFixed(1)} t/h · {filt.cakeSolidsPct.toFixed(0)}%S)
              </text>
            </g>

            {/* ======================================================= */}
            {/* 0. U-100: 4-TANK AGITATED LEACH CASCADE (LT-101..104)   */}
            {/* ======================================================= */}

            {/* Pipe U-080 Filter Cake -> LT-101 */}
            <g onClick={e => selectPipe(e, 'PIPE-FILT-LT1')} className="cursor-pointer">
              {isPipeSelected('PIPE-FILT-LT1') && (
                <path d="M -528 256 L -485 256" fill="none" stroke="#22d3ee" strokeWidth="8" opacity="0.45" />
              )}
              <AnimatedFlowPath
                d="M -528 256 L -485 256"
                stroke={isPipeSelected('PIPE-FILT-LT1') ? '#22d3ee' : '#f59e0b'}
                casingColor="#78350f"
                strokeWidth={3.2}
                dashArray="9 5"
                dashCycle={14}
                duration={slurryDur}
                active={isFlowActive}
                markerEnd="url(#arrowSolids)"
              />
              <path d="M -528 256 L -485 256" fill="none" stroke="transparent" strokeWidth="14" />
            </g>

            {/* 0B. 4 Serial Stirred Leaching Tanks (LT-101..LT-104) */}
            <g>
              {/* Overhead H2SO4 + SMBS Header */}
              <rect x="-355" y="136" width="145" height="32" rx="4" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.4" />
              <text x="-282" y="150" fill="#7dd3fc" fontSize="8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                RÉACTIFS LIXIV. (H₂SO₄ / SMBS)
              </text>
              <text x="-282" y="162" fill="#bae6fd" fontSize="7.5" textAnchor="middle" fontFamily="monospace">
                {leaching.acidConsumptionKgH.toFixed(0)} kg/h Acide · {leaching.orpMv} mV
              </text>
              <AnimatedFlowPath
                d="M -282 168 L -282 184 L -442 184"
                stroke="#38bdf8"
                strokeWidth={2}
                dashArray="6 4"
                dashCycle={10}
                duration={washDur * 1.2}
                active={isFlowActive}
              />
              <AnimatedFlowPath
                d="M -282 168 L -282 184 L -97 184"
                stroke="#38bdf8"
                strokeWidth={2}
                dashArray="6 4"
                dashCycle={10}
                duration={washDur * 1.2}
                active={isFlowActive}
              />

              {leachTanks.map((tank, idx) => {
                const tx = -485 + idx * 115;
                const cx = tx + 42.5;
                const fillH = ((tank.tankLevelPct ?? 82) / 100) * 76;
                const isTankSel = inspectedTarget?.kind === 'LEACH_TANK' && inspectedTarget.id === tank.id;
                const pipeId = `PIPE-LT-${idx}`;
                const pipeSel = isPipeSelected(pipeId);
                const pipeD = idx < 3 ? `M ${tx + 85} 256 L ${tx + 115} 256` : `M ${tx + 85} 256 L 15 256`;

                return (
                  <g key={tank.id}>
                    <AnimatedFlowPath
                      d={`M ${cx} 184 L ${cx} 212`}
                      stroke="#38bdf8"
                      strokeWidth={1.8}
                      dashArray="5 3"
                      dashCycle={8}
                      duration={washDur * 1.2}
                      active={isFlowActive}
                    />
                    <g
                      onClick={e => selectTarget(e, { kind: 'LEACH_TANK', id: tank.id, stageIndex: idx })}
                      onDoubleClick={() => focusDockSection('leaching')}
                      className="cursor-pointer group"
                    >
                      <rect
                        x={tx}
                        y="212"
                        width="85"
                        height="86"
                        rx="4"
                        fill="#1e293b"
                        stroke={isTankSel ? '#22d3ee' : '#f59e0b'}
                        strokeWidth={isTankSel ? '2.6' : '1.7'}
                        className="group-hover:stroke-amber-300 transition-colors"
                      />
                      <rect
                        x={tx + 2}
                        y={296 - fillH}
                        width="81"
                        height={fillH}
                        rx="2"
                        fill="url(#mudGradient)"
                        opacity="0.78"
                      />
                      <line x1={cx} y1="202" x2={cx} y2="280" stroke="#94a3b8" strokeWidth="1.8" opacity="0.65" />
                      <line x1={cx - 16} y1="274" x2={cx + 16} y2="274" stroke="#f59e0b" strokeWidth="2" opacity="0.75" />
                      <circle cx={cx} cy="200" r="4.5" fill="#334155" stroke={tank.agitatorRunning ? '#10b981' : '#ef4444'} strokeWidth="1.5" />

                      <rect x={tx + 5} y="217" width="75" height="14" rx="2" fill="#0f172a" opacity="0.92" />
                      <text x={cx} y="227" fill="#fcd34d" fontSize="8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                        {tank.id}
                      </text>

                      <rect x={cx - 28} y="234" width="56" height="15" rx="7" fill="#451a03" stroke="#f59e0b" strokeWidth="1.1" />
                      <text x={cx} y="245" fill="#fde68a" fontSize="8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                        pH {tank.currentPh.toFixed(2)}
                      </text>

                      <rect x={tx + 6} y="253" width="73" height="14" rx="2" fill="#0f172a" fillOpacity="0.82" />
                      <text x={cx} y="263" fill="#bae6fd" fontSize="7" textAnchor="middle" fontFamily="monospace">
                        H₂SO₄: {tank.acidDosingKgH.toFixed(0)} kg/h
                      </text>
                      <rect x={tx + 10} y="280" width="65" height="14" rx="2" fill="#0f172a" fillOpacity="0.82" />
                      <text x={cx} y="290" fill="#a7f3d0" fontSize="7" textAnchor="middle" fontFamily="monospace">
                        Cu {tank.cuDissolvedGl.toFixed(1)} g/L
                      </text>
                    </g>

                    {/* Clickable Inter-tank / Discharge Pipe */}
                    <g onClick={e => selectPipe(e, pipeId)} className="cursor-pointer">
                      {pipeSel && <path d={pipeD} fill="none" stroke="#22d3ee" strokeWidth="8" opacity="0.45" />}
                      <AnimatedFlowPath
                        d={pipeD}
                        stroke={pipeSel ? '#22d3ee' : '#f59e0b'}
                        casingColor="#78350f"
                        strokeWidth={idx === 3 ? 3.5 : 3.2}
                        dashArray="9 5"
                        dashCycle={14}
                        duration={slurryDur}
                        active={isFlowActive}
                        markerEnd="url(#arrowSolids)"
                      />
                      <path d={pipeD} fill="none" stroke="transparent" strokeWidth="14" />
                    </g>
                  </g>
                );
              })}
            </g>

            {/* 1. CCD FEED SECTION (TK-101 & P-101) */}
            <g
              onClick={e => selectTarget(e, { kind: 'FEED_TANK', id: 'TK-101' })}
              onDoubleClick={() => setSelectedSection('feed')}
              className="cursor-pointer group"
            >
              <rect
                x="15"
                y="215"
                width="95"
                height="80"
                rx="5"
                fill="#1e293b"
                stroke={inspectedTarget?.kind === 'FEED_TANK' ? '#22d3ee' : '#f59e0b'}
                strokeWidth={inspectedTarget?.kind === 'FEED_TANK' ? '2.6' : '1.8'}
                className="group-hover:stroke-amber-300 transition-colors"
              />
              {/* Liquid Level inside TK-101 */}
              <rect
                x="17"
                y={293 - (state.feedSection.tankLevelPct / 100) * 76}
                width="91"
                height={(state.feedSection.tankLevelPct / 100) * 76}
                rx="3"
                fill="url(#mudGradient)"
                opacity="0.85"
              />

              {/* Tank Agitator Shaft & Impeller */}
              <line x1="62" y1="205" x2="62" y2="287" stroke="#94a3b8" strokeWidth="1.8" opacity="0.6" />
              <line x1="45" y1="286" x2="79" y2="286" stroke="#f59e0b" strokeWidth="2" opacity="0.85" />
              <circle
                cx="62"
                cy="202"
                r="6"
                fill="#334155"
                stroke={state.feedSection.agitatorRunning ? '#34d399' : '#64748b'}
                strokeWidth="1.5"
              />

              {/* Header Badge */}
              <rect x="22" y="220" width="81" height="16" rx="3" fill="#0f172a" opacity="0.94" />
              <text x="62" y="231" fill="#fcd34d" fontSize="8.2" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                TK-101 BÂCHE CCD
              </text>

              {/* Telemetry info with clean readable card */}
              <rect x="19" y="239" width="87" height="41" rx="3" fill="#0f172a" fillOpacity="0.82" />
              <text x="62" y="250" fill="#e2e8f0" fontSize="8.3" textAnchor="middle" fontFamily="monospace" fontWeight="bold">
                {state.feedSection.feedSolidsTph.toFixed(0)} t/h secs
              </text>
              <text x="62" y="262" fill="#38bdf8" fontSize="7.6" textAnchor="middle" fontFamily="monospace" fontWeight="bold">
                {state.feedSection.feedFlowM3h.toFixed(0)} m³/h [250-1200]
              </text>
              <text x="62" y="274" fill="#cbd5e1" fontSize="7.4" textAnchor="middle" fontFamily="monospace">
                {state.feedSection.feedSolidsDensityPct.toFixed(0)}% S | Niv {state.feedSection.tankLevelPct.toFixed(0)}%
              </text>

              {/* Feed Pump P-101 */}
              <circle
                cx="132"
                cy="261"
                r="10"
                fill={state.feedSection.pumpRunning ? '#064e3b' : '#450a0a'}
                stroke={state.feedSection.pumpRunning ? '#10b981' : '#ef4444'}
                strokeWidth="1.8"
              />
              <text x="132" y="280" fill="#94a3b8" fontSize="7.5" textAnchor="middle" fontFamily="monospace">
                P-101
              </text>

              {/* Pipe connecting TK-101 to Pump P-101 and CCD-01 */}
              <g onClick={e => selectPipe(e, 'PIPE-FEED-CCD1')} className="cursor-pointer">
                {isPipeSelected('PIPE-FEED-CCD1') && (
                  <path d="M 110 261 L 180 261" fill="none" stroke="#22d3ee" strokeWidth="9" opacity="0.45" />
                )}
                <AnimatedFlowPath
                  d="M 110 261 L 180 261"
                  stroke={isPipeSelected('PIPE-FEED-CCD1') ? '#22d3ee' : '#f59e0b'}
                  casingColor="#78350f"
                  strokeWidth={3.5}
                  dashArray="9 5"
                  dashCycle={14}
                  duration={slurryDur}
                  active={isFlowActive && state.feedSection.pumpRunning}
                  markerEnd="url(#arrowSolids)"
                />
                <path d="M 110 261 L 180 261" fill="none" stroke="transparent" strokeWidth="14" />
              </g>
            </g>

            {/* 2. PLS Outflow (CCD-01 Overflow to SX-EW & Cobalt Plant) */}
            <g
              onClick={e => selectPipe(e, 'PIPE-PLS')}
              onDoubleClick={() => setView('plant')}
              className="cursor-pointer group"
            >
              {isPipeSelected('PIPE-PLS') && (
                <path d="M 180 135 L 75 135 L 75 90" fill="none" stroke="#22d3ee" strokeWidth="9" opacity="0.45" />
              )}
              <AnimatedFlowPath
                d="M 180 135 L 75 135 L 75 90"
                stroke={isPipeSelected('PIPE-PLS') ? '#22d3ee' : '#34d399'}
                casingColor="#064e3b"
                strokeWidth={3.5}
                dashArray="10 5"
                dashCycle={15}
                duration={liquidDur}
                active={isFlowActive}
                markerEnd="url(#arrowPls)"
              />
              <path d="M 180 135 L 75 135 L 75 90" fill="none" stroke="transparent" strokeWidth="14" />
              <rect
                x="12"
                y="40"
                width="126"
                height="52"
                rx="4"
                fill="#064e3b"
                stroke={isPipeSelected('PIPE-PLS') ? '#22d3ee' : '#34d399'}
                strokeWidth={isPipeSelected('PIPE-PLS') ? '2.4' : '1.5'}
                className="group-hover:stroke-emerald-200 transition-colors"
              />
              <text x="75" y="56" fill="#6ee7b7" fontSize="9.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                PLS → BASSIN BP-PLS
              </text>
              <text x="75" y="72" fill="#a7f3d0" fontSize="8.5" textAnchor="middle" fontFamily="monospace">
                {state.kpis.plsCuGl.toFixed(2)} g/L Cu | {state.kpis.plsFlowM3h.toFixed(0)} m³/h
              </text>
            </g>

            {/* CCD-01 Overflow -> Bassin PLS (BP-PLS) */}
            <g onClick={e => selectPipe(e, 'PIPE-CCD1-PLS')} className="cursor-pointer">
              {isPipeSelected('PIPE-CCD1-PLS') && (
                <path d="M 138 66 L 264 66 L 264 548 L 365 548 L 365 608" fill="none" stroke="#22d3ee" strokeWidth="8" opacity="0.45" />
              )}
              <AnimatedFlowPath
                d="M 138 66 L 264 66 L 264 548 L 365 548 L 365 608"
                stroke={isPipeSelected('PIPE-CCD1-PLS') ? '#22d3ee' : '#10b981'}
                casingColor="#064e3b"
                strokeWidth={3}
                dashArray="10 6"
                dashCycle={16}
                duration={liquidDur}
                active={isFlowActive}
                markerEnd="url(#arrowPls)"
              />
              <path d="M 138 66 L 264 66 L 264 548 L 365 548 L 365 608" fill="none" stroke="transparent" strokeWidth="14" />
            </g>

            {/* Bassin PLS (BP-PLS) -> Pump P-701 -> U-300 SX */}
            <g onClick={e => selectPipe(e, 'PIPE-PLS')} className="cursor-pointer">
              {isPipeSelected('PIPE-PLS') && (
                <path d="M 448 608 L 448 538 L 285 538 L 285 45" fill="none" stroke="#22d3ee" strokeWidth="8" opacity="0.45" />
              )}
              <AnimatedFlowPath
                d="M 448 608 L 448 538 L 285 538 L 285 45"
                stroke={isPipeSelected('PIPE-PLS') ? '#22d3ee' : '#34d399'}
                casingColor="#064e3b"
                strokeWidth={3.2}
                dashArray="10 6"
                dashCycle={16}
                duration={liquidDur}
                active={isFlowActive && pondsState.plsPondTransferPumpOn}
                markerEnd="url(#arrowPls)"
              />
              <path d="M 448 608 L 448 538 L 285 538 L 285 45" fill="none" stroke="transparent" strokeWidth="14" />
              <rect x="218" y="66" width="134" height="18" rx="3" fill="#064e3b" stroke={isPipeSelected('PIPE-PLS') ? '#22d3ee' : '#34d399'} strokeWidth="1.1" />
              <text x="285" y="78" fill="#a7f3d0" fontSize="8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                P-701 BP-PLS → SX ({sx.plsInflowM3h.toFixed(0)} m³/h)
              </text>
            </g>

            {/* Acid Raffinate Recycle Line from BP-RAF -> LT-101 */}
            <g onClick={e => selectPipe(e, 'PIPE-RAFF-RECYCLE')} className="cursor-pointer">
              {isPipeSelected('PIPE-RAFF-RECYCLE') && (
                <path d="M 556 608 L 556 562 L -442 562 L -442 298" fill="none" stroke="#22d3ee" strokeWidth="8" opacity="0.45" />
              )}
              <AnimatedFlowPath
                d="M 556 608 L 556 562 L -442 562 L -442 298"
                stroke={isPipeSelected('PIPE-RAFF-RECYCLE') ? '#22d3ee' : '#38bdf8'}
                casingColor="#082f49"
                strokeWidth={2.4}
                dashArray="9 5"
                dashCycle={14}
                duration={liquidDur * 1.15}
                active={isFlowActive}
                markerEnd="url(#arrowWash)"
              />
              <path d="M 556 608 L 556 562 L -442 562 L -442 298" fill="none" stroke="transparent" strokeWidth="14" />
              <rect x="-220" y="553" width="380" height="17" rx="3" fill="#082f49" stroke="#0284c7" strokeWidth="0.9" />
              <text x="-30" y="564" fill="#7dd3fc" fontSize="8" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
                BP-RAF → RECYCLAGE ACIDE LIXIVIATION ({Math.max(0, (ponds.find(p => p.id === 'BP-RAF')?.outflowM3h ?? sx.raffinateFlowM3h) - cobalt.bleedInflowM3h).toFixed(0)} m³/h · {sx.raffinateAcidGl.toFixed(1)} g/L H₂SO₄)
              </text>
            </g>

            {/* ======================================================= */}
            {/* 2A. U-300F FLOTATION-SX (FLASH LEACH + LIX 984N)        */}
            {/* ======================================================= */}
            <g
              onClick={e => selectTarget(e, { kind: 'FLOT_SX', id: 'U-300F' })}
              onDoubleClick={() => focusDockSection('sx')}
              className="cursor-pointer group"
            >
              <rect
                x="-205"
                y="-95"
                width="380"
                height="140"
                rx="6"
                fill="#0f172a"
                stroke={inspectedTarget?.kind === 'FLOT_SX' ? '#22d3ee' : '#2dd4bf'}
                strokeWidth={inspectedTarget?.kind === 'FLOT_SX' ? '2.6' : '1.8'}
                className="group-hover:stroke-teal-300 transition-colors"
              />
              <text x="-192" y="-76" fill="#2dd4bf" fontSize="9.2" fontWeight="bold" fontFamily="monospace">
                U-300F · FLOTATION-SX (Flash Leach + LIX 984N)
              </text>
              <text x="163" y="-76" fill="#5eead4" fontSize="8" textAnchor="end" fontFamily="monospace">
                Ext {flotSx.extractionEfficiencyPct.toFixed(1)}% · +{flotSx.cuTransferredTph.toFixed(2)} t/h Cu
              </text>

              {[
                { id: 'FL-E1/2', label: 'Extraction', val: `${flotSx.inflowCuGl.toFixed(1)}→${flotSx.raffinateCuGl.toFixed(2)}`, color: '#2dd4bf' },
                { id: 'FL-W1', label: 'Scrubbing', val: `O/A ${flotSx.oaRatio.toFixed(2)}`, color: '#fbbf24' },
                { id: 'FL-S1/2', label: 'Stripping', val: `Eff ${flotSx.stripEfficiencyPct.toFixed(1)}%`, color: '#22d3ee' },
              ].map((cell, idx) => {
                const bx = -190 + idx * 120;
                return (
                  <g key={cell.id}>
                    <rect x={bx} y="-62" width="108" height="72" rx="4" fill="#1e293b" stroke={cell.color} strokeWidth="1.2" />
                    <rect x={bx + 2} y="-60" width="104" height="22" rx="2" fill="#f59e0b" fillOpacity="0.16" />
                    <rect x={bx + 2} y="-38" width="104" height="46" rx="2" fill={cell.color} fillOpacity="0.12" />
                    <text x={bx + 54} y="-45" fill="#fcd34d" fontSize="8.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                      {cell.id}
                    </text>
                    <text x={bx + 54} y="-23" fill="#e2e8f0" fontSize="7.8" textAnchor="middle" fontFamily="monospace">
                      {cell.label}
                    </text>
                    <text x={bx + 54} y="-6" fill="#5eead4" fontSize="7.5" textAnchor="middle" fontFamily="monospace">
                      {cell.val}
                    </text>
                  </g>
                );
              })}

              <text x="-15" y="34" fill="#99f6e4" fontSize="7.8" textAnchor="middle" fontFamily="monospace">
                Liqueur {flotSx.inflowM3h.toFixed(0)} m³/h · Raf Co {flotSx.raffinateCoGl.toFixed(2)} g/L → BP-RAF
              </text>
            </g>

            {/* Pipe U-300F -> EW Advance Electrolyte Header */}
            <g onClick={e => selectPipe(e, 'PIPE-ADV-ELEC')} className="cursor-pointer">
              {isPipeSelected('PIPE-ADV-ELEC') && (
                <path d="M 175 -56 L 195 -56 L 195 -114 L 795 -114 L 795 -95" fill="none" stroke="#22d3ee" strokeWidth="8" opacity="0.45" />
              )}
              <AnimatedFlowPath
                d="M 175 -56 L 195 -56 L 195 -114 L 795 -114 L 795 -95"
                stroke="#2dd4bf"
                casingColor="#115e59"
                strokeWidth={2.4}
                dashArray="8 4"
                dashCycle={12}
                duration={liquidDur}
                active={isFlowActive && flotSx.enabled}
                markerEnd="url(#arrowLiquid)"
              />
              <path d="M 175 -56 L 195 -56 L 195 -114 L 795 -114 L 795 -95" fill="none" stroke="transparent" strokeWidth="14" />
              <rect x="355" y="-124" width="215" height="16" rx="3" fill="#042f2e" stroke="#14b8a6" strokeWidth="1" />
              <text x="462" y="-113" fill="#5eead4" fontSize="7.6" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                U-300F Adv. Elec → U-400 EW ({flotSx.advanceElectrolyteFlowM3h.toFixed(0)} m³/h)
              </text>
            </g>

            {/* Pipe U-300F Raffinate -> BP-RAF */}
            <g onClick={e => selectPipe(e, 'PIPE-FLOTSX-RAF')} className="cursor-pointer">
              {isPipeSelected('PIPE-FLOTSX-RAF') && (
                <path d="M 155 45 L 155 53 L 642 53 L 642 544" fill="none" stroke="#22d3ee" strokeWidth="8" opacity="0.45" />
              )}
              <AnimatedFlowPath
                d="M 155 45 L 155 53 L 642 53"
                stroke={isPipeSelected('PIPE-FLOTSX-RAF') ? '#22d3ee' : '#2dd4bf'}
                casingColor="#115e59"
                strokeWidth={2.2}
                dashArray="7 4"
                dashCycle={11}
                duration={liquidDur}
                active={isFlowActive && flotSx.enabled}
                markerEnd="url(#arrowWash)"
              />
              <path d="M 155 45 L 155 53 L 642 53" fill="none" stroke="transparent" strokeWidth="12" />
            </g>

            {/* ======================================================= */}
            {/* 2B. U-300 COPPER SX (E-1, E-2, W-1, S-1, S-2)           */}
            {/* ======================================================= */}
            <g
              onClick={e => selectTarget(e, { kind: 'SX', id: 'U-300' })}
              onDoubleClick={() => focusDockSection('sx')}
              className="cursor-pointer group"
            >
              <rect
                x="220"
                y="-95"
                width="470"
                height="140"
                rx="6"
                fill="#0f172a"
                stroke={inspectedTarget?.kind === 'SX' ? '#22d3ee' : '#34d399'}
                strokeWidth={inspectedTarget?.kind === 'SX' ? '2.6' : '1.8'}
                className="group-hover:stroke-emerald-300 transition-colors"
              />
              <text x="234" y="-76" fill="#34d399" fontSize="9.5" fontWeight="bold" fontFamily="monospace">
                U-300 · SX CUIVRE (LIX 984N {sx.extractantVolPct.toFixed(0)}% · O/A {sx.oaRatio.toFixed(2)})
              </text>
              <text x="676" y="-76" fill="#6ee7b7" fontSize="8.5" textAnchor="end" fontFamily="monospace">
                Ext: {sx.extractionEfficiencyPct.toFixed(1)}% · Strip {(sx.stripEfficiencyPct ?? 97.5).toFixed(1)}%
              </text>

              {[
                { id: 'E-1 / E-2', label: 'Extraction', sub: `${sx.plsCuGl.toFixed(1)}→${sx.raffinateCuGl.toFixed(2)}g/L`, color: '#34d399' },
                { id: 'W-1', label: 'Lavage Org.', sub: 'Sélect. Cu/Co', color: '#fbbf24' },
                { id: 'S-1 / S-2', label: 'Stripping', sub: `Adv ${sx.advanceElectrolyteCuGl.toFixed(0)}g/L`, color: '#22d3ee' },
              ].map((cell, idx) => {
                const bx = 236 + idx * 148;
                return (
                  <g key={cell.id}>
                    <rect x={bx} y="-62" width="136" height="72" rx="4" fill="#1e293b" stroke={cell.color} strokeWidth="1.3" />
                    <rect x={bx + 2} y="-60" width="132" height="24" rx="2" fill="#f59e0b" fillOpacity="0.16" />
                    <rect x={bx + 2} y="-36" width="132" height="44" rx="2" fill={cell.color} fillOpacity="0.12" />
                    <text x={bx + 68} y="-43" fill="#fcd34d" fontSize="9" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                      {cell.id}
                    </text>
                    <text x={bx + 68} y="-22" fill="#e2e8f0" fontSize="8" textAnchor="middle" fontFamily="monospace">
                      {cell.label}
                    </text>
                    <text x={bx + 68} y="-6" fill="#bae6fd" fontSize="7.5" textAnchor="middle" fontFamily="monospace">
                      {cell.sub}
                    </text>
                  </g>
                );
              })}

              <text x="455" y="34" fill="#a7f3d0" fontSize="8" textAnchor="middle" fontFamily="monospace">
                Cu SX: {sx.cuTransferredTph.toFixed(2)} t/h · Total EW: {(sx.totalCuTransferredTph ?? sx.cuTransferredTph + flotSx.cuTransferredTph).toFixed(2)} t/h · Bleed Co: {cobalt.bleedInflowM3h.toFixed(0)} m³/h
              </text>
            </g>

            {/* SX <-> EW Electrolyte Loop */}
            <g onClick={e => selectPipe(e, 'PIPE-ADV-ELEC')} className="cursor-pointer">
              {isPipeSelected('PIPE-ADV-ELEC') && <path d="M 690 -44 L 770 -44" fill="none" stroke="#22d3ee" strokeWidth="8" opacity="0.45" />}
              <AnimatedFlowPath
                d="M 690 -44 L 770 -44"
                stroke="#22d3ee"
                casingColor="#083344"
                strokeWidth={3}
                dashArray="9 5"
                dashCycle={14}
                duration={liquidDur}
                active={isFlowActive}
                markerEnd="url(#arrowLiquid)"
              />
              <path d="M 690 -44 L 770 -44" fill="none" stroke="transparent" strokeWidth="12" />
              <text x="730" y="-52" fill="#67e8f9" fontSize="7.5" textAnchor="middle" fontFamily="monospace">
                Adv {sx.advanceElectrolyteFlowM3h.toFixed(0)}m³/h
              </text>
            </g>
            <g onClick={e => selectPipe(e, 'PIPE-SPENT-ELEC')} className="cursor-pointer">
              {isPipeSelected('PIPE-SPENT-ELEC') && <path d="M 770 -10 L 690 -10" fill="none" stroke="#22d3ee" strokeWidth="8" opacity="0.45" />}
              <AnimatedFlowPath
                d="M 770 -10 L 690 -10"
                stroke={isPipeSelected('PIPE-SPENT-ELEC') ? '#22d3ee' : '#94a3b8'}
                casingColor="#1e293b"
                strokeWidth={2.2}
                dashArray="7 4"
                dashCycle={11}
                duration={liquidDur}
                active={isFlowActive}
                markerEnd="url(#arrowLiquid)"
              />
              <path d="M 770 -10 L 690 -10" fill="none" stroke="transparent" strokeWidth="12" />
              <text x="730" y="3" fill="#94a3b8" fontSize="7.5" textAnchor="middle" fontFamily="monospace">
                Spent {sx.spentElectrolyteCuGl.toFixed(0)}g/L
              </text>
            </g>

            {/* ======================================================= */}
            {/* 2C. U-400 COPPER ELECTROWINNING (EW) -> CATHODES Cu     */}
            {/* ======================================================= */}
            <g
              onClick={e => selectTarget(e, { kind: 'EW', id: 'U-400' })}
              onDoubleClick={() => focusDockSection('ew')}
              className="cursor-pointer group"
            >
              <rect
                x="770"
                y="-95"
                width="360"
                height="140"
                rx="6"
                fill="#0f172a"
                stroke={inspectedTarget?.kind === 'EW' ? '#22d3ee' : '#f59e0b'}
                strokeWidth={inspectedTarget?.kind === 'EW' ? '2.6' : '1.8'}
                className="group-hover:stroke-amber-300 transition-colors"
              />
              <text x="784" y="-76" fill="#fcd34d" fontSize="9.5" fontWeight="bold" fontFamily="monospace">
                U-400 · ÉLECTROLYSE CUIVRE (EW)
              </text>
              <text x="1116" y="-76" fill={ew.rectifierRunning ? '#34d399' : '#f87171'} fontSize="8.5" fontWeight="bold" textAnchor="end" fontFamily="monospace">
                {ew.rectifierRunning ? 'REDRESSEUR ON' : 'REDRESSEUR OFF'} · {ew.rectifierPowerMw.toFixed(2)} MW
              </text>

              <rect x="784" y="-60" width="96" height="72" rx="4" fill="#1e293b" stroke={ew.rectifierRunning ? '#10b981' : '#ef4444'} strokeWidth="1.4" />
              <text x="832" y="-42" fill="#e2e8f0" fontSize="8.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                TR-401 DC
              </text>
              <text x="832" y="-24" fill="#fcd34d" fontSize="9" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                {ew.currentDensityAm2} A/m²
              </text>
              <text x="832" y="-7" fill="#94a3b8" fontSize="7.5" textAnchor="middle" fontFamily="monospace">
                {ew.cellVoltageV.toFixed(2)} V · {ew.activeCellsCount} cell.
              </text>

              <rect x="894" y="-60" width="220" height="72" rx="4" fill="#082f49" stroke="#38bdf8" strokeWidth="1.3" />
              {[0, 1, 2, 3, 4, 5].map(idx => (
                <g key={idx}>
                  <rect x={908 + idx * 34} y="-48" width="6" height="48" fill="#64748b" />
                  <rect x={920 + idx * 34} y="-48" width="8" height="48" fill={ew.rectifierRunning ? '#d97706' : '#78350f'} stroke="#fbbf24" strokeWidth="0.8" />
                </g>
              ))}
              <text x="1004" y="34" fill="#fde68a" fontSize="8" textAnchor="middle" fontFamily="monospace">
                Eff. Courant {ew.currentEfficiencyPct.toFixed(1)}% · {ew.specificEnergyKwhPerKg.toFixed(2)} kWh/kg
              </text>
            </g>

            {/* Cathode Output Pipe & Product Block */}
            <g onClick={e => selectPipe(e, 'PIPE-CATHODES')} className="cursor-pointer">
              {isPipeSelected('PIPE-CATHODES') && <path d="M 1130 -28 L 1175 -28" fill="none" stroke="#22d3ee" strokeWidth="8" opacity="0.45" />}
              <AnimatedFlowPath
                d="M 1130 -28 L 1175 -28"
                stroke="#f59e0b"
                casingColor="#78350f"
                strokeWidth={3.2}
                dashArray="8 4"
                dashCycle={12}
                duration={slurryDur}
                active={isFlowActive && ew.rectifierRunning}
                markerEnd="url(#arrowSolids)"
              />
              <path d="M 1130 -28 L 1175 -28" fill="none" stroke="transparent" strokeWidth="14" />
              <rect x="1175" y="-66" width="160" height="76" rx="6" fill="#0f172a" stroke={isPipeSelected('PIPE-CATHODES') ? '#22d3ee' : '#f59e0b'} strokeWidth="1.8" />
              <text x="1255" y="-44" fill="#fcd34d" fontSize="9.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                CATHODES CUIVRE
              </text>
              <text x="1255" y="-22" fill="#ffffff" fontSize="13" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                {ew.cathodeCuProductionTpd.toFixed(1)} t/j Cu
              </text>
              <text x="1255" y="-4" fill="#94a3b8" fontSize="8" textAnchor="middle" fontFamily="monospace">
                LME Grade A ({ew.cathodePurityPct.toFixed(2)}%)
              </text>
            </g>

            {/* SX Raffinate -> Bassin Raffinat (BP-RAF) */}
            <g onClick={e => selectPipe(e, 'PIPE-SX-RAF')} className="cursor-pointer">
              {isPipeSelected('PIPE-SX-RAF') && (
                <path d="M 642 45 L 642 544 L 605 544 L 605 608" fill="none" stroke="#22d3ee" strokeWidth="8" opacity="0.45" />
              )}
              <AnimatedFlowPath
                d="M 642 45 L 642 544 L 605 544 L 605 608"
                stroke={isPipeSelected('PIPE-SX-RAF') ? '#22d3ee' : '#38bdf8'}
                casingColor="#082f49"
                strokeWidth={2.8}
                dashArray="10 6"
                dashCycle={16}
                duration={liquidDur}
                active={isFlowActive}
                markerEnd="url(#arrowWash)"
              />
              <path d="M 642 45 L 642 544 L 605 544 L 605 608" fill="none" stroke="transparent" strokeWidth="14" />
            </g>

            {/* Bleed Raffinate Pipe Bassin Raffinat (BP-RAF) -> Pump P-702 -> U-450 Déferrage & Démanganésage */}
            <g onClick={e => selectPipe(e, 'PIPE-BLEED-CO')} className="cursor-pointer">
              {isPipeSelected('PIPE-BLEED-CO') && (
                <path d="M 672 608 L 672 94 L 860 94" fill="none" stroke="#22d3ee" strokeWidth="8" opacity="0.45" />
              )}
              <AnimatedFlowPath
                d="M 672 608 L 672 94 L 860 94"
                stroke={isPipeSelected('PIPE-BLEED-CO') ? '#22d3ee' : '#f59e0b'}
                casingColor="#451a03"
                strokeWidth={2.8}
                dashArray="10 6"
                dashCycle={16}
                duration={liquidDur}
                active={isFlowActive}
                markerEnd="url(#arrowIndigo)"
              />
              <path d="M 672 608 L 672 94 L 860 94" fill="none" stroke="transparent" strokeWidth="14" />
              <rect x="684" y="68" width="166" height="22" rx="4" fill="#1e1b4b" stroke={isPipeSelected('PIPE-BLEED-CO') ? '#22d3ee' : '#f59e0b'} strokeWidth="1.2" />
              <text x="767" y="82" fill="#fde68a" fontSize="7.6" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                P-702 → U-450 ({ironMn.inflowM3h.toFixed(0)} m³/h)
              </text>
            </g>

            {/* ======================================================= */}
            {/* 2C-bis. U-450 DÉFERRAGE & DÉMANGANÉSAGE (Fe / Mn)       */}
            {/* ======================================================= */}
            <g
              onClick={e => selectTarget(e, { kind: 'IRON_MN', id: 'U-450' })}
              onDoubleClick={() => focusDockSection('ironMnRemoval')}
              className="cursor-pointer group"
            >
              <rect
                x="860"
                y="56"
                width="460"
                height="74"
                rx="6"
                fill="#0f172a"
                stroke={inspectedTarget?.kind === 'IRON_MN' ? '#22d3ee' : '#f59e0b'}
                strokeWidth={inspectedTarget?.kind === 'IRON_MN' ? '2.6' : '1.8'}
                className="group-hover:stroke-amber-300 transition-colors"
              />
              <text x="872" y="72" fill="#fbbf24" fontSize="8.8" fontWeight="bold" fontFamily="monospace">
                U-450 · DÉFERRAGE &amp; DÉMANGANÉSAGE
              </text>
              <text x="1308" y="72" fill="#67e8f9" fontSize="8" textAnchor="end" fontFamily="monospace">
                Fe {ironMn.outletFePpm.toFixed(0)} ppm · Mn {ironMn.outletMnPpm.toFixed(0)} ppm
              </text>

              {/* Stage 1 Fe + CL-451 */}
              <rect x="872" y="80" width="198" height="40" rx="4" fill="#1e293b" stroke="#f59e0b" strokeWidth="1.2" />
              <text x="971" y="94" fill="#fde68a" fontSize="8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                TK-451/452 + CL-451 (Déferrage)
              </text>
              <text x="971" y="110" fill="#e2e8f0" fontSize="7.6" textAnchor="middle" fontFamily="monospace">
                pH {ironMn.deironingCurrentPh.toFixed(2)} · CaCO₃ {ironMn.limestoneDosingKgH.toFixed(0)} kg/h · -{ironMn.feRemovalPct.toFixed(1)}%
              </text>

              <AnimatedFlowPath
                d="M 1070 100 L 1094 100"
                stroke="#38bdf8"
                strokeWidth={2.2}
                dashArray="6 3"
                dashCycle={9}
                duration={liquidDur}
                active={isFlowActive && ironMn.feClarifierRunning}
                markerEnd="url(#arrowIndigo)"
              />

              {/* Stage 2 Mn + CL-452 */}
              <rect x="1094" y="80" width="214" height="40" rx="4" fill="#1e293b" stroke="#22d3ee" strokeWidth="1.2" />
              <text x="1201" y="94" fill="#67e8f9" fontSize="8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                TK-453/454 + CL-452 (Démang.)
              </text>
              <text x="1201" y="110" fill="#e2e8f0" fontSize="7.6" textAnchor="middle" fontFamily="monospace">
                pH {ironMn.demanganizationCurrentPh.toFixed(2)} · SO₂ {ironMn.so2AirDosingKgH.toFixed(0)} kg/h · -{ironMn.mnRemovalPct.toFixed(1)}%
              </text>
            </g>

            {/* Purified Co Solution Pipe U-450 -> U-510 Cobalt SX */}
            <g onClick={e => selectPipe(e, 'PIPE-FEMN-CO')} className="cursor-pointer">
              {isPipeSelected('PIPE-FEMN-CO') && (
                <path d="M 1320 94 L 1365 94 L 1365 -28 L 1400 -28" fill="none" stroke="#22d3ee" strokeWidth="8" opacity="0.45" />
              )}
              <AnimatedFlowPath
                d="M 1320 94 L 1365 94 L 1365 -28 L 1400 -28"
                stroke={isPipeSelected('PIPE-FEMN-CO') ? '#22d3ee' : '#38bdf8'}
                casingColor="#082f49"
                strokeWidth={2.8}
                dashArray="9 5"
                dashCycle={14}
                duration={liquidDur}
                active={isFlowActive && ironMn.mnClarifierRunning}
                markerEnd="url(#arrowWash)"
              />
              <path d="M 1320 94 L 1365 94 L 1365 -28 L 1400 -28" fill="none" stroke="transparent" strokeWidth="14" />
              <rect x="1324" y="34" width="84" height="26" rx="4" fill="#082f49" stroke={isPipeSelected('PIPE-FEMN-CO') ? '#22d3ee' : '#38bdf8'} strokeWidth="1.1" />
              <text x="1366" y="45" fill="#bae6fd" fontSize="7" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                U-450 → U-510
              </text>
              <text x="1366" y="55" fill="#7dd3fc" fontSize="6.8" textAnchor="middle" fontFamily="monospace">
                {ironMn.purifiedOutflowM3h.toFixed(0)} m³/h · {ironMn.purifiedCoGl.toFixed(2)}g/L
              </text>
            </g>

            {/* ======================================================= */}
            {/* 2C-ter. U-510 COBALT SX (CYANEX 272: E1/2, W1, S1/2)    */}
            {/* ======================================================= */}
            <g
              onClick={e => selectTarget(e, { kind: 'CO_SX', id: 'U-510' })}
              onDoubleClick={() => focusDockSection('sx')}
              className="cursor-pointer group"
            >
              <rect
                x="1400"
                y="-95"
                width="290"
                height="140"
                rx="6"
                fill="#0f172a"
                stroke={inspectedTarget?.kind === 'CO_SX' ? '#22d3ee' : '#38bdf8'}
                strokeWidth={inspectedTarget?.kind === 'CO_SX' ? '2.6' : '1.8'}
                className="group-hover:stroke-sky-300 transition-colors"
              />
              <text x="1412" y="-76" fill="#38bdf8" fontSize="9" fontWeight="bold" fontFamily="monospace">
                U-510 · SX COBALT (Cyanex 272)
              </text>
              <text x="1678" y="-76" fill="#7dd3fc" fontSize="8" textAnchor="end" fontFamily="monospace">
                Ext {cobaltSx.coExtractionEfficiencyPct.toFixed(1)}%
              </text>

              {[
                { id: 'Co-E1/2', label: 'Extraction', val: `pH ${cobaltSx.operatingPh.toFixed(1)}`, color: '#38bdf8' },
                { id: 'Co-W1', label: 'Scrub Mg', val: `O/A ${cobaltSx.oaRatio.toFixed(2)}`, color: '#fbbf24' },
                { id: 'Co-S1/2', label: 'Stripping', val: `${cobaltSx.stripLiquorCoGl.toFixed(0)} g/L`, color: '#818cf8' },
              ].map((blk, idx) => {
                const bx = 1412 + idx * 91;
                return (
                  <g key={blk.id}>
                    <rect x={bx} y="-60" width="84" height="72" rx="4" fill="#1e293b" stroke={blk.color} strokeWidth="1.2" />
                    <rect x={bx + 2} y="-58" width="80" height="22" rx="2" fill="#f59e0b" fillOpacity="0.16" />
                    <text x={bx + 42} y="-43" fill="#fde68a" fontSize="7.8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                      {blk.id}
                    </text>
                    <text x={bx + 42} y="-22" fill="#cbd5e1" fontSize="7.5" textAnchor="middle" fontFamily="monospace">
                      {blk.label}
                    </text>
                    <text x={bx + 42} y="-5" fill="#7dd3fc" fontSize="8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                      {blk.val}
                    </text>
                  </g>
                );
              })}

              <text x="1545" y="34" fill="#bae6fd" fontSize="7.8" textAnchor="middle" fontFamily="monospace">
                Strip {cobaltSx.stripLiquorFlowM3h.toFixed(1)} m³/h @ {cobaltSx.stripLiquorCoGl.toFixed(1)} g/L Co ({cobaltSx.coTransferredKgH.toFixed(0)} kg/h)
              </text>
            </g>

            {/* Pipe U-510 Co-SX Strip Liquor -> U-500 Cobalt Circuit */}
            <g onClick={e => selectPipe(e, 'PIPE-COSX-CO')} className="cursor-pointer">
              {isPipeSelected('PIPE-COSX-CO') && <path d="M 1690 -28 L 1730 -28" fill="none" stroke="#22d3ee" strokeWidth="8" opacity="0.45" />}
              <AnimatedFlowPath
                d="M 1690 -28 L 1730 -28"
                stroke={isPipeSelected('PIPE-COSX-CO') ? '#22d3ee' : '#818cf8'}
                casingColor="#312e81"
                strokeWidth={3}
                dashArray="8 4"
                dashCycle={12}
                duration={liquidDur}
                active={isFlowActive}
                markerEnd="url(#arrowIndigo)"
              />
              <path d="M 1690 -28 L 1730 -28" fill="none" stroke="transparent" strokeWidth="14" />
            </g>

            {/* ======================================================= */}
            {/* 2D. U-500 COBALT CIRCUIT (TK-501..504 + FP-501)         */}
            {/* ======================================================= */}
            <g
              onClick={e => selectTarget(e, { kind: 'COBALT', id: 'U-500' })}
              onDoubleClick={() => focusDockSection('cobalt')}
              className="cursor-pointer group"
            >
              <rect
                x="1730"
                y="-95"
                width="410"
                height="140"
                rx="6"
                fill="#0f172a"
                stroke={inspectedTarget?.kind === 'COBALT' ? '#22d3ee' : '#818cf8'}
                strokeWidth={inspectedTarget?.kind === 'COBALT' ? '2.6' : '1.8'}
                className="group-hover:stroke-indigo-300 transition-colors"
              />
              <text x="1744" y="-76" fill="#a5b4fc" fontSize="9.2" fontWeight="bold" fontFamily="monospace">
                U-500 · PRÉCIPITATION COBALT Co(OH)₂
              </text>
              <text x="2128" y="-76" fill="#c7d2fe" fontSize="8.2" textAnchor="end" fontFamily="monospace">
                {cobalt.reagentType}: {cobalt.reagentConsumptionKgH.toFixed(0)} kg/h · Rdt {cobalt.coPrecipitationYieldPct.toFixed(1)}%
              </text>

              {[
                { id: 'TK-501/502', label: 'Purif. Trace', val: `pH ${cobalt.impurityRemovalPh.toFixed(2)}`, stroke: '#f59e0b' },
                { id: 'TK-503/504', label: 'Précip. Co(OH)₂', val: `pH ${cobalt.coPrecipitationPh.toFixed(2)}`, stroke: '#818cf8' },
                { id: 'FP-501', label: 'Filtre Presse', val: `H₂O ${cobalt.cobaltCakeMoisturePct.toFixed(0)}%`, stroke: '#22d3ee' },
              ].map((blk, idx) => {
                const bx = 1744 + idx * 131;
                return (
                  <g key={blk.id}>
                    <rect x={bx} y="-60" width="116" height="72" rx="4" fill="#1e293b" stroke={blk.stroke} strokeWidth="1.4" />
                    <text x={bx + 58} y="-41" fill="#e2e8f0" fontSize="8.2" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                      {blk.id}
                    </text>
                    <text x={bx + 58} y="-23" fill="#cbd5e1" fontSize="7.8" textAnchor="middle" fontFamily="monospace">
                      {blk.label}
                    </text>
                    <text x={bx + 58} y="-6" fill="#a5b4fc" fontSize="8.2" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                      {blk.val}
                    </text>
                    {idx < 2 && (
                      <AnimatedFlowPath
                        d={`M ${bx + 116} -24 L ${bx + 131} -24`}
                        stroke="#818cf8"
                        strokeWidth={2.2}
                        dashArray="5 3"
                        dashCycle={8}
                        duration={liquidDur}
                        active={isFlowActive}
                        markerEnd="url(#arrowIndigo)"
                      />
                    )}
                  </g>
                );
              })}

              <text x="1935" y="34" fill="#c7d2fe" fontSize="8" textAnchor="middle" fontFamily="monospace">
                Barren Co: {cobalt.barrenCoPpm.toFixed(1)} ppm · Cake @ {cobalt.cobaltCakeCoPct.toFixed(1)}% Co
              </text>
            </g>

            {/* Cake Co(OH)2 Product Box */}
            <g onClick={e => selectPipe(e, 'PIPE-CAKE-CO')} className="cursor-pointer">
              {isPipeSelected('PIPE-CAKE-CO') && <path d="M 2140 -28 L 2175 -28" fill="none" stroke="#22d3ee" strokeWidth="8" opacity="0.45" />}
              <AnimatedFlowPath
                d="M 2140 -28 L 2175 -28"
                stroke="#818cf8"
                casingColor="#312e81"
                strokeWidth={3.2}
                dashArray="8 4"
                dashCycle={12}
                duration={slurryDur}
                active={isFlowActive}
                markerEnd="url(#arrowIndigo)"
              />
              <path d="M 2140 -28 L 2175 -28" fill="none" stroke="transparent" strokeWidth="14" />
              <rect x="2175" y="-66" width="160" height="76" rx="6" fill="#0f172a" stroke={isPipeSelected('PIPE-CAKE-CO') ? '#22d3ee' : '#818cf8'} strokeWidth="1.8" />
              <text x="2255" y="-44" fill="#a5b4fc" fontSize="9.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                CAKE Co(OH)₂
              </text>
              <text x="2255" y="-22" fill="#ffffff" fontSize="13" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                {cobalt.coMetalProductionTpd.toFixed(2)} t/j Co
              </text>
              <text x="2255" y="-4" fill="#c7d2fe" fontSize="8" textAnchor="middle" fontFamily="monospace">
                {cobalt.coHydroxideCakeTpd.toFixed(1)} t/j @ {cobalt.cobaltCakeCoPct.toFixed(1)}% Co
              </text>
            </g>

            {/* 3. Wash Water Inflow (From Right to CCD-07) */}
            <g
              onClick={e => selectTarget(e, { kind: 'WASH_WATER', id: 'WASH-WATER' })}
              onDoubleClick={() => setSelectedSection('washRatio')}
              className="cursor-pointer group"
            >
              <rect
                x="1440"
                y="145"
                width="155"
                height="56"
                rx="5"
                fill={state.masterAutoRatioEnabled ? '#064e3b' : '#451a03'}
                stroke={inspectedTarget?.kind === 'WASH_WATER' ? '#22d3ee' : state.masterAutoRatioEnabled ? '#34d399' : '#f59e0b'}
                strokeWidth={inspectedTarget?.kind === 'WASH_WATER' ? '2.6' : '1.8'}
                className="group-hover:stroke-sky-300 transition-all filter drop-shadow"
              />
              <text x="1517" y="160" fill={state.masterAutoRatioEnabled ? '#6ee7b7' : '#fcd34d'} fontSize="9" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                EAU DE LAVAGE CCD-07
              </text>
              <text x="1517" y="173" fill="#ffffff" fontSize="9" textAnchor="middle" fontFamily="monospace" fontWeight="bold">
                {state.inputs.washWaterFlowM3h.toFixed(0)} m³/h • {state.masterAutoRatioEnabled ? 'AUTO (Ratio)' : 'MANUEL'}
              </text>
              <text x="1517" y="188" fill="#bae6fd" fontSize="8" textAnchor="middle" fontFamily="monospace">
                {state.kpis.washRatio.toFixed(2)} W/Lu · T={state.kpis.tailingsSolidsTph.toFixed(0)} t/h · {state.kpis.tailingsSolidsPct.toFixed(0)}%
              </text>
            </g>

            {/* Wash Water Pipe to CCD-07 */}
            <g onClick={e => selectPipe(e, 'PIPE-WASH-WATER')} className="cursor-pointer">
              {isPipeSelected('PIPE-WASH-WATER') && (
                <path d="M 1440 173 L 1330 173 L 1330 220" fill="none" stroke="#22d3ee" strokeWidth="9" opacity="0.45" />
              )}
              <AnimatedFlowPath
                d="M 1440 173 L 1330 173 L 1330 220"
                stroke={isPipeSelected('PIPE-WASH-WATER') ? '#22d3ee' : '#38bdf8'}
                casingColor="#082f49"
                strokeWidth={3.5}
                dashArray="9 5"
                dashCycle={14}
                duration={washDur}
                active={isFlowActive}
                markerEnd="url(#arrowWash)"
              />
              <path d="M 1440 173 L 1330 173 L 1330 220" fill="none" stroke="transparent" strokeWidth="14" />
            </g>

            {/* 4. NEUTRALIZATION SECTION (4-TANK CASCADE) & FINAL TAILINGS TO TSF */}
            <g>
              {/* Slurry Pipe from CCD-07 Underflow into Neutralization Tank TK-201 */}
              {(() => {
                const ccd7 = decanters[6];
                const ccd7ValveOpen = ccd7 ? ccd7.underflowValveOpen !== false : true;
                const ccd7TransferActive = Boolean(ccd7?.underflowPumpRunning && ccd7ValveOpen);
                return (
                  <g onClick={e => selectPipe(e, 'PIPE-CCD7-NEUT')} className="cursor-pointer">
                    {isPipeSelected('PIPE-CCD7-NEUT') && (
                      <path d="M 1330 525 L 1430 525" fill="none" stroke="#22d3ee" strokeWidth="9" opacity="0.45" />
                    )}
                    <AnimatedFlowPath
                      d="M 1330 525 L 1430 525"
                      stroke={isPipeSelected('PIPE-CCD7-NEUT') ? '#22d3ee' : ccd7TransferActive ? '#f59e0b' : '#ef4444'}
                      casingColor={ccd7TransferActive ? '#78350f' : '#450a0a'}
                      strokeWidth={3.5}
                      dashArray="9 5"
                      dashCycle={14}
                      duration={slurryDur}
                      active={isFlowActive && ccd7TransferActive}
                      markerEnd="url(#arrowSolids)"
                    />
                    <path d="M 1330 525 L 1430 525" fill="none" stroke="transparent" strokeWidth="14" />
                    {ccd7 && (
                      <SlurryValveSvg
                        cx={1380}
                        cy={525}
                        orientation="horizontal"
                        tagPlacement="top"
                        tag="XV-07"
                        open={ccd7ValveOpen}
                        blockedAlert={ccd7.underflowPumpRunning && !ccd7ValveOpen}
                        simRunning={isFlowActive && ccd7TransferActive}
                        scale={0.92}
                        onToggle={e => {
                          e.stopPropagation();
                          updateDecanter(ccd7.id, { underflowValveOpen: !ccd7ValveOpen });
                        }}
                        ariaLabel={`XV-07 ${ccd7ValveOpen ? 'OPEN' : 'CLOSED'}`}
                      />
                    )}
                  </g>
                );
              })()}

              {/* Lime Storage / Dosing Silo (Ca(OH)2) */}
              <g onClick={() => setSelectedSection('neutralization')} className="cursor-pointer">
                <rect
                  x="1580"
                  y="342"
                  width="130"
                  height="40"
                  rx="4"
                  fill="#0f172a"
                  stroke="#38bdf8"
                  strokeWidth="1.5"
                />
                <text x="1645" y="358" fill="#7dd3fc" fontSize="8.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                  SILO LAIT DE CHAUX Ca(OH)₂
                </text>
                <text x="1645" y="372" fill="#bae6fd" fontSize="8" textAnchor="middle" fontFamily="monospace">
                  Total: {state.neutralizationSection.limeDosingRateKgH.toFixed(0)} kg/h | 4 Réacteurs
                </text>
              </g>

              {/* Lime distribution header line across the 4 tanks */}
              <AnimatedFlowPath
                d="M 1645 382 L 1645 405 L 1472 405"
                stroke="#38bdf8"
                strokeWidth={2.5}
                dashArray="6 4"
                dashCycle={10}
                duration={washDur * 1.2}
                active={isFlowActive && state.neutralizationSection.limePumpRunning}
              />
              <AnimatedFlowPath
                d="M 1645 382 L 1645 405 L 1818 405"
                stroke="#38bdf8"
                strokeWidth={2.5}
                dashArray="6 4"
                dashCycle={10}
                duration={washDur * 1.2}
                active={isFlowActive && state.neutralizationSection.limePumpRunning}
              />

              {/* 4 Neutralization Tanks in Cascade */}
              {(state.neutralizationSection.tanks && state.neutralizationSection.tanks.length === 4
                ? state.neutralizationSection.tanks
                : [
                    { id: 'TK-201', name: 'TK-201', stageNumber: 1, roleFr: 'Acide & Fe', tankLevelPct: 82, currentPh: 4.2, limeDosingRateKgH: 1800, precipitantDosingKgH: 1800, agitatorRunning: true },
                    { id: 'TK-202', name: 'TK-202', stageNumber: 2, roleFr: 'Pré-Neut.', tankLevelPct: 84, currentPh: 6.2, limeDosingRateKgH: 1200, precipitantDosingKgH: 1200, agitatorRunning: true },
                    { id: 'TK-203', name: 'TK-203', stageNumber: 3, roleFr: 'Précip. Cu/Co', tankLevelPct: 85, currentPh: 8.0, limeDosingRateKgH: 950, precipitantDosingKgH: 950, agitatorRunning: true },
                    { id: 'TK-204', name: 'TK-204', stageNumber: 4, roleFr: 'Finition TSF', tankLevelPct: 80, currentPh: 8.8, limeDosingRateKgH: 350, precipitantDosingKgH: 350, agitatorRunning: true },
                  ]
              ).map((tank, idx) => {
                const tankX = 1430 + idx * 115;
                const centerX = tankX + 42.5;
                const nextTankX = tankX + 115;
                const fillHeight = ((tank.tankLevelPct ?? 82) / 100) * 81;
                const isTargetPh = tank.currentPh >= (idx === 3 ? 8.2 : idx === 2 ? 7.6 : 3.5);
                const isNeutSel = inspectedTarget?.kind === 'NEUT_TANK' && inspectedTarget.id === tank.id;
                const pipeId = `PIPE-NEUT-${idx}`;
                const pipeSel = isPipeSelected(pipeId);
                const pipeD = idx < 3 ? `M ${tankX + 85} 490 L ${nextTankX} 490` : `M ${tankX + 85} 490 L 1905 490`;

                return (
                  <g key={tank.id || idx}>
                    <AnimatedFlowPath
                      d={`M ${centerX} 405 L ${centerX} 445`}
                      stroke="#38bdf8"
                      strokeWidth={2}
                      dashArray="5 3"
                      dashCycle={8}
                      duration={washDur * 1.2}
                      active={isFlowActive && state.neutralizationSection.limePumpRunning}
                    />
                    <circle cx={centerX} cy={425} r="3" fill="#38bdf8" />

                    <g
                      onClick={e => selectTarget(e, { kind: 'NEUT_TANK', id: tank.id, stageNumber: idx + 1 })}
                      onDoubleClick={() => setSelectedSection('neutralization')}
                      className="cursor-pointer group"
                    >
                      <rect
                        x={tankX}
                        y={445}
                        width={85}
                        height={85}
                        rx={4}
                        fill="#1e293b"
                        stroke={isNeutSel ? '#22d3ee' : isTargetPh ? '#10b981' : '#f59e0b'}
                        strokeWidth={isNeutSel ? '2.6' : '1.8'}
                        className="group-hover:stroke-emerald-300 transition-colors"
                      />
                      <rect x={tankX + 2} y={528 - fillHeight} width={81} height={fillHeight} rx={2} fill="url(#mudGradient)" opacity="0.8" />
                      <line x1={centerX} y1={435} x2={centerX} y2={515} stroke="#94a3b8" strokeWidth="2" />
                      <line x1={centerX - 16} y1={510} x2={centerX + 16} y2={510} stroke="#10b981" strokeWidth="2" />
                      <circle cx={centerX} cy={433} r="4.5" fill="#334155" stroke={tank.agitatorRunning !== false ? '#34d399' : '#64748b'} strokeWidth="1.5" />

                      <rect x={tankX + 4} y={452} width={77} height={14} rx={2} fill="#0f172a" opacity="0.9" />
                      <text x={centerX} y={462} fill="#fcd34d" fontSize="8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                        {tank.id} ({tank.roleFr || `Étage ${idx + 1}`})
                      </text>

                      <rect
                        x={centerX - 30}
                        y={471}
                        width={60}
                        height={17}
                        rx={8}
                        fill={tank.currentPh >= 8.0 ? '#064e3b' : tank.currentPh >= 6.0 ? '#713f12' : '#78350f'}
                        stroke={tank.currentPh >= 8.0 ? '#34d399' : tank.currentPh >= 6.0 ? '#f59e0b' : '#fbbf24'}
                        strokeWidth="1.2"
                      />
                      <text x={centerX} y={483} fill={tank.currentPh >= 8.0 ? '#a7f3d0' : tank.currentPh >= 6.0 ? '#fde047' : '#fef08a'} fontSize="8.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                        pH {tank.currentPh.toFixed(2)}
                      </text>

                      <text x={centerX} y={503} fill="#bae6fd" fontSize="7" textAnchor="middle" fontFamily="monospace">
                        Chaux: {(tank.limeDosingRateKgH ?? tank.precipitantDosingKgH ?? 0).toFixed(0)} kg/h
                      </text>
                      <text x={centerX} y={520} fill="#94a3b8" fontSize="6.5" textAnchor="middle" fontFamily="monospace">
                        Niv: {(tank.tankLevelPct ?? 82).toFixed(0)}%
                      </text>
                    </g>

                    {/* Clickable Inter-tank cascade pipe or final TSF pipe */}
                    <g onClick={e => selectPipe(e, pipeId)} className="cursor-pointer">
                      {pipeSel && <path d={pipeD} fill="none" stroke="#22d3ee" strokeWidth="9" opacity="0.45" />}
                      <AnimatedFlowPath
                        d={pipeD}
                        stroke={pipeSel ? '#22d3ee' : idx < 3 ? '#f59e0b' : '#10b981'}
                        casingColor={idx < 3 ? '#78350f' : '#064e3b'}
                        strokeWidth={3.5}
                        dashArray="9 5"
                        dashCycle={14}
                        duration={slurryDur}
                        active={isFlowActive}
                        markerEnd="url(#arrowSolids)"
                      />
                      <path d={pipeD} fill="none" stroke="transparent" strokeWidth="14" />
                    </g>
                  </g>
                );
              })}

              {/* TSF Terminal Box (Parc à Stériles) */}
              <g
                onClick={e => selectTarget(e, { kind: 'TSF', id: 'TSF' })}
                onDoubleClick={() => setSelectedSection('neutralization')}
                className="cursor-pointer group"
              >
                <rect
                  x="1905"
                  y="460"
                  width="160"
                  height="64"
                  rx="4"
                  fill="#022c22"
                  stroke={inspectedTarget?.kind === 'TSF' ? '#22d3ee' : '#10b981'}
                  strokeWidth={inspectedTarget?.kind === 'TSF' ? '2.6' : '1.8'}
                />
                <text x="1985" y="478" fill="#6ee7b7" fontSize="9.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                  PARC À STÉRILES (TSF)
                </text>
                <text x="1985" y="492" fill="#a7f3d0" fontSize="8" textAnchor="middle" fontFamily="monospace">
                  Rejet Neutralisé (pH {state.neutralizationSection.currentPh.toFixed(2)})
                </text>
                <text x="1985" y="505" fill="#bae6fd" fontSize="7.5" textAnchor="middle" fontFamily="monospace">
                  Précip Cu: {state.neutralizationSection.metalPrecipitationEfficiencyPct.toFixed(1)}% | Gypse
                </text>
                <text x="1985" y="517" fill="#94a3b8" fontSize="7" textAnchor="middle" fontFamily="monospace">
                  Cu résiduel: {(state.kpis.tailingsCuGl * (1 - state.neutralizationSection.metalPrecipitationEfficiencyPct / 100)).toFixed(4)} g/L
                </text>
              </g>
            </g>

            {/* ======================================================= */}
            {/* INTER-STAGE PIPING NETWORKS */}
            {/* ======================================================= */}

            {/* A. Counter-Current Overflow Lines (7 -> 6 -> 5 -> 4 -> 3 -> 2 -> 1) */}
            {decanters.slice(1).map((d, i) => {
              const fromX = getDecanterX(i + 1);
              const toX = getDecanterX(i);
              const ovfFlow = d.overflowFlowM3h;
              const pipeId = `PIPE-OVF-${i + 1}`;
              const pipeSel = isPipeSelected(pipeId);
              const dPath = `M ${fromX - 58} 228 L ${fromX - 58} 145 L ${toX + 20} 145 L ${toX + 20} 220`;

              return (
                <g key={`ovf-pipe-${i}`} onClick={e => selectPipe(e, pipeId)} className="cursor-pointer group">
                  {pipeSel && <path d={dPath} fill="none" stroke="#ffffff" strokeWidth="7" opacity="0.35" />}
                  <AnimatedFlowPath
                    d={dPath}
                    stroke={pipeSel ? '#67e8f9' : '#22d3ee'}
                    casingColor="#083344"
                    strokeWidth={pipeSel ? 3.5 : 2.6}
                    dashArray="10 6"
                    dashCycle={16}
                    duration={liquidDur}
                    active={isFlowActive}
                    markerEnd="url(#arrowLiquid)"
                  />
                  {isFlowActive && !prefersReducedMotion && (
                    <motion.circle
                      cy={145}
                      r={3.2}
                      fill="#67e8f9"
                      initial={{ cx: fromX - 58, opacity: 0 }}
                      animate={{
                        cx: [fromX - 58, toX + 20],
                        opacity: [0, 1, 1, 0],
                      }}
                      transition={{
                        duration: liquidDur * 1.4,
                        repeat: Infinity,
                        ease: 'linear',
                        delay: i * 0.14,
                      }}
                    />
                  )}
                  <path d={dPath} fill="none" stroke="transparent" strokeWidth="14" />
                  <rect
                    x={(fromX + toX) / 2 - 32}
                    y="135"
                    width="44"
                    height="17"
                    rx="3"
                    fill={pipeSel ? '#155e75' : '#083344'}
                    stroke={pipeSel ? '#67e8f9' : '#0891b2'}
                    strokeWidth={pipeSel ? '1.8' : '1'}
                  />
                  <text
                    x={(fromX + toX) / 2 - 10}
                    y="147"
                    fill="#67e8f9"
                    fontSize="8.5"
                    fontFamily="monospace"
                    textAnchor="middle"
                  >
                    {ovfFlow.toFixed(0)}m³/h
                  </text>
                </g>
              );
            })}

            {/* B. Forward Underflow Slurry Lines (1 -> 2 -> 3 -> 4 -> 5 -> 6 -> 7) */}
            {decanters.slice(0, 6).map((d, i) => {
              const fromX = getDecanterX(i);
              const toX = getDecanterX(i + 1);
              const undFlow = d.underflowActualFlowM3h;
              const pipeId = `PIPE-UND-${i}`;
              const pipeSel = isPipeSelected(pipeId);
              const valveOpen = d.underflowValveOpen !== false;
              const transferActive = d.underflowPumpRunning && valveOpen;
              const dPath = `M ${fromX} 485 L ${fromX} 525 L ${toX - 20} 525 L ${toX - 20} 250`;

              return (
                <g key={`und-pipe-${i}`} onClick={e => selectPipe(e, pipeId)} className="cursor-pointer group">
                  {pipeSel && <path d={dPath} fill="none" stroke="#22d3ee" strokeWidth="8" opacity="0.4" />}
                  <AnimatedFlowPath
                    d={dPath}
                    stroke={pipeSel ? '#22d3ee' : transferActive ? '#d97706' : '#ef4444'}
                    casingColor={transferActive ? '#451a03' : '#450a0a'}
                    strokeWidth={pipeSel ? 3.8 : 3}
                    dashArray="9 5"
                    dashCycle={14}
                    duration={slurryDur}
                    active={isFlowActive && transferActive}
                    markerEnd="url(#arrowSolids)"
                  />
                  {isFlowActive && transferActive && !prefersReducedMotion && (
                    <motion.circle
                      cy={525}
                      r={3.4}
                      fill="#fbbf24"
                      initial={{ cx: fromX, opacity: 0 }}
                      animate={{
                        cx: [fromX, toX - 20],
                        opacity: [0, 1, 1, 0],
                      }}
                      transition={{
                        duration: slurryDur * 1.45,
                        repeat: Infinity,
                        ease: 'linear',
                        delay: i * 0.14,
                      }}
                    />
                  )}
                  <path d={dPath} fill="none" stroke="transparent" strokeWidth="14" />
                  <rect
                    x={(fromX + toX) / 2 - 42}
                    y="515"
                    width="44"
                    height="17"
                    rx="3"
                    fill={pipeSel ? '#78350f' : '#451a03'}
                    stroke={pipeSel ? '#22d3ee' : transferActive ? '#b45309' : '#ef4444'}
                    strokeWidth={pipeSel ? '1.8' : '1'}
                  />
                  <text
                    x={(fromX + toX) / 2 - 20}
                    y="527"
                    fill="#fde68a"
                    fontSize="8.5"
                    fontFamily="monospace"
                    textAnchor="middle"
                  >
                    {undFlow.toFixed(0)}m³/h
                  </text>
                  <SlurryValveSvg
                    cx={(fromX + toX) / 2 + 28}
                    cy={525}
                    orientation="horizontal"
                    tagPlacement="top"
                    tag={`XV-0${d.stageNumber}`}
                    open={valveOpen}
                    blockedAlert={d.underflowPumpRunning && !valveOpen}
                    simRunning={isFlowActive && transferActive}
                    scale={0.88}
                    onToggle={e => {
                      e.stopPropagation();
                      updateDecanter(d.id, { underflowValveOpen: !valveOpen });
                    }}
                    ariaLabel={`XV-0${d.stageNumber} ${valveOpen ? 'OPEN' : 'CLOSED'}`}
                  />
                </g>
              );
            })}

            {/* ======================================================= */}
            {/* 7 DECANTERS (CCD-01 TO CCD-07) */}
            {/* ======================================================= */}
            {decanters.map((d, index) => {
              const cx = getDecanterX(index);
              const isSelected =
                selectedDecanterId === d.id ||
                (inspectedTarget?.kind === 'CCD_STAGE' && inspectedTarget.id === d.id);
              const hasCriticalAlarm = state.alarms.some(
                a => a.equipmentId === d.id && !a.cleared && a.severity === 'CRITICAL'
              );
              const hasWarningAlarm = state.alarms.some(
                a => a.equipmentId === d.id && !a.cleared && a.severity === 'WARNING'
              );

              const bedPx = Math.min(130, Math.max(10, (d.bedLevelM / 3.8) * 130));
              const bedTopY = 430 - bedPx;
              const coneHalfWidthAtY = bedTopY < 330
                ? 58
                : 15 + ((330 - bedTopY + 100) / 100) * 43;

              return (
                <g
                  key={d.id}
                  onClick={e =>
                    selectTarget(e, {
                      kind: 'CCD_STAGE',
                      id: d.id,
                      stageNumber: d.stageNumber,
                    })
                  }
                  onDoubleClick={() => setSelectedDecanterId(d.id)}
                  className="cursor-pointer transition-transform duration-100 hover:opacity-95"
                >
                  {/* Selection Ring */}
                  {isSelected && (
                    <ellipse
                      cx={cx}
                      cy={320}
                      rx="74"
                      ry="125"
                      fill="none"
                      stroke="#f59e0b"
                      strokeWidth="2"
                      strokeDasharray="4 2"
                    />
                  )}

                  {/* Alarm Pulsing Halo */}
                  {hasCriticalAlarm && (
                    <circle
                      cx={cx}
                      cy={210}
                      r="22"
                      fill="#ef4444"
                      opacity="0.25"
                      className="animate-ping"
                    />
                  )}

                  {/* Tank Liquor Body (Clear Cyan / Solution) */}
                  <path
                    d={`
                      M ${cx - 58} 230
                      L ${cx + 58} 230
                      L ${cx + 58} 330
                      L ${cx + 12} 430
                      L ${cx - 12} 430
                      L ${cx - 58} 330
                      Z
                    `}
                    fill="url(#liquorGradient)"
                    stroke="#334155"
                    strokeWidth="1.5"
                  />

                  {/* Settled Mud Bed (Compacted Slurry Layer) */}
                  <path
                    d={`
                      M ${cx - coneHalfWidthAtY} ${bedTopY}
                      L ${cx + coneHalfWidthAtY} ${bedTopY}
                      L ${cx + (bedTopY < 330 ? 58 : coneHalfWidthAtY)} ${bedTopY < 330 ? 330 : bedTopY}
                      L ${cx + 12} 430
                      L ${cx - 12} 430
                      L ${cx - (bedTopY < 330 ? 58 : coneHalfWidthAtY)} ${bedTopY < 330 ? 330 : bedTopY}
                      Z
                    `}
                    fill="url(#mudGradient)"
                  />

                  {/* Tank External Structure Outline */}
                  <path
                    d={`
                      M ${cx - 60} 225
                      L ${cx + 60} 225
                      L ${cx + 60} 330
                      L ${cx + 14} 430
                      L ${cx - 14} 430
                      L ${cx - 60} 330
                      Z
                    `}
                    fill="none"
                    stroke={isSelected ? '#f59e0b' : '#64748b'}
                    strokeWidth={isSelected ? '2.5' : '1.8'}
                  />

                  {/* Overflow Launder on rim */}
                  <rect
                    x={cx - 64}
                    y="222"
                    width="128"
                    height="8"
                    rx="2"
                    fill="#1e293b"
                    stroke="#475569"
                    strokeWidth="1"
                  />

                  {/* Feedwell in the center */}
                  <rect
                    x={cx - 18}
                    y="215"
                    width="36"
                    height="38"
                    rx="1"
                    fill="#0f172a"
                    stroke="#94a3b8"
                    strokeWidth="1.2"
                  />
                  <text
                    x={cx}
                    y="238"
                    fill="#94a3b8"
                    fontSize="7"
                    fontFamily="monospace"
                    textAnchor="middle"
                  >
                    FEEDWELL
                  </text>

                  {/* Center Rake Drive & Motor Unit */}
                  <rect
                    x={cx - 14}
                    y="185"
                    width="28"
                    height="18"
                    rx="2"
                    fill="#334155"
                    stroke="#e2e8f0"
                    strokeWidth="1"
                  />
                  {/* Shaft */}
                  <line
                    x1={cx}
                    y1="203"
                    x2={cx}
                    y2="415"
                    stroke="#94a3b8"
                    strokeWidth="2.5"
                  />

                  {/* Rake Blades (Angled in cone) */}
                  <line
                    x1={cx - 48}
                    y1="345"
                    x2={cx}
                    y2="415"
                    stroke="#cbd5e1"
                    strokeWidth="2"
                  />
                  <line
                    x1={cx + 48}
                    y1="345"
                    x2={cx}
                    y2="415"
                    stroke="#cbd5e1"
                    strokeWidth="2"
                  />
                  {/* Rake teeth */}
                  {[-36, -24, -12, 12, 24, 36].map((tx, tidx) => (
                    <line
                      key={`tooth-${tidx}`}
                      x1={cx + tx}
                      y1={415 - (Math.abs(tx) * 0.9)}
                      x2={cx + tx}
                      y2={415 - (Math.abs(tx) * 0.9) + 8}
                      stroke="#f59e0b"
                      strokeWidth="1.5"
                    />
                  ))}

                  {/* Underflow Slurry Pump P-0X at apex */}
                  <g>
                    {/* Suction spool */}
                    <line x1={cx} y1="430" x2={cx} y2="455" stroke="#64748b" strokeWidth="4" />
                    <SlurryPumpSvg
                      cx={cx}
                      cy={464}
                      label={`P-0${d.stageNumber}`}
                      running={d.underflowPumpRunning}
                      speedPct={d.underflowPumpSpeedPct}
                      simRunning={isFlowActive}
                      scale={1.0}
                      onToggle={e => {
                        e.stopPropagation();
                        updateDecanter(d.id, { underflowPumpRunning: !d.underflowPumpRunning });
                      }}
                      ariaLabel={`P-0${d.stageNumber} ${d.underflowPumpRunning ? 'ON' : 'OFF'}`}
                    />
                  </g>

                  {/* Tag Plate (CCD-01...07) */}
                  <g>
                    <rect
                      x={cx - 36}
                      y="162"
                      width="72"
                      height="20"
                      rx="3"
                      fill={isSelected ? '#f59e0b' : '#1e293b'}
                      stroke={hasCriticalAlarm ? '#ef4444' : hasWarningAlarm ? '#f59e0b' : '#475569'}
                      strokeWidth={hasCriticalAlarm ? '2' : '1'}
                    />
                    <text
                      x={cx}
                      y="176"
                      fill={isSelected ? '#0f172a' : '#f8fafc'}
                      fontSize="10"
                      fontWeight="bold"
                      fontFamily="monospace"
                      textAnchor="middle"
                    >
                      {d.id}
                    </text>

                    {/* Mode Tag: AUTO or MAN */}
                    <rect
                      x={cx + 22}
                      y="164"
                      width="22"
                      height="9"
                      rx="2"
                      fill="#0f172a"
                      stroke="#475569"
                    />
                    <text
                      x={cx + 33}
                      y="171"
                      fill={d.controlMode === 'AUTO' ? '#34d399' : '#fbbf24'}
                      fontSize="6.5"
                      fontFamily="monospace"
                      textAnchor="middle"
                    >
                      {d.controlMode === 'AUTO' ? 'A' : 'M'}
                    </text>
                  </g>

                  {/* Instrument Telemetry Badges (LT, TT, DT, Cu, FT) */}
                  <g transform={`translate(${cx - 55}, 280)`}>
                    <rect
                      x="0"
                      y="0"
                      width="110"
                      height="68"
                      rx="3"
                      fill="#020617"
                      stroke="#1e293b"
                      strokeWidth="1"
                      opacity="0.9"
                    />

                    {/* Bed Level LT */}
                    <text x="6" y="12" fill="#94a3b8" fontSize="8" fontFamily="monospace">
                      LT:
                    </text>
                    <text
                      x="98"
                      y="12"
                      fill={d.bedLevelM > 2.6 ? '#ef4444' : '#e2e8f0'}
                      fontSize="8.5"
                      fontFamily="monospace"
                      fontWeight="bold"
                      textAnchor="end"
                    >
                      {d.bedLevelM.toFixed(2)} m
                    </text>

                    {/* Torque TT */}
                    <text x="6" y="24" fill="#94a3b8" fontSize="8" fontFamily="monospace">
                      TT:
                    </text>
                    <text
                      x="98"
                      y="24"
                      fill={d.rakeTorquePct > 70 ? '#f59e0b' : '#e2e8f0'}
                      fontSize="8.5"
                      fontFamily="monospace"
                      fontWeight="bold"
                      textAnchor="end"
                    >
                      {d.rakeTorquePct.toFixed(1)}%
                    </text>

                    {/* Underflow Solids DT */}
                    <text x="6" y="36" fill="#94a3b8" fontSize="8" fontFamily="monospace">
                      DT:
                    </text>
                    <text x="98" y="36" fill="#fcd34d" fontSize="8.5" fontFamily="monospace" textAnchor="end">
                      {d.underflowDensityPct.toFixed(1)}% S
                    </text>

                    {/* Cu Concentration */}
                    <text x="6" y="48" fill="#94a3b8" fontSize="8" fontFamily="monospace">
                      Cu:
                    </text>
                    <text x="98" y="48" fill="#67e8f9" fontSize="8.5" fontFamily="monospace" fontWeight="bold" textAnchor="end">
                      {d.cuConcentrationGl.toFixed(2)} g/L
                    </text>

                    {/* Underflow Flow FT & Mode */}
                    <text x="6" y="60" fill="#94a3b8" fontSize="7.5" fontFamily="monospace">
                      FT:
                    </text>
                    <text
                      x="98"
                      y="60"
                      fill={d.controlMode === 'MANUAL' ? '#fbbf24' : '#34d399'}
                      fontSize="8"
                      fontFamily="monospace"
                      fontWeight="bold"
                      textAnchor="end"
                    >
                      {d.underflowActualFlowM3h.toFixed(0)} m³/h ({d.controlMode === 'MANUAL' ? 'MAN' : 'AUTO'})
                    </text>
                  </g>

                  {/* Alarm Badge on Equipment if active */}
                  {(hasCriticalAlarm || hasWarningAlarm) && (
                    <g transform={`translate(${cx + 42}, 150)`}>
                      <circle
                        cx="0"
                        cy="0"
                        r="10"
                        fill={hasCriticalAlarm ? '#dc2626' : '#d97706'}
                        stroke="#ffffff"
                        strokeWidth="1.5"
                      />
                      <text
                        x="0"
                        y="3.5"
                        fill="#ffffff"
                        fontSize="9"
                        fontWeight="bold"
                        textAnchor="middle"
                        fontFamily="monospace"
                      >
                        !
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* ======================================================= */}
            {/* 5. ZONE U-700: SOLUTION PONDS & WATER TREATMENT (WTP)   */}
            {/* ======================================================= */}
            <g>
              {/* Zone Frame */}
              <rect
                x="280"
                y="568"
                width="1560"
                height="196"
                rx="8"
                fill="#070d18"
                fillOpacity="0.72"
                stroke="#1e293b"
                strokeWidth="1.4"
                strokeDasharray="6 4"
              />
              <text x="300" y="588" fill="#22d3ee" fontSize="11" fontWeight="bold" fontFamily="monospace">
                U-700 · BASSINS DE SOLUTIONS (GÉOMEMBRANE HDPE) &amp; USINE DE TRAITEMENT DES EAUX (WTP)
              </text>
              <text x="1820" y="588" fill={wtp.dischargeCompliant ? '#34d399' : '#fb7185'} fontSize="10" fontWeight="bold" fontFamily="monospace" textAnchor="end">
                RECYCLAGE EAU: {wtp.totalWaterReclaimPct.toFixed(1)}% · APPOINT FRAIS: {pondsState.rawWaterMakeupM3h.toFixed(0)} m³/h
              </text>

              {/* Clickable Pipe: TSF Supernatant -> WTP U-700 */}
              <g onClick={e => selectPipe(e, 'PIPE-TSF-WTP')} className="cursor-pointer">
                {isPipeSelected('PIPE-TSF-WTP') && (
                  <path d="M 1985 524 L 1985 675 L 1790 675" fill="none" stroke="#22d3ee" strokeWidth="9" opacity="0.45" />
                )}
                <AnimatedFlowPath
                  d="M 1985 524 L 1985 675 L 1790 675"
                  stroke={isPipeSelected('PIPE-TSF-WTP') ? '#22d3ee' : '#10b981'}
                  casingColor="#064e3b"
                  strokeWidth={3.2}
                  dashArray="10 6"
                  dashCycle={16}
                  duration={liquidDur}
                  active={isFlowActive}
                  markerEnd="url(#arrowPls)"
                />
                <path d="M 1985 524 L 1985 675 L 1790 675" fill="none" stroke="transparent" strokeWidth="14" />
                <rect x="1845" y="655" width="126" height="18" rx="3" fill="#06281e" stroke="#10b981" strokeWidth="1" />
                <text x="1908" y="667" fill="#6ee7b7" fontSize="8.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                  TSF → WTP {wtp.tsfDecantReclaimFlowM3h.toFixed(0)} m³/h
                </text>
              </g>

              {/* Clickable Pipe: WTP RO-701 Permeate -> BP-EAU */}
              <g onClick={e => selectPipe(e, 'PIPE-WTP-RECLAIM')} className="cursor-pointer">
                {isPipeSelected('PIPE-WTP-RECLAIM') && (
                  <path d="M 1345 675 L 1185 675" fill="none" stroke="#ffffff" strokeWidth="9" opacity="0.4" />
                )}
                <AnimatedFlowPath
                  d="M 1345 675 L 1185 675"
                  stroke={isPipeSelected('PIPE-WTP-RECLAIM') ? '#67e8f9' : '#22d3ee'}
                  casingColor="#083344"
                  strokeWidth={3.5}
                  dashArray="10 5"
                  dashCycle={15}
                  duration={washDur}
                  active={isFlowActive && wtp.roSkidRunning}
                  markerEnd="url(#arrowLiquid)"
                />
                <path d="M 1345 675 L 1185 675" fill="none" stroke="transparent" strokeWidth="14" />
                <rect x="1208" y="652" width="114" height="18" rx="3" fill="#06202e" stroke="#0891b2" strokeWidth="1" />
                <text x="1265" y="664" fill="#67e8f9" fontSize="8.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                  Perméat {wtp.recycleToWashPondM3h.toFixed(0)} m³/h
                </text>
              </g>

              {/* Clickable Pipe: BP-EAU Process Water Pond -> CCD-07 Wash Water */}
              <g onClick={e => selectPipe(e, 'PIPE-POND-WASH')} className="cursor-pointer">
                {isPipeSelected('PIPE-POND-WASH') && (
                  <path d="M 1085 612 L 1085 554 L 1408 554 L 1408 186 L 1440 186" fill="none" stroke="#ffffff" strokeWidth="9" opacity="0.38" />
                )}
                <AnimatedFlowPath
                  d="M 1085 612 L 1085 554 L 1408 554 L 1408 186 L 1440 186"
                  stroke={isPipeSelected('PIPE-POND-WASH') ? '#67e8f9' : '#38bdf8'}
                  casingColor="#082f49"
                  strokeWidth={3}
                  dashArray="9 5"
                  dashCycle={14}
                  duration={washDur}
                  active={isFlowActive}
                  markerEnd="url(#arrowWash)"
                />
                <path d="M 1085 612 L 1085 554 L 1408 554 L 1408 186 L 1440 186" fill="none" stroke="transparent" strokeWidth="14" />
              </g>

              {/* 4 Solution Ponds */}
              {ponds.map((pond, idx) => {
                const px = 310 + idx * 225;
                const py = 608;
                const isSel = inspectedTarget?.kind === 'SOLUTION_POND' && inspectedTarget.id === pond.id;
                const fillH = Math.max(8, (pond.levelPct / 100) * 52);
                const strokeCol =
                  pond.id === 'BP-PLS' ? '#10b981' : pond.id === 'BP-RAF' ? '#38bdf8' : pond.id === 'BP-ORS' ? '#f59e0b' : '#22d3ee';

                return (
                  <g
                    key={pond.id}
                    onClick={e => selectTarget(e, { kind: 'SOLUTION_POND', id: pond.id })}
                    onDoubleClick={() => focusDockSection('waterTreatment')}
                    className="cursor-pointer group"
                  >
                    <rect
                      x={px}
                      y={py}
                      width="196"
                      height="138"
                      rx="6"
                      fill="#0b1220"
                      stroke={isSel ? '#ffffff' : strokeCol}
                      strokeWidth={isSel ? '2.6' : '1.7'}
                      className="group-hover:stroke-cyan-300 transition-colors"
                    />
                    <text x={px + 10} y={py + 18} fill={strokeCol} fontSize="10" fontWeight="bold" fontFamily="monospace">
                      {pond.id}
                    </text>
                    <text x={px + 186} y={py + 18} fill="#ffffff" fontSize="10" fontWeight="bold" fontFamily="monospace" textAnchor="end">
                      {pond.levelPct.toFixed(0)}%
                    </text>
                    <text x={px + 10} y={py + 31} fill="#94a3b8" fontSize="8" fontFamily="monospace">
                      {pond.id === 'BP-PLS'
                        ? 'Bassin Solution PLS'
                        : pond.id === 'BP-RAF'
                        ? 'Bassin Raffinat Acide'
                        : pond.id === 'BP-ORS'
                        ? 'Bassin Orage & Secours'
                        : 'Bassin Eau Procédé'}
                    </text>

                    {/* Trapezoidal Lined Pond Cutaway */}
                    <polygon
                      points={`${px + 18},${py + 40} ${px + 178},${py + 40} ${px + 162},${py + 94} ${px + 34},${py + 94}`}
                      fill="#020617"
                      stroke="#475569"
                      strokeWidth="1.2"
                    />
                    <polygon
                      points={`${px + 20},${py + 93 - fillH} ${px + 176},${py + 93 - fillH} ${px + 162},${py + 93} ${px + 34},${py + 93}`}
                      fill={strokeCol}
                      fillOpacity="0.38"
                    />
                    <text x={px + 98} y={py + 72} fill="#ffffff" fontSize="10" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
                      {pond.volumeM3.toLocaleString()} / {pond.capacityM3.toLocaleString()} m³
                    </text>

                    <text x={px + 10} y={py + 111} fill="#cbd5e1" fontSize="8.5" fontFamily="monospace">
                      In {pond.inflowM3h.toFixed(0)} · Out {pond.outflowM3h.toFixed(0)} m³/h
                    </text>
                    <text x={px + 10} y={py + 126} fill={strokeCol} fontSize="8.5" fontFamily="monospace">
                      {pond.id === 'BP-EAU'
                        ? `TDS ${pond.tdsPpm} ppm · pH ${pond.ph.toFixed(1)}`
                        : `Cu ${pond.cuGl.toFixed(2)} · Co ${pond.coGl.toFixed(2)} g/L`}
                    </text>
                  </g>
                );
              })}

              {/* Water Treatment Plant Train (U-700 WTP) */}
              <g
                onClick={e => selectTarget(e, { kind: 'WTP', id: 'U-700' })}
                onDoubleClick={() => focusDockSection('waterTreatment')}
                className="cursor-pointer group"
              >
                <rect
                  x="1345"
                  y="608"
                  width="445"
                  height="138"
                  rx="6"
                  fill="#0b1220"
                  stroke={inspectedTarget?.kind === 'WTP' ? '#ffffff' : wtp.dischargeCompliant ? '#22d3ee' : '#f43f5e'}
                  strokeWidth={inspectedTarget?.kind === 'WTP' ? '2.6' : '1.9'}
                  className="group-hover:stroke-cyan-300 transition-colors"
                />
                <text x="1360" y="627" fill="#22d3ee" fontSize="10" fontWeight="bold" fontFamily="monospace">
                  U-700 · STATION TRAITEMENT DES EAUX (WTP)
                </text>
                <text x="1775" y="627" fill={wtp.dischargeCompliant ? '#34d399' : '#fb7185'} fontSize="9" fontWeight="bold" fontFamily="monospace" textAnchor="end">
                  {wtp.dischargeCompliant ? 'CONFORME' : 'HORS NORME'}
                </text>

                {/* RO-701 */}
                <rect x="1362" y="640" width="128" height="72" rx="4" fill="#0f172a" stroke="#22d3ee" strokeWidth="1.2" />
                <text x="1426" y="655" fill="#67e8f9" fontSize="8.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
                  RO-701 OSMOSE
                </text>
                {[0, 1, 2].map(i => (
                  <rect key={i} x="1376" y={662 + i * 11} width="100" height="7" rx="3" fill="#0891b2" fillOpacity="0.45" stroke="#22d3ee" strokeWidth="0.8" />
                ))}
                <text x="1426" y="704" fill="#e2e8f0" fontSize="8" fontFamily="monospace" textAnchor="middle">
                  Rdt {wtp.roRecoveryPct.toFixed(0)}% · {wtp.treatedTdsPpm} ppm
                </text>

                {/* FT-701 */}
                <AnimatedFlowPath
                  d="M 1505 676 L 1490 676"
                  stroke="#22d3ee"
                  strokeWidth={2.2}
                  dashArray="5 3"
                  dashCycle={8}
                  duration={washDur}
                  active={isFlowActive && wtp.clarifierRunning}
                  markerEnd="url(#arrowLiquid)"
                />
                <rect x="1505" y="640" width="120" height="72" rx="4" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.2" />
                <text x="1565" y="655" fill="#7dd3fc" fontSize="8.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
                  FT-701 FILTRES
                </text>
                <rect x="1524" y="663" width="32" height="30" rx="4" fill="#1e293b" stroke="#38bdf8" strokeWidth="1" />
                <rect x="1574" y="663" width="32" height="30" rx="4" fill="#1e293b" stroke="#38bdf8" strokeWidth="1" />
                <text x="1565" y="704" fill="#e2e8f0" fontSize="8" fontFamily="monospace" textAnchor="middle">
                  {wtp.filterTurbidityNtu.toFixed(2)} NTU
                </text>

                {/* CL-701 */}
                <AnimatedFlowPath
                  d="M 1642 676 L 1625 676"
                  stroke="#22d3ee"
                  strokeWidth={2.2}
                  dashArray="5 3"
                  dashCycle={8}
                  duration={washDur}
                  active={isFlowActive && wtp.clarifierRunning}
                  markerEnd="url(#arrowLiquid)"
                />
                <rect x="1642" y="640" width="132" height="72" rx="4" fill="#0f172a" stroke="#10b981" strokeWidth="1.2" />
                <text x="1708" y="655" fill="#6ee7b7" fontSize="8.5" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
                  CL-701 LAMELLAIRE
                </text>
                <rect x="1658" y="663" width="100" height="28" rx="2" fill="#064e3b" fillOpacity="0.45" stroke="#10b981" strokeWidth="0.9" />
                <text x="1708" y="704" fill="#e2e8f0" fontSize="8" fontFamily="monospace" textAnchor="middle">
                  In {wtp.totalWtpInflowM3h.toFixed(0)} m³/h · pH {wtp.clarifierCurrentPh.toFixed(1)}
                </text>

                <text x="1567" y="732" fill="#a5f3fc" fontSize="8.5" fontFamily="monospace" textAnchor="middle">
                  Perméat: {wtp.treatedPermeateFlowM3h.toFixed(0)} m³/h · Cu {wtp.treatedCuPpm.toFixed(3)} ppm · Co {wtp.treatedCoPpm.toFixed(3)} ppm
                </text>
              </g>
            </g>
          </svg>
        </div>
      </div>

      {/* Docked Real-Time Mass Balance Inspector */}
      {inspectedTarget && (
        <MassBalanceInspector
          target={inspectedTarget}
          onSelectTarget={setInspectedTarget}
          onClose={() => setInspectedTarget(null)}
        />
      )}
    </div>

      {/* Bottom PFD Status & Legend bar */}
      <div className="p-3 border-t border-slate-800 bg-slate-900/70">
        <PfdLegend />
      </div>
    </div>
  );
};
