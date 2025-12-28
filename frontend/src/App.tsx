import { useCallback } from 'react';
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
import { NodeType } from '@/domain/schema';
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

  const onConnect = useCallback(
    (params: Connection) => {
      const { nodes: newNodes, edges: newEdges } = handleConnection(nodes, edges, params);
      setNodes(newNodes);
      setEdges(newEdges);
    },
    [nodes, edges, setNodes, setEdges],
  );

  return (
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
  );
}

// ... (keeping imports)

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
