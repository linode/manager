import { PreferencesClient } from '@akamai/compute-ui-core/preferences';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { profileQueries } from './profile';

import type { ManagerPreferences } from '@linode/utilities';

export const preferencesClient = new PreferencesClient<ManagerPreferences>();

/**
 * Subscribes to the preferences client and updates the react-query cache when preferences change.
 */
export const usePreferencesSubscription = () => {
  const queryClient = useQueryClient();

  useEffect(() => {
    const cachedPreferences = preferencesClient.getCachedPreferences();

    if (cachedPreferences) {
      queryClient.setQueryData(
        profileQueries.preferences.queryKey,
        cachedPreferences,
      );
    }

    const unsubscribe = preferencesClient.subscribe((preferences) => {
      queryClient.setQueryData(
        profileQueries.preferences.queryKey,
        preferences,
      );
    });

    return () => {
      unsubscribe();
    };
  }, [queryClient]);

  return null;
};
