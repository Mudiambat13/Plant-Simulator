import { GlobalProcessInputs, DecanterState } from './process';

export interface Scenario {
  id: string;
  nameEn: string;
  nameFr: string;
  category: 'OPERATIONAL' | 'UPSET' | 'EQUIPMENT_FAILURE' | 'PROCESS_CHEMISTRY';
  descriptionEn: string;
  descriptionFr: string;
  expectedBehaviorEn: string;
  expectedBehaviorFr: string;
  evaluationCriteriaEn: string;
  evaluationCriteriaFr: string;
  applyChanges: (
    inputs: GlobalProcessInputs,
    decanters: DecanterState[]
  ) => {
    inputs: GlobalProcessInputs;
    decanters: DecanterState[];
    explanationFr: string;
    explanationEn: string;
  };
}

export interface TrainingQuestion {
  id: string;
  questionFr: string;
  questionEn: string;
  optionsFr: string[];
  optionsEn: string[];
  correctOptionIndex: number;
  explanationFr: string;
  explanationEn: string;
}

export interface TrainingExercise {
  id: string;
  titleFr: string;
  titleEn: string;
  difficulty: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
  scenarioId: string;
  timeLimitSeconds: number;
  objectivesFr: string[];
  objectivesEn: string[];
  targetActionsFr: string[];
  targetActionsEn: string[];
  questions: TrainingQuestion[];
  successCriteria: {
    maxLossKgH?: number;
    minRecoveryPct?: number;
    maxTorquePct?: number;
    bedLevelMaxM?: number;
    bedLevelMinM?: number;
  };
}

export interface TrainingResult {
  exerciseId: string;
  timestamp: string;
  scorePct: number;
  passed: boolean;
  timeSpentSeconds: number;
  answers: { questionId: string; selectedIndex: number; isCorrect: boolean }[];
  operatorFeedbackFr: string;
  operatorFeedbackEn: string;
}
