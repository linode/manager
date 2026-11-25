import React from 'react';

export const usePendoSearchActivity = (query: string, eventName: string) => {
  const initialized = React.useRef(false);
  const lastTrackedQuery = React.useRef(query);

  React.useEffect(() => {
    if (!initialized.current) {
      initialized.current = true;
      return;
    }

    if (!query.trim()) {
      lastTrackedQuery.current = '';
      return;
    }

    if (query === lastTrackedQuery.current) {
      return;
    }

    const timer = window.setTimeout(() => {
      if (typeof window.pendo?.track === 'function') {
        window.pendo.track(eventName, {});
        lastTrackedQuery.current = query;
      }
    }, 400);

    return () => window.clearTimeout(timer);
  }, [eventName, query]);
};
