import { useCallback, useState } from 'react';
import ReactFlow, {
  Background,
  Controls,
  Panel,
  useReactFlow,
  ReactFlowProvider,
} from 'reactflow';
import type { Connection } from 'reactflow';
import 'reactflow/dist/style.css';

import SourceNode from '@/components/SourceNode';
import SinkNode from '@/components/SinkNode';
import ProcessNode from '@/components/ProcessNode';
import CustomEdge from '@/components/CustomEdge';
import OutputSelectionModal from '@/components/OutputSelectionModal';
import Toolbar from '@/components/Toolbar';
import { NodeType } from '@/domain/schema';
import type { ProcessData } from '@/domain/schema';
import { useFlowStore } from '@/store/flowStore';

const nodeTypes = {
  [NodeType.SOURCE]: SourceNode,
  [NodeType.SINK]: SinkNode,
  [NodeType.PROCESS]: ProcessNode,
};

const edgeTypes = {
  custom: CustomEdge,
};

function Flow() {
  const {
    nodes,
    edges,
    onNodesChange,
    onEdgesChange,
    onConnect,
    addNode
  } = useFlowStore();

  const [pendingConnection, setPendingConnection] = useState<Connection | null>(null);
  const [availableOutputs, setAvailableOutputs] = useState<string[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  useReactFlow();

  // Wrapped onConnect to handle modal logic locally before dispatching to store
  const handleConnect = useCallback(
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

      // Direct connection
      onConnect(params);
    },
    [nodes, onConnect, setPendingConnection, setAvailableOutputs, setIsModalOpen],
  );

  const onModalSelect = (commodity: string) => {
    if (pendingConnection) {
      onConnect(pendingConnection, commodity);
    }
    onModalClose();
  };

  const onModalClose = () => {
    setIsModalOpen(false);
    setPendingConnection(null);
    setAvailableOutputs([]);
  };

  // Helper to add nodes with project/screen centering
  // Ideally this logic could move to store if store had access to 'project' or simple random
  // For now, keeping UI logic here.
  const handleAddNodeClick = (type: NodeType) => {
    addNode(type);
  }

  return (
    <>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={handleConnect}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        fitView
      >
        <Background />
        <Controls />

        <Toolbar />

        <Panel position="bottom-center" className="flex gap-4 p-2 bg-white/90 rounded-lg shadow-lg border border-gray-200 backdrop-blur-sm mb-8">
          <button
            onClick={() => handleAddNodeClick(NodeType.SOURCE)}
            className="px-4 py-2 bg-green-50 text-green-700 rounded-md border border-green-200 hover:bg-green-100 font-medium text-sm transition-colors shadow-sm"
          >
            + Source
          </button>
          <button
            onClick={() => handleAddNodeClick(NodeType.PROCESS)}
            className="px-4 py-2 bg-blue-50 text-blue-700 rounded-md border border-blue-200 hover:bg-blue-100 font-medium text-sm transition-colors shadow-sm"
          >
            + Process
          </button>
          <button
            onClick={() => handleAddNodeClick(NodeType.SINK)}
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
