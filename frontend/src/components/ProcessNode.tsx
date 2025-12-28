import { Handle, Position } from 'reactflow';
import type { NodeProps } from 'reactflow';
import type { ProcessData } from '../domain/schema';

export default function ProcessNode({ data }: NodeProps<ProcessData>) {
    return (
        <div style={{ padding: '10px', border: '1px solid #60a5fa', borderRadius: '5px', background: '#fff', minWidth: '150px' }}>
            <Handle type="target" position={Position.Top} />
            <div style={{ borderBottom: '1px solid #eee', marginBottom: '5px', fontWeight: 'bold' }}>
                Process
            </div>
            <div style={{ fontSize: '12px' }}>
                <div>Cost: ${data.run_cost}</div>
                {data.run_cap !== undefined && <div>Cap: {data.run_cap}</div>}
                <div style={{ marginTop: '5px' }}>
                    <strong>In:</strong>
                    {data.inputs.map((i, idx) => <div key={idx}>{i.commodity}: {i.qty}</div>)}
                </div>
                <div style={{ marginTop: '5px' }}>
                    <strong>Out:</strong>
                    {data.outputs.map((o, idx) => <div key={idx}>{o.commodity}: {o.qty}</div>)}
                </div>
            </div>
            <Handle type="source" position={Position.Bottom} />
        </div>
    );
}
