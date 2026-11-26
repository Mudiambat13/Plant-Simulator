import React, { useState } from 'react';
import { useSimulation } from '../../context/SimulationContext';
import {
  FlaskConical,
  Power,
  RotateCw,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Sliders,
  Zap,
} from 'lucide-react';
import { AnimatedFlowPath } from '../pfd/AnimatedFlowPath';

export const NeutralizationSection: React.FC = () => {
  const {
    state,
    language,
    updateNeutralizationSection,
    updateNeutralizationTank,
  } = useSimulation();

  const isFr = language === 'fr';
  const neut = state.neutralizationSection;
  const tanks = neut.tanks && neut.tanks.length === 4 ? neut.tanks : [];
  const [selectedTankId, setSelectedTankId] = useState<string>('TK-201');
  const selectedTank = tanks.find(t => t.id === selectedTankId) || tanks[0];
  const balance = neut.speciesBalance;
  const compliance = balance?.environmentalCompliance;

  const handleToggleMasterMode = () => {
    const nextMode = neut.controlMode === 'AUTO' ? 'MANUAL' : 'AUTO';
    updateNeutralizationSection({
      controlMode: nextMode,
      masterControlMode: nextMode,
      limeControlMode: nextMode,
    });
  };

  return (
    <section
      aria-label="Neutralization Section 4 Serial Stirred Tanks"
      className="bg-slate-900 border border-slate-800 rounded-lg p-4 space-y-4 text-slate-100"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
            <FlaskConical className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 font-mono">
              <h3 className="text-sm font-bold text-slate-100">
                {isFr
                  ? 'SECTION NEUTRALISATION — 4 CUVES AGITÉES EN SÉRIE (TK-201 → TK-204)'
                  : 'NEUTRALIZATION SECTION — 4 SERIAL STIRRED TANKS (TK-201 → TK-204)'}
              </h3>
              <span className="text-xs text-slate-400">·</span>
              <span
                className={`text-xs font-bold tabular-nums ${
                  neut.currentPh >= 6.5 && neut.currentPh <= 9.2 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                pH {neut.currentPh.toFixed(2)}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {isFr
                ? 'Consignes de pH par étage et débits de dosage du précipitant Ca(OH)₂ / Calcaire avant rejet TSF'
                : 'Stage-by-stage pH adjustment setpoints and precipitant dosing rates before TSF discharge'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleToggleMasterMode}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-mono font-semibold border transition-colors whitespace-nowrap shrink-0 ${
              neut.controlMode === 'AUTO'
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/25'
                : 'bg-amber-500/15 text-amber-300 border-amber-500/40 hover:bg-amber-500/25'
            }`}
          >
            {neut.controlMode === 'AUTO' ? <Zap className="w-3.5 h-3.5" /> : <Sliders className="w-3.5 h-3.5" />}
            <span>
              {neut.controlMode === 'AUTO'
                ? isFr
                  ? 'CASCADE AUTO (pH)'
                  : 'CASCADE AUTO (pH)'
                : isFr
                ? 'CASCADE MANUEL (DOSAGE)'
                : 'CASCADE MANUAL (DOSING)'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => updateNeutralizationSection({ limePumpRunning: !neut.limePumpRunning })}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-mono font-semibold border transition-colors whitespace-nowrap shrink-0 ${
              neut.limePumpRunning
                ? 'bg-emerald-600/20 text-emerald-300 border-emerald-500/40 hover:bg-rose-600/20 hover:text-rose-300'
                : 'bg-rose-600/20 text-rose-300 border-rose-500/40 hover:bg-emerald-600/20 hover:text-emerald-300'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span>
              {neut.limePumpRunning
                ? isFr
                  ? 'Pompe Précipitant ON'
                  : 'Precipitant Pump ON'
                : isFr
                ? 'Pompe Précipitant OFF'
                : 'Precipitant Pump OFF'}
            </span>
          </button>
        </div>
      </div>

      {/* 4 Serial Stirred Tanks Visual Train */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {tanks.map((tank, idx) => {
          const isSelected = tank.id === selectedTank?.id;
          const phOk = tank.currentPh >= (idx === 3 ? 8.0 : idx === 2 ? 7.2 : 3.5);
          const dryDosing = tank.limeDosingRateKgH ?? tank.precipitantDosingKgH ?? 0;

          return (
            <div
              key={tank.id}
              onClick={() => setSelectedTankId(tank.id)}
              className={`rounded-lg bg-slate-950 border p-3 cursor-pointer transition-colors flex flex-col justify-between space-y-2.5 ${
                isSelected ? 'border-emerald-400' : 'border-slate-800 hover:border-slate-700'
              }`}
            >
              {/* Tank Header */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-mono text-xs">
                    <span className="font-bold text-slate-100">{tank.id}</span>
                    <span className="text-slate-500">·</span>
                    <span className="text-slate-400 truncate">{tank.roleFr}</span>
                  </div>
                  <div className="mt-0.5 text-[11px] font-mono text-slate-400 tabular-nums">
                    {idx === 0 ? 'CCD-07 → ' : `${tanks[idx - 1].id} → `}
                    <span className="text-slate-200">{tank.inflowM3h.toFixed(0)} m³/h</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={e => {
                    e.stopPropagation();
                    updateNeutralizationTank(tank.id, {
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

              {/* Stirred Tank Cross-Section & Live pH */}
              <div className="flex items-center gap-3 py-1">
                <svg viewBox="0 0 70 68" className="w-16 h-16 shrink-0 select-none">
                  <rect x="10" y="15" width="50" height="46" rx="2" fill="#070B14" stroke="#475569" strokeWidth="1.4" />
                  <rect
                    x="12"
                    y={59 - ((tank.tankLevelPct || 75) / 100) * 42}
                    width="46"
                    height={((tank.tankLevelPct || 75) / 100) * 42}
                    fill="#10b981"
                    fillOpacity="0.26"
                  />
                  <line x1="14" y1="20" x2="14" y2="57" stroke="#334155" strokeWidth="1" />
                  <line x1="56" y1="20" x2="56" y2="57" stroke="#334155" strokeWidth="1" />
                  <rect x="29" y="3" width="12" height="8" rx="1" fill="#1e293b" stroke={tank.agitatorRunning ? '#10b981' : '#ef4444'} strokeWidth="1.2" />
                  <line x1="35" y1="11" x2="35" y2="52" stroke="#94a3b8" strokeWidth="1.6" />
                  <line x1="23" y1="36" x2="47" y2="36" stroke="#6ee7b7" strokeWidth="1.5" />
                  <line x1="21" y1="50" x2="49" y2="50" stroke="#34d399" strokeWidth="2.2" />
                  <AnimatedFlowPath
                    d="M 50 2 L 50 17"
                    stroke="#38bdf8"
                    strokeWidth={1.6}
                    dashArray="3 2"
                    dashCycle={5}
                    duration={0.8 / Math.max(0.5, Math.min(3, state.speedMultiplier || 1))}
                    active={state.isRunning && neut.limePumpRunning && dryDosing > 0}
                  />
                </svg>

                <div className="flex-1 font-mono space-y-1">
                  <div className="flex items-baseline justify-between">
                    <span className="text-[10px] text-slate-400">pH PV</span>
                    <span className={`text-lg font-bold tabular-nums ${phOk ? 'text-emerald-300' : 'text-amber-300'}`}>
                      {tank.currentPh.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between text-[11px]">
                    <span className="text-slate-400">SP</span>
                    <span className="text-slate-200 tabular-nums">{tank.targetPhSetpoint.toFixed(2)}</span>
                  </div>
                  <div className="flex items-baseline justify-between text-[11px]">
                    <span className="text-slate-400">{isFr ? 'Dose' : 'Dose'}</span>
                    <span className="text-cyan-300 font-semibold tabular-nums">{dryDosing.toFixed(0)} kg/h</span>
                  </div>
                </div>
              </div>

              {/* Inline Quick Controls: pH Setpoint & Precipitant Dosing */}
              <div
                onClick={e => e.stopPropagation()}
                className="space-y-2 pt-2 border-t border-slate-800/80 font-mono text-[11px]"
              >
                {/* pH Setpoint Control */}
                <div>
                  <div className="flex items-center justify-between text-slate-400 mb-1">
                    <span>{isFr ? 'Consigne pH' : 'pH Setpoint'}</span>
                    <span className="text-emerald-300 font-bold tabular-nums">{tank.targetPhSetpoint.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min="2.5"
                      max="10.5"
                      step="0.1"
                      value={tank.targetPhSetpoint}
                      onChange={e =>
                        updateNeutralizationTank(tank.id, {
                          targetPhSetpoint: parseFloat(e.target.value),
                        })
                      }
                      className="flex-1 h-1.5 rounded cursor-pointer accent-emerald-400 bg-slate-800"
                    />
                    <input
                      type="number"
                      min="2.5"
                      max="10.5"
                      step="0.1"
                      value={tank.targetPhSetpoint}
                      onChange={e =>
                        updateNeutralizationTank(tank.id, {
                          targetPhSetpoint: Math.max(2.5, Math.min(10.5, parseFloat(e.target.value) || 4.0)),
                        })
                      }
                      className="w-14 px-1 py-0.5 bg-slate-900 border border-slate-700 rounded text-center text-emerald-300 font-bold tabular-nums"
                    />
                  </div>
                </div>

                {/* Precipitant Dosing Rate Control */}
                <div>
                  <div className="flex items-center justify-between text-slate-400 mb-1">
                    <span>{isFr ? 'Précipitant (kg/h)' : 'Precipitant (kg/h)'}</span>
                    <span className="text-cyan-300 font-bold tabular-nums">
                      {tank.precipitantFlowM3h.toFixed(1)} m³/h
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min="0"
                      max="3000"
                      step="25"
                      value={dryDosing}
                      onChange={e =>
                        updateNeutralizationTank(tank.id, {
                          controlMode: 'MANUAL',
                          precipitantDosingKgH: parseFloat(e.target.value),
                        })
                      }
                      className="flex-1 h-1.5 rounded cursor-pointer accent-cyan-400 bg-slate-800"
                    />
                    <input
                      type="number"
                      min="0"
                      max="4000"
                      step="25"
                      value={Math.round(dryDosing)}
                      onChange={e =>
                        updateNeutralizationTank(tank.id, {
                          controlMode: 'MANUAL',
                          precipitantDosingKgH: Math.max(0, parseFloat(e.target.value) || 0),
                        })
                      }
                      className="w-14 px-1 py-0.5 bg-slate-900 border border-slate-700 rounded text-center text-cyan-300 font-bold tabular-nums"
                    />
                  </div>
                </div>
              </div>

              {/* Footer: Agitator & Serial Outlet */}
              <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[10px] font-mono">
                <button
                  type="button"
                  onClick={e => {
                    e.stopPropagation();
                    updateNeutralizationTank(tank.id, { agitatorRunning: !tank.agitatorRunning });
                  }}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded border transition-colors whitespace-nowrap shrink-0 ${
                    tank.agitatorRunning
                      ? 'bg-slate-900 border-slate-700 text-emerald-300 hover:border-rose-500/50'
                      : 'bg-rose-950/40 border-rose-500/50 text-rose-300'
                  }`}
                >
                  <RotateCw className="w-3 h-3" />
                  <span>{tank.agitatorRunning ? `AG-20${idx + 1} ON` : `AG-20${idx + 1} OFF`}</span>
                </button>

                <span className="inline-flex items-center gap-1 text-slate-400 tabular-nums">
                  <span>{idx < 3 ? `→ ${tanks[idx + 1].id}` : '→ TSF'}</span>
                  <ArrowRight className="w-3 h-3 text-emerald-400" />
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Selected Tank & Cascade Mass Balance Summary Bar */}
      {selectedTank && balance && (
        <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 flex flex-wrap items-center justify-between gap-4 font-mono text-xs">
          <div className="flex flex-wrap items-center gap-4 tabular-nums">
            <div>
              <span className="text-slate-400 mr-1.5">{selectedTank.id}:</span>
              <span className="text-cyan-300 font-bold">Cu {selectedTank.dissolvedCuPpm.toFixed(2)} ppm</span>
              <span className="text-slate-600 mx-1.5">·</span>
              <span className="text-indigo-300 font-bold">Co {selectedTank.dissolvedCoPpm.toFixed(2)} ppm</span>
              <span className="text-slate-600 mx-1.5">·</span>
              <span className="text-amber-300 font-bold">Fe {selectedTank.dissolvedFePpm.toFixed(2)} ppm</span>
            </div>

            <div className="text-slate-400">
              {isFr ? 'Chaux totale' : 'Total Lime'}:{' '}
              <span className="text-slate-100 font-bold">{balance.totalDryLimeKgH.toFixed(0)} kg/h</span> (
              {balance.totalLimeMilkM3h.toFixed(1)} m³/h)
              <span className="text-slate-600 mx-1.5">·</span>
              {isFr ? 'Gypse' : 'Gypsum'}: <span className="text-slate-100 font-bold">{balance.gypsumPrecipitatedTph.toFixed(2)} t/h</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Precipitant Type Switch */}
            <div className="flex items-center gap-1 p-0.5 bg-slate-900 rounded border border-slate-800">
              {(['LIME_MILK', 'LIMESTONE'] as const).map(pType => (
                <button
                  key={pType}
                  type="button"
                  onClick={() => updateNeutralizationTank(selectedTank.id, { precipitantType: pType })}
                  className={`px-2 py-1 rounded text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    selectedTank.precipitantType === pType
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {pType === 'LIME_MILK' ? 'Ca(OH)₂ 20%' : 'CaCO₃'}
                </button>
              ))}
            </div>

            <span
              className={`inline-flex items-center gap-1.5 text-xs font-bold whitespace-nowrap ${
                compliance?.allCompliant ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {compliance?.allCompliant ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0" />
              )}
              <span>
                {compliance?.allCompliant
                  ? isFr
                    ? 'TSF Conforme'
                    : 'TSF Compliant'
                  : isFr
                  ? 'Hors Spec TSF'
                  : 'TSF Out of Spec'}
              </span>
            </span>
          </div>
        </div>
      )}
    </section>
  );
};
