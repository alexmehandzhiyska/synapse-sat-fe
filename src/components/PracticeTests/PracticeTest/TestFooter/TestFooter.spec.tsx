import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import TestFooter from './TestFooter';

const renderFooter = (props: Partial<Parameters<typeof TestFooter>[0]> = {}) => {
    const onNavigate = vi.fn();
    const onToggleNavigator = vi.fn();
    const onFinishModule = vi.fn();

    render(
        <TestFooter
            currentIndex={1}
            questionCount={5}
            isLastModule={false}
            isSubmitting={false}
            isNavigatorOpen={false}
            onNavigate={onNavigate}
            onToggleNavigator={onToggleNavigator}
            onFinishModule={onFinishModule}
            {...props}
        />,
    );

    return { onNavigate, onToggleNavigator, onFinishModule };
};

const getNavigatorToggle = () => screen.getByRole('button', { expanded: false });

describe('TestFooter', () => {
    afterEach(() => {
        cleanup();
    });

    it('shows current question position', () => {
        renderFooter();

        expect(getNavigatorToggle()).toHaveTextContent('Question 2 of 5');
    });

    it('disables back on first question', () => {
        renderFooter({ currentIndex: 0 });

        expect(screen.getByRole('button', { name: 'Back' })).toBeDisabled();
    });

    it('navigates to previous question on back', () => {
        const { onNavigate } = renderFooter();

        fireEvent.click(screen.getByRole('button', { name: 'Back' }));

        expect(onNavigate).toHaveBeenCalledWith(0);
    });

    it('navigates to next question on next', () => {
        const { onNavigate } = renderFooter();

        fireEvent.click(screen.getByRole('button', { name: 'Next' }));

        expect(onNavigate).toHaveBeenCalledWith(2);
    });

    it('toggles navigator', () => {
        const { onToggleNavigator } = renderFooter();

        fireEvent.click(getNavigatorToggle());

        expect(onToggleNavigator).toHaveBeenCalledTimes(1);
    });

    it('marks navigator as expanded when open', () => {
        renderFooter({ isNavigatorOpen: true });

        expect(screen.getByRole('button', { expanded: true })).toHaveTextContent('Question 2 of 5');
    });

    it('shows next module on last question of non-last module', () => {
        const { onFinishModule } = renderFooter({ currentIndex: 4 });

        fireEvent.click(screen.getByRole('button', { name: 'Next module' }));

        expect(onFinishModule).toHaveBeenCalledTimes(1);
        expect(screen.queryByRole('button', { name: 'Next' })).not.toBeInTheDocument();
    });

    it('shows finish test on last question of last module', () => {
        const { onFinishModule } = renderFooter({ currentIndex: 4, isLastModule: true });

        fireEvent.click(screen.getByRole('button', { name: 'Finish test' }));

        expect(onFinishModule).toHaveBeenCalledTimes(1);
    });

    it('shows submitting state while finishing test', () => {
        renderFooter({ currentIndex: 4, isLastModule: true, isSubmitting: true });

        expect(screen.getByRole('button', { name: 'Submitting…' })).toBeDisabled();
    });
});