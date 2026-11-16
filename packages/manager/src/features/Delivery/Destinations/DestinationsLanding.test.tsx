import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as React from 'react';
import { beforeEach, describe, expect } from 'vitest';

import { akamaiObjectStorageDestinationFactory } from 'src/factories';
import { DestinationsLanding } from 'src/features/Delivery/Destinations/DestinationsLanding';
import { mockMatchMedia, renderWithTheme } from 'src/utilities/testHelpers';

const loadingTestId = 'circle-progress';

const queryMocks = vi.hoisted(() => ({
  useNavigate: vi.fn(() => vi.fn()),
  useSearch: vi.fn(),
  useDestinationsQuery: vi.fn().mockReturnValue({}),
  useDeleteDestinationMutation: vi.fn().mockReturnValue({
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
    useDestinationsQuery: queryMocks.useDestinationsQuery,
    useDeleteDestinationMutation: queryMocks.useDeleteDestinationMutation,
  };
});

const destination = akamaiObjectStorageDestinationFactory.build({ id: 1 });
const destinations = [
  destination,
  ...akamaiObjectStorageDestinationFactory.buildList(30),
];

describe('Destinations Landing Table', () => {
  const renderComponent = () => {
    renderWithTheme(<DestinationsLanding />, {
      initialRoute: '/logs/delivery/destinations',
    });
  };

  beforeEach(() => {
    mockMatchMedia();
    queryMocks.useSearch.mockReturnValue({});
  });

  it('should render destinations landing tab header and table with items PaginationFooter', () => {
    queryMocks.useDestinationsQuery.mockReturnValue({
      data: {
        data: destinations,
        results: 31,
      },
    });

    renderComponent();

    // search text input
    screen.getByPlaceholderText('Search for a Destination');

    // button
    screen.getByText('Create Destination');

    // Table column headers
    screen.getByText('Name');
    screen.getByText('Type');
    screen.getByText('ID');
    screen.getByText('Creation Time');
    screen.getByText('Last Modified');

    // PaginationFooter
    const paginationFooterSelectPageSizeInput = screen.getAllByTestId(
      'textfield-input'
    )[1] as HTMLInputElement;
    expect(paginationFooterSelectPageSizeInput.value).toBe('Show 25');
  });

  it('should render destinations landing table with empty row when there are no search results', () => {
    queryMocks.useDestinationsQuery.mockReturnValue({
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

  it('should render destinations landing empty state', () => {
    queryMocks.useDestinationsQuery.mockReturnValue({
      data: {
        data: [],
        results: 0,
      },
    });

    renderComponent();

    screen.getByText((text) =>
      text.includes('Create a destination for cloud logs')
    );
  });

  it('should render loading state when fetching destinations', () => {
    queryMocks.useDestinationsQuery.mockReturnValue({
      isLoading: true,
    });

    renderComponent();

    const loadingElement = screen.queryByTestId(loadingTestId);
    expect(loadingElement).toBeInTheDocument();
  });

  const clickOnActionMenu = async () => {
    const actionMenu = screen.getByLabelText(
      `Action menu for Destination ${destination.label}`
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
      queryMocks.useDestinationsQuery.mockReturnValue({
        data: {
          data: destinations,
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
          to: '/logs/delivery/destinations/1/summary',
        });
      });
    });

    describe('when Delete clicked', () => {
      it('should delete destination', async () => {
        const mockDeleteDestinationMutation = vi.fn().mockResolvedValue({});
        queryMocks.useDeleteDestinationMutation.mockReturnValue({
          mutateAsync: mockDeleteDestinationMutation,
        });

        renderComponent();
        await clickOnActionMenu();
        await clickOnActionMenuItem('Delete');

        const deleteDestinationModal = screen.getByText('Delete Destination');
        expect(deleteDestinationModal).toBeInTheDocument();

        // get modal Cancel button
        const cancelModalDialogButton = screen.getByRole('button', {
          name: 'Cancel',
        });
        await userEvent.click(cancelModalDialogButton);
        await checkClosedModal(deleteDestinationModal);

        await clickOnActionMenu();
        await clickOnActionMenuItem('Delete');

        // get delete Destination button
        const deleteDestinationButton = screen.getByRole('button', {
          name: 'Delete',
        });
        await userEvent.click(deleteDestinationButton);

        expect(mockDeleteDestinationMutation).toHaveBeenCalledWith({
          id: 1,
        });

        await checkClosedModal(deleteDestinationModal);
      });

      it('should show error when cannot delete destination', async () => {
        const mockDeleteDestinationMutation = vi.fn().mockRejectedValue([
          {
            reason:
              'Destination with id 1 is attached to a stream and cannot be deleted',
          },
        ]);
        queryMocks.useDeleteDestinationMutation.mockReturnValue({
          mutateAsync: mockDeleteDestinationMutation,
        });

        renderComponent();
        await clickOnActionMenu();
        await clickOnActionMenuItem('Delete');

        const deleteDestinationModal = screen.getByText('Delete Destination');
        expect(deleteDestinationModal).toBeInTheDocument();

        let errorIcon = screen.queryByTestId('ErrorOutlineIcon');
        expect(errorIcon).not.toBeInTheDocument();

        // get delete Destination button
        const deleteDestinationButton = screen.getByRole('button', {
          name: 'Delete',
        });
        await userEvent.click(deleteDestinationButton);

        expect(mockDeleteDestinationMutation).toHaveBeenCalledWith({
          id: 1,
        });

        // check for error state in modal
        screen.getByTestId('ErrorOutlineIcon');

        // close modal with Cancel button
        const cancelModalDialogButton = screen.getByRole('button', {
          name: 'Cancel',
        });
        await userEvent.click(cancelModalDialogButton);
        await checkClosedModal(deleteDestinationModal);

        // open delete confirmation modal again
        await clickOnActionMenu();
        await clickOnActionMenuItem('Delete');

        // check for error state to be reset
        errorIcon = screen.queryByTestId('ErrorOutlineIcon');
        expect(errorIcon).not.toBeInTheDocument();
      });
    });
  });

  it('should render an error state with no access message when user does not have admin permission', () => {
    queryMocks.useDestinationsQuery.mockReturnValue({
      error: [{ reason: 'Unauthorized' }],
    });

    renderComponent();

    // search text input
    const errorMessage = screen.getByText(
      "You don't have permission to view destinations. Contact your account administrator to request access."
    );
    expect(errorMessage).toBeInTheDocument();
  });

  it('should render an error state with default message when request for destinations fails', () => {
    queryMocks.useDestinationsQuery.mockReturnValue({
      error: [{ reason: 'An unexpected error occurred.' }],
    });

    renderComponent();

    // search text input
    const errorMessage = screen.getByText(
      'There was an error retrieving your destinations. Please reload and try again.'
    );
    expect(errorMessage).toBeInTheDocument();
  });
});
