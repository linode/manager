import {
  Button,
  FormField,
  FormLabel,
  Icon,
  SearchField,
  Select,
  Switch,
  Table,
  TableBody,
} from '@akamai/cds-components/react';
import { Spacing } from '@akamai/cds-tokens';
import { useGetRoutesQuery, useVPCQuery } from '@linode/queries';
import * as React from 'react';

import { RoutesTableBody } from './RoutesTableBody';
import { RoutesTableHead } from './RoutesTableHead';

interface Props {
  vpcId: number;
}

export const RoutesTable = ({ vpcId }: Props) => {
  const {
    data: vpc,
    error: vpcError,
    isLoading: isVPCLoading,
  } = useVPCQuery(vpcId);

  // Each VPC currently has exactly one route table.
  const routeTableId = vpc?.route_tables?.[0]?.id;

  const {
    data: routes,
    error: routesError,
    isLoading: isRoutesLoading,
  } = useGetRoutesQuery(routeTableId ?? -1);

  const handleOrderChange = () => {
    // Handle order change for table columns
  };

  return (
    <div data-testid={`table-panel-${vpcId}`}>
      <div
        style={{
          justifyContent: 'space-between',
          marginBottom: Spacing.S20,
          display: 'flex',
          flexDirection: 'row',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            gap: Spacing.S16,
            alignItems: 'end',
          }}
        >
          <FormField labelPosition="top" style={{ padding: 0 }}>
            <FormLabel
              htmlFor="filter-routes"
              slot="label"
              style={{
                position: 'absolute',
                width: '1px',
                height: '1px',
                margin: '-1px',
                border: 0,
                padding: 0,
                whiteSpace: 'nowrap',
                clipPath: 'inset(100%)',
                clip: 'rect(0 0 0 0)',
                overflow: 'hidden',
              }}
            >
              Search Routes
            </FormLabel>
            {/* TODO: Replace with DebouncedSearchField from IAM */}
            <SearchField
              id="filter-routes"
              onChange={() => {}}
              placeholder="Filter routes by label, destination or nexthop type"
              style={{ width: 398 }}
            />
          </FormField>
          <Select
            autocomplete
            clearable
            items={[]}
            onChange={() => {
              // Handle filter change
            }}
            placeholder="All"
            style={{ width: 160 }}
          />
          <Switch
            onChange={() => {
              // Handle switch change
            }}
          >
            Hide platform routes
          </Switch>
        </div>
        <Button
          onClick={() => {
            // Handle add route click
          }}
          variant="primary"
        >
          <Icon icon="add" size="s" />
          Add route
        </Button>
      </div>
      <Table aria-label="VPC Routing Table">
        <RoutesTableHead handleOrderChange={handleOrderChange} />
        <TableBody>
          <RoutesTableBody
            error={vpcError ?? routesError}
            loading={isVPCLoading || isRoutesLoading}
            routes={routes?.data ?? []}
          />
        </TableBody>
      </Table>
    </div>
  );
};
