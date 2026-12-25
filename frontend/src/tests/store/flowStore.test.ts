import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { useFlowStore } from '@/store/flowStore';
import { NodeType, SolveStatus, type SolveResult } from '@/domain/schema';

// Mock fetch
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('flowStore', () => {
    beforeEach(() => {
        useFlowStore.setState({ nodes: [], edges: [] });
        mockFetch.mockReset();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('adds a node', () => {
        const { addNode } = useFlowStore.getState();
        addNode(NodeType.SOURCE);
        const { nodes } = useFlowStore.getState();
        expect(nodes).toHaveLength(1);
        expect(nodes[0].type).toBe(NodeType.SOURCE);
    });

    it('handles connection', () => {
        const { onConnect } = useFlowStore.getState();

        useFlowStore.setState({
            nodes: [
                { id: '1', type: NodeType.SOURCE, position: { x: 0, y: 0 }, data: { commodity: 'Water' } },
                { id: '2', type: NodeType.PROCESS, position: { x: 100, y: 0 }, data: { inputs: [] } }
            ]
        });

        onConnect({ source: '1', target: '2', sourceHandle: null, targetHandle: null });

        const { edges, nodes } = useFlowStore.getState();
        expect(edges).toHaveLength(1);
        expect(edges[0].data.commodity).toBe('Water');
        // Check input added to process
        expect(nodes[1].data.inputs).toHaveLength(1);
        expect(nodes[1].data.inputs[0].commodity).toBe('Water');
    });

    it('removes input from process node when connected edge is deleted via onEdgesChange', () => {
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

        useFlowStore.setState({
            nodes: [processNode],
            edges: [edge]
        });

        const { onEdgesChange } = useFlowStore.getState();
        onEdgesChange([{ id: 'e1', type: 'remove' }]);

        const { nodes, edges } = useFlowStore.getState();
        expect(edges).toHaveLength(0);
        expect(nodes[0].data.inputs).toHaveLength(0);
    });

    it('retains inputs from remaining edges when one edge is deleted', () => {
        const processNode = {
            id: 'p1',
            type: NodeType.PROCESS,
            position: { x: 0, y: 0 },
            data: {
                inputs: [
                    { commodity: 'Water', qty: 10 },
                    { commodity: 'Gas', qty: 5 }
                ]
            }
        };
        const edgeToDelete = { id: 'e1', source: 's1', target: 'p1', data: { commodity: 'Water' } };
        const edgeToKeep = { id: 'e2', source: 's2', target: 'p1', data: { commodity: 'Gas' } };

        useFlowStore.setState({
            nodes: [processNode],
            edges: [edgeToDelete, edgeToKeep]
        });

        const { onEdgesChange } = useFlowStore.getState();
        onEdgesChange([{ id: 'e1', type: 'remove' }]);

        const { nodes } = useFlowStore.getState();
        const newInputs = nodes[0].data.inputs;
        expect(newInputs).toHaveLength(1);
        expect(newInputs[0].commodity).toBe('Gas');
    });

    it('loadExample loads nodes and edges', () => {
        const { loadExample } = useFlowStore.getState();
        // Assuming 'Basic Factory' exists in your examples
        loadExample('Basic Chain');
        const { nodes, edges } = useFlowStore.getState();
        expect(nodes.length).toBeGreaterThan(0);
        expect(edges.length).toBeGreaterThan(0);
    });

    it('shows feasible profit without claiming optimality', async () => {
        mockFetch.mockResolvedValueOnce({
            ok: true,
            json: async () => ({ status: SolveStatus.FEASIBLE, objective_value: 75 })
        });
        const alertMock = vi.spyOn(window, 'alert').mockImplementation(() => { });
        await useFlowStore.getState().solve();
        expect(alertMock).toHaveBeenCalledWith('Feasible plan. A higher profit may be possible. Profit: $75.00');
    });

    it('shows the solver explanation when no plan exists', async () => {
        mockFetch.mockResolvedValueOnce({
            ok: true,
            json: async () => ({ status: SolveStatus.INFEASIBLE, objective_value: null, message: 'Model is infeasible.' })
        });
        const alertMock = vi.spyOn(window, 'alert').mockImplementation(() => { });
        await useFlowStore.getState().solve();
        expect(alertMock).toHaveBeenCalledWith('Model is infeasible.');
    });

    it('solve - handles successful optimal solution', async () => {
        useFlowStore.setState({
            nodes: [
                { id: 'p1', type: NodeType.PROCESS, data: { name: 'P1', run_cost: 0, inputs: [], outputs: [] }, position: { x: 0, y: 0 } }
            ],
            edges: []
        });

        const mockResult: SolveResult = {
            status: SolveStatus.OPTIMAL,
            objective_value: 100,
            edge_flows: {},
            process_runs: { 'p1': 10 },
            sink_delivered: {},
            tight_constraints: []
        };

        mockFetch.mockResolvedValueOnce({
            ok: true,
            json: async () => mockResult
        });

        const alertMock = vi.spyOn(window, 'alert').mockImplementation(() => { });

        await useFlowStore.getState().solve();

        expect(mockFetch).toHaveBeenCalledTimes(1);
        const nodes = useFlowStore.getState().nodes;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        expect((nodes[0].data as any).run_qty).toBe(10);
        expect(alertMock).toHaveBeenCalledWith('Solve successful! Profit: $100.00');
    });

    it('solve - handles api error', async () => {
        mockFetch.mockResolvedValueOnce({
            ok: false,
            statusText: 'Bad Request',
            json: async () => ({ detail: 'Invalid Graph' })
        });
        const alertMock = vi.spyOn(window, 'alert').mockImplementation(() => { });
        vi.spyOn(console, 'error').mockImplementation(() => { });

        await useFlowStore.getState().solve();

        expect(alertMock).toHaveBeenCalledWith('Solve failed: Invalid Graph');
    });

    it('solve - handles api error with complex detail (array)', async () => {
        mockFetch.mockResolvedValueOnce({
            ok: false,
            json: async () => ({ detail: [{ msg: 'Error1' }] })
        });
        const alertMock = vi.spyOn(window, 'alert').mockImplementation(() => { });
        vi.spyOn(console, 'error').mockImplementation(() => { });

        await useFlowStore.getState().solve();

        const expectedMsg = JSON.stringify([{ msg: 'Error1' }], null, 2);
        expect(alertMock).toHaveBeenCalledWith(`Solve failed: ${expectedMsg}`);
    });

    it('solve - handles network error', async () => {
        mockFetch.mockRejectedValueOnce(new Error('Network Error'));
        const alertMock = vi.spyOn(window, 'alert').mockImplementation(() => { });
        vi.spyOn(console, 'error').mockImplementation(() => { });

        await useFlowStore.getState().solve();

        expect(alertMock).toHaveBeenCalledWith('Error solving graph');
    });

    it('solve - updates sink and edge flows correctly', async () => {
        useFlowStore.setState({
            nodes: [
                { id: 'source1', type: NodeType.SOURCE, data: { name: 'S1', commodity: 'X', supply_cap: 100, unit_cost: 10 }, position: { x: 0, y: 0 } },
                { id: 'sink1', type: NodeType.SINK, data: { name: 'K1', commodity: 'X', demand_cap: 100, unit_value: 20 }, position: { x: 100, y: 0 } }
            ],
            edges: [
                { id: 'e1', source: 'source1', target: 'sink1', data: { commodity: 'X', cap: 50, unit_cost: 0 } }
            ]
        });

        const mockResult: SolveResult = {
            status: SolveStatus.OPTIMAL,
            objective_value: 500,
            edge_flows: { 'e1': 50 },
            process_runs: {},
            sink_delivered: { 'sink1': 50 },
            tight_constraints: []
        };

        mockFetch.mockResolvedValueOnce({
            ok: true,
            json: async () => mockResult
        });

        const alertMock = vi.spyOn(window, 'alert').mockImplementation(() => { });

        await useFlowStore.getState().solve();

        const { nodes, edges } = useFlowStore.getState();

        // Check Sink update
        const sinkNode = nodes.find(n => n.id === 'sink1');
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        expect((sinkNode?.data as any).delivered_qty).toBe(50);

        // Check Edge update
        const edge = edges.find(e => e.id === 'e1');
        expect(edge?.data.flow).toBe(50);

        expect(alertMock).toHaveBeenCalledWith('Solve successful! Profit: $500.00');
    });
});

