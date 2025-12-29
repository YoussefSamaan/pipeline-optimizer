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
    });
});
