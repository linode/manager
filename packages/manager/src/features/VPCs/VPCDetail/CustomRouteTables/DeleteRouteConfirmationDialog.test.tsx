import { toast } from '@akamai/cds-components/notification-toast';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as React from 'react';

import { routeFactory } from 'src/factories/routeTables';
import { renderWithTheme } from 'src/utilities/testHelpers';

import { DeleteRouteConfirmationDialog } from './DeleteRouteConfirmationDialog';

const ROUTE_TABLE_ID = 7;

const deleteRouteMock = vi.fn().mockResolvedValue({});
const resetMutationMock = vi.fn();

const queryMocks = vi.hoisted(() => ({
  useDeleteRouteMutation: vi.fn(),
}));

vi.mock('@akamai/cds-components/notification-toast', () => ({
  toast: { open: vi.fn() },
}));

vi.mock('@linode/queries', async () => {
  const actual = await vi.importActual('@linode/queries');
  return {
    ...actual,
    useDeleteRouteMutation: queryMocks.useDeleteRouteMutation,
  };
});

const route = routeFactory.build({
  destination: '10.0.0.0/24',
  id: 42,
  label: 'custom-route',
});

const onClose = vi.fn();
const onSuccess = vi.fn();

const renderDialog = (props = {}) =>
  renderWithTheme(
    <DeleteRouteConfirmationDialog
      onClose={onClose}
      onSuccess={onSuccess}
      open
      route={route}
      routeTableId={ROUTE_TABLE_ID}
      {...props}
    />
  );

describe('DeleteRouteConfirmationDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    deleteRouteMock.mockResolvedValue({});
    queryMocks.useDeleteRouteMutation.mockReturnValue({
      error: null,
      isPending: false,
      mutateAsync: deleteRouteMock,
      reset: resetMutationMock,
    });
  });

  it('shows the route label and destination', () => {
    renderDialog();

    expect(screen.getByText('custom-route 10.0.0.0/24')).toBeInTheDocument();
  });

  it('binds the delete mutation to the route table and route', () => {
    renderDialog();

    expect(queryMocks.useDeleteRouteMutation).toHaveBeenCalledWith(
      ROUTE_TABLE_ID,
      42
    );
  });

  it('falls back to -1 for the route id when no route is selected', () => {
    renderDialog({ route: undefined });

    expect(queryMocks.useDeleteRouteMutation).toHaveBeenCalledWith(
      ROUTE_TABLE_ID,
      -1
    );
  });

  it('deletes the route, shows a toast and closes on confirm', async () => {
    renderDialog();

    await userEvent.click(
      screen.getByText('Delete route', { selector: 'cds-button' })
    );

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(deleteRouteMock).toHaveBeenCalled();
    expect(toast.open).toHaveBeenCalledWith({
      text: 'Route deleted',
      type: 'success',
    });
    expect(resetMutationMock).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });

  it('resets the mutation and closes on cancel', async () => {
    renderDialog();

    await userEvent.click(screen.getByText('Cancel'));

    expect(resetMutationMock).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
    expect(deleteRouteMock).not.toHaveBeenCalled();
  });

  it('shows the error state without showing success feedback when the mutation has an error', () => {
    queryMocks.useDeleteRouteMutation.mockReturnValue({
      error: [{ reason: 'Failed' }],
      isPending: false,
      mutateAsync: deleteRouteMock,
      reset: resetMutationMock,
    });

    renderDialog();

    expect(
      screen.getByText('An unexpected error occurred.')
    ).toBeInTheDocument();
    expect(toast.open).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    expect(onSuccess).not.toHaveBeenCalled();
  });
});
