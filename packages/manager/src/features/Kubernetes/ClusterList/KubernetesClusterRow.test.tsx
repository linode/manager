import { breakpoints } from '@linode/ui';
import { regionFactory } from '@linode/utilities';
import * as React from 'react';

import { kubernetesClusterFactory } from 'src/factories';
import { makeResourcePage } from 'src/mocks/serverHandlers';
import { http, HttpResponse, server } from 'src/mocks/testServer';
import {
  renderWithTheme,
  resizeScreenSize,
  wrapWithTableBody,
  wrapWithTheme,
} from 'src/utilities/testHelpers';

import { KubernetesClusterRow } from './KubernetesClusterRow';

import type { Props } from './KubernetesClusterRow';

const queryMocks = vi.hoisted(() => ({
  userPermissions: vi.fn(() => ({
    data: {
      update_lkecluster: true,
    },
  })),
}));

vi.mock('src/features/IAM/hooks/usePermissions', () => ({
  usePermissions: queryMocks.userPermissions,
}));

vi.mock('src/queries/kubernetes', async () => {
  const actual = await vi.importActual('src/queries/kubernetes');
  return {
    ...actual,
    useKubernetesTieredVersionsQuery: () => ({
      data: [{ id: '1.21' }, { id: '1.22' }],
    }),
  };
});

const cluster = kubernetesClusterFactory.build({
  k8s_version: '1.21',
  region: 'us-central',
});

const props: Props = {
  cluster,
  openDeleteDialog: vi.fn(),
  openUpgradeDialog: vi.fn(),
};

describe('ClusterRow component', () => {
  afterEach(() => {
    vi.clearAllMocks();
    queryMocks.userPermissions.mockReturnValue({
      data: {
        update_lkecluster: true,
      },
    });
  });

  it('should render', async () => {
    const { getByTestId } = renderWithTheme(
      wrapWithTheme(wrapWithTableBody(<KubernetesClusterRow {...props} />))
    );

    getByTestId('cluster-row');
  });

  it('renders a TableRow with label, and region', async () => {
    server.use(
      http.get('*/regions', () => {
        const regions = regionFactory.buildList(1, {
          id: 'us-central',
          label: 'Fake Region, NC',
        });
        return HttpResponse.json(makeResourcePage(regions));
      })
    );

    const { findByText, getByText } = renderWithTheme(
      wrapWithTableBody(<KubernetesClusterRow {...props} />)
    );

    getByText('cluster-1');
    await findByText('US, Fake Region, NC');
  });

  it('renders HA chip for highly available clusters and hides chip for non-ha clusters', async () => {
    const { getByTestId, queryByTestId, rerender } = renderWithTheme(
      wrapWithTableBody(
        <KubernetesClusterRow
          {...props}
          cluster={kubernetesClusterFactory.build({
            control_plane: { high_availability: true },
          })}
        />
      )
    );

    getByTestId('ha-chip');

    rerender(
      wrapWithTableBody(
        <KubernetesClusterRow
          {...props}
          cluster={kubernetesClusterFactory.build({
            control_plane: { high_availability: false },
          })}
        />
      )
    );
    expect(queryByTestId('ha-chip')).toBeNull();
  });

  it('enables the UPGRADE chip when update_lkecluster is granted and an upgrade is available', async () => {
    resizeScreenSize(breakpoints.values.lg);
    queryMocks.userPermissions.mockReturnValue({
      data: { update_lkecluster: true },
    });

    const { findByText } = renderWithTheme(
      wrapWithTableBody(
        <KubernetesClusterRow {...props} cluster={{ ...cluster, id: 1 }} />
      )
    );

    const upgradeChip = await findByText('UPGRADE');
    expect(upgradeChip.closest('.MuiChip-root')).not.toHaveClass(
      'Mui-disabled'
    );
  });

  it('disables the UPGRADE chip when update_lkecluster is denied for that cluster', async () => {
    resizeScreenSize(breakpoints.values.lg);
    queryMocks.userPermissions.mockReturnValue({
      data: { update_lkecluster: false },
    });

    const { findByText } = renderWithTheme(
      wrapWithTableBody(
        <KubernetesClusterRow {...props} cluster={{ ...cluster, id: 2 }} />
      )
    );

    const upgradeChip = await findByText('UPGRADE');
    expect(upgradeChip.closest('.MuiChip-root')).toHaveClass('Mui-disabled');
  });
});
