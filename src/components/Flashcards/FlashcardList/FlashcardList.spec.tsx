import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import flashcardService from '../../../services/flashcardService';
import type { Flashcard } from '../../../types/flashcard';
import FlashcardList from './FlashcardList';

vi.mock('../../../services/flashcardService', () => ({
    default: { remove: vi.fn() },
}));

vi.mock('../FlashcardEditForm/FlashcardEditForm', () => ({
    default: ({ flashcard, onSave, onCancel }: { flashcard: Flashcard; onSave: (flashcard: Flashcard) => void; onCancel: () => void }) => (
        <div>
            <p>Editing {flashcard.id}</p>
            <button onClick={() => onSave({ ...flashcard, definition: 'New definition' })}>Save definition</button>
            <button onClick={onCancel}>Cancel editing</button>
        </div>
    ),
}));

const createFlashcard = (id: string, word: string, dueAt: string, context: string | null): Flashcard => ({
    id,
    questionId: null,
    word,
    definition: `Definition ${word}`,
    context,
    intervalDays: 1,
    dueAt,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
});

const dueFlashcard = createFlashcard('flashcard-1', 'Word 1', '2020-01-01T00:00:00Z', 'Context');
const laterFlashcard = createFlashcard('flashcard-2', 'Word 2', '2099-01-01T00:00:00Z', null);

const renderList = () => {
    const onUpdated = vi.fn();
    const onDeleted = vi.fn();

    render(<FlashcardList flashcards={[dueFlashcard, laterFlashcard]} onUpdated={onUpdated} onDeleted={onDeleted} />);

    return { onUpdated, onDeleted };
};

const getCard = (word: string) => within(screen.getByRole('heading', { name: word }).parentElement!.parentElement as HTMLElement);
const getModal = () => within(screen.getByRole('heading', { name: 'Delete flashcard?' }).parentElement as HTMLElement);

const openDeleteConfirm = (word: string) => {
    fireEvent.click(getCard(word).getByRole('button', { name: 'Delete' }));
};

const confirmDelete = (word: string) => {
    openDeleteConfirm(word);
    fireEvent.click(getModal().getByRole('button', { name: 'Delete' }));
};

describe('FlashcardList', () => {
    beforeEach(() => {
        vi.mocked(flashcardService.remove).mockReset().mockResolvedValue();
    });

    afterEach(() => {
        cleanup();
    });

    it('lists flashcards with definition', () => {
        renderList();

        expect(getCard('Word 1').getByText('Definition Word 1')).toBeInTheDocument();
        expect(getCard('Word 2').getByText('Definition Word 2')).toBeInTheDocument();
    });

    it('shows context only when flashcard has one', () => {
        renderList();

        expect(getCard('Word 1').getByText('"Context"')).toBeInTheDocument();
        expect(screen.getAllByText('"Context"')).toHaveLength(1);
    });

    it('shows when each card is due', () => {
        renderList();

        expect(getCard('Word 1').getByText('Due now')).toBeInTheDocument();
        expect(getCard('Word 2').getByText(`Next review: ${new Date('2099-01-01T00:00:00Z').toLocaleDateString()}`)).toBeInTheDocument();
    });

    it('opens edit form for one card', () => {
        renderList();

        fireEvent.click(getCard('Word 1').getByRole('button', { name: 'Edit' }));

        expect(screen.getByText('Editing flashcard-1')).toBeInTheDocument();
        expect(screen.queryByText('Definition Word 1')).not.toBeInTheDocument();
        expect(getCard('Word 1').queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
        expect(getCard('Word 2').getByRole('button', { name: 'Edit' })).toBeInTheDocument();
    });

    it('passes saved card up and closes form', () => {
        const { onUpdated } = renderList();

        fireEvent.click(getCard('Word 1').getByRole('button', { name: 'Edit' }));
        fireEvent.click(screen.getByRole('button', { name: 'Save definition' }));

        expect(onUpdated).toHaveBeenCalledWith({ ...dueFlashcard, definition: 'New definition' });
        expect(screen.queryByText('Editing flashcard-1')).not.toBeInTheDocument();
    });

    it('closes form on cancel', () => {
        const { onUpdated } = renderList();

        fireEvent.click(getCard('Word 1').getByRole('button', { name: 'Edit' }));
        fireEvent.click(screen.getByRole('button', { name: 'Cancel editing' }));

        expect(onUpdated).not.toHaveBeenCalled();
        expect(screen.getByText('Definition Word 1')).toBeInTheDocument();
    });

    it('asks to confirm before deleting', () => {
        renderList();

        openDeleteConfirm('Word 1');

        expect(getModal().getByText('Delete the flashcard for "Word 1"?')).toBeInTheDocument();
        expect(flashcardService.remove).not.toHaveBeenCalled();
    });

    it('closes confirmation on cancel', () => {
        const { onDeleted } = renderList();

        openDeleteConfirm('Word 1');
        fireEvent.click(getModal().getByRole('button', { name: 'Cancel' }));

        expect(screen.queryByRole('heading', { name: 'Delete flashcard?' })).not.toBeInTheDocument();
        expect(flashcardService.remove).not.toHaveBeenCalled();
        expect(onDeleted).not.toHaveBeenCalled();
    });

    it('deletes card after confirming', async () => {
        const { onDeleted } = renderList();

        confirmDelete('Word 1');

        await waitFor(() => {
            expect(onDeleted).toHaveBeenCalledWith('flashcard-1');
        });
        expect(flashcardService.remove).toHaveBeenCalledWith('flashcard-1');
        expect(screen.queryByRole('heading', { name: 'Delete flashcard?' })).not.toBeInTheDocument();
    });

    it('shows error when delete fails', async () => {
        vi.mocked(flashcardService.remove).mockRejectedValue(new Error('Delete failed'));
        const { onDeleted } = renderList();

        confirmDelete('Word 1');

        expect(await screen.findByText('Delete failed')).toBeInTheDocument();
        expect(onDeleted).not.toHaveBeenCalled();
    });

    it('shows fallback error for unknown failure', async () => {
        vi.mocked(flashcardService.remove).mockRejectedValue('Delete failed');
        renderList();

        confirmDelete('Word 1');

        expect(await screen.findByText('Something went wrong.')).toBeInTheDocument();
    });
});