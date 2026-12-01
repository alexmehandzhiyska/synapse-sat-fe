import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import practiceTestService from '../../../services/practiceTestService';
import type { PracticeTest } from '../../../types/practiceTest';
import TestTitleEditForm from './TestTitleEditForm';

vi.mock('../../../services/practiceTestService', () => ({
    default: { update: vi.fn() },
}));

const updatedTest = { id: 'test-1', title: 'New title' } as PracticeTest;

const renderForm = () => {
    const onSave = vi.fn();
    const onCancel = vi.fn();

    render(<TestTitleEditForm testId="test-1" title="Title" onSave={onSave} onCancel={onCancel} />);

    return { onSave, onCancel };
};

const changeTitle = (value: string) => {
    fireEvent.change(screen.getByLabelText('Test title'), { target: { value } });
};

const save = () => {
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
};

describe('TestTitleEditForm', () => {
    beforeEach(() => {
        vi.mocked(practiceTestService.update).mockReset().mockResolvedValue(updatedTest);
    });

    afterEach(() => {
        cleanup();
    });

    it('prefills title', () => {
        renderForm();

        expect(screen.getByLabelText('Test title')).toHaveValue('Title');
    });

    it('requires title', async () => {
        renderForm();

        changeTitle('   ');

        save();

        expect(await screen.findByText('Title is required')).toBeInTheDocument();
        expect(practiceTestService.update).not.toHaveBeenCalled();
    });

    it('rejects title longer than 200 characters', async () => {
        renderForm();

        changeTitle('A'.repeat(201));

        save();

        expect(await screen.findByText('Title must be 200 characters or fewer')).toBeInTheDocument();
        expect(practiceTestService.update).not.toHaveBeenCalled();
    });

    it('saves trimmed title', async () => {
        const { onSave } = renderForm();

        changeTitle('  New title  ');

        save();

        await waitFor(() => {
            expect(onSave).toHaveBeenCalledWith(updatedTest);
        });
        expect(practiceTestService.update).toHaveBeenCalledWith('test-1', { title: 'New title' });
    });

    it('shows saving state while saving', async () => {
        vi.mocked(practiceTestService.update).mockReturnValue(new Promise(() => {}));
        renderForm();

        save();

        expect(await screen.findByRole('button', { name: 'Saving...' })).toBeDisabled();
    });

    it('shows error when save fails', async () => {
        vi.mocked(practiceTestService.update).mockRejectedValue(new Error('Save failed'));
        const { onSave } = renderForm();

        save();

        expect(await screen.findByText('Save failed')).toBeInTheDocument();
        expect(onSave).not.toHaveBeenCalled();
    });

    it('shows fallback error for unknown failure', async () => {
        vi.mocked(practiceTestService.update).mockRejectedValue('Save failed');
        renderForm();

        save();

        expect(await screen.findByText('Something went wrong.')).toBeInTheDocument();
    });

    it('cancels editing', () => {
        const { onCancel } = renderForm();

        fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

        expect(onCancel).toHaveBeenCalled();
        expect(practiceTestService.update).not.toHaveBeenCalled();
    });
});