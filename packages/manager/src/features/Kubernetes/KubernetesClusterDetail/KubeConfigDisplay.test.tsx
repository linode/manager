import { waitFor } from '@testing-library/react';
import * as React from 'react';

import { kubeEndpointFactory } from 'src/factories/kubernetesCluster';
import { makeResourcePage } from 'src/mocks/serverHandlers';
import { http, HttpResponse, server } from 'src/mocks/testServer';
import { renderWithTheme } from 'src/utilities/testHelpers';

import { KubeConfigDisplay } from './KubeConfigDisplay';

const queryMocks = vi.hoisted(() => ({
  useLkePermissions: vi.fn(() => ({
    data: {
      regenerate_lkecluster: true,
      view_lkecluster_api_endpoints: true,
      view_lkecluster_kubeconfig: true,
    },
  })),
}));

vi.mock('src/features/IAM/hooks/useLkePermissions', () => ({
  useLkePermissions: queryMocks.useLkePermissions,
}));

const props = {
  clusterId: 1,
  clusterLabel: 'cluster-test',
  handleOpenDrawer: vi.fn(),
  isResettingKubeConfig: false,
  setResetKubeConfigDialogOpen: vi.fn(),
};

describe('KubeConfigDisplay', () => {
  beforeEach(() => {
    queryMocks.useLkePermissions.mockReturnValue({
      data: {
        regenerate_lkecluster: true,
        view_lkecluster_api_endpoints: true,
        view_lkecluster_kubeconfig: true,
      },
    });
  });

  it('should display the endpoint with port 443 if it exists', async () => {
    const endpoints = [
      kubeEndpointFactory.build({
        endpoint: `https://test.linodelke.net:6443`,
      }),
      kubeEndpointFactory.build({
        endpoint: `https://test.linodelke.net:443`,
      }),
    ];

    server.use(
      http.get('*/lke/clusters/*/api-endpoints', () => {
        return HttpResponse.json(makeResourcePage(endpoints));
      })
    );

    const { getByText } = renderWithTheme(<KubeConfigDisplay {...props} />);

    await waitFor(() => {
      expect(getByText('https://test.linodelke.net:443')).toBeVisible();
    });
  });

  it('should display first endpoint if the endpoint with port 443 does not exist', async () => {
    const endpoints = [
      kubeEndpointFactory.build({
        endpoint: `https://test.linodelke.net:6443`,
      }),
      kubeEndpointFactory.build({
        endpoint: `https://test.linodelke.net:123`,
      }),
    ];

    server.use(
      http.get('*/lke/clusters/*/api-endpoints', () => {
        return HttpResponse.json(makeResourcePage(endpoints));
      })
    );

    const { getByText } = renderWithTheme(<KubeConfigDisplay {...props} />);

    await waitFor(() => {
      expect(getByText('https://test.linodelke.net:6443')).toBeVisible();
    });
  });

  it('should display a permission message instead of the endpoint if the user lacks view_lkecluster_api_endpoints permission', async () => {
    queryMocks.useLkePermissions.mockReturnValue({
      data: {
        regenerate_lkecluster: true,
        view_lkecluster_api_endpoints: false,
        view_lkecluster_kubeconfig: true,
      },
    });

    const endpoints = [
      kubeEndpointFactory.build({
        endpoint: `https://test.linodelke.net:443`,
      }),
    ];

    server.use(
      http.get('*/lke/clusters/*/api-endpoints', () => {
        return HttpResponse.json(makeResourcePage(endpoints));
      })
    );

    const { getByText, queryByText } = renderWithTheme(
      <KubeConfigDisplay {...props} />
    );

    await waitFor(() => {
      expect(
        getByText('You do not have permission to view this endpoint.')
      ).toBeVisible();
      expect(
        queryByText('https://test.linodelke.net:443')
      ).not.toBeInTheDocument();
    });
  });

  it('should disable the download, view, and copy token actions if the user lacks view_lkecluster_kubeconfig permission', () => {
    queryMocks.useLkePermissions.mockReturnValue({
      data: {
        regenerate_lkecluster: true,
        view_lkecluster_api_endpoints: true,
        view_lkecluster_kubeconfig: false,
      },
    });

    const { getByLabelText } = renderWithTheme(
      <KubeConfigDisplay {...props} />
    );

    expect(
      getByLabelText(`Download kubeconfig for ${props.clusterLabel}`)
    ).toBeDisabled();
    expect(getByLabelText('View kubeconfig details')).toBeDisabled();
    expect(getByLabelText('Copy kubeconfig token')).toBeDisabled();
  });

  it('should disable the reset action if the user lacks regenerate_lkecluster permission', () => {
    queryMocks.useLkePermissions.mockReturnValue({
      data: {
        regenerate_lkecluster: false,
        view_lkecluster_api_endpoints: true,
        view_lkecluster_kubeconfig: true,
      },
    });

    const { getByLabelText } = renderWithTheme(
      <KubeConfigDisplay {...props} />
    );

    expect(getByLabelText('Reset kubeconfig')).toBeDisabled();
  });

  it('should enable all actions if the user has all permissions', () => {
    const { getByLabelText } = renderWithTheme(
      <KubeConfigDisplay {...props} />
    );

    expect(
      getByLabelText(`Download kubeconfig for ${props.clusterLabel}`)
    ).not.toBeDisabled();
    expect(getByLabelText('View kubeconfig details')).not.toBeDisabled();
    expect(getByLabelText('Copy kubeconfig token')).not.toBeDisabled();
    expect(getByLabelText('Reset kubeconfig')).not.toBeDisabled();
  });
});
