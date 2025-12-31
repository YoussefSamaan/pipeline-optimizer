import { useCallback, useState } from 'react';
import ReactFlow, {
  Background,
  Controls,
  Panel,
  useNodesState,
  useEdgesState,
  useReactFlow,
  ReactFlowProvider
} from 'reactflow';
import type { Node, Edge, Connection } from 'reactflow';
import 'reactflow/dist/style.css';

import SourceNode from '@/components/SourceNode';
import SinkNode from '@/components/SinkNode';
import ProcessNode from '@/components/ProcessNode';
import CustomEdge from '@/components/CustomEdge';
import OutputSelectionModal from '@/components/OutputSelectionModal';
import { NodeType } from '@/domain/schema';
import type { ProcessData } from '@/domain/schema';
import { handleConnection } from '@/utils/connectionLogic';

const nodeTypes = {
  [NodeType.SOURCE]: SourceNode,
  [NodeType.SINK]: SinkNode,
  [NodeType.PROCESS]: ProcessNode,
};

const edgeTypes = {
  custom: CustomEdge,
};

const initialNodes: Node[] = [
  {
    id: '1',
    type: NodeType.SOURCE,
    position: { x: 50, y: 150 },
    data: { commodity: 'Water', supply_cap: 1000, unit_cost: 0.1 }
  },
  {
    id: '2',
    type: NodeType.PROCESS,
    position: { x: 300, y: 150 },
    data: {
      run_cost: 10,
      inputs: [{ commodity: 'Water', qty: 10 }],
      outputs: [{ commodity: 'Steam', qty: 9 }]
    }
  },
  {
    id: '3',
    type: NodeType.SINK,
    position: { x: 600, y: 150 },
    data: { commodity: 'Steam', demand_cap: 500, unit_value: 5 }
  }
];

const initialEdges: Edge[] = [
  { id: 'e1-2', source: '1', target: '2', type: 'custom', data: { commodity: 'Water', cap: 100 } },
  { id: 'e2-3', source: '2', target: '3', type: 'custom', data: { commodity: 'Steam' } }
];

function Flow() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const [pendingConnection, setPendingConnection] = useState<Connection | null>(null);
  const [availableOutputs, setAvailableOutputs] = useState<string[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { project } = useReactFlow();

  const handleAddNode = (type: NodeType) => {
    const id = crypto.randomUUID().slice(0, 6);
    // Position at center of screen, slightly offset so they don't pile up perfectly on top if added rapidly
    const center = project({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
    // Add some random offset to avoid exact overlap
    const offset = Math.random() * 50;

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
      position: { x: center.x + offset - 75, y: center.y + offset }, // -75 to center the node roughly (width ~150)
      data
    };

    setNodes((nds) => nds.concat(newNode));
  };

  const onConnect = useCallback(
    (params: Connection) => {
      const sourceNode = nodes.find((n) => n.id === params.source);

      if (sourceNode?.type === NodeType.PROCESS) {
        const data = sourceNode.data as ProcessData;
        if (data.outputs && data.outputs.length > 1) {
          // Multiple outputs: ask user
          setPendingConnection(params);
          setAvailableOutputs(data.outputs.map(o => o.commodity));
          setIsModalOpen(true);
          return;
        }
      }

      const { nodes: newNodes, edges: newEdges } = handleConnection(nodes, edges, params);
      setNodes(newNodes);
      setEdges(newEdges);
    },
    [nodes, edges, setNodes, setEdges, setPendingConnection, setAvailableOutputs, setIsModalOpen],
  );

  const onModalSelect = (commodity: string) => {
    if (pendingConnection) {
      const { nodes: newNodes, edges: newEdges } = handleConnection(nodes, edges, pendingConnection, commodity);
      setNodes(newNodes);
      setEdges(newEdges);
    }
    onModalClose();
  };

  const onModalClose = () => {
    setIsModalOpen(false);
    setPendingConnection(null);
    setAvailableOutputs([]);
  };

  const onEdgesDelete = useCallback(
    (deletedEdges: Edge[]) => {
      // Calculate remaining edges (assuming edges state is not yet updated or we filter)
      // Note: reactflow triggers onEdgesDelete before the state update usually.
      const deletedIds = new Set(deletedEdges.map((e) => e.id));
      const remainingEdges = edges.filter((e) => !deletedIds.has(e.id));

      const affectedNodeIds = new Set(deletedEdges.map((e) => e.target));

      setNodes((nds) =>
        nds.map((node) => {
          if (affectedNodeIds.has(node.id) && node.type === NodeType.PROCESS) {
            const data = node.data as ProcessData;
            const currentInputs = data.inputs || [];

            // Find all incoming commodities for this node from remaining edges
            const incomingCommodities = new Set<string>();
            remainingEdges.forEach((e) => {
              if (e.target === node.id && e.data?.commodity) {
                incomingCommodities.add(e.data.commodity);
              }
            });

            // Filter inputs to keep only those that still have an incoming edge
            const newInputs = currentInputs.filter((input) => incomingCommodities.has(input.commodity));

            // Only update if changes occurred
            if (newInputs.length !== currentInputs.length) {
              return { ...node, data: { ...data, inputs: newInputs } };
            }
          }
          return node;
        })
      );
    },
    [edges, setNodes]
  );

  return (
    <>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onEdgesDelete={onEdgesDelete}
        onConnect={onConnect}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        fitView
      >
        <Background />
        <Controls />
        <Panel position="bottom-center" className="flex gap-4 p-2 bg-white/90 rounded-lg shadow-lg border border-gray-200 backdrop-blur-sm mb-8">
          <button
            onClick={() => handleAddNode(NodeType.SOURCE)}
            className="px-4 py-2 bg-green-50 text-green-700 rounded-md border border-green-200 hover:bg-green-100 font-medium text-sm transition-colors shadow-sm"
          >
            + Source
          </button>
          <button
            onClick={() => handleAddNode(NodeType.PROCESS)}
            className="px-4 py-2 bg-blue-50 text-blue-700 rounded-md border border-blue-200 hover:bg-blue-100 font-medium text-sm transition-colors shadow-sm"
          >
            + Process
          </button>
          <button
            onClick={() => handleAddNode(NodeType.SINK)}
            className="px-4 py-2 bg-purple-50 text-purple-700 rounded-md border border-purple-200 hover:bg-purple-100 font-medium text-sm transition-colors shadow-sm"
          >
            + Sink
          </button>
        </Panel>
      </ReactFlow>
      <OutputSelectionModal
        isOpen={isModalOpen}
        outputs={availableOutputs}
        onSelect={onModalSelect}
        onCancel={onModalClose}
      />
    </>
  );
}

function App() {
  return (
    <div className="w-screen h-screen">
      <ReactFlowProvider>
        <Flow />
      </ReactFlowProvider>
    </div>
  );
}

export default App;
