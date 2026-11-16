import { CUI_NAVIGATE_EVENT, shellNavigate } from './shellNavigate';

describe('shellNavigate', () => {
  it('dispatches a cancelable, bubbling cui-navigate event with the navigation detail', () => {
    const handler = vi.fn();
    window.addEventListener(CUI_NAVIGATE_EVENT, handler);

    try {
      const event = shellNavigate({ url: '/metrics' });

      expect(handler).toHaveBeenCalledTimes(1);
      expect(handler.mock.calls[0][0]).toBe(event);
      expect(event.type).toBe(CUI_NAVIGATE_EVENT);
      expect(event.detail.url).toBe('/metrics');
      expect(event.bubbles).toBe(true);
      expect(event.composed).toBe(true);
      expect(event.cancelable).toBe(true);
      expect(event.defaultPrevented).toBe(false);
    } finally {
      window.removeEventListener(CUI_NAVIGATE_EVENT, handler);
    }
  });

  it('supports replace and programmatic source in the detail', () => {
    const handler = vi.fn();
    window.addEventListener(CUI_NAVIGATE_EVENT, handler);

    try {
      shellNavigate({ replace: true, source: 'programmatic', url: '/metrics' });

      expect(handler.mock.calls[0][0].detail).toEqual({
        replace: true,
        source: 'programmatic',
        url: '/metrics',
      });
    } finally {
      window.removeEventListener(CUI_NAVIGATE_EVENT, handler);
    }
  });
});
