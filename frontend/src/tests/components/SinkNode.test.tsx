import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import SinkNode from '@/components/SinkNode';

import type { NodeProps } from 'reactflow';
import type { SinkData } from '@/domain/schema';

const createProps = (data: SinkData): NodeProps<SinkData> => ({
    id: 'test-sink',
    type: 'sink',
    data,
    selected: false,
    zIndex: 0,
    isConnectable: true,
    xPos: 0,
    yPos: 0,
    dragging: false,
    dragHandle: undefined
});

import { ReactFlowProvider } from 'reactflow';

describe('SinkNode', () => {
    it('renders correctly', () => {
        const data = { commodity: 'Steam', demand_cap: 50, unit_value: 10 };
        render(
            <ReactFlowProvider>
                <SinkNode {...createProps(data)} />
            </ReactFlowProvider>
        );

        expect(screen.getByText('Sink')).toBeInTheDocument();
        expect(screen.getByText(/Commodity: Steam/)).toBeInTheDocument();
        expect(screen.getByText(/Demand: 50/)).toBeInTheDocument();
        expect(screen.getByText(/Value: \$10/)).toBeInTheDocument();
    });
});
