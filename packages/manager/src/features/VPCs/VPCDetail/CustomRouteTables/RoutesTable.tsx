import {
  Button,
  FormField,
  FormLabel,
  Icon,
  Pagination,
  Select,
  Switch,
  Table,
  TableBody,
} from '@akamai/cds-components/react';
import { Spacing } from '@akamai/cds-tokens';
import { useGetRoutesQuery, useVPCQuery } from '@linode/queries';
import * as React from 'react';

import { Box } from 'src/features/VPCs/components/Box/Box';
import { DebouncedSearchField } from 'src/features/VPCs/components/DebouncedSearchField/DebouncedSearchField';
import globalStyles from 'src/features/VPCs/components/global.module.css';
import { VPC_ROUTING_TABLE_ROUTE } from 'src/features/VPCs/constants';
import { useBreakpoint } from 'src/features/VPCs/hooks/useBreakpoint';
import { useOrderV2 } from 'src/hooks/useOrderV2';
import { usePaginationV2 } from 'src/hooks/usePaginationV2';

import { DeleteRouteConfirmationDialog } from './DeleteRouteConfirmationDialog';
import { RouteDrawer } from './RouteDrawer/RouteDrawer';
import { RoutesTableBody } from './RoutesTableBody';
import { RoutesTableHead } from './RoutesTableHead';
import { getFormattedNextHopType } from './utilities';

import type { EditableRoute } from './utilities';
import type { Filter, NexthopType } from '@linode/api-v4';

const ALL_NEXTHOP_TYPES = 'all';

const NEXTHOP_TYPES: NexthopType[] = [
  'blackhole',
  'interface_id',
  'internet_gateway',
  'local',
  'vpn_gateway_id',
];

type SelectOption<T = number | string> = { label: string; value: T };

const NEXTHOP_TYPE_OPTIONS: SelectOption<string>[] = [
  { label: 'All', value: ALL_NEXTHOP_TYPES },
  ...NEXTHOP_TYPES.map((type) => ({
    label: getFormattedNextHopType(type),
    value: type,
  })),
];

interface Props {
  routeTableId: number;
  vpcId: number;
}

export const RoutesTable = ({ routeTableId, vpcId }: Props) => {
  const isSMUp = useBreakpoint('up', 'sm');

  const [hidePlatformRoutes, setHidePlatformRoutes] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [nexthopType, setNexthopType] = React.useState<SelectOption<string>>(
    NEXTHOP_TYPE_OPTIONS[0]
  );

  const [isCreateRouteDrawerOpen, setIsCreateRouteDrawerOpen] =
    React.useState(false);
  const [isEditRouteDrawerOpen, setIsEditRouteDrawerOpen] =
    React.useState(false);
  const [isDeleteRouteDialogOpen, setIsDeleteRouteDialogOpen] =
    React.useState<boolean>(false);
  const [selectedRoute, setSelectedRoute] = React.useState<
    EditableRoute | undefined
  >();

  const pagination = usePaginationV2({
    currentRoute: VPC_ROUTING_TABLE_ROUTE,
    preferenceKey: 'vpc-routes',
  });

  const { handleOrderChange, order, orderBy } = useOrderV2({
    initialRoute: {
      defaultOrder: { order: 'asc', orderBy: 'label' },
      from: VPC_ROUTING_TABLE_ROUTE,
    },
    preferenceKey: 'vpc-routes-order',
  });

  const trimmedQuery = searchQuery.trim();

  const matchingNexthopTypes = NEXTHOP_TYPES.filter((type) =>
    getFormattedNextHopType(type)
      .toLowerCase()
      .includes(trimmedQuery.toLowerCase())
  );

  const routesFilter: Filter = {
    '+order': order,
    '+order_by': orderBy,
    ...(hidePlatformRoutes ? { nexthop_is_managed: false } : {}),
    ...(nexthopType.value !== ALL_NEXTHOP_TYPES
      ? { nexthop_type: nexthopType.value }
      : {}),
    ...(trimmedQuery
      ? {
          '+or': [
            { label: { '+contains': trimmedQuery } },
            { destination: { '+contains': trimmedQuery } },
            ...matchingNexthopTypes.map((type) => ({ nexthop_type: type })),
          ],
        }
      : {}),
  };

  const {
    data: routes,
    error: routesError,
    isLoading: isRoutesLoading,
  } = useGetRoutesQuery(
    routeTableId,
    { page: pagination.page, page_size: pagination.pageSize },
    routesFilter
  );

  const { data: vpc } = useVPCQuery(vpcId);

  const isTypeFiltered = nexthopType.value !== ALL_NEXTHOP_TYPES;
  const isFiltered = isTypeFiltered || trimmedQuery !== '';
  const hasNoResults = routes?.results === 0;
  const hasNoMatchingRoutes = isFiltered && hasNoResults;
  // The filter message takes precedence over the custom-routes zero state.
  const hasNoCustomRoutes = hidePlatformRoutes && !isFiltered && hasNoResults;

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    pagination.handlePageChange(1);
  };

  const handleHidePlatformRoutesChange = (hide: boolean) => {
    setHidePlatformRoutes(hide);
    pagination.handlePageChange(1);
  };

  const handleNexthopTypeChange = (option: null | SelectOption<string>) => {
    setNexthopType(option ?? NEXTHOP_TYPE_OPTIONS[0]);
    pagination.handlePageChange(1);
  };

  const handleDeleteRoute = (route: EditableRoute) => {
    setIsDeleteRouteDialogOpen(true);
    setSelectedRoute(route);
  };

  const handleEditRoute = (route: EditableRoute) => {
    setSelectedRoute(route);
    setIsEditRouteDrawerOpen(true);
  };

  return (
    <>
      <Box
        direction="row"
        spacing={1}
        style={{
          justifyContent: 'space-between',
          marginBottom: Spacing.S20,
        }}
      >
        <Box direction="row" spacing={2} style={{ alignItems: 'end' }}>
          <FormField
            labelPosition="top"
            style={{ padding: 0, width: isSMUp ? undefined : '100%' }}
          >
            <FormLabel
              className={globalStyles.visuallyHidden}
              htmlFor="filter-routes"
              slot="label"
            >
              Search Routes
            </FormLabel>
            <DebouncedSearchField
              id="filter-routes"
              onSearch={handleSearch}
              placeholder="Filter routes by label, destination or nexthop type"
              style={{ width: isSMUp ? 398 : '100%' }}
              value={searchQuery}
            />
          </FormField>
          <Select
            autocomplete
            items={NEXTHOP_TYPE_OPTIONS}
            onChange={(event) => handleNexthopTypeChange(event.detail)}
            placeholder="All"
            selected={nexthopType}
            style={{ flex: '0 0 160px' }}
            valueFn={(item) => item.label}
          />
          <Switch
            checked={hidePlatformRoutes}
            onChange={(e) => handleHidePlatformRoutesChange(e.detail)}
          >
            Hide platform routes
          </Switch>
        </Box>
        <Button
          data-testid="add-route-button"
          onClick={() => setIsCreateRouteDrawerOpen(true)}
          variant="primary"
        >
          <Icon icon="add" size="s" />
          Add route
        </Button>
      </Box>
      <Table aria-label="VPC Routing Table">
        <RoutesTableHead
          handleOrderChange={handleOrderChange}
          order={order}
          orderBy={orderBy}
        />
        <TableBody>
          <RoutesTableBody
            error={routesError}
            hasNoCustomRoutes={hasNoCustomRoutes}
            hasNoMatchingRoutes={hasNoMatchingRoutes}
            loading={isRoutesLoading}
            onCreateRoute={() => setIsCreateRouteDrawerOpen(true)}
            onDeleteRoute={handleDeleteRoute}
            onEditRoute={handleEditRoute}
            routes={routes?.data ?? []}
          />
        </TableBody>
      </Table>
      {vpc && (
        <RouteDrawer
          onClose={() => setIsCreateRouteDrawerOpen(false)}
          open={isCreateRouteDrawerOpen}
          routes={routes?.data ?? []}
          routeTableId={routeTableId}
          vpc={vpc}
        />
      )}
      {!hasNoCustomRoutes && (
        <Pagination
          count={routes?.results ?? 0}
          items-label="Items"
          onPageChange={(e: CustomEvent<number>) =>
            pagination.handlePageChange(Number(e.detail))
          }
          onPageSizeChange={(
            e: CustomEvent<{ page: number; pageSize: number }>
          ) => pagination.handlePageSizeChange(Number(e.detail.pageSize))}
          page={pagination.page}
          pageSize={pagination.pageSize}
          pageSizes={[25, 50, 75, 100]}
          style={{ borderBottom: 0 }}
        />
      )}
      {vpc && (
        <RouteDrawer
          mode="edit"
          onClose={() => setIsEditRouteDrawerOpen(false)}
          open={isEditRouteDrawerOpen}
          route={selectedRoute}
          routes={routes?.data ?? []}
          routeTableId={routeTableId}
          vpc={vpc}
        />
      )}
      <DeleteRouteConfirmationDialog
        onClose={() => setIsDeleteRouteDialogOpen(false)}
        open={isDeleteRouteDialogOpen}
        route={selectedRoute}
        routeTableId={routeTableId}
      />
    </>
  );
};
