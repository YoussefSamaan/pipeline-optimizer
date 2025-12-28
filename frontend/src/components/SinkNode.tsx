import { Handle, Position } from 'reactflow';
import type { NodeProps } from 'reactflow';
import type { SinkData } from '../domain/schema';

export default function SinkNode({ data }: NodeProps<SinkData>) {
    return (
        <div className="p-2 border border-red-400 rounded-md bg-white min-w-[150px]">
            <Handle type="target" position={Position.Top} />
            <div className="border-b border-gray-100 mb-1 font-bold">
                Sink
            </div>
            <div className="text-xs">
                <div>Commodity: {data.commodity}</div>
                <div>Demand: {data.demand_cap}</div>
                <div>Value: ${data.unit_value}</div>
            </div>
        </div>
    );
}
