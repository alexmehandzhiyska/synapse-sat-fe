import { cleanup, render, screen } from '@testing-library/react';
import { cloneElement } from 'react';
import type { ComponentType, ReactElement, ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ScoreDistribution } from '../../../../types/score';
import PercentileChart from './PercentileChart';

type BucketPoint = {
    bucketStart: number;
    bucketEnd: number;
    count: number;
};

type TooltipProps = {
    active: boolean;
    payload: { payload: BucketPoint }[];
};

const chart = vi.hoisted(() => ({
    data: [] as unknown[],
    referenceX: null as string | null,
    badge: null as ReactElement<{ viewBox?: { x?: number; y?: number } }> | null,
    Tooltip: (() => null) as ComponentType<TooltipProps>,
}));

vi.mock('recharts', () => ({
    ResponsiveContainer: ({ children }: { children: ReactNode }) => <div>{children}</div>,
    BarChart: ({ data, children }: { data: unknown[]; children: ReactNode }) => {
        chart.data = data;

        return <div>{children}</div>;
    },
    XAxis: () => null,
    Bar: () => null,
    Tooltip: ({ content }: { content: ComponentType<TooltipProps> }) => {
        chart.Tooltip = content;

        return null;
    },
    ReferenceLine: ({ x, label }: { x: string; label: ReactElement<{ viewBox?: { x?: number; y?: number } }> }) => {
        chart.referenceX = x;
        chart.badge = label;

        return null;
    },
}));

const createDistribution = (yourScore: number, percentile: number): ScoreDistribution => ({
    yourScore,
    percentile,
    totalAttempts: 3,
    buckets: [
        { bucketStart: 1400, bucketEnd: 1500, count: 1 },
        { bucketStart: 1500, bucketEnd: 1600, count: 2 },
    ],
});

const renderChart = (distribution = createDistribution(1450, 42)) => {
    render(<PercentileChart distribution={distribution} />);
};

describe('PercentileChart', () => {
    beforeEach(() => {
        chart.referenceX = null;
        chart.badge = null;
    });

    afterEach(() => {
        cleanup();
    });

    it('shows percentile', () => {
        renderChart();

        expect(screen.getByRole('heading', { name: 'PERCENTILE' })).toBeInTheDocument();
        expect(screen.getByText('42nd')).toBeInTheDocument();
        expect(screen.getByText('42%').parentElement).toHaveTextContent('You scored higher than 42% of users.');
    });

    it.each([
        [1, '1st'],
        [2, '2nd'],
        [3, '3rd'],
        [4, '4th'],
        [11, '11th'],
        [12, '12th'],
        [13, '13th'],
        [21, '21st'],
    ])('adds suffix to percentile %i', (percentile, label) => {
        renderChart(createDistribution(1450, percentile));

        expect(screen.getByText(label)).toBeInTheDocument();
    });

    it('plots buckets with closing range label', () => {
        renderChart();

        expect(chart.data).toEqual([
            { label: '1400', count: 1, isYourBucket: true, bucketStart: 1400, bucketEnd: 1500 },
            { label: '1500', count: 2, isYourBucket: false, bucketStart: 1500, bucketEnd: 1600 },
            { label: '1600', count: 0, isYourBucket: false, bucketStart: 1600, bucketEnd: 1600 },
        ]);
    });

    it('marks bucket with your score', () => {
        renderChart();

        expect(chart.referenceX).toBe('1400');
    });

    it('marks last bucket for top score', () => {
        renderChart(createDistribution(1600, 99));

        expect(chart.referenceX).toBe('1500');
    });

    it('skips marker without buckets', () => {
        renderChart({ yourScore: 1450, percentile: 0, totalAttempts: 0, buckets: [] });

        expect(chart.data).toEqual([]);
        expect(chart.referenceX).toBeNull();
    });

    it('shows your score on marker', () => {
        renderChart();

        const { container } = render(<svg>{cloneElement(chart.badge!, { viewBox: { x: 100, y: 50 } })}</svg>);

        expect(screen.getByText('1450')).toBeInTheDocument();
        expect(container.querySelector('g')).toHaveAttribute('transform', 'translate(62, 10)');
    });

    it('places marker at origin without position', () => {
        renderChart();

        const { container } = render(<svg>{chart.badge}</svg>);

        expect(container.querySelector('g')).toHaveAttribute('transform', 'translate(-38, -40)');
    });

    it('shows bucket range and attempts in tooltip', () => {
        renderChart();
        render(<chart.Tooltip active payload={[{ payload: { bucketStart: 1500, bucketEnd: 1600, count: 2 } }]} />);

        expect(screen.getByText('1500–1600')).toBeInTheDocument();
        expect(screen.getByText('2 attempts')).toBeInTheDocument();
    });

    it('shows single attempt in tooltip', () => {
        renderChart();
        render(<chart.Tooltip active payload={[{ payload: { bucketStart: 1400, bucketEnd: 1500, count: 1 } }]} />);

        expect(screen.getByText('1 attempt')).toBeInTheDocument();
    });

    it('hides tooltip when inactive', () => {
        renderChart();

        const { container } = render(<chart.Tooltip active={false} payload={[]} />);

        expect(container).toBeEmptyDOMElement();
    });
});