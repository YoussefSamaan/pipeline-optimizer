import { describe, it, expect } from 'vitest';
import { handleConnection } from '@/utils/connectionLogic';
import { NodeType } from '@/domain/schema';
import type { ProcessData } from '@/domain/schema';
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

    it('allows parallel edges for different commodities but prevents duplicates', () => {
        const nodes: Node[] = [
            { id: 's1', type: NodeType.SOURCE, position: { x: 0, y: 0 }, data: { commodity: 'Water', supply_cap: 100, unit_cost: 1 } },
            { id: 'k1', type: NodeType.SINK, position: { x: 100, y: 0 }, data: { commodity: 'Empty', demand_cap: 0, unit_value: 0 } }
        ];

        // Existing edge carrying Water
        const existingEdge: Edge = {
            id: 'e1',
            source: 's1',
            target: 'k1',
            type: 'custom',
            data: { commodity: 'Water' }
        };

        const edges = [existingEdge];

        // 1. Try connecting Water again -> Should return same edges (no duplicate)
        const connSame = { source: 's1', target: 'k1', sourceHandle: null, targetHandle: null };
        const resSame = handleConnection(nodes, edges, connSame, 'Water');
        expect(resSame.edges.length).toBe(1);

        // 2. Try connecting Steam (Different commodity)
        const pNodes: Node[] = [
            {
                id: 'p1',
                type: NodeType.PROCESS,
                position: { x: 0, y: 0 },
                data: {
                    run_cost: 0,
                    inputs: [],
                    outputs: [
                        { commodity: 'Water', qty: 1 },
                        { commodity: 'Steam', qty: 1 }
                    ]
                }
            },
            { id: 'k1', type: NodeType.SINK, position: { x: 100, y: 0 }, data: { commodity: '', demand_cap: 0, unit_value: 0 } }
        ];

        const edgeWater: Edge = {
            id: 'ew',
            source: 'p1',
            target: 'k1',
            type: 'custom',
            data: { commodity: 'Water' }
        };
        const pEdges = [edgeWater];

        // Connect Steam
        const connSteam = { source: 'p1', target: 'k1', sourceHandle: null, targetHandle: null };
        const resSteam = handleConnection(pNodes, pEdges, connSteam, 'Steam');

        expect(resSteam.edges.length).toBe(2);
        expect(resSteam.edges[1].data.commodity).toBe('Steam');
        expect(resSteam.edges[1].id).not.toBe(edgeWater.id);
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
                data: { run_cost: 1, outputs: [] } as unknown as ProcessData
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

    it('uses selectedCommodity if provided', () => {
        const nodes: Node[] = [
            {
                id: 'p1',
                type: NodeType.PROCESS,
                position: { x: 0, y: 0 },
                data: {
                    run_cost: 1,
                    inputs: [],
                    outputs: [
                        { commodity: 'A', qty: 1 },
                        { commodity: 'B', qty: 1 }
                    ]
                }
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

        const result = handleConnection(nodes, edges, connection, 'B');

        const updatedSink = result.nodes.find(n => n.id === 'k1');
        expect(updatedSink?.data.commodity).toBe('B');
        expect(result.edges[0].data.commodity).toBe('B');
    });

    it('defaults to first output if selectedCommodity not provided', () => {
        const nodes: Node[] = [
            {
                id: 'p1',
                type: NodeType.PROCESS,
                position: { x: 0, y: 0 },
                data: {
                    run_cost: 1,
                    inputs: [],
                    outputs: [
                        { commodity: 'A', qty: 1 },
                        { commodity: 'B', qty: 1 }
                    ]
                }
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

        expect(result.edges[0].data.commodity).toBe('A');
    });

    it('returns early if connection source or target is missing', () => {
        const nodes: Node[] = [];
        const edges: Edge[] = [];

        // Case 1: Both undefined
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        let invalidConn = { source: undefined, target: undefined } as any;
        expect(handleConnection(nodes, edges, invalidConn).edges.length).toBe(0);

        // Case 2: Source valid, target undefined
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        invalidConn = { source: 's1', target: undefined } as any;
        expect(handleConnection(nodes, edges, invalidConn).edges.length).toBe(0);

        // Case 3: Source undefined, target valid
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        invalidConn = { source: undefined, target: 't1' } as any;
        expect(handleConnection(nodes, edges, invalidConn).edges.length).toBe(0);
    });
});
