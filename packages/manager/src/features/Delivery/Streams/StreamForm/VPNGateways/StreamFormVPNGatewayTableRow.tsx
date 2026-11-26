import { getAPIErrorOrDefault } from '@akamai/compute-ui-core/api';
import { streamType } from '@linode/api-v4';
import { useUpdateVPNGatewayMutation } from '@linode/queries';
import { Checkbox, FormControlLabel, Toggle } from '@linode/ui';
import { enqueueSnackbar } from 'notistack';
import React, { useState } from 'react';

import { TableCell } from 'src/components/TableCell';
import { TableRow } from 'src/components/TableRow';
import { useACLPLogsFlags } from 'src/features/Delivery/deliveryUtils';
import { DisableLoggingDialog } from 'src/features/Delivery/Streams/StreamForm/Clusters/DisableLoggingDialog';

import type { Stream, StreamType } from '@linode/api-v4';
import type { ExtendedVPNGateway } from 'src/features/Delivery/Streams/StreamForm/types';

interface StreamFormVPNGatewayTableRowProps {
  isSelected: boolean;
  onToggleVPNGateway: (id: number) => void;
  streamType: StreamType;
  vpnGateway: ExtendedVPNGateway;
  vpnStreamsUsingVPNGateway: Stream[];
}

export const StreamFormVPNGatewayTableRow = (
  props: StreamFormVPNGatewayTableRowProps
) => {
  const {
    vpnGateway: { id, label, regionLabel, logs },
    isSelected,
    vpnStreamsUsingVPNGateway,
    onToggleVPNGateway,
    streamType: type,
  } = props;
  const { isVPNGatewayLoggingSwitchEnabled } = useACLPLogsFlags();
  const logsEnabled =
    type === streamType.VPNGW_IPSec ? logs.ipsec_enabled : logs.bgp_enabled;
  const [isDisableLoggingDialogOpen, setIsDisableLoggingDialogOpen] =
    useState(false);

  const { mutateAsync: updateVPNGateway, isPending } =
    useUpdateVPNGatewayMutation(id);

  const changeKubernetesLogsEnabled = (vpngwLogsEnabled: boolean) => {
    updateVPNGateway({
      logs: {
        ...logs,
        ...(type === streamType.VPNGW_IPSec
          ? { ipsec_enabled: vpngwLogsEnabled }
          : {}),
        ...(type === streamType.VPNGW_BGP
          ? { bgp_enabled: vpngwLogsEnabled }
          : {}),
      },
    })
      .then(() =>
        enqueueSnackbar('VPN Gateway logging status updated successfully.', {
          variant: 'success',
        })
      )
      .catch((e) =>
        enqueueSnackbar(
          getAPIErrorOrDefault(
            e,
            'Error updating VPN Gateway logging status.'
          )[0].reason,
          { variant: 'error' }
        )
      );
  };

  const onToggleLogs = () => {
    if (logsEnabled && vpnStreamsUsingVPNGateway.length > 0) {
      setIsDisableLoggingDialogOpen(true);
      return;
    }

    changeKubernetesLogsEnabled(!logsEnabled);
  };

  const onConfirm = () => {
    changeKubernetesLogsEnabled(false);
    setIsDisableLoggingDialogOpen(false);
  };

  const closeDisableLoggingInVPNGatewayDialog = () => {
    setIsDisableLoggingDialogOpen(false);
  };

  return (
    <>
      <TableRow key={id}>
        <TableCell>
          <Checkbox
            aria-label={`Toggle ${label} VPN gateway`}
            checked={isSelected}
            disabled={!logsEnabled}
            onChange={() => onToggleVPNGateway(id)}
          />
        </TableCell>
        <TableCell>{label}</TableCell>
        <TableCell>{regionLabel}</TableCell>
        <TableCell>
          {isVPNGatewayLoggingSwitchEnabled ? (
            <FormControlLabel
              control={
                <Toggle
                  aria-label={`Toggle logging for ${label} VPN gateway`}
                  checked={logsEnabled}
                  disabled={isPending}
                  onChange={onToggleLogs}
                />
              }
              label={logsEnabled ? 'Enabled' : 'Disabled'}
            />
          ) : logsEnabled ? (
            'Enabled'
          ) : (
            'Disabled'
          )}
        </TableCell>
      </TableRow>
      <DisableLoggingDialog
        entity={'VPN Gateway'}
        entityName={label}
        isPending={isPending}
        onClose={closeDisableLoggingInVPNGatewayDialog}
        onConfirm={onConfirm}
        open={isDisableLoggingDialogOpen}
        streamsUsingEntity={vpnStreamsUsingVPNGateway}
      />
    </>
  );
};
