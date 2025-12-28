import { Handle, Position } from 'reactflow';
import type { NodeProps } from 'reactflow';
import type { SinkData } from '../domain/schema';

export default function SinkNode({ data }: NodeProps<SinkData>) {
    return (
        <div style={{ padding: '10px', border: '1px solid #f87171', borderRadius: '5px', background: '#fff', minWidth: '150px' }}>
            <Handle type="target" position={Position.Top} />
            <div style={{ borderBottom: '1px solid #eee', marginBottom: '5px', fontWeight: 'bold' }}>
                Sink
            </div>
            <div style={{ fontSize: '12px' }}>
                <div>Commodity: {data.commodity}</div>
                <div>Demand: {data.demand_cap}</div>
                <div>Value: ${data.unit_value}</div>
            </div>
        </div>
    );
}
