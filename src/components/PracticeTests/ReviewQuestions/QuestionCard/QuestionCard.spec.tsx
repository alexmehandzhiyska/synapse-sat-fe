import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import practiceTestService from '../../../../services/practiceTestService';
import type { Question, SectionName } from '../../../../types/practiceTest';
import QuestionCard from './QuestionCard';

vi.mock('../../../../services/practiceTestService', () => ({
    default: { deleteQuestion: vi.fn() },
}));

vi.mock('../QuestionEditForm/QuestionEditForm', () => ({
    default: ({ question, sectionName, onSave, onCancel }: { question: Question; sectionName: SectionName; onSave: (question: Question) => void; onCancel: () => void }) => (
        <div>
            <p>Editing {question.id} in {sectionName}</p>
            <button onClick={() => onSave({ ...question, prompt: 'Updated prompt' })}>Save</button>
            <button onClick={onCancel}>Cancel editing</button>
        </div>
    ),
}));

const question: Question = {
    id: 'question-1',
    position: 1,
    domain: 'craft_and_structure',
    difficulty: 'medium',
    passage: 'Passage',
    prompt: 'Prompt',
    answerChoices: [
        { id: 'choice-a', label: 'A', content: 'Choice A', isCorrect: false },
        { id: 'choice-b', label: 'B', content: 'Choice B', isCorrect: true },
    ],
};

const renderCard = (cardQuestion = question) => {
    const onUpdated = vi.fn();
    const onDeleted = vi.fn();

    render(<QuestionCard question={cardQuestion} sectionName="reading_writing" onUpdated={onUpdated} onDeleted={onDeleted} />);

    return { onUpdated, onDeleted };
};

const openDeleteConfirm = () => {
    fireEvent.click(screen.getByRole('button', { name: 'Delete question' }));
};

const confirmDelete = () => {
    openDeleteConfirm();
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
};

describe('QuestionCard', () => {
    beforeEach(() => {
        vi.mocked(practiceTestService.deleteQuestion).mockReset().mockResolvedValue(undefined);
    });

    afterEach(() => {
        cleanup();
    });

    it('shows question details', () => {
        renderCard();

        expect(screen.getByText('Q1')).toBeInTheDocument();
        expect(screen.getByText('Craft and Structure')).toBeInTheDocument();
        expect(screen.getByText('medium')).toBeInTheDocument();
        expect(screen.getByText('Passage')).toBeInTheDocument();
        expect(screen.getByText('Prompt')).toBeInTheDocument();
        expect(screen.getByText('Choice A')).toBeInTheDocument();
        expect(screen.getByText('Choice B')).toBeInTheDocument();
    });

    it('hides passage when question has none', () => {
        renderCard({ ...question, passage: null });

        expect(screen.queryByText('Passage')).not.toBeInTheDocument();
    });

    it('highlights correct choice', () => {
        renderCard();

        expect(screen.getByText('Choice B').parentElement).toHaveClass('border-emerald-400');
        expect(screen.getByText('Choice A').parentElement).not.toHaveClass('border-emerald-400');
    });

    it('opens edit form', () => {
        renderCard();

        fireEvent.click(screen.getByRole('button', { name: 'Edit question' }));

        expect(screen.getByText('Editing question-1 in reading_writing')).toBeInTheDocument();
        expect(screen.queryByText('Prompt')).not.toBeInTheDocument();
    });

    it('passes saved question up and closes form', () => {
        const { onUpdated } = renderCard();

        fireEvent.click(screen.getByRole('button', { name: 'Edit question' }));
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));

        expect(onUpdated).toHaveBeenCalledWith({ ...question, prompt: 'Updated prompt' });
        expect(screen.queryByText('Editing question-1 in reading_writing')).not.toBeInTheDocument();
    });

    it('closes form on cancel', () => {
        const { onUpdated } = renderCard();

        fireEvent.click(screen.getByRole('button', { name: 'Edit question' }));
        fireEvent.click(screen.getByRole('button', { name: 'Cancel editing' }));

        expect(onUpdated).not.toHaveBeenCalled();
        expect(screen.getByText('Prompt')).toBeInTheDocument();
    });

    it('asks to confirm before deleting', () => {
        renderCard();

        openDeleteConfirm();

        expect(screen.getByText('Delete Q1? This can\'t be undone.')).toBeInTheDocument();
        expect(practiceTestService.deleteQuestion).not.toHaveBeenCalled();
    });

    it('keeps question when delete is cancelled', () => {
        const { onDeleted } = renderCard();

        openDeleteConfirm();
        fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

        expect(screen.queryByText('Delete Q1? This can\'t be undone.')).not.toBeInTheDocument();
        expect(practiceTestService.deleteQuestion).not.toHaveBeenCalled();
        expect(onDeleted).not.toHaveBeenCalled();
    });

    it('deletes question after confirming', async () => {
        const { onDeleted } = renderCard();

        confirmDelete();

        expect(practiceTestService.deleteQuestion).toHaveBeenCalledWith('question-1');
        await waitFor(() => {
            expect(onDeleted).toHaveBeenCalledWith('question-1');
        });
        expect(screen.queryByText('Delete Q1? This can\'t be undone.')).not.toBeInTheDocument();
    });

    it('disables delete button while deleting', () => {
        vi.mocked(practiceTestService.deleteQuestion).mockReturnValue(new Promise(() => {}));
        renderCard();

        confirmDelete();

        expect(screen.getByRole('button', { name: 'Delete question' })).toBeDisabled();
    });

    it('shows error when delete fails', async () => {
        vi.mocked(practiceTestService.deleteQuestion).mockRejectedValue(new Error('Delete failed'));
        const { onDeleted } = renderCard();

        confirmDelete();

        expect(await screen.findByText('Delete failed')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Delete question' })).toBeEnabled();
        expect(onDeleted).not.toHaveBeenCalled();
    });

    it('shows fallback error for unknown failure', async () => {
        vi.mocked(practiceTestService.deleteQuestion).mockRejectedValue('Delete failed');
        renderCard();

        confirmDelete();

        expect(await screen.findByText('Something went wrong.')).toBeInTheDocument();
    });
});