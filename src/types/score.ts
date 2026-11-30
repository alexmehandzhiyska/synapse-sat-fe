import type { Difficulty, Domain, ModuleVariant, SectionName } from './practiceTest';

export type QuestionStatus = 'correct' | 'incorrect' | 'omitted';

export interface AnswerChoiceResult {
    id: string;
    label: string;
    content: string;
    isCorrect: boolean;
}

export interface QuestionResult {
    id: string;
    position: number;
    status: QuestionStatus;
    domain: Domain;
    difficulty: Difficulty;
    passage: string | null;
    prompt: string;
    selectedChoiceId: string | null;
    answerChoices: AnswerChoiceResult[];
}

export interface ModuleScore {
    position: number;
    variant: ModuleVariant | null;
    correct: number;
    incorrect: number;
    omitted: number;
    total: number;
    questions: QuestionResult[];
}

export interface DomainScore {
    domain: string;
    correct: number;
    total: number;
}

export interface SectionScore {
    name: SectionName;
    raw: number;
    total: number;
    scaled: number;
    modules: ModuleScore[];
    domains: DomainScore[];
}

export interface ScoreReport {
    attemptId: string;
    isDiagnostic: boolean;
    isCustom: boolean;
    isCheckIn: boolean;
    totalRaw: number;
    totalScaled: number;
    sections: SectionScore[];
}

export interface ScoreBucket {
    bucketStart: number;
    bucketEnd: number;
    count: number;
}

export interface ScoreDistribution {
    yourScore: number;
    percentile: number;
    totalAttempts: number;
    buckets: ScoreBucket[];
}