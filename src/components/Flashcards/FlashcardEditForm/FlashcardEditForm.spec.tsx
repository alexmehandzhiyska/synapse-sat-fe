import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import flashcardService from '../../../services/flashcardService';
import type { Flashcard } from '../../../types/flashcard';
import FlashcardEditForm from './FlashcardEditForm';

vi.mock('../../../services/flashcardService', () => ({
    default: { update: vi.fn() },
}));

const flashcard: Flashcard = {
    id: 'flashcard-1',
    questionId: 'question-1',
    word: 'Word',
    definition: 'Definition',
    context: 'Context',
    intervalDays: 1,
    dueAt: '2026-01-01T00:00:00Z',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
};

const updatedFlashcard: Flashcard = { ...flashcard, definition: 'New definition' };

const renderForm = () => {
    const onSave = vi.fn();
    const onCancel = vi.fn();

    render(<FlashcardEditForm flashcard={flashcard} onSave={onSave} onCancel={onCancel} />);

    return { onSave, onCancel };
};

const changeDefinition = (value: string) => {
    fireEvent.change(screen.getByLabelText('Definition'), { target: { value } });
};

const save = () => {
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
};

describe('FlashcardEditForm', () => {
    beforeEach(() => {
        vi.mocked(flashcardService.update).mockReset().mockResolvedValue(updatedFlashcard);
    });

    afterEach(() => {
        cleanup();
    });

    it('prefills definition', () => {
        renderForm();

        expect(screen.getByLabelText('Definition')).toHaveValue('Definition');
    });

    it('disables save for blank definition', () => {
        renderForm();

        changeDefinition('   ');

        expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();
    });

    it('saves edited definition', async () => {
        const { onSave } = renderForm();

        changeDefinition('New definition');

        save();

        await waitFor(() => {
            expect(onSave).toHaveBeenCalledWith(updatedFlashcard);
        });
        expect(flashcardService.update).toHaveBeenCalledWith('flashcard-1', 'New definition');
    });

    it('shows saving state while saving', () => {
        vi.mocked(flashcardService.update).mockReturnValue(new Promise(() => {}));
        renderForm();

        save();

        expect(screen.getByRole('button', { name: 'Saving...' })).toBeDisabled();
    });

    it('shows error when save fails', async () => {
        vi.mocked(flashcardService.update).mockRejectedValue(new Error('Save failed'));
        const { onSave } = renderForm();

        save();

        expect(await screen.findByText('Save failed')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled();
        expect(onSave).not.toHaveBeenCalled();
    });

    it('shows fallback error for unknown failure', async () => {
        vi.mocked(flashcardService.update).mockRejectedValue('Save failed');
        renderForm();

        save();

        expect(await screen.findByText('Something went wrong.')).toBeInTheDocument();
    });

    it('cancels editing', () => {
        const { onCancel } = renderForm();

        fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

        expect(onCancel).toHaveBeenCalled();
        expect(flashcardService.update).not.toHaveBeenCalled();
    });
});