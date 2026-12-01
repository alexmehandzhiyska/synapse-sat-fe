import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import flashcardService from '../../../services/flashcardService';
import type { Flashcard } from '../../../types/flashcard';
import AddFlashcardModal from './AddFlashcardModal';

vi.mock('../../../services/flashcardService', () => ({
    default: { getSuggestedDefinition: vi.fn(), create: vi.fn() },
}));

const renderModal = () => {
    const onClose = vi.fn();

    render(<AddFlashcardModal word="Word" context="Context" questionId="question-1" onClose={onClose} />);

    return { onClose };
};

const getDefinition = () => screen.getByLabelText('Definition');
const getSaveButton = () => screen.getByRole('button', { name: 'Save flashcard' });

const waitForLookup = async () => {
    await waitFor(() => {
        expect(getDefinition()).toBeEnabled();
    });
};

describe('AddFlashcardModal', () => {
    beforeEach(() => {
        vi.mocked(flashcardService.getSuggestedDefinition).mockReset().mockResolvedValue({ definition: 'Definition' });
        vi.mocked(flashcardService.create).mockReset().mockResolvedValue({} as Flashcard);
    });

    afterEach(() => {
        cleanup();
    });

    it('shows word and context', async () => {
        renderModal();

        expect(screen.getByText('Word')).toBeInTheDocument();
        expect(screen.getByText('"Context"')).toBeInTheDocument();
        await waitForLookup();
    });

    it('disables definition while looking it up', async () => {
        renderModal();

        expect(getDefinition()).toBeDisabled();
        expect(getDefinition()).toHaveAttribute('placeholder', 'Looking up definition…');
        expect(getSaveButton()).toBeDisabled();
        await waitForLookup();
    });

    it('prefills suggested definition', async () => {
        renderModal();

        await waitForLookup();

        expect(flashcardService.getSuggestedDefinition).toHaveBeenCalledWith('Word');
        expect(getDefinition()).toHaveValue('Definition');
        expect(getSaveButton()).toBeEnabled();
    });

    it('asks for own definition when none is found', async () => {
        vi.mocked(flashcardService.getSuggestedDefinition).mockResolvedValue({ definition: null });
        renderModal();

        await waitForLookup();

        expect(getDefinition()).toHaveValue('');
        expect(screen.getByText('No definition found — write your own.')).toBeInTheDocument();
    });

    it('asks for own definition when lookup fails', async () => {
        vi.mocked(flashcardService.getSuggestedDefinition).mockRejectedValue(new Error('Lookup failed'));
        renderModal();

        await waitForLookup();

        expect(getDefinition()).toHaveValue('');
        expect(screen.getByText('No definition found — write your own.')).toBeInTheDocument();
        expect(screen.queryByText('Lookup failed')).not.toBeInTheDocument();
    });

    it('disables save for blank definition', async () => {
        renderModal();

        await waitForLookup();
        fireEvent.change(getDefinition(), { target: { value: '   ' } });

        expect(getSaveButton()).toBeDisabled();
    });

    it('saves flashcard with edited definition', async () => {
        renderModal();

        await waitForLookup();
        fireEvent.change(getDefinition(), { target: { value: 'Own definition' } });
        fireEvent.click(getSaveButton());

        expect(await screen.findByText('Flashcard added')).toBeInTheDocument();
        expect(flashcardService.create).toHaveBeenCalledWith({ word: 'Word', definition: 'Own definition', context: 'Context', questionId: 'question-1' });
        expect(screen.queryByLabelText('Definition')).not.toBeInTheDocument();
    });

    it('shows saving state while saving', async () => {
        vi.mocked(flashcardService.create).mockReturnValue(new Promise(() => {}));
        renderModal();

        await waitForLookup();
        fireEvent.click(getSaveButton());

        expect(screen.getByRole('button', { name: 'Saving...' })).toBeDisabled();
    });

    it('shows error when save fails', async () => {
        vi.mocked(flashcardService.create).mockRejectedValue(new Error('Save failed'));
        renderModal();

        await waitForLookup();
        fireEvent.click(getSaveButton());

        expect(await screen.findByText('Save failed')).toBeInTheDocument();
        expect(getSaveButton()).toBeEnabled();
        expect(screen.queryByText('Flashcard added')).not.toBeInTheDocument();
    });

    it('shows fallback error for unknown failure', async () => {
        vi.mocked(flashcardService.create).mockRejectedValue('Save failed');
        renderModal();

        await waitForLookup();
        fireEvent.click(getSaveButton());

        expect(await screen.findByText('Something went wrong.')).toBeInTheDocument();
    });

    it('closes after saving', async () => {
        const { onClose } = renderModal();

        await waitForLookup();
        fireEvent.click(getSaveButton());
        fireEvent.click(await screen.findByRole('button', { name: 'Close' }));

        expect(onClose).toHaveBeenCalled();
    });

    it('closes on cancel', async () => {
        const { onClose } = renderModal();

        await waitForLookup();
        fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

        expect(onClose).toHaveBeenCalled();
        expect(flashcardService.create).not.toHaveBeenCalled();
    });

    it('closes on backdrop click', async () => {
        const { onClose } = renderModal();

        await waitForLookup();
        fireEvent.click(screen.getByText('New flashcard').parentElement!.parentElement!);

        expect(onClose).toHaveBeenCalled();
    });

    it('stays open on modal click', async () => {
        const { onClose } = renderModal();

        await waitForLookup();
        fireEvent.click(screen.getByText('New flashcard'));

        expect(onClose).not.toHaveBeenCalled();
    });
});