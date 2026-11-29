import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import TestTimer from './TestTimer';

const clickToggle = (name: string) => {
    fireEvent.click(screen.getByRole('button', { name }));
};

describe('TestTimer', () => {
    afterEach(() => {
        cleanup();
    });

    it('formats remaining time as minutes and seconds', () => {
        render(<TestTimer secondsRemaining={1925} />);

        expect(screen.getByRole('timer')).toHaveTextContent('32:05');
    });

    it('formats time under minute', () => {
        render(<TestTimer secondsRemaining={9} />);

        expect(screen.getByRole('timer')).toHaveTextContent('0:09');
    });

    it('shows timer in normal style above warning threshold', () => {
        render(<TestTimer secondsRemaining={301} />);

        expect(screen.getByRole('timer')).toHaveClass('text-[#13385A]');
        expect(screen.getByRole('timer')).not.toHaveClass('text-red-600');
    });

    it('hides and shows timer', () => {
        render(<TestTimer secondsRemaining={600} />);

        clickToggle('Hide');
        expect(screen.queryByRole('timer')).not.toBeInTheDocument();

        clickToggle('Show');
        expect(screen.getByRole('timer')).toHaveTextContent('10:00');
    });

    it('shows timer in red without toggle at warning threshold', () => {
        render(<TestTimer secondsRemaining={300} />);

        expect(screen.getByRole('timer')).toHaveClass('text-red-600');
        expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });

    it('reveals hidden timer once warning starts', () => {
        const { rerender } = render(<TestTimer secondsRemaining={301} />);

        clickToggle('Hide');
        rerender(<TestTimer secondsRemaining={300} />);

        expect(screen.getByRole('timer')).toHaveTextContent('5:00');
        expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });
});