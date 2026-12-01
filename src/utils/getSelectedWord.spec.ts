import { afterEach, describe, expect, it, vi } from 'vitest';

import getSelectedWord from './getSelectedWord';

const selectText = (text: string, start: number, end: number) => {
    const paragraph = document.createElement('p');
    paragraph.textContent = text;
    document.body.appendChild(paragraph);

    const range = document.createRange();
    range.setStart(paragraph.firstChild!, start);
    range.setEnd(paragraph.firstChild!, end);

    const selection = window.getSelection()!;
    selection.removeAllRanges();
    selection.addRange(range);
};

describe('getSelectedWord', () => {
    afterEach(() => {
        vi.restoreAllMocks();
        window.getSelection()!.removeAllRanges();
        document.body.innerHTML = '';
    });

    it('returns word with its sentence', () => {
        selectText('First one. Second word here. Third one.', 18, 22);

        expect(getSelectedWord()).toEqual({ word: 'word', context: 'Second word here.' });
    });

    it('trims spaces around selection', () => {
        selectText('Second word here.', 6, 12);

        expect(getSelectedWord()).toEqual({ word: 'word', context: 'Second word here.' });
    });

    it('accepts words joined by apostrophe or hyphen', () => {
        selectText("It's well-known.", 0, 4);

        expect(getSelectedWord()).toEqual({ word: "It's", context: "It's well-known." });

        selectText("It's well-known.", 5, 15);

        expect(getSelectedWord()).toEqual({ word: 'well-known', context: "It's well-known." });
    });

    it('returns null for several words', () => {
        selectText('Second word here.', 0, 11);

        expect(getSelectedWord()).toBeNull();
    });

    it('returns null for numbers', () => {
        selectText('Score 1600 today.', 6, 10);

        expect(getSelectedWord()).toBeNull();
    });

    it('returns null for empty selection', () => {
        selectText('Second word here.', 6, 6);

        expect(getSelectedWord()).toBeNull();
    });

    it('returns null when nothing is selected', () => {
        window.getSelection()!.removeAllRanges();

        expect(getSelectedWord()).toBeNull();
    });

    it('returns null when selection is unavailable', () => {
        vi.spyOn(window, 'getSelection').mockReturnValue(null);

        expect(getSelectedWord()).toBeNull();
    });

    it('returns empty context when selection has no text node', () => {
        vi.spyOn(window, 'getSelection').mockReturnValue({
            rangeCount: 1,
            toString: () => 'word',
            getRangeAt: () => ({ startContainer: { textContent: null }, startOffset: 0 }),
        } as unknown as Selection);

        expect(getSelectedWord()).toEqual({ word: 'word', context: '' });
    });
});