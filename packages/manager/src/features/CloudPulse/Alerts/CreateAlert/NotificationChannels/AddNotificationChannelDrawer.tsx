import { yupResolver } from '@hookform/resolvers/yup';
import {
  ActionsPanel,
  Autocomplete,
  Box,
  Checkbox,
  Drawer,
  Typography,
} from '@linode/ui';
import { GridLegacy } from '@mui/material';
import React from 'react';
import { Controller, FormProvider, useForm, useWatch } from 'react-hook-form';

import { useFlags } from 'src/hooks/useFlags';

import {
  getAlertBoxStyles,
  getFilteredChannelTypeOptions,
} from '../../Utils/utils';
import { notificationChannelSchema } from '../schemas';
import { RenderChannelDetails } from './RenderChannelDetails';

import type { NotificationChannelForm } from '../types';
import type { ChannelType, NotificationChannel } from '@linode/api-v4';
import type { ObjectSchema } from 'yup';

interface AddNotificationChannelDrawerProps {
  /**
   * Method to exit the Drawer on cancel
   * @returns void
   */
  handleCloseDrawer: () => void;
  /**
   * Boolean for the Notification channels api error response
   */
  isNotificationChannelsError: boolean;
  /**
   * Boolean for the Notification channels api loading response
   */
  isNotificationChannelsLoading: boolean;
  /**
   * Whether the parent form currently includes a system channel.
   */
  isSystemChannelSelected?: boolean;
  /**
   * Method to add the notification id to the form context
   * @param notificationId id of the Notification that is being submitted
   * @param options system alert routing options
   * @returns void
   */
  onSubmitAddNotification: (
    notificationId: number,
    options?: { replaceSystemChannel: boolean }
  ) => void;
  /**
   * Boolean to determine if the Drawer is open
   */
  open: boolean;
  /**
   * The selected system channel for a system alert, if one is configured.
   */
  systemChannel?: NotificationChannel;
  /**
   * Notification template data fetched from the api
   */
  templateData: NotificationChannel[];
}

export const AddNotificationChannelDrawer = (
  props: AddNotificationChannelDrawerProps
) => {
  const {
    handleCloseDrawer,
    isNotificationChannelsError,
    isNotificationChannelsLoading,
    isSystemChannelSelected = false,
    onSubmitAddNotification,
    open,
    systemChannel,
    templateData,
  } = props;
  const [replaceSystemChannel, setReplaceSystemChannel] = React.useState(true);

  const flags = useFlags();
  const filteredChannelTypeOptions = React.useMemo(
    () =>
      getFilteredChannelTypeOptions(
        flags.aclpAlerting?.notificationChannelTypes
      ),
    [flags.aclpAlerting?.notificationChannelTypes]
  );

  const formMethods = useForm<NotificationChannelForm>({
    defaultValues: {
      channel_type: null,
      label: null,
    },
    mode: 'onBlur',
    resolver: yupResolver(
      notificationChannelSchema as ObjectSchema<NotificationChannelForm>
    ),
  });

  const { control, handleSubmit, reset, setValue } = formMethods;
  const onSubmit = handleSubmit(() => {
    if (selectedTemplate) {
      onSubmitAddNotification(selectedTemplate.id, { replaceSystemChannel });
      reset();
      setReplaceSystemChannel(true);
    }
  });

  const channelTypeWatcher = useWatch({ control, name: 'channel_type' });
  const channelLabelWatcher = useWatch({ control, name: 'label' });
  const selectedChannelTypeTemplate =
    channelTypeWatcher && templateData
      ? templateData
          .filter((template) => template.channel_type === channelTypeWatcher)
          .sort((channelA, channelB) =>
            channelA.type.localeCompare(channelB.type)
          ) // sorting needed to group by type in Autocomplete
      : null;

  const selectedTemplate = selectedChannelTypeTemplate?.find(
    (template) => template.label === channelLabelWatcher
  );

  const resetDrawer = () => {
    handleCloseDrawer();
    reset();
    setReplaceSystemChannel(true);
  };

  return (
    <Drawer onClose={resetDrawer} open={open} title="Add Notification Channel">
      <FormProvider {...formMethods}>
        <form onSubmit={onSubmit}>
          <Box
            sx={(theme) => ({
              ...getAlertBoxStyles(theme),
              borderRadius: 1,
              overflow: 'auto',
              p: 2,
            })}
          >
            <Typography
              gutterBottom
              sx={(theme) => ({
                color: theme.tokens.alias.Content.Text,
              })}
              variant="h3"
            >
              Channel Settings
            </Typography>
            <Controller
              control={control}
              name="channel_type"
              render={({ field, fieldState }) => (
                <Autocomplete
                  data-testid="channel-type"
                  disabled={
                    isNotificationChannelsLoading &&
                    !isNotificationChannelsError
                  }
                  errorText={fieldState.error?.message}
                  label="Channel Type"
                  onBlur={field.onBlur}
                  onChange={(
                    _,
                    newValue: { label: string; value: ChannelType },
                    reason
                  ) => {
                    field.onChange(
                      reason === 'selectOption' ? newValue.value : null
                    );
                    if (reason !== 'selectOption') {
                      setValue('label', null);
                    }
                  }}
                  options={filteredChannelTypeOptions}
                  placeholder="Select a Channel Type"
                  value={
                    filteredChannelTypeOptions.find(
                      (option) => option.value === field.value
                    ) ?? null
                  }
                />
              )}
            />
            <Box>
              <Controller
                control={control}
                name="label"
                render={({ field, fieldState }) => (
                  <Autocomplete
                    data-testid="channel-label"
                    disabled={!selectedChannelTypeTemplate}
                    errorText={
                      fieldState.error?.message ??
                      (isNotificationChannelsError
                        ? 'Error in fetching the data.'
                        : '')
                    }
                    groupBy={({ type }) => type}
                    key={channelTypeWatcher}
                    label="Channel"
                    onBlur={field.onBlur}
                    onChange={(_, selected, reason) => {
                      field.onChange(
                        reason === 'selectOption' && selected
                          ? selected.label
                          : null
                      );
                    }}
                    options={selectedChannelTypeTemplate ?? []}
                    placeholder="Select a Channel"
                    slotProps={{
                      popper: {
                        placement: 'bottom',
                      },
                    }}
                    value={
                      selectedChannelTypeTemplate?.find(
                        (option) => option.label === field.value
                      ) ?? null
                    }
                  />
                )}
              />
            </Box>
            {selectedTemplate &&
              (selectedTemplate.channel_type === 'email' ||
                selectedTemplate.channel_type === 'webhook') && (
                <Box paddingTop={2}>
                  <GridLegacy container>
                    <GridLegacy item md={1} sm={1} xs={2}>
                      <Typography variant="h3">To:</Typography>
                    </GridLegacy>
                    <GridLegacy
                      item
                      md="auto"
                      sx={{
                        overflow: 'auto',
                        paddingRight: 1,
                      }}
                      xs={12}
                    >
                      <RenderChannelDetails
                        template={selectedTemplate}
                        variant="drawer"
                      />
                    </GridLegacy>
                  </GridLegacy>
                </Box>
              )}
            {isSystemChannelSelected &&
              selectedTemplate &&
              selectedTemplate.type === 'user' && (
                <Box marginTop={2}>
                  <Checkbox
                    checked={replaceSystemChannel}
                    data-testid="replace-system-channel"
                    onChange={(_event, checked: boolean) =>
                      setReplaceSystemChannel(checked)
                    }
                    text="Replace system channel"
                    value="replace-system-channel"
                  />
                  <Typography marginTop={2} variant="body1">
                    The system{' '}
                    <strong>{systemChannel?.label ?? 'channel'}</strong> is
                    currently enabled and may result in unwanted notifications.
                    Select this option to replace the system channel with your
                    new channel.
                  </Typography>
                </Box>
              )}
          </Box>
          <ActionsPanel
            primaryButtonProps={{
              label: 'Add channel',
              onClick: onSubmit,
              type: 'button',
              'data-pendo-id': 'monitor-alerts-add-notification-channel-Add',
            }}
            secondaryButtonProps={{
              label: 'Cancel',
              onClick: resetDrawer,
              'data-pendo-id': 'monitor-alerts-add-notification-channel-Cancel',
            }}
          />
        </form>
      </FormProvider>
    </Drawer>
  );
};
