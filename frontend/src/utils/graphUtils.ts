import type { Node, Edge } from 'reactflow';
import type { SourceData, SinkData, ProcessData } from '../domain/schema';
import { NodeType } from '../domain/schema';

/**
 * Propagates a commodity rename operation across the connected graph "net".
 * Rules:
 * - Source/Sink commodity change propagates to connected edges.
 * - Edge change propagates to connected nodes.
 * - Process Node:
 *   - Input commodity change propagates upstream (to incoming edges).
 *   - Output commodity change propagates downstream (to outgoing edges).
 *   - Propagation BLOCKS at the Process node boundary (Input <-> Output are separate).
 *
 * @param nodes Current nodes list
 * @param edges Current edges list
 * @param startNodeId ID of the node initiating the change (or node connected to the edge)
 * @param oldCommodity The commodity name being replaced
 * @param newCommodity The new commodity name
 * @param direction 'upstream' | 'downstream' | 'both'. Defaults to 'both'.
 *                  - Source/Sink typically initiate 'both' (or just direction of flow).
 *                  - Process Input initiates 'upstream'.
 *                  - Process Output initiates 'downstream'.
 */
export function propagateCommodityRename(
    nodes: Node[],
    edges: Edge[],
    startNodeId: string,
    oldCommodity: string,
    newCommodity: string,
    initialDirection: 'upstream' | 'downstream' | 'both' = 'both'
): { nodes: Node[]; edges: Edge[] } {
    if (oldCommodity === newCommodity) return { nodes, edges };

    const visitedNodes = new Set<string>();
    const visitedEdges = new Set<string>();

    const newNodes = [...nodes];
    const newEdges = [...edges];

    // Queue stores items to visit: { id: string, type: 'node' | 'edge', direction: 'upstream' | 'downstream' | 'both' }
    const queue: { id: string; type: 'node' | 'edge'; direction: 'upstream' | 'downstream' | 'both' }[] = [];

    // Initialize queue with start element type detection
    const isNode = nodes.some(n => n.id === startNodeId);
    const isEdge = edges.some(e => e.id === startNodeId);

    if (isNode) {
        queue.push({ id: startNodeId, type: 'node', direction: initialDirection });
    } else if (isEdge) {
        queue.push({ id: startNodeId, type: 'edge', direction: initialDirection });
    }
    // If neither, loop will just end immediately (queue empty)

    while (queue.length > 0) {
        const current = queue.shift()!;
        const { id, type, direction } = current;

        if (type === 'node') {
            if (visitedNodes.has(id)) continue;
            visitedNodes.add(id);

            const nodeIndex = newNodes.findIndex((n) => n.id === id);
            if (nodeIndex === -1) continue;
            const node = newNodes[nodeIndex];
            const data = { ...node.data }; // Shallow copy data for modification

            // 1. Update Node Data if applicable & propagate to edges
            let shouldPropagateUp = false;
            let shouldPropagateDown = false;

            if (node.type === NodeType.SOURCE) {
                // Source: Commodity matches? Rename.
                // Source only really flows downstream, but if we are renaming "in place", we treat it as the anchor.
                const sourceData = data as SourceData;
                if (sourceData.commodity === oldCommodity) {
                    // Update it
                    newNodes[nodeIndex] = { ...node, data: { ...sourceData, commodity: newCommodity } };
                    shouldPropagateDown = true;
                }
            } else if (node.type === NodeType.SINK) {
                const sinkData = data as SinkData;
                if (sinkData.commodity === oldCommodity) {
                    newNodes[nodeIndex] = { ...node, data: { ...sinkData, commodity: newCommodity } };
                    shouldPropagateUp = true;
                }
            } else if (node.type === NodeType.PROCESS) {
                const processData = data as ProcessData;
                let modified = false;

                const isStartNode = id === startNodeId;

                const shouldCheckInputs = (isStartNode && (direction === 'upstream' || direction === 'both')) ||
                    (!isStartNode && direction === 'downstream');

                const shouldCheckOutputs = (isStartNode && (direction === 'downstream' || direction === 'both')) ||
                    (!isStartNode && direction === 'upstream');

                if (shouldCheckInputs) {
                    const inputs = processData.inputs || [];
                    const newInputs = inputs.map(i => {
                        if (i.commodity === oldCommodity) {
                            modified = true;
                            shouldPropagateUp = true;
                            return { ...i, commodity: newCommodity };
                        }
                        return i;
                    });
                    if (modified) {
                        processData.inputs = newInputs;
                    }
                }

                if (shouldCheckOutputs) {
                    const outputs = processData.outputs || [];
                    let outputsModified = false;
                    const newOutputs = outputs.map(o => {
                        if (o.commodity === oldCommodity) {
                            modified = true;
                            outputsModified = true;
                            shouldPropagateDown = true;
                            return { ...o, commodity: newCommodity };
                        }
                        return o;
                    });
                    if (outputsModified) {
                        processData.outputs = newOutputs;
                    }
                }

                if (modified) {
                    newNodes[nodeIndex] = { ...node, data: processData };
                }
            }

            // 2. Add connected edges to queue based on direction
            const relevantEdges = newEdges.filter(e => e.source === id || e.target === id);

            for (const edge of relevantEdges) {
                if (visitedEdges.has(edge.id)) continue;

                if ((direction === 'downstream' || direction === 'both' || shouldPropagateDown) && edge.source === id) {
                    if (edge.data?.commodity === oldCommodity) {
                        queue.push({ id: edge.id, type: 'edge', direction: 'downstream' });
                    }
                }

                if ((direction === 'upstream' || direction === 'both' || shouldPropagateUp) && edge.target === id) {
                    if (edge.data?.commodity === oldCommodity) {
                        queue.push({ id: edge.id, type: 'edge', direction: 'upstream' });
                    }
                }
            }

        } else if (type === 'edge') {
            if (visitedEdges.has(id)) continue;
            visitedEdges.add(id);

            const edgeIndex = newEdges.findIndex(e => e.id === id);
            if (edgeIndex === -1) continue;
            const edge = newEdges[edgeIndex];

            // Update Edge Commodity
            if (edge.data?.commodity === oldCommodity) {
                newEdges[edgeIndex] = { ...edge, data: { ...edge.data, commodity: newCommodity } };

                // Continue traversal
                if (direction === 'downstream') {
                    queue.push({ id: edge.target, type: 'node', direction: 'downstream' });
                } else if (direction === 'upstream') {
                    queue.push({ id: edge.source, type: 'node', direction: 'upstream' });
                } else { // both
                    queue.push({ id: edge.target, type: 'node', direction: 'downstream' });
                    queue.push({ id: edge.source, type: 'node', direction: 'upstream' });
                }
            }
        }
    }

    return { nodes: newNodes, edges: newEdges };
}
