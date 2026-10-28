import { getAPIErrorOrDefault } from '@akamai/compute-ui-core/api';
import { useNodebalancerUpdateMutation } from '@linode/queries';
import { useSnackbar } from 'notistack';
import React from 'react';

import { TagCell } from 'src/components/TagCell/TagCell';
import { useNodeBalancerPermissions } from 'src/features/NodeBalancers/permissions/useNodeBalancerPermissions';

import type { NodeBalancer } from '@linode/api-v4';

interface Props {
  nodebalancer: NodeBalancer;
}

export const NodeBalancerDetailFooter = ({ nodebalancer }: Props) => {
  const { enqueueSnackbar } = useSnackbar();
  const { mutateAsync: updateNodeBalancer } = useNodebalancerUpdateMutation(
    nodebalancer.id
  );
  const { data: permissions, isLoading: isPermissionsLoading } =
    useNodeBalancerPermissions(
      'nodebalancer',
      ['update_nodebalancer'],
      nodebalancer.id
    );

  const updateTags = React.useCallback(
    async (tags: string[]) => {
      return updateNodeBalancer({ tags }).catch((e) =>
        enqueueSnackbar(
          getAPIErrorOrDefault(e, 'Error updating tags')[0].reason,
          {
            variant: 'error',
          }
        )
      );
    },
    [updateNodeBalancer, enqueueSnackbar]
  );

  return (
    <TagCell
      disabled={isPermissionsLoading || !permissions?.update_nodebalancer}
      entity="NodeBalancer"
      sx={{
        width: '100%',
      }}
      tags={nodebalancer.tags}
      updateTags={updateTags}
      view="inline"
    />
  );
};
