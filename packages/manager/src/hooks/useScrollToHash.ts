import { useRouterState } from '@tanstack/react-router';
import * as React from 'react';

const HASH_SCROLL_TIMEOUT_MS = 10_000;

const getElementFromHash = (hash: string) => {
  if (!hash) {
    return null;
  }

  let id = hash.startsWith('#') ? hash.slice(1) : hash;

  try {
    id = decodeURIComponent(id);
  } catch {
    // Malformed URI sequence; fall back to the raw hash.
  }

  return id ? document.getElementById(id) : null;
};

/**
 * Scrolls to the element whose ID matches the URL hash. If the element isn't
 * in the DOM yet (lazy routes, async data), waits for it to appear.
 */
export const useScrollToHash = () => {
  const hash = useRouterState({ select: (state) => state.location.hash });
  const href = useRouterState({ select: (state) => state.location.href });
  const isLoading = useRouterState({ select: (state) => state.isLoading });

  React.useEffect(() => {
    if (!hash || isLoading) {
      return;
    }

    const scrollToElement = () => {
      const element = getElementFromHash(hash);
      if (!element) {
        return false;
      }
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return true;
    };

    if (scrollToElement()) {
      return;
    }

    const observer = new MutationObserver(() => {
      if (scrollToElement()) {
        cleanup();
      }
    });

    // Stop watching if the element never appears (bad hash) and avoid a late, unexpected jump.
    const timeoutId = window.setTimeout(
      () => cleanup(),
      HASH_SCROLL_TIMEOUT_MS
    );

    function cleanup() {
      observer.disconnect();
      window.clearTimeout(timeoutId);
    }

    observer.observe(document.body, { childList: true, subtree: true });

    return cleanup;
  }, [hash, href, isLoading]);
};
