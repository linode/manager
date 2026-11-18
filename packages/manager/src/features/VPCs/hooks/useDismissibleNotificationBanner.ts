import { useDismissibleNotifications } from './useDismissibleNotification';

import type { DismissibleNotificationBannerOptions } from './useDismissibleNotification';

export type { DismissibleNotificationBannerOptions };

export const useDismissibleNotificationBanner = (
  preferenceKey: string,
  options?: DismissibleNotificationBannerOptions
) => {
  const { dismissNotification, hasDismissedNotification } =
    useDismissibleNotifications();

  const hasDismissedBanner = hasDismissedNotification(preferenceKey);

  const handleDismiss = () => {
    dismissNotification(preferenceKey, options);
  };

  return { handleDismiss, hasDismissedBanner };
};
