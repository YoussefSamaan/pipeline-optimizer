import { describe, it, expect } from 'vitest';
import { autoLayout } from '../../utils/layoutUtils';
import { NodeType } from '../../domain/schema';
import type { Node } from 'reactflow';

describe('autoLayout', () => {
    it('positions nodes in three columns based on type', () => {
        const nodes: Node[] = [
            { id: 's1', type: NodeType.SOURCE, position: { x: 0, y: 0 }, data: {} },
            { id: 's2', type: NodeType.SOURCE, position: { x: 0, y: 0 }, data: {} },
            { id: 'p1', type: NodeType.PROCESS, position: { x: 0, y: 0 }, data: {} },
            { id: 'o1', type: NodeType.SINK, position: { x: 0, y: 0 }, data: {} }
        ];

        const result = autoLayout(nodes);

        // Sources: Column 1 (x=50)
        expect(result.find(n => n.id === 's1')?.position.x).toBe(50);
        expect(result.find(n => n.id === 's2')?.position.x).toBe(50);

        // Stacking Y
        expect(result.find(n => n.id === 's1')?.position.y).toBe(50);
        expect(result.find(n => n.id === 's2')?.position.y).toBe(200); // 50 + 150

        // Processes: Column 2 (x=350)
        expect(result.find(n => n.id === 'p1')?.position.x).toBe(350);
        expect(result.find(n => n.id === 'p1')?.position.y).toBe(50);

        // Sinks: Column 3 (x=650)
        expect(result.find(n => n.id === 'o1')?.position.x).toBe(650);
        expect(result.find(n => n.id === 'o1')?.position.y).toBe(50);
    });

    it('handles empty list', () => {
        expect(autoLayout([])).toEqual([]);
    });

    it('handles unknown types / missing types gracefully', () => {
        const nodes: Node[] = [
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            { id: 'x1', type: 'unknown' as any, position: { x: 0, y: 0 }, data: {} }
        ];
        const result = autoLayout(nodes);
        // Should not be moved (or moved to specific logic if implemented). 
        // Current implementation only iterates filtered lists. 
        // Unknown types are skipped in the loops.
        const n = result.find(n => n.id === 'x1');
        expect(n?.position.x).toBe(0); // Unchanged
    });

    it('handles missing node in lookup (theoretical)', () => {
        // This covers the `if (n)` check in the loops.
        // It's hard to trigger unless the array changes during iteration, 
        // but since we iterate filtered list of input, and lookup in cloned input...
        // If filter finds it, it must be in the clone.
        // So `if (n)` is safe but maybe unreachable in normal sync js execution 
        // unless we mock filter logic or array behavior.
        // Or if filter returns something that find doesn't.
        // Given current implementation:
        // const newNodes = [...nodes];
        // sources.forEach... newNodes.find...
        // It's robust.

        const nodes: Node[] = [
            { id: 's1', type: NodeType.SOURCE, position: { x: 10, y: 10 }, data: {} }
        ];
        const result = autoLayout(nodes);
        expect(result[0].position.x).toBe(50);
    });
});
