import { useCallback } from 'react';
import { Handle, Position, useReactFlow } from 'reactflow';
import type { NodeProps } from 'reactflow';
import type { SourceData } from '../domain/schema';

export default function SourceNode({ id, data }: NodeProps<SourceData>) {
    const { setNodes } = useReactFlow();

    const updateData = useCallback((field: keyof SourceData, value: string | number) => {
        setNodes((nds) =>
            nds.map((node) => {
                if (node.id === id) {
                    return {
                        ...node,
                        data: {
                            ...node.data,
                            [field]: value
                        }
                    };
                }
                return node;
            })
        );
    }, [id, setNodes]);

    return (
        <div className="p-2 border border-green-400 rounded-md bg-white min-w-[200px] shadow-sm">
            <div className="border-b border-gray-100 mb-2 pb-1 font-bold text-gray-700 flex justify-between items-center">
                <span>Source</span>
                <span className="text-[10px] text-gray-400">ID: {id}</span>
            </div>
            <div className="flex flex-col gap-2 text-xs">
                <div className="flex items-center justify-between">
                    <label className="text-gray-500">Commodity</label>
                    <input
                        type="text"
                        aria-label="Commodity"
                        className="border border-gray-300 rounded px-1 py-0.5 w-24 text-right focus:border-green-400 outline-none"
                        value={data.commodity}
                        onChange={(e) => updateData('commodity', e.target.value)}
                    />
                </div>
                <div className="flex items-center justify-between">
                    <label className="text-gray-500">Cap</label>
                    <input
                        type="number"
                        min="0"
                        aria-label="Cap"
                        className="border border-gray-300 rounded px-1 py-0.5 w-24 text-right focus:border-green-400 outline-none"
                        value={data.supply_cap}
                        onChange={(e) => updateData('supply_cap', parseFloat(e.target.value) || 0)}
                    />
                </div>
                <div className="flex items-center justify-between">
                    <label className="text-gray-500">Cost ($)</label>
                    <input
                        type="number"
                        aria-label="Cost ($)"
                        className="border border-gray-300 rounded px-1 py-0.5 w-24 text-right focus:border-green-400 outline-none"
                        value={data.unit_cost}
                        onChange={(e) => updateData('unit_cost', parseFloat(e.target.value) || 0)}
                    />
                </div>
            </div>
            <Handle type="source" position={Position.Bottom} className="!bg-green-500" />
        </div>
    );
}
