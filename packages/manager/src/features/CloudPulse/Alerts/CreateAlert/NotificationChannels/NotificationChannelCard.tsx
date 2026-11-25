import { capitalize } from '@akamai/compute-ui-core/formatting';
import { Box, Stack, Typography } from '@linode/ui';
import React from 'react';

import { getAlertBoxStyles } from '../../Utils/utils';
import { ClearIconButton } from '../Criteria/ClearIconButton';
import { RenderChannelDetails } from './RenderChannelDetails';

import type { NotificationChannel } from '@linode/api-v4';

interface NotificationChannelCardProps {
  /**
   * Position of the card in the list. Used for the card's
   * data-testid / data-qa-notification attributes.
   */
  id: number;
  /**
   * The notification channel to render in this card.
   */
  notification: NotificationChannel;
  /**
   * Callback invoked with the removed channel's id when the
   * clear icon is clicked.
   */
  onRemove: (channelId: number) => void;
}

export const NotificationChannelCard = React.memo(
  (props: NotificationChannelCardProps) => {
    const { id, notification, onRemove } = props;
    const isSystemChannel = notification.type === 'system';
    return (
      <Box
        data-qa-notification={`notification-channel-${id}`}
        data-testid={`notification-channel-${id}`}
        sx={(theme) => ({
          ...getAlertBoxStyles(theme),
          borderRadius: 1,
          overflow: 'auto',
          padding: theme.spacingFunction(24),
        })}
      >
        <Stack direction="row" justifyContent="space-between">
          <Typography data-qa-channel marginBottom={2} variant="h3">
            {capitalize(notification.label)}
          </Typography>
          <ClearIconButton handleClick={() => onRemove(notification.id)} />
        </Stack>
        {isSystemChannel ? (
          <Typography
            sx={(theme) => ({
              paddingBottom: theme.spacingFunction(16),
            })}
          >
            This channel is pre-configured for this system alert. If it results
            in unwanted notifications, you can delete it and add your own
            notification channel.
          </Typography>
        ) : null}
        <RenderChannelDetails template={notification} />
      </Box>
    );
  }
);
