import { Button, Stack } from '@linode/ui';
import React from 'react';

import { useFlags } from 'src/hooks/useFlags';
import { useAllAlertNotificationChannelsQuery } from 'src/queries/cloudpulse/alerts';

import { AddNotificationChannelDrawer } from '../CreateAlert/NotificationChannels/AddNotificationChannelDrawer';
import { NotificationChannelCard } from '../CreateAlert/NotificationChannels/NotificationChannelCard';
import { AlertListNoticeMessages } from '../Utils/AlertListNoticeMessages';

import type {
  CloudPulseServiceType,
  NotificationChannel,
} from '@linode/api-v4';

interface SystemAlertChannelListingProps {
  channelIds: number[];
  errorText?: string;
  onChange: (channelIds: number[]) => void;
  serviceType: CloudPulseServiceType;
}

export const SystemAlertChannelListing = (
  props: SystemAlertChannelListingProps
) => {
  const { channelIds, errorText, onChange, serviceType } = props;
  const [openAddNotification, setOpenAddNotification] = React.useState(false);
  const flags = useFlags();
  const {
    data: notificationData,
    isError: notificationChannelsError,
    isLoading: notificationChannelsLoading,
  } = useAllAlertNotificationChannelsQuery();

  const notifications = React.useMemo(() => {
    if (!notificationData) return [];

    const systemSupportedServices =
      flags.aclpAlerting?.systemChannelSupportedServices;

    return notificationData.filter(({ id, type }) => {
      if (channelIds.includes(id)) return false;

      if (systemSupportedServices?.includes(serviceType)) return true;

      return type === 'user';
    });
  }, [
    channelIds,
    flags.aclpAlerting?.systemChannelSupportedServices,
    notificationData,
    serviceType,
  ]);

  const selectedNotifications = React.useMemo(
    () =>
      channelIds
        .map((channelId) =>
          notificationData?.find(({ id }) => id === channelId)
        )
        .filter(
          (notification): notification is NotificationChannel =>
            notification !== undefined
        ),
    [channelIds, notificationData]
  );

  const systemChannel = React.useMemo(
    () => selectedNotifications.find(({ type }) => type === 'system'),
    [selectedNotifications]
  );
  const isSystemChannelSelected = channelIds.includes(systemChannel?.id ?? -1);

  const handleRemove = (channelId: number) => {
    onChange(channelIds.filter((id) => id !== channelId));
  };

  const handleAddNotification = (
    channelId: number,
    options?: { replaceSystemChannel: boolean }
  ) => {
    const nextChannelIds = options?.replaceSystemChannel
      ? channelIds.filter((id) => id !== systemChannel?.id)
      : channelIds;

    onChange([...nextChannelIds, channelId]);
    setOpenAddNotification(false);
  };

  return (
    <Stack mt={3} spacing={2}>
      {errorText && (
        <AlertListNoticeMessages errorMessage={errorText} variant="error" />
      )}
      {selectedNotifications.length > 0 && (
        <Stack spacing={2}>
          {selectedNotifications.map((notification, index) => (
            <NotificationChannelCard
              id={index}
              key={notification.id}
              notification={notification}
              onRemove={handleRemove}
            />
          ))}
        </Stack>
      )}
      <Button
        buttonType="outlined"
        data-pendo-id="monitor-alerts-Add-Notification-Channel"
        data-qa-buttons="true"
        disabled={channelIds.length === 5}
        onClick={() => setOpenAddNotification(true)}
        size="medium"
        sx={{ width: channelIds.length === 5 ? '220px' : '195px' }}
        tooltipText="You can add up to 5 notification channels."
      >
        Add notification channel
      </Button>
      <AddNotificationChannelDrawer
        handleCloseDrawer={() => setOpenAddNotification(false)}
        isNotificationChannelsError={notificationChannelsError}
        isNotificationChannelsLoading={notificationChannelsLoading}
        isSystemChannelSelected={isSystemChannelSelected}
        onSubmitAddNotification={handleAddNotification}
        open={openAddNotification}
        systemChannel={systemChannel}
        templateData={notifications}
      />
    </Stack>
  );
};
