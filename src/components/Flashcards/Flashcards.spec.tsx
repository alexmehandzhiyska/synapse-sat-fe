import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import flashcardService from '../../services/flashcardService';
import type { Flashcard } from '../../types/flashcard';
import Flashcards from './Flashcards';

vi.mock('../../services/flashcardService', () => ({
    default: { getAll: vi.fn() },
}));

vi.mock('./FlashcardReview/FlashcardReview', () => ({
    default: ({ flashcards, onReviewed }: { flashcards: Flashcard[]; onReviewed: (flashcard: Flashcard) => void }) => (
        <div>
            <p>Reviewing {flashcards.map((flashcard) => flashcard.definition).join(', ')}</p>
            <button onClick={() => onReviewed({ ...flashcards[0], definition: 'Reviewed' })}>Review first</button>
        </div>
    ),
}));

vi.mock('./FlashcardList/FlashcardList', () => ({
    default: ({ flashcards, onUpdated, onDeleted }: { flashcards: Flashcard[]; onUpdated: (flashcard: Flashcard) => void; onDeleted: (flashcardId: string) => void }) => (
        <div>
            <p>Listing {flashcards.map((flashcard) => flashcard.definition).join(', ')}</p>
            <button onClick={() => onUpdated({ ...flashcards[0], definition: 'Updated' })}>Update first</button>
            <button onClick={() => onDeleted(flashcards[0].id)}>Delete first</button>
        </div>
    ),
}));

const createFlashcard = (id: string, definition: string, dueAt: string): Flashcard => ({
    id,
    questionId: null,
    word: 'Word',
    definition,
    context: null,
    intervalDays: 1,
    dueAt,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
});

const flashcards = [
    createFlashcard('flashcard-1', 'Definition 1', '2020-01-01T00:00:00Z'),
    createFlashcard('flashcard-2', 'Definition 2', '2099-01-01T00:00:00Z'),
];

const renderLoadedPage = async () => {
    render(<Flashcards />);

    await screen.findByRole('button', { name: 'Review (1 due)' });
};

const openAllCards = () => {
    fireEvent.click(screen.getByRole('button', { name: 'All cards (2)' }));
};

describe('Flashcards', () => {
    beforeEach(() => {
        vi.mocked(flashcardService.getAll).mockReset().mockResolvedValue(flashcards);
    });

    afterEach(() => {
        cleanup();
    });

    it('shows placeholder while loading', () => {
        vi.mocked(flashcardService.getAll).mockReturnValue(new Promise(() => {}));

        const { container } = render(<Flashcards />);

        expect(screen.getByRole('heading', { name: 'My Flashcards' })).toBeInTheDocument();
        expect(container.querySelector('.animate-pulse')).toBeInTheDocument();
    });

    it('shows error when loading fails', async () => {
        vi.mocked(flashcardService.getAll).mockRejectedValue(new Error('Load failed'));

        render(<Flashcards />);

        expect(await screen.findByRole('heading', { name: 'We couldn\'t load your flashcards' })).toBeInTheDocument();
        expect(screen.getByText('Error loading your flashcards. Try again later')).toBeInTheDocument();
    });

    it('shows empty state without flashcards', async () => {
        vi.mocked(flashcardService.getAll).mockResolvedValue([]);

        render(<Flashcards />);

        expect(await screen.findByRole('heading', { name: 'You have no flashcards yet' })).toBeInTheDocument();
        expect(screen.getByText('Double-click a word in a question to save it as a flashcard.')).toBeInTheDocument();
    });

    it('opens on review tab with due count', async () => {
        await renderLoadedPage();

        expect(screen.getByRole('button', { name: 'Review (1 due)' })).toHaveClass('bg-[#13385A]');
        expect(screen.getByRole('button', { name: 'All cards (2)' })).not.toHaveClass('bg-[#13385A]');
        expect(screen.getByText('Reviewing Definition 1, Definition 2')).toBeInTheDocument();
    });

    it('switches between tabs', async () => {
        await renderLoadedPage();

        openAllCards();

        expect(screen.getByText('Listing Definition 1, Definition 2')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'All cards (2)' })).toHaveClass('bg-[#13385A]');
        expect(screen.queryByText('Reviewing Definition 1, Definition 2')).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Review (1 due)' }));

        expect(screen.getByText('Reviewing Definition 1, Definition 2')).toBeInTheDocument();
    });

    it('keeps reviewed card', async () => {
        await renderLoadedPage();

        fireEvent.click(screen.getByRole('button', { name: 'Review first' }));

        expect(screen.getByText('Reviewing Reviewed, Definition 2')).toBeInTheDocument();
    });

    it('keeps edited card', async () => {
        await renderLoadedPage();
        openAllCards();

        fireEvent.click(screen.getByRole('button', { name: 'Update first' }));

        expect(screen.getByText('Listing Updated, Definition 2')).toBeInTheDocument();
    });

    it('removes deleted card', async () => {
        await renderLoadedPage();
        openAllCards();

        fireEvent.click(screen.getByRole('button', { name: 'Delete first' }));

        expect(screen.getByText('Listing Definition 2')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'All cards (1)' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Review (0 due)' })).toBeInTheDocument();
    });
});