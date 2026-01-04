import { useCallback, useRef } from 'react';
import { Handle, Position, useReactFlow } from 'reactflow';
import type { NodeProps } from 'reactflow';
import type { SinkData } from '../domain/schema';
import { propagateCommodityRename } from '../utils/graphUtils';

export default function SinkNode({ id, data, selected }: NodeProps<SinkData>) {
    const { setNodes, setEdges, getNodes, getEdges } = useReactFlow();

    const updateData = useCallback((field: keyof SinkData, value: string | number) => {
        if (field === 'commodity' && typeof value === 'string') {
            const oldCommodity = data.commodity;
            const newCommodity = value;
            const { nodes, edges } = propagateCommodityRename(
                getNodes(),
                getEdges(),
                id,
                oldCommodity,
                newCommodity,
                'upstream'
            );
            setNodes(nodes);
            setEdges(edges);
        } else {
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
        }
    }, [id, data.commodity, setNodes, setEdges, getNodes, getEdges]);

    // Track selection state at the start of interaction
    const wasSelectedRef = useRef(false);

    const handlePointerDown = () => {
        wasSelectedRef.current = selected;
    };

    const handleClick = (e: React.MouseEvent) => {
        const target = e.target as HTMLElement;
        // Check if click is on or inside an interactive element
        if (target.closest('input') || target.closest('button') || target.closest('textarea') || target.closest('select')) {
            return;
        }

        if (wasSelectedRef.current) {
            e.stopPropagation();
            setNodes((nodes) =>
                nodes.map((n) => (n.id === id ? { ...n, selected: false } : n))
            );
        }
    };

    return (
        <div
            onClick={handleClick}
            onPointerDown={handlePointerDown}
            className={`p-2 border rounded-md bg-white min-w-[150px] shadow-sm transition-all ${selected ? 'border-purple-500 ring-2 ring-purple-100' : 'border-purple-300'}`}>
            <Handle type="target" position={Position.Left} className="!bg-purple-500" />
            <div className="border-b border-gray-100 mb-2 pb-1 font-bold text-gray-700 flex justify-between items-center gap-2">
                <span className="truncate">{data.name || 'Sink'}</span>
                <span className="text-[10px] text-gray-400 whitespace-nowrap">ID: {id}</span>
            </div>

            {/* Summary View */}
            {!selected && (
                <div className="flex flex-col gap-1 text-[10px] text-gray-600 font-medium text-center py-1">
                    <div>{data.commodity || 'Empty'}</div>
                    <div className="flex justify-center gap-2 text-gray-400">
                        <span className={data.delivered_qty !== undefined ? "text-blue-600 font-bold" : ""}>
                            Del: {data.delivered_qty !== undefined ? data.delivered_qty : 0} / {data.demand_cap}
                        </span>
                        <span>$: {data.unit_value}</span>
                    </div>
                </div>
            )}

            {/* Expanded Content */}
            {selected && (
                <div className="flex flex-col gap-2 text-xs">
                    <div className="flex items-center justify-between">
                        <label className="text-gray-500">Name</label>
                        <input
                            type="text"
                            aria-label="Name"
                            className="border border-gray-300 rounded px-1 py-0.5 w-24 text-right focus:border-purple-400 outline-none"
                            value={data.name || ''}
                            onChange={(e) => updateData('name', e.target.value)}
                            placeholder="Sink"
                        />
                    </div>
                    <div className="flex items-center justify-between">
                        <label className="text-gray-500">Commodity</label>
                        <input
                            type="text"
                            aria-label="Commodity"
                            className="border border-gray-300 rounded px-1 py-0.5 w-24 text-right focus:border-purple-400 outline-none"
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
                            className="border border-gray-300 rounded px-1 py-0.5 w-24 text-right focus:border-purple-400 outline-none no-spinner"
                            value={data.demand_cap}
                            onChange={(e) => updateData('demand_cap', parseFloat(e.target.value) || 0)}
                        />
                    </div>
                    <div className="flex items-center justify-between">
                        <label className="text-gray-500">Value ($)</label>
                        <input
                            type="number"
                            aria-label="Value ($)"
                            className="border border-gray-300 rounded px-1 py-0.5 w-24 text-right focus:border-purple-400 outline-none no-spinner"
                            value={data.unit_value}
                            onChange={(e) => updateData('unit_value', parseFloat(e.target.value) || 0)}
                        />
                    </div>
                </div>
            )}
        </div>
    );
}
