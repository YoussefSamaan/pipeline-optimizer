import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import OutputSelectionModal from '@/components/OutputSelectionModal';

// Ensure we test the real component, not a mock from another test file if leaked
vi.unmock('@/components/OutputSelectionModal');

describe('OutputSelectionModal', () => {
    it('does not render when closed', () => {
        render(
            <OutputSelectionModal
                isOpen={false}
                outputs={['A', 'B']}
                onSelect={() => { }}
                onCancel={() => { }}
            />
        );
        expect(screen.queryByText('Select Output')).not.toBeInTheDocument();
    });

    it('renders with outputs when open', () => {
        render(
            <OutputSelectionModal
                isOpen={true}
                outputs={['A', 'B']}
                onSelect={() => { }}
                onCancel={() => { }}
            />
        );
        expect(screen.getByText('Select Output')).toBeInTheDocument();
        expect(screen.getByText('A')).toBeInTheDocument();
        expect(screen.getByText('B')).toBeInTheDocument();
    });

    it('calls onSelect when an output is clicked', () => {
        const onSelect = vi.fn();
        render(
            <OutputSelectionModal
                isOpen={true}
                outputs={['A', 'B']}
                onSelect={onSelect}
                onCancel={() => { }}
            />
        );
        fireEvent.click(screen.getByText('B'));
        expect(onSelect).toHaveBeenCalledWith('B');
    });

    it('calls onCancel when close button is clicked', () => {
        const onCancel = vi.fn();
        render(
            <OutputSelectionModal
                isOpen={true}
                outputs={['A', 'B']}
                onSelect={() => { }}
                onCancel={onCancel}
            />
        );
        fireEvent.click(screen.getByRole('button', { name: /close modal/i }));
        expect(onCancel).toHaveBeenCalled();
    });
});
