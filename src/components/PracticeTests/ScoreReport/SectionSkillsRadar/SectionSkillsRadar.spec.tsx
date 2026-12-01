import { cleanup, render, screen } from '@testing-library/react';
import type { ComponentType, ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { DomainScore } from '../../../../types/score';
import SectionSkillsRadar from './SectionSkillsRadar';

type DomainPoint = {
    label: string;
    correct: number;
    total: number;
    percent: number;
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
    color: '',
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
    Radar: ({ stroke, dot }: { stroke: string; dot: ComponentType<DotProps> }) => {
        chart.color = stroke;
        chart.Dot = dot;

        return null;
    },
}));

const domains: DomainScore[] = [
    { domain: 'information_and_ideas', correct: 3, total: 4 },
    { domain: 'unknown_domain', correct: 0, total: 0 },
];

const point: DomainPoint = { label: 'Information and Ideas', correct: 3, total: 4, percent: 75 };

const renderRadar = () => {
    render(<SectionSkillsRadar domains={domains} color="#2f61c9" />);
};

describe('SectionSkillsRadar', () => {
    afterEach(() => {
        cleanup();
    });

    it('plots accuracy per domain', () => {
        renderRadar();

        expect(chart.data).toEqual([
            { domain: 'information_and_ideas', label: 'Information and Ideas', axisLabel: 'Info & Ideas', correct: 3, total: 4, percent: 75 },
            { domain: 'unknown_domain', label: 'unknown_domain', axisLabel: 'unknown_domain', correct: 0, total: 0, percent: 0 },
        ]);
    });

    it('draws radar in section color', () => {
        renderRadar();

        expect(chart.color).toBe('#2f61c9');
    });

    it('formats axis ticks as percent', () => {
        renderRadar();

        expect(chart.formatTick(50)).toBe('50%');
    });

    it('draws dot in section color', () => {
        renderRadar();

        const { container } = render(<svg><chart.Dot cx={10} cy={20} payload={point} /></svg>);

        expect(container.querySelector('circle')).toHaveAttribute('fill', '#2f61c9');
    });

    it('skips dot without position', () => {
        renderRadar();

        const { container } = render(<svg><chart.Dot payload={point} /></svg>);

        expect(container.querySelector('circle')).toBeNull();
    });

    it('shows domain accuracy in tooltip', () => {
        renderRadar();
        render(<chart.Tooltip active payload={[{ payload: point }]} />);

        expect(screen.getByText('Information and Ideas')).toBeInTheDocument();
        expect(screen.getByText('3 / 4 correct (75%)')).toBeInTheDocument();
    });

    it('hides tooltip when inactive', () => {
        renderRadar();

        const { container } = render(<chart.Tooltip active={false} payload={[]} />);

        expect(container).toBeEmptyDOMElement();
    });
});