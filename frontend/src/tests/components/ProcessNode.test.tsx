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
        expect(screen.getByText('Run: 0 / 100')).toBeInTheDocument();

        // Should list actual commodities with quantities
        expect(screen.getByText('In: Water (1)')).toBeInTheDocument();
        expect(screen.getByText('Out: Steam (1)')).toBeInTheDocument();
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

        // Create mock nodes to simulate update
        const dummyNodes = [{
            id: 'test-process', data: {
                run_cost: 10,
                inputs: [{ commodity: 'W', qty: 1 }],
                outputs: []
            }
        }];

        // Test Name Update
        fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Boiler' } });
        expect(mockSetNodes).toHaveBeenCalled();

        // Test Run Cost Update
        fireEvent.change(screen.getByLabelText('Run Cost'), { target: { value: '20' } });
        expect(mockSetNodes).toHaveBeenCalled();
        const updateFn = mockSetNodes.mock.calls[1][0];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const result = (updateFn as any)(dummyNodes);
        expect(result[0].data.run_cost).toBe(20);

        // Test Add Output
        const outputAddBtn = screen.getByLabelText('Add Output');
        fireEvent.click(outputAddBtn);
        expect(mockSetNodes).toHaveBeenCalled();
    });

    it('handles input quantity update', () => {
        const data = {
            run_cost: 0,
            inputs: [{ commodity: 'Water', qty: 1 }],
            outputs: []
        };
        const props = { ...createProps(data), selected: true };

        render(
            <ReactFlowProvider>
                <ProcessNode {...props} />
            </ReactFlowProvider>
        );

        const dummyNodes = [{
            id: 'test-process',
            data: {
                run_cost: 0,
                inputs: [{ commodity: 'Water', qty: 1 }],
                outputs: []
            }
        }];

        const qtyInput = screen.getByLabelText('Input Qty 0');
        fireEvent.change(qtyInput, { target: { value: '5' } });

        expect(mockSetNodes).toHaveBeenCalled();
        const updateFn = mockSetNodes.mock.calls[0][0];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const result = (updateFn as any)(dummyNodes);
        expect(result[0].data.inputs[0].qty).toBe(5);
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

    it('does not deselect when clicking on buttons inside the selected node', () => {
        const data = {
            name: 'Process',
            run_cost: 10,
            run_cap: 100,
            inputs: [],
            outputs: []
        };
        const props = { ...createProps(data), selected: true };

        render(
            <ReactFlowProvider>
                <ProcessNode {...props} />
            </ReactFlowProvider>
        );

        // Click on the Add Output button
        const addOutputBtn = screen.getByLabelText('Add Output');
        fireEvent.click(addOutputBtn);

        // Verify calls don't set selected: false
        const calls = mockSetNodes.mock.calls;
        for (const call of calls) {
            const updater = call[0];
            const dummyNodes = [{ id: 'test-process', selected: true, data: { inputs: [] } }];
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const result = (updater as any)(dummyNodes);
            expect(result[0].selected).toBe(true);
        }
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
