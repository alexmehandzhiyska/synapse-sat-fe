import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import Layout from './Layout';

vi.mock('./Header/Header', () => ({
    default: () => <p>Header</p>,
}));

describe('Layout', () => {
    afterEach(() => {
        cleanup();
    });

    it('renders header above page content', () => {
        render(
            <MemoryRouter initialEntries={['/page']}>
                <Routes>
                    <Route element={<Layout />}>
                        <Route path="/page" element={<p>Page</p>} />
                    </Route>
                </Routes>
            </MemoryRouter>
        );

        expect(screen.getByText('Header')).toBeInTheDocument();
        expect(screen.getByRole('main')).toHaveTextContent('Page');
    });
});