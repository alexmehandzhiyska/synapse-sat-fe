import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import authService from '../../../../services/authService';
import type { AuthUser, UserRole } from '../../../../types/auth';
import Header from './Header';

const navigate = vi.fn();

vi.mock('react-router-dom', async (importOriginal) => ({
    ...(await importOriginal<typeof import('react-router-dom')>()),
    useNavigate: () => navigate,
}));

vi.mock('../../../../services/authService', () => ({
    default: { getCurrentUser: vi.fn(), logout: vi.fn() },
}));

const logInAs = (role: UserRole) => {
    localStorage.setItem('accessToken', 'access-token');
    vi.mocked(authService.getCurrentUser).mockReturnValue({ role } as AuthUser);
};

const renderHeader = () => {
    render(
        <MemoryRouter>
            <Header />
        </MemoryRouter>,
    );
};

const getLinkLabels = () => screen.getAllByRole('link').map((link) => link.textContent);

const openMenu = () => {
    fireEvent.click(screen.getByRole('button', { name: 'Open menu' }));
};

describe('Header', () => {
    beforeEach(() => {
        localStorage.clear();
        navigate.mockReset();
        vi.mocked(authService.getCurrentUser).mockReset().mockReturnValue(null);
        vi.mocked(authService.logout).mockReset().mockResolvedValue();
    });

    afterEach(() => {
        cleanup();
    });

    it('links logo home', () => {
        renderHeader();

        expect(screen.getByRole('link', { name: 'SynapseSAT SAT Prep Academy' })).toHaveAttribute('href', '/');
    });

    it('shows register and login when logged out', () => {
        renderHeader();

        expect(getLinkLabels()).toEqual(['SynapseSATSAT Prep Academy', 'Lessons', 'Practice tests', 'About Us', 'Register', 'Login']);
        expect(screen.queryByRole('button', { name: 'Logout' })).not.toBeInTheDocument();
    });

    it('shows course and study links to student', () => {
        logInAs('student');

        renderHeader();

        expect(getLinkLabels()).toEqual(['SynapseSATSAT Prep Academy', 'Course', 'Practice tests', 'About Us', 'Profile', 'My Notebook', 'My Flashcards']);
        expect(screen.getByRole('link', { name: 'Course' })).toHaveAttribute('href', '/lessons');
    });

    it('shows lessons and profile to teacher', () => {
        logInAs('teacher');

        renderHeader();

        expect(getLinkLabels()).toEqual(['SynapseSATSAT Prep Academy', 'Lessons', 'Practice tests', 'About Us', 'Profile']);
    });

    it('shows accounts instead of course links to admin', () => {
        logInAs('admin');

        renderHeader();

        expect(getLinkLabels()).toEqual(['SynapseSATSAT Prep Academy', 'About Us', 'Profile', 'Accounts']);
        expect(screen.getByRole('link', { name: 'Accounts' })).toHaveAttribute('href', '/admin/users');
    });

    it('logs out and goes to login', async () => {
        logInAs('student');
        renderHeader();

        fireEvent.click(screen.getByRole('button', { name: 'Logout' }));

        await waitFor(() => {
            expect(navigate).toHaveBeenCalledWith('/login');
        });
        expect(authService.logout).toHaveBeenCalled();
    });

    it('opens mobile menu with every link', () => {
        logInAs('teacher');
        renderHeader();

        openMenu();

        expect(screen.getByRole('button', { name: 'Close menu' })).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getAllByRole('link', { name: 'Profile' })).toHaveLength(2);
        expect(screen.getAllByRole('button', { name: 'Logout' })).toHaveLength(2);
    });

    it('closes mobile menu', () => {
        renderHeader();

        openMenu();
        fireEvent.click(screen.getByRole('button', { name: 'Close menu' }));

        expect(screen.getByRole('button', { name: 'Open menu' })).toHaveAttribute('aria-expanded', 'false');
        expect(screen.getAllByRole('link', { name: 'Login' })).toHaveLength(1);
    });

    it('closes mobile menu on logout', async () => {
        logInAs('student');
        renderHeader();

        openMenu();
        fireEvent.click(screen.getAllByRole('button', { name: 'Logout' })[1]);

        await waitFor(() => {
            expect(navigate).toHaveBeenCalledWith('/login');
        });
        expect(screen.getByRole('button', { name: 'Open menu' })).toBeInTheDocument();
    });
});