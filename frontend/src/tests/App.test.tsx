// Basic test to verify the app renders without crashing
import { render, screen, act, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import App from '@/App';
import { NodeType } from '@/domain/schema';

// Mock ResizeObserver
global.ResizeObserver = class ResizeObserver {
    observe() { }
    unobserve() { }
    disconnect() { }
};

// Mock OutputSelectionModal
vi.mock('@/components/OutputSelectionModal', () => ({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    default: ({ isOpen, onSelect }: any) => isOpen ? (
        <div data-testid="output-modal">
            <button onClick={() => onSelect('A')}>Select A</button>
        </div>
    ) : null,
}));

// Mock ReactFlow
const mockOnConnect = vi.fn();
// Mock setState functions
const mockSetNodes = vi.fn();
const mockSetEdges = vi.fn();

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let capturedOnConnect: any;

// Variable to control the nodes returned by useNodesState for specific tests
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let mockNodesForTest: any[] | null = null;

vi.mock('reactflow', async () => {
    const actual = await vi.importActual('reactflow');
    return {
        ...actual,
        __esModule: true,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        default: (props: any) => {
            capturedOnConnect = props.onConnect;
            if (props.onConnect) {
                mockOnConnect.mockImplementation(props.onConnect);
            }
            return <div className="react-flow" data-testid="rf-mock">{props.children}</div>;
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        useNodesState: (initial: any) => [mockNodesForTest || initial, mockSetNodes, vi.fn()],
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        useEdgesState: (initial: any) => [initial, mockSetEdges, vi.fn()],
        ReactFlowProvider: actual.ReactFlowProvider,
        Controls: () => <div>Controls</div>,
        Background: () => <div>Background</div>,
    };
});


describe('App Integration', () => {
    // Reset mockNodesForTest before each test to ensure isolation
    beforeEach(() => {
        mockNodesForTest = null;
        mockSetNodes.mockClear();
        mockSetEdges.mockClear();
        mockOnConnect.mockClear();
    });

    it('renders the React Flow canvas', () => {
        render(<App />);
        expect(screen.getByTestId('rf-mock')).toBeInTheDocument();
    });

    it('handles regular connection events', () => {
        render(<App />);

        act(() => {
            // Source 1 is single output (Water)
            capturedOnConnect({ source: '1', target: '3', sourceHandle: null, targetHandle: null });
        });

        // Should call logic and update nodes/edges
        expect(mockSetNodes).toHaveBeenCalled();
        expect(screen.queryByTestId('output-modal')).not.toBeInTheDocument();
    });

    it('opens modal for multi-output process node connection', async () => {
        // Define a node with multiple outputs for this test
        const multiOutputNode = {
            id: 'multi-output-process',
            type: NodeType.PROCESS,
            position: { x: 0, y: 0 }, // Required by ReactFlow
            data: {
                label: 'Multi-Output Process',
                outputs: [{ commodity: 'A', qty: 1 }, { commodity: 'B', qty: 1 }]
            }
        };

        // Define a target node
        const targetNode = {
            id: 'target-node',
            type: NodeType.SINK,
            position: { x: 100, y: 100 },
            data: { label: 'Target Sink' }
        };

        // Set mockNodesForTest to return our custom nodes for this test
        mockNodesForTest = [multiOutputNode, targetNode];

        render(<App />);

        // Simulate connecting the multi-output process node to the target node
        act(() => {
            capturedOnConnect({
                source: multiOutputNode.id,
                target: targetNode.id,
                sourceHandle: null,
                targetHandle: null
            });
        });

        // Expect the output selection modal to be open
        expect(screen.getByTestId('output-modal')).toBeInTheDocument();

        // Simulate selecting an output (e.g., 'A')
        act(() => {
            fireEvent.click(screen.getByText('Select A'));
        });

        // After selection, the modal should close
        expect(screen.queryByTestId('output-modal')).not.toBeInTheDocument();

        // Verify that setNodes and setEdges were called
        expect(mockSetNodes).toHaveBeenCalled();
        expect(mockSetEdges).toHaveBeenCalled();

        // Verify edge creation logic calls updater
        const setEdgesCalls = mockSetEdges.mock.calls;
        const lastSetEdgesCall = setEdgesCalls[setEdgesCalls.length - 1];
        // The updater might be a function `(eds) => ...` or value. 
        // handleConnection returns { nodes, edges }, and App.tsx calls setEdges(newEdges).
        // Since handleConnection logic creates a new array, App.tsx passes that array.
        // Wait, App.tsx implementation:
        // const { nodes: newNodes, edges: newEdges } = handleConnection(...)
        // setNodes(newNodes);
        // setEdges(newEdges);
        // It does NOT pass a callback updater like `setEdges(es => ...)`?
        // Let's check App.tsx.
        // `setNodes(newNodes); setEdges(newEdges);`
        // So it passes the array directly.

        const edgesArg = lastSetEdgesCall[0];
        // We expect edgesArg to be an array containing the new edge
        expect(edgesArg).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    source: multiOutputNode.id,
                    target: targetNode.id,
                    data: expect.objectContaining({ commodity: 'A' })
                })
            ])
        );
    });
});

