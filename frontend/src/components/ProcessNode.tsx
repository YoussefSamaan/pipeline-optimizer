import { useCallback, useRef } from 'react';
import { Handle, Position, useReactFlow } from 'reactflow';
import type { NodeProps } from 'reactflow';
import { Plus, X } from 'lucide-react';
import type { ProcessData } from '../domain/schema';
import { propagateCommodityRename } from '../utils/graphUtils';

export default function ProcessNode({ id, data, selected }: NodeProps<ProcessData>) {
    const { setNodes, setEdges, getNodes, getEdges } = useReactFlow();

    const updateField = useCallback((field: keyof ProcessData, value: string | number | undefined) => {
        setNodes((nds) =>
            nds.map((node) => {
                if (node.id === id) {
                    return { ...node, data: { ...node.data, [field]: value } };
                }
                return node;
            })
        );
    }, [id, setNodes]);

    // Helper to update item in a list (inputs or outputs)
    const updateList = useCallback((type: 'inputs' | 'outputs', index: number, field: 'commodity' | 'qty', value: string | number) => {
        if (field === 'commodity' && typeof value === 'string') {
            const list = [...(data[type] || [])];
            const oldCommodity = list[index].commodity;
            const newCommodity = value;

            const direction = 'downstream';

            const { nodes, edges } = propagateCommodityRename(
                getNodes(),
                getEdges(),
                id,
                oldCommodity,
                newCommodity,
                direction
            );
            setNodes(nodes);
            setEdges(edges);
        } else {
            setNodes((nds) =>
                nds.map((node) => {
                    if (node.id === id) {
                        const list = [...(node.data[type] || [])];
                        list[index] = { ...list[index], [field]: value };
                        return { ...node, data: { ...node.data, [type]: list } };
                    }
                    return node;
                })
            );
        }
    }, [id, data, setNodes, setEdges, getNodes, getEdges]);

    const addItem = useCallback((type: 'inputs' | 'outputs') => {
        setNodes((nds) =>
            nds.map((node) => {
                if (node.id === id) {
                    const list = [...(node.data[type] || [])];
                    list.push({ commodity: 'New', qty: 1 });
                    return { ...node, data: { ...node.data, [type]: list } };
                }
                return node;
            })
        );
    }, [id, setNodes]);

    const removeItem = useCallback((type: 'inputs' | 'outputs', index: number) => {
        setNodes((nds) =>
            nds.map((node) => {
                if (node.id === id) {
                    const list = [...(node.data[type] || [])];
                    list.splice(index, 1);
                    return { ...node, data: { ...node.data, [type]: list } };
                }
                return node;
            })
        );
    }, [id, setNodes]);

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
            className={`p-2 border rounded-md bg-white min-w-[200px] shadow-sm transition-all ${selected ? 'border-blue-500 ring-2 ring-blue-100' : 'border-blue-300'}`}>
            <Handle type="target" position={Position.Left} className="!bg-blue-500" />

            <div className="border-b border-gray-100 mb-2 pb-1 font-bold text-gray-700 flex justify-between items-center gap-2">
                <span className="truncate">{data.name || 'Process'}</span>
                <span className="text-[10px] text-gray-400 whitespace-nowrap">ID: {id}</span>
            </div>

            {/* Summary View */}
            {!selected && (
                <div className="flex flex-col gap-1 text-[10px] text-gray-600 font-medium text-center py-1">
                    <div className="flex justify-center gap-2 text-gray-400">
                        <span>Run $: {data.run_cost}</span>
                        <span className={data.run_qty !== undefined ? "text-blue-600 font-bold" : ""}>
                            Run: {data.run_qty !== undefined ? data.run_qty : 0} / {data.run_cap ?? '∞'}
                        </span>
                    </div>
                    <div className="flex flex-col gap-0.5 text-[9px] text-gray-500 mt-1 text-left px-1">
                        <div className="truncate">In: {(data.inputs || []).map(i => `${i.commodity} (${i.qty})`).join(', ') || '-'}</div>
                        <div className="truncate">Out: {(data.outputs || []).map(o => `${o.commodity} (${o.qty})`).join(', ') || '-'}</div>
                    </div>
                </div>
            )}

            {/* Expanded Content */}
            {selected && (
                <>
                    {/* Scalar Fields */}
                    <div className="flex gap-2 mb-2 items-end">
                        <div className="flex flex-col">
                            <label className="text-[10px] text-gray-500">Name</label>
                            <input
                                type="text"
                                aria-label="Name"
                                placeholder="Process"
                                className="border border-gray-300 rounded px-1 py-0.5 w-24 text-xs outline-none focus:border-blue-400"
                                value={data.name || ''}
                                onChange={(e) => updateField('name', e.target.value)}
                            />
                        </div>
                        <div className="flex flex-col">
                            <label className="text-[10px] text-gray-500">Run Cost</label>
                            <input
                                type="number"
                                aria-label="Run Cost"
                                className="border border-gray-300 rounded px-1 py-0.5 w-16 text-xs outline-none focus:border-blue-400 no-spinner"
                                value={data.run_cost}
                                onChange={(e) => updateField('run_cost', parseFloat(e.target.value) || 0)}
                            />
                        </div>
                        <div className="flex flex-col">
                            <label className="text-[10px] text-gray-500">Run Cap</label>
                            <input
                                type="number"
                                placeholder="∞"
                                aria-label="Run Cap"
                                className="border border-gray-300 rounded px-1 py-0.5 w-16 text-xs outline-none focus:border-blue-400 no-spinner"
                                value={data.run_cap ?? ''}
                                onChange={(e) => updateField('run_cap', e.target.value === '' ? undefined : parseFloat(e.target.value))}
                            />
                        </div>
                    </div>

                    {/* Inputs List */}
                    <div className="mb-2">
                        <div className="flex justify-between items-center mb-1">
                            <div className="text-[10px] font-bold text-gray-600">Inputs</div>
                            {/* Inputs are managed by edges, no manual add button */}
                        </div>
                        <div className="flex flex-col gap-1">
                            {(data.inputs || []).map((item, idx) => (
                                <div key={idx} className="flex gap-2 items-center">
                                    <input
                                        className="border border-gray-200 rounded px-1 py-0.5 w-full text-[10px] outline-none focus:border-blue-300 bg-gray-50 text-gray-500"
                                        value={item.commodity}
                                        readOnly
                                        aria-label={`Input Commodity ${idx}`}
                                    />
                                    <input
                                        type="number"
                                        className="border border-gray-200 rounded px-1 py-0.5 w-12 text-[10px] outline-none focus:border-blue-300 no-spinner"
                                        value={item.qty}
                                        aria-label={`Input Qty ${idx}`}
                                        onChange={(e) => updateList('inputs', idx, 'qty', parseFloat(e.target.value))}
                                    />
                                    {/* No remove button for inputs, remove edge instead */}
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Outputs List */}
                    <div>
                        <div className="flex justify-between items-center mb-1">
                            <div className="text-[10px] font-bold text-gray-600">Outputs</div>
                            <button onClick={() => addItem('outputs')} className="text-gray-400 hover:text-blue-500" aria-label="Add Output"><Plus size={12} /></button>
                        </div>
                        <div className="flex flex-col gap-1">
                            {(data.outputs || []).map((item, idx) => (
                                <div key={idx} className="flex gap-2 items-center">
                                    <input
                                        className="border border-gray-200 rounded px-1 py-0.5 w-full text-[10px] outline-none focus:border-blue-300"
                                        value={item.commodity}
                                        aria-label={`Output Commodity ${idx}`}
                                        onChange={(e) => updateList('outputs', idx, 'commodity', e.target.value)}
                                    />
                                    <input
                                        type="number"
                                        className="border border-gray-200 rounded px-1 py-0.5 w-12 text-[10px] outline-none focus:border-blue-300 no-spinner"
                                        value={item.qty}
                                        aria-label={`Output Qty ${idx}`}
                                        onChange={(e) => updateList('outputs', idx, 'qty', parseFloat(e.target.value))}
                                    />
                                    <button onClick={() => removeItem('outputs', idx)} className="text-gray-300 hover:text-red-400" aria-label={`Remove Output ${idx}`}>
                                        <X size={12} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                </>
            )}

            <Handle type="source" position={Position.Right} className="!bg-blue-500" />
        </div>
    );
}
