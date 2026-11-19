import { getErrorStringOrDefault } from '@akamai/compute-ui-core/api';
import {
  ActionsPanel,
  Box,
  Hidden,
  Stack,
  StyledActionButton,
  Typography,
} from '@linode/ui';
import { useSnackbar } from 'notistack';
import * as React from 'react';

import ExternalLinkIcon from 'src/assets/icons/external-link.svg';
import { ActionMenu } from 'src/components/ActionMenu/ActionMenu';
import { ConfirmationDialog } from 'src/components/ConfirmationDialog/ConfirmationDialog';
import { EntityDetail } from 'src/components/EntityDetail/EntityDetail';
import { EntityHeader } from 'src/components/EntityHeader/EntityHeader';
import { useLkePermissions } from 'src/features/IAM/hooks/useLkePermissions';
import { KubeClusterSpecs } from 'src/features/Kubernetes/KubernetesClusterDetail/KubeClusterSpecs';
import { useIsLkeEnterpriseEnabled } from 'src/features/Kubernetes/kubeUtils';
import {
  useKubernetesControlPlaneACLQuery,
  useKubernetesDashboardQuery,
  useResetKubeConfigMutation,
} from 'src/queries/kubernetes';

import { ClusterChips } from '../ClusterList/ClusterChips';
import { DeleteKubernetesClusterDialog } from './DeleteKubernetesClusterDialog';
import { KubeConfigDisplay } from './KubeConfigDisplay';
import { KubeConfigDrawer } from './KubeConfigDrawer';
import { KubeControlPlaneACLDrawer } from './KubeControlPaneACLDrawer';
import { KubeEntityDetailFooter } from './KubeEntityDetailFooter';

import type { KubernetesCluster } from '@linode/api-v4/lib/kubernetes';

interface Props {
  cluster: KubernetesCluster;
}

export const KubeSummaryPanel = React.memo((props: Props) => {
  const { cluster } = props;

  const { enqueueSnackbar } = useSnackbar();

  const [drawerOpen, setDrawerOpen] = React.useState<boolean>(false);
  const [isControlPlaneACLDrawerOpen, setControlPlaneACLDrawerOpen] =
    React.useState<boolean>(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);

  // Access to the Kubernetes Dashboard is not supported for LKE-E clusters.
  const { data: dashboard, error: dashboardError } =
    useKubernetesDashboardQuery(cluster.id, cluster.tier !== 'enterprise');

  const {
    error: resetKubeConfigError,
    isPending: isResettingKubeConfig,
    mutateAsync: resetKubeConfig,
  } = useResetKubeConfigMutation();

  const { data: permissions } = useLkePermissions(
    'lkecluster',
    [
      'update_lkecluster',
      'delete_lkecluster',
      'recycle_lkecluster',
      'view_lkecluster',
    ],
    cluster.id
  );

  const {
    data: aclData,
    error: isErrorKubernetesACL,
    isLoading: isLoadingKubernetesACL,
  } = useKubernetesControlPlaneACLQuery(cluster.id);

  const { isLkeEnterpriseLAFeatureEnabled } = useIsLkeEnterpriseEnabled();

  const [resetKubeConfigDialogOpen, setResetKubeConfigDialogOpen] =
    React.useState(false);

  const handleResetKubeConfig = () => {
    return resetKubeConfig({ id: cluster.id }).then(() => {
      setResetKubeConfigDialogOpen(false);
      enqueueSnackbar('Successfully reset Kubeconfig', {
        variant: 'success',
      });
    });
  };

  const handleOpenDrawer = () => {
    setDrawerOpen(true);
  };

  return (
    <Box>
      <EntityDetail
        body={
          <Stack
            direction="row"
            flexWrap="wrap"
            gap={2}
            position="relative"
            sx={(theme) => ({
              padding: theme.spacingFunction(16),
              [theme.breakpoints.down('sm')]: {
                padding: theme.spacingFunction(8),
              },
            })}
          >
            <KubeClusterSpecs cluster={cluster} />
            <KubeConfigDisplay
              clusterId={cluster.id}
              clusterLabel={cluster.label}
              handleOpenDrawer={handleOpenDrawer}
              isResettingKubeConfig={isResettingKubeConfig}
              setResetKubeConfigDialogOpen={setResetKubeConfigDialogOpen}
            />
            <ClusterChips
              cluster={cluster}
              sx={(theme) => ({
                position: 'absolute',
                right: theme.spacingFunction(24),
                [theme.breakpoints.down('sm')]: {
                  '& .MuiChip-root': {
                    marginRight: 0,
                  },
                  flexDirection: 'column',
                },
              })}
            />
          </Stack>
        }
        footer={
          <KubeEntityDetailFooter
            aclData={aclData}
            clusterCreated={cluster.created}
            clusterId={cluster.id}
            clusterLabel={cluster.label}
            clusterTags={cluster.tags}
            clusterUpdated={cluster.updated}
            isLoadingKubernetesACL={isLoadingKubernetesACL}
            setControlPlaneACLDrawerOpen={setControlPlaneACLDrawerOpen}
            vpcId={cluster.vpc_id}
          />
        }
        header={
          <EntityHeader>
            <Box
              sx={(theme) => ({
                paddingBottom: theme.spacingFunction(),
                paddingLeft: theme.spacingFunction(24),
                paddingRight: theme.spacingFunction(8),
                paddingTop: theme.spacingFunction(),
                [theme.breakpoints.down('sm')]: {
                  paddingLeft: theme.spacingFunction(16),
                },
              })}
            >
              <Typography variant="h2">Summary</Typography>
            </Box>
            <Box>
              <Hidden smUp>
                <ActionMenu
                  actionsList={[
                    {
                      disabled:
                        Boolean(dashboardError) ||
                        !dashboard ||
                        !dashboard.url ||
                        !permissions?.view_lkecluster,
                      onClick: () => window.open(dashboard?.url, '_blank'),
                      title: 'Kubernetes Dashboard',
                    },
                    {
                      disabled: !permissions?.delete_lkecluster,
                      onClick: () => setIsDeleteDialogOpen(true),
                      title: 'Delete Cluster',
                      tooltip: !permissions?.delete_lkecluster
                        ? "You don't have permissions to delete this cluster. Please contact your account administrator to request the necessary permissions."
                        : undefined,
                    },
                  ]}
                  ariaLabel={`Action menu for Kubernetes Cluster ${cluster.label}`}
                />
              </Hidden>
              <Hidden smDown>
                {isLkeEnterpriseLAFeatureEnabled &&
                cluster.tier === 'enterprise' ? undefined : (
                  <StyledActionButton
                    disabled={
                      Boolean(dashboardError) ||
                      !dashboard ||
                      !dashboard.url ||
                      !permissions?.view_lkecluster
                    }
                    endIcon={<ExternalLinkIcon sx={{ height: '14px' }} />}
                    onClick={() => window.open(dashboard?.url, '_blank')}
                  >
                    Kubernetes Dashboard
                  </StyledActionButton>
                )}
                <StyledActionButton
                  disabled={!permissions?.delete_lkecluster}
                  onClick={() => setIsDeleteDialogOpen(true)}
                  tooltipText={
                    !permissions?.delete_lkecluster
                      ? "You don't have permissions to delete this cluster."
                      : undefined
                  }
                >
                  Delete Cluster
                </StyledActionButton>
              </Hidden>
            </Box>
          </EntityHeader>
        }
      />

      <KubeConfigDrawer
        closeDrawer={() => setDrawerOpen(false)}
        clusterId={cluster.id}
        clusterLabel={cluster.label}
        open={drawerOpen}
      />
      <KubeControlPlaneACLDrawer
        aclData={aclData}
        closeDrawer={() => setControlPlaneACLDrawerOpen(false)}
        clusterId={cluster.id}
        clusterLabel={cluster.label}
        clusterMigrated={!isErrorKubernetesACL}
        clusterTier={cluster.tier ?? 'standard'} // TODO LKE: remove fallback once LKE-E is in GA and tier is required
        open={isControlPlaneACLDrawerOpen}
      />
      <DeleteKubernetesClusterDialog
        clusterId={cluster.id}
        clusterLabel={cluster.label}
        onClose={() => setIsDeleteDialogOpen(false)}
        open={isDeleteDialogOpen}
      />
      <ConfirmationDialog
        actions={
          <ActionsPanel
            primaryButtonProps={{
              label: 'Reset Kubeconfig',
              loading: isResettingKubeConfig,
              onClick: () => handleResetKubeConfig(),
            }}
            secondaryButtonProps={{
              label: 'Cancel',
              onClick: () => setResetKubeConfigDialogOpen(false),
            }}
          />
        }
        error={
          resetKubeConfigError && resetKubeConfigError.length > 0
            ? getErrorStringOrDefault(
                resetKubeConfigError,
                'Unable to reset Kubeconfig'
              )
            : undefined
        }
        onClose={() => setResetKubeConfigDialogOpen(false)}
        open={resetKubeConfigDialogOpen}
        title="Reset Cluster Kubeconfig?"
      >
        This will delete and regenerate the cluster&rsquo;s Kubeconfig file. You
        will no longer be able to access this cluster via your previous
        Kubeconfig file. This action cannot be undone.
      </ConfirmationDialog>
    </Box>
  );
});
