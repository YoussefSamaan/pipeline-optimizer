import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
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

// Mock setsNodes
const mockSetNodes = vi.fn();

vi.mock('reactflow', async () => {
    const actual = await vi.importActual('reactflow');
    return {
        ...actual,
        useReactFlow: () => ({
            setNodes: (updater: unknown) => {
                if (typeof updater === 'function') {
                    // Execute to cover map logic
                    const mockNodes = [
                        { id: 'test-source', data: {} },
                        { id: 'other-node', data: {} }
                    ];
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    (updater as (nodes: any[]) => any[])(mockNodes);
                }
                mockSetNodes(updater);
            }
        }),
    };
});

describe('SourceNode', () => {
    beforeEach(() => {
        mockSetNodes.mockClear();
    });
    it('renders collapsed view by default', () => {
        const data = { commodity: 'Water', supply_cap: 100, unit_cost: 5 };
        render(
            <ReactFlowProvider>
                <SourceNode {...createProps(data)} />
            </ReactFlowProvider>
        );

        expect(screen.getByText('Source')).toBeInTheDocument();
        // Summary text
        expect(screen.getByText('Water')).toBeInTheDocument();
        expect(screen.getByText('Cap: 100')).toBeInTheDocument();
        expect(screen.getByText('$: 5')).toBeInTheDocument();

        // Inputs should NOT be present
        expect(screen.queryByLabelText('Commodity')).not.toBeInTheDocument();
        expect(screen.queryByLabelText('Cap')).not.toBeInTheDocument();
    });

    it('renders expanded view when selected', () => {
        const data = { commodity: 'Water', supply_cap: 100, unit_cost: 5 };
        const props = { ...createProps(data), selected: true };

        render(
            <ReactFlowProvider>
                <SourceNode {...props} />
            </ReactFlowProvider>
        );

        // Inputs should be present
        expect(screen.getByLabelText('Commodity')).toHaveValue('Water');
        expect(screen.getByLabelText('Cap')).toHaveValue(100);
        expect(screen.getByLabelText('Cost ($)')).toHaveValue(5);
    });

    it('handles interactions in expanded mode', () => {
        const data = { commodity: 'Water', supply_cap: 100, unit_cost: 5 };
        const props = { ...createProps(data), selected: true }; // Must be selected to interact

        render(
            <ReactFlowProvider>
                <SourceNode {...props} />
            </ReactFlowProvider>
        );

        fireEvent.change(screen.getByLabelText('Commodity'), { target: { value: 'Gas' } });
        expect(mockSetNodes).toHaveBeenCalled();

        fireEvent.change(screen.getByLabelText('Cap'), { target: { value: '200' } });
        expect(mockSetNodes).toHaveBeenCalled();

        fireEvent.change(screen.getByLabelText('Cost ($)'), { target: { value: '10' } });
        expect(mockSetNodes).toHaveBeenCalled();

        // Clear Cost to test fallback
        fireEvent.change(screen.getByLabelText('Cost ($)'), { target: { value: '' } });
        expect(mockSetNodes).toHaveBeenCalled();

        // Clear input
        fireEvent.change(screen.getByLabelText('Cap'), { target: { value: '' } });
        expect(mockSetNodes).toHaveBeenCalled();

        // Verify update function
        const updateFn = mockSetNodes.mock.calls[0][0];
        const dummyNodes = [{ id: 'test-source', data: { commodity: 'Water' } }];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const result = updateFn(dummyNodes as any);
        expect(result[0].data.commodity).toBe('Gas');
    });
});
