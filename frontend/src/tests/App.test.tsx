// Basic test to verify the app renders without crashing
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { NodeType } from '@/domain/schema';

// Mock ResizeObserver
global.ResizeObserver = class ResizeObserver {
    observe() { }
    unobserve() { }
    disconnect() { }
};

// Define spies in outer scope so tests can access them
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mockNodes: any[] = [
    { id: '1', type: NodeType.SOURCE, position: { x: 0, y: 0 }, data: { commodity: 'Water' } }
];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mockEdges: any[] = [];
const mockAddNode = vi.fn();
const mockOnConnect = vi.fn();
const mockSolve = vi.fn();
const mockLoadExample = vi.fn();
const mockOnNodesChange = vi.fn();
const mockOnEdgesChange = vi.fn();

describe('App Component', () => {
    beforeEach(() => {
        vi.resetModules();
        mockAddNode.mockClear();
        mockOnConnect.mockClear();
        mockSolve.mockClear();
        mockUpdateNodeData.mockClear();

        // Mock flowStore
        vi.doMock('@/store/flowStore', () => ({
            useFlowStore: () => ({
                nodes: mockNodes,
                edges: mockEdges,
                addNode: mockAddNode,
                onConnect: mockOnConnect,
                solve: mockSolve,
                loadExample: mockLoadExample,
                onNodesChange: mockOnNodesChange,
                onEdgesChange: mockOnEdgesChange,
            }),
        }));

        // Mock ReactFlow
        vi.doMock('reactflow', async () => {
            const actual = await vi.importActual('reactflow');
            return {
                ...actual,
                __esModule: true,

                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                default: (props: any) => {
                    if (props.onConnect) {
                        // Expose onConnect to global scope for testing
                        // eslint-disable-next-line @typescript-eslint/no-explicit-any
                        (global as any).__mockReactFlowOnConnect = props.onConnect;
                    }
                    return (
                        <div className="react-flow" data-testid="rf-mock">
                            {props.children}
                        </div>
                    );
                },
                useReactFlow: () => ({
                    project: (pos: { x: number, y: number }) => pos,
                }),
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                ReactFlowProvider: (actual as any).ReactFlowProvider,
                Controls: () => <div>Controls</div>,
                Background: () => <div>Background</div>,
                Panel: ({ children }: { children: React.ReactNode }) => <div>{children}</div>
            };
        });

        // Mock OutputSelectionModal
        vi.doMock('@/components/OutputSelectionModal', () => ({
            default: ({ isOpen, outputs, onSelect, onCancel }: { isOpen: boolean; outputs: string[]; onSelect: (val: string) => void; onCancel: () => void }) => {
                if (!isOpen) return null;
                return (
                    <div data-testid="output-modal">
                        {outputs.map((o: string) => (
                            <button key={o} onClick={() => onSelect(o)}>
                                {o}
                            </button>
                        ))}
                        <button onClick={onCancel}>Cancel</button>
                    </div>
                );
            }
        }));
    });

    afterEach(() => {
        vi.doUnmock('@/components/OutputSelectionModal');
        vi.doUnmock('@/store/flowStore');
        vi.doUnmock('reactflow');
    });

    it('renders the main layout and buttons', async () => {
        const { default: App } = await import('@/App');
        render(<App />);
        expect(screen.getByText('+ Source')).toBeInTheDocument();
        expect(screen.getByText('+ Process')).toBeInTheDocument();
        expect(screen.getByText('+ Sink')).toBeInTheDocument();
        expect(screen.getByText('Solve')).toBeInTheDocument();
        expect(screen.getByText('Reformat')).toBeInTheDocument();
    });

    it('adds a new source node when clicking + Source', async () => {
        const { default: App } = await import('@/App');
        render(<App />);
        fireEvent.click(screen.getByText('+ Source'));
        expect(mockAddNode).toHaveBeenCalledWith(NodeType.SOURCE);
    });

    it('adds a new process node when clicking + Process', async () => {
        const { default: App } = await import('@/App');
        render(<App />);
        fireEvent.click(screen.getByText('+ Process'));
        expect(mockAddNode).toHaveBeenCalledWith(NodeType.PROCESS);
    });

    it('triggers solve when clicking Solve', async () => {
        const { default: App } = await import('@/App');
        render(<App />);
        fireEvent.click(screen.getByText('Solve'));
        expect(mockSolve).toHaveBeenCalled();
    });

    it('opens modal when connecting process node with multiple outputs', async () => {
        const { default: App } = await import('@/App');
        const { act } = await import('@testing-library/react');

        // Setup mock nodes
        mockNodes.length = 0;
        mockNodes.push({
            id: 'p_multi',
            type: NodeType.PROCESS,
            data: {
                outputs: [
                    { commodity: 'A', qty: 10 },
                    { commodity: 'B', qty: 20 }
                ]
            }
        });

        render(<App />);

        // Trigger connection
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const onConnect = (global as any).__mockReactFlowOnConnect;
        expect(onConnect).toBeDefined();

        await act(async () => {
            onConnect({ source: 'p_multi', target: 's1' });
        });

        // Use findBy to wait for re-render
        expect(await screen.findByTestId('output-modal')).toBeInTheDocument();
        expect(screen.getByText('A')).toBeInTheDocument();
        expect(screen.getByText('B')).toBeInTheDocument();

        // Select 'A'
        fireEvent.click(screen.getByText('A'));

        // Should call store onConnect with commodity
        expect(mockOnConnect).toHaveBeenCalledWith(
            expect.objectContaining({ source: 'p_multi', target: 's1' }),
            'A'
        );

        // Modal should close
        await act(async () => {
            // wait for state update
        });
        expect(screen.queryByTestId('output-modal')).not.toBeInTheDocument();
    });

    it('cancels connection when modal is cancelled', async () => {
        const { default: App } = await import('@/App');
        const { act } = await import('@testing-library/react');

        mockNodes.length = 0;
        mockNodes.push({
            id: 'p_multi',
            type: NodeType.PROCESS,
            data: {
                outputs: [
                    { commodity: 'A', qty: 10 },
                    { commodity: 'B', qty: 20 }
                ]
            }
        });

        render(<App />);

        // Trigger connection
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const onConnect = (global as any).__mockReactFlowOnConnect;

        await act(async () => {
            onConnect({ source: 'p_multi', target: 's1' });
        });

        // Click Cancel
        const cancelBtn = await screen.findByText('Cancel');
        fireEvent.click(cancelBtn);

        // Should NOT call store onConnect
        expect(mockOnConnect).not.toHaveBeenCalled();

        // Modal should close
        expect(screen.queryByTestId('output-modal')).not.toBeInTheDocument();
    });

    it('connects directly for single/no output nodes', async () => {
        const { default: App } = await import('@/App');
        const { act } = await import('@testing-library/react');

        mockNodes.length = 0;
        mockNodes.push({
            id: 's1',
            type: NodeType.SOURCE,
            data: { commodity: 'Water' }
        });

        render(<App />);

        // Trigger connection
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const onConnect = (global as any).__mockReactFlowOnConnect;

        await act(async () => {
            onConnect({ source: 's1', target: 't1' });
        });

        // Should call store onConnect directly
        expect(mockOnConnect).toHaveBeenCalledWith(
            expect.objectContaining({ source: 's1', target: 't1' })
        );
        // Modal should not open
        expect(screen.queryByTestId('output-modal')).not.toBeInTheDocument();
    });
});

const mockUpdateNodeData = vi.fn();
