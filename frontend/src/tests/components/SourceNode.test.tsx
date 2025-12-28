import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import SourceNode from '@/components/SourceNode';

import type { NodeProps } from 'reactflow';
import type { SourceData } from '@/domain/schema';

// Helper to create mock node props
const createProps = (data: SourceData): NodeProps<SourceData> => ({
    id: 'test-source',
    type: 'source',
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

describe('SourceNode', () => {
    it('renders correctly', () => {
        const data = { commodity: 'Water', supply_cap: 100, unit_cost: 5 };
        render(
            <ReactFlowProvider>
                <SourceNode {...createProps(data)} />
            </ReactFlowProvider>
        );

        expect(screen.getByText('Source')).toBeInTheDocument();
        expect(screen.getByText(/Commodity: Water/)).toBeInTheDocument();
        expect(screen.getByText(/Cap: 100/)).toBeInTheDocument();
        expect(screen.getByText(/Cost: \$5/)).toBeInTheDocument();
    });
});
