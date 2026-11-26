import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as React from 'react';

import { notificationChannelFactory } from 'src/factories';
import { renderWithTheme } from 'src/utilities/testHelpers';

import { channelTypeOptions } from '../../constants';
import { AddNotificationChannelDrawer } from './AddNotificationChannelDrawer';

const mockData = [notificationChannelFactory.build()];

describe('AddNotificationChannelDrawer component', () => {
  const user = userEvent.setup();
  it('should render the components', () => {
    const { getByLabelText, getByText } = renderWithTheme(
      <AddNotificationChannelDrawer
        handleCloseDrawer={vi.fn()}
        isNotificationChannelsError={false}
        isNotificationChannelsLoading={false}
        onSubmitAddNotification={vi.fn()}
        open={true}
        templateData={mockData}
      />
    );
    expect(getByText('Channel Settings')).toBeVisible();
    expect(getByLabelText('Channel Type')).toBeVisible();
    expect(screen.getByPlaceholderText('Select a Channel Type')).toBeVisible();
    expect(getByLabelText('Channel')).toBeVisible();
  });

  it('should render the type component with happy path and able to select an option', async () => {
    const { findByRole, getByTestId } = renderWithTheme(
      <AddNotificationChannelDrawer
        handleCloseDrawer={vi.fn()}
        isNotificationChannelsError={false}
        isNotificationChannelsLoading={false}
        onSubmitAddNotification={vi.fn()}
        open={true}
        templateData={mockData}
      />
    );
    const channelTypeContainer = getByTestId('channel-type');
    const channelLabel = channelTypeOptions.find(
      (option) => option.value === mockData[0].channel_type
    )?.label;
    user.click(
      within(channelTypeContainer).getByRole('button', { name: 'Open' })
    );
    expect(
      await findByRole('option', {
        name: channelLabel,
      })
    ).toBeInTheDocument();

    await userEvent.click(await findByRole('option', { name: channelLabel }));
    expect(within(channelTypeContainer).getByRole('combobox')).toHaveAttribute(
      'value',
      channelLabel
    );
  });
  it('should render the label component with happy path and able to select an option', async () => {
    const { findByRole, getByRole, getByTestId, findByText } = renderWithTheme(
      <AddNotificationChannelDrawer
        handleCloseDrawer={vi.fn()}
        isNotificationChannelsError={false}
        isNotificationChannelsLoading={false}
        onSubmitAddNotification={vi.fn()}
        open={true}
        templateData={mockData}
      />
    );
    // selecting the type as the label field is disabled with type is null
    const channelTypeContainer = getByTestId('channel-type');
    await user.click(
      within(channelTypeContainer).getByRole('button', { name: 'Open' })
    );
    await user.click(
      await findByRole('option', {
        name: 'Email',
      })
    );
    expect(within(channelTypeContainer).getByRole('combobox')).toHaveAttribute(
      'value',
      'Email'
    );

    const channelLabelContainer = getByTestId('channel-label');
    await user.click(
      within(channelLabelContainer).getByRole('button', { name: 'Open' })
    );
    expect(
      getByRole('option', {
        name: mockData[0].label,
      })
    ).toBeInTheDocument();

    const type = await findByText(mockData[0].type);
    expect(type).toBeVisible();

    await userEvent.click(
      await findByRole('option', {
        name: mockData[0].label,
      })
    );
    expect(within(channelLabelContainer).getByRole('combobox')).toHaveAttribute(
      'value',
      mockData[0].label
    );
  });

  it('should render the error messages from the client side validation', async () => {
    const { getAllByText, getByRole } = renderWithTheme(
      <AddNotificationChannelDrawer
        handleCloseDrawer={vi.fn()}
        isNotificationChannelsError={false}
        isNotificationChannelsLoading={false}
        onSubmitAddNotification={vi.fn()}
        open={true}
        templateData={mockData}
      />
    );
    await user.click(getByRole('button', { name: 'Add channel' }));
    expect(getAllByText('This field is required.').length).toBe(2);
    getAllByText('This field is required.').forEach((element) => {
      expect(element).toBeVisible();
    });
  });

  it('should hide the Webhook option when the flag is email-only', async () => {
    const { findByRole, getByTestId } = renderWithTheme(
      <AddNotificationChannelDrawer
        handleCloseDrawer={vi.fn()}
        isNotificationChannelsError={false}
        isNotificationChannelsLoading={false}
        onSubmitAddNotification={vi.fn()}
        open={true}
        templateData={mockData}
      />,
      {
        flags: {
          aclpAlerting: {
            accountAlertLimit: 10,
            accountMetricLimit: 10,
            alertDefinitions: true,
            beta: false,
            notificationChannels: true,
            notificationChannelTypes: ['email'],
            recentActivity: false,
          },
        },
      }
    );
    const channelTypeContainer = getByTestId('channel-type');
    await user.click(
      within(channelTypeContainer).getByRole('button', { name: 'Open' })
    );
    expect(await findByRole('option', { name: 'Email' })).toBeInTheDocument();
    expect(
      screen.queryByRole('option', { name: 'Webhook' })
    ).not.toBeInTheDocument();
  });

  it('shows replacement controls when adding a channel to a system alert', async () => {
    const systemChannel = notificationChannelFactory.build({
      id: 1,
      label: 'Read-Write Channel',
      type: 'system',
    });
    const userChannel = notificationChannelFactory.build({
      id: 2,
      label: 'Operations Channel',
    });
    const { getByTestId, findByRole } = renderWithTheme(
      <AddNotificationChannelDrawer
        handleCloseDrawer={vi.fn()}
        isNotificationChannelsError={false}
        isNotificationChannelsLoading={false}
        isSystemChannelSelected
        onSubmitAddNotification={vi.fn()}
        open
        systemChannel={systemChannel}
        templateData={[userChannel]}
      />
    );

    await user.click(
      within(getByTestId('channel-type')).getByRole('button', { name: 'Open' })
    );
    await user.click(await findByRole('option', { name: 'Email' }));
    await user.click(
      within(getByTestId('channel-label')).getByRole('button', { name: 'Open' })
    );
    await user.click(await findByRole('option', { name: userChannel.label }));

    expect(screen.getByTestId('replace-system-channel')).toBeVisible();
    expect(
      within(screen.getByTestId('replace-system-channel')).getByRole('checkbox')
    ).toBeChecked();
    expect(screen.getByText('Read-Write Channel')).toBeVisible();
    expect(screen.getByText(/currently enabled and may result/)).toBeVisible();
  });

  it('submits the replacement selection for a system alert', async () => {
    const onSubmitAddNotification = vi.fn();
    const systemChannel = notificationChannelFactory.build({
      id: 1,
      type: 'system',
    });
    const userChannel = notificationChannelFactory.build({ id: 2 });
    const { getByTestId, findByRole, getByRole } = renderWithTheme(
      <AddNotificationChannelDrawer
        handleCloseDrawer={vi.fn()}
        isNotificationChannelsError={false}
        isNotificationChannelsLoading={false}
        isSystemChannelSelected
        onSubmitAddNotification={onSubmitAddNotification}
        open
        systemChannel={systemChannel}
        templateData={[userChannel]}
      />
    );

    await user.click(
      within(getByTestId('channel-type')).getByRole('button', { name: 'Open' })
    );
    await user.click(await findByRole('option', { name: 'Email' }));
    await user.click(
      within(getByTestId('channel-label')).getByRole('button', { name: 'Open' })
    );
    await user.click(await findByRole('option', { name: userChannel.label }));
    await user.click(getByRole('button', { name: 'Add channel' }));

    expect(onSubmitAddNotification).toHaveBeenCalledWith(userChannel.id, {
      replaceSystemChannel: true,
    });
  });

  it('allows users to retain the system channel', async () => {
    const onSubmitAddNotification = vi.fn();
    const systemChannel = notificationChannelFactory.build({
      id: 1,
      type: 'system',
    });
    const userChannel = notificationChannelFactory.build({ id: 2 });
    const { getByTestId, findByRole, getByRole } = renderWithTheme(
      <AddNotificationChannelDrawer
        handleCloseDrawer={vi.fn()}
        isNotificationChannelsError={false}
        isNotificationChannelsLoading={false}
        isSystemChannelSelected
        onSubmitAddNotification={onSubmitAddNotification}
        open
        systemChannel={systemChannel}
        templateData={[userChannel]}
      />
    );

    await user.click(
      within(getByTestId('channel-type')).getByRole('button', { name: 'Open' })
    );
    await user.click(await findByRole('option', { name: 'Email' }));
    await user.click(
      within(getByTestId('channel-label')).getByRole('button', { name: 'Open' })
    );
    await user.click(await findByRole('option', { name: userChannel.label }));
    await user.click(getByTestId('replace-system-channel'));
    await user.click(getByRole('button', { name: 'Add channel' }));

    expect(onSubmitAddNotification).toHaveBeenCalledWith(userChannel.id, {
      replaceSystemChannel: false,
    });
  });

  it('does not show replacement controls when the form no longer selects the system channel', async () => {
    const systemChannel = notificationChannelFactory.build({
      id: 1,
      label: 'Read-Write Channel',
      type: 'system',
    });
    const userChannel = notificationChannelFactory.build({ id: 2 });
    const { getByTestId, findByRole } = renderWithTheme(
      <AddNotificationChannelDrawer
        handleCloseDrawer={vi.fn()}
        isNotificationChannelsError={false}
        isNotificationChannelsLoading={false}
        onSubmitAddNotification={vi.fn()}
        open
        systemChannel={systemChannel}
        templateData={[userChannel]}
      />
    );

    await user.click(
      within(getByTestId('channel-type')).getByRole('button', { name: 'Open' })
    );
    await user.click(await findByRole('option', { name: 'Email' }));
    await user.click(
      within(getByTestId('channel-label')).getByRole('button', { name: 'Open' })
    );
    await user.click(await findByRole('option', { name: userChannel.label }));

    expect(
      screen.queryByTestId('replace-system-channel')
    ).not.toBeInTheDocument();
  });
});
