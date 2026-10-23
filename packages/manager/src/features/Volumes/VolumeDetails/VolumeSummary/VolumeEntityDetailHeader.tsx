import { Box } from '@linode/ui';
import { Typography } from '@linode/ui';
import React from 'react';

import { EntityHeader } from 'src/components/EntityHeader/EntityHeader';

import { VolumeActionMenu } from '../../VolumesTable/VolumeActionMenu';

import type { ActionHandlers } from '../../VolumesTable/VolumeActionMenu';
import type { Volume } from '@linode/api-v4';

interface Props {
  handlers: ActionHandlers;
  volume: Volume;
}

export const VolumeEntityDetailHeader = ({ volume, handlers }: Props) => {
  return (
    <EntityHeader>
      <Box
        sx={(theme) => ({
          display: 'flex',
          alignItems: 'center',
          padding: `${theme.spacingFunction(6)} 0 ${theme.spacingFunction(6)} ${theme.spacingFunction(16)}`,
        })}
      >
        <Typography sx={(theme) => ({ font: theme.font.bold })}>
          Summary
        </Typography>
      </Box>

      <div style={{ paddingRight: 'var(--token-global-spacing-s16)' }}>
        <VolumeActionMenu
          handlers={handlers}
          isVolumeDetails={true}
          isVolumesLanding={true} // We need Attach action here
          volume={volume}
        />
      </div>
    </EntityHeader>
  );
};
