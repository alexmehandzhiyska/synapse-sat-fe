import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import testAttemptService from '../../../services/testAttemptService';
import type { QuestionResult, ScoreDistribution, ScoreReport as ScoreReportData, SectionScore } from '../../../types/score';
import ScoreReport from './ScoreReport';

vi.mock('../../../services/testAttemptService', () => ({
    default: { getScore: vi.fn(), getScoreDistribution: vi.fn() },
}));

vi.mock('./PercentileChart/PercentileChart', () => ({
    default: ({ distribution }: { distribution: ScoreDistribution }) => <p>Percentile {distribution.percentile}</p>,
}));

vi.mock('./DomainAccuracyChart/DomainAccuracyChart', () => ({
    default: ({ sections }: { sections: SectionScore[] }) => <p>Domain accuracy for {sections.length} sections</p>,
}));

vi.mock('./SectionBreakdown/SectionBreakdown', () => ({
    default: ({ section, onSelectQuestion }: { section: SectionScore; onSelectQuestion: (question: QuestionResult) => void }) => (
        <div>
            <p>Breakdown {section.name}</p>
            <button onClick={() => onSelectQuestion({ id: `question-${section.name}` } as QuestionResult)}>Select {section.name}</button>
        </div>
    ),
}));

vi.mock('./QuestionDetailsTable/QuestionDetailsTable', () => ({
    default: ({ sections, onSelectQuestion }: { sections: SectionScore[]; onSelectQuestion: (question: QuestionResult) => void }) => (
        <div>
            <p>Question table for {sections.map((section) => section.name).join(', ')}</p>
            <button onClick={() => onSelectQuestion({ id: 'question-table' } as QuestionResult)}>Select from table</button>
        </div>
    ),
}));

vi.mock('./QuestionReviewModal/QuestionReviewModal', () => ({
    default: ({ question, onClose }: { question: QuestionResult; onClose: () => void }) => (
        <div>
            <p>Reviewing {question.id}</p>
            <button onClick={onClose}>Close review</button>
        </div>
    ),
}));

const createSection = (name: SectionScore['name'], scaled: number): SectionScore => ({
    name,
    raw: 1,
    total: 2,
    scaled,
    modules: [],
    domains: [],
});

const report: ScoreReportData = {
    attemptId: 'attempt-1',
    isDiagnostic: false,
    isCustom: false,
    isCheckIn: false,
    totalRaw: 3,
    totalScaled: 1250,
    sections: [createSection('reading_writing', 650), createSection('math', 600)],
};

const distribution: ScoreDistribution = { yourScore: 1250, percentile: 42, totalAttempts: 3, buckets: [] };

const renderReport = (path = '/practice-tests/test-1/results/attempt-1') => {
    const { container } = render(
        <MemoryRouter initialEntries={[path]}>
            <Routes>
                <Route path="/practice-tests/:testId/results/:attemptId" element={<ScoreReport />} />
                <Route path="/practice-tests/:testId/results" element={<ScoreReport />} />
            </Routes>
        </MemoryRouter>,
    );

    return { container };
};

const renderLoadedReport = async (loadedReport = report) => {
    vi.mocked(testAttemptService.getScore).mockResolvedValue(loadedReport);
    renderReport();

    await screen.findByText('Domain accuracy for 2 sections');
};

describe('ScoreReport', () => {
    beforeEach(() => {
        vi.mocked(testAttemptService.getScore).mockReset().mockResolvedValue(report);
        vi.mocked(testAttemptService.getScoreDistribution).mockReset().mockResolvedValue(distribution);
    });

    afterEach(() => {
        cleanup();
    });

    it('shows spinner while loading', () => {
        vi.mocked(testAttemptService.getScore).mockReturnValue(new Promise(() => {}));

        const { container } = renderReport();

        expect(container.querySelector('.animate-spin')).toBeInTheDocument();
    });

    it('keeps loading without attempt id', () => {
        const { container } = renderReport('/practice-tests/test-1/results');

        expect(testAttemptService.getScore).not.toHaveBeenCalled();
        expect(container.querySelector('.animate-spin')).toBeInTheDocument();
    });

    it('shows error when loading fails', async () => {
        vi.mocked(testAttemptService.getScore).mockRejectedValue(new Error('Load failed'));

        renderReport();

        expect(await screen.findByRole('heading', { name: 'We couldn\'t load your score' })).toBeInTheDocument();
        expect(screen.getByText('Error loading your score report. Try again later.')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Back to practice tests' })).toHaveAttribute('href', '/practice-tests');
    });

    it('shows fallback message without report', async () => {
        vi.mocked(testAttemptService.getScore).mockResolvedValue(null as unknown as ScoreReportData);

        renderReport();

        expect(await screen.findByText('Please try again later.')).toBeInTheDocument();
    });

    it('shows total and section scores', async () => {
        await renderLoadedReport();

        expect(testAttemptService.getScore).toHaveBeenCalledWith('attempt-1');
        expect(screen.getByText('Your total score')).toBeInTheDocument();
        expect(screen.getByText('1250')).toBeInTheDocument();
        expect(screen.getByText('/ 1600')).toBeInTheDocument();
        expect(screen.getByText('3 questions correct')).toBeInTheDocument();
        expect(screen.getByText('650')).toBeInTheDocument();
        expect(screen.getByText('600')).toBeInTheDocument();
    });

    it('scores check-in out of 800', async () => {
        await renderLoadedReport({ ...report, isCheckIn: true });

        expect(screen.getByText('/ 800')).toBeInTheDocument();
    });

    it('shows percentile chart', async () => {
        await renderLoadedReport();

        expect(await screen.findByText('Percentile 42')).toBeInTheDocument();
        expect(testAttemptService.getScoreDistribution).toHaveBeenCalledWith('attempt-1');
    });

    it('hides percentile chart when distribution fails', async () => {
        vi.mocked(testAttemptService.getScoreDistribution).mockRejectedValue(new Error('Load failed'));

        await renderLoadedReport();

        expect(screen.queryByText('Percentile 42')).not.toBeInTheDocument();
    });

    it('shows section breakdowns and link back', async () => {
        await renderLoadedReport();

        expect(screen.getByText('Breakdown reading_writing')).toBeInTheDocument();
        expect(screen.getByText('Breakdown math')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Back to practice tests' })).toHaveAttribute('href', '/practice-tests');
    });

    it('shows one question table for all sections', async () => {
        await renderLoadedReport();

        expect(screen.getByRole('heading', { name: 'Question breakdown' })).toBeInTheDocument();
        expect(screen.getByText('Question table for reading_writing, math')).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Select from table' }));

        expect(screen.getByText('Reviewing question-table')).toBeInTheDocument();
    });

    it('opens and closes question review', async () => {
        await renderLoadedReport();

        fireEvent.click(screen.getByRole('button', { name: 'Select math' }));

        expect(screen.getByText('Reviewing question-math')).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Close review' }));

        expect(screen.queryByText('Reviewing question-math')).not.toBeInTheDocument();
    });

    it('shows diagnostic as starting point', async () => {
        await renderLoadedReport({ ...report, isDiagnostic: true });

        expect(screen.getByRole('heading', { name: 'Now you know where to start.' })).toBeInTheDocument();
        expect(screen.getByText('Your estimated score')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Begin your prep plan\u00a0→' })).toHaveAttribute('href', '/study-plan-setup');
        expect(screen.queryByText('Breakdown math')).not.toBeInTheDocument();
        expect(screen.queryByRole('heading', { name: 'Question breakdown' })).not.toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'Back to practice tests' })).not.toBeInTheDocument();
    });

    it('shows packet as number correct', async () => {
        await renderLoadedReport({ ...report, isCustom: true });

        expect(screen.getByText('3')).toBeInTheDocument();
        expect(screen.getByText('/ 4 correct')).toBeInTheDocument();
        expect(screen.queryByText('1250')).not.toBeInTheDocument();
        expect(screen.queryByText('650')).not.toBeInTheDocument();
        expect(testAttemptService.getScoreDistribution).not.toHaveBeenCalled();
    });
});