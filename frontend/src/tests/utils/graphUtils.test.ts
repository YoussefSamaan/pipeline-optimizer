import { describe, it, expect } from 'vitest';
import { propagateCommodityRename } from '../../utils/graphUtils';
import { NodeType } from '../../domain/schema';
import type { Node, Edge } from 'reactflow';

describe('propagateCommodityRename', () => {
    it('propagates Source rename to connected Edge and Process Input', () => {
        const nodes: Node[] = [
            { id: 'source-1', type: NodeType.SOURCE, position: { x: 0, y: 0 }, data: { commodity: 'Water', supply_cap: 100, unit_cost: 1 } },
            { id: 'process-1', type: NodeType.PROCESS, position: { x: 0, y: 0 }, data: { inputs: [{ commodity: 'Water', qty: 1 }], outputs: [{ commodity: 'Steam', qty: 1 }], run_cost: 0 } }
        ];
        const edges: Edge[] = [
            { id: 'e1', source: 'source-1', target: 'process-1', data: { commodity: 'Water' } }
        ];

        const result = propagateCommodityRename(nodes, edges, 'source-1', 'Water', 'H2O', 'downstream');

        // Check Source
        expect(result.nodes[0].data.commodity).toBe('H2O');
        // Check Edge
        expect(result.edges[0].data.commodity).toBe('H2O');
        // Check Process Input
        expect(result.nodes[1].data.inputs[0].commodity).toBe('H2O');
        // Check Process Output (Boundary Check - Should NOT change)
        expect(result.nodes[1].data.outputs[0].commodity).toBe('Steam');
    });

    it('propagates Process Output rename to connected Edge and Sink', () => {
        const nodes: Node[] = [
            { id: 'process-1', type: NodeType.PROCESS, position: { x: 0, y: 0 }, data: { inputs: [{ commodity: 'Water', qty: 1 }], outputs: [{ commodity: 'Steam', qty: 1 }], run_cost: 0 } },
            { id: 'sink-1', type: NodeType.SINK, position: { x: 0, y: 0 }, data: { commodity: 'Steam', demand_cap: 100, unit_value: 10 } }
        ];
        const edges: Edge[] = [
            { id: 'e1', source: 'process-1', target: 'sink-1', data: { commodity: 'Steam' } }
        ];

        // Start at Process Output
        const result = propagateCommodityRename(nodes, edges, 'process-1', 'Steam', 'Vapor', 'downstream');

        // Check Process Output
        expect(result.nodes[0].data.outputs[0].commodity).toBe('Vapor');
        // Check Process Input (Boundary Check - Should NOT change)
        expect(result.nodes[0].data.inputs[0].commodity).toBe('Water');
        // Check Edge
        expect(result.edges[0].data.commodity).toBe('Vapor');
        // Check Sink
        expect(result.nodes[1].data.commodity).toBe('Vapor');
    });

    it('propagates Process Output to Process Input (Chaining)', () => {
        const nodes: Node[] = [
            { id: 'process-1', type: NodeType.PROCESS, position: { x: 0, y: 0 }, data: { run_cost: 0, inputs: [], outputs: [{ commodity: 'Steam', qty: 1 }] } },
            { id: 'process-2', type: NodeType.PROCESS, position: { x: 0, y: 0 }, data: { run_cost: 0, inputs: [{ commodity: 'Steam', qty: 1 }], outputs: [{ commodity: 'Electricity', qty: 1 }] } }
        ];
        const edges: Edge[] = [
            { id: 'e1', source: 'process-1', target: 'process-2', data: { commodity: 'Steam' } }
        ];

        // Start at Process 1 Output
        const result = propagateCommodityRename(nodes, edges, 'process-1', 'Steam', 'Vapor', 'downstream');

        // Check Process 1 Output
        expect(result.nodes[0].data.outputs[0].commodity).toBe('Vapor');
        // Check Edge
        expect(result.edges[0].data.commodity).toBe('Vapor');
        // Check Process 2 Input
        expect(result.nodes[1].data.inputs[0].commodity).toBe('Vapor');
        // Check Process 2 Output (Boundary Check)
        expect(result.nodes[1].data.outputs[0].commodity).toBe('Electricity');
    });

    it('propagates Sink rename upstream to Edge and Source (if bidirectional)', () => {
        // Renaming Sink 'Water' to 'H2O' propagates UP to Source
        const nodes: Node[] = [
            { id: 'source-1', type: NodeType.SOURCE, position: { x: 0, y: 0 }, data: { commodity: 'Water', supply_cap: 100, unit_cost: 1 } },
            { id: 'sink-1', type: NodeType.SINK, position: { x: 0, y: 0 }, data: { commodity: 'Water', demand_cap: 100, unit_value: 10 } }
        ];
        const edges: Edge[] = [
            { id: 'e1', source: 'source-1', target: 'sink-1', data: { commodity: 'Water' } }
        ];

        const result = propagateCommodityRename(nodes, edges, 'sink-1', 'Water', 'H2O', 'upstream');

        expect(result.nodes[1].data.commodity).toBe('H2O');
        expect(result.edges[0].data.commodity).toBe('H2O');
        expect(result.nodes[0].data.commodity).toBe('H2O');
    });
    it('returns early if old and new commodity are the same', () => {
        const nodes: Node[] = [{ id: 's1', type: NodeType.SOURCE, position: { x: 0, y: 0 }, data: { commodity: 'A', supply_cap: 10, unit_cost: 1 } }];
        const edges: Edge[] = [];
        const result = propagateCommodityRename(nodes, edges, 's1', 'A', 'A');
        expect(result.nodes).toBe(nodes); // or at least equal
        expect(result.edges).toBe(edges);
    });

    it('ignores nodes not found in the node list (defensive)', () => {
        // Start propagation from a node ID that doesn't exist
        const result = propagateCommodityRename([], [], 'ghost-node', 'A', 'B');
        expect(result.nodes).toEqual([]);
    });

    it('does not propagate if node data does not match old commodity', () => {
        // Source has 'Water', we try to rename 'Oil' -> 'Gas' starting at Source
        const nodes: Node[] = [{ id: 's1', type: NodeType.SOURCE, position: { x: 0, y: 0 }, data: { commodity: 'Water', supply_cap: 10, unit_cost: 1 } }];
        const edges: Edge[] = [];
        const result = propagateCommodityRename(nodes, edges, 's1', 'Oil', 'Gas');
        expect(result.nodes[0].data.commodity).toBe('Water');
    });

    it('does not propagate through edges that do not match the commodity', () => {
        // Source 'A' -> Edge 'B' -> Sink 'B'. Rename 'A' -> 'C'. Should stop at Edge.
        const nodes: Node[] = [
            { id: 's1', type: NodeType.SOURCE, position: { x: 0, y: 0 }, data: { commodity: 'A', supply_cap: 10, unit_cost: 1 } },
            { id: 'o1', type: NodeType.SINK, position: { x: 0, y: 0 }, data: { commodity: 'B', demand_cap: 10, unit_value: 1 } }
        ];
        const edges: Edge[] = [
            { id: 'e1', source: 's1', target: 'o1', data: { commodity: 'B' } }
        ];

        const result = propagateCommodityRename(nodes, edges, 's1', 'A', 'C', 'downstream');

        // Source updates
        expect(result.nodes[0].data.commodity).toBe('C');
        // Edge does NOT update
        expect(result.edges[0].data.commodity).toBe('B');
        // Sink does NOT update
        expect(result.nodes[1].data.commodity).toBe('B');
    });

    it('handles cyclic graphs correctly (visited check)', () => {
        // Process A -> Process B -> Process A. Rename loop.
        const nodes: Node[] = [
            { id: 'p1', type: NodeType.PROCESS, position: { x: 0, y: 0 }, data: { inputs: [{ commodity: 'X', qty: 1 }], outputs: [{ commodity: 'X', qty: 1 }], run_cost: 0 } },
            { id: 'p2', type: NodeType.PROCESS, position: { x: 0, y: 0 }, data: { inputs: [{ commodity: 'X', qty: 1 }], outputs: [{ commodity: 'X', qty: 1 }], run_cost: 0 } }
        ];
        const edges: Edge[] = [
            { id: 'e1', source: 'p1', target: 'p2', data: { commodity: 'X' } },
            { id: 'e2', source: 'p2', target: 'p1', data: { commodity: 'X' } }
        ];

        const result = propagateCommodityRename(nodes, edges, 'p1', 'X', 'Y', 'downstream');

        // All should be updated to Y
        expect(result.nodes[0].data.outputs[0].commodity).toBe('Y');
        expect(result.edges[0].data.commodity).toBe('Y');
        expect(result.nodes[1].data.inputs[0].commodity).toBe('Y');
        // e2 and back to p1 inputs might depend on direction/propagation rules. 
        // Logic: P1 Out(Y) -> E1(Y) -> P2 In(Y). 
        // Does P2 propagate Y to its Output? Only if we check Outputs too.
        // We called with 'downstream'. P2 Input change triggers 'upstream' propagation usually?
        // Wait, logic says: Input change prop upstream. Output change prop downstream.
        // So P1 Out->Y. E1->Y. P2 In->Y. P2 In change ONLY propagates upstream (back to E1).
        // It does NOT flow through to P2 Output.

        expect(result.nodes[1].data.outputs[0].commodity).toBe('X'); // Blocked at process boundary
    });

    it('propagates from Edge to Nodes (e.g. if started at Edge)', () => {
        const nodes: Node[] = [
            { id: 's1', type: NodeType.SOURCE, position: { x: 0, y: 0 }, data: { commodity: 'A', supply_cap: 10, unit_cost: 1 } },
            { id: 'o1', type: NodeType.SINK, position: { x: 0, y: 0 }, data: { commodity: 'A', demand_cap: 10, unit_value: 1 } }
        ];
        const edges: Edge[] = [
            { id: 'e1', source: 's1', target: 'o1', data: { commodity: 'A' } }
        ];

        // Start at Edge, propagate both ways
        const result = propagateCommodityRename(nodes, edges, 'e1', 'A', 'B', 'both');

        expect(result.edges[0].data.commodity).toBe('B');
        expect(result.nodes[0].data.commodity).toBe('B');
        expect(result.nodes[1].data.commodity).toBe('B');
    });

    it('propagates Process Input change upstream (Standard Process behavior)', () => {
        const nodes: Node[] = [
            { id: 's1', type: NodeType.SOURCE, position: { x: 0, y: 0 }, data: { commodity: 'A', supply_cap: 10, unit_cost: 1 } },
            { id: 'p1', type: NodeType.PROCESS, position: { x: 0, y: 0 }, data: { inputs: [{ commodity: 'A', qty: 1 }], outputs: [], run_cost: 0 } }
        ];
        const edges: Edge[] = [
            { id: 'e1', source: 's1', target: 'p1', data: { commodity: 'A' } }
        ];

        // Start at Process Input (upstream)
        const result = propagateCommodityRename(nodes, edges, 'p1', 'A', 'B', 'upstream');

        // P1 Input
        expect(result.nodes[1].data.inputs[0].commodity).toBe('B');
        // Edge
        expect(result.edges[0].data.commodity).toBe('B');
        // Source
        expect(result.nodes[0].data.commodity).toBe('B');
    });

    it('propagates only to matching inputs/outputs in Process Node (mixed list)', () => {
        const nodes: Node[] = [
            {
                id: 'p1',
                type: NodeType.PROCESS,
                position: { x: 0, y: 0 },
                data: {
                    inputs: [
                        { commodity: 'Match', qty: 1 },
                        { commodity: 'NoMatch', qty: 1 }
                    ],
                    outputs: [
                        { commodity: 'Match', qty: 1 },
                        { commodity: 'NoMatch', qty: 1 }
                    ],
                    run_cost: 0
                }
            }
        ];
        const edges: Edge[] = [];

        // Check Inputs (upstream)
        const resultIn = propagateCommodityRename(nodes, edges, 'p1', 'Match', 'Renamed', 'upstream');
        expect(resultIn.nodes[0].data.inputs[0].commodity).toBe('Renamed');
        expect(resultIn.nodes[0].data.inputs[1].commodity).toBe('NoMatch');

        // Check Outputs (downstream)
        const resultOut = propagateCommodityRename(nodes, edges, 'p1', 'Match', 'Renamed', 'downstream');
        expect(resultOut.nodes[0].data.outputs[0].commodity).toBe('Renamed');
        expect(resultOut.nodes[0].data.outputs[1].commodity).toBe('NoMatch');
    });

    it('handles undefined inputs/outputs in Process Node gracefully', () => {
        const nodes: Node[] = [
            {
                id: 'p1',
                type: NodeType.PROCESS,
                position: { x: 0, y: 0 },
                data: {
                    run_cost: 0
                    // inputs and outputs undefined
                }
            }
        ];
        // Should not crash
        const result = propagateCommodityRename(nodes, [], 'p1', 'Old', 'New', 'both');
        expect(result.nodes[0].data.inputs).toBeUndefined();
    });

    it('propagates from Edge downstream only', () => {
        const nodes: Node[] = [
            { id: 's1', type: NodeType.SOURCE, position: { x: 0, y: 0 }, data: { commodity: 'A', supply_cap: 10, unit_cost: 1 } },
            { id: 'o1', type: NodeType.SINK, position: { x: 0, y: 0 }, data: { commodity: 'A', demand_cap: 10, unit_value: 1 } }
        ];
        const edges: Edge[] = [
            { id: 'e1', source: 's1', target: 'o1', data: { commodity: 'A' } }
        ];

        const result = propagateCommodityRename(nodes, edges, 'e1', 'A', 'B', 'downstream');

        // SINK (Target) should update
        expect(result.nodes[1].data.commodity).toBe('B');
        // SOURCE (Source) should NOT update
        expect(result.nodes[0].data.commodity).toBe('A');
    });

    it('propagates from Edge upstream only', () => {
        const nodes: Node[] = [
            { id: 's1', type: NodeType.SOURCE, position: { x: 0, y: 0 }, data: { commodity: 'A', supply_cap: 10, unit_cost: 1 } },
            { id: 'o1', type: NodeType.SINK, position: { x: 0, y: 0 }, data: { commodity: 'A', demand_cap: 10, unit_value: 1 } }
        ];
        const edges: Edge[] = [
            { id: 'e1', source: 's1', target: 'o1', data: { commodity: 'A' } }
        ];

        const result = propagateCommodityRename(nodes, edges, 'e1', 'A', 'B', 'upstream');

        // SOURCE (Source) should update
        expect(result.nodes[0].data.commodity).toBe('B');
        // SINK (Target) should NOT update
        expect(result.nodes[1].data.commodity).toBe('A');
    });
});
