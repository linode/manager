import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as React from 'react';
import { beforeEach, describe, expect } from 'vitest';

import { streamFactory } from 'src/factories';
import { StreamsLanding } from 'src/features/Delivery/Streams/StreamsLanding';
import { mockMatchMedia, renderWithTheme } from 'src/utilities/testHelpers';

const loadingTestId = 'circle-progress';
const queryMocks = vi.hoisted(() => ({
  useNavigate: vi.fn(() => vi.fn()),
  useSearch: vi.fn(),
  useAllStreamsQuery: vi.fn().mockReturnValue({ data: [] }),
  useStreamsQuery: vi.fn().mockReturnValue({}),
  useStreamsQuotasQuery: vi.fn().mockReturnValue({ data: [] }),
  useUpdateStreamMutation: vi.fn().mockReturnValue({
    mutateAsync: vi.fn(),
  }),
  useDeleteStreamMutation: vi.fn().mockReturnValue({
    mutateAsync: vi.fn(),
  }),
}));

vi.mock('@tanstack/react-router', async () => {
  const actual = await vi.importActual('@tanstack/react-router');
  return {
    ...actual,
    useNavigate: queryMocks.useNavigate,
    useSearch: queryMocks.useSearch,
  };
});

vi.mock('@linode/queries', async () => {
  const actual = await vi.importActual('@linode/queries');
  return {
    ...actual,
    useAllStreamsQuery: queryMocks.useAllStreamsQuery,
    useStreamsQuery: queryMocks.useStreamsQuery,
    useStreamsQuotasQuery: queryMocks.useStreamsQuotasQuery,
    useUpdateStreamMutation: queryMocks.useUpdateStreamMutation,
    useDeleteStreamMutation: queryMocks.useDeleteStreamMutation,
  };
});

const stream = streamFactory.build({ id: 1 });
const streams = [stream, ...streamFactory.buildList(30)];

describe('Streams Landing Table', () => {
  const renderComponent = () => {
    renderWithTheme(<StreamsLanding />, {
      initialRoute: '/logs/delivery/streams',
    });
  };

  beforeEach(() => {
    mockMatchMedia();
    queryMocks.useSearch.mockReturnValue({});
  });

  it('should render streams landing tab header and table with items PaginationFooter', () => {
    queryMocks.useStreamsQuery.mockReturnValue({
      data: {
        data: streams,
        results: 31,
      },
      isLoading: false,
    });

    renderComponent();

    // search text input
    screen.getByPlaceholderText('Search for a Stream');

    // select
    screen.getByLabelText('Status');

    // button
    screen.getByText('Create Stream');

    // Table column headers
    screen.getByText('Name');
    screen.getByText('Stream Type');
    within(screen.getByRole('table')).getByText('Status');
    screen.getByText('ID');
    screen.getByText('Destination Type');
    screen.getByText('Last Modified');
    screen.getByText('Last Modified By');

    // PaginationFooter
    const paginationFooterSelectPageSizeInput = screen.getAllByTestId(
      'textfield-input'
    )[2] as HTMLInputElement;
    expect(paginationFooterSelectPageSizeInput.value).toBe('Show 25');
  });

  it('should render streams landing table with empty row when there are no search results', () => {
    queryMocks.useStreamsQuery.mockReturnValue({
      data: {
        data: [],
        results: 0,
      },
    });

    queryMocks.useSearch.mockReturnValue({
      label: 'Same unknown label',
    });

    renderComponent();

    const emptyRow = screen.getByText('No items to display.');
    expect(emptyRow).toBeInTheDocument();
  });

  it('should render streams landing empty state', () => {
    queryMocks.useStreamsQuery.mockReturnValue({
      data: {
        data: [],
        results: 0,
      },
    });

    renderComponent();

    screen.getByText((text) =>
      text.includes('Create a stream and configure delivery of cloud logs')
    );
  });

  it('should render loading state when fetching streams', () => {
    queryMocks.useStreamsQuery.mockReturnValue({
      isLoading: true,
    });

    renderComponent();

    const loadingElement = screen.queryByTestId(loadingTestId);
    expect(loadingElement).toBeInTheDocument();
  });

  it('should disable the Create Stream button when the stream creation quota limit is reached', () => {
    queryMocks.useStreamsQuery.mockReturnValue({
      data: { data: streams, results: 31 },
      isLoading: false,
    });
    queryMocks.useAllStreamsQuery.mockReturnValue({
      data: [streamFactory.build({ type: 'audit_logs' })],
    });
    queryMocks.useStreamsQuotasQuery.mockReturnValue({
      data: [
        {
          quota_id: 'aclp_logs',
          quota_name: 'Number of Streams per type',
          description: 'Current number of streams per account',
          quota_limit: 1,
          quota_type: 'logs-streams-audit_logs',
        },
      ],
    });

    renderComponent();

    const createButton = screen.getByText('Create Stream').closest('button');
    expect(createButton).toHaveAttribute('aria-disabled', 'true');
  });

  it('should enable the Create Stream button when below the stream creation quota limit', () => {
    queryMocks.useStreamsQuery.mockReturnValue({
      data: { data: streams, results: 31 },
      isLoading: false,
    });
    queryMocks.useAllStreamsQuery.mockReturnValue({
      data: [],
    });
    queryMocks.useStreamsQuotasQuery.mockReturnValue({
      data: [
        {
          quota_id: 'aclp_logs',
          quota_name: 'Number of Streams per type',
          description: 'Current number of streams per account',
          quota_limit: 5,
          quota_type: 'logs-streams-audit_logs',
        },
      ],
    });

    renderComponent();

    const createButton = screen.getByText('Create Stream').closest('button');
    expect(createButton).toHaveAttribute('aria-disabled', 'false');
  });

  it('should keep the Create Stream button enabled when one quota is still below its limit', () => {
    queryMocks.useStreamsQuery.mockReturnValue({
      data: { data: streams, results: 31 },
      isLoading: false,
    });
    queryMocks.useAllStreamsQuery.mockReturnValue({
      data: [
        streamFactory.build({ type: 'audit_logs' }),
        streamFactory.build({ type: 'lke_audit_logs' }),
      ],
    });
    queryMocks.useStreamsQuotasQuery.mockReturnValue({
      data: [
        {
          quota_id: 'aclp_logs',
          quota_name: 'Number of Streams per type',
          description: 'Current number of streams per account',
          quota_limit: 2,
          quota_type: 'logs-streams-audit_logs',
        },
        {
          quota_id: 'aclp_lke_logs',
          quota_name: 'Number of LKE Streams per type',
          description: 'Current number of LKE streams per account',
          quota_limit: 1,
          quota_type: 'logs-streams-lke_audit_logs',
        },
      ],
    });

    renderComponent();

    const createButton = screen.getByText('Create Stream').closest('button');
    expect(createButton).toHaveAttribute('aria-disabled', 'false');
  });

  const clickOnActionMenu = async () => {
    const actionMenu = screen.getByLabelText(
      `Action menu for Stream ${stream.label}`
    );
    await userEvent.click(actionMenu);
  };

  const clickOnActionMenuItem = async (itemText: string) => {
    await userEvent.click(screen.getByText(itemText));
  };

  const checkClosedModal = async (modal: HTMLElement) => {
    await waitFor(() => {
      expect(modal).not.toBeInTheDocument();
    });
  };

  describe('given action menu', () => {
    beforeEach(() => {
      queryMocks.useStreamsQuery.mockReturnValue({
        data: {
          data: streams,
          results: 31,
        },
      });
    });

    describe('when Edit clicked', () => {
      it('should navigate to edit page', async () => {
        const mockNavigate = vi.fn();
        queryMocks.useNavigate.mockReturnValue(mockNavigate);

        renderComponent();

        await clickOnActionMenu();
        await clickOnActionMenuItem('Edit');

        expect(mockNavigate).toHaveBeenCalledWith({
          to: '/logs/delivery/streams/1/summary',
        });
      });
    });

    describe('when Deactivate clicked', () => {
      it('should update stream with proper parameters', async () => {
        const mockUpdateStreamMutation = vi.fn().mockResolvedValue({});
        queryMocks.useUpdateStreamMutation.mockReturnValue({
          mutateAsync: mockUpdateStreamMutation,
        });

        renderComponent();
        await clickOnActionMenu();
        await clickOnActionMenuItem('Deactivate');

        expect(mockUpdateStreamMutation).toHaveBeenCalledWith({
          id: 1,
          status: 'inactive',
          label: 'Stream 1',
          destinations: [123],
          details: null,
        });
      });

      it('should preserve saved Audit Logs event categories when deactivating a stream', async () => {
        const mockUpdateStreamMutation = vi.fn().mockResolvedValue({});
        const auditStream = {
          ...stream,
          status: 'active',
          details: { sub_types: ['data_events', 'login_events'] },
        };
        queryMocks.useStreamsQuery.mockReturnValue({
          data: { data: [auditStream], results: 1 },
        });
        queryMocks.useUpdateStreamMutation.mockReturnValue({
          mutateAsync: mockUpdateStreamMutation,
        });

        renderWithTheme(<StreamsLanding />, {
          flags: { aclpLogs: { auditLogEventCategoriesEnabled: true } },
          initialRoute: '/logs/delivery/streams',
        });
        await clickOnActionMenu();
        await clickOnActionMenuItem('Deactivate');

        expect(mockUpdateStreamMutation).toHaveBeenCalledWith(
          expect.objectContaining({
            status: 'inactive',
            details: { sub_types: ['data_events', 'login_events'] },
          })
        );
      });
    });

    describe('when Activate clicked', () => {
      it('should update stream with proper parameters', async () => {
        const mockUpdateStreamMutation = vi.fn().mockResolvedValue({});
        queryMocks.useUpdateStreamMutation.mockReturnValue({
          mutateAsync: mockUpdateStreamMutation,
        });

        stream.status = 'inactive';
        renderComponent();
        await clickOnActionMenu();
        await clickOnActionMenuItem('Activate');

        expect(mockUpdateStreamMutation).toHaveBeenCalledWith({
          id: 1,
          status: 'active',
          label: 'Stream 1',
          destinations: [123],
          details: null,
        });
      });
    });

    describe('when Delete clicked', () => {
      it('should delete stream', async () => {
        const mockDeleteStreamMutation = vi.fn().mockResolvedValue({});
        queryMocks.useDeleteStreamMutation.mockReturnValue({
          mutateAsync: mockDeleteStreamMutation,
        });

        renderComponent();
        await clickOnActionMenu();
        await clickOnActionMenuItem('Delete');

        const deleteStreamModal = screen.getByText('Delete Stream');
        expect(deleteStreamModal).toBeInTheDocument();

        // get modal Cancel button
        const cancelModalDialogButton = screen.getByRole('button', {
          name: 'Cancel',
        });
        await userEvent.click(cancelModalDialogButton);
        await checkClosedModal(deleteStreamModal);

        await clickOnActionMenu();
        await clickOnActionMenuItem('Delete');

        // get delete Stream button
        const deleteStreamButton = screen.getByRole('button', {
          name: 'Delete',
        });
        await userEvent.click(deleteStreamButton);

        expect(mockDeleteStreamMutation).toHaveBeenCalledWith({
          id: 1,
        });

        await checkClosedModal(deleteStreamModal);
      });

      it('should show error when cannot delete stream', async () => {
        const mockDeleteStreamMutation = vi
          .fn()
          .mockRejectedValue([{ reason: 'Unexpected error' }]);
        queryMocks.useDeleteStreamMutation.mockReturnValue({
          mutateAsync: mockDeleteStreamMutation,
        });

        renderComponent();
        await clickOnActionMenu();
        await clickOnActionMenuItem('Delete');

        const deleteStreamModal = screen.getByText('Delete Stream');
        expect(deleteStreamModal).toBeInTheDocument();

        const errorIcon = screen.queryByTestId('ErrorOutlineIcon');
        expect(errorIcon).not.toBeInTheDocument();

        // get delete Stream button
        const deleteStreamButton = screen.getByRole('button', {
          name: 'Delete',
        });
        await userEvent.click(deleteStreamButton);

        expect(mockDeleteStreamMutation).toHaveBeenCalledWith({
          id: 1,
        });

        // check for error state in modal
        screen.getByTestId('ErrorOutlineIcon');

        // get modal Cancel button
        const cancelModalDialogButton = screen.getByRole('button', {
          name: 'Cancel',
        });
        await userEvent.click(cancelModalDialogButton);
        await checkClosedModal(deleteStreamModal);

        // open delete confirmation modal again
        await clickOnActionMenu();
        await clickOnActionMenuItem('Delete');

        // check for error state to be reset
        expect(errorIcon).not.toBeInTheDocument();
      });
    });
  });

  it('should render an error state with no access message when user does not have admin permission', () => {
    queryMocks.useStreamsQuery.mockReturnValue({
      error: [{ reason: 'Unauthorized' }],
    });

    renderComponent();

    // search text input
    const errorMessage = screen.getByText(
      "You don't have permission to view streams. Contact your account administrator to request access."
    );
    expect(errorMessage).toBeInTheDocument();
  });

  it('should render an error state with default message when request for streams fails', () => {
    queryMocks.useStreamsQuery.mockReturnValue({
      error: [{ reason: 'An unexpected error occurred.' }],
    });

    renderComponent();

    // search text input
    const errorMessage = screen.getByText(
      'There was an error retrieving your streams. Please reload and try again.'
    );
    expect(errorMessage).toBeInTheDocument();
  });
});
