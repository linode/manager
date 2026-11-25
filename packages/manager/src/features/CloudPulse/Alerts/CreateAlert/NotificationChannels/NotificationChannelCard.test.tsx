import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import { notificationChannelFactory } from 'src/factories';
import { renderWithTheme } from 'src/utilities/testHelpers';

import { NotificationChannelCard } from './NotificationChannelCard';

describe('NotificationChannelCard', () => {
  it('renders email channel details', () => {
    const channel = notificationChannelFactory.build({
      details: {
        email: { recipient_type: 'user', usernames: ['alert-user'] },
      },
      label: 'email alerts',
    });

    renderWithTheme(
      <NotificationChannelCard
        id={0}
        notification={channel}
        onRemove={vi.fn()}
      />
    );

    expect(screen.getByText('Email alerts')).toBeVisible();
    expect(screen.getByText('Email')).toBeVisible();
    expect(screen.getByText('alert-user')).toBeVisible();
  });

  it('renders webhook channel details', () => {
    const channel = notificationChannelFactory.build({
      channel_type: 'webhook',
      details: {
        webhook: {
          authentication: { type: 'none' },
          custom_headers: [{ name: 'X-Alert', value: 'CloudPulse' }],
          data_compression: 'none',
          endpoint_url: 'https://example.com/alerts',
        },
      },
    });

    renderWithTheme(
      <NotificationChannelCard
        id={0}
        notification={channel}
        onRemove={vi.fn()}
      />
    );

    expect(screen.getByText('Webhook')).toBeVisible();
    expect(screen.getByText('https://example.com/alerts')).toBeVisible();
    expect(screen.getByText('X-Alert')).toBeVisible();
  });

  it('calls onRemove with the channel id when the clear button is clicked', async () => {
    const onRemove = vi.fn();
    const channel = notificationChannelFactory.build();
    const user = userEvent.setup();

    renderWithTheme(
      <NotificationChannelCard
        id={0}
        notification={channel}
        onRemove={onRemove}
      />
    );

    await user.click(
      within(screen.getByTestId('notification-channel-0')).getByTestId(
        'clear-icon'
      )
    );

    expect(onRemove).toHaveBeenCalledOnce();
    expect(onRemove).toHaveBeenCalledWith(channel.id);
  });

  it('shows helper text only for system channels', () => {
    const systemChannel = notificationChannelFactory.build({ type: 'system' });
    const { rerender } = renderWithTheme(
      <NotificationChannelCard
        id={0}
        notification={systemChannel}
        onRemove={vi.fn()}
      />
    );

    expect(
      screen.getByText(/This channel is pre-configured for this system alert/)
    ).toBeVisible();

    rerender(
      <NotificationChannelCard
        id={0}
        notification={notificationChannelFactory.build({ type: 'user' })}
        onRemove={vi.fn()}
      />
    );

    expect(
      screen.queryByText(/This channel is pre-configured for this system alert/)
    ).not.toBeInTheDocument();
  });
});
