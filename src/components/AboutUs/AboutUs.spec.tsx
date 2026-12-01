import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import AboutUs from './AboutUs';

describe('AboutUs', () => {
    afterEach(() => {
        cleanup();
    });

    it('shows mission and approach', () => {
        render(<AboutUs />);

        expect(screen.getByRole('heading', { name: 'SAT prep that feels less random.' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'We combine educational content and targeted practice with a smart feedback loop.' })).toBeInTheDocument();
    });

    it('lists key points', () => {
        render(<AboutUs />);

        expect(screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)).toEqual(['Built for clarity', 'Practice with purpose', 'Progress you can see']);
    });
});