import type { Node } from 'reactflow';
import { NodeType } from '@/domain/schema';

export function autoLayout(nodes: Node[]): Node[] {
    const PADDING_X = 300;
    const PADDING_Y = 150;
    const START_X = 50;
    const START_Y = 50;

    const sources = nodes.filter((n) => n.type === NodeType.SOURCE);
    const processes = nodes.filter((n) => n.type === NodeType.PROCESS);
    const sinks = nodes.filter((n) => n.type === NodeType.SINK);

    // Simple column layout: Sources -> Processes -> Sinks

    // Sort logic could come here (e.g. topological sort), but for now just list them

    const newNodes = [...nodes];

    // Position Sources (Column 1)
    sources.forEach((node, index) => {
        const n = newNodes.find(x => x.id === node.id);
        if (n) {
            n.position = {
                x: START_X,
                y: START_Y + index * PADDING_Y
            };
        }
    });

    // Position Processes (Column 2)
    processes.forEach((node, index) => {
        const n = newNodes.find(x => x.id === node.id);
        if (n) {
            n.position = {
                x: START_X + PADDING_X,
                y: START_Y + index * PADDING_Y
            };
        }
    });

    // Position Sinks (Column 3)
    sinks.forEach((node, index) => {
        const n = newNodes.find(x => x.id === node.id);
        if (n) {
            n.position = {
                x: START_X + PADDING_X * 2,
                y: START_Y + index * PADDING_Y
            };
        }
    });

    return newNodes;
}
