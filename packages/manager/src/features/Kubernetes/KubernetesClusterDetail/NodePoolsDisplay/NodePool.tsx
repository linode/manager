import { pluralize } from '@akamai/compute-ui-core/formatting';
import { Accordion, Box, Divider, Hidden, Stack, Typography } from '@linode/ui';
import React from 'react';

import { ActionMenu } from 'src/components/ActionMenu/ActionMenu';
import { useLkePermissions } from 'src/features/IAM/hooks/useLkePermissions';
import { usePermissions } from 'src/features/IAM/hooks/usePermissions';

import { useIsLkeEnterpriseEnabled } from '../../kubeUtils';
import { NodePoolFooter } from './NodePoolFooter';
import { NodeTable } from './NodeTable';
import { useNodePoolDisplayLabel } from './utils';

import type { StatusFilter } from './NodePoolsDisplay';
import type {
  AutoscaleSettings,
  EncryptionStatus,
  KubeNodePoolResponse,
  KubernetesTier,
  PoolNodeResponse,
} from '@linode/api-v4';

interface Props {
  accordionExpanded: boolean;
  autoscaler: AutoscaleSettings;
  clusterCreated: string;
  clusterId: number;
  clusterTier: KubernetesTier;
  count: number;
  encryptionStatus: EncryptionStatus;
  handleAccordionClick: () => void;
  handleClickAutoscale: (poolId: number) => void;
  handleClickConfigureNodePool: (poolId: number) => void;
  handleClickLabelsAndTaints: (poolId: number) => void;
  handleClickResize: (poolId: number) => void;
  isOnlyNodePool: boolean;
  label: string;
  nodes: PoolNodeResponse[];
  openDeletePoolDialog: (poolId: number) => void;
  openRecycleAllNodesDialog: (poolId: number) => void;
  openRecycleNodeDialog: (nodeID: string, linodeLabel: string) => void;
  poolFirewallId: KubeNodePoolResponse['firewall_id'];
  poolId: number;
  poolVersion: KubeNodePoolResponse['k8s_version'];
  statusFilter: StatusFilter;
  tags: string[];
  type: string;
}

export const NodePool = (props: Props) => {
  const {
    accordionExpanded,
    autoscaler,
    clusterCreated,
    clusterId,
    clusterTier,
    count,
    encryptionStatus,
    handleAccordionClick,
    handleClickAutoscale,
    handleClickConfigureNodePool,
    handleClickLabelsAndTaints,
    handleClickResize,
    isOnlyNodePool,
    nodes,
    openDeletePoolDialog,
    openRecycleAllNodesDialog,
    openRecycleNodeDialog,
    poolId,
    poolFirewallId,
    poolVersion,
    statusFilter,
    tags,
    label,
    type,
  } = props;

  const { isLkeEnterprisePostLAFeatureEnabled } = useIsLkeEnterpriseEnabled();
  const nodePoolLabel = useNodePoolDisplayLabel({ label, type });

  const { data: accountPermissions } = usePermissions('account', [
    'is_account_admin',
  ]);

  const { data: permissions } = useLkePermissions(
    'lkecluster',
    ['update_lkecluster', 'delete_lkecluster', 'recycle_lkecluster'],
    clusterId
  );

  return (
    <Accordion
      data-qa-node-pool-id={poolId}
      data-qa-node-pool-section
      detailProps={{ sx: { paddingBottom: 1 } }}
      expanded={accordionExpanded}
      heading={
        <Box
          alignItems="center"
          display="flex"
          justifyContent="space-between"
          pr={1}
        >
          <Stack
            alignItems="center"
            direction="row"
            divider={<Divider flexItem orientation="vertical" />}
            spacing={{ sm: 1.5, xs: 1 }}
          >
            <Typography variant="h3">{nodePoolLabel}</Typography>
            <Typography variant="h3">
              {pluralize('Node', 'Nodes', count)}
            </Typography>
          </Stack>
          <Stack alignItems="center" direction="row" spacing={1}>
            {autoscaler.enabled && (
              <Typography mx={1}>
                <Hidden smDown>Autoscaling </Hidden>(Min {autoscaler.min} / Max{' '}
                {autoscaler.max})
              </Typography>
            )}
            <ActionMenu
              actionsList={[
                // Right now, only LKE enterprise users can configure their cluster... (ECE-353)
                ...(clusterTier === 'enterprise' &&
                isLkeEnterprisePostLAFeatureEnabled
                  ? [
                      {
                        disabled: !permissions?.update_lkecluster,
                        onClick: () => handleClickConfigureNodePool(poolId),
                        title: 'Configure Pool',
                        tooltip: !permissions?.update_lkecluster
                          ? 'You do not have permission to configure this node pool.'
                          : undefined,
                      },
                    ]
                  : []),
                {
                  disabled: !permissions?.update_lkecluster,
                  onClick: () => handleClickLabelsAndTaints(poolId),
                  title: 'Labels and Taints',
                  tooltip: !permissions?.update_lkecluster
                    ? 'You do not have permission to update this node pool.'
                    : undefined,
                },
                {
                  disabled: !permissions?.update_lkecluster,
                  onClick: () => handleClickAutoscale(poolId),
                  title: 'Autoscale Pool',
                  tooltip: !permissions?.update_lkecluster
                    ? 'You do not have permission to autoscale this node pool.'
                    : undefined,
                },
                {
                  disabled: !permissions?.update_lkecluster,
                  onClick: () => handleClickResize(poolId),
                  title: 'Resize Pool',
                  tooltip: !permissions?.update_lkecluster
                    ? 'You do not have permission to resize this node pool.'
                    : undefined,
                },
                {
                  disabled: !permissions?.recycle_lkecluster,
                  onClick: () => openRecycleAllNodesDialog(poolId),
                  title: 'Recycle Pool Nodes',
                  tooltip: !permissions?.recycle_lkecluster
                    ? 'You do not have permission to recycle this node pool.'
                    : undefined,
                },
                {
                  disabled: !permissions?.delete_lkecluster || isOnlyNodePool,
                  onClick: () => openDeletePoolDialog(poolId),
                  title: 'Delete Pool',
                  tooltip: !permissions?.delete_lkecluster
                    ? 'You do not have permission to delete this node pool.'
                    : isOnlyNodePool
                      ? 'Clusters must contain at least one node pool.'
                      : undefined,
                },
              ]}
              ariaLabel={`Action menu for Node Pool ${poolId}`}
              stopClickPropagation
            />
          </Stack>
        </Box>
      }
      onChange={handleAccordionClick}
      // Improve performance by unmounting large content from the DOM when collapsed
      slotProps={{ transition: { unmountOnExit: nodes.length > 25 } }}
      summaryProps={{
        slotProps: {
          content: {
            sx: (theme) => ({
              marginY: `${theme.spacingFunction(4)} !important`,
            }),
          },
        },
      }}
    >
      <NodeTable
        clusterCreated={clusterCreated}
        clusterTier={clusterTier}
        isLkeClusterRestricted={!permissions?.recycle_lkecluster}
        nodePoolType={type}
        nodes={nodes}
        openRecycleNodeDialog={openRecycleNodeDialog}
        statusFilter={statusFilter}
      />
      <NodePoolFooter
        clusterId={clusterId}
        clusterTier={clusterTier}
        encryptionStatus={encryptionStatus}
        isLkeClusterRestricted={!accountPermissions?.is_account_admin}
        poolFirewallId={poolFirewallId}
        poolId={poolId}
        poolVersion={poolVersion}
        tags={tags}
      />
    </Accordion>
  );
};
