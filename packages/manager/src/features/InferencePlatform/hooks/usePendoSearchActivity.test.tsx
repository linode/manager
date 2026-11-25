import { act, renderHook } from '@testing-library/react';

import { usePendoSearchActivity } from './usePendoSearchActivity';

describe('usePendoSearchActivity', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('debounces changed queries and sends no search text to Pendo', () => {
    const track = vi.fn();
    vi.stubGlobal('pendo', { track });
    const { rerender } = renderHook(
      ({ query }) =>
        usePendoSearchActivity(query, 'inference-model-library-search'),
      { initialProps: { query: '' } }
    );

    rerender({ query: 'private' });
    act(() => vi.advanceTimersByTime(200));
    rerender({ query: 'private query' });
    act(() => vi.advanceTimersByTime(399));
    expect(track).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(1));
    expect(track).toHaveBeenCalledExactlyOnceWith(
      'inference-model-library-search',
      {}
    );

    rerender({ query: 'private query' });
    act(() => vi.advanceTimersByTime(400));
    expect(track).toHaveBeenCalledTimes(1);
  });

  it('skips the initial query and cancels pending events on clear or unmount', () => {
    const track = vi.fn();
    vi.stubGlobal('pendo', { track });
    const { rerender, unmount } = renderHook(
      ({ query }) => usePendoSearchActivity(query, 'inference-api-keys-search'),
      { initialProps: { query: 'initial query' } }
    );

    act(() => vi.advanceTimersByTime(400));
    expect(track).not.toHaveBeenCalled();

    rerender({ query: 'changed query' });
    rerender({ query: '' });
    act(() => vi.advanceTimersByTime(400));
    expect(track).not.toHaveBeenCalled();

    rerender({ query: 'another query' });
    unmount();
    act(() => vi.advanceTimersByTime(400));
    expect(track).not.toHaveBeenCalled();
  });

  it('does not throw or track when the Pendo agent is absent', () => {
    vi.stubGlobal('pendo', undefined);
    const { rerender } = renderHook(
      ({ query }) =>
        usePendoSearchActivity(query, 'inference-model-library-search'),
      { initialProps: { query: '' } }
    );

    rerender({ query: 'private query' });
    act(() => vi.advanceTimersByTime(400));
    expect(window.pendo).toBeUndefined();
  });
});
