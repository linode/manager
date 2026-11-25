import { linodeFactory, regionFactory } from '@linode/utilities';
import { waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import { alertFactory, notificationChannelFactory } from 'src/factories';
import { renderWithTheme } from 'src/utilities/testHelpers';

import { EditSystemAlert } from './EditSystemAlert';

import type { CloudPulseResources } from '../../shared/CloudPulseResourcesSelect';

const linodes = linodeFactory.buildList(4);
// Mock Data
const alertDetails = alertFactory.build({
  service_type: 'linode',
});
const regions = regionFactory.buildList(4).map((region, index) => ({
  ...region,
  id: linodes[index].region,
}));
const cloudPulseResources: CloudPulseResources[] = linodes.map((linode) => {
  return {
    id: String(linode.id),
    label: linode.label,
    region: linode.region,
  };
});
const saveResources = 'save-resources';
const editConfirmation = 'edit-confirmation';
const cancelEdit = 'cancel-save-resources';
const systemChannel = notificationChannelFactory.build({
  id: 100,
  label: 'Read-Write Channel',
  type: 'system',
});
const alertWithSystemChannel = alertFactory.build({
  alert_channels: [
    {
      id: systemChannel.id,
      label: systemChannel.label,
      type: 'alert-channel',
      url: '/v4beta/monitor/alert-channels/100',
    },
  ],
  service_type: 'linode',
});
const aclpAlertingFlags = {
  accountAlertLimit: 10,
  accountMetricLimit: 10,
  alertDefinitions: true,
  beta: false,
  notificationChannels: true,
  recentActivity: false,
};

const navigate = vi.fn();

// Mock Queries
const queryMocks = vi.hoisted(() => ({
  useAllAlertNotificationChannelsQuery: vi.fn(),
  useAllEntitiesByAlertIdQuery: vi.fn(),
  useEditAlertDefinition: vi.fn(),
  useRegionsQuery: vi.fn(),
  useResourcesQuery: vi.fn(),
  useNavigate: vi.fn(() => navigate),
}));

vi.mock('src/queries/cloudpulse/alerts', () => ({
  ...vi.importActual('src/queries/cloudpulse/alerts'),
  useAllAlertNotificationChannelsQuery:
    queryMocks.useAllAlertNotificationChannelsQuery,
  useAllEntitiesByAlertIdQuery: queryMocks.useAllEntitiesByAlertIdQuery,
  useEditAlertDefinition: queryMocks.useEditAlertDefinition,
}));

vi.mock('src/queries/cloudpulse/resources', () => ({
  ...vi.importActual('src/queries/cloudpulse/resources'),
  useResourcesQuery: queryMocks.useResourcesQuery,
}));

vi.mock('@linode/queries', async (importOriginal) => ({
  ...(await importOriginal()),
  useRegionsQuery: queryMocks.useRegionsQuery,
}));

vi.mock('@tanstack/react-router', async () => {
  const actual = await vi.importActual('@tanstack/react-router');
  return {
    ...actual,
    useNavigate: queryMocks.useNavigate,
  };
});

beforeAll(() => {
  // Mock window.scrollTo to prevent the "Not implemented" error
  window.scrollTo = vi.fn();
});

// Shared Setup
beforeEach(() => {
  vi.clearAllMocks();
  queryMocks.useAllEntitiesByAlertIdQuery.mockReturnValue({
    data: [
      {
        id: '1',
        label: 'Entity-1',
        type: 'linode',
        url: '/v4/linode/instances/1',
      },
      {
        id: '2',
        label: 'Entity-2',
        type: 'linode',
        url: '/v4/linode/instances/2',
      },
      {
        id: '3',
        label: 'Entity-3',
        type: 'linode',
        url: '/v4/linode/instances/3',
      },
    ],
    isError: false,
    isLoading: false,
  });
  queryMocks.useAllAlertNotificationChannelsQuery.mockReturnValue({
    data: [systemChannel],
    isError: false,
    isLoading: false,
  });
  queryMocks.useResourcesQuery.mockReturnValue({
    data: cloudPulseResources,
    isError: false,
    isLoading: false,
  });
  queryMocks.useRegionsQuery.mockReturnValue({
    data: regions,
    isError: false,
    isLoading: false,
  });
  queryMocks.useEditAlertDefinition.mockReturnValue({
    mutateAsync: vi.fn().mockResolvedValue({}),
    reset: vi.fn(),
  });
});

describe('EditSystemAlert component tests', () => {
  it('Edit alert resources happy path', async () => {
    const { getByPlaceholderText, getByTestId } = renderWithTheme(
      <EditSystemAlert alertDetails={alertDetails} serviceType="linode" />
    );

    expect(
      getByPlaceholderText('Search for a Region or Entity')
    ).toBeInTheDocument();
    expect(getByPlaceholderText('Select Regions')).toBeInTheDocument();
    expect(getByTestId('show_selected_only')).toBeInTheDocument();
  });

  it('Edit alert resources successful edit', async () => {
    const mutateAsyncSpy = queryMocks.useEditAlertDefinition().mutateAsync;

    const { getByTestId, getByText } = renderWithTheme(
      <EditSystemAlert alertDetails={alertDetails} serviceType="linode" />
    );

    navigate({
      to: '/alerts/definitions/edit/$serviceType/$alertId',
      params: {
        serviceType: 'linode',
        alertId: '1',
      },
    });

    expect(getByTestId(saveResources)).toBeInTheDocument();

    expect(getByTestId('select_item_4')).toBeInTheDocument();

    await userEvent.click(getByTestId('select_item_4'));

    // click and save
    await userEvent.click(getByTestId(saveResources));

    expect(getByTestId(editConfirmation)).toBeInTheDocument();

    // click confirmation
    await userEvent.click(getByTestId(editConfirmation));

    expect(mutateAsyncSpy).toHaveBeenCalledTimes(1); // check if edit is called

    expect(navigate).toHaveBeenLastCalledWith({
      to: '/alerts/definitions',
    }); // after confirmation history updates to list page

    await waitFor(() => {
      expect(
        getByText('Alert entities successfully updated.') // validate whether snackbar is displayed properly
      ).toBeInTheDocument();
    });

    // click on cancel
    await userEvent.click(getByTestId(cancelEdit));

    expect(navigate).toHaveBeenLastCalledWith({
      to: '/alerts/definitions',
    }); // after cancel click history updates to list page
  });

  it('Edit alert entities error case', async () => {
    const mockMutateAsync = vi.fn().mockRejectedValue(new Error('API Error'));
    queryMocks.useEditAlertDefinition.mockReturnValue({
      isError: true,
      mutateAsync: mockMutateAsync,
      reset: vi.fn(),
    });

    const { getByTestId, getByText } = renderWithTheme(
      <EditSystemAlert alertDetails={alertDetails} serviceType="linode" />,
      {
        initialEntries: ['/alerts/definitions/edit/linode/1'],
        initialRoute: '/alerts/definitions/edit/linode/1',
      }
    );

    expect(getByTestId(saveResources)).toBeInTheDocument();

    expect(getByTestId('select_item_4')).toBeInTheDocument();

    await userEvent.click(getByTestId('select_item_4'));

    // click and save
    await userEvent.click(getByTestId(saveResources));

    expect(getByTestId(editConfirmation)).toBeInTheDocument();

    // click confirmation
    await userEvent.click(getByTestId(editConfirmation));

    expect(mockMutateAsync).toHaveBeenCalledTimes(1);

    await waitFor(() => {
      expect(
        getByText('Error while updating the entities. Try again later.') // validate whether snackbar is displayed properly
      ).toBeInTheDocument();
    });
  });

  it('does not render channel routing when the feature flag is disabled', () => {
    const { queryByText } = renderWithTheme(
      <EditSystemAlert
        alertDetails={alertWithSystemChannel}
        serviceType="linode"
      />,
      {
        flags: {
          aclpAlerting: {
            ...aclpAlertingFlags,
            systemAlertCustomChannels: false,
            systemChannelSupportedServices: ['linode'],
          },
        },
      }
    );

    expect(queryByText('Read-Write Channel')).not.toBeInTheDocument();
  });

  it('renders channel routing for feature-enabled services', () => {
    const { getByRole, getByText } = renderWithTheme(
      <EditSystemAlert
        alertDetails={alertWithSystemChannel}
        serviceType="linode"
      />,
      {
        flags: {
          aclpAlerting: {
            ...aclpAlertingFlags,
            systemAlertCustomChannels: true,
            systemChannelSupportedServices: ['linode'],
          },
        },
      }
    );

    expect(getByText('Read-Write Channel')).toBeVisible();
    expect(
      getByRole('button', { name: 'Add notification channel' })
    ).toBeVisible();
  });

  it('includes selected channel ids when saving a feature-enabled system alert', async () => {
    const mutateAsyncSpy = queryMocks.useEditAlertDefinition().mutateAsync;
    const { getByTestId } = renderWithTheme(
      <EditSystemAlert
        alertDetails={alertWithSystemChannel}
        serviceType="linode"
      />,
      {
        flags: {
          aclpAlerting: {
            ...aclpAlertingFlags,
            systemAlertCustomChannels: true,
            systemChannelSupportedServices: ['linode'],
          },
        },
      }
    );

    await userEvent.click(getByTestId('select_item_4'));
    await userEvent.click(getByTestId(saveResources));
    await userEvent.click(getByTestId(editConfirmation));

    expect(mutateAsyncSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        channel_ids: [systemChannel.id],
        serviceType: 'linode',
      })
    );
  });

  it('requires at least one notification channel before saving', async () => {
    const mutateAsyncSpy = queryMocks.useEditAlertDefinition().mutateAsync;
    const { getByTestId, getByText, queryByTestId } = renderWithTheme(
      <EditSystemAlert
        alertDetails={alertWithSystemChannel}
        serviceType="linode"
      />,
      {
        flags: {
          aclpAlerting: {
            ...aclpAlertingFlags,
            systemAlertCustomChannels: true,
            systemChannelSupportedServices: ['linode'],
          },
        },
      }
    );

    await userEvent.click(
      within(getByTestId('notification-channel-0')).getByTestId('clear-icon')
    );
    await userEvent.click(getByTestId(saveResources));

    expect(
      getByText('At least one notification channel is required.')
    ).toBeVisible();
    expect(queryByTestId(editConfirmation)).not.toBeInTheDocument();
    expect(mutateAsyncSpy).not.toHaveBeenCalled();
  });
});
