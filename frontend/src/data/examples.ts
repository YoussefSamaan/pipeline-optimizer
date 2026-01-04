import type { Node, Edge } from 'reactflow';
import { NodeType } from '@/domain/schema';

export interface ExampleScenario {
    name: string;
    nodes: Node[];
    edges: Edge[];
}

export const examples: ExampleScenario[] = [
    {
        name: 'Basic Chain',
        nodes: [
            {
                id: '1',
                type: NodeType.SOURCE,
                position: { x: 50, y: 150 },
                data: { name: 'Source 1', commodity: 'Water', supply_cap: 1000, unit_cost: 0.1 }
            },
            {
                id: '2',
                type: NodeType.PROCESS,
                position: { x: 300, y: 150 },
                data: {
                    name: 'Process 1',
                    run_cost: 10,
                    inputs: [{ commodity: 'Water', qty: 10 }],
                    outputs: [{ commodity: 'Steam', qty: 9 }]
                }
            },
            {
                id: '3',
                type: NodeType.SINK,
                position: { x: 600, y: 150 },
                data: { name: 'Sink 1', commodity: 'Steam', demand_cap: 500, unit_value: 5 }
            }
        ],
        edges: [
            { id: 'e1-2', source: '1', target: '2', type: 'custom', data: { commodity: 'Water', cap: 100 } },
            { id: 'e2-3', source: '2', target: '3', type: 'custom', data: { commodity: 'Steam' } }
        ]
    },
    {
        name: 'Multi-Input',
        nodes: [
            {
                id: '1',
                type: NodeType.SOURCE,
                position: { x: 50, y: 50 },
                data: { name: 'Water Src', commodity: 'Water', supply_cap: 1000, unit_cost: 0.1 }
            },
            {
                id: '2',
                type: NodeType.SOURCE,
                position: { x: 50, y: 250 },
                data: { name: 'Heat Src', commodity: 'Heat', supply_cap: 500, unit_cost: 0.5 }
            },
            {
                id: '3',
                type: NodeType.PROCESS,
                position: { x: 300, y: 150 },
                data: {
                    name: 'Generator',
                    run_cost: 20,
                    inputs: [
                        { commodity: 'Water', qty: 10 },
                        { commodity: 'Heat', qty: 5 }
                    ],
                    outputs: [{ commodity: 'Power', qty: 100 }]
                }
            },
            {
                id: '4',
                type: NodeType.SINK,
                position: { x: 600, y: 150 },
                data: { name: 'Grid', commodity: 'Power', demand_cap: 2000, unit_value: 10 }
            }
        ],
        edges: [
            { id: 'e1-3', source: '1', target: '3', type: 'custom', data: { commodity: 'Water' } },
            { id: 'e2-3', source: '2', target: '3', type: 'custom', data: { commodity: 'Heat' } },
            { id: 'e3-4', source: '3', target: '4', type: 'custom', data: { commodity: 'Power' } }
        ]
    }
];
