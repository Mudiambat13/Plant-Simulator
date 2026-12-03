import React, { useState } from 'react';
import { useSimulation } from '../../context/SimulationContext';
import {
  Flame,
  RotateCw,
  ArrowRight,
  Sliders,
  Zap,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { AnimatedFlowPath } from '../pfd/AnimatedFlowPath';

export const LeachingTankSection: React.FC = () => {
  const {
    state,
    language,
    updateLeachingTank,
    setLeachingControlMode,
  } = useSimulation();

  const isFr = language === 'fr';
  const leaching = state.fullPlant.leaching;
  const tanks = leaching.tanks && leaching.tanks.length === 4 ? leaching.tanks : [];
  const [selectedTankId, setSelectedTankId] = useState<string>('LT-101');
  const selectedTank = tanks.find(t => t.id === selectedTankId) || tanks[0];

  const handleToggleMasterMode = () => {
    const nextMode = leaching.controlMode === 'AUTO' ? 'MANUAL' : 'AUTO';
    setLeachingControlMode(nextMode);
  };

  return (
    <section
      aria-label="Leaching Tank Section 4 Serial Stirred Tanks"
      className="bg-slate-900 border border-slate-800 rounded-lg p-4 space-y-4 text-slate-100"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
            <Flame className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 font-mono">
              <h3 className="text-sm font-bold text-slate-100">
                {isFr
                  ? 'SECTION LIXIVIATION — 4 CUVES AGITÉES EN SÉRIE (LT-101 → LT-104)'
                  : 'LEACHING TANK SECTION — 4 SERIAL STIRRED TANKS (LT-101 → LT-104)'}
              </h3>
              <span className="text-xs text-slate-400">·</span>
              <span className="text-xs font-bold text-amber-300 tabular-nums">
                {leaching.crushingMillingThroughputTph.toFixed(0)} t/h · {leaching.leachCuExtractionPct.toFixed(1)}% Cu
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {isFr
                ? 'Alimentée par gâteau filtré U-080 + raffinat acide BP-RAF · Dosage H₂SO₄ / SMBS / Calcaire avant CCD'
                : 'Fed from U-080 filtered concentrate cake + BP-RAF acid recycle · H₂SO₄ / SMBS / Limestone dosing before CCD'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleToggleMasterMode}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-mono font-semibold border transition-colors whitespace-nowrap shrink-0 ${
              leaching.controlMode === 'AUTO'
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/25'
                : 'bg-amber-500/15 text-amber-300 border-amber-500/40 hover:bg-amber-500/25'
            }`}
          >
            {leaching.controlMode === 'AUTO' ? <Zap className="w-3.5 h-3.5" /> : <Sliders className="w-3.5 h-3.5" />}
            <span>
              {leaching.controlMode === 'AUTO'
                ? isFr
                  ? 'CASCADE AUTO (pH)'
                  : 'CASCADE AUTO (pH)'
                : isFr
                ? 'CASCADE MANUEL (DOSAGE)'
                : 'CASCADE MANUAL (DOSING)'}
            </span>
          </button>
        </div>
      </div>

      {/* 4 Serial Stirred Leaching Tanks */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {tanks.map((tank, idx) => {
          const isSelected = tank.id === selectedTank?.id;
          const phInRange = tank.currentPh >= 1.0 && tank.currentPh <= 2.4;

          return (
            <div
              key={tank.id}
              onClick={() => setSelectedTankId(tank.id)}
              className={`rounded-lg bg-slate-950 border p-3 cursor-pointer transition-colors flex flex-col justify-between space-y-2.5 ${
                isSelected ? 'border-amber-400' : 'border-slate-800 hover:border-slate-700'
              }`}
            >
              {/* Tank Header */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-mono text-xs">
                    <span className="font-bold text-slate-100">{tank.id}</span>
                    <span className="text-slate-500">·</span>
                    <span className="text-slate-400 truncate">{isFr ? tank.roleFr : tank.roleEn}</span>
                  </div>
                  <div className="mt-0.5 text-[11px] font-mono text-slate-400 tabular-nums">
                    {idx === 0 ? 'Filt. U-080 → ' : `${tanks[idx - 1].id} → `}
                    <span className="text-slate-200">{tank.inflowM3h.toFixed(0)} m³/h</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={e => {
                    e.stopPropagation();
                    updateLeachingTank(tank.id, {
                      controlMode: tank.controlMode === 'AUTO' ? 'MANUAL' : 'AUTO',
                    });
                  }}
                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border whitespace-nowrap shrink-0 ${
                    tank.controlMode === 'AUTO'
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                      : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                  }`}
                >
                  {tank.controlMode === 'AUTO' ? 'AUTO' : 'MAN'}
                </button>
              </div>

              {/* Vessel Cross-Section & Live pH + Metal Dissolution */}
              <div className="flex items-center gap-3 py-1">
                <svg viewBox="0 0 70 68" className="w-16 h-16 shrink-0 select-none">
                  <rect x="10" y="15" width="50" height="46" rx="2" fill="#070B14" stroke="#475569" strokeWidth="1.4" />
                  <rect
                    x="12"
                    y={59 - ((tank.tankLevelPct || 80) / 100) * 42}
                    width="46"
                    height={((tank.tankLevelPct || 80) / 100) * 42}
                    fill="#f59e0b"
                    fillOpacity="0.28"
                  />
                  {/* Internal baffles */}
                  <line x1="14" y1="20" x2="14" y2="57" stroke="#334155" strokeWidth="1" />
                  <line x1="56" y1="20" x2="56" y2="57" stroke="#334155" strokeWidth="1" />
                  {/* Motor housing + agitator shaft & dual turbines */}
                  <rect x="29" y="3" width="12" height="8" rx="1" fill="#1e293b" stroke={tank.agitatorRunning ? '#10b981' : '#ef4444'} strokeWidth="1.2" />
                  <line x1="35" y1="11" x2="35" y2="52" stroke="#94a3b8" strokeWidth="1.6" />
                  <line x1="23" y1="36" x2="47" y2="36" stroke="#fbbf24" strokeWidth="1.5" />
                  <line x1="21" y1="50" x2="49" y2="50" stroke="#f59e0b" strokeWidth="2.2" />
                  <AnimatedFlowPath
                    d="M 50 2 L 50 17"
                    stroke="#38bdf8"
                    strokeWidth={1.6}
                    dashArray="3 2"
                    dashCycle={5}
                    duration={0.8 / Math.max(0.5, Math.min(3, state.speedMultiplier || 1))}
                    active={state.isRunning && tank.acidDosingKgH > 0}
                  />
                </svg>

                <div className="flex-1 font-mono space-y-1">
                  <div className="flex items-baseline justify-between">
                    <span className="text-[10px] text-slate-400">pH PV</span>
                    <span className={`text-lg font-bold tabular-nums ${phInRange ? 'text-amber-300' : 'text-rose-400'}`}>
                      {tank.currentPh.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between text-[11px]">
                    <span className="text-slate-400">Cu / Co</span>
                    <span className="text-cyan-300 tabular-nums">
                      {tank.cuDissolvedGl.toFixed(1)} / {tank.coDissolvedGl.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between text-[11px]">
                    <span className="text-slate-400">H₂SO₄</span>
                    <span className="text-slate-200 tabular-nums">{tank.acidDosingKgH.toFixed(0)} kg/h</span>
                  </div>
                </div>
              </div>

              {/* Inline UI Controls: pH Adjustment Setpoint & Acid/Precipitant Dosing */}
              <div
                onClick={e => e.stopPropagation()}
                className="space-y-2 pt-2 border-t border-slate-800/80 font-mono text-[11px]"
              >
                {/* pH Setpoint */}
                <div>
                  <div className="flex items-center justify-between text-slate-400 mb-1">
                    <span>{isFr ? 'Consigne pH' : 'pH Setpoint'}</span>
                    <span className="text-amber-300 font-bold tabular-nums">{tank.targetPhSetpoint.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min="0.9"
                      max="3.2"
                      step="0.05"
                      value={tank.targetPhSetpoint}
                      onChange={e =>
                        updateLeachingTank(tank.id, {
                          targetPhSetpoint: parseFloat(e.target.value),
                        })
                      }
                      className="flex-1 h-1.5 rounded cursor-pointer accent-amber-400 bg-slate-800"
                    />
                    <input
                      type="number"
                      min="0.9"
                      max="3.2"
                      step="0.05"
                      value={tank.targetPhSetpoint}
                      onChange={e =>
                        updateLeachingTank(tank.id, {
                          targetPhSetpoint: Math.max(0.9, Math.min(3.2, parseFloat(e.target.value) || 1.5)),
                        })
                      }
                      className="w-14 px-1 py-0.5 bg-slate-900 border border-slate-700 rounded text-center text-amber-300 font-bold tabular-nums"
                    />
                  </div>
                </div>

                {/* Acid Dosing Rate */}
                <div>
                  <div className="flex items-center justify-between text-slate-400 mb-1">
                    <span>{isFr ? 'Acide H₂SO₄ (kg/h)' : 'Acid H₂SO₄ (kg/h)'}</span>
                    <span className="text-cyan-300 font-bold tabular-nums">{tank.acidDosingKgH.toFixed(0)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min="0"
                      max="10000"
                      step="100"
                      value={tank.acidDosingKgH}
                      onChange={e =>
                        updateLeachingTank(tank.id, {
                          controlMode: 'MANUAL',
                          acidDosingKgH: parseFloat(e.target.value),
                        })
                      }
                      className="flex-1 h-1.5 rounded cursor-pointer accent-cyan-400 bg-slate-800"
                    />
                    <input
                      type="number"
                      min="0"
                      max="15000"
                      step="100"
                      value={Math.round(tank.acidDosingKgH)}
                      onChange={e =>
                        updateLeachingTank(tank.id, {
                          controlMode: 'MANUAL',
                          acidDosingKgH: Math.max(0, parseFloat(e.target.value) || 0),
                        })
                      }
                      className="w-14 px-1 py-0.5 bg-slate-900 border border-slate-700 rounded text-center text-cyan-300 font-bold tabular-nums"
                    />
                  </div>
                </div>

                {/* Precipitant / Co-Reductant Reagent Dosing */}
                <div>
                  <div className="flex items-center justify-between text-slate-400 mb-1">
                    <span>
                      {tank.precipitantType === 'SMBS'
                        ? 'SMBS (kg/h)'
                        : tank.precipitantType === 'LIMESTONE'
                        ? isFr
                          ? 'Calcaire Trim (kg/h)'
                          : 'Limestone Trim (kg/h)'
                        : isFr
                        ? 'Réactif Trim (kg/h)'
                        : 'Reagent Trim (kg/h)'}
                    </span>
                    <span className="text-indigo-300 font-bold tabular-nums">{tank.precipitantDosingKgH.toFixed(0)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min="0"
                      max="1200"
                      step="10"
                      value={tank.precipitantDosingKgH}
                      onChange={e =>
                        updateLeachingTank(tank.id, {
                          precipitantDosingKgH: parseFloat(e.target.value),
                        })
                      }
                      className="flex-1 h-1.5 rounded cursor-pointer accent-indigo-400 bg-slate-800"
                    />
                    <input
                      type="number"
                      min="0"
                      max="1500"
                      step="10"
                      value={Math.round(tank.precipitantDosingKgH)}
                      onChange={e =>
                        updateLeachingTank(tank.id, {
                          precipitantDosingKgH: Math.max(0, parseFloat(e.target.value) || 0),
                        })
                      }
                      className="w-14 px-1 py-0.5 bg-slate-900 border border-slate-700 rounded text-center text-indigo-300 font-bold tabular-nums"
                    />
                  </div>
                </div>
              </div>

              {/* Footer: Agitator & Serial Arrow */}
              <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[10px] font-mono">
                <button
                  type="button"
                  onClick={e => {
                    e.stopPropagation();
                    updateLeachingTank(tank.id, { agitatorRunning: !tank.agitatorRunning });
                  }}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded border transition-colors whitespace-nowrap shrink-0 ${
                    tank.agitatorRunning
                      ? 'bg-slate-900 border-slate-700 text-amber-300 hover:border-rose-500/50'
                      : 'bg-rose-950/40 border-rose-500/50 text-rose-300'
                  }`}
                >
                  <RotateCw className="w-3 h-3" />
                  <span>{tank.agitatorRunning ? `AG-10${idx + 1} ON` : `AG-10${idx + 1} OFF`}</span>
                </button>

                <span className="inline-flex items-center gap-1 text-slate-400 tabular-nums">
                  <span>{idx < 3 ? `→ ${tanks[idx + 1].id}` : '→ TK-101'}</span>
                  <ArrowRight className="w-3 h-3 text-amber-400" />
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Selected Tank & Leach Train Summary */}
      {selectedTank && (
        <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 flex flex-wrap items-center justify-between gap-4 font-mono text-xs">
          <div className="flex flex-wrap items-center gap-4 tabular-nums">
            <div>
              <span className="text-slate-400 mr-1.5">{selectedTank.id}:</span>
              <span className="text-amber-300 font-bold">
                {isFr ? 'Ext. Cu' : 'Cu Ext.'} {selectedTank.stageCuExtractionPct.toFixed(1)}%
              </span>
              <span className="text-slate-600 mx-1.5">·</span>
              <span className="text-indigo-300 font-bold">
                {isFr ? 'Ext. Co' : 'Co Ext.'} {selectedTank.stageCoExtractionPct.toFixed(1)}%
              </span>
              <span className="text-slate-600 mx-1.5">·</span>
              <span className="text-slate-300">
                ORP {selectedTank.orpMv} mV · {selectedTank.temperatureC.toFixed(1)}°C
              </span>
            </div>

            <div className="text-slate-400">
              {isFr ? 'H₂SO₄ total' : 'Total H₂SO₄'}:{' '}
              <span className="text-slate-100 font-bold">{leaching.acidConsumptionKgH.toFixed(0)} kg/h</span>
              <span className="text-slate-600 mx-1.5">·</span>
              SMBS: <span className="text-slate-100 font-bold">{leaching.smbsDosingKgH.toFixed(0)} kg/h</span>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 text-xs font-bold whitespace-nowrap ${
              tanks.every(t => t.agitatorRunning) ? 'text-emerald-400' : 'text-amber-400'
            }`}
          >
            {tanks.every(t => t.agitatorRunning) ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>
              {tanks.every(t => t.agitatorRunning)
                ? isFr
                  ? '4 Agitateurs En Service'
                  : '4 Agitators Running'
                : isFr
                ? 'Agitateur Arrêté'
                : 'Agitator Stopped'}
            </span>
          </span>
        </div>
      )}
    </section>
  );
};

export const LeachingtankSection = LeachingTankSection;
