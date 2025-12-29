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

    // Calculate curvature based on index
    // If total > 1, offset from center. Center logic depends on existing getBezierPath?
    // ReactFlow's BaseEdge uses path. We can construct a custom bezier path.
    // Or we can simple adjust getBezierPath params if supported? No, getBezierPath is standard.
    // We need to implement custom path string generation or logic.
    // Common approach: Use curved path with offset control points.

    // Simple approach: Shift source/target Y visually? No, wires should curve.
    // Let's use getBezierPath parameters but we can't easily change control points via it directly unless we pass custom ones.
    // Actually getBezierPath returns [path, labelX, labelY, offsetX, offsetY] .. check docs or valid usage.
    // It returns [pathString, labelX, labelY].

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
        evt.stopPropagation();
        setIsEditing(true);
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
                    onClick={!isEditing ? onEdgeClick : undefined}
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
                                    className="border border-gray-300 rounded px-1 py-1 w-full text-xs outline-none focus:border-blue-500"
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
                                    className="border border-gray-300 rounded px-1 py-1 w-full text-xs outline-none focus:border-blue-500"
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
                            {data?.cap !== undefined && <div className="text-gray-600">Cap: {data.cap}</div>}
                            {data?.unit_cost !== undefined && <div className="text-gray-600">Cost: ${data.unit_cost}</div>}
                        </>
                    )}
                </div>
            </EdgeLabelRenderer>
        </>
    );
}
