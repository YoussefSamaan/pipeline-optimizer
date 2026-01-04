
import { describe, it, expect } from 'vitest';
import { propagateCommodityRename } from '@/utils/graphUtils';
import { NodeType } from '@/domain/schema';
import type { Node, Edge } from 'reactflow';

describe('graphUtils - coverage edge cases', () => {

    it('handles edge connected to non-existent node (line 64)', () => {
        // Setup: Edge pointing to a node that is NOT in the nodes list
        const nodes: Node[] = [
            { id: '1', type: NodeType.SOURCE, data: { commodity: 'A' }, position: { x: 0, y: 0 } }
        ];

        // Edge connects '1' to '999' (which doesn't exist)
        const edges: Edge[] = [
            { id: 'e1', source: '1', target: '999', data: { commodity: 'A' } }
        ];

        const result = propagateCommodityRename(nodes, edges, '1', 'A', 'B');

        // Verify it didn't crash and performed valid updates
        expect(result.nodes[0].data.commodity).toBe('B');
        expect(result.edges[0].data.commodity).toBe('B');
    });

    it('handles visited edges check (line 156) with duplicate edge definitions', () => {
        // Setup: Node A connected to Edge E1. But E1 is listed TWICE in the edges array.
        // This is technically invalid graph state but possible as input.

        const nodes: Node[] = [
            { id: '1', type: NodeType.SOURCE, data: { commodity: 'A' }, position: { x: 0, y: 0 } }
        ];

        // Two edges with SAME ID
        const edges: Edge[] = [
            { id: 'e1', source: '1', target: '2', data: { commodity: 'A' } },
            { id: 'e1', source: '1', target: '2', data: { commodity: 'A' } }
        ];



        const result = propagateCommodityRename(nodes, edges, '1', 'A', 'B');

        expect(result.edges[0].data.commodity).toBe('B');
    });
});
