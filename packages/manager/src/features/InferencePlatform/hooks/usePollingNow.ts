import React from 'react';

/**
 * The current time, advanced every `intervalMs` while the page is visible (and
 * on return to the page if a tick was missed), so date ranges built from it move
 * forward. Each new range is a new query key, which is what triggers the fetch.
 */
export const usePollingNow = (intervalMs: number) => {
  const [now, setNow] = React.useState(() => new Date());
  const nowRef = React.useRef(now);
  nowRef.current = now;

  /** Advance `now` immediately (e.g. a manual refresh); the next interval tick restarts from here. */
  const advanceNow = React.useCallback(() => setNow(new Date()), []);

  React.useEffect(() => {
    const advanceIfDue = () => {
      if (
        !document.hidden &&
        Date.now() - nowRef.current.getTime() >= intervalMs
      ) {
        setNow(new Date());
      }
    };

    const intervalId = window.setInterval(advanceIfDue, intervalMs);
    document.addEventListener('visibilitychange', advanceIfDue);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', advanceIfDue);
    };
  }, [intervalMs]);

  return { advanceNow, now };
};
