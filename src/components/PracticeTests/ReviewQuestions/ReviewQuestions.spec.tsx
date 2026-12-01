import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import practiceTestService from '../../../services/practiceTestService';
import type { FullPracticeTest, PracticeTest, Question, SectionName } from '../../../types/practiceTest';
import ReviewQuestions from './ReviewQuestions';

const navigate = vi.fn();

vi.mock('react-router-dom', async (importOriginal) => ({
    ...(await importOriginal<typeof import('react-router-dom')>()),
    useNavigate: () => navigate,
}));

vi.mock('../../../services/practiceTestService', () => ({
    default: { getOne: vi.fn(), remove: vi.fn() },
}));

vi.mock('./QuestionCard/QuestionCard', () => ({
    default: ({ question, sectionName, onUpdated, onDeleted }: { question: Question; sectionName: SectionName; onUpdated: (question: Question) => void; onDeleted: (questionId: string) => void }) => (
        <div>
            <p>Q{question.position} {question.prompt} in {sectionName}</p>
            <button onClick={() => onUpdated({ ...question, prompt: 'Updated' })}>Update {question.id}</button>
            <button onClick={() => onDeleted(question.id)}>Remove {question.id}</button>
        </div>
    ),
}));

vi.mock('../TestTitleEditForm/TestTitleEditForm', () => ({
    default: ({ testId, title, onSave, onCancel }: { testId: string; title: string; onSave: (test: PracticeTest) => void; onCancel: () => void }) => (
        <div>
            <p>Editing {title}</p>
            <button onClick={() => onSave({ id: testId, title: 'New title' } as PracticeTest)}>Save title</button>
            <button onClick={onCancel}>Cancel title</button>
        </div>
    ),
}));

const createQuestion = (id: string, position: number): Question => ({
    id,
    position,
    domain: 'algebra',
    difficulty: 'easy',
    passage: null,
    prompt: 'Prompt',
    answerChoices: [],
});

const test: FullPracticeTest = {
    id: 'test-1',
    title: 'Test 1',
    type: 'standard',
    domain: null,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    sections: [
        {
            id: 'section-1',
            name: 'reading_writing',
            directions: null,
            modules: [
                { id: 'module-1', position: 1, variant: null, questions: [] },
            ],
        },
        {
            id: 'section-2',
            name: 'math',
            directions: null,
            modules: [
                { id: 'module-2', position: 1, variant: null, questions: [createQuestion('question-1', 1), createQuestion('question-2', 2), createQuestion('question-3', 3)] },
                { id: 'module-3', position: 2, variant: 'hard', questions: [createQuestion('question-4', 1)] },
            ],
        },
    ],
};

const renderPage = (path = '/practice-tests/test-1/review') => {
    const { container } = render(
        <MemoryRouter initialEntries={[path]}>
            <Routes>
                <Route path="/practice-tests/:testId/review" element={<ReviewQuestions />} />
                <Route path="/review" element={<ReviewQuestions />} />
            </Routes>
        </MemoryRouter>,
    );

    return { container };
};

const renderLoadedPage = async () => {
    renderPage();

    await screen.findByText('Test 1');
};

const getModal = () => within(screen.getByRole('heading', { name: 'Delete practice test?' }).parentElement as HTMLElement);

const confirmDeleteTest = () => {
    fireEvent.click(screen.getByRole('button', { name: 'Delete test' }));
    fireEvent.click(getModal().getByRole('button', { name: 'Delete' }));
};

describe('ReviewQuestions', () => {
    beforeEach(() => {
        navigate.mockReset();
        vi.mocked(practiceTestService.getOne).mockReset().mockResolvedValue(test);
        vi.mocked(practiceTestService.remove).mockReset().mockResolvedValue();
    });

    afterEach(() => {
        cleanup();
    });

    it('shows placeholder while loading', () => {
        vi.mocked(practiceTestService.getOne).mockReturnValue(new Promise(() => {}));

        const { container } = renderPage();

        expect(container.querySelector('.animate-pulse')).toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'Add question' })).not.toBeInTheDocument();
    });

    it('keeps loading without test id', () => {
        const { container } = renderPage('/review');

        expect(practiceTestService.getOne).not.toHaveBeenCalled();
        expect(container.querySelector('.animate-pulse')).toBeInTheDocument();
    });

    it('shows error when loading fails', async () => {
        vi.mocked(practiceTestService.getOne).mockRejectedValue(new Error('Load failed'));

        renderPage();

        expect(await screen.findByRole('heading', { name: 'We couldn\'t load the test' })).toBeInTheDocument();
        expect(screen.getByText('Error loading the practice test. Try again later')).toBeInTheDocument();
    });

    it('shows title and link to add question', async () => {
        await renderLoadedPage();

        expect(practiceTestService.getOne).toHaveBeenCalledWith('test-1');
        expect(screen.getByRole('link', { name: 'Add question' })).toHaveAttribute('href', '/practice-tests/test-1/questions/add');
    });

    it('groups questions by section and module', async () => {
        await renderLoadedPage();

        expect(screen.getByRole('heading', { name: 'Reading and Writing' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Math' })).toBeInTheDocument();
        expect(screen.getAllByRole('heading', { name: 'Module 1' })).toHaveLength(2);
        expect(screen.getByRole('heading', { name: 'Module 2 (Hard)' })).toBeInTheDocument();
        expect(screen.getByText('No questions added yet.')).toBeInTheDocument();
        expect(screen.getAllByText('Q1 Prompt in math')).toHaveLength(2);
        expect(screen.getByText('Q3 Prompt in math')).toBeInTheDocument();
    });

    it('shows updated question', async () => {
        await renderLoadedPage();

        fireEvent.click(screen.getByRole('button', { name: 'Update question-2' }));

        expect(screen.getByText('Q2 Updated in math')).toBeInTheDocument();
        expect(screen.getAllByText('Q1 Prompt in math')).toHaveLength(2);
    });

    it('moves later questions up after delete', async () => {
        await renderLoadedPage();

        fireEvent.click(screen.getByRole('button', { name: 'Remove question-2' }));

        expect(screen.queryByRole('button', { name: 'Update question-2' })).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Update question-1' })).toBeInTheDocument();
        expect(screen.getAllByText('Q1 Prompt in math')).toHaveLength(2);
        expect(screen.getByText('Q2 Prompt in math')).toBeInTheDocument();
        expect(screen.queryByText('Q3 Prompt in math')).not.toBeInTheDocument();
    });

    it('opens title form', async () => {
        await renderLoadedPage();

        fireEvent.click(screen.getByRole('button', { name: 'Edit test title' }));

        expect(screen.getByText('Editing Test 1')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Edit test title' })).not.toBeInTheDocument();
    });

    it('shows saved title', async () => {
        await renderLoadedPage();

        fireEvent.click(screen.getByRole('button', { name: 'Edit test title' }));
        fireEvent.click(screen.getByRole('button', { name: 'Save title' }));

        expect(screen.getByText('New title')).toBeInTheDocument();
        expect(screen.queryByText('Editing Test 1')).not.toBeInTheDocument();
    });

    it('keeps title on cancel', async () => {
        await renderLoadedPage();

        fireEvent.click(screen.getByRole('button', { name: 'Edit test title' }));
        fireEvent.click(screen.getByRole('button', { name: 'Cancel title' }));

        expect(screen.getByText('Test 1')).toBeInTheDocument();
        expect(screen.queryByText('Editing Test 1')).not.toBeInTheDocument();
    });

    it('asks to confirm before deleting test', async () => {
        await renderLoadedPage();

        fireEvent.click(screen.getByRole('button', { name: 'Delete test' }));

        expect(getModal().getByText('Delete "Test 1"? This also removes all of its questions and any student results for it.')).toBeInTheDocument();
        expect(practiceTestService.remove).not.toHaveBeenCalled();
    });

    it('closes confirmation on cancel', async () => {
        await renderLoadedPage();

        fireEvent.click(screen.getByRole('button', { name: 'Delete test' }));
        fireEvent.click(getModal().getByRole('button', { name: 'Cancel' }));

        expect(screen.queryByRole('heading', { name: 'Delete practice test?' })).not.toBeInTheDocument();
        expect(practiceTestService.remove).not.toHaveBeenCalled();
    });

    it('deletes test and returns to list', async () => {
        await renderLoadedPage();

        confirmDeleteTest();

        await waitFor(() => {
            expect(navigate).toHaveBeenCalledWith('/practice-tests');
        });
        expect(practiceTestService.remove).toHaveBeenCalledWith('test-1');
    });

    it('disables delete while deleting', async () => {
        vi.mocked(practiceTestService.remove).mockReturnValue(new Promise(() => {}));
        await renderLoadedPage();

        confirmDeleteTest();

        expect(screen.getByRole('button', { name: 'Delete test' })).toBeDisabled();
    });

    it('shows error above questions when delete fails', async () => {
        vi.mocked(practiceTestService.remove).mockRejectedValue(new Error('Delete failed'));
        await renderLoadedPage();

        confirmDeleteTest();

        expect(await screen.findByText('Delete failed')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Delete test' })).toBeEnabled();
        expect(screen.queryByRole('heading', { name: 'We couldn\'t load the test' })).not.toBeInTheDocument();
        expect(navigate).not.toHaveBeenCalled();
    });

    it('shows fallback error for unknown failure', async () => {
        vi.mocked(practiceTestService.remove).mockRejectedValue('Delete failed');
        await renderLoadedPage();

        confirmDeleteTest();

        expect(await screen.findByText('Something went wrong.')).toBeInTheDocument();
    });
});