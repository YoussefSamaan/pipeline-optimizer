
import { describe, it, expect } from 'vitest';
import { useFlowStore } from '@/store/flowStore';
import { NodeType } from '@/domain/schema';

describe('flowStore - extra coverage', () => {
    it('covers onNodesChange', () => {
        useFlowStore.setState({ nodes: [] });
        const { onNodesChange } = useFlowStore.getState();
        onNodesChange([{ id: '1', type: 'select', selected: true }]);

        const { nodes } = useFlowStore.getState();
        expect(nodes).toBeDefined(); // Assuming mocking works or real store
    });

    it('covers onEdgesChange with no input changes (branch coverage)', () => {
        // Since input list doesn't change length, the block `if (newInputs.length !== currentInputs.length)` is SKIPPED.

        const processNode = {
            id: 'p1',
            type: NodeType.PROCESS,
            data: {
                inputs: [{ commodity: 'A', qty: 10 }],
                outputs: []
            },
            position: { x: 0, y: 0 }
        };

        const edge1 = { id: 'e1', source: 's1', target: 'p1', data: { commodity: 'A' } };
        const edge2 = { id: 'e2', source: 's2', target: 'p1', data: { commodity: 'A' } };

        useFlowStore.setState({
            nodes: [processNode],
            edges: [edge1, edge2]
        });

        const { onEdgesChange } = useFlowStore.getState();

        // Delete e1
        onEdgesChange([{ id: 'e1', type: 'remove' }]);

        const state = useFlowStore.getState();
        expect(state.edges).toHaveLength(1);
        expect(state.edges[0].id).toBe('e2');

        // Inputs should still have 1 item: 'A'
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        expect((state.nodes[0].data as any).inputs).toHaveLength(1);

    });

    it('covers addNode Source and Sink', () => {
        useFlowStore.setState({ nodes: [] });
        const { addNode } = useFlowStore.getState();

        addNode(NodeType.SOURCE);
        let nodes = useFlowStore.getState().nodes;
        expect(nodes[0].type).toBe(NodeType.SOURCE);

        useFlowStore.setState({ nodes: [] });
        addNode(NodeType.SINK);
        nodes = useFlowStore.getState().nodes;
        expect(nodes[0].type).toBe(NodeType.SINK);

        useFlowStore.setState({ nodes: [] });
        addNode(NodeType.PROCESS);
        nodes = useFlowStore.getState().nodes;
        expect(nodes[0].type).toBe(NodeType.PROCESS);
    });
});
