import { screen, waitFor } from '@testing-library/react';
import * as React from 'react';

import { renderWithTheme } from 'src/utilities/testHelpers';

import { CreateCluster } from './CreateCluster';

const queryMocks = vi.hoisted(() => ({
  useLkePermissions: vi.fn(() => ({
    data: { create_lkecluster: true },
  })),
}));

vi.mock('src/features/IAM/hooks/useLkePermissions', () => ({
  useLkePermissions: queryMocks.useLkePermissions,
}));

describe('CreateCluster', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('shows a restricted notice and does not render the form when create_lkecluster is denied', async () => {
    queryMocks.useLkePermissions.mockReturnValue({
      data: { create_lkecluster: false },
    });

    renderWithTheme(<CreateCluster />);

    expect(
      await screen.findByText(
        /you don't have permissions to create lke clusters/i
      )
    ).toBeInTheDocument();

    expect(screen.queryByTestId('kube-checkout-bar')).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/cluster label/i)).not.toBeInTheDocument();
  });

  it('renders the form and checkout bar when create_lkecluster is allowed', async () => {
    queryMocks.useLkePermissions.mockReturnValue({
      data: { create_lkecluster: true },
    });

    renderWithTheme(<CreateCluster />);

    await waitFor(() => {
      expect(screen.getByLabelText(/cluster label/i)).toBeInTheDocument();
    });

    expect(screen.getByTestId('kube-checkout-bar')).toBeInTheDocument();
    expect(
      screen.queryByText(/you don't have permissions to create lke clusters/i)
    ).not.toBeInTheDocument();
  });
});
