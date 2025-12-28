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
                        position: 'absolute',
                        transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
                        fontSize: 12,
                        pointerEvents: 'all',
                        backgroundColor: '#fff',
                        padding: '5px',
                        border: '1px solid #ccc',
                        borderRadius: '5px',
                        textAlign: 'center',
                    }}
                    className="nodrag nopan"
                >
                    {data?.commodity && <div><strong>{data.commodity}</strong></div>}
                    {data?.cap !== undefined && <div>Cap: {data.cap}</div>}
                    {data?.unit_cost !== undefined && <div>Cost: ${data.unit_cost}</div>}
                </div>
            </EdgeLabelRenderer>
        </>
    );
}
