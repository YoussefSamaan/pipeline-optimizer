
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import SourceNode from '@/components/SourceNode';
import SinkNode from '@/components/SinkNode';
import ProcessNode from '@/components/ProcessNode';
import { ReactFlowProvider } from 'reactflow';
import { NodeType } from '@/domain/schema';

// Mock ReactFlow hooks
const mockSetNodes = vi.fn();
const mockSetEdges = vi.fn();
const mockGetNodes = vi.fn().mockReturnValue([]);
const mockGetEdges = vi.fn().mockReturnValue([]);

vi.mock('reactflow', async () => {
    const actual = await vi.importActual('reactflow');
    return {
        ...actual,
        useReactFlow: () => ({
            setNodes: mockSetNodes,
            setEdges: mockSetEdges,
            getNodes: mockGetNodes,
            getEdges: mockGetEdges
        }),
    };
});

describe('Node Coverage Tests', () => {
    it('SourceNode renders fallback text when commodity is empty', () => {
        const props = {
            id: 's1',
            data: { commodity: '', name: 'S1', supply_cap: 10, unit_cost: 0 },
            selected: false,
            zIndex: 0,
            isConnectable: true,
            xPos: 0,
            yPos: 0,
            dragging: false,
            type: NodeType.SOURCE
        };
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        render(<ReactFlowProvider><SourceNode {...props as any} /></ReactFlowProvider>);
        expect(screen.getByText('Empty')).toBeInTheDocument();
    });

    it('SinkNode renders delivered_qty when present', () => {
        const props = {
            id: 'k1',
            data: { commodity: 'X', name: 'K1', demand_cap: 10, unit_value: 0, delivered_qty: 5 },
            selected: false,
            zIndex: 0,
            isConnectable: true,
            xPos: 0,
            yPos: 0,
            dragging: false,
            type: NodeType.SINK
        };
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        render(<ReactFlowProvider><SinkNode {...props as any} /></ReactFlowProvider>);
        expect(screen.getByText(/Del: 5 \/ 10/)).toBeInTheDocument();
    });

    it('ProcessNode renders run_qty when present', () => {
        const props = {
            id: 'p1',
            data: {
                name: 'P1',
                run_cost: 0,
                inputs: [],
                outputs: [],
                run_qty: 20,
                run_cap: 100
            },
            selected: false,
            zIndex: 0,
            isConnectable: true,
            xPos: 0,
            yPos: 0,
            dragging: false,
            type: NodeType.PROCESS
        };
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        render(<ReactFlowProvider><ProcessNode {...props as any} /></ReactFlowProvider>);
        expect(screen.getByText(/Run: 20 \/ 100/)).toBeInTheDocument();
    });

    it('ProcessNode handles empty inputs/outputs defensively', () => {
        const props = {
            id: 'p1',
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            data: { name: 'P1', run_cost: 0, inputs: undefined, outputs: undefined } as any,
            selected: false,
            zIndex: 0,
            isConnectable: true,
            xPos: 0,
            yPos: 0,
            dragging: false,
            type: NodeType.PROCESS
        };
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        render(<ReactFlowProvider><ProcessNode {...props as any} /></ReactFlowProvider>);
        // Should not crash and show '-'
        // Text is "In: -" or "Out: -"
        const inDash = screen.getByText(/In: -/);
        const outDash = screen.getByText(/Out: -/);
        expect(inDash).toBeInTheDocument();
        expect(outDash).toBeInTheDocument();
    });

    it('ProcessNode updates output commodity triggering propagation', () => {
        const props = {
            id: 'p1',
            data: {
                name: 'P1',
                run_cost: 0,
                inputs: [],
                outputs: [{ commodity: 'A', qty: 10 }]
            },
            selected: true, // Selected to show inputs
            zIndex: 0,
            isConnectable: true,
            xPos: 0,
            yPos: 0,
            dragging: false,
            type: NodeType.PROCESS
        };
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        render(<ReactFlowProvider><ProcessNode {...props as any} /></ReactFlowProvider>);

        const inputs = screen.getAllByRole('textbox');
        const outputInput = inputs.find(i => (i as HTMLInputElement).value === 'A');
        expect(outputInput).toBeDefined();

        fireEvent.change(outputInput!, { target: { value: 'B' } });

        // Should trigger setNodes/setEdges (via propagateCommodityRename)
        expect(mockSetNodes).toHaveBeenCalled();
        expect(mockSetEdges).toHaveBeenCalled();
    });

    it('ProcessNode handles defensive updaters (undedined lists)', () => {
        const props = {
            id: 'p1',
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            data: { name: 'P1', run_cost: 0, inputs: undefined, outputs: undefined } as any,
            selected: true,
            zIndex: 0,
            isConnectable: true,
            xPos: 0,
            yPos: 0,
            dragging: false,
            type: NodeType.PROCESS
        };
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        render(<ReactFlowProvider><ProcessNode {...props as any} /></ReactFlowProvider>);

        // Add item to outputs
        const addBtn = screen.getByLabelText('Add Output');
        fireEvent.click(addBtn);
        // Should call setNodes with new list
        expect(mockSetNodes).toHaveBeenCalled();
    });

    it('ProcessNode handles run_cost invalid input', () => {
        const props = {
            id: 'p1',
            data: { name: 'P1', run_cost: 10, inputs: [], outputs: [] },
            selected: true,
            zIndex: 0,
            isConnectable: true,
            xPos: 0,
            yPos: 0,
            dragging: false,
            type: NodeType.PROCESS
        };
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        render(<ReactFlowProvider><ProcessNode {...props as any} /></ReactFlowProvider>);

        const costInput = screen.getByLabelText('Run Cost');
        fireEvent.change(costInput, { target: { value: '' } }); // Parsing fail -> 0

        const updateFn = mockSetNodes.mock.calls[mockSetNodes.mock.calls.length - 1][0];
        const dummy = [{ id: 'p1', data: { run_cost: 10 } }];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const res = updateFn(dummy as any);
        expect(res[0].data.run_cost).toBe(0);
    });

    it('SinkNode renders empty state', () => {
        const props = {
            id: 'k1',
            data: { commodity: '', name: 'K1', demand_cap: 10, unit_value: 0 }, // Empty commodity
            selected: false,
            zIndex: 0,
            isConnectable: true,
            xPos: 0,
            yPos: 0,
            dragging: false,
            type: NodeType.SINK
        };
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        render(<ReactFlowProvider><SinkNode {...props as any} /></ReactFlowProvider>);
        expect(screen.getByText('Empty')).toBeInTheDocument();
    });

    it('ProcessNode updates input qty', () => {
        const props = {
            id: 'p1',
            data: { name: 'P1', run_cost: 0, inputs: [{ commodity: 'A', qty: 10 }], outputs: [] },
            selected: true,
            zIndex: 0,
            isConnectable: true,
            xPos: 0,
            yPos: 0,
            dragging: false,
            type: NodeType.PROCESS
        };
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        render(<ReactFlowProvider><ProcessNode {...props as any} /></ReactFlowProvider>);

        const qtyInputs = screen.getAllByRole('spinbutton'); // number inputs
        const inputQty = qtyInputs.find(i => (i as HTMLInputElement).value === '10');

        fireEvent.change(inputQty!, { target: { value: '20' } });

        // Should update list
        expect(mockSetNodes).toHaveBeenCalled();
        const updateFn = mockSetNodes.mock.calls[mockSetNodes.mock.calls.length - 1][0];
        const dummy = [{ id: 'p1', data: { inputs: [{ commodity: 'A', qty: 10 }] } }];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const res = updateFn(dummy as any);
        expect(res[0].data.inputs[0].qty).toBe(20);
    });

    it('ProcessNode removes output item', () => {
        const props = {
            id: 'p1',
            data: { name: 'P1', run_cost: 0, inputs: [], outputs: [{ commodity: 'A', qty: 10 }] },
            selected: true,
            zIndex: 0,
            isConnectable: true,
            xPos: 0,
            yPos: 0,
            dragging: false,
            type: NodeType.PROCESS
        };
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        render(<ReactFlowProvider><ProcessNode {...props as any} /></ReactFlowProvider>);

        const removeBtn = screen.getByLabelText('Remove Output 0');
        fireEvent.click(removeBtn);

        expect(mockSetNodes).toHaveBeenCalled();
        const updateFn = mockSetNodes.mock.calls[mockSetNodes.mock.calls.length - 1][0];
        const dummy = [{ id: 'p1', data: { outputs: [{ commodity: 'A', qty: 10 }] } }];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const res = updateFn(dummy as any);
        expect(res[0].data.outputs).toHaveLength(0);
    });
});
