import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import { notificationChannelFactory } from 'src/factories';
import { renderWithTheme } from 'src/utilities/testHelpers';

import { SystemAlertChannelListing } from './SystemAlertChannelListing';

import type { NotificationChannel } from '@linode/api-v4';

const queryMocks = vi.hoisted(() => ({
  useAllAlertNotificationChannelsQuery: vi.fn(),
}));

vi.mock('src/queries/cloudpulse/alerts', () => ({
  useAllAlertNotificationChannelsQuery:
    queryMocks.useAllAlertNotificationChannelsQuery,
}));

vi.mock(
  '../CreateAlert/NotificationChannels/AddNotificationChannelDrawer',
  () => ({
    AddNotificationChannelDrawer: (props: {
      onSubmitAddNotification: (
        id: number,
        options?: { replaceSystemChannel: boolean }
      ) => void;
      open: boolean;
      templateData: NotificationChannel[];
    }) => {
      if (!props.open) return null;

      return (
        <>
          {props.templateData.map((channel) => (
            <button
              key={channel.id}
              onClick={() =>
                props.onSubmitAddNotification(channel.id, {
                  replaceSystemChannel: false,
                })
              }
              type="button"
            >
              Add {channel.label}
            </button>
          ))}
          <button
            onClick={() => {
              const userChannel = props.templateData.find(
                ({ type }) => type === 'user'
              );
              if (userChannel) {
                props.onSubmitAddNotification(userChannel.id, {
                  replaceSystemChannel: true,
                });
              }
            }}
            type="button"
          >
            Replace system channel
          </button>
        </>
      );
    },
  })
);

const systemChannel = notificationChannelFactory.build({
  id: 1,
  label: 'Read-Write Channel',
  type: 'system',
});
const userChannel = notificationChannelFactory.build({
  id: 2,
  label: 'Operations Channel',
  type: 'user',
});
const aclpAlertingFlags = {
  accountAlertLimit: 10,
  accountMetricLimit: 10,
  alertDefinitions: true,
  beta: false,
  notificationChannels: true,
  recentActivity: false,
};

const renderComponent = (
  props?: Partial<React.ComponentProps<typeof SystemAlertChannelListing>>
) =>
  renderWithTheme(
    <SystemAlertChannelListing
      channelIds={[systemChannel.id]}
      onChange={vi.fn()}
      serviceType="linode"
      {...props}
    />,
    {
      flags: {
        aclpAlerting: {
          ...aclpAlertingFlags,
          systemChannelSupportedServices: ['linode'],
        },
      },
    }
  );

describe('SystemAlertChannelListing', () => {
  beforeEach(() => {
    queryMocks.useAllAlertNotificationChannelsQuery.mockReturnValue({
      data: [systemChannel, userChannel],
      isError: false,
      isLoading: false,
    });
  });

  it('renders selected system and user channels', () => {
    renderComponent({ channelIds: [systemChannel.id, userChannel.id] });

    expect(screen.getByText('Read-Write Channel')).toBeVisible();
    expect(screen.getByText('Operations Channel')).toBeVisible();
  });

  it('renders a validation error', () => {
    renderComponent({ channelIds: [], errorText: 'A channel is required.' });

    expect(screen.getByText('A channel is required.')).toBeVisible();
  });

  it('removes a selected channel', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    renderComponent({
      channelIds: [systemChannel.id, userChannel.id],
      onChange,
    });

    await user.click(
      within(screen.getByTestId('notification-channel-0')).getByTestId(
        'clear-icon'
      )
    );

    expect(onChange).toHaveBeenCalledWith([userChannel.id]);
  });

  it('removes only the clicked channel when multiple channels are selected', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    renderComponent({
      channelIds: [systemChannel.id, userChannel.id],
      onChange,
    });

    await user.click(
      within(screen.getByTestId('notification-channel-1')).getByTestId(
        'clear-icon'
      )
    );

    expect(onChange).toHaveBeenCalledWith([systemChannel.id]);
  });

  it('adds a user channel while keeping the system channel', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    renderComponent({ onChange });

    await user.click(
      screen.getByRole('button', { name: 'Add notification channel' })
    );
    await user.click(
      screen.getByRole('button', { name: `Add ${userChannel.label}` })
    );

    expect(onChange).toHaveBeenCalledWith([systemChannel.id, userChannel.id]);
  });

  it('replaces the selected system channel', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    renderComponent({ onChange });

    await user.click(
      screen.getByRole('button', { name: 'Add notification channel' })
    );
    await user.click(
      screen.getByRole('button', { name: 'Replace system channel' })
    );

    expect(onChange).toHaveBeenCalledWith([userChannel.id]);
  });

  it('allows a removed system channel to be added again', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    renderComponent({ channelIds: [userChannel.id], onChange });

    await user.click(
      screen.getByRole('button', { name: 'Add notification channel' })
    );
    await user.click(
      screen.getByRole('button', { name: `Add ${systemChannel.label}` })
    );

    expect(onChange).toHaveBeenCalledWith([userChannel.id, systemChannel.id]);
  });
});
