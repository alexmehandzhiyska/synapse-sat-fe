import { cleanup, render, screen } from '@testing-library/react';
import type { ComponentType, ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { SectionScore } from '../../../../types/score';
import DomainAccuracyChart from './DomainAccuracyChart';

type DomainPoint = {
    label: string;
    correct: number;
    total: number;
    percent: number;
    sectionName: SectionScore['name'];
};

type TooltipProps = {
    active: boolean;
    payload: { payload: DomainPoint }[];
};

type DotProps = {
    cx?: number;
    cy?: number;
    payload?: DomainPoint;
};

const chart = vi.hoisted(() => ({
    data: [] as unknown[],
    formatTick: (value: number) => `${value}`,
    Tooltip: (() => null) as ComponentType<TooltipProps>,
    Dot: (() => null) as ComponentType<DotProps>,
}));

vi.mock('recharts', () => ({
    ResponsiveContainer: ({ children }: { children: ReactNode }) => <div>{children}</div>,
    RadarChart: ({ data, children }: { data: unknown[]; children: ReactNode }) => {
        chart.data = data;

        return <div>{children}</div>;
    },
    PolarGrid: () => null,
    PolarAngleAxis: () => null,
    PolarRadiusAxis: ({ tickFormatter }: { tickFormatter: (value: number) => string }) => {
        chart.formatTick = tickFormatter;

        return null;
    },
    Tooltip: ({ content }: { content: ComponentType<TooltipProps> }) => {
        chart.Tooltip = content;

        return null;
    },
    Radar: ({ dot }: { dot: ComponentType<DotProps> }) => {
        chart.Dot = dot;

        return null;
    },
}));

const createSection = (name: SectionScore['name'], domains: SectionScore['domains']): SectionScore => ({
    name,
    raw: 0,
    total: 0,
    scaled: 0,
    modules: [],
    domains,
});

const sections = [
    createSection('reading_writing', [{ domain: 'information_and_ideas', correct: 3, total: 4 }]),
    createSection('math', [
        { domain: 'algebra', correct: 1, total: 3 },
        { domain: 'unknown_domain', correct: 0, total: 0 },
    ]),
];

const createPoint = (sectionName: SectionScore['name']): DomainPoint => ({ label: 'Algebra', correct: 1, total: 3, percent: 33, sectionName });

const renderChart = () => {
    render(<DomainAccuracyChart sections={sections} />);
};

describe('DomainAccuracyChart', () => {
    afterEach(() => {
        cleanup();
    });

    it('renders title and section legend', () => {
        renderChart();

        expect(screen.getByRole('heading', { name: 'SKILLS ACCURACY' })).toBeInTheDocument();
        expect(screen.getByText('Reading & Writing')).toBeInTheDocument();
        expect(screen.getByText('Math')).toBeInTheDocument();
    });

    it('plots accuracy per domain across sections', () => {
        renderChart();

        expect(chart.data).toEqual([
            { domain: 'information_and_ideas', label: 'Information and Ideas', axisLabel: 'Info & Ideas', correct: 3, total: 4, percent: 75, sectionName: 'reading_writing' },
            { domain: 'algebra', label: 'Algebra', axisLabel: 'Algebra', correct: 1, total: 3, percent: 33, sectionName: 'math' },
            { domain: 'unknown_domain', label: 'unknown_domain', axisLabel: 'unknown_domain', correct: 0, total: 0, percent: 0, sectionName: 'math' },
        ]);
    });

    it('formats axis ticks as percent', () => {
        renderChart();

        expect(chart.formatTick(50)).toBe('50%');
    });

    it('colors dots by section', () => {
        renderChart();

        const { container } = render(
            <svg>
                <chart.Dot cx={10} cy={20} payload={createPoint('reading_writing')} />
                <chart.Dot cx={30} cy={40} payload={createPoint('math')} />
            </svg>,
        );

        expect(Array.from(container.querySelectorAll('circle')).map((circle) => circle.getAttribute('fill'))).toEqual(['#2f61c9', '#eb6834']);
    });

    it('skips dot without position', () => {
        renderChart();

        const { container } = render(<svg><chart.Dot payload={createPoint('math')} /></svg>);

        expect(container.querySelector('circle')).toBeNull();
    });

    it('shows domain accuracy in tooltip', () => {
        renderChart();
        render(<chart.Tooltip active payload={[{ payload: createPoint('math') }]} />);

        expect(screen.getByText('Algebra')).toBeInTheDocument();
        expect(screen.getByText('1 / 3 correct (33%)')).toBeInTheDocument();
    });

    it('hides tooltip when inactive', () => {
        renderChart();

        const { container } = render(<chart.Tooltip active={false} payload={[]} />);

        expect(container).toBeEmptyDOMElement();
    });
});