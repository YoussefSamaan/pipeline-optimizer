import { useState, useCallback, useRef, useEffect } from 'react';
import {
    BaseEdge,
    EdgeLabelRenderer,
    getBezierPath,
    useReactFlow,
} from 'reactflow';
import type { EdgeProps } from 'reactflow';
import type { EdgeSpec } from '../domain/schema';

export default function CustomEdge({
    id,
    source,
    target,
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    style = {},
    markerEnd,
    data,
}: EdgeProps<EdgeSpec>) {
    const { setEdges, getEdges } = useReactFlow();
    const [isEditing, setIsEditing] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    // Dynamic path calculation for parallel edges
    const allEdges = getEdges();

    // Filter edges that share the same source and target
    const parallelEdges = allEdges.filter(e => e.source === source && e.target === target);

    // Sort to ensure consistent order
    parallelEdges.sort((a, b) => a.id.localeCompare(b.id));

    const index = parallelEdges.findIndex(e => e.id === id);
    const total = parallelEdges.length;

    let path = '';
    let lx = 0;
    let ly = 0;

    if (total <= 1) {
        [path, lx, ly] = getBezierPath({
            sourceX,
            sourceY,
            sourcePosition,
            targetX,
            targetY,
            targetPosition,
        });
    } else {
        const spacing = 100; // Increased from 50
        const middle = (total - 1) / 2;
        const offset = (index - middle) * spacing;

        const centerX = (sourceX + targetX) / 2;
        const centerY = (sourceY + targetY) / 2;

        const isHorizontal = sourcePosition === 'left' || sourcePosition === 'right';

        if (isHorizontal) {
            const cp1x = sourceX + (targetX - sourceX) * 0.5;
            const cp1y = sourceY + offset;
            const cp2x = targetX - (targetX - sourceX) * 0.5;
            const cp2y = targetY + offset;

            path = `M${sourceX},${sourceY} C${cp1x},${cp1y} ${cp2x},${cp2y} ${targetX},${targetY}`;
            lx = centerX;
            ly = centerY + offset;
        } else {
            const cp1x = sourceX + offset;
            const cp1y = sourceY + (targetY - sourceY) * 0.5;
            const cp2x = targetX + offset;
            const cp2y = targetY - (targetY - sourceY) * 0.5;

            path = `M${sourceX},${sourceY} C${cp1x},${cp1y} ${cp2x},${cp2y} ${targetX},${targetY}`;
            lx = centerX + offset;
            ly = centerY;
        }
    }

    const [edgePath, labelX, labelY] = [path, lx, ly];

    const onEdgeClick = (evt: React.MouseEvent) => {
        const target = evt.target as HTMLElement;
        if (['INPUT', 'SELECT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) {
            return;
        }
        setIsEditing((prev) => !prev);
    };

    const handleClickOutside = useCallback((event: MouseEvent) => {
        if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
            setIsEditing(false);
        }
    }, []);

    useEffect(() => {
        if (isEditing) {
            // Use capture phase to ensure we handle clicks even if propagation is stopped by usage of stopPropagation
            window.addEventListener('mousedown', handleClickOutside, { capture: true });
        } else {
            window.removeEventListener('mousedown', handleClickOutside, { capture: true });
        }
        return () => {
            window.removeEventListener('mousedown', handleClickOutside, { capture: true });
        };
    }, [isEditing, handleClickOutside]);

    const updateData = (field: keyof EdgeSpec, value: number | undefined) => {
        setEdges((edges) =>
            edges.map((edge) => {
                if (edge.id === id) {
                    return { ...edge, data: { ...edge.data, [field]: value } };
                }
                return edge;
            })
        );
    };

    return (
        <>
            <BaseEdge path={edgePath} markerEnd={markerEnd} style={style} />
            <EdgeLabelRenderer>
                <div
                    ref={containerRef}
                    style={{
                        transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
                        zIndex: isEditing ? 10 : 1, // Bring to front when editing
                    }}
                    className={`absolute pointer-events-auto bg-white border rounded text-xs nodrag nopan ${isEditing
                        ? 'p-3 border-blue-500 shadow-lg min-w-[150px]'
                        : 'p-1 border-gray-300 hover:border-blue-400 cursor-pointer text-center'
                        }`}
                    onClick={onEdgeClick}
                >
                    {isEditing ? (
                        <div className="flex flex-col gap-2">
                            <div className="font-bold text-gray-700 text-sm border-b pb-1 mb-1">
                                {data?.commodity || "Edge"}
                            </div>
                            <div className="flex flex-col gap-1">
                                <label className="text-[10px] text-gray-500 font-semibold">Cap</label>
                                <input
                                    type="number"
                                    placeholder="∞"
                                    className="border border-gray-300 rounded px-1 py-1 w-full text-xs outline-none focus:border-blue-500 no-spinner"
                                    value={data?.cap ?? ''}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        updateData('cap', val === '' ? undefined : parseFloat(val));
                                    }}
                                />
                            </div>
                            <div className="flex flex-col gap-1">
                                <label className="text-[10px] text-gray-500 font-semibold">Unit Cost</label>
                                <input
                                    type="number"
                                    placeholder="0"
                                    className="border border-gray-300 rounded px-1 py-1 w-full text-xs outline-none focus:border-blue-500 no-spinner"
                                    value={data?.unit_cost ?? ''}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        const parsed = parseFloat(val);
                                        updateData('unit_cost', val === '' || isNaN(parsed) ? undefined : parsed);
                                    }}
                                />
                            </div>
                        </div>
                    ) : (
                        // View Mode
                        <>
                            {data?.commodity && <div className="font-bold px-1">{data.commodity}</div>}
                            {data?.flow !== undefined && (
                                <div className="text-blue-600 font-bold border-b border-gray-100 mb-1 pb-1">
                                    Flow: {data.flow}
                                </div>
                            )}
                            {data?.cap !== undefined && <div className="text-gray-600">Cap: {data.cap}</div>}
                            {data?.unit_cost !== undefined && <div className="text-gray-600">Cost: ${data.unit_cost}</div>}
                        </>
                    )}
                </div>
            </EdgeLabelRenderer>
        </>
    );
}
