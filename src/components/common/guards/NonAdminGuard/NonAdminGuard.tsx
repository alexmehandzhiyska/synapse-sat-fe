import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';

import authService from '../../../../services/authService';

type NonAdminGuardProps = {
    children: ReactNode;
}

const NonAdminGuard = ({ children }: NonAdminGuardProps) => {
    const user = authService.getCurrentUser();

    if (user?.role === 'admin') {
        return <Navigate to="/admin/users" replace />;
    }

    return children;
};

export default NonAdminGuard;