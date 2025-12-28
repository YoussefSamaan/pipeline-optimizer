import {
    BaseEdge,
    EdgeLabelRenderer,
    getBezierPath,
} from 'reactflow';
import type { EdgeProps } from 'reactflow';
import type { EdgeSpec } from '../domain/schema';

export default function CustomEdge({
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
    const [edgePath, labelX, labelY] = getBezierPath({
        sourceX,
        sourceY,
        sourcePosition,
        targetX,
        targetY,
        targetPosition,
    });

    return (
        <>
            <BaseEdge path={edgePath} markerEnd={markerEnd} style={style} />
            <EdgeLabelRenderer>
                <div
                    style={{
                        transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
                    }}
                    className="absolute pointer-events-auto bg-white p-1 border border-gray-300 rounded text-center text-xs nodrag nopan"
                >
                    {data?.commodity && <div><strong>{data.commodity}</strong></div>}
                    {data?.cap !== undefined && <div>Cap: {data.cap}</div>}
                    {data?.unit_cost !== undefined && <div>Cost: ${data.unit_cost}</div>}
                </div>
            </EdgeLabelRenderer>
        </>
    );
}
