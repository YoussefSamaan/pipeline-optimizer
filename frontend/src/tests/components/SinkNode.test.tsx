import { describe, it, expect, vi, beforeEach } from 'vitest';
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
                        { id: 'test-sink', data: {} },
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

import { render, screen, fireEvent } from '@testing-library/react';

describe('SinkNode', () => {
    beforeEach(() => {
        mockSetNodes.mockClear();
    });

    it('renders collapsed view by default', () => {
        const data = { commodity: 'Water', demand_cap: 100, unit_value: 20 };
        render(
            <ReactFlowProvider>
                <SinkNode {...createProps(data)} />
            </ReactFlowProvider>
        );

        expect(screen.getByText('Sink')).toBeInTheDocument();
        // Summary
        expect(screen.getByText('Water')).toBeInTheDocument();
        expect(screen.getByText('Dem: 100')).toBeInTheDocument();
        expect(screen.getByText('$: 20')).toBeInTheDocument();
        // Inputs absent
        expect(screen.queryByLabelText('Demand')).not.toBeInTheDocument();
    });

    it('renders expanded view when selected', () => {
        const data = { commodity: 'Water', demand_cap: 100, unit_value: 20 };
        const props = { ...createProps(data), selected: true };
        render(
            <ReactFlowProvider>
                <SinkNode {...props} />
            </ReactFlowProvider>
        );

        expect(screen.getByLabelText('Commodity')).toHaveValue('Water');
        expect(screen.getByLabelText('Demand')).toHaveValue(100);
        expect(screen.getByLabelText('Value ($)')).toHaveValue(20);
    });

    it('handles interactions in expanded mode', () => {
        const data = { commodity: 'Water', demand_cap: 100, unit_value: 20 };
        const props = { ...createProps(data), selected: true };
        render(
            <ReactFlowProvider>
                <SinkNode {...props} />
            </ReactFlowProvider>
        );

        fireEvent.change(screen.getByLabelText('Commodity'), { target: { value: 'Ice' } });
        expect(mockSetNodes).toHaveBeenCalled();

        fireEvent.change(screen.getByLabelText('Demand'), { target: { value: '150' } });
        expect(mockSetNodes).toHaveBeenCalled();

        // Clear Demand to test fallback
        fireEvent.change(screen.getByLabelText('Demand'), { target: { value: '' } });
        expect(mockSetNodes).toHaveBeenCalled();

        fireEvent.change(screen.getByLabelText('Value ($)'), { target: { value: '20' } });
        expect(mockSetNodes).toHaveBeenCalled();

        // Clear input to test fallback
        fireEvent.change(screen.getByLabelText('Value ($)'), { target: { value: '' } });
        expect(mockSetNodes).toHaveBeenCalled();

        // Verify update function
        const lastCall = mockSetNodes.mock.calls[mockSetNodes.mock.calls.length - 1][0];
        const dummyNodes = [{ id: 'test-sink', data: { commodity: 'Steam' } }];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const result = lastCall(dummyNodes as any);
        // Expect fallback to 0
        expect(result[0].data.unit_value).toBe(0);
    });
});
