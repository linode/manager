import {
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@akamai/cds-components/react';
import React from 'react';

type SortOrder = 'asc' | 'desc';

type OrderByKeys = 'label';

interface Props {
  handleOrderChange: (key: string, order?: SortOrder | undefined) => void;
  order?: SortOrder;
  orderBy?: OrderByKeys;
}

export const RoutesTableHead = ({
  handleOrderChange,
  order,
  orderBy,
}: Props) => {
  return (
    <TableHead>
      <TableRow
        headerbackground="var(--token-component-table-header-nested-background)"
        headerborder
      >
        <TableHeaderCell
          onSort={() =>
            handleOrderChange('label', order === 'asc' ? 'desc' : 'asc')
          }
          sortable
          sorted={orderBy === 'label' ? order : undefined}
        >
          Label
        </TableHeaderCell>
        <TableHeaderCell>Destination</TableHeaderCell>
        <TableHeaderCell>Nexthop Type</TableHeaderCell>
        <TableHeaderCell>Nexthop</TableHeaderCell>

        <TableHeaderCell />
      </TableRow>
    </TableHead>
  );
};
