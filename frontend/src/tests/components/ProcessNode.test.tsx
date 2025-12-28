import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import ProcessNode from '@/components/ProcessNode';

import type { NodeProps } from 'reactflow';
import type { ProcessData } from '@/domain/schema';

const createProps = (data: ProcessData): NodeProps<ProcessData> => ({
    id: 'test-process',
    type: 'process',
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

describe('ProcessNode', () => {
    it('renders correctly', () => {
        const data = {
            run_cap: 200,
            run_cost: 15,
            inputs: [{ commodity: 'Water', qty: 1 }],
            outputs: [{ commodity: 'Steam', qty: 1 }]
        };
        render(
            <ReactFlowProvider>
                <ProcessNode {...createProps(data)} />
            </ReactFlowProvider>
        );

        expect(screen.getByText('Process')).toBeInTheDocument();
        expect(screen.getByText(/Cost: \$15/)).toBeInTheDocument();
        expect(screen.getByText(/Cap: 200/)).toBeInTheDocument();
        expect(screen.getByText(/Water: 1/)).toBeInTheDocument();
        expect(screen.getByText(/Steam: 1/)).toBeInTheDocument();
    });
});
