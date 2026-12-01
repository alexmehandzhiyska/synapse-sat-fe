import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import flashcardService from '../../../services/flashcardService';
import type { Flashcard } from '../../../types/flashcard';
import FlashcardReview from './FlashcardReview';

vi.mock('../../../services/flashcardService', () => ({
    default: { review: vi.fn() },
}));

vi.mock('../FlashcardCard/FlashcardCard', () => ({
    default: ({ flashcard, isFlipped, onFlip }: { flashcard: Flashcard; isFlipped: boolean; onFlip: () => void }) => (
        <button onClick={onFlip}>{flashcard.word} {isFlipped ? 'back' : 'front'}</button>
    ),
}));

const createFlashcard = (id: string, word: string, dueAt: string): Flashcard => ({
    id,
    questionId: null,
    word,
    definition: 'Definition',
    context: null,
    intervalDays: 1,
    dueAt,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
});

const newerDueFlashcard = createFlashcard('flashcard-1', 'Word 1', '2020-02-01T00:00:00Z');
const olderDueFlashcard = createFlashcard('flashcard-2', 'Word 2', '2020-01-01T00:00:00Z');
const laterFlashcard = createFlashcard('flashcard-3', 'Word 3', '2099-01-01T00:00:00Z');
const lastFlashcard = createFlashcard('flashcard-4', 'Word 4', '2099-06-01T00:00:00Z');

const reviewedFlashcard = { ...olderDueFlashcard, dueAt: '2099-01-02T00:00:00Z' };

const renderReview = (flashcards = [newerDueFlashcard, olderDueFlashcard, laterFlashcard]) => {
    const onReviewed = vi.fn();

    render(<FlashcardReview flashcards={flashcards} onReviewed={onReviewed} />);

    return { onReviewed };
};

const flip = () => {
    fireEvent.click(screen.getByRole('button', { name: 'Word 2 front' }));
};

describe('FlashcardReview', () => {
    beforeEach(() => {
        vi.mocked(flashcardService.review).mockReset().mockResolvedValue(reviewedFlashcard);
    });

    afterEach(() => {
        cleanup();
    });

    it('shows oldest due card first', () => {
        renderReview();

        expect(screen.getByRole('button', { name: 'Word 2 front' })).toBeInTheDocument();
    });

    it('counts only due cards', () => {
        renderReview();

        expect(screen.getByText('2 cards left')).toBeInTheDocument();
    });

    it('counts single card left', () => {
        renderReview([olderDueFlashcard, laterFlashcard]);

        expect(screen.getByText('1 card left')).toBeInTheDocument();
    });

    it('shows rating buttons after flip', () => {
        renderReview();

        expect(screen.queryByRole('button', { name: 'Knew it' })).not.toBeInTheDocument();

        flip();

        expect(screen.getByRole('button', { name: 'Word 2 back' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Forgot' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Knew it' })).toBeInTheDocument();
    });

    it('flips card back on second click', () => {
        renderReview();

        flip();
        fireEvent.click(screen.getByRole('button', { name: 'Word 2 back' }));

        expect(screen.getByRole('button', { name: 'Word 2 front' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Knew it' })).not.toBeInTheDocument();
    });

    it('reviews card as known', async () => {
        const { onReviewed } = renderReview();

        flip();
        fireEvent.click(screen.getByRole('button', { name: 'Knew it' }));

        await waitFor(() => {
            expect(onReviewed).toHaveBeenCalledWith(reviewedFlashcard);
        });
        expect(flashcardService.review).toHaveBeenCalledWith('flashcard-2', 'knew_it');
        expect(screen.getByRole('button', { name: 'Word 2 front' })).toBeInTheDocument();
    });

    it('reviews card as forgotten', async () => {
        const { onReviewed } = renderReview();

        flip();
        fireEvent.click(screen.getByRole('button', { name: 'Forgot' }));

        await waitFor(() => {
            expect(onReviewed).toHaveBeenCalledWith(reviewedFlashcard);
        });
        expect(flashcardService.review).toHaveBeenCalledWith('flashcard-2', 'forgot');
    });

    it('disables rating while saving', () => {
        vi.mocked(flashcardService.review).mockReturnValue(new Promise(() => {}));
        renderReview();

        flip();
        fireEvent.click(screen.getByRole('button', { name: 'Knew it' }));

        expect(screen.getByRole('button', { name: 'Knew it' })).toBeDisabled();
        expect(screen.getByRole('button', { name: 'Forgot' })).toBeDisabled();
    });

    it('shows error when review fails', async () => {
        vi.mocked(flashcardService.review).mockRejectedValue(new Error('Review failed'));
        const { onReviewed } = renderReview();

        flip();
        fireEvent.click(screen.getByRole('button', { name: 'Knew it' }));

        expect(await screen.findByText('Review failed')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Knew it' })).toBeEnabled();
        expect(onReviewed).not.toHaveBeenCalled();
    });

    it('shows fallback error for unknown failure', async () => {
        vi.mocked(flashcardService.review).mockRejectedValue('Review failed');
        renderReview();

        flip();
        fireEvent.click(screen.getByRole('button', { name: 'Knew it' }));

        expect(await screen.findByText('Something went wrong.')).toBeInTheDocument();
    });

    it('shows next due date when nothing is due', () => {
        renderReview([lastFlashcard, laterFlashcard]);

        expect(screen.getByRole('heading', { name: 'All caught up' })).toBeInTheDocument();
        expect(screen.getByText(`Your next card is due on ${new Date('2099-01-01T00:00:00Z').toLocaleDateString()}.`)).toBeInTheDocument();
    });
});