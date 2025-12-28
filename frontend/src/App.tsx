import ReactFlow, {
  Background,
  Controls,
  useNodesState,
  useEdgesState
} from 'reactflow';
import type { Node, Edge } from 'reactflow';
import 'reactflow/dist/style.css';

import SourceNode from './components/SourceNode';
import SinkNode from './components/SinkNode';
import ProcessNode from './components/ProcessNode';
import { NodeType } from './domain/schema';

const nodeTypes = {
  [NodeType.SOURCE]: SourceNode,
  [NodeType.SINK]: SinkNode,
  [NodeType.PROCESS]: ProcessNode,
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
  { id: 'e1-2', source: '1', target: '2' },
  { id: 'e2-3', source: '2', target: '3' }
];

function App() {
  const [nodes, , onNodesChange] = useNodesState(initialNodes);
  const [edges, , onEdgesChange] = useEdgesState(initialEdges);

  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        fitView
      >
        <Background />
        <Controls />
      </ReactFlow>
    </div>
  );
}

export default App;
