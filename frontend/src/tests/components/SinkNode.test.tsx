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
            },
            setEdges: vi.fn(),
            getNodes: () => [{ id: 'test-sink', type: 'sink', data: { commodity: 'Water' } }],
            getEdges: () => []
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
        expect(screen.getByText('Del: 0 / 100')).toBeInTheDocument();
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

        expect(screen.getByLabelText('Name')).toHaveValue('');
        expect(screen.getByDisplayValue('Water')).toBeInTheDocument();
        expect(screen.getByLabelText('Demand')).toHaveValue(100);
        expect(screen.getByLabelText('Value ($)')).toHaveValue(20);
    });

    it('handles interactions when selected', () => {
        const data = { commodity: 'Water', demand_cap: 100, unit_value: 20 };
        const props = { ...createProps(data), selected: true };
        render(
            <ReactFlowProvider>
                <SinkNode {...props} />
            </ReactFlowProvider>
        );

        // Test Name Update
        fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'City' } });
        expect(mockSetNodes).toHaveBeenCalled();

        // Test Commodity Update
        fireEvent.change(screen.getByDisplayValue('Water'), { target: { value: 'H2O' } });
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
        // 1. Name update
        const call1 = mockSetNodes.mock.calls[0][0];
        const dummyNodes = [{ id: 'test-sink', data: { commodity: 'Water' } }];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const res1 = (call1 as any)(dummyNodes);
        expect(res1[0].data.name).toBe('City');

        // 2. Commodity update
        const nodesArg = mockSetNodes.mock.calls[1][0];
        // Direct array call
        expect(nodesArg).toBeInstanceOf(Array);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        expect((nodesArg as any)[0].data.commodity).toBe('H2O');
    });
    it('deselects when clicking on the node while selected', () => {
        const data = { commodity: 'Water', demand_cap: 100, unit_value: 20 };
        const props = { ...createProps(data), selected: true };

        render(
            <ReactFlowProvider>
                <SinkNode {...props} />
            </ReactFlowProvider>
        );

        // Click the node (which is already selected)
        const nodeDiv = screen.getByText('Sink').closest('div')!.parentElement!;
        fireEvent.pointerDown(nodeDiv);
        fireEvent.click(nodeDiv);

        expect(mockSetNodes).toHaveBeenCalled();
        const updateFn = mockSetNodes.mock.calls[0][0];
        const dummyNodes = [{ id: 'test-sink', selected: true }];

        // Execute updater
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const result = (updateFn as any)(dummyNodes);

        // Should be deselected
        expect(result[0].selected).toBe(false);
    });

    it('does not deselect when clicking on inputs inside the selected node', () => {
        const data = { commodity: 'Water', demand_cap: 100, unit_value: 20 };
        const props = { ...createProps(data), selected: true };
        render(
            <ReactFlowProvider>
                <SinkNode {...props} />
            </ReactFlowProvider>
        );

        const nameInput = screen.getByLabelText('Name');
        fireEvent.click(nameInput);
        expect(mockSetNodes).not.toHaveBeenCalled();
    });
});
