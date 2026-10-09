import { useRegionsQuery, useSpecificTypes } from '@linode/queries';
import { Chip, Stack, Tooltip } from '@linode/ui';
import { Hidden } from '@linode/ui';
import React from 'react';

import { DateTimeDisplay } from 'src/components/DateTimeDisplay';
import { Link } from 'src/components/Link';
import { TableCell } from 'src/components/TableCell';
import { TableRow } from 'src/components/TableRow';
import { getRestrictedResourceText } from 'src/features/Account/utils';
import { useLkePermissions } from 'src/features/IAM/hooks/useLkePermissions';
import {
  useAllKubernetesNodePoolQuery,
  useKubernetesTieredVersionsQuery,
} from 'src/queries/kubernetes';
import { extendTypesQueryResult } from 'src/utilities/extendType';

import {
  getNextVersion,
  getTotalClusterMemoryCPUAndStorage,
} from '../kubeUtils';
import { ClusterActionMenu } from './ClusterActionMenu';
import { ClusterChips } from './ClusterChips';

import type { KubeNodePoolResponse, KubernetesCluster } from '@linode/api-v4';

export interface Props {
  cluster: KubernetesCluster;
  openDeleteDialog: (
    clusterID: number,
    clusterLabel: string,
    clusterNodePools: KubeNodePoolResponse[]
  ) => void;
  openUpgradeDialog: () => void;
}

export const KubernetesClusterRow = (props: Props) => {
  const { cluster, openDeleteDialog, openUpgradeDialog } = props;

  const { data: pools } = useAllKubernetesNodePoolQuery(cluster.id);
  const typesQuery = useSpecificTypes(pools?.map((pool) => pool.type) ?? []);
  const types = extendTypesQueryResult(typesQuery);
  const { data: regions } = useRegionsQuery();

  const region = regions?.find((r) => r.id === cluster.region);

  const { data: versions } = useKubernetesTieredVersionsQuery(
    cluster?.tier ?? 'standard'
  );

  const { data: permissions } = useLkePermissions(
    'lkecluster',
    ['update_lkecluster'],
    cluster.id
  );

  const nextVersion = getNextVersion(cluster.k8s_version, versions ?? []);

  const hasUpgrade = nextVersion !== null;

  const { CPU, RAM } = getTotalClusterMemoryCPUAndStorage(
    pools ?? [],
    types ?? []
  );

  return (
    <TableRow
      data-qa-cluster-cell={cluster.id}
      data-testid={'cluster-row'}
      key={cluster.id}
    >
      <TableCell data-qa-cluster-label>
        <Stack
          alignItems="center"
          direction="row"
          justifyContent="space-between"
          spacing={1}
        >
          <Link to={`/kubernetes/clusters/${cluster.id}/summary`}>
            {cluster.label}
          </Link>
          <ClusterChips cluster={cluster} />
        </Stack>
      </TableCell>
      <Hidden mdDown>
        <TableCell data-qa-cluster-version>
          {cluster.k8s_version}
          {hasUpgrade && (
            <Tooltip
              title={
                !permissions.update_lkecluster
                  ? getRestrictedResourceText({
                      isSingular: true,
                      resourceType: 'LKE Clusters',
                    })
                  : ''
              }
            >
              <Chip
                clickable={permissions.update_lkecluster}
                disabled={!permissions.update_lkecluster}
                label="UPGRADE"
                onClick={openUpgradeDialog}
                size="small"
                sx={{ mx: 2 }}
              />
            </Tooltip>
          )}
        </TableCell>
        <TableCell data-qa-cluster-date>
          <DateTimeDisplay value={cluster.created} />
        </TableCell>
      </Hidden>
      <TableCell data-qa-cluster-region>
        {region?.label ?? cluster.region}
      </TableCell>
      <Hidden smDown>
        <TableCell data-qa-cluster-memory>{`${RAM / 1024} GB`}</TableCell>
        <TableCell data-qa-cluster-cpu>
          {`${CPU} ${CPU === 1 ? 'CPU' : 'CPUs'}`}
        </TableCell>
      </Hidden>
      <TableCell actionCell>
        <ClusterActionMenu
          clusterId={cluster.id}
          clusterLabel={cluster.label}
          openDialog={() =>
            openDeleteDialog(cluster.id, cluster.label, pools ?? [])
          }
        />
      </TableCell>
    </TableRow>
  );
};
