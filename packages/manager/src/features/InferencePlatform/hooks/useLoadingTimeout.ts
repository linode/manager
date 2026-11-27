import React from 'react';

/** How long a chart or card shows its spinner before falling back to "No Data". */
export const LOADING_TIMEOUT_MS = 15_000;

/**
 * Splits a loading flag into a spinner state and a "gave up waiting" state, so
 * every Inference chart and card handles a slow request the same way.
 */
export const useLoadingTimeout = (isLoading: boolean) => {
  const [hasTimedOut, setHasTimedOut] = React.useState(false);

  React.useEffect(() => {
    if (!isLoading) {
      setHasTimedOut(false);
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setHasTimedOut(true);
    }, LOADING_TIMEOUT_MS);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [isLoading]);

  return {
    /** Still loading after the timeout, so treat it as having no data. */
    hasTimedOut: isLoading && hasTimedOut,
    /** Loading and still within the timeout. */
    showSpinner: isLoading && !hasTimedOut,
  };
};
