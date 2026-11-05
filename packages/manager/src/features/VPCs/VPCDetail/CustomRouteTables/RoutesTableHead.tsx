import {
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@akamai/cds-components/react';
import React from 'react';

import {
  getRoutesTableCellStyle,
  useRoutesTableColumns,
} from './useRoutesTableColumns';

import type { Order } from 'src/hooks/useOrderV2';

interface Props {
  handleOrderChange: (key: string, order: Order) => void;
  order: Order;
  orderBy: string;
}

export const RoutesTableHead = ({
  handleOrderChange,
  order,
  orderBy,
}: Props) => {
  const { columnWidths, showDestination, showNexthop, showNexthopType } =
    useRoutesTableColumns();

  return (
    <TableHead>
      <TableRow
        headerbackground="var(--token-component-table-header-nested-background)"
        headerborder
      >
        <TableHeaderCell
          onSort={() =>
            handleOrderChange(
              'label',
              orderBy === 'label' && order === 'asc' ? 'desc' : 'asc'
            )
          }
          sortable
          sorted={orderBy === 'label' ? order : undefined}
          style={getRoutesTableCellStyle(columnWidths.label)}
        >
          Label
        </TableHeaderCell>
        {showDestination && (
          <TableHeaderCell
            style={getRoutesTableCellStyle(columnWidths.destination)}
          >
            Destination
          </TableHeaderCell>
        )}
        {showNexthopType && (
          <TableHeaderCell
            style={getRoutesTableCellStyle(columnWidths.nexthopType)}
          >
            Nexthop Type
          </TableHeaderCell>
        )}
        {showNexthop && (
          <TableHeaderCell
            style={getRoutesTableCellStyle(columnWidths.nexthop)}
          >
            Nexthop
          </TableHeaderCell>
        )}
        <TableHeaderCell
          style={getRoutesTableCellStyle(columnWidths.actions)}
        />
      </TableRow>
    </TableHead>
  );
};
