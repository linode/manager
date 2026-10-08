import { getErrorStringOrDefault } from '@akamai/compute-ui-core/api';
import { downloadFile } from '@akamai/compute-ui-core/browser';
import { getKubeConfig } from '@linode/api-v4/lib/kubernetes';
import { Hidden } from '@linode/ui';
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useSnackbar } from 'notistack';
import * as React from 'react';

import { ActionMenu } from 'src/components/ActionMenu/ActionMenu';
import { InlineMenuAction } from 'src/components/InlineMenuAction/InlineMenuAction';
import { reportException } from 'src/exceptionReporting';
import { getRestrictedResourceText } from 'src/features/Account/utils';
import { useLkePermissions } from 'src/features/IAM/hooks/useLkePermissions';

import type { Theme } from '@mui/material/styles';
import type { Action } from 'src/components/ActionMenu/ActionMenu';

interface Props {
  clusterId: number;
  clusterLabel: string;
  openDialog: () => void;
}

export const ClusterActionMenu = (props: Props) => {
  const theme = useTheme<Theme>();
  const { enqueueSnackbar } = useSnackbar();
  const matchesSmDown = useMediaQuery(theme.breakpoints.down('md'));

  const { clusterId, clusterLabel, openDialog } = props;

  const { data: permissions } = useLkePermissions(
    'lkecluster',
    ['view_lkecluster_kubeconfig', 'delete_lkecluster'],
    clusterId
  );

  const actions: Action[] = [
    {
      disabled: !permissions.view_lkecluster_kubeconfig,
      onClick: () => {
        downloadKubeConfig();
      },
      title: 'Download kubeconfig',
      tooltip: !permissions.view_lkecluster_kubeconfig
        ? getRestrictedResourceText({
            action: 'download',
            isSingular: true,
            resourceType: 'LKE Clusters',
          })
        : undefined,
    },
    {
      disabled: !permissions.delete_lkecluster,
      onClick: () => {
        openDialog();
      },
      title: 'Delete',
      tooltip: !permissions.delete_lkecluster
        ? getRestrictedResourceText({
            action: 'delete',
            isSingular: true,
            resourceType: 'LKE Clusters',
          })
        : undefined,
    },
  ];

  const downloadKubeConfig = () => {
    getKubeConfig(clusterId)
      .then((response) => {
        // Convert to utf-8 from base64
        try {
          const decodedFile = window.atob(response.kubeconfig);
          downloadFile(`${clusterLabel}-kubeconfig.yaml`, decodedFile);
        } catch (e) {
          reportException(e, {
            'Encoded response': response.kubeconfig,
          });
          enqueueSnackbar('Error parsing your kubeconfig file', {
            variant: 'error',
          });
          return;
        }
      })
      .catch((errorResponse) => {
        const error = getErrorStringOrDefault(
          errorResponse,
          'Unable to download your kubeconfig'
        );
        enqueueSnackbar(error, { variant: 'error' });
      });
  };

  return (
    <>
      {!matchesSmDown &&
        actions.map((action) => {
          return (
            <InlineMenuAction
              actionText={action.title}
              disabled={action.disabled}
              key={action.title}
              onClick={action.onClick}
              tooltip={action.tooltip}
            />
          );
        })}
      <Hidden mdUp>
        <ActionMenu
          actionsList={actions}
          ariaLabel={`Action menu for Cluster ${props.clusterLabel}`}
        />
      </Hidden>
    </>
  );
};
