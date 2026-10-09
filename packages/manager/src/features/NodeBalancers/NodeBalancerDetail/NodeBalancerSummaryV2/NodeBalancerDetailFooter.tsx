import { getAPIErrorOrDefault } from '@akamai/compute-ui-core/api';
import { useNodebalancerUpdateMutation } from '@linode/queries';
import { useSnackbar } from 'notistack';
import React from 'react';

import { TagCell } from 'src/components/TagCell/TagCell';
import { usePermissions } from 'src/features/IAM/hooks/usePermissions';

import type { NodeBalancer } from '@linode/api-v4';

interface Props {
  nodebalancer: NodeBalancer;
}

export const NodeBalancerDetailFooter = ({ nodebalancer }: Props) => {
  const { enqueueSnackbar } = useSnackbar();
  const { mutateAsync: updateNodeBalancer } = useNodebalancerUpdateMutation(
    nodebalancer.id
  );
  const { data: permissions } = usePermissions(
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
      disabled={!permissions?.update_nodebalancer}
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
