import { describe, it, expect } from 'vitest';
import { handleConnection } from '../../utils/connectionLogic';
import { NodeType } from '../../domain/schema';
import type { Node, Edge, Connection } from 'reactflow';

describe('handleConnection', () => {
    it('propagates Source commodity to Sink', () => {
        const nodes: Node[] = [
            {
                id: 's1',
                type: NodeType.SOURCE,
                position: { x: 0, y: 0 },
                data: { commodity: 'Water', supply_cap: 100, unit_cost: 1 }
            },
            {
                id: 'k1',
                type: NodeType.SINK,
                position: { x: 100, y: 0 },
                data: { commodity: 'Empty', demand_cap: 0, unit_value: 0 }
            }
        ];
        const edges: Edge[] = [];
        const connection: Connection = { source: 's1', target: 'k1', sourceHandle: null, targetHandle: null };

        const result = handleConnection(nodes, edges, connection);

        const updatedSink = result.nodes.find(n => n.id === 'k1');
        expect(updatedSink?.data.commodity).toBe('Water');

        const newEdge = result.edges[0];
        expect(newEdge.data.commodity).toBe('Water');
    });

    it('propagates Process output to Process input', () => {
        const nodes: Node[] = [
            {
                id: 'p1',
                type: NodeType.PROCESS,
                position: { x: 0, y: 0 },
                data: {
                    run_cost: 1,
                    inputs: [],
                    outputs: [{ commodity: 'Steam', qty: 1 }]
                }
            },
            {
                id: 'p2',
                type: NodeType.PROCESS,
                position: { x: 100, y: 0 },
                data: {
                    run_cost: 1,
                    inputs: [{ commodity: 'Coal', qty: 1 }],
                    outputs: []
                }
            }
        ];
        const edges: Edge[] = [];
        const connection: Connection = { source: 'p1', target: 'p2', sourceHandle: null, targetHandle: null };

        const result = handleConnection(nodes, edges, connection);

        const updatedTarget = result.nodes.find(n => n.id === 'p2');
        // Should preserve existing 'Coal' and add 'Steam'
        expect(updatedTarget?.data.inputs).toHaveLength(2);
        expect(updatedTarget?.data.inputs[1].commodity).toBe('Steam');

        const newEdge = result.edges[0];
        expect(newEdge.data.commodity).toBe('Steam');
    });

    it('does not add duplicate inputs to Process', () => {
        const nodes: Node[] = [
            {
                id: 's1',
                type: NodeType.SOURCE,
                position: { x: 0, y: 0 },
                data: { commodity: 'Water', supply_cap: 100, unit_cost: 1 }
            },
            {
                id: 'p1',
                type: NodeType.PROCESS,
                position: { x: 0, y: 0 },
                data: {
                    run_cost: 1,
                    inputs: [{ commodity: 'Water', qty: 1 }],
                    outputs: []
                }
            },
        ];

        const edges: Edge[] = [];
        const connection: Connection = { source: 's1', target: 'p1', sourceHandle: null, targetHandle: null };

        const result = handleConnection(nodes, edges, connection);
        const updatedTarget = result.nodes.find(n => n.id === 'p1');

        // Should still be length 1
        expect(updatedTarget?.data.inputs).toHaveLength(1);
    });

    it('returns original state if source or target not found', () => {
        const nodes: Node[] = [];
        const edges: Edge[] = [];
        const connection: Connection = { source: 'missing', target: 'missing', sourceHandle: null, targetHandle: null };

        const result = handleConnection(nodes, edges, connection);
        expect(result.nodes).toBe(nodes);
        expect(result.edges).toBe(edges);
    });

    it('creates simple edge if no commodity to propagate', () => {
        const nodes: Node[] = [
            {
                id: 'p1',
                type: NodeType.PROCESS,
                position: { x: 0, y: 0 },
                data: { run_cost: 1, inputs: [], outputs: [] }
            },
            {
                id: 'k1',
                type: NodeType.SINK,
                position: { x: 100, y: 0 },
                data: { commodity: 'Empty', demand_cap: 0, unit_value: 0 }
            }
        ];
        const edges: Edge[] = [];
        const connection: Connection = { source: 'p1', target: 'k1', sourceHandle: null, targetHandle: null };

        const result = handleConnection(nodes, edges, connection);

        // Edge added but no commodity data
        expect(result.edges).toHaveLength(1);
        expect(result.edges[0].data?.commodity).toBeUndefined();
        // Target node unchanged
        const updatedSink = result.nodes.find(n => n.id === 'k1');
        expect(updatedSink?.data.commodity).toBe('Empty');
    });

    it('ignores non-target nodes during update', () => {
        const nodes: Node[] = [
            {
                id: 's1',
                type: NodeType.SOURCE,
                position: { x: 0, y: 0 },
                data: { commodity: 'Water', supply_cap: 100, unit_cost: 1 }
            },
            {
                id: 'other',
                type: NodeType.SINK,
                position: { x: 50, y: 50 },
                data: { commodity: 'Other', demand_cap: 0, unit_value: 0 }
            },
            {
                id: 'k1',
                type: NodeType.SINK,
                position: { x: 100, y: 0 },
                data: { commodity: 'Empty', demand_cap: 0, unit_value: 0 }
            }
        ];
        const edges: Edge[] = [];
        const connection: Connection = { source: 's1', target: 'k1', sourceHandle: null, targetHandle: null };

        const result = handleConnection(nodes, edges, connection);

        const otherNode = result.nodes.find(n => n.id === 'other');
        expect(otherNode).toBe(nodes[1]); // Should be same reference
    });

    it('does not update target if target type is not handled (e.g. Source)', () => {
        const nodes: Node[] = [
            {
                id: 's1',
                type: NodeType.SOURCE,
                position: { x: 0, y: 0 },
                data: { commodity: 'Water', supply_cap: 100, unit_cost: 1 }
            },
            {
                id: 's2',
                type: NodeType.SOURCE,
                position: { x: 100, y: 0 },
                data: { commodity: 'Other', supply_cap: 50, unit_cost: 1 }
            }
        ];
        const edges: Edge[] = [];
        const connection: Connection = { source: 's1', target: 's2', sourceHandle: null, targetHandle: null };

        const result = handleConnection(nodes, edges, connection);

        const targetNode = result.nodes.find(n => n.id === 's2');
        expect(targetNode).toBe(nodes[1]); // Should be same reference (unchanged)
        expect(result.edges[0].data.commodity).toBe('Water'); // Edge still created with commodity
    });

    it('handles Process node with undefined inputs (defensive)', () => {
        const nodes: Node[] = [
            {
                id: 's1',
                type: NodeType.SOURCE,
                position: { x: 0, y: 0 },
                data: { commodity: 'Water', supply_cap: 100, unit_cost: 1 }
            },
            {
                id: 'p1',
                type: NodeType.PROCESS,
                position: { x: 100, y: 0 },
                // @ts-ignore - forcing undefined inputs for coverage
                data: { run_cost: 1, outputs: [] }
            }
        ];
        const edges: Edge[] = [];
        const connection: Connection = { source: 's1', target: 'p1', sourceHandle: null, targetHandle: null };

        const result = handleConnection(nodes, edges, connection);
        const updatedTarget = result.nodes.find(n => n.id === 'p1');

        // Should initialize inputs array and add commodity
        expect(updatedTarget?.data.inputs).toHaveLength(1);
        expect(updatedTarget?.data.inputs[0].commodity).toBe('Water');
    });
});
