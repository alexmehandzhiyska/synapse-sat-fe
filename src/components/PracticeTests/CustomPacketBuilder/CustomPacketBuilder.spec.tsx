import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import practiceTestService from '../../../services/practiceTestService';
import type { PracticeTest } from '../../../types/practiceTest';
import CustomPacketBuilder from './CustomPacketBuilder';

const navigate = vi.hoisted(() => vi.fn());

vi.mock('react-router-dom', async (importOriginal) => ({
    ...(await importOriginal<typeof import('react-router-dom')>()),
    useNavigate: () => navigate,
}));

vi.mock('../../../services/practiceTestService', () => ({
    default: { generateCustomPacket: vi.fn() },
}));

const packet = {
    id: 'packet-1',
    title: 'Packet 1',
    type: 'custom',
    domain: null,
    createdAt: '2027-01-10T12:00:00Z',
    updatedAt: '2027-01-10T12:00:00Z',
} as PracticeTest;

const renderBuilder = () => {
    render(
        <MemoryRouter>
            <CustomPacketBuilder />
        </MemoryRouter>,
    );
};

const click = (name: string) => {
    fireEvent.click(screen.getByRole('button', { name }));
};

const changeCount = (value: string) => {
    fireEvent.change(screen.getByRole('spinbutton'), { target: { value } });
};

const generate = () => {
    click('Generate packet');
};

describe('CustomPacketBuilder', () => {
    beforeEach(() => {
        navigate.mockReset();
        vi.mocked(practiceTestService.generateCustomPacket).mockReset().mockResolvedValue(packet);
    });

    afterEach(() => {
        cleanup();
    });

    it('shows reading and writing domains by default', () => {
        renderBuilder();

        expect(screen.getByRole('button', { name: 'Information and Ideas' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Standard English Conventions' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Algebra' })).not.toBeInTheDocument();
    });

    it('shows math domains after switching section', () => {
        renderBuilder();

        click('Math');

        expect(screen.getByRole('button', { name: 'Algebra' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Geometry and Trigonometry' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Information and Ideas' })).not.toBeInTheDocument();
    });

    it('generates packet with defaults', async () => {
        renderBuilder();

        generate();

        await waitFor(() => {
            expect(practiceTestService.generateCustomPacket).toHaveBeenCalledWith({
                section: 'reading_writing',
                domains: [],
                difficulties: [],
                statuses: [],
                count: 10,
            });
        });
    });

    it('generates packet with selected filters', async () => {
        renderBuilder();

        click('Math');
        click('Algebra');
        click('Advanced Math');
        click('Hard');
        click('Answered incorrectly');
        click('Never attempted');
        changeCount('5');

        generate();

        await waitFor(() => {
            expect(practiceTestService.generateCustomPacket).toHaveBeenCalledWith({
                section: 'math',
                domains: ['algebra', 'advanced_math'],
                difficulties: ['hard'],
                statuses: ['incorrect', 'unsolved'],
                count: 5,
            });
        });
    });

    it('deselects filter on second click', async () => {
        renderBuilder();

        click('Craft and Structure');
        click('Craft and Structure');
        click('Easy');
        click('Easy');
        click('Answered correctly');
        click('Answered correctly');

        generate();

        await waitFor(() => {
            expect(practiceTestService.generateCustomPacket).toHaveBeenCalledWith(
                expect.objectContaining({ domains: [], difficulties: [], statuses: [] }),
            );
        });
    });

    it('clears domains when switching section', async () => {
        renderBuilder();

        click('Craft and Structure');
        click('Math');

        generate();

        await waitFor(() => {
            expect(practiceTestService.generateCustomPacket).toHaveBeenCalledWith(
                expect.objectContaining({ section: 'math', domains: [] }),
            );
        });
    });

    it('keeps count at least 1', () => {
        renderBuilder();

        changeCount('0');
        expect(screen.getByRole('spinbutton')).toHaveValue(1);

        changeCount('-3');
        expect(screen.getByRole('spinbutton')).toHaveValue(1);

        changeCount('');
        expect(screen.getByRole('spinbutton')).toHaveValue(1);
    });

    it('navigates to packet after generating', async () => {
        renderBuilder();

        generate();

        await waitFor(() => {
            expect(navigate).toHaveBeenCalledWith('/practice-tests/packet-1');
        });
    });

    it('shows generating state while generating', () => {
        vi.mocked(practiceTestService.generateCustomPacket).mockReturnValue(new Promise(() => {}));
        renderBuilder();

        generate();

        expect(screen.getByRole('button', { name: 'Generating…' })).toBeDisabled();
    });

    it('shows error when generating fails', async () => {
        vi.mocked(practiceTestService.generateCustomPacket).mockRejectedValue(new Error('No questions match'));
        renderBuilder();

        generate();

        expect(await screen.findByText('No questions match')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Generate packet' })).toBeEnabled();
        expect(navigate).not.toHaveBeenCalled();
    });

    it('shows fallback error for non-error rejection', async () => {
        vi.mocked(practiceTestService.generateCustomPacket).mockRejectedValue('error');
        renderBuilder();

        generate();

        expect(await screen.findByText('Something went wrong.')).toBeInTheDocument();
    });

    it('clears error when generating again', async () => {
        vi.mocked(practiceTestService.generateCustomPacket)
            .mockRejectedValueOnce(new Error('No questions match'))
            .mockReturnValueOnce(new Promise(() => {}));
        renderBuilder();

        generate();
        await screen.findByText('No questions match');

        generate();

        expect(screen.queryByText('No questions match')).not.toBeInTheDocument();
    });
});