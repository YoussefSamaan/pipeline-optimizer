import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import CustomEdge from '@/components/CustomEdge';
import { ReactFlowProvider, Position, useReactFlow } from 'reactflow';
import type { EdgeProps } from 'reactflow';
import type { EdgeSpec } from '@/domain/schema';

// Mock ReactFlow hooks and components
const mockSetEdges = vi.fn();

vi.mock('reactflow', async () => {
    const actual = await vi.importActual('reactflow');
    return {
        ...actual,
        useReactFlow: vi.fn(() => ({
            setEdges: mockSetEdges,
            getEdges: () => [], // Default to empty, tests can spy/override if needed or good enough for non-crash
        })),
        getBezierPath: () => ['M0 0 L10 10', 5, 5],
        BaseEdge: () => <div data-testid="base-edge" />,
        EdgeLabelRenderer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    };
});

describe('CustomEdge', () => {
    const data: EdgeSpec = {
        id: 'e1',
        u: 's1',
        v: 't1',
        commodity: 'Water',
        cap: 100,
        unit_cost: 5
    };

    const props: EdgeProps<EdgeSpec> = {
        id: 'e1',
        source: 's1',
        target: 't1',
        sourceX: 0,
        sourceY: 0,
        targetX: 100,
        targetY: 100,
        // Default to Horizontal for coverage
        sourcePosition: Position.Right,
        targetPosition: Position.Left,
        data,
        selected: false,
        animated: false,
        label: '',
        interactionWidth: 0,
        markerStart: '',
        markerEnd: '',
        style: {}
    };

    beforeEach(() => {
        mockSetEdges.mockClear();
    });

    it('renders edge data correctly in view mode', () => {
        render(
            <ReactFlowProvider>
                <CustomEdge {...props} />
            </ReactFlowProvider>
        );

        // Check if label data is present
        expect(screen.getByText('Water')).toBeInTheDocument();
        expect(screen.getByText('Cap: 100')).toBeInTheDocument();
        expect(screen.getByText('Cost: $5')).toBeInTheDocument();
    });

    it('switches to edit mode on click and updates changes', () => {
        render(
            <ReactFlowProvider>
                <CustomEdge {...props} />
            </ReactFlowProvider>
        );

        const label = screen.getByText('Water');
        // Click the container (parent of the label text)
        fireEvent.click(label.closest('div')!);

        // Inputs should appear
        const capInput = screen.getByDisplayValue('100');
        const costInput = screen.getByDisplayValue('5');
        expect(capInput).toBeInTheDocument();
        expect(costInput).toBeInTheDocument();

        // Change value
        fireEvent.change(costInput, { target: { value: '50' } });
        expect(mockSetEdges).toHaveBeenCalled();

        // Verify the updater function passed to setEdges covers the map logic
        const updateFn = mockSetEdges.mock.calls[0][0];
        const dummyEdges = [
            { id: 'e1', data: { commodity: 'Water', unit_cost: 2 } }, // Match ID
            { id: 'e2', data: { commodity: 'Steam', unit_cost: 1 } }  // Mismatch ID
        ];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const updatedEdges = updateFn(dummyEdges as any);

        // Check updated edge (e1)
        expect(updatedEdges[0].data.unit_cost).toBe(50);
        // Check unchanged edge (e2)
        expect(updatedEdges[1]).toBe(dummyEdges[1]);
    });

    it('exits edit mode when clicking outside', () => {
        render(
            <ReactFlowProvider>
                <CustomEdge {...props} />
            </ReactFlowProvider>
        );

        const label = screen.getByText('Water');
        // Enter edit mode
        fireEvent.click(label.closest('div')!);
        expect(screen.getByDisplayValue('100')).toBeInTheDocument();

        // Click outside (e.g., on document body)
        fireEvent.mouseDown(document.body);

        // Should return to view mode (inputs gone)
        expect(screen.queryByDisplayValue('100')).not.toBeInTheDocument();
        expect(screen.getByText('Cap: 100')).toBeInTheDocument();
    });

    it('handles empty inputs and missing data correctly', () => {
        const minimalProps = {
            ...props,
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            data: { ...data, commodity: undefined, cap: undefined, unit_cost: undefined } as any
        };

        render(
            <ReactFlowProvider>
                <CustomEdge {...minimalProps} />
            </ReactFlowProvider>
        );

        // View mode: should just show empty or minimal content?
        // Code: {data?.commodity && ...} -> if undefined, not shown.
        // We need to trigger edit mode to see inputs.
        // But how to click if no text?
        // The div is rendered regardless.
        // We can find by "Edge" text if commodity is undefined? 
        // Wait view mode logic:
        /*
          {data?.commodity && <div className="font-bold px-1">{data.commodity}</div>}
          {data?.cap !== undefined && <div className="text-gray-600">Cap: {data.cap}</div>}
          {data?.unit_cost !== undefined && <div className="text-gray-600">Cost: ${data.unit_cost}</div>}
        */
        // If all undefined, div is empty? 
        // We should probably check if it renders emptiness or just style.
        // But to click it, we can find by class or testid? 
        // Let's add testid to container in source if needed, or query by generic locator.

        // Actually, let's just make it editable by simulating click via container ref? 
        // Or finding the div.
        const edges = document.getElementsByClassName('nodrag nopan');
        expect(edges[0]).toBeInTheDocument();
        fireEvent.click(edges[0]);

        // Edit mode
        // Check fallback title
        expect(screen.getByText('Edge')).toBeInTheDocument();

        // Check empty inputs
        const inputs = screen.getAllByRole('spinbutton'); // type="number"
        const capInput = inputs[0];

        // Input should be empty
        expect(capInput).toHaveValue(null);

        // Change to 500
        fireEvent.change(capInput, { target: { value: '500' } });

        const updateFn = mockSetEdges.mock.calls[0][0];
        const dummy = [{ id: 'e1', data: { cap: 100 } }];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const result = updateFn(dummy as any);
        // Expect update to 500
        expect(result[0].data.cap).toBe(500);
    });

    it('handles clearing input values correctly', () => {
        render(
            <ReactFlowProvider>
                <CustomEdge {...props} />
            </ReactFlowProvider>
        );

        const edges = document.getElementsByClassName('nodrag nopan');
        fireEvent.click(edges[0]);

        const inputs = screen.getAllByRole('spinbutton');
        const capInput = inputs[0];

        // Ensure mock is clean
        mockSetEdges.mockClear();

        // Change to empty string
        fireEvent.change(capInput, { target: { value: '' } });

        expect(mockSetEdges).toHaveBeenCalled();

        const clearFn = mockSetEdges.mock.calls[0][0];
        const dummy = [{ id: 'e1', data: { cap: 100 } }];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const clearedResult = clearFn(dummy as any);
        expect(clearedResult[0].data.cap).toBeUndefined();

        // Clear cost
        const costInput = inputs[1];
        fireEvent.change(costInput, { target: { value: '' } });
        const clearCostFn = mockSetEdges.mock.calls[mockSetEdges.mock.calls.length - 1][0];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const clearedCostResult = clearCostFn(dummy as any);
        expect(clearedCostResult[0].data.unit_cost).toBeUndefined();
    });

    it('renders parallel edges with offset', () => {
        // Mock getEdges to return parallel edges
        const parallelEdges = [
            { id: 'e1', source: 's1', target: 't1', data: { commodity: 'Water' } },
            { id: 'e2', source: 's1', target: 't1', data: { commodity: 'Steam' } }
        ];

        // Override mock for this test
        vi.mocked(useReactFlow).mockReturnValue({
            setEdges: mockSetEdges,
            getEdges: () => parallelEdges,
            zoomIn: vi.fn(),
            zoomOut: vi.fn(),
            setZoom: vi.fn(),
            fitView: vi.fn(),
            toObject: vi.fn(),
            setNodes: vi.fn(),
            addNodes: vi.fn(),
            addEdges: vi.fn(),
            project: vi.fn(),
            screenToFlowPosition: vi.fn(),
            flowToScreenPosition: vi.fn(),
            getViewport: vi.fn(),
            setViewport: vi.fn(),
            getNodes: vi.fn(),
            getNode: vi.fn(),
            getEdge: vi.fn(),
            deleteElements: vi.fn(),
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } as any);

        render(
            <ReactFlowProvider>
                <CustomEdge {...props} id="e2" />
            </ReactFlowProvider>
        );

        expect(screen.getByText('Water')).toBeInTheDocument();
        const edges = document.getElementsByClassName('nodrag nopan');
        expect(edges.length).toBeGreaterThan(0);
    });

    it('renders parallel edges with vertical offset', () => {
        // Mock output for vertical config
        const verticalProps = { ...props, sourcePosition: Position.Bottom, targetPosition: Position.Top };

        const parallelEdges = [
            { id: 'e1', source: 's1', target: 't1', data: { commodity: 'Water' } },
            { id: 'e2', source: 's1', target: 't1', data: { commodity: 'Steam' } }
        ];

        vi.mocked(useReactFlow).mockReturnValue({
            setEdges: mockSetEdges,
            getEdges: () => parallelEdges,
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } as any);

        render(
            <ReactFlowProvider>
                <CustomEdge {...verticalProps} />
            </ReactFlowProvider>
        );

        // Assertions (just ensure no crash and elements present)
        expect(screen.getByText('Water')).toBeInTheDocument();
    });

    it('renders single edge using standard bezier', () => {
        // Mock getEdges to return just this edge
        vi.mocked(useReactFlow).mockReturnValue({
            setEdges: mockSetEdges,
            getEdges: () => [{ id: 'e1', source: 's1', target: 't1', data: { commodity: 'Water' } }],
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } as any);

        render(
            <ReactFlowProvider>
                <CustomEdge {...props} />
            </ReactFlowProvider>
        );

        expect(screen.getByText('Water')).toBeInTheDocument();
        const baseEdge = document.querySelector('[data-testid="base-edge"]'); // From mock
        expect(baseEdge).toBeInTheDocument();
    });
});
