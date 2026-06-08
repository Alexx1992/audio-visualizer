import { describe, expect, it, vi } from 'vitest';
import { VisualizerRenderer } from '../../src/renderers/VisualizerRenderer.js';

class FakeResizeObserver {
  observe() {}

  disconnect() {}
}

describe('VisualizerRenderer', () => {
  it('calculates centered bar layout from canvas width', () => {
    vi.stubGlobal('ResizeObserver', FakeResizeObserver);

    const canvas = document.createElement('canvas');
    canvas.getContext = () => ({
      clearRect: vi.fn(),
      createLinearGradient: () => ({ addColorStop: vi.fn() }),
      fillRect: vi.fn(),
      setTransform: vi.fn(),
      fillStyle: ''
    });
    canvas.getBoundingClientRect = () => ({ width: 800, height: 600 });

    const renderer = new VisualizerRenderer(canvas);
    const layout = renderer.calculateLayout(800);

    expect(layout.barCount).toBe(160);
    expect(layout.contentWidth).toBe(797);
    expect(layout.startX).toBeCloseTo(1.5);

    renderer.destroy();
    vi.unstubAllGlobals();
  });
});
