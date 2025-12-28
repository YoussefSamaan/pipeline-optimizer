import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import CustomEdge from '@/components/CustomEdge';
import { ReactFlowProvider, Position } from 'reactflow';
import type { EdgeProps } from 'reactflow';
import type { EdgeSpec } from '@/domain/schema';

// Mock EdgeLabelRenderer to render children directly, as it usually portals
vi.mock('reactflow', async () => {
    const actual = await vi.importActual('reactflow');
    return {
        ...actual,
        EdgeLabelRenderer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    };
});

describe('CustomEdge', () => {
    it('renders edge data correctly', () => {
        const data: EdgeSpec = {
            id: 'e1',
            u: 's1',
            v: 't1',
            commodity: 'Water',
            cap: 100,
            unit_cost: 2
        };

        const props: EdgeProps<EdgeSpec> = {
            id: 'e1',
            source: 's1',
            target: 't1',
            sourceX: 0,
            sourceY: 0,
            targetX: 100,
            targetY: 100,
            sourcePosition: Position.Bottom,
            targetPosition: Position.Top,
            data,
            selected: false,
            animated: false,
            label: '',
            interactionWidth: 0,
            markerStart: '',
            markerEnd: '',
            style: {}
        };

        render(
            <ReactFlowProvider>
                <CustomEdge {...props} />
            </ReactFlowProvider>
        );

        // Check if label data is present
        expect(screen.getByText('Water')).toBeInTheDocument();
        expect(screen.getByText('Cap: 100')).toBeInTheDocument();
        expect(screen.getByText('Cost: $2')).toBeInTheDocument();
    });
});
