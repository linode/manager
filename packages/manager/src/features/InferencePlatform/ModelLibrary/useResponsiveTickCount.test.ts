import { act, renderHook } from '@testing-library/react';

import { useResponsiveTickCount } from './useResponsiveTickCount';

let notifyResize: (() => void) | null = null;

class MockResizeObserver {
  disconnect = vi.fn();
  observe = vi.fn();
  unobserve = vi.fn();

  constructor(callback: ResizeObserverCallback) {
    notifyResize = () => callback([], this as unknown as ResizeObserver);
  }
}

const originalResizeObserver = window.ResizeObserver;

describe('useResponsiveTickCount', () => {
  beforeEach(() => {
    window.ResizeObserver = MockResizeObserver;
    notifyResize = null;
  });

  afterEach(() => {
    window.ResizeObserver = originalResizeObserver;
  });

  it('updates the count from the slider container width', () => {
    const slider = document.createElement('div');
    let sliderWidth = 410;
    vi.spyOn(slider, 'getBoundingClientRect').mockImplementation(
      () => ({ width: sliderWidth }) as DOMRect
    );

    const sliderWidthRef = { current: slider };
    const { result } = renderHook(() => useResponsiveTickCount(sliderWidthRef));

    expect(result.current).toBe(9);

    act(() => {
      sliderWidth = 340;
      notifyResize?.();
    });

    expect(result.current).toBe(7);
  });
});
