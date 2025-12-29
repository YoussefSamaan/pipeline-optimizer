import { useCallback, useState } from 'react';
import ReactFlow, {
  Background,
  Controls,
  useNodesState,
  useEdgesState,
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
    position: { x: 100, y: 50 },
    data: { commodity: 'Water', supply_cap: 1000, unit_cost: 0.1 }
  },
  {
    id: '2',
    type: NodeType.PROCESS,
    position: { x: 100, y: 200 },
    data: {
      run_cost: 10,
      inputs: [{ commodity: 'Water', qty: 10 }],
      outputs: [{ commodity: 'Steam', qty: 9 }]
    }
  },
  {
    id: '3',
    type: NodeType.SINK,
    position: { x: 100, y: 400 },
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

  return (
    <>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        fitView
      >
        <Background />
        <Controls />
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
