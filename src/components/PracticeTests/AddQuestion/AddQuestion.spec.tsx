import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import practiceTestService from '../../../services/practiceTestService';
import type { FullPracticeTest, Question } from '../../../types/practiceTest';
import AddQuestion from './AddQuestion';

const navigate = vi.hoisted(() => vi.fn());

vi.mock('react-router-dom', async (importOriginal) => ({
    ...(await importOriginal<typeof import('react-router-dom')>()),
    useNavigate: () => navigate,
}));

vi.mock('../../../services/practiceTestService', () => ({
    default: { getOne: vi.fn(), createQuestion: vi.fn() },
}));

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
                { id: 'module-rw-1', position: 1, variant: null, questions: [] },
                { id: 'module-rw-easy', position: 2, variant: 'easy', questions: [] },
                { id: 'module-rw-hard', position: 2, variant: 'hard', questions: [] },
            ],
        },
        {
            id: 'section-math',
            name: 'math',
            directions: null,
            modules: [{ id: 'module-math-1', position: 1, variant: null, questions: [] }],
        },
    ],
} as FullPracticeTest;

const checkInTest = {
    ...standardTest,
    type: 'check_in',
    domain: 'algebra',
} as FullPracticeTest;

const renderPage = (path = '/practice-tests/test-1/questions/add') => {
    render(
        <MemoryRouter initialEntries={[path]}>
            <Routes>
                <Route path="/practice-tests/:testId/questions/add" element={<AddQuestion />} />
                <Route path="/questions/add" element={<AddQuestion />} />
            </Routes>
        </MemoryRouter>,
    );
};

const renderLoadedPage = async () => {
    renderPage();

    await screen.findByRole('button', { name: 'Add question' });
};

const getOptionLabels = (select: HTMLElement) => Array.from((select as HTMLSelectElement).options).map((option) => option.textContent);
const getChoiceInputs = () => screen.getAllByRole('textbox').slice(-4);
const getErrorText = (text: string) => screen.queryByText(text, { selector: 'span' });

const changeField = (label: string, value: string) => {
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
};

const fillChoices = () => {
    getChoiceInputs().forEach((input, index) => {
        fireEvent.change(input, { target: { value: ['A', 'B', 'C', 'D'][index] } });
    });
};

const submit = () => {
    fireEvent.click(screen.getByRole('button', { name: 'Add question' }));
};

const fillMathQuestion = () => {
    changeField('Module', 'module-math-1');
    changeField('Domain', 'algebra');
    changeField('Prompt', 'Prompt');
    fillChoices();
};

describe('AddQuestion', () => {
    beforeEach(() => {
        navigate.mockReset();
        vi.mocked(practiceTestService.getOne).mockReset().mockResolvedValue(standardTest);
        vi.mocked(practiceTestService.createQuestion).mockReset().mockResolvedValue({} as Question);
    });

    afterEach(() => {
        cleanup();
    });

    it('hides form while loading', () => {
        vi.mocked(practiceTestService.getOne).mockReturnValue(new Promise(() => {}));

        renderPage();

        expect(screen.getByRole('heading', { name: 'Add question' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Add question' })).not.toBeInTheDocument();
    });

    it('keeps loading without test id', () => {
        renderPage('/questions/add');

        expect(practiceTestService.getOne).not.toHaveBeenCalled();
        expect(screen.queryByRole('button', { name: 'Add question' })).not.toBeInTheDocument();
    });

    it('shows error when loading fails', async () => {
        vi.mocked(practiceTestService.getOne).mockRejectedValue(new Error('Server error'));

        renderPage();

        expect(await screen.findByRole('heading', { name: 'We couldn\'t load the test' })).toBeInTheDocument();
        expect(screen.getByText('Error loading the practice test. Try again later')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Add question' })).not.toBeInTheDocument();
    });

    it('shows test title and review link', async () => {
        await renderLoadedPage();

        expect(practiceTestService.getOne).toHaveBeenCalledWith('test-1');
        expect(screen.getByText('Test 1')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Review questions' })).toHaveAttribute('href', '/practice-tests/test-1/review');
    });

    it('lists every module with its variant', async () => {
        await renderLoadedPage();

        expect(getOptionLabels(screen.getByLabelText('Module'))).toEqual([
            'Select a module',
            'Reading and Writing – Module 1',
            'Reading and Writing – Module 2 (Easy)',
            'Reading and Writing – Module 2 (Hard)',
            'Math – Module 1',
        ]);
    });

    it('disables domain until module is selected', async () => {
        await renderLoadedPage();

        expect(screen.getByLabelText('Domain')).toBeDisabled();
        expect(getOptionLabels(screen.getByLabelText('Domain'))).toEqual(['Select a module first']);
    });

    it('lists domains of selected module section', async () => {
        await renderLoadedPage();

        changeField('Module', 'module-math-1');

        expect(screen.getByLabelText('Domain')).toBeEnabled();
        expect(getOptionLabels(screen.getByLabelText('Domain'))).toEqual([
            'Select a domain',
            'Algebra',
            'Advanced Math',
            'Problem Solving and Data Analysis',
            'Geometry and Trigonometry',
        ]);
    });

    it('shows passage only for reading and writing module', async () => {
        await renderLoadedPage();

        changeField('Module', 'module-math-1');
        expect(screen.queryByLabelText('Passage')).not.toBeInTheDocument();

        changeField('Module', 'module-rw-easy');
        expect(screen.getByLabelText('Passage')).toBeInTheDocument();
    });

    it('shows required errors on empty submit', async () => {
        await renderLoadedPage();

        submit();

        expect(await screen.findByText('Prompt is required')).toBeInTheDocument();
        expect(getErrorText('Select a module')).toBeInTheDocument();
        expect(screen.getByText('All answer choices must have content')).toBeInTheDocument();
        expect(practiceTestService.createQuestion).not.toHaveBeenCalled();
    });

    it('requires domain and passage for reading and writing module', async () => {
        await renderLoadedPage();

        changeField('Module', 'module-rw-1');
        submit();

        expect(await screen.findByText('Passage is required')).toBeInTheDocument();
        expect(getErrorText('Select a domain')).toBeInTheDocument();
        expect(practiceTestService.createQuestion).not.toHaveBeenCalled();
    });

    it('adds reading and writing question with passage', async () => {
        await renderLoadedPage();

        changeField('Module', 'module-rw-1');
        changeField('Domain', 'craft_and_structure');
        changeField('Difficulty', 'hard');
        changeField('Passage', 'Passage');
        changeField('Prompt', 'Prompt');
        fillChoices();

        fireEvent.click(screen.getAllByRole('radio')[2]);
        submit();

        await waitFor(() => {
            expect(practiceTestService.createQuestion).toHaveBeenCalledWith('module-rw-1', {
                domain: 'craft_and_structure',
                difficulty: 'hard',
                passage: 'Passage',
                prompt: 'Prompt',
                answerChoices: [
                    { label: 'A', content: 'A', isCorrect: false },
                    { label: 'B', content: 'B', isCorrect: false },
                    { label: 'C', content: 'C', isCorrect: true },
                    { label: 'D', content: 'D', isCorrect: false },
                ],
            });
        });
    });

    it('adds math question without passage', async () => {
        await renderLoadedPage();

        fillMathQuestion();
        submit();

        await waitFor(() => {
            expect(practiceTestService.createQuestion).toHaveBeenCalledWith('module-math-1', {
                domain: 'algebra',
                difficulty: 'easy',
                passage: undefined,
                prompt: 'Prompt',
                answerChoices: [
                    { label: 'A', content: 'A', isCorrect: true },
                    { label: 'B', content: 'B', isCorrect: false },
                    { label: 'C', content: 'C', isCorrect: false },
                    { label: 'D', content: 'D', isCorrect: false },
                ],
            });
        });
    });

    it('shows adding state while submitting', async () => {
        vi.mocked(practiceTestService.createQuestion).mockReturnValue(new Promise(() => {}));
        await renderLoadedPage();

        fillMathQuestion();
        submit();

        expect(await screen.findByRole('button', { name: 'Adding...' })).toBeDisabled();
    });

    it('resets form but keeps module and domain after adding', async () => {
        await renderLoadedPage();

        fillMathQuestion();
        submit();

        expect(await screen.findByText('Question added.')).toBeInTheDocument();
        expect(screen.getByLabelText('Module')).toHaveValue('module-math-1');
        expect(screen.getByLabelText('Domain')).toHaveValue('algebra');
        expect(screen.getByLabelText('Prompt')).toHaveValue('');
        expect(getChoiceInputs()[0]).toHaveValue('');
    });

    it('shows error when adding fails', async () => {
        vi.mocked(practiceTestService.createQuestion).mockRejectedValue(new Error('Could not add question'));
        await renderLoadedPage();

        fillMathQuestion();
        submit();

        expect(await screen.findByText('Could not add question')).toBeInTheDocument();
        expect(screen.queryByText('Question added.')).not.toBeInTheDocument();
        expect(screen.getByLabelText('Prompt')).toHaveValue('Prompt');
    });

    it('shows fallback error for non-error rejection', async () => {
        vi.mocked(practiceTestService.createQuestion).mockRejectedValue('error');
        await renderLoadedPage();

        fillMathQuestion();
        submit();

        expect(await screen.findByText('Something went wrong.')).toBeInTheDocument();
    });

    it('hides success when next submit fails', async () => {
        vi.mocked(practiceTestService.createQuestion)
            .mockResolvedValueOnce({} as Question)
            .mockRejectedValueOnce(new Error('Could not add question'));
        
        await renderLoadedPage();

        fillMathQuestion();
        submit();
        await screen.findByText('Question added.');

        changeField('Prompt', 'Prompt');
        fillChoices();
        submit();

        expect(await screen.findByText('Could not add question')).toBeInTheDocument();
        expect(screen.queryByText('Question added.')).not.toBeInTheDocument();
    });

    it('navigates to practice tests on done', async () => {
        await renderLoadedPage();

        fireEvent.click(screen.getByRole('button', { name: 'Done' }));

        expect(navigate).toHaveBeenCalledWith('/practice-tests');
    });

    describe('check-in test', () => {
        beforeEach(() => {
            vi.mocked(practiceTestService.getOne).mockResolvedValue(checkInTest);
        });

        it('hides module and domain selects', async () => {
            await renderLoadedPage();

            expect(screen.queryByLabelText('Module')).not.toBeInTheDocument();
            expect(screen.queryByLabelText('Domain')).not.toBeInTheDocument();
            expect(screen.queryByLabelText('Passage')).not.toBeInTheDocument();
        });

        it('adds question to first module of test domain section', async () => {
            await renderLoadedPage();

            changeField('Prompt', 'Prompt');
            fillChoices();
            submit();

            await waitFor(() => {
                expect(practiceTestService.createQuestion).toHaveBeenCalledWith(
                    'module-math-1',
                    expect.objectContaining({ domain: 'algebra', passage: undefined }),
                );
            });
        });
    });
});