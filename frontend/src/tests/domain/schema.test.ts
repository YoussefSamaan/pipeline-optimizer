import { describe, it, expect } from 'vitest';
import {
    SolveMode,
    SolveStatus,
    ObjectiveKind,
    NodeType
} from '../../domain/schema';
import type {
    NodeSpec,
    SolveRequest
} from '../../domain/schema';

describe('Domain Schema', () => {
    it('should allow creating a valid SolveRequest object', () => {
        // Create a minimal valid request to prove types work
        const node: NodeSpec = {
            id: 'n1',
            type: NodeType.SOURCE,
            name: 'Test Source',
            source: {
                commodity: 'Water',
                supply_cap: 100,
                unit_cost: 0,
            }
        };

        const request: SolveRequest = {
            nodes: [node],
            edges: [],
            options: {
                mode: SolveMode.LP,
                objective: {
                    kind: ObjectiveKind.MAX_PROFIT
                }
            }
        };

        expect(request).toBeDefined();
        expect(request.nodes).toHaveLength(1);
        expect(request.options.mode).toBe("lp"); // Value check for enum
    });

    it('should have correct enum values', () => {
        expect(SolveStatus.OPTIMAL).toBe('optimal');
        expect(NodeType.PROCESS).toBe('process');
        expect(ObjectiveKind.MAX_PROFIT).toBe('max_profit');
    });
});
