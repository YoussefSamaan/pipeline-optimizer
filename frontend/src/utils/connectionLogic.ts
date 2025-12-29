import { addEdge } from 'reactflow';
import type { Edge, Node, Connection } from 'reactflow';
import { NodeType } from '@/domain/schema';
import type { SourceData, SinkData, ProcessData, EdgeSpec } from '@/domain/schema';

export function handleConnection(
    nodes: Node[],
    edges: Edge[],
    connection: Connection,
    selectedCommodity?: string
): { nodes: Node[]; edges: Edge[] } {
    const sourceNode = nodes.find((n) => n.id === connection.source);
    const targetNode = nodes.find((n) => n.id === connection.target);

    if (!sourceNode || !targetNode) {
        return { nodes, edges };
    }

    let commodityToPropagate: string | undefined;

    // Determine commodity from source
    if (sourceNode.type === NodeType.SOURCE) {
        const data = sourceNode.data as SourceData;
        commodityToPropagate = data.commodity;
    } else if (sourceNode.type === NodeType.PROCESS) {
        const data = sourceNode.data as ProcessData;
        if (selectedCommodity) {
            // If implicit choice provided
            const output = data.outputs?.find(o => o.commodity === selectedCommodity);
            if (output) commodityToPropagate = output.commodity;
        } else {
            // Default to first output if single, or if logic dictates
            if (data.outputs && data.outputs.length > 0) {
                commodityToPropagate = data.outputs[0].commodity;
            }
        }
    }

    if (!commodityToPropagate) {
        // Fallback: Just add the edge without data if no commodity found
        const newEdges = addEdge({ ...connection, type: 'custom' }, edges);
        return { nodes, edges: newEdges };
    }

    // Update target node if applicable
    const newNodes = nodes.map((node) => {
        if (node.id !== targetNode.id) return node;

        if (node.type === NodeType.SINK) {
            const data = { ...node.data } as SinkData;
            // Sink takes what is given
            return {
                ...node,
                data: { ...data, commodity: commodityToPropagate },
            };
        } else if (node.type === NodeType.PROCESS) {
            const data = { ...node.data } as ProcessData;
            const inputs = [...(data.inputs || [])];

            // Check if input already exists
            const exists = inputs.some((i) => i.commodity === commodityToPropagate);
            if (!exists && commodityToPropagate) {
                inputs.push({ commodity: commodityToPropagate, qty: 1 });
            }

            return {
                ...node,
                data: { ...data, inputs },
            };
        }
        return node;
    });

    // Check for existing edge with same commodity
    const existingEdge = edges.find(
        (e) =>
            e.source === connection.source &&
            e.target === connection.target &&
            e.data?.commodity === commodityToPropagate
    );

    if (existingEdge) {
        // Edge already exists, do nothing or update if needed
        return { nodes, edges };
    }

    // Create edge with commodity data
    const edgeData: Partial<EdgeSpec> = {
        commodity: commodityToPropagate,
    };

    // Create a unique ID for the new edge to avoid collisions

    // Use high precision timestamp and random suffix
    const newEdgeId = `e-${connection.source}-${connection.target}-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;

    const newEdge: Edge = {
        id: newEdgeId,
        source: connection.source!,
        target: connection.target!,
        type: 'custom',
        data: edgeData,
    };

    // Add new edge to the list
    const newEdges = [...edges, newEdge];

    return { nodes: newNodes, edges: newEdges };
}
