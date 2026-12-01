import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { Flashcard } from '../../../types/flashcard';
import FlashcardCard from './FlashcardCard';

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

const renderCard = (isFlipped = false, cardFlashcard = flashcard) => {
    const onFlip = vi.fn();

    render(<FlashcardCard flashcard={cardFlashcard} isFlipped={isFlipped} onFlip={onFlip} />);

    return { onFlip };
};

describe('FlashcardCard', () => {
    afterEach(() => {
        cleanup();
    });

    it('shows word on front', () => {
        renderCard();

        expect(screen.getByRole('heading', { name: 'Word' })).toBeInTheDocument();
        expect(screen.getByText('Click to see definition')).toBeInTheDocument();
    });

    it('shows definition and context on back', () => {
        renderCard();

        expect(screen.getByText('Definition')).toBeInTheDocument();
        expect(screen.getByText('"Context"')).toBeInTheDocument();
    });

    it('hides context when flashcard has none', () => {
        renderCard(false, { ...flashcard, context: null });

        expect(screen.queryByText('"Context"')).not.toBeInTheDocument();
    });

    it('offers definition when showing word', () => {
        renderCard();

        expect(screen.getByRole('button', { name: 'Show definition' }).firstChild).not.toHaveClass('rotate-y-180');
    });

    it('offers word when flipped', () => {
        renderCard(true);

        expect(screen.getByRole('button', { name: 'Show word' }).firstChild).toHaveClass('rotate-y-180');
    });

    it('flips on click', () => {
        const { onFlip } = renderCard();

        fireEvent.click(screen.getByRole('button', { name: 'Show definition' }));

        expect(onFlip).toHaveBeenCalled();
    });
});