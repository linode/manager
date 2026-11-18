import { useMutatePreferences, usePreferences } from '@linode/queries';
import { DateTime } from 'luxon';
import md5 from 'md5';
import { useState } from 'react';

import type { DismissedNotification } from '@linode/utilities';

export const STALE_DAYS = 45;

export interface DismissibleNotificationBannerOptions {
  expiry?: string;
  label?: string;
}

const getHashKey = (preferenceKey: string) =>
  md5(JSON.stringify(preferenceKey));

export const useDismissibleNotifications = () => {
  const { data: dismissedNotificationPreferences } = usePreferences(
    (preferences) => preferences?.dismissed_notifications
  );
  const { mutateAsync: updatePreferences } = useMutatePreferences();
  const [dismissed, setDismissed] = useState(false);

  const dismissedNotifications = dismissedNotificationPreferences ?? {};

  const dismissNotification = (
    preferenceKey: string,
    options: DismissibleNotificationBannerOptions = {}
  ) => {
    setDismissed(true);
    updatePreferences({
      dismissed_notifications: updateDismissedNotifications(
        dismissedNotifications,
        preferenceKey,
        options
      ),
    });
  };

  const hasDismissedNotification = (preferenceKey: string) => {
    if (dismissed) {
      return true;
    }

    const dismissedNotification =
      dismissedNotifications[getHashKey(preferenceKey)];

    return Boolean(
      dismissedNotification && !isExpired(dismissedNotification.expiry)
    );
  };

  return {
    dismissNotification,
    dismissedNotifications,
    hasDismissedNotification,
  };
};

/**
 * Adds the dismissed banner to preferences and drops stale (45+ days) or
 * expired entries so the blob does not grow forever.
 */
export const updateDismissedNotifications = (
  notifications: Record<string, DismissedNotification>,
  preferenceKey: string,
  options: DismissibleNotificationBannerOptions
) => {
  const hashKey = getHashKey(preferenceKey);
  const next: Record<string, DismissedNotification> = {
    [hashKey]: {
      created: DateTime.utc().toISO(),
      expiry: options.expiry,
      id: hashKey,
      label: options.label,
    },
  };

  return Object.values(notifications).reduce((acc, thisNotification) => {
    const stale = isStale(thisNotification.created);
    const expired = isExpired(thisNotification.expiry);

    return stale || expired
      ? acc
      : { ...acc, [thisNotification.id]: thisNotification };
  }, next);
};

export const isStale = (timestamp?: string) => {
  if (!timestamp) {
    return false;
  }

  return (
    Math.abs(DateTime.fromISO(timestamp).diffNow('days').toObject().days ?? 0) >
    STALE_DAYS
  );
};

export const isExpired = (timestamp?: string) => {
  if (!timestamp) {
    return false;
  }

  return DateTime.fromISO(timestamp).diffNow().milliseconds < 0;
};
