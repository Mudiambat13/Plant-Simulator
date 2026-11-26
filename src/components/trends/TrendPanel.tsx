import React, { useState, useMemo } from 'react';
import { useSimulation } from '../../context/SimulationContext';
import { translations } from '../../i18n/translations';
import {
  TrendingUp,
  Download,
  Pause,
  Play,
  RotateCcw,
  Sliders,
  Maximize2,
} from 'lucide-react';

type TrendVariable =
  | 'cuConcentration'
  | 'coConcentration'
  | 'bedLevels'
  | 'torques'
  | 'recovery'
  | 'flows'
  | 'massBalanceError';

export const TrendPanel: React.FC = () => {
  const { state, language } = useSimulation();
  const t = translations[language];

  const [selectedVar, setSelectedVar] = useState<TrendVariable>('cuConcentration');
  const [selectedStage, setSelectedStage] = useState<number | 'ALL'>('ALL');
  const [pointWindow, setPointWindow] = useState<number>(100);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  // Freeze trends if paused
  const history = useMemo(() => {
    const raw = state.trendHistory;
    return raw.slice(-pointWindow);
  }, [state.trendHistory, pointWindow]);

  // Download CSV
  const handleExportCsv = () => {
    const headers = [
      'Time_Sec',
      'Time_Formatted',
      'Feed_Solids_tph',
      'Wash_Water_m3h',
      'Wash_Ratio',
      'Cu_Recovery_Pct',
      'Co_Recovery_Pct',
      'PLS_Cu_gl',
      'Tailings_Cu_Loss_kgh',
      'Mass_Balance_Err_Pct',
      ...Array.from({ length: 7 }, (_, i) => `CCD0${i + 1}_Level_m`),
      ...Array.from({ length: 7 }, (_, i) => `CCD0${i + 1}_Torque_pct`),
      ...Array.from({ length: 7 }, (_, i) => `CCD0${i + 1}_Cu_gl`),
      ...Array.from({ length: 7 }, (_, i) => `CCD0${i + 1}_Co_gl`),
    ].join(',');

    const rows = state.trendHistory.map(pt => {
      return [
        pt.timeSeconds,
        pt.timeFormatted,
        pt.feedSolidsTph,
        pt.washFlowM3h,
        pt.washRatio.toFixed(3),
        pt.cuRecoveryPct.toFixed(2),
        pt.coRecoveryPct.toFixed(2),
        pt.plsCuGl.toFixed(2),
        pt.cuLossKgH.toFixed(2),
        pt.massBalanceErrorPct.toFixed(2),
        ...pt.decanterLevels,
        ...pt.decanterTorques,
        ...pt.decanterCu,
        ...pt.decanterCo,
      ].join(',');
    });

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers, ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `ccd_simulation_trends_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Compute SVG multi-line series
  const stageColors = [
    '#f59e0b', // amber (CCD-01)
    '#ef4444', // red
    '#ec4899', // pink
    '#8b5cf6', // purple
    '#3b82f6', // blue
    '#06b6d4', // cyan
    '#10b981', // emerald (CCD-07)
  ];

  // Derive series values based on selected variable
  const { series, yMin, yMax, yUnit, title } = useMemo(() => {
    if (history.length === 0) {
      return { series: [], yMin: 0, yMax: 100, yUnit: '', title: '' };
    }

    if (selectedVar === 'cuConcentration') {
      const s = Array.from({ length: 7 }, (_, i) => ({
        name: `CCD-0${i + 1} Cu`,
        color: stageColors[i],
        data: history.map(h => h.decanterCu[i] || 0),
      }));
      const active = selectedStage === 'ALL' ? s : [s[selectedStage - 1]];
      const maxVal = Math.max(12, ...active.flatMap(a => a.data));
      return { series: active, yMin: 0, yMax: Math.ceil(maxVal * 1.1), yUnit: 'g/L', title: 'Concentrations en Cuivre Dissous par Étage' };
    }

    if (selectedVar === 'coConcentration') {
      const s = Array.from({ length: 7 }, (_, i) => ({
        name: `CCD-0${i + 1} Co`,
        color: stageColors[i],
        data: history.map(h => h.decanterCo[i] || 0),
      }));
      const active = selectedStage === 'ALL' ? s : [s[selectedStage - 1]];
      const maxVal = Math.max(2.5, ...active.flatMap(a => a.data));
      return { series: active, yMin: 0, yMax: Number((maxVal * 1.15).toFixed(2)), yUnit: 'g/L', title: 'Concentrations en Cobalt Dissous par Étage' };
    }

    if (selectedVar === 'bedLevels') {
      const s = Array.from({ length: 7 }, (_, i) => ({
        name: `CCD-0${i + 1} Niveau`,
        color: stageColors[i],
        data: history.map(h => h.decanterLevels[i] || 0),
      }));
      const active = selectedStage === 'ALL' ? s : [s[selectedStage - 1]];
      return { series: active, yMin: 0, yMax: 3.8, yUnit: 'm', title: 'Niveaux d\'Interface Lit de Boue (LT)' };
    }

    if (selectedVar === 'torques') {
      const s = Array.from({ length: 7 }, (_, i) => ({
        name: `CCD-0${i + 1} Couple`,
        color: stageColors[i],
        data: history.map(h => h.decanterTorques[i] || 0),
      }));
      const active = selectedStage === 'ALL' ? s : [s[selectedStage - 1]];
      return { series: active, yMin: 0, yMax: 100, yUnit: '%', title: 'Couples Mécaniques Râteaux (TT)' };
    }

    if (selectedVar === 'recovery') {
      const s = [
        { name: 'Rendement Cu (%)', color: '#10b981', data: history.map(h => h.cuRecoveryPct) },
        { name: 'Rendement Co (%)', color: '#3b82f6', data: history.map(h => h.coRecoveryPct) },
        { name: 'Ratio Lavage W/Lu', color: '#06b6d4', data: history.map(h => h.washRatio * 30) }, // scaled for visibility
      ];
      return { series: s, yMin: 60, yMax: 100, yUnit: '%', title: 'Rendements de Récupération Métallurgique' };
    }

    if (selectedVar === 'flows') {
      const s = [
        { name: 'Alim. Solides (t/h)', color: '#f59e0b', data: history.map(h => h.feedSolidsTph) },
        { name: 'Eau Lavage (m³/h)', color: '#06b6d4', data: history.map(h => h.washFlowM3h) },
        { name: 'Pertes Cu (kg/h)', color: '#ef4444', data: history.map(h => h.cuLossKgH) },
      ];
      const maxVal = Math.max(300, ...s.flatMap(a => a.data));
      return { series: s, yMin: 0, yMax: Math.ceil(maxVal * 1.1), yUnit: 'm³/h / t/h', title: 'Débits Clés d\'Alimentation & Lavage' };
    }

    // massBalanceError
    const s = [
      { name: 'Erreur Bilan Massique (%)', color: '#ec4899', data: history.map(h => h.massBalanceErrorPct) },
    ];
    return { series: s, yMin: 0, yMax: 5.0, yUnit: '%', title: 'Écart de Conservation Bilan Massique (%)' };
  }, [history, selectedVar, selectedStage]);

  // Dimensions of SVG plot
  const plotWidth = 1000;
  const plotHeight = 360;
  const padLeft = 60;
  const padRight = 30;
  const padTop = 30;
  const padBottom = 40;

  const innerW = plotWidth - padLeft - padRight;
  const innerH = plotHeight - padTop - padBottom;

  const getX = (idx: number) => {
    if (history.length <= 1) return padLeft;
    return padLeft + (idx / (history.length - 1)) * innerW;
  };

  const getY = (val: number) => {
    const clamped = Math.max(yMin, Math.min(yMax, val));
    const range = yMax - yMin || 1;
    return padTop + innerH - ((clamped - yMin) / range) * innerH;
  };

  return (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100 p-4 space-y-4">
      {/* Controls Bar */}
      <div className="bg-slate-900 border border-slate-800 p-3 rounded flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center flex-wrap gap-2">
          {/* Variable Selector */}
          <div className="flex items-center gap-1.5 font-mono">
            <span className="text-slate-400">Grandeur:</span>
            <select
              value={selectedVar}
              onChange={e => setSelectedVar(e.target.value as TrendVariable)}
              className="bg-slate-950 border border-slate-800 text-amber-400 px-2 py-1 rounded font-semibold focus:outline-hidden"
            >
              <option value="cuConcentration">Teneurs Cuivre (Cu g/L)</option>
              <option value="coConcentration">Teneurs Cobalt (Co g/L)</option>
              <option value="bedLevels">Niveaux Lits de Boue (m)</option>
              <option value="torques">Couples Râteaux (%)</option>
              <option value="recovery">Rendements Récupération (%)</option>
              <option value="flows">Débits & Pertes (t/h, m³/h, kg/h)</option>
              <option value="massBalanceError">Écart Bilan Massique (%)</option>
            </select>
          </div>

          {/* Stage Filter (for stage variables) */}
          {['cuConcentration', 'coConcentration', 'bedLevels', 'torques'].includes(selectedVar) && (
            <div className="flex items-center gap-1.5 font-mono">
              <span className="text-slate-400">Étage:</span>
              <select
                value={selectedStage}
                onChange={e => setSelectedStage(e.target.value === 'ALL' ? 'ALL' : parseInt(e.target.value))}
                className="bg-slate-950 border border-slate-800 text-slate-200 px-2 py-1 rounded font-semibold focus:outline-hidden"
              >
                <option value="ALL">Tous les 7 étages (CCD-01 à 07)</option>
                {Array.from({ length: 7 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>
                    CCD-0{i + 1}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Time Window */}
          <div className="flex items-center gap-1 font-mono">
            <span className="text-slate-400">Fenêtre:</span>
            {[50, 100, 200, 300].map(pts => (
              <button
                key={pts}
                onClick={() => setPointWindow(pts)}
                className={`px-2 py-0.5 rounded text-[11px] ${
                  pointWindow === pts
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'bg-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {pts} pts
              </button>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsPaused(!isPaused)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded font-medium ${
              isPaused ? 'bg-amber-600 text-white' : 'bg-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            <span>{isPaused ? 'Reprendre Défilement' : 'Figer Graphes'}</span>
          </button>

          <button
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-emerald-700/80 hover:bg-emerald-600 text-white font-medium transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exporter CSV</span>
          </button>
        </div>
      </div>

      {/* Main Strip Chart Display */}
      <div className="flex-1 bg-slate-900 border border-slate-800 rounded p-4 flex flex-col min-h-[420px]">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h3 className="text-sm font-bold text-slate-100 font-mono flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-amber-400" />
              <span>{title}</span>
            </h3>
            <p className="text-[11px] text-slate-400">
              Enregistreur industriel multi-voies • Données calculées en temps réel
            </p>
          </div>

          {/* Active Series Legends */}
          <div className="flex items-center flex-wrap gap-3 text-xs font-mono">
            {series.map((s, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                <span className="w-3 h-1.5 rounded-xs inline-block" style={{ backgroundColor: s.color }} />
                <span className="text-slate-300 text-[11px]">{s.name}</span>
                {history.length > 0 && (
                  <span className="font-bold text-[11px]" style={{ color: s.color }}>
                    {s.data[s.data.length - 1]?.toFixed(2)}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* SVG Strip Chart */}
        <div className="flex-1 relative w-full h-full flex items-center justify-center overflow-hidden">
          <svg
            viewBox={`0 0 ${plotWidth} ${plotHeight}`}
            className="w-full h-full max-h-[420px]"
            onMouseLeave={() => setHoverIndex(null)}
            onMouseMove={e => {
              const rect = e.currentTarget.getBoundingClientRect();
              const mouseX = ((e.clientX - rect.left) / rect.width) * plotWidth;
              if (mouseX >= padLeft && mouseX <= padLeft + innerW && history.length > 1) {
                const fraction = (mouseX - padLeft) / innerW;
                const idx = Math.min(history.length - 1, Math.max(0, Math.round(fraction * (history.length - 1))));
                setHoverIndex(idx);
              } else {
                setHoverIndex(null);
              }
            }}
          >
            {/* Plot Background */}
            <rect
              x={padLeft}
              y={padTop}
              width={innerW}
              height={innerH}
              fill="#020617"
              stroke="#334155"
              strokeWidth="1"
            />

            {/* Horizontal Grid lines */}
            {Array.from({ length: 5 }).map((_, i) => {
              const yVal = yMin + (i / 4) * (yMax - yMin);
              const yPos = getY(yVal);
              return (
                <g key={`y-grid-${i}`}>
                  <line
                    x1={padLeft}
                    y1={yPos}
                    x2={padLeft + innerW}
                    y2={yPos}
                    stroke="#1e293b"
                    strokeWidth="1"
                    strokeDasharray="4 2"
                  />
                  <text
                    x={padLeft - 8}
                    y={yPos + 4}
                    fill="#64748b"
                    fontSize="10"
                    fontFamily="monospace"
                    textAnchor="end"
                  >
                    {yVal.toFixed(yMax < 5 ? 2 : 1)} {yUnit}
                  </text>
                </g>
              );
            })}

            {/* Vertical Time Grid lines */}
            {Array.from({ length: 6 }).map((_, i) => {
              const xPos = padLeft + (i / 5) * innerW;
              const histIdx = Math.round((i / 5) * (history.length - 1));
              const tStr = history[histIdx]?.timeFormatted || '';
              return (
                <g key={`x-grid-${i}`}>
                  <line
                    x1={xPos}
                    y1={padTop}
                    x2={xPos}
                    y2={padTop + innerH}
                    stroke="#1e293b"
                    strokeWidth="1"
                  />
                  <text
                    x={xPos}
                    y={padTop + innerH + 18}
                    fill="#64748b"
                    fontSize="9.5"
                    fontFamily="monospace"
                    textAnchor="middle"
                  >
                    {tStr}
                  </text>
                </g>
              );
            })}

            {/* Data Series Polylines */}
            {series.map((s, sIdx) => {
              const points = s.data
                .map((val, idx) => `${getX(idx).toFixed(1)},${getY(val).toFixed(1)}`)
                .join(' ');

              return (
                <polyline
                  key={`line-${sIdx}`}
                  fill="none"
                  stroke={s.color}
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={points}
                />
              );
            })}

            {/* Hover Cursor Line & Readouts */}
            {hoverIndex !== null && hoverIndex < history.length && (
              <g>
                <line
                  x1={getX(hoverIndex)}
                  y1={padTop}
                  x2={getX(hoverIndex)}
                  y2={padTop + innerH}
                  stroke="#fcd34d"
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                />
                <circle
                  cx={getX(hoverIndex)}
                  y={getY(series[0]?.data[hoverIndex] || 0)}
                  r="4"
                  fill="#fcd34d"
                />
              </g>
            )}
          </svg>

          {/* Interactive Tooltip Card */}
          {hoverIndex !== null && hoverIndex < history.length && (
            <div
              className="absolute top-4 left-16 bg-slate-950/95 border border-amber-500/50 p-2.5 rounded shadow-2xl text-xs font-mono pointer-events-none z-20 space-y-1"
            >
              <div className="text-amber-400 font-bold border-b border-slate-800 pb-1 flex justify-between gap-4">
                <span>Temps: {history[hoverIndex].timeFormatted}</span>
                <span>(t={history[hoverIndex].timeSeconds}s)</span>
              </div>
              <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[11px]">
                {series.map((s, idx) => (
                  <div key={idx} className="flex justify-between gap-2">
                    <span style={{ color: s.color }}>{s.name}:</span>
                    <span className="font-bold text-slate-100">
                      {s.data[hoverIndex]?.toFixed(2)} {yUnit}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
