import { Handle, Position } from 'reactflow';
import type { NodeProps } from 'reactflow';
import type { SourceData } from '../domain/schema';

export default function SourceNode({ data }: NodeProps<SourceData>) {
    return (
        <div style={{ padding: '10px', border: '1px solid #4ade80', borderRadius: '5px', background: '#fff', minWidth: '150px' }}>
            <div style={{ borderBottom: '1px solid #eee', marginBottom: '5px', fontWeight: 'bold' }}>
                Source
            </div>
            <div style={{ fontSize: '12px' }}>
                <div>Commodity: {data.commodity}</div>
                <div>Cap: {data.supply_cap}</div>
                <div>Cost: ${data.unit_cost}</div>
            </div>
            <Handle type="source" position={Position.Bottom} />
        </div>
    );
}
