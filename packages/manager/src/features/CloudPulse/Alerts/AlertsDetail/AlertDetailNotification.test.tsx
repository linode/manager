import React from 'react';

import { notificationChannelFactory } from 'src/factories/cloudpulse/channels';
import { makeResourcePage } from 'src/mocks/serverHandlers';
import { renderWithTheme } from 'src/utilities/testHelpers';

import { AlertDetailNotification } from './AlertDetailNotification';

const notificationChannels = notificationChannelFactory.buildList(3, {
  details: {
    email: {
      usernames: ['1@test.com', '2@test.com'],
    },
  },
});

const queryMocks = vi.hoisted(() => ({
  useAllAlertNotificationChannelsQuery: vi.fn(),
}));

vi.mock('src/queries/cloudpulse/alerts', () => ({
  ...vi.importActual('src/queries/cloudpulse/alerts'),
  useAllAlertNotificationChannelsQuery:
    queryMocks.useAllAlertNotificationChannelsQuery,
}));

const notificationChannel = 'Notification Channels';
const errorText = 'Failed to load notification channels.';
const noDataText = 'No notification channels to display.';

beforeEach(() => {
  queryMocks.useAllAlertNotificationChannelsQuery.mockReturnValue({
    data: notificationChannels,
    isError: false,
    isFetching: false,
  });
});

describe('AlertDetailNotification component tests', () => {
  it('should render the alert detail notification channels successfully', () => {
    const { getAllByText, getByText } = renderWithTheme(
      <AlertDetailNotification channelIds={[1, 2, 3]} />
    );

    expect(getByText(notificationChannel)).toBeInTheDocument();
    expect(getAllByText('Email').length).toBe(notificationChannels.length);
    expect(getAllByText('Channel Type:').length).toBe(
      notificationChannels.length
    );
    expect(getAllByText('Type:').length).toBe(notificationChannels.length);
    expect(getAllByText('User').length).toBe(notificationChannels.length);
    expect(getAllByText('1@test.com').length).toBe(notificationChannels.length);
    expect(getAllByText('2@test.com').length).toBe(notificationChannels.length);

    notificationChannels.forEach((channel) => {
      expect(getByText(channel.label)).toBeInTheDocument();
    });
  });

  it('should render the error state if api throws error', () => {
    queryMocks.useAllAlertNotificationChannelsQuery.mockReturnValue({
      data: makeResourcePage(notificationChannels),
      isError: true,
      isFetching: false,
    });
    const { getByText } = renderWithTheme(
      <AlertDetailNotification channelIds={[1, 2, 3]} />
    );

    expect(getByText(notificationChannel)).toBeInTheDocument();
    expect(getByText(errorText)).toBeInTheDocument();
  });

  it('should render the no details message if api returns empty response', () => {
    queryMocks.useAllAlertNotificationChannelsQuery.mockReturnValue({
      data: [],
      isError: false,
      isFetching: false,
    });
    const { getByText } = renderWithTheme(
      <AlertDetailNotification channelIds={[1, 2, 3]} />
    );

    expect(getByText(notificationChannel)).toBeInTheDocument();
    expect(getByText(noDataText)).toBeInTheDocument();
  });

  it('should render webhook header names without values', () => {
    const webhookChannel = notificationChannelFactory.build({
      channel_type: 'webhook',
      details: {
        webhook: {
          authentication: { type: 'none' },
          custom_headers: [{ name: 'X-API-Key', value: 'secret value' }],
          data_compression: 'none',
          endpoint_url: 'https://example.com/webhook',
        },
      },
    });
    queryMocks.useAllAlertNotificationChannelsQuery.mockReturnValue({
      data: [webhookChannel],
      isError: false,
      isFetching: false,
    });

    const { getByText, queryByText } = renderWithTheme(
      <AlertDetailNotification channelIds={[webhookChannel.id]} />
    );

    expect(getByText('X-API-Key')).toBeVisible();
    expect(queryByText('secret value')).not.toBeInTheDocument();
  });
});
