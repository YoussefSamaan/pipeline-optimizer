import { useState } from 'react';
import { Panel } from 'reactflow';
import { Play, Layout, FileJson } from 'lucide-react';
import { useFlowStore } from '@/store/flowStore';
import { examples } from '@/data/examples';

export default function Toolbar() {
    const { solve, loadExample, nodes } = useFlowStore();
    const [selectedExample, setSelectedExample] = useState<string>('');

    const setNodes = useFlowStore((state) => state.setNodes);

    return (
        <Panel position="top-left" className="flex gap-2 p-2 bg-white/90 rounded-lg shadow-lg border border-gray-200 backdrop-blur-sm">
            <button
                onClick={() => solve()}
                className="flex items-center gap-2 px-3 py-1.5 bg-green-600 text-white rounded hover:bg-green-700 transition-colors text-sm font-medium shadow-sm"
                title="Solve Graph"
            >
                <Play size={16} />
                Solve
            </button>

            <button
                onClick={() => {
                    import('@/utils/layoutUtils').then(({ autoLayout }) => {
                        const newNodes = autoLayout(nodes);
                        setNodes(newNodes);
                    });
                }}
                className="flex items-center gap-2 px-3 py-1.5 bg-gray-100 text-gray-700 rounded border border-gray-200 hover:bg-gray-200 transition-colors text-sm font-medium"
                title="Auto Layout"
            >
                <Layout size={16} />
                Reformat
            </button>

            <div className="relative flex items-center">
                <div className="absolute left-2 pointer-events-none text-gray-500">
                    <FileJson size={16} />
                </div>
                <select
                    value={selectedExample}
                    onChange={(e) => {
                        const val = e.target.value;
                        setSelectedExample(val);
                        if (val) loadExample(val);
                    }}
                    className="pl-8 pr-2 py-1.5 bg-gray-50 border border-gray-200 rounded text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 hover:bg-gray-100 transition-colors appearance-none cursor-pointer"
                    style={{ minWidth: '120px' }}
                >
                    <option value="" disabled>Load Example...</option>
                    {examples.map((ex) => (
                        <option key={ex.name} value={ex.name}>{ex.name}</option>
                    ))}
                </select>
            </div>
        </Panel>
    );
}
