import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import practiceTestService from '../../../services/practiceTestService';
import testAttemptService from '../../../services/testAttemptService';
import type { FullPracticeTest, Question } from '../../../types/practiceTest';
import type { TestAttempt } from '../../../types/testAttempt';
import PracticeTest from './PracticeTest';

const navigate = vi.hoisted(() => vi.fn());

vi.mock('react-router-dom', async (importOriginal) => ({
    ...(await importOriginal<typeof import('react-router-dom')>()),
    useNavigate: () => navigate,
}));

vi.mock('../../../services/practiceTestService', () => ({
    default: { getOne: vi.fn() },
}));

vi.mock('../../../services/testAttemptService', () => ({
    default: {
        startOrResume: vi.fn(),
        upsertAnswer: vi.fn(),
        updateTimeRemaining: vi.fn(),
        advanceModule: vi.fn(),
        submit: vi.fn(),
    },
}));

vi.mock('./TestHeader/TestHeader', () => ({
    default: ({ title, sectionLabel, moduleLabel, secondsRemaining, onExit }: { title: string; sectionLabel: string; moduleLabel: string; secondsRemaining?: number; onExit: () => void }) => (
        <div>
            <p>{title}</p>
            <p>{moduleLabel ? `${sectionLabel} · ${moduleLabel}` : sectionLabel}</p>
            {secondsRemaining !== undefined && <p>Timer {secondsRemaining}</p>}
            <button onClick={onExit}>Exit</button>
        </div>
    ),
}));

vi.mock('./Question/Question', () => ({
    default: ({ question, selectedChoiceId, onSelect }: { question: Question; selectedChoiceId: string | null; onSelect: (choiceId: string | null) => void }) => (
        <div>
            <p>Question {question.id}</p>
            <p>Selected {selectedChoiceId ?? 'none'}</p>
            <button onClick={() => onSelect('choice-1')}>Select choice</button>
        </div>
    ),
}));

vi.mock('./TestFooter/TestFooter', () => ({
    default: ({ currentIndex, isLastModule, isSubmitting, onNavigate, onToggleNavigator, onFinishModule }: { currentIndex: number; isLastModule: boolean; isSubmitting: boolean; onNavigate: (index: number) => void; onToggleNavigator: () => void; onFinishModule: () => void }) => (
        <div>
            <button onClick={() => onNavigate(currentIndex - 1)}>Back</button>
            <button onClick={() => onNavigate(currentIndex + 1)}>Next</button>
            <button onClick={onToggleNavigator}>Toggle navigator</button>
            <button onClick={onFinishModule} disabled={isSubmitting}>{isLastModule ? 'Finish test' : 'Next module'}</button>
        </div>
    ),
}));

vi.mock('./QuestionNavigator/QuestionNavigator', () => ({
    default: ({ statuses, onSelect, onClose }: { statuses: string[]; onSelect: (index: number) => void; onClose: () => void }) => (
        <div>
            <p>Statuses {statuses.join(',')}</p>
            <button onClick={() => onSelect(1)}>Go to question 2</button>
            <button onClick={onClose}>Close navigator</button>
        </div>
    ),
}));

vi.mock('./ModuleCompletionInterstitial/ModuleCompletionInterstitial', () => ({
    default: () => <p>Module complete</p>,
}));

const buildQuestion = (id: string) => ({ id, prompt: id }) as Question;

const standardTest = {
    id: 'test-1',
    title: 'Test 1',
    type: 'standard',
    domain: null,
    createdAt: '2027-01-10T12:00:00Z',
    updatedAt: '2027-01-10T12:00:00Z',
    sections: [
        {
            id: 'section-rw',
            name: 'reading_writing',
            directions: null,
            modules: [
                { id: 'module-rw-1', position: 1, variant: null, questions: [buildQuestion('q1'), buildQuestion('q2'), buildQuestion('q3')] },
                { id: 'module-rw-easy', position: 2, variant: 'easy', questions: [buildQuestion('q4')] },
                { id: 'module-rw-hard', position: 2, variant: 'hard', questions: [buildQuestion('q5')] },
            ],
        },
        {
            id: 'section-math',
            name: 'math',
            directions: null,
            modules: [
                { id: 'module-math-1', position: 1, variant: null, questions: [buildQuestion('q6')] },
                { id: 'module-math-easy', position: 2, variant: 'easy', questions: [buildQuestion('q7')] },
                { id: 'module-math-hard', position: 2, variant: 'hard', questions: [buildQuestion('q8')] },
            ],
        },
    ],
} as FullPracticeTest;

const checkInTest = { ...standardTest, type: 'check_in', domain: 'algebra' } as FullPracticeTest;

const emptyTest = {
    ...standardTest,
    sections: standardTest.sections.map((section) => ({
        ...section,
        modules: section.modules.map((module) => ({ ...module, questions: [] })),
    })),
} as FullPracticeTest;

const attempt: TestAttempt = {
    id: 'attempt-1',
    testId: 'test-1',
    status: 'in_progress',
    currentModuleIndex: 0,
    moduleSecondsRemaining: null,
    moduleRoutes: {},
    answers: [],
};

const lastModuleAttempt: TestAttempt = {
    ...attempt,
    currentModuleIndex: 3,
    moduleRoutes: { reading_writing: 'hard', math: 'hard' },
};

const renderPage = (path = '/practice-tests/test-1') => {
    render(
        <MemoryRouter initialEntries={[path]}>
            <Routes>
                <Route path="/practice-tests/:testId" element={<PracticeTest />} />
                <Route path="/practice-tests" element={<PracticeTest />} />
            </Routes>
        </MemoryRouter>,
    );
};

const renderLoadedPage = async () => {
    renderPage();

    await screen.findByRole('button', { name: 'Exit' });
};

const renderWithFakeTimers = async () => {
    vi.useFakeTimers();
    renderPage();

    await advanceTime(0);
};

const advanceTime = async (ms: number) => {
    await act(async () => {
        await vi.advanceTimersByTimeAsync(ms);
    });
};

const clickButton = (name: string) => {
    fireEvent.click(screen.getByRole('button', { name }));
};

describe('PracticeTest', () => {
    beforeEach(() => {
        localStorage.clear();
        navigate.mockReset();
        vi.mocked(practiceTestService.getOne).mockReset().mockResolvedValue(standardTest);
        vi.mocked(testAttemptService.startOrResume).mockReset().mockResolvedValue(attempt);
        vi.mocked(testAttemptService.upsertAnswer).mockReset().mockResolvedValue();
        vi.mocked(testAttemptService.updateTimeRemaining).mockReset().mockResolvedValue();
        vi.mocked(testAttemptService.advanceModule).mockReset().mockResolvedValue({ ...attempt, moduleRoutes: { reading_writing: 'easy' } });
        vi.mocked(testAttemptService.submit).mockReset().mockResolvedValue(attempt);
    });

    afterEach(() => {
        cleanup();
        vi.useRealTimers();
    });

    it('hides test while loading', () => {
        vi.mocked(practiceTestService.getOne).mockReturnValue(new Promise(() => {}));

        renderPage();

        expect(screen.queryByRole('button', { name: 'Exit' })).not.toBeInTheDocument();
        expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    });

    it('keeps loading without test id', () => {
        renderPage('/practice-tests');

        expect(practiceTestService.getOne).not.toHaveBeenCalled();
        expect(testAttemptService.startOrResume).not.toHaveBeenCalled();
        expect(screen.queryByRole('button', { name: 'Exit' })).not.toBeInTheDocument();
    });

    it('shows error when loading fails', async () => {
        vi.mocked(testAttemptService.startOrResume).mockRejectedValue(new Error('Server error'));

        renderPage();

        expect(await screen.findByRole('heading', { name: 'We couldn\'t load the test' })).toBeInTheDocument();
        expect(screen.getByText('Error loading the test. Try again later.')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Back to practice tests' })).toHaveAttribute('href', '/practice-tests');
    });

    it('starts first question of first module', async () => {
        await renderLoadedPage();

        expect(practiceTestService.getOne).toHaveBeenCalledWith('test-1');
        expect(testAttemptService.startOrResume).toHaveBeenCalledWith('test-1');
        expect(screen.getByText('Test 1')).toBeInTheDocument();
        expect(screen.getByText('Reading and Writing · Module 1')).toBeInTheDocument();
        expect(screen.getByText('Question q1')).toBeInTheDocument();
    });

    it('starts timer at module time limit', async () => {
        await renderLoadedPage();

        expect(screen.getByText('Timer 1920')).toBeInTheDocument();
    });

    it('gives diagnostic half time', async () => {
        vi.mocked(practiceTestService.getOne).mockResolvedValue({ ...standardTest, type: 'diagnostic' });

        await renderLoadedPage();

        expect(screen.getByText('Timer 960')).toBeInTheDocument();
    });

    it('resumes saved time', async () => {
        vi.mocked(testAttemptService.startOrResume).mockResolvedValue({ ...attempt, moduleSecondsRemaining: 600 });

        await renderLoadedPage();

        expect(screen.getByText('Timer 600')).toBeInTheDocument();
    });

    it('resumes saved module with routed variant', async () => {
        vi.mocked(testAttemptService.startOrResume).mockResolvedValue({ ...attempt, currentModuleIndex: 1, moduleRoutes: { reading_writing: 'easy' } });

        await renderLoadedPage();

        expect(screen.getByText('Reading and Writing · Module 2')).toBeInTheDocument();
        expect(screen.getByText('Question q4')).toBeInTheDocument();
    });

    it('defaults to hard module 2 without route', async () => {
        vi.mocked(testAttemptService.startOrResume).mockResolvedValue({ ...attempt, currentModuleIndex: 1 });

        await renderLoadedPage();

        expect(screen.getByText('Question q5')).toBeInTheDocument();
    });

    it('shows saved answer', async () => {
        vi.mocked(testAttemptService.startOrResume).mockResolvedValue({ ...attempt, answers: [{ questionId: 'q1', selectedChoiceId: 'choice-2' }] });

        await renderLoadedPage();

        expect(screen.getByText('Selected choice-2')).toBeInTheDocument();
    });

    it('saves selected answer', async () => {
        await renderLoadedPage();

        clickButton('Select choice');

        expect(screen.getByText('Selected choice-1')).toBeInTheDocument();
        expect(testAttemptService.upsertAnswer).toHaveBeenCalledWith('attempt-1', 'q1', 'choice-1');
    });

    it('shows error when saving answer fails', async () => {
        vi.mocked(testAttemptService.upsertAnswer).mockRejectedValue(new Error('Server error'));
        await renderLoadedPage();

        clickButton('Select choice');

        expect(await screen.findByText('We couldn\'t save your answer. Check your connection.')).toBeInTheDocument();
    });

    it('navigates between questions', async () => {
        await renderLoadedPage();

        clickButton('Next');

        expect(screen.getByText('Question q2')).toBeInTheDocument();

        clickButton('Back');

        expect(screen.getByText('Question q1')).toBeInTheDocument();
    });

    it('ignores navigation outside module', async () => {
        await renderLoadedPage();

        clickButton('Back');

        expect(screen.getByText('Question q1')).toBeInTheDocument();

        clickButton('Next');
        clickButton('Next');
        clickButton('Next');

        expect(screen.getByText('Question q3')).toBeInTheDocument();
    });

    it('opens and closes navigator', async () => {
        await renderLoadedPage();

        clickButton('Toggle navigator');

        expect(screen.getByText('Statuses current,unreached,unreached')).toBeInTheDocument();

        clickButton('Close navigator');

        expect(screen.queryByText('Statuses current,unreached,unreached')).not.toBeInTheDocument();
    });

    it('marks answered and skipped questions in navigator', async () => {
        await renderLoadedPage();

        clickButton('Select choice');
        clickButton('Next');
        clickButton('Next');
        clickButton('Back');
        clickButton('Toggle navigator');

        expect(screen.getByText('Statuses answered,current,skipped')).toBeInTheDocument();
    });

    it('saves question as visited only once', async () => {
        await renderLoadedPage();

        clickButton('Next');
        clickButton('Back');
        clickButton('Next');

        expect(JSON.parse(localStorage.getItem('visitedQuestions:attempt-1')!)).toEqual(['q1', 'q2']);
    });

    it('keeps skipped questions after reopening test', async () => {
        await renderLoadedPage();

        clickButton('Next');
        clickButton('Next');
        cleanup();
        await renderLoadedPage();
        clickButton('Toggle navigator');

        expect(screen.getByText('Statuses current,skipped,unreached')).toBeInTheDocument();
    });

    it('jumps to question from navigator and closes it', async () => {
        await renderLoadedPage();

        clickButton('Toggle navigator');
        clickButton('Go to question 2');

        expect(screen.getByText('Question q2')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Close navigator' })).not.toBeInTheDocument();
    });

    it('keeps test open when exit is cancelled', async () => {
        await renderLoadedPage();

        clickButton('Exit');
        
        expect(screen.getByRole('heading', { name: 'Exit practice test?' })).toBeInTheDocument();

        clickButton('Keep going');

        expect(screen.queryByRole('heading', { name: 'Exit practice test?' })).not.toBeInTheDocument();
        expect(navigate).not.toHaveBeenCalled();
    });

    it('saves time left and leaves on exit', async () => {
        await renderLoadedPage();

        clickButton('Exit');
        clickButton('Exit test');

        await waitFor(() => {
            expect(navigate).toHaveBeenCalledWith('/practice-tests');
        });

        expect(testAttemptService.updateTimeRemaining).toHaveBeenCalledWith('attempt-1', 1920);
    });

    it('leaves even when saving time fails', async () => {
        vi.mocked(testAttemptService.updateTimeRemaining).mockRejectedValue(new Error('Server error'));
        await renderLoadedPage();

        clickButton('Exit');
        clickButton('Exit test');

        await waitFor(() => {
            expect(navigate).toHaveBeenCalledWith('/practice-tests');
        });
    });

    it('counts time down every second', async () => {
        await renderWithFakeTimers();

        await advanceTime(1000);

        expect(screen.getByText('Timer 1919')).toBeInTheDocument();
    });

    it('saves time left every 15 seconds', async () => {
        await renderWithFakeTimers();

        await advanceTime(15000);

        expect(testAttemptService.updateTimeRemaining).toHaveBeenCalledWith('attempt-1', 1905);
    });

    it('keeps test running when saving time left fails', async () => {
        vi.mocked(testAttemptService.updateTimeRemaining).mockRejectedValue(new Error('Server error'));
        await renderWithFakeTimers();

        await advanceTime(15000);

        expect(testAttemptService.updateTimeRemaining).toHaveBeenCalledWith('attempt-1', 1905);
        expect(screen.getByText('Timer 1905')).toBeInTheDocument();
    });

    it('moves to routed module after interstitial', async () => {
        await renderWithFakeTimers();

        clickButton('Next');
        clickButton('Next module');

        expect(screen.getByText('Module complete')).toBeInTheDocument();
        expect(testAttemptService.advanceModule).toHaveBeenCalledWith('attempt-1');

        await advanceTime(3000);

        expect(screen.getByText('Reading and Writing · Module 2')).toBeInTheDocument();
        expect(screen.getByText('Question q4')).toBeInTheDocument();
        expect(screen.getByText('Timer 1920')).toBeInTheDocument();
    });

    it('resets timer to next section limit', async () => {
        vi.mocked(testAttemptService.startOrResume).mockResolvedValue({ ...attempt, currentModuleIndex: 1, moduleRoutes: { reading_writing: 'easy' } });
        await renderWithFakeTimers();

        clickButton('Next module');
        await advanceTime(3000);

        expect(screen.getByText('Math · Module 1')).toBeInTheDocument();
        expect(screen.getByText('Timer 2100')).toBeInTheDocument();
    });

    it('finishes module when time runs out', async () => {
        vi.mocked(testAttemptService.startOrResume).mockResolvedValue({ ...attempt, moduleSecondsRemaining: 2 });
        await renderWithFakeTimers();

        await advanceTime(2000);

        expect(testAttemptService.advanceModule).toHaveBeenCalledWith('attempt-1');
        expect(screen.getByText('Module complete')).toBeInTheDocument();
    });

    it('returns to module and resumes clock when advancing fails', async () => {
        vi.mocked(testAttemptService.advanceModule).mockRejectedValue(new Error('Server error'));
        await renderWithFakeTimers();

        clickButton('Next module');
        await advanceTime(0);

        expect(screen.getByText('We couldn\'t move to the next module. Try again.')).toBeInTheDocument();
        expect(screen.getByText('Question q1')).toBeInTheDocument();

        await advanceTime(1000);

        expect(screen.getByText('Timer 1919')).toBeInTheDocument();
    });

    it('submits test and opens results on last module', async () => {
        vi.mocked(testAttemptService.startOrResume).mockResolvedValue(lastModuleAttempt);
        await renderLoadedPage();

        expect(screen.getByText('Question q8')).toBeInTheDocument();

        clickButton('Finish test');

        await waitFor(() => {
            expect(navigate).toHaveBeenCalledWith('/practice-tests/test-1/results/attempt-1');
        });

        expect(testAttemptService.submit).toHaveBeenCalledWith('attempt-1');
        expect(testAttemptService.advanceModule).not.toHaveBeenCalled();
    });

    it('forgets visited questions after submitting', async () => {
        vi.mocked(testAttemptService.startOrResume).mockResolvedValue(lastModuleAttempt);
        localStorage.setItem('visitedQuestions:attempt-1', JSON.stringify(['q7']));
        await renderLoadedPage();

        clickButton('Finish test');

        await waitFor(() => {
            expect(localStorage.getItem('visitedQuestions:attempt-1')).toBeNull();
        });
    });

    it('disables finish while submitting', async () => {
        vi.mocked(testAttemptService.startOrResume).mockResolvedValue(lastModuleAttempt);
        vi.mocked(testAttemptService.submit).mockReturnValue(new Promise(() => {}));
        await renderLoadedPage();

        clickButton('Finish test');

        expect(screen.getByRole('button', { name: 'Finish test' })).toBeDisabled();
    });

    it('shows error and resumes clock when submitting fails', async () => {
        vi.mocked(testAttemptService.startOrResume).mockResolvedValue(lastModuleAttempt);
        vi.mocked(testAttemptService.submit).mockRejectedValue(new Error('Server error'));
        await renderWithFakeTimers();

        clickButton('Finish test');
        await advanceTime(0);

        expect(screen.getByText('We couldn\'t submit the test. Try again.')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Finish test' })).toBeEnabled();

        await advanceTime(1000);

        expect(screen.getByText('Timer 2099')).toBeInTheDocument();
        expect(navigate).not.toHaveBeenCalled();
    });

    it('shows error when check-in submit fails', async () => {
        vi.mocked(practiceTestService.getOne).mockResolvedValue(checkInTest);
        vi.mocked(testAttemptService.submit).mockRejectedValue(new Error('Server error'));
        await renderLoadedPage();

        clickButton('Finish test');

        expect(await screen.findByText('We couldn\'t submit the test. Try again.')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Finish test' })).toBeEnabled();
        expect(navigate).not.toHaveBeenCalled();
    });

    it('moves past empty module', async () => {
        vi.mocked(practiceTestService.getOne).mockResolvedValue(emptyTest);
        renderPage();

        expect(await screen.findByRole('heading', { name: 'No questions yet' })).toBeInTheDocument();
        expect(screen.getByText('This module doesn\'t have any questions yet.')).toBeInTheDocument();

        clickButton('Next module');

        expect(testAttemptService.advanceModule).toHaveBeenCalledWith('attempt-1');
    });

    describe('check-in test', () => {
        beforeEach(() => {
            vi.mocked(practiceTestService.getOne).mockResolvedValue(checkInTest);
        });

        it('shows all questions as one untimed module', async () => {
            vi.mocked(testAttemptService.startOrResume).mockResolvedValue({ ...attempt, currentModuleIndex: 1 });
            await renderLoadedPage();

            clickButton('Toggle navigator');

            expect(screen.getByText('Reading and Writing')).toBeInTheDocument();
            expect(screen.getByText('Question q1')).toBeInTheDocument();
            expect(screen.getByText('Statuses current,unreached,unreached,unreached,unreached,unreached,unreached,unreached')).toBeInTheDocument();
            expect(screen.queryByText('Timer', { exact: false })).not.toBeInTheDocument();
        });

        it('leaves without saving time on exit', async () => {
            await renderLoadedPage();

            clickButton('Exit');
            clickButton('Exit test');

            await waitFor(() => {
                expect(navigate).toHaveBeenCalledWith('/practice-tests');
            });

            expect(testAttemptService.updateTimeRemaining).not.toHaveBeenCalled();
        });

        it('submits from empty check-in', async () => {
            vi.mocked(practiceTestService.getOne).mockResolvedValue({ ...emptyTest, type: 'check_in' });
            renderPage();

            expect(await screen.findByText('This check-in doesn\'t have any questions yet.')).toBeInTheDocument();

            clickButton('Finish test');

            expect(testAttemptService.submit).toHaveBeenCalledWith('attempt-1');
        });
    });
});