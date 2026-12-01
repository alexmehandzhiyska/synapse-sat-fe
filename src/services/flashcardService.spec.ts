import { beforeEach, describe, expect, it, vi } from 'vitest';

import flashcardService from './flashcardService';
import { del, get, patch, post } from './requester';

vi.mock('./requester', () => ({ get: vi.fn(), post: vi.fn(), patch: vi.fn(), del: vi.fn() }));

describe('flashcardService', () => {
    beforeEach(() => {
        vi.mocked(get).mockReset().mockResolvedValue('get-result');
        vi.mocked(post).mockReset().mockResolvedValue('post-result');
        vi.mocked(patch).mockReset().mockResolvedValue('patch-result');
        vi.mocked(del).mockReset().mockResolvedValue('del-result');
    });

    describe('getAll', () => {
        it('fetches all flashcards with token', async () => {
            const result = await flashcardService.getAll();

            expect(get).toHaveBeenCalledWith('/flashcards', { auth: true });
            expect(result).toBe('get-result');
        });
    });

    describe('create', () => {
        it('creates flashcard', async () => {
            const data = { word: 'Word', definition: 'Definition', context: 'Context', questionId: 'question-1' };
            const result = await flashcardService.create(data);

            expect(post).toHaveBeenCalledWith('/flashcards', { body: data });
            expect(result).toBe('post-result');
        });
    });

    describe('getSuggestedDefinition', () => {
        it('fetches definition for word with token', async () => {
            const result = await flashcardService.getSuggestedDefinition('Word');

            expect(get).toHaveBeenCalledWith('/flashcards/definition?word=Word', { auth: true });
            expect(result).toBe('get-result');
        });

        it('encodes word in url', async () => {
            await flashcardService.getSuggestedDefinition("it's&co");

            expect(get).toHaveBeenCalledWith("/flashcards/definition?word=it's%26co", { auth: true });
        });
    });

    describe('review', () => {
        it('sends review rating', async () => {
            const result = await flashcardService.review('flashcard-1', 'knew_it');

            expect(patch).toHaveBeenCalledWith('/flashcards/flashcard-1/review', { body: { rating: 'knew_it' } });
            expect(result).toBe('patch-result');
        });
    });

    describe('update', () => {
        it('updates definition', async () => {
            const result = await flashcardService.update('flashcard-1', 'Definition');

            expect(patch).toHaveBeenCalledWith('/flashcards/flashcard-1', { body: { definition: 'Definition' } });
            expect(result).toBe('patch-result');
        });
    });

    describe('remove', () => {
        it('deletes flashcard', async () => {
            const result = await flashcardService.remove('flashcard-1');

            expect(del).toHaveBeenCalledWith('/flashcards/flashcard-1');
            expect(result).toBe('del-result');
        });
    });
});