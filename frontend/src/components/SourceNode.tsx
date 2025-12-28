import { Handle, Position } from 'reactflow';
import type { NodeProps } from 'reactflow';
import type { SourceData } from '../domain/schema';

export default function SourceNode({ data }: NodeProps<SourceData>) {
    return (
        <div className="p-2 border border-green-400 rounded-md bg-white min-w-[150px]">
            <div className="border-b border-gray-100 mb-1 font-bold">
                Source
            </div>
            <div className="text-xs">
                <div>Commodity: {data.commodity}</div>
                <div>Cap: {data.supply_cap}</div>
                <div>Cost: ${data.unit_cost}</div>
            </div>
            <Handle type="source" position={Position.Bottom} />
        </div>
    );
}
