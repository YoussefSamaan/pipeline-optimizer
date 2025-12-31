import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import ProcessNode from '@/components/ProcessNode';
import type { NodeProps } from 'reactflow';
import type { ProcessData } from '@/domain/schema';
import { ReactFlowProvider } from 'reactflow';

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

const mockSetNodes = vi.fn();

vi.mock('reactflow', async () => {
    const actual = await vi.importActual('reactflow');
    return {
        ...actual,
        useReactFlow: () => ({
            setNodes: (updater: unknown) => {
                // If updater is a function, execute it to cover the internal logic
                if (typeof updater === 'function') {
                    const mockNodes = [{
                        id: 'test-process',
                        data: {
                            run_cost: 0,
                            inputs: [{ commodity: 'Water', qty: 1 }],
                            outputs: []
                        }
                    },
                    { id: 'other-node', data: {} }
                    ];
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    (updater as (nodes: any[]) => any[])(mockNodes);
                }
                mockSetNodes(updater);
            },
            setEdges: vi.fn(),
            getNodes: () => [{
                id: 'test-process',
                type: 'process',
                data: {
                    run_cost: 0,
                    inputs: [{ commodity: 'Water', qty: 1 }],
                    outputs: [{ commodity: 'Steam', qty: 1 }]
                }
            }],
            getEdges: () => []
        }),
    };
});

describe('ProcessNode', () => {
    beforeEach(() => {
        mockSetNodes.mockClear();
    });

    it('renders collapsed view by default', () => {
        const data = {
            run_cost: 10,
            run_cap: 100,
            inputs: [{ commodity: 'Water', qty: 1 }],
            outputs: [{ commodity: 'Steam', qty: 1 }]
        };
        render(
            <ReactFlowProvider>
                <ProcessNode {...createProps(data)} />
            </ReactFlowProvider>
        );

        expect(screen.getByText('Process')).toBeInTheDocument();
        expect(screen.getByText('Run $: 10')).toBeInTheDocument();
        expect(screen.getByText('Cap: 100')).toBeInTheDocument();

        // Should list actual commodities with quantities
        expect(screen.getByText('In: Water (1)')).toBeInTheDocument();
        expect(screen.getByText('Out: Steam (1)')).toBeInTheDocument();
    });

    it('renders collapsed view with infinite cap', () => {
        const data = {
            run_cost: 10,
            inputs: [],
            outputs: []
        };
        render(
            <ReactFlowProvider>
                <ProcessNode {...createProps(data)} />
            </ReactFlowProvider>
        );
        expect(screen.getByText('Cap: ∞')).toBeInTheDocument();
        expect(screen.getByText('In: -')).toBeInTheDocument();
        expect(screen.getByText('Out: -')).toBeInTheDocument();

        // Inputs hidden
        expect(screen.queryByLabelText('Run Cost')).not.toBeInTheDocument();
    });

    it('renders collapsed view taking fallback for undefined arrays', () => {
        const data = {
            run_cost: 10
            // inputs/outputs undefined
        };
        render(
            <ReactFlowProvider>
                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                <ProcessNode {...createProps(data as any)} />
            </ReactFlowProvider>
        );
        expect(screen.getByText('In: -')).toBeInTheDocument();
        expect(screen.getByText('Out: -')).toBeInTheDocument();
    });

    it('renders expanded view when selected', () => {
        const data = {
            run_cost: 10,
            inputs: [{ commodity: 'Water', qty: 1 }],
            outputs: [{ commodity: 'Steam', qty: 1 }]
        };
        const props = { ...createProps(data), selected: true };
        render(
            <ReactFlowProvider>
                <ProcessNode {...props} />
            </ReactFlowProvider>
        );

        expect(screen.getByLabelText('Name')).toHaveValue('');
        expect(screen.getByLabelText('Run Cost')).toHaveValue(10);
        expect(screen.getByDisplayValue('Water')).toBeInTheDocument();
        expect(screen.getByDisplayValue('Steam')).toBeInTheDocument();
    });

    it('handles interactions in expanded mode', () => {
        const data = {
            run_cost: 10,
            inputs: [{ commodity: 'Water', qty: 1 }],
            outputs: [{ commodity: 'Steam', qty: 1 }]
        };
        const props = { ...createProps(data), selected: true };
        render(
            <ReactFlowProvider>
                <ProcessNode {...props} />
            </ReactFlowProvider>
        );

        // Test Name Update
        fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Boiler' } });
        expect(mockSetNodes).toHaveBeenCalled();

        // Test Run Cost Update
        fireEvent.change(screen.getByLabelText('Run Cost'), { target: { value: '20' } });
        expect(mockSetNodes).toHaveBeenCalled();

        // Clear Run Cost
        fireEvent.change(screen.getByLabelText('Run Cost'), { target: { value: '' } });
        expect(mockSetNodes).toHaveBeenCalled();

        // Test Add Item
        const addButtons = screen.getAllByRole('button', { name: /add/i });
        fireEvent.click(addButtons[0]); // Add Input
        expect(mockSetNodes).toHaveBeenCalled();

        // Test Update Item (Commodity)
        const waterInput = screen.getByDisplayValue('Water');
        fireEvent.change(waterInput, { target: { value: 'H2O' } });
        expect(mockSetNodes).toHaveBeenCalled();

        // Verify propagation call (array)
        const nodesArg = mockSetNodes.mock.calls[mockSetNodes.mock.calls.length - 1][0];
        expect(nodesArg).toBeInstanceOf(Array);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        expect((nodesArg as any)[0].data.inputs[0].commodity).toBe('H2O');

        // Test Remove Item
        const removeButtons = screen.getAllByRole('button', { name: /remove/i });
        if (removeButtons.length > 0) {
            fireEvent.click(removeButtons[0]);
            expect(mockSetNodes).toHaveBeenCalled();
        } else {
            const removeBtn = screen.getByLabelText('Remove Input 0');
            fireEvent.click(removeBtn);
            expect(mockSetNodes).toHaveBeenCalled();
        }

        // Test List Item Update
        const inputComm = screen.getByLabelText('Input Commodity 0');
        fireEvent.change(inputComm, { target: { value: 'Updated' } });
        expect(mockSetNodes).toHaveBeenCalled();

        // --- Outputs Coverage ---

        // Test Add Output
        // ProcessNode has "Inputs" section with "Add" and "Outputs" section with "Add".
        const outputAddBtn = addButtons[1]; // Assuming Inputs Add is 0, Outputs Add is 1
        if (outputAddBtn) {
            fireEvent.click(outputAddBtn);
            expect(mockSetNodes).toHaveBeenCalled();
        }
    });

    it('handles output interactions', () => {
        const data = {
            run_cost: 0,
            inputs: [],
            outputs: [{ commodity: 'Steam', qty: 1 }]
        };

        render(
            <ReactFlowProvider>
                <ProcessNode {...createProps(data)} selected={true} />
            </ReactFlowProvider>
        );

        // Update Output Commodity
        const outputComm = screen.getByLabelText('Output Commodity 0');
        fireEvent.change(outputComm, { target: { value: 'Electricity' } });
        expect(mockSetNodes).toHaveBeenCalled();

        // Verify propagation call (array)
        const nodesArg = mockSetNodes.mock.calls[mockSetNodes.mock.calls.length - 1][0];
        expect(nodesArg).toBeInstanceOf(Array);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        expect((nodesArg as any)[0].data.outputs[0].commodity).toBe('Electricity');

        // Update Output Qty
        const outputQty = screen.getByLabelText('Output Qty 0');
        fireEvent.change(outputQty, { target: { value: '5' } });
        expect(mockSetNodes).toHaveBeenCalled();

        // Remove Output
        const removeOutputBtn = screen.getByLabelText('Remove Output 0');
        fireEvent.click(removeOutputBtn);
        expect(mockSetNodes).toHaveBeenCalled();

        // Verify update logic internal
        const lastCall = mockSetNodes.mock.calls[mockSetNodes.mock.calls.length - 1][0];

        const dummyNodes = [{ id: 'test-process', data: { outputs: [{ commodity: 'Steam' }] } }];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const res = lastCall(dummyNodes as any);
        // If last action was remove, outputs should be empty
        expect(res[0].data.outputs.length).toBe(0);
    });

    it('handles undefined inputs/outputs gracefully', () => {
        // Test defensively against missing data arrays
        // Must be selected to show add buttons
        render(
            <ReactFlowProvider>
                <ProcessNode {...createProps({ run_cost: 0, inputs: [], outputs: [] })} selected={true} />
            </ReactFlowProvider>
        );

        // Trigger an update (Add Input)
        const addButtons = screen.getAllByRole('button');
        fireEvent.click(addButtons[0]);

        const lastCall = mockSetNodes.mock.calls[mockSetNodes.mock.calls.length - 1][0];
        // Simulate state where data.inputs is undefined
        const brokenNode = { id: 'test-process', data: { run_cost: 0 } }; // Missing inputs/outputs
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const res = lastCall([brokenNode] as any);

        // Should have created inputs array and added item
        expect(res[0].data.inputs).toBeDefined();
        expect(res[0].data.inputs.length).toBe(1);

        // Should have created inputs array and added item
        expect(res[0].data.inputs).toBeDefined();
        expect(res[0].data.inputs.length).toBe(1);
    });

    it('handles remove interaction gracefully', () => {
        // Separate test for remove robustness to ensure we have an item to remove
        render(
            <ReactFlowProvider>
                <ProcessNode
                    {...createProps({
                        run_cost: 0,
                        inputs: [{ commodity: 'W', qty: 1 }],
                        outputs: []
                    })}
                    selected={true}
                />
            </ReactFlowProvider>
        );

        // Test robustness for removeItem
        const removeButtons = screen.getAllByRole('button', { name: /remove/i });
        expect(removeButtons.length).toBeGreaterThan(0);

        fireEvent.click(removeButtons[0]);
        const removeCall = mockSetNodes.mock.calls[mockSetNodes.mock.calls.length - 1][0];

        // Simulate updating a node that surprisingly lost its inputs concurrently (broken state)
        const brokenNodeRemove = { id: 'test-process', data: { run_cost: 0 } };
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const resRemove = removeCall([brokenNodeRemove] as any);

        // Should handle missing inputs and result in empty inputs array (defensive)
        expect(resRemove[0].data.inputs).toEqual([]);
    });
    it('deselects when clicking on the node while selected', () => {
        const data = {
            run_cost: 10,
            inputs: [{ commodity: 'Water', qty: 1 }],
            outputs: [{ commodity: 'Steam', qty: 1 }]
        };
        const props = { ...createProps(data), selected: true };

        render(
            <ReactFlowProvider>
                <ProcessNode {...props} />
            </ReactFlowProvider>
        );

        // Click the node (which is already selected)
        const nodeDiv = screen.getByText('Process').closest('div')!.parentElement!;
        fireEvent.pointerDown(nodeDiv);
        fireEvent.click(nodeDiv);

        expect(mockSetNodes).toHaveBeenCalled();
        const updateFn = mockSetNodes.mock.calls[0][0];
        const dummyNodes = [{ id: 'test-process', selected: true }];

        // Execute updater
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const result = (updateFn as any)(dummyNodes);

        // Should be deselected
        expect(result[0].selected).toBe(false);
    });

    it('does not deselect when clicking on inputs inside the selected node', () => {
        const data = {
            run_cost: 10,
            inputs: [{ commodity: 'Water', qty: 1 }],
            outputs: [{ commodity: 'Steam', qty: 1 }]
        };
        const props = { ...createProps(data), selected: true };
        render(
            <ReactFlowProvider>
                <ProcessNode {...props} />
            </ReactFlowProvider>
        );

        const nameInput = screen.getByLabelText('Name');
        fireEvent.click(nameInput);
        expect(mockSetNodes).not.toHaveBeenCalled();
    });
});
