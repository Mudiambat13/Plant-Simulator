import React, { useState } from 'react';
import { useSimulation } from '../../context/SimulationContext';
import { translations } from '../../i18n/translations';
import { TRAINING_EXERCISES } from '../../simulation/trainingData';
import { TrainingExercise } from '../../types/scenarios';
import {
  BookOpen,
  Award,
  CheckCircle2,
  XCircle,
  Play,
  RotateCcw,
  Target,
  ArrowRight,
  HelpCircle,
  Clock,
  Flame,
  Check,
} from 'lucide-react';

export const TrainingPanel: React.FC = () => {
  const { state, language, applyScenario, resetSimulation } = useSimulation();
  const t = translations[language];

  const [selectedExerciseId, setSelectedExerciseId] = useState<string>(TRAINING_EXERCISES[0].id);
  const [userAnswers, setUserAnswers] = useState<Record<string, number>>({});
  const [showExplanation, setShowExplanation] = useState<Record<string, boolean>>({});

  const exercise = TRAINING_EXERCISES.find(e => e.id === selectedExerciseId) || TRAINING_EXERCISES[0];
  const isScenarioActive = state.activeScenarioId === exercise.scenarioId;

  // Criteria checks against real simulation state
  const criteriaChecks: { label: string; passed: boolean; current: string; target: string }[] = [];

  if (exercise.successCriteria.maxTorquePct !== undefined) {
    const maxTorque = Math.max(...state.decanters.map(d => d.rakeTorquePct));
    criteriaChecks.push({
      label: language === 'fr' ? 'Couple Râteau Maximum' : 'Max Rake Torque',
      passed: maxTorque <= exercise.successCriteria.maxTorquePct,
      current: `${maxTorque.toFixed(1)} %`,
      target: `≤ ${exercise.successCriteria.maxTorquePct} %`,
    });
  }

  if (exercise.successCriteria.bedLevelMaxM !== undefined) {
    const maxBed = Math.max(...state.decanters.map(d => d.bedLevelM));
    criteriaChecks.push({
      label: language === 'fr' ? 'Niveau Lit de Boue Maximum' : 'Max Bed Level',
      passed: maxBed <= exercise.successCriteria.bedLevelMaxM,
      current: `${maxBed.toFixed(2)} m`,
      target: `≤ ${exercise.successCriteria.bedLevelMaxM} m`,
    });
  }

  if (exercise.successCriteria.minRecoveryPct !== undefined) {
    criteriaChecks.push({
      label: language === 'fr' ? 'Rendement Cuivre Minimal' : 'Min Cu Recovery',
      passed: state.kpis.cuRecoveryPct >= exercise.successCriteria.minRecoveryPct,
      current: `${state.kpis.cuRecoveryPct.toFixed(2)} %`,
      target: `≥ ${exercise.successCriteria.minRecoveryPct} %`,
    });
  }

  if (exercise.successCriteria.maxLossKgH !== undefined) {
    criteriaChecks.push({
      label: language === 'fr' ? 'Pertes Cuivre Résidu Maximales' : 'Max Tailings Cu Loss',
      passed: state.kpis.tailingsCuLossKgH <= exercise.successCriteria.maxLossKgH,
      current: `${state.kpis.tailingsCuLossKgH.toFixed(1)} kg/h`,
      target: `≤ ${exercise.successCriteria.maxLossKgH} kg/h`,
    });
  }

  const passedCriteriaCount = criteriaChecks.filter(c => c.passed).length;
  const allCriteriaPassed = criteriaChecks.length > 0 && passedCriteriaCount === criteriaChecks.length;

  // Quiz evaluation
  const answeredQuestionsCount = Object.keys(userAnswers).length;
  const correctAnswersCount = exercise.questions.filter(
    q => userAnswers[q.id] === q.correctOptionIndex
  ).length;

  const handleSelectOption = (questionId: string, optionIndex: number) => {
    setUserAnswers(prev => ({ ...prev, [questionId]: optionIndex }));
    setShowExplanation(prev => ({ ...prev, [questionId]: true }));
  };

  const handleStartChallenge = () => {
    applyScenario(exercise.scenarioId);
  };

  return (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100 p-4 space-y-4 overflow-y-auto">
      {/* Top Banner */}
      <div className="bg-slate-900 border border-slate-800 p-4 rounded flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-100 font-mono">
              {t.training.title}
            </h2>
            <p className="text-xs text-slate-400">
              {t.training.subtitle}
            </p>
          </div>
        </div>

        {/* Exercises Selector Tabs */}
        <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded border border-slate-800 font-mono text-xs">
          {TRAINING_EXERCISES.map(ex => (
            <button
              key={ex.id}
              onClick={() => {
                setSelectedExerciseId(ex.id);
                setUserAnswers({});
                setShowExplanation({});
              }}
              className={`px-3 py-1.5 rounded transition-colors ${
                selectedExerciseId === ex.id
                  ? 'bg-amber-500 text-slate-950 font-bold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {language === 'fr' ? ex.titleFr.split(':')[0] : ex.titleEn.split(':')[0]}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid: Left Procedure & Live Targets, Right Technical Quiz */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Col (7 cols): Operational Mission & Live Criteria */}
        <div className="lg:col-span-7 space-y-4">
          <div className="p-5 rounded bg-slate-900 border border-slate-800 space-y-4">
            {/* Title & Badges */}
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30 uppercase font-bold">
                    {exercise.difficulty}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>{Math.round(exercise.timeLimitSeconds / 60)} minutes</span>
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-100 font-mono mt-1.5">
                  {language === 'fr' ? exercise.titleFr : exercise.titleEn}
                </h3>
              </div>

              {allCriteriaPassed && (
                <div className="flex items-center gap-1.5 px-3 py-1 rounded bg-emerald-500/20 border border-emerald-500 text-emerald-300 font-mono text-xs font-bold animate-bounce">
                  <Award className="w-4 h-4" />
                  <span>CRITÈRES PROCÉDÉ VALIDÉS !</span>
                </div>
              )}
            </div>

            {/* Objectives */}
            <div className="space-y-1.5">
              <span className="text-xs font-mono text-amber-400 uppercase tracking-wider block font-semibold">
                {t.training.objectives}:
              </span>
              <ul className="space-y-1 text-xs text-slate-300">
                {(language === 'fr' ? exercise.objectivesFr : exercise.objectivesEn).map((obj, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-amber-400 font-bold">•</span>
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Target Operator Actions */}
            <div className="space-y-1.5">
              <span className="text-xs font-mono text-cyan-400 uppercase tracking-wider block font-semibold">
                {t.training.expectedActions}:
              </span>
              <div className="space-y-1.5">
                {(language === 'fr' ? exercise.targetActionsFr : exercise.targetActionsEn).map((act, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-2 p-2.5 rounded bg-slate-950/60 border border-slate-800 text-xs text-slate-300 font-mono"
                  >
                    <ArrowRight className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                    <span>{act}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Live Process Target Monitoring Checklist */}
            <div className="pt-2 border-t border-slate-800 space-y-2.5">
              <span className="text-xs font-mono text-slate-300 uppercase tracking-wider block font-bold flex items-center gap-2">
                <Target className="w-4 h-4 text-amber-400" />
                <span>Critères de Succès Métallurgiques & Hydrauliques</span>
              </span>

              <div className="space-y-2">
                {criteriaChecks.map((crit, idx) => (
                  <div
                    key={idx}
                    className={`p-3 rounded border flex items-center justify-between text-xs font-mono transition-colors ${
                      crit.passed
                        ? 'bg-emerald-950/30 border-emerald-800/60 text-emerald-200'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {crit.passed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : (
                        <XCircle className="w-4 h-4 text-slate-600 shrink-0" />
                      )}
                      <span className="font-semibold">{crit.label}</span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span>
                        Mesure: <strong className={crit.passed ? 'text-emerald-300' : 'text-slate-200'}>{crit.current}</strong>
                      </span>
                      <span className="text-slate-500">({crit.target})</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Controls */}
            <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center gap-2">
              <button
                onClick={handleStartChallenge}
                className="flex-1 flex items-center justify-center gap-2 py-2 px-4 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold font-mono text-xs transition-colors"
              >
                <Play className="w-4 h-4" />
                <span>{isScenarioActive ? 'Scénario en cours (Ré-injecter)' : t.training.startChallenge}</span>
              </button>

              <button
                onClick={resetSimulation}
                className="flex items-center gap-1.5 py-2 px-4 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-xs transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Régime Nominal</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Col (5 cols): Interactive Operator Knowledge Quiz */}
        <div className="lg:col-span-5 space-y-4">
          <div className="p-5 rounded bg-slate-900 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-mono font-bold text-amber-400 uppercase tracking-wider flex items-center gap-2">
                <HelpCircle className="w-4 h-4" />
                <span>Validation des Connaissances Procédé</span>
              </h4>

              <span className="text-xs font-mono text-slate-400">
                {correctAnswersCount} / {exercise.questions.length} correctes
              </span>
            </div>

            <div className="space-y-4">
              {exercise.questions.map((q, qIdx) => {
                const selectedOption = userAnswers[q.id];
                const hasAnswered = selectedOption !== undefined;
                const isCorrect = hasAnswered && selectedOption === q.correctOptionIndex;

                return (
                  <div
                    key={q.id}
                    className="p-3.5 rounded bg-slate-950/80 border border-slate-800 space-y-3"
                  >
                    <div className="flex items-start gap-2">
                      <span className="w-5 h-5 rounded-full bg-slate-800 text-amber-400 flex items-center justify-center font-mono text-xs font-bold shrink-0">
                        {qIdx + 1}
                      </span>
                      <p className="text-xs font-semibold text-slate-200">
                        {language === 'fr' ? q.questionFr : q.questionEn}
                      </p>
                    </div>

                    {/* Options */}
                    <div className="space-y-1.5 pl-7">
                      {(language === 'fr' ? q.optionsFr : q.optionsEn).map((opt, oIdx) => {
                        const isChosen = selectedOption === oIdx;
                        const isTheCorrectOne = q.correctOptionIndex === oIdx;

                        let btnClass = 'border-slate-800 bg-slate-900/60 hover:bg-slate-800 text-slate-300';
                        if (hasAnswered) {
                          if (isTheCorrectOne) {
                            btnClass = 'border-emerald-600 bg-emerald-950/40 text-emerald-200 font-semibold';
                          } else if (isChosen) {
                            btnClass = 'border-rose-600 bg-rose-950/40 text-rose-200';
                          } else {
                            btnClass = 'border-slate-900 bg-slate-950 opacity-40 text-slate-500';
                          }
                        }

                        return (
                          <button
                            key={oIdx}
                            onClick={() => handleSelectOption(q.id, oIdx)}
                            className={`w-full text-left p-2 rounded border text-xs transition-all flex items-start gap-2 ${btnClass}`}
                          >
                            <span className="font-mono text-[10px] text-slate-500 uppercase mt-0.5">
                              {String.fromCharCode(65 + oIdx)}.
                            </span>
                            <span className="leading-snug">{opt}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Metallurgical Explanation once answered */}
                    {hasAnswered && (
                      <div
                        className={`mt-2 p-2.5 rounded border text-[11px] font-mono leading-relaxed pl-7 ${
                          isCorrect
                            ? 'bg-emerald-950/20 border-emerald-900/50 text-emerald-300'
                            : 'bg-amber-950/20 border-amber-900/50 text-amber-300'
                        }`}
                      >
                        <span className="font-bold block mb-0.5">
                          {isCorrect ? '✓ Exact !' : '✗ Erreur technique :'}
                        </span>
                        {language === 'fr' ? q.explanationFr : q.explanationEn}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
