import { Handle, Position } from 'reactflow';
import type { NodeProps } from 'reactflow';
import type { ProcessData } from '../domain/schema';

export default function ProcessNode({ data }: NodeProps<ProcessData>) {
    return (
        <div className="p-2 border border-blue-400 rounded-md bg-white min-w-[150px]">
            <Handle type="target" position={Position.Top} />
            <div className="border-b border-gray-100 mb-1 font-bold">
                Process
            </div>
            <div className="text-xs">
                <div>Cost: ${data.run_cost}</div>
                {data.run_cap !== undefined && <div>Cap: {data.run_cap}</div>}
                <div className="mt-1">
                    <strong>In:</strong>
                    {data.inputs.map((i, idx) => <div key={idx}>{i.commodity}: {i.qty}</div>)}
                </div>
                <div className="mt-1">
                    <strong>Out:</strong>
                    {data.outputs.map((o, idx) => <div key={idx}>{o.commodity}: {o.qty}</div>)}
                </div>
            </div>
            <Handle type="source" position={Position.Bottom} />
        </div>
    );
}
