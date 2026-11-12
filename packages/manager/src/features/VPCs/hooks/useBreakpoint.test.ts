import { act, renderHook } from '@testing-library/react';

import {
  getActiveBreakpointIndex,
  THEME_BREAKPOINT_PX,
  useBreakpoint,
} from './useBreakpoint';

describe('useBreakpoint', () => {
  const originalMatchMedia = window.matchMedia;
  const originalInnerWidth = window.innerWidth;

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      value: originalInnerWidth,
    });
  });

  it('returns true when media query matches', () => {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      addEventListener: vi.fn(),
      matches: query.includes('min-width'),
      media: query,
      removeEventListener: vi.fn(),
    }));

    const { result } = renderHook(() => useBreakpoint('up', 'sm'));
    expect(result.current).toBe(true);
  });

  it('returns false when media query does not match', () => {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      addEventListener: vi.fn(),
      matches: false,
      media: query,
      removeEventListener: vi.fn(),
    }));

    const { result } = renderHook(() => useBreakpoint('down', 'lg'));
    expect(result.current).toBe(false);
  });

  it('builds a never-matching query for down xs', () => {
    const matchMedia = vi.fn().mockImplementation((query: string) => ({
      addEventListener: vi.fn(),
      matches: false,
      media: query,
      removeEventListener: vi.fn(),
    }));
    window.matchMedia = matchMedia;

    renderHook(() => useBreakpoint('down', 'xs'));
    expect(matchMedia).toHaveBeenCalledWith('(max-width: -1px)');
  });

  it('getActiveBreakpointIndex reflects window width', () => {
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      value: THEME_BREAKPOINT_PX.md + 10,
    });

    expect(getActiveBreakpointIndex()).toBeGreaterThanOrEqual(2);
  });

  it('updates when matchMedia change fires', () => {
    let listener: (() => void) | undefined;
    let matches = false;

    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      addEventListener: (_: string, handler: () => void) => {
        listener = handler;
      },
      get matches() {
        return matches;
      },
      media: query,
      removeEventListener: vi.fn(),
    }));

    const { result } = renderHook(() => useBreakpoint('up', 'md'));
    expect(result.current).toBe(false);

    act(() => {
      matches = true;
      listener?.();
    });

    expect(result.current).toBe(true);
  });
});
