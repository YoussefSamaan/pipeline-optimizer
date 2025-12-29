import { useCallback } from 'react';
import { Handle, Position, useReactFlow } from 'reactflow';
import type { NodeProps } from 'reactflow';
import type { SinkData } from '../domain/schema';

export default function SinkNode({ id, data }: NodeProps<SinkData>) {
    const { setNodes } = useReactFlow();

    const updateData = useCallback((field: keyof SinkData, value: string | number) => {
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
        <div className="p-2 border border-red-400 rounded-md bg-white min-w-[200px] shadow-sm">
            <Handle type="target" position={Position.Top} className="!bg-red-500" />
            <div className="border-b border-gray-100 mb-2 pb-1 font-bold text-gray-700 flex justify-between items-center">
                <span>Sink</span>
                <span className="text-[10px] text-gray-400">ID: {id}</span>
            </div>
            <div className="flex flex-col gap-2 text-xs">
                <div className="flex items-center justify-between">
                    <label className="text-gray-500">Commodity</label>
                    <input
                        type="text"
                        aria-label="Commodity"
                        className="border border-gray-300 rounded px-1 py-0.5 w-24 text-right focus:border-red-400 outline-none"
                        value={data.commodity}
                        onChange={(e) => updateData('commodity', e.target.value)}
                    />
                </div>
                <div className="flex items-center justify-between">
                    <label className="text-gray-500">Demand</label>
                    <input
                        type="number"
                        min="0"
                        aria-label="Demand"
                        className="border border-gray-300 rounded px-1 py-0.5 w-24 text-right focus:border-red-400 outline-none"
                        value={data.demand_cap}
                        onChange={(e) => updateData('demand_cap', parseFloat(e.target.value) || 0)}
                    />
                </div>
                <div className="flex items-center justify-between">
                    <label className="text-gray-500">Value ($)</label>
                    <input
                        type="number"
                        aria-label="Value ($)"
                        className="border border-gray-300 rounded px-1 py-0.5 w-24 text-right focus:border-red-400 outline-none"
                        value={data.unit_value}
                        onChange={(e) => updateData('unit_value', parseFloat(e.target.value) || 0)}
                    />
                </div>
            </div>
        </div>
    );
}
