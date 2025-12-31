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
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let mockEdgesForTest: any[] | null = null;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let capturedOnEdgesDelete: any;

vi.mock('reactflow', async () => {
    const actual = await vi.importActual('reactflow');
    return {
        ...actual,
        __esModule: true,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        default: (props: any) => {
            capturedOnConnect = props.onConnect;
            capturedOnEdgesDelete = props.onEdgesDelete;
            if (props.onConnect) {
                mockOnConnect.mockImplementation(props.onConnect);
            }
            return <div className="react-flow" data-testid="rf-mock">{props.children}</div>;
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        useNodesState: (initial: any) => [mockNodesForTest || initial, mockSetNodes, vi.fn()],
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        useEdgesState: (initial: any) => [mockEdgesForTest || initial, mockSetEdges, vi.fn()],
        // Mock useReactFlow
        useReactFlow: () => ({
            project: (pos: { x: number, y: number }) => pos, // Simple identity for testing
        }),
        ReactFlowProvider: actual.ReactFlowProvider,
        Controls: () => <div>Controls</div>,
        Background: () => <div>Background</div>,
        Panel: ({ children }: { children: React.ReactNode }) => <div>{children}</div>
    };
});
describe('App Component', () => {
    beforeEach(() => {
        mockNodesForTest = null;
        mockEdgesForTest = null;
        mockSetNodes.mockClear();
        mockSetEdges.mockClear();
        mockOnConnect.mockClear();
        capturedOnEdgesDelete = null;
    });

    it('renders the main layout and buttons', () => {
        render(<App />);
        expect(screen.getByText('+ Source')).toBeInTheDocument();
        expect(screen.getByText('+ Process')).toBeInTheDocument();
        expect(screen.getByText('+ Sink')).toBeInTheDocument();
    });

    it('adds a new source node when clicking + Source', async () => {
        // Mock crypto.randomUUID
        Object.defineProperty(global, 'crypto', {
            value: {
                randomUUID: () => 'test-uuid-source'
            },
            writable: true
        });

        render(<App />);
        const btn = screen.getByText('+ Source');
        fireEvent.click(btn);

        expect(mockSetNodes).toHaveBeenCalled();
        // Check if the updater was called with a new node
        const updater = mockSetNodes.mock.calls[0][0];
        // initialNodes is the default state if mockNodesForTest is null
        // But since `useNodesState` mock returns [initial, mockSetNodes], the updater usually takes `(prev) => prev.concat(...)`
        // Wait, in App.tsx: setNodes((nds) => nds.concat(newNode));
        // So updater should be a function.
        expect(typeof updater).toBe('function');

        // Simulate the update
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const prevNodes: any[] = [];
        const newNodes = updater(prevNodes);
        expect(newNodes).toHaveLength(1);
        expect(newNodes[0].type).toBe(NodeType.SOURCE);
        expect(newNodes[0].id).toBe('test-u');
        expect(newNodes[0].data.name).toBe('Source - test-u');
    });

    it('adds a new process node when clicking + Process', () => {
        Object.defineProperty(global, 'crypto', {
            value: { randomUUID: () => 'process-uuid' },
            writable: true
        });
        render(<App />);
        fireEvent.click(screen.getByText('+ Process'));
        expect(mockSetNodes).toHaveBeenCalled();
        const updater = mockSetNodes.mock.calls[0][0];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const newNodes = (updater as any)([]);
        expect(newNodes[0].type).toBe(NodeType.PROCESS);
        expect(newNodes[0].data.name).toBe('Process - proces');
    });

    it('adds a new sink node when clicking + Sink', () => {
        Object.defineProperty(global, 'crypto', {
            value: { randomUUID: () => 'sink-uuid-test' },
            writable: true
        });
        render(<App />);
        fireEvent.click(screen.getByText('+ Sink'));
        expect(mockSetNodes).toHaveBeenCalled();
        const updater = mockSetNodes.mock.calls[0][0];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const newNodes = (updater as any)([]);
        expect(newNodes[0].type).toBe(NodeType.SINK);
        expect(newNodes[0].data.name).toBe('Sink - sink-u');
    });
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

    it('removes input from process node when connected edge is deleted', async () => {
        // Setup nodes and edges
        const processNode = {
            id: 'p1',
            type: NodeType.PROCESS,
            position: { x: 0, y: 0 },
            data: {
                inputs: [{ commodity: 'Water', qty: 10 }]
            }
        };

        const edge = {
            id: 'e1',
            source: 's1',
            target: 'p1',
            data: { commodity: 'Water' }
        };

        // Mock hooks return values
        mockNodesForTest = [processNode];
        mockEdgesForTest = [edge];

        // Render App
        render(<App />);

        // Trigger onEdgesDelete
        expect(capturedOnEdgesDelete).toBeDefined();
        act(() => {
            capturedOnEdgesDelete([edge]);
        });

        // Verify setNodes called
        expect(mockSetNodes).toHaveBeenCalled();
        const updater = mockSetNodes.mock.calls[0][0];

        // Simulate updater
        const currentNodes = [processNode];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const newNodes = (updater as any)(currentNodes);

        // Check input removed
        const newInputs = newNodes[0].data.inputs || [];
        expect(newInputs).toHaveLength(0);
    });

    it('retains inputs from remaining edges when one edge is deleted', () => {
        const processNode = {
            id: 'p1',
            type: NodeType.PROCESS,
            data: {
                inputs: [
                    { commodity: 'Water', qty: 10 },
                    { commodity: 'Gas', qty: 5 }
                ]
            }
        };

        const edgeToDelete = { id: 'e1', source: 's1', target: 'p1', data: { commodity: 'Water' } };
        const edgeToKeep = { id: 'e2', source: 's2', target: 'p1', data: { commodity: 'Gas' } };
        const unaffectedNode = { id: 's1', type: NodeType.SOURCE, data: {} };

        mockNodesForTest = [processNode];
        mockEdgesForTest = [edgeToDelete, edgeToKeep];

        render(<App />);

        act(() => {
            capturedOnEdgesDelete([edgeToDelete]);
        });

        const updater = mockSetNodes.mock.calls[0][0];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const newNodes = (updater as any)([processNode, unaffectedNode]);

        // Should keep Gas, remove Water
        const newInputs = newNodes[0].data.inputs;
        expect(newInputs).toHaveLength(1);
        expect(newInputs[0].commodity).toBe('Gas');

        // Check unaffected node
        expect(newNodes[1]).toBe(unaffectedNode);
    });
});
