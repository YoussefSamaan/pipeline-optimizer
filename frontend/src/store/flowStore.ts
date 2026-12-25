import { create } from 'zustand';
import {
    applyNodeChanges,
    applyEdgeChanges,
} from 'reactflow';
import type {
    Connection,
    Edge,
    EdgeChange,
    Node,
    NodeChange,
    OnNodesChange,
    OnEdgesChange,
} from 'reactflow';
import {
    NodeType,
    SolveMode,
    SolveStatus,
    ObjectiveKind,
    type NodeSpec,
    type EdgeSpec,
    type SourceData,
    type SinkData,
    type ProcessData,
    type SolveResult
} from '@/domain/schema';
import { handleConnection } from '@/utils/connectionLogic';
import { examples } from '@/data/examples';

// Hardcoded backend URL for now as per config.yml
// Hardcoded backend URL for now as per config.yml
const API_BASE_URL = 'http://localhost:8000/v1';

interface FlowState {
    nodes: Node[];
    edges: Edge[];
    onNodesChange: OnNodesChange;
    onEdgesChange: OnEdgesChange;
    onConnect: (connection: Connection, selectedCommodity?: string) => void;
    setNodes: (nodes: Node[]) => void;
    setEdges: (edges: Edge[]) => void;
    addNode: (type: NodeType) => void;
    loadExample: (name: string) => void;
    solve: () => Promise<void>;
}

export const useFlowStore = create<FlowState>((set, get) => ({
    nodes: [],
    edges: [],

    onNodesChange: (changes: NodeChange[]) => {
        set({
            nodes: applyNodeChanges(changes, get().nodes),
        });
    },

    onEdgesChange: (changes: EdgeChange[]) => {
        // Handle deletion logic separately if needed (mirroring App.tsx onEdgesDelete)
        // For simplicity, just apply changes first. 
        // Note: useEdgesState in App.tsx handled deletion logic in a callback.
        // We might need to move that logic here if we fully replace App.tsx state.
        const currentEdges = get().edges;
        const updatedEdges = applyEdgeChanges(changes, currentEdges);

        // Find deleted edges to trigger node updates
        const deletedChanges = changes.filter((c) => c.type === 'remove');
        if (deletedChanges.length > 0) {
            const deletedIds = new Set(deletedChanges.map((c) => (c as { id: string }).id));
            const actuallyDeletedEdges = currentEdges.filter(e => deletedIds.has(e.id));
            const remainingEdges = updatedEdges;

            const affectedNodeIds = new Set(actuallyDeletedEdges.map((e) => e.target));

            const newNodes = get().nodes.map((node) => {
                if (affectedNodeIds.has(node.id) && node.type === NodeType.PROCESS) {
                    const data = node.data as ProcessData;
                    const currentInputs = data.inputs || [];

                    const incomingCommodities = new Set<string>();
                    remainingEdges.forEach((e) => {
                        if (e.target === node.id && e.data?.commodity) {
                            incomingCommodities.add(e.data.commodity);
                        }
                    });

                    const newInputs = currentInputs.filter((input) => incomingCommodities.has(input.commodity));

                    if (newInputs.length !== currentInputs.length) {
                        return { ...node, data: { ...data, inputs: newInputs } };
                    }
                }
                return node;
            });
            set({ nodes: newNodes });
        }

        set({ edges: updatedEdges });
    },

    onConnect: (connection: Connection, selectedCommodity?: string) => {
        const { nodes, edges } = get();
        const { nodes: newNodes, edges: newEdges } = handleConnection(nodes, edges, connection, selectedCommodity);
        set({ nodes: newNodes, edges: newEdges });
    },

    setNodes: (nodes: Node[]) => set({ nodes }),
    setEdges: (edges: Edge[]) => set({ edges }),

    addNode: (type: NodeType) => {
        const { nodes } = get();
        const id = crypto.randomUUID().slice(0, 6);
        // Random position for now, user can move it. Or center of screen if we had viewport info.
        const position = { x: Math.random() * 400, y: Math.random() * 400 };

        let data;
        if (type === NodeType.SOURCE) {
            data = { name: `Source - ${id}`, commodity: 'New', supply_cap: 0, unit_cost: 0 };
        } else if (type === NodeType.PROCESS) {
            data = { name: `Process - ${id}`, run_cost: 0, inputs: [], outputs: [] };
        } else {
            data = { name: `Sink - ${id}`, commodity: 'New', demand_cap: 0, unit_value: 0 };
        }

        const newNode: Node = {
            id,
            type,
            position,
            data,
        };

        set({ nodes: [...nodes, newNode] });
    },

    loadExample: (name: string) => {
        const example = examples.find((e) => e.name === name);
        if (example) {
            set({ nodes: example.nodes, edges: example.edges });
        }
    },



    solve: async () => {
        const { nodes, edges } = get();

        // 1. Map Nodes
        const backendNodes: NodeSpec[] = nodes.map((node) => {
            const spec: NodeSpec = {
                id: node.id,
                type: node.type as NodeType,
                name: node.data.name,
            };

            // Explicitly strip UI/Result fields before sending
            if (node.type === NodeType.SOURCE) {
                const { commodity, supply_cap, unit_cost } = node.data as SourceData;
                spec.source = { commodity, supply_cap, unit_cost };
            } else if (node.type === NodeType.SINK) {
                const { commodity, demand_cap, unit_value } = node.data as SinkData;
                spec.sink = { commodity, demand_cap, unit_value };
            } else if (node.type === NodeType.PROCESS) {
                const { inputs, outputs, run_cap, run_cost } = node.data as ProcessData;
                spec.process = {
                    inputs: inputs.map(i => ({ commodity: i.commodity, qty: i.qty })),
                    outputs: outputs.map(o => ({ commodity: o.commodity, qty: o.qty })),
                    run_cap,
                    run_cost
                };
            }
            return spec;
        });

        // 2. Map Edges
        const backendEdges: EdgeSpec[] = edges.map((edge) => ({
            id: edge.id,
            u: edge.source,
            v: edge.target,
            commodity: edge.data?.commodity || 'Unknown',
            cap: edge.data?.cap,
            unit_cost: edge.data?.unit_cost || 0,
            // Explicitly NOT including 'flow'
        }));

        // 3. Define Options (Default for now)
        const options = {
            mode: SolveMode.LP,
            objective: {
                kind: ObjectiveKind.MAX_PROFIT,
            },
        };

        const payload = {
            nodes: backendNodes,
            edges: backendEdges,
            options,
        };

        try {
            console.log('Sending graph to backend:', payload);
            const response = await fetch(`${API_BASE_URL}/solve`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload),
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                console.error('Solve failed:', errorData);
                const errorMessage = typeof errorData.detail === 'object'
                    ? JSON.stringify(errorData.detail, null, 2)
                    : (errorData.detail || response.statusText);
                alert(`Solve failed: ${errorMessage}`);
                return;
            }

            const result: SolveResult = await response.json();
            if (result.status !== SolveStatus.OPTIMAL && result.status !== SolveStatus.FEASIBLE) {
                alert(result.message || `No plan returned (${result.status}).`);
                return;
            }

            // Update Nodes with result data
            const updatedNodes = nodes.map(node => {
                const newNode = { ...node, data: { ...node.data } };

                if (node.type === NodeType.PROCESS) {
                    const runQty = result.process_runs?.[node.id];
                    if (runQty !== undefined) {
                        (newNode.data as ProcessData).run_qty = runQty;
                    }
                } else if (node.type === NodeType.SINK) {
                    const deliveredQty = result.sink_delivered?.[node.id];
                    if (deliveredQty !== undefined) {
                        (newNode.data as SinkData).delivered_qty = deliveredQty;
                    }
                }
                return newNode;
            });

            // Update Edges with result data
            const updatedEdges = edges.map(edge => {
                const flow = result.edge_flows?.[edge.id];
                return {
                    ...edge,
                    data: {
                        ...edge.data,
                        flow: flow !== undefined ? flow : undefined
                    }
                };
            });

            set({ nodes: updatedNodes, edges: updatedEdges });

            const summary = result.status === SolveStatus.FEASIBLE
                ? 'Feasible plan. A higher profit may be possible.'
                : 'Solve successful!';
            const profit = result.objective_value == null ? 'N/A' : `$${result.objective_value.toFixed(2)}`;
            alert(`${summary} Profit: ${profit}`);
        } catch (e) {
            console.error('Solve error:', e);
            alert('Error solving graph');
        }
    },
}));
