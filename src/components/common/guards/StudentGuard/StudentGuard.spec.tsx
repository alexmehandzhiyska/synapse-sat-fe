import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import authService from '../../../../services/authService';
import type { AuthUser, UserRole } from '../../../../types/auth';
import StudentGuard from './StudentGuard';

vi.mock('../../../../services/authService', () => ({
    default: { getCurrentUser: vi.fn() },
}));

const logInAs = (role: UserRole | null) => {
    vi.mocked(authService.getCurrentUser).mockReturnValue(role ? ({ role } as AuthUser) : null);
};

const renderGuard = () => {
    render(
        <MemoryRouter initialEntries={['/guarded']}>
            <Routes>
                <Route path="/" element={<p>Home page</p>} />
                <Route path="/login" element={<p>Login page</p>} />
                <Route path="/admin/users" element={<p>Accounts page</p>} />
                <Route path="/guarded" element={<StudentGuard><p>Guarded page</p></StudentGuard>} />
            </Routes>
        </MemoryRouter>,
    );
};

describe('StudentGuard', () => {
    afterEach(() => {
        cleanup();
    });

    it('redirects to login when logged out', () => {
        logInAs(null);

        renderGuard();

        expect(screen.getByText('Login page')).toBeInTheDocument();
    });

    it('redirects non-student home', () => {
        logInAs('teacher');

        renderGuard();

        expect(screen.getByText('Home page')).toBeInTheDocument();
    });

    it('shows page to student', () => {
        logInAs('student');

        renderGuard();

        expect(screen.getByText('Guarded page')).toBeInTheDocument();
    });
});