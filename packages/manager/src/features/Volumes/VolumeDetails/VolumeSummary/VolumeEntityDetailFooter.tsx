import { getAPIErrorOrDefault } from '@akamai/compute-ui-core/api';
import { useVolumeUpdateMutation } from '@linode/queries';
import { useSnackbar } from 'notistack';
import React from 'react';

import { TagCell } from 'src/components/TagCell/TagCell';
import { useVolumePermissions } from 'src/features/Volumes/permissions/useVolumePermissions';

import type { Volume } from '@linode/api-v4';

interface Props {
  volume: Volume;
}

export const VolumeEntityDetailFooter = ({ volume }: Props) => {
  const { enqueueSnackbar } = useSnackbar();
  const { mutateAsync: updateVolume } = useVolumeUpdateMutation(volume.id);
  const { data: permissions, isLoading: isPermissionsLoading } =
    useVolumePermissions('volume', ['update_volume'], volume.id);

  const updateTags = React.useCallback(
    async (tags: string[]) => {
      return updateVolume({ tags }).catch((e) =>
        enqueueSnackbar(
          getAPIErrorOrDefault(e, 'Error updating tags')[0].reason,
          {
            variant: 'error',
          }
        )
      );
    },
    [updateVolume, enqueueSnackbar]
  );

  return (
    <TagCell
      disabled={isPermissionsLoading || !permissions.update_volume}
      entity="Volume"
      sx={{
        width: '100%',
      }}
      tags={volume.tags}
      updateTags={updateTags}
      view="inline"
    />
  );
};
