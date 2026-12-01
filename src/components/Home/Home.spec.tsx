import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import practiceTestService from '../../services/practiceTestService';
import type { PracticeTest } from '../../types/practiceTest';
import Home from './Home';

const navigate = vi.fn();

vi.mock('react-router-dom', async (importOriginal) => ({
    ...(await importOriginal<typeof import('react-router-dom')>()),
    useNavigate: () => navigate,
}));

vi.mock('../../services/practiceTestService', () => ({
    default: { getDiagnostic: vi.fn() },
}));

const renderHome = () => {
    render(
        <MemoryRouter>
            <Home />
        </MemoryRouter>,
    );
};

const takeDiagnostic = () => {
    fireEvent.click(screen.getByRole('button', { name: 'Take a diagnostic test' }));
};

describe('Home', () => {
    beforeEach(() => {
        localStorage.clear();
        navigate.mockReset();
        vi.mocked(practiceTestService.getDiagnostic).mockReset().mockResolvedValue({ id: 'diagnostic-1' } as PracticeTest);
    });

    afterEach(() => {
        cleanup();
    });

    it('shows hero, steps and features', () => {
        renderHome();

        expect(screen.getByRole('heading', { name: 'Prep smarter for the digital SAT' })).toBeInTheDocument();
        expect(screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)).toEqual(['Diagnose', 'Recall', 'Space', 'Calibrate']);
        expect(screen.getByRole('heading', { name: 'Built around the real test.' })).toBeInTheDocument();
        expect(screen.getByText('adaptive modules per section')).toBeInTheDocument();
    });

    it('links how it works to steps section', () => {
        renderHome();

        expect(screen.getByRole('link', { name: 'How it works' })).toHaveAttribute('href', '#how-it-works');
        expect(document.getElementById('how-it-works')).toContainElement(screen.getByRole('heading', { name: 'Four steps, grounded in research.' }));
    });

    it('sends logged out visitor to login', () => {
        renderHome();

        takeDiagnostic();

        expect(navigate).toHaveBeenCalledWith('/login');
        expect(practiceTestService.getDiagnostic).not.toHaveBeenCalled();
    });

    it('starts diagnostic test when logged in', async () => {
        localStorage.setItem('accessToken', 'access-token');
        renderHome();

        takeDiagnostic();

        await waitFor(() => {
            expect(navigate).toHaveBeenCalledWith('/practice-tests/diagnostic-1');
        });
    });

    it('starts diagnostic from bottom button', async () => {
        localStorage.setItem('accessToken', 'access-token');
        renderHome();

        fireEvent.click(screen.getByRole('button', { name: 'Take the diagnostic →' }));

        await waitFor(() => {
            expect(navigate).toHaveBeenCalledWith('/practice-tests/diagnostic-1');
        });
    });

    it('disables both buttons while starting', () => {
        localStorage.setItem('accessToken', 'access-token');
        vi.mocked(practiceTestService.getDiagnostic).mockReturnValue(new Promise(() => {}));
        renderHome();

        takeDiagnostic();

        expect(screen.getAllByRole('button', { name: 'Starting...' })).toHaveLength(2);
        screen.getAllByRole('button', { name: 'Starting...' }).forEach((button) => {
            expect(button).toBeDisabled();
        });
    });

    it('shows error when diagnostic fails to start', async () => {
        localStorage.setItem('accessToken', 'access-token');
        vi.mocked(practiceTestService.getDiagnostic).mockRejectedValue(new Error('Start failed'));
        renderHome();

        takeDiagnostic();

        expect(await screen.findAllByText('Start failed')).toHaveLength(2);
        expect(screen.getByRole('button', { name: 'Take a diagnostic test' })).toBeEnabled();
        expect(navigate).not.toHaveBeenCalled();
    });

    it('shows fallback error for unknown failure', async () => {
        localStorage.setItem('accessToken', 'access-token');
        vi.mocked(practiceTestService.getDiagnostic).mockRejectedValue('Start failed');
        renderHome();

        takeDiagnostic();

        expect(await screen.findAllByText('Could not start the diagnostic test.')).toHaveLength(2);
    });
});