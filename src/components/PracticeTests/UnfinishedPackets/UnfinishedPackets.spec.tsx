import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import testAttemptService from '../../../services/testAttemptService';
import type { UnfinishedPacket } from '../../../types/testAttempt';
import UnfinishedPackets from './UnfinishedPackets';

vi.mock('../../../services/testAttemptService', () => ({
    default: { getUnfinishedPackets: vi.fn() },
}));

const packets: UnfinishedPacket[] = [
    { id: 'attempt-1', testId: 'packet-1', testTitle: 'Packet 1', startedAt: '2026-12-01T12:00:00Z' },
    { id: 'attempt-2', testId: 'packet-2', testTitle: 'Packet 2', startedAt: '2026-11-30T12:00:00Z' },
];

const renderPackets = () => {
    const { container } = render(
        <MemoryRouter>
            <UnfinishedPackets />
        </MemoryRouter>,
    );

    return { container };
};

const getPacketCard = (title: string) => within(screen.getByRole('heading', { name: title }).closest('article') as HTMLElement);

describe('UnfinishedPackets', () => {
    beforeEach(() => {
        vi.mocked(testAttemptService.getUnfinishedPackets).mockReset().mockResolvedValue(packets);
    });

    afterEach(() => {
        cleanup();
    });

    it('lists unfinished packets', async () => {
        renderPackets();

        expect(await screen.findByRole('heading', { name: 'Unfinished packets' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Packet 1' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Packet 2' })).toBeInTheDocument();
    });

    it('shows start date', async () => {
        renderPackets();

        await screen.findByRole('heading', { name: 'Packet 1' });

        expect(getPacketCard('Packet 1').getByText(`Started ${new Date('2026-12-01T12:00:00Z').toLocaleDateString()}`)).toBeInTheDocument();
    });

    it('links each packet to resume', async () => {
        renderPackets();

        await screen.findByRole('heading', { name: 'Packet 1' });

        expect(getPacketCard('Packet 1').getByRole('link', { name: 'Resume' })).toHaveAttribute('href', '/practice-tests/packet-1');
        expect(getPacketCard('Packet 2').getByRole('link', { name: 'Resume' })).toHaveAttribute('href', '/practice-tests/packet-2');
    });

    it('renders nothing without unfinished packets', async () => {
        vi.mocked(testAttemptService.getUnfinishedPackets).mockResolvedValue([]);
        const { container } = renderPackets();

        await waitFor(() => {
            expect(testAttemptService.getUnfinishedPackets).toHaveBeenCalled();
        });

        expect(container).toBeEmptyDOMElement();
    });

    it('shows error when loading fails', async () => {
        vi.mocked(testAttemptService.getUnfinishedPackets).mockRejectedValue(new Error('Load failed'));
        renderPackets();

        expect(await screen.findByText('Error loading your unfinished packets. Try again later')).toBeInTheDocument();
        expect(screen.queryByRole('heading', { name: 'Unfinished packets' })).not.toBeInTheDocument();
    });
});