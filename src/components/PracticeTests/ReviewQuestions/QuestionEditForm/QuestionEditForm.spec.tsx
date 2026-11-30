import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import practiceTestService from '../../../../services/practiceTestService';
import type { Question, SectionName } from '../../../../types/practiceTest';
import QuestionEditForm from './QuestionEditForm';

vi.mock('../../../../services/practiceTestService', () => ({
    default: { updateQuestion: vi.fn() },
}));

const question: Question = {
    id: 'question-1',
    position: 1,
    domain: 'craft_and_structure',
    difficulty: 'medium',
    passage: 'Passage',
    prompt: 'Prompt',
    answerChoices: [
        { id: 'choice-a', label: 'A', content: 'A', isCorrect: false },
        { id: 'choice-b', label: 'B', content: 'B', isCorrect: true },
        { id: 'choice-c', label: 'C', content: 'C', isCorrect: false },
        { id: 'choice-d', label: 'D', content: 'D', isCorrect: false },
    ],
};

const mathQuestion: Question = { ...question, domain: 'algebra', passage: null };

const updatedQuestion: Question = { ...question, prompt: 'Updated prompt' };

const renderForm = (formQuestion = question, sectionName: SectionName = 'reading_writing') => {
    const onSave = vi.fn();
    const onCancel = vi.fn();

    render(<QuestionEditForm question={formQuestion} sectionName={sectionName} onSave={onSave} onCancel={onCancel} />);

    return { onSave, onCancel };
};

const getOptionLabels = (select: HTMLElement) => Array.from((select as HTMLSelectElement).options).map((option) => option.textContent);
const getChoiceInputs = () => screen.getAllByRole('textbox').slice(-4);

const changeField = (label: string, value: string) => {
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
};

const save = () => {
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
};

describe('QuestionEditForm', () => {
    beforeEach(() => {
        vi.mocked(practiceTestService.updateQuestion).mockReset().mockResolvedValue(updatedQuestion);
    });

    afterEach(() => {
        cleanup();
    });

    it('prefills fields with question', () => {
        renderForm();

        expect(screen.getByLabelText('Domain')).toHaveValue('craft_and_structure');
        expect(screen.getByLabelText('Difficulty')).toHaveValue('medium');
        expect(screen.getByLabelText('Passage')).toHaveValue('Passage');
        expect(screen.getByLabelText('Prompt')).toHaveValue('Prompt');
        expect(getChoiceInputs().map((input) => (input as HTMLInputElement).value)).toEqual(['A', 'B', 'C', 'D']);
        expect(screen.getAllByRole('radio')[1]).toBeChecked();
    });

    it('lists reading and writing domains', () => {
        renderForm();

        expect(getOptionLabels(screen.getByLabelText('Domain'))).toEqual([
            'Information and Ideas',
            'Craft and Structure',
            'Expression of Ideas',
            'Standard English Conventions',
        ]);
    });

    it('lists math domains without passage for math question', () => {
        renderForm(mathQuestion, 'math');

        expect(getOptionLabels(screen.getByLabelText('Domain'))).toEqual([
            'Algebra',
            'Advanced Math',
            'Problem Solving and Data Analysis',
            'Geometry and Trigonometry',
        ]);
        expect(screen.queryByLabelText('Passage')).not.toBeInTheDocument();
    });

    it('lists difficulties', () => {
        renderForm();

        expect(getOptionLabels(screen.getByLabelText('Difficulty'))).toEqual(['Easy', 'Medium', 'Hard']);
    });

    it('shows required errors for empty fields', async () => {
        renderForm();

        changeField('Passage', '');
        changeField('Prompt', '');
        
        fireEvent.change(getChoiceInputs()[0], { target: { value: '' } });

        save();

        expect(await screen.findByText('Passage is required')).toBeInTheDocument();
        expect(screen.getByText('Prompt is required')).toBeInTheDocument();
        expect(practiceTestService.updateQuestion).not.toHaveBeenCalled();
    });

    it('updates question with edited fields', async () => {
        renderForm();

        changeField('Domain', 'expression_of_ideas');
        changeField('Difficulty', 'hard');
        changeField('Passage', 'Updated passage');
        changeField('Prompt', 'Updated prompt');

        fireEvent.change(getChoiceInputs()[2], { target: { value: 'Updated C' } });
        fireEvent.click(screen.getAllByRole('radio')[3]);

        save();

        await waitFor(() => {
            expect(practiceTestService.updateQuestion).toHaveBeenCalledWith('question-1', {
                domain: 'expression_of_ideas',
                difficulty: 'hard',
                passage: 'Updated passage',
                prompt: 'Updated prompt',
                answerChoices: [
                    { id: 'choice-a', content: 'A', isCorrect: false },
                    { id: 'choice-b', content: 'B', isCorrect: false },
                    { id: 'choice-c', content: 'Updated C', isCorrect: false },
                    { id: 'choice-d', content: 'D', isCorrect: true },
                ],
            });
        });
    });

    it('updates math question without passage', async () => {
        renderForm(mathQuestion, 'math');

        save();

        await waitFor(() => {
            expect(practiceTestService.updateQuestion).toHaveBeenCalledWith('question-1', expect.objectContaining({ domain: 'algebra', passage: undefined }));
        });
    });

    it('calls onSave with updated question', async () => {
        const { onSave } = renderForm();

        save();

        await waitFor(() => {
            expect(onSave).toHaveBeenCalledWith(updatedQuestion);
        });
    });

    it('shows saving state while submitting', async () => {
        vi.mocked(practiceTestService.updateQuestion).mockReturnValue(new Promise(() => {}));
        renderForm();

        save();

        expect(await screen.findByRole('button', { name: 'Saving...' })).toBeDisabled();
    });

    it('shows error when saving fails', async () => {
        vi.mocked(practiceTestService.updateQuestion).mockRejectedValue(new Error('Could not update question'));
        const { onSave } = renderForm();

        save();

        expect(await screen.findByText('Could not update question')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled();
        expect(onSave).not.toHaveBeenCalled();
    });

    it('shows fallback error for non-error rejection', async () => {
        vi.mocked(practiceTestService.updateQuestion).mockRejectedValue('error');
        renderForm();

        save();

        expect(await screen.findByText('Something went wrong.')).toBeInTheDocument();
    });

    it('calls onCancel on cancel', () => {
        const { onCancel } = renderForm();

        fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

        expect(onCancel).toHaveBeenCalledTimes(1);
        expect(practiceTestService.updateQuestion).not.toHaveBeenCalled();
    });
});