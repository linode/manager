import { NotificationBanner } from '@akamai/cds-components/react';
import * as React from 'react';

import { useDismissibleNotificationBanner } from '../../hooks/useDismissibleNotificationBanner';

import type { DismissibleNotificationBannerOptions } from '../../hooks/useDismissibleNotificationBanner';

type NotificationBannerProps = React.ComponentProps<typeof NotificationBanner>;

interface Props extends NotificationBannerProps {
  /**
   * Persistence controls written into `dismissed_notifications`.
   * CDS props such as `bannerId` and `dismissedAfter` stay on the banner.
   */
  options?: DismissibleNotificationBannerOptions;
  /**
   * Used to check if this banner has already been dismissed
   */
  preferenceKey: string;
}

export const DismissibleNotificationBanner = (props: Props) => {
  const { children, options, preferenceKey, ...rest } = props;

  const { handleDismiss, hasDismissedBanner } =
    useDismissibleNotificationBanner(preferenceKey, options);

  if (hasDismissedBanner) {
    return null;
  }

  return (
    <NotificationBanner {...rest} dismissible onDismissed={handleDismiss}>
      {children}
    </NotificationBanner>
  );
};
