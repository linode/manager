import * as kube from '@linode/api-v4/lib/kubernetes/kubernetes';
import { breakpoints } from '@linode/ui';
import { fireEvent, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as React from 'react';

import { resizeScreenSize, wrapWithTheme } from 'src/utilities/testHelpers';

import { ClusterActionMenu } from './ClusterActionMenu';

const mockGetKubeConfig = vi.spyOn<any, any>(kube, 'getKubeConfig');

// Mock snackbar to prevent "Can't perform a React state update on an unmounted component" warning.
vi.mock('notistack', async () => {
  const actual = await vi.importActual<any>('notistack');
  return {
    ...actual,
    useSnackbar: () => {
      return {
        enqueueSnackbar: vi.fn(),
      };
    },
  };
});

const queryMocks = vi.hoisted(() => ({
  userPermissions: vi.fn(() => ({
    data: {
      delete_lkecluster: true,
      view_lkecluster_kubeconfig: true,
    },
  })),
}));

vi.mock('src/features/IAM/hooks/usePermissions', () => ({
  usePermissions: queryMocks.userPermissions,
}));

const props = {
  closeSnackbar: vi.fn(),
  clusterId: 123456,
  clusterLabel: 'my-cluster',
  enqueueSnackbar: vi.fn(),
  openDialog: vi.fn(),
};

describe('Kubernetes cluster action menu', () => {
  afterEach(() => {
    vi.clearAllMocks();
    queryMocks.userPermissions.mockReturnValue({
      data: {
        delete_lkecluster: true,
        view_lkecluster_kubeconfig: true,
      },
    });
  });

  it('should include the correct Kube actions', async () => {
    resizeScreenSize(breakpoints.values.sm);
    const { getByText, queryByLabelText } = render(
      wrapWithTheme(<ClusterActionMenu {...props} />)
    );

    const actionMenuButton = queryByLabelText(/^Action menu for/)!;

    await userEvent.click(actionMenuButton);
    for (const action of ['Download kubeconfig', 'Delete']) {
      expect(getByText(action)).toBeVisible();
    }
  });

  it('should query the API for a config file when Download kubeconfig is clicked', async () => {
    resizeScreenSize(breakpoints.values.lg);
    const { getByText } = render(
      wrapWithTheme(<ClusterActionMenu {...props} />)
    );

    await fireEvent.click(getByText(/download/i));
    expect(mockGetKubeConfig).toHaveBeenCalledWith(123456);
  });

  it('disables Download kubeconfig and enables Delete when only delete is granted', () => {
    queryMocks.userPermissions.mockReturnValue({
      data: {
        delete_lkecluster: true,
        view_lkecluster_kubeconfig: false,
      },
    });
    resizeScreenSize(breakpoints.values.lg);
    const { getByText } = render(
      wrapWithTheme(<ClusterActionMenu {...props} />)
    );

    expect(getByText('Download kubeconfig').closest('button')).toBeDisabled();
    expect(getByText('Delete').closest('button')).not.toBeDisabled();
  });

  it('disables Delete and enables Download kubeconfig when only kubeconfig is granted', () => {
    queryMocks.userPermissions.mockReturnValue({
      data: {
        delete_lkecluster: false,
        view_lkecluster_kubeconfig: true,
      },
    });
    resizeScreenSize(breakpoints.values.lg);
    const { getByText } = render(
      wrapWithTheme(<ClusterActionMenu {...props} />)
    );

    expect(
      getByText('Download kubeconfig').closest('button')
    ).not.toBeDisabled();
    expect(getByText('Delete').closest('button')).toBeDisabled();
  });

  it('disables both actions in the overflow menu when no permissions are granted', async () => {
    queryMocks.userPermissions.mockReturnValue({
      data: {
        delete_lkecluster: false,
        view_lkecluster_kubeconfig: false,
      },
    });
    resizeScreenSize(breakpoints.values.sm);
    const { getByText, queryByLabelText } = render(
      wrapWithTheme(<ClusterActionMenu {...props} />)
    );

    const actionMenuButton = queryByLabelText(/^Action menu for/)!;
    await userEvent.click(actionMenuButton);

    expect(getByText('Download kubeconfig').closest('li')).toHaveAttribute(
      'aria-disabled',
      'true'
    );
    expect(getByText('Delete').closest('li')).toHaveAttribute(
      'aria-disabled',
      'true'
    );
  });
});
