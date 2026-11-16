import { act, renderHook, waitFor } from '@testing-library/react';

import { useScrollToHash } from './useScrollToHash';

interface MockRouterState {
  isLoading: boolean;
  location: { hash: string; href: string };
}

const routerMocks = vi.hoisted(() => ({
  state: {
    isLoading: false,
    location: { hash: '', href: '/' },
  } as MockRouterState,
}));

vi.mock('@tanstack/react-router', async () => {
  const actual = await vi.importActual('@tanstack/react-router');
  return {
    ...actual,
    useRouterState: ({
      select,
    }: {
      select: (state: MockRouterState) => unknown;
    }) => select(routerMocks.state),
  };
});

const setRouterState = (hash: string, isLoading = false) => {
  const hashSuffix = hash ? `#${hash}` : '';
  routerMocks.state = {
    isLoading,
    location: { hash, href: `/account-settings${hashSuffix}` },
  };
};

const addElement = (id: string) => {
  const element = document.createElement('div');
  element.id = id;
  document.body.appendChild(element);
  addedElements.push(element);
  return element;
};

// MutationObserver callbacks are queued as microtasks when the DOM changes.
const flushMutations = () => Promise.resolve();

const LATE_ID = 'late-section';

let addedElements: HTMLElement[] = [];
const scrollIntoView = vi.fn();
const originalScrollIntoView = Element.prototype.scrollIntoView;

describe('useScrollToHash', () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = scrollIntoView;
    setRouterState('');
  });

  afterEach(() => {
    addedElements.forEach((element) => element.remove());
    addedElements = [];
    scrollIntoView.mockReset();
    Element.prototype.scrollIntoView = originalScrollIntoView;
    vi.useRealTimers();
  });

  it('does nothing when there is no hash', () => {
    addElement('section');

    renderHook(() => useScrollToHash());

    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it('scrolls to the element when it is already in the DOM', () => {
    const element = addElement('section');
    setRouterState('section');

    renderHook(() => useScrollToHash());

    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView).toHaveBeenCalledWith({
      behavior: 'smooth',
      block: 'start',
    });
    expect(scrollIntoView.mock.contexts[0]).toBe(element);
  });

  it('decodes URI-encoded hashes', () => {
    const element = addElement('Billing & Payments');
    setRouterState('Billing%20%26%20Payments');

    renderHook(() => useScrollToHash());

    expect(scrollIntoView.mock.contexts[0]).toBe(element);
  });

  it('falls back to the raw hash when it cannot be decoded', () => {
    const element = addElement('100%');
    setRouterState('100%');

    renderHook(() => useScrollToHash());

    expect(scrollIntoView.mock.contexts[0]).toBe(element);
  });

  it('waits for the element to be added to the DOM', async () => {
    setRouterState(LATE_ID);

    renderHook(() => useScrollToHash());

    expect(scrollIntoView).not.toHaveBeenCalled();

    const element = addElement(LATE_ID);

    await waitFor(() => expect(scrollIntoView).toHaveBeenCalledTimes(1));
    expect(scrollIntoView.mock.contexts[0]).toBe(element);
  });

  it('stops watching once the element has been scrolled to', async () => {
    setRouterState(LATE_ID);

    renderHook(() => useScrollToHash());

    addElement(LATE_ID);
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalledTimes(1));

    addElement('unrelated');
    await flushMutations();

    expect(scrollIntoView).toHaveBeenCalledTimes(1);
  });

  it('does not scroll while the route is loading', async () => {
    const element = addElement('section');
    setRouterState('section', true);

    const { rerender } = renderHook(() => useScrollToHash());

    expect(scrollIntoView).not.toHaveBeenCalled();

    setRouterState('section', false);
    rerender();

    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView.mock.contexts[0]).toBe(element);
  });

  it('scrolls to the new element when the hash changes', () => {
    addElement('first');
    const second = addElement('second');
    setRouterState('first');

    const { rerender } = renderHook(() => useScrollToHash());

    setRouterState('second');
    rerender();

    expect(scrollIntoView).toHaveBeenCalledTimes(2);
    expect(scrollIntoView.mock.contexts[1]).toBe(second);
  });

  it('gives up if the element does not appear before the timeout', async () => {
    vi.useFakeTimers();
    setRouterState('missing');

    renderHook(() => useScrollToHash());

    act(() => {
      vi.advanceTimersByTime(10_000);
    });

    addElement('missing');
    await flushMutations();

    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it('stops watching when unmounted', async () => {
    setRouterState(LATE_ID);

    const { unmount } = renderHook(() => useScrollToHash());
    unmount();

    addElement(LATE_ID);
    await flushMutations();

    expect(scrollIntoView).not.toHaveBeenCalled();
  });
});
