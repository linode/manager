import { ActionsPanel, Typography } from '@linode/ui';
import React from 'react';

import { ConfirmationDialog } from 'src/components/ConfirmationDialog/ConfirmationDialog';

import type { Stream } from '@linode/api-v4';

interface DisableLoggingDialogProps {
  entity: 'cluster' | 'VPN Gateway';
  entityName: string;
  isPending: boolean;
  onClose: () => void;
  onConfirm: () => void;
  open: boolean;
  streamsUsingEntity: Stream[];
}

export const DisableLoggingDialog = React.memo(
  (props: DisableLoggingDialogProps) => {
    const {
      entity,
      entityName,
      isPending,
      onClose,
      onConfirm,
      open,
      streamsUsingEntity,
    } = props;

    const affectedStreamLabels = streamsUsingEntity.map(({ label }) => label);

    return (
      <ConfirmationDialog
        actions={
          <ActionsPanel
            primaryButtonProps={{
              label: 'Disable anyway',
              loading: isPending,
              onClick: onConfirm,
            }}
            secondaryButtonProps={{
              label: 'Cancel',
              onClick: onClose,
            }}
          />
        }
        onClose={onClose}
        open={open}
        title={`Disable logging for ${entity}?`}
      >
        <Typography>
          Disabling logging for <b>{entityName}</b> will interrupt other active
          streams that rely on it and may impact provisioning. The following
          streams will be affected: <b>{affectedStreamLabels.join(', ')}</b>.
        </Typography>
      </ConfirmationDialog>
    );
  }
);
