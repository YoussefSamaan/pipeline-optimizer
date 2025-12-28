// Basic test to verify the app renders without crashing
import { render } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import App from '@/App';

// Mock ResizeObserver for React Flow
global.ResizeObserver = class ResizeObserver {
    observe() { }
    unobserve() { }
    disconnect() { }
};

describe('App', () => {
    it('renders the React Flow canvas', () => {
        const { container } = render(<App />);
        expect(container.getElementsByClassName('react-flow').length).toBeGreaterThan(0);
    });
});
