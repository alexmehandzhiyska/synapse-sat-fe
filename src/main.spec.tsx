import { describe, expect, it, vi } from 'vitest';

const { render, createRoot } = vi.hoisted(() => {
    const render = vi.fn();

    return { render, createRoot: vi.fn(() => ({ render })) };
});

vi.mock('react-dom/client', () => ({ createRoot }));

vi.mock('./App', () => ({
    default: () => <p>App</p>,
}));

describe('main', () => {
    it('renders app into root element', async () => {
        document.body.innerHTML = '<div id="root"></div>';

        await import('./main');

        expect(createRoot).toHaveBeenCalledWith(document.getElementById('root'));
        expect(render).toHaveBeenCalledTimes(1);
    });
});