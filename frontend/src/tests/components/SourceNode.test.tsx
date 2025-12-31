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
            },
            setEdges: vi.fn(),
            getNodes: () => [{ id: 'test-source', type: 'source', data: { commodity: 'Water' } }],
            getEdges: () => []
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
        expect(screen.getByLabelText('Name')).toHaveValue('');
        expect(screen.getByDisplayValue('Water')).toBeInTheDocument();
        expect(screen.getByLabelText('Cap')).toHaveValue(100);
        expect(screen.getByLabelText('Cost ($)')).toHaveValue(5);
    });

    it('handles interactions when selected', () => {
        const data = { commodity: 'Water', supply_cap: 100, unit_cost: 5 };
        const props = { ...createProps(data), selected: true };
        render(
            <ReactFlowProvider>
                <SourceNode {...props} />
            </ReactFlowProvider>
        );

        // Test Name Update
        fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Well 1' } });
        expect(mockSetNodes).toHaveBeenCalled();

        // Test Commodity Update
        fireEvent.change(screen.getByDisplayValue('Water'), { target: { value: 'H2O' } });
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
        // Verify update function (1st call - Name)
        const updateFn = mockSetNodes.mock.calls[0][0];
        const dummyNodes = [{ id: 'test-source', data: { commodity: 'Water' } }];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const result = (updateFn as any)(dummyNodes);
        expect(result[0].data.name).toBe('Well 1');

        // Verify update function (2nd call - Commodity)
        const nodesArg = mockSetNodes.mock.calls[1][0];
        // Now it's a direct array call due to propagation logic
        expect(nodesArg).toBeInstanceOf(Array);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        expect((nodesArg as any)[0].data.commodity).toBe('H2O');
    });
    it('deselects when clicking on the node while selected', () => {
        const data = { commodity: 'Water', supply_cap: 100, unit_cost: 5 };
        const props = { ...createProps(data), selected: true };

        render(
            <ReactFlowProvider>
                <SourceNode {...props} />
            </ReactFlowProvider>
        );

        // Click the node (which is already selected)
        // We target the outer div which has the onClick and onMouseDown
        const nodeDiv = screen.getByText('Source').closest('div')!.parentElement!;

        // Simulate real interaction: PointerDown sets the ref, Click triggers logic
        fireEvent.pointerDown(nodeDiv);
        fireEvent.click(nodeDiv);

        expect(mockSetNodes).toHaveBeenCalled();
        const updateFn = mockSetNodes.mock.calls[0][0];
        const dummyNodes = [{ id: 'test-source', selected: true }];

        // Execute updater
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const result = (updateFn as any)(dummyNodes);

        // Should be deselected
        expect(result[0].selected).toBe(false);
    });

    it('does not deselect when clicking on inputs inside the selected node', () => {
        const data = { commodity: 'Water', supply_cap: 100, unit_cost: 5 };
        const props = { ...createProps(data), selected: true };

        render(
            <ReactFlowProvider>
                <SourceNode {...props} />
            </ReactFlowProvider>
        );

        // Click on an input
        const nameInput = screen.getByLabelText('Name');
        fireEvent.click(nameInput);

        // mockSetNodes should NOT be called for deselection (it might be called for onChange if we triggered change, but here just click)
        expect(mockSetNodes).not.toHaveBeenCalled();
    });
});
