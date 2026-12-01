import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import authService from '../../../../services/authService';
import type { AuthUser, UserRole } from '../../../../types/auth';
import NonAdminGuard from './NonAdminGuard';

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
                <Route path="/guarded" element={<NonAdminGuard><p>Guarded page</p></NonAdminGuard>} />
            </Routes>
        </MemoryRouter>,
    );
};

describe('NonAdminGuard', () => {
    afterEach(() => {
        cleanup();
    });

    it('redirects admin to accounts', () => {
        logInAs('admin');

        renderGuard();

        expect(screen.getByText('Accounts page')).toBeInTheDocument();
    });

    it('shows page to other roles', () => {
        logInAs('student');

        renderGuard();

        expect(screen.getByText('Guarded page')).toBeInTheDocument();
    });

    it('shows page when logged out', () => {
        logInAs(null);

        renderGuard();

        expect(screen.getByText('Guarded page')).toBeInTheDocument();
    });
});