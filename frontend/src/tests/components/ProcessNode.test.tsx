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
            }
        }),
    };
});

describe('ProcessNode', () => {
    beforeEach(() => {
        mockSetNodes.mockClear();
    });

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
        expect(screen.getByLabelText('Run Cost')).toHaveValue(15);
        expect(screen.getByLabelText('Run Cap')).toHaveValue(200);

        expect(screen.getByDisplayValue('Water')).toBeInTheDocument();
        expect(screen.getByDisplayValue('Steam')).toBeInTheDocument();
    });

    it('handles interactions', async () => {
        const data = {
            run_cost: 10,
            inputs: [{ commodity: 'In', qty: 1 }],
            outputs: []
        };

        render(
            <ReactFlowProvider>
                <ProcessNode {...createProps(data)} />
            </ReactFlowProvider>
        );

        // Test Scalar Update
        fireEvent.change(screen.getByLabelText('Run Cost'), { target: { value: '20' } });
        expect(mockSetNodes).toHaveBeenCalled();

        // Clear Run Cost
        fireEvent.change(screen.getByLabelText('Run Cost'), { target: { value: '' } });
        expect(mockSetNodes).toHaveBeenCalled();

        // Test Add Item
        const addButtons = screen.getAllByRole('button'); // + buttons
        fireEvent.click(addButtons[0]); // Add Input
        expect(mockSetNodes).toHaveBeenCalled();

        // Test Remove Item
        const removeButtons = screen.getAllByRole('button', { name: /remove/i });
        if (removeButtons.length > 0) {
            fireEvent.click(removeButtons[0]);
            expect(mockSetNodes).toHaveBeenCalled();
        } else {
            // Fallback if aria label not perfectly matching regex or if logic differs
            // Try finding by explicit label we added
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
        // Assuming second add button is for outputs or distinguished by aria-label/text
        // UI has two "Add Item" sections. 
        // Let's rely on button order or specific identifying classes/text if available.
        // ProcessNode has "Inputs" section with "Add" and "Outputs" section with "Add".
        // Let's find by text content if possible or assume second button.
        // Actually, let's verify finding by text '+'.

        // Simplest: Click all add buttons.
        // Or specific target.
        const outputAddBtn = addButtons[1]; // Assuming Inputs Add is 0, Outputs Add is 1
        if (outputAddBtn) {
            fireEvent.click(outputAddBtn);
            expect(mockSetNodes).toHaveBeenCalled();
        }

        // Test Update Output logic
        // We mocked data to have empty outputs initially?
        // Wait, initial props in this test case: outputs: []
        // We can't update output 0 if it doesn't exist.
        // But since we are mocking setNodes, the re-render with new data DOES NOT HAPPEN automatically unless we manually update props.
        // The mock setNodes just captures the update call.

        // So validation of "Update Output" requires specific setup where output exists.
        // Let's create a new render or assume we can trigger update on a non-existent item if Inputs existed? 
        // No, we should test with initial data that has outputs.
    });

    it('handles output interactions', () => {
        const data = {
            run_cost: 0,
            inputs: [],
            outputs: [{ commodity: 'Steam', qty: 1 }]
        };

        render(
            <ReactFlowProvider>
                <ProcessNode {...createProps(data)} />
            </ReactFlowProvider>
        );

        // Update Output Commodity
        const outputComm = screen.getByLabelText('Output Commodity 0');
        fireEvent.change(outputComm, { target: { value: 'Electricity' } });
        expect(mockSetNodes).toHaveBeenCalled();

        // Update Output Qty
        const outputQty = screen.getByLabelText('Output Qty 0');
        fireEvent.change(outputQty, { target: { value: '5' } });
        expect(mockSetNodes).toHaveBeenCalled();

        // Remove Output
        // Or find by label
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
        render(
            <ReactFlowProvider>
                <ProcessNode {...createProps({ run_cost: 0, inputs: [], outputs: [] })} />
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

        // Test robustness for updateList
        // Manually trigger the updateList logic via fireEvent on a node that we simulate has broken data?
        // Hard to simulate broken data in the component render without causing crash if component assumes data exists.
        // But the component uses `data.inputs` in rendering `map`. If inputs is undefined, `map` throws?
        // No, rendering handles it: `(data.inputs || []).map`.
        // So rendering is safe.
        // Let's test `onChange` of an item when inputs is undefined?
        // We can't render an item if inputs is undefined. 
        // So `updateList` can only be called if an item exists... which means inputs is not undefined.
        // Wait, line 26: `const list = [...(node.data[type] || [])];`
        // If we call `updateList`, it means we interacted with an input.
        // So `inputs` MUST exist for us to click/change it.
        // So `|| []` is unreachable loop?
        // UNLESS `data.inputs` was valid during render, but `setNodes` updater receives a *fresh* state where `inputs` is undefined?
        // This simulates concurrent update issues.
        // We can simulate this using the mockSetNodes call.

        // Let's reuse the logic we used for addItem, but for updateList.
        // First render valid node to get the inputs rendered.
        render(
            <ReactFlowProvider>
                <ProcessNode {...createProps({
                    run_cost: 0,
                    inputs: [{ commodity: 'W', qty: 1 }],
                    outputs: [{ commodity: 'S', qty: 1 }]
                })} />
            </ReactFlowProvider>
        );

        // Find input and trigger change
        const inputField = screen.getAllByRole('textbox')[0]; // Commodity input
        fireEvent.change(inputField, { target: { value: 'NewVal' } });

        const updateCall = mockSetNodes.mock.calls[mockSetNodes.mock.calls.length - 1][0];
        // Simulate broken state passed to updater
        const brokenNodeInput = { id: 'test-process', data: { run_cost: 0 } };
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const resUpdate = updateCall([brokenNodeInput] as any);
        // It should recreate inputs array with the update at index 0?
        // `list[index] = ...`. If list is [], list[0] sets it.
        expect(resUpdate[0].data.inputs).toBeDefined();
        expect(resUpdate[0].data.inputs[0].commodity).toBe('NewVal');

        // Test robustness for removeItem
        // Trigger remove on a node with broken data
        // We need to trigger the remove logic.
        const removeButtons = screen.getAllByRole('button', { name: /remove/i });
        // Assume first remove button corresponds to input 0 (which exists in render)
        if (removeButtons.length > 0) {
            fireEvent.click(removeButtons[0]);
            const removeCall = mockSetNodes.mock.calls[mockSetNodes.mock.calls.length - 1][0];
            const brokenNodeRemove = { id: 'test-process', data: { run_cost: 0 } };
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const resRemove = removeCall([brokenNodeRemove] as any);
            // Should handle missing inputs and result in empty inputs array (defensive)
            // Original logic: `const list = [...(node.data[type] || [])]; list.splice(index, 1);`
            // If list is [], splice does nothing. Result is [].
            expect(resRemove[0].data.inputs).toEqual([]);
        }
    });
});
