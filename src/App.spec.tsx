import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import App from './App';

const renderApp = (path: string) => {
    render(
        <MemoryRouter initialEntries={[path]}>
            <App />
        </MemoryRouter>,
    );
};

describe('App', () => {
    beforeEach(() => {
        localStorage.clear();
    });

    afterEach(() => {
        cleanup();
    });

    it('renders page inside layout', () => {
        renderApp('/about-us');

        expect(screen.getByRole('banner')).toBeInTheDocument();
        expect(screen.getByRole('main')).toContainElement(screen.getByRole('heading', { name: 'SAT prep that feels less random.' }));
    });

    it('sends logged out visitor from guarded page to login', () => {
        renderApp('/flashcards');

        expect(screen.getByRole('heading', { name: 'Sign in to SynapseSAT' })).toBeInTheDocument();
    });
});