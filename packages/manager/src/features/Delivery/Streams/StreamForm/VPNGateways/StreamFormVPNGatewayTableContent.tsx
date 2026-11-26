import { Checkbox } from '@linode/ui';
import React from 'react';
import type { ControllerRenderProps } from 'react-hook-form';

import { TableBody } from 'src/components/TableBody';
import { TableCell } from 'src/components/TableCell';
import { TableHead } from 'src/components/TableHead';
import { TableRow } from 'src/components/TableRow';
import { TableRowEmpty } from 'src/components/TableRowEmpty/TableRowEmpty';
import { TableSortCell } from 'src/components/TableSortCell';
import { StreamFormVPNGatewayTableRow } from 'src/features/Delivery/Streams/StreamForm/VPNGateways/StreamFormVPNGatewayTableRow';

import type { Stream, StreamType } from '@linode/api-v4';
import type {
  ExtendedVPNGateway,
  StreamAndDestinationFormType,
} from 'src/features/Delivery/Streams/StreamForm/types';

export type OrderByKeys = 'label' | 'region';

interface StreamFormVPNGatewayTableContentProps {
  field: ControllerRenderProps<
    StreamAndDestinationFormType,
    'stream.details.vpn_gateway_ids'
  >;
  idsWithLogsEnabled?: number[];
  onOrderChange: (key: OrderByKeys) => void;
  order: 'asc' | 'desc';
  orderBy: OrderByKeys;
  streamsByVPNGatewayId: Map<number, Stream[]>;
  streamType: StreamType;
  vpnGateways: ExtendedVPNGateway[] | undefined;
}

export const StreamFormVPNGatewayTableContent = ({
  field,
  vpnGateways,
  order,
  orderBy,
  onOrderChange,
  idsWithLogsEnabled,
  streamsByVPNGatewayId,
  streamType,
}: StreamFormVPNGatewayTableContentProps) => {
  const selectedIds = field.value || [];

  const isAllSelected =
    selectedIds.length > 0 && selectedIds.length === idsWithLogsEnabled?.length;
  const isIndeterminate = selectedIds.length > 0 && !isAllSelected;

  const toggleAllVPNGateways = () => {
    field.onChange(isAllSelected ? [] : idsWithLogsEnabled);
    field.onBlur();
  };

  const toggleVPGateway = (toggledId: number) => {
    const updatedVPNGatewaysIds = selectedIds.includes(toggledId)
      ? selectedIds.filter((selectedId) => selectedId !== toggledId)
      : [...selectedIds, toggledId];

    field.onChange(updatedVPNGatewaysIds);
    field.onBlur();
  };

  return (
    <>
      <TableHead>
        <TableRow>
          <TableCell sx={{ width: '5%' }}>
            {!!vpnGateways && (
              <Checkbox
                aria-label="Toggle all VPN gateways"
                checked={isAllSelected}
                disabled={!idsWithLogsEnabled?.length}
                indeterminate={isIndeterminate}
                onChange={toggleAllVPNGateways}
                sx={{ m: 0 }}
              />
            )}
          </TableCell>
          <TableSortCell
            active={orderBy === 'label'}
            direction={order}
            handleClick={() => onOrderChange('label')}
            label="label"
            sx={{ width: '35%' }}
          >
            VPN Gateway
          </TableSortCell>
          <TableSortCell
            active={orderBy === 'region'}
            direction={order}
            handleClick={() => onOrderChange('region')}
            label="region"
            sx={{ width: '35%' }}
          >
            Region
          </TableSortCell>
          <TableCell sx={{ width: '25%' }}>Logging Status</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {vpnGateways?.length ? (
          vpnGateways.map((vpnGateway) => (
            <StreamFormVPNGatewayTableRow
              isSelected={selectedIds.includes(vpnGateway.id)}
              key={vpnGateway.id}
              onToggleVPNGateway={toggleVPGateway}
              streamType={streamType}
              vpnGateway={vpnGateway}
              vpnStreamsUsingVPNGateway={
                streamsByVPNGatewayId.get(vpnGateway.id) ?? []
              }
            />
          ))
        ) : (
          <TableRowEmpty colSpan={4} message="No items to display." />
        )}
      </TableBody>
    </>
  );
};
