import {
  Badge,
  Button,
  Icon,
  TableCell,
  TableRow,
  ZeroErrorDescription,
  ZeroErrorIcon,
  ZeroErrorState,
  ZeroErrorTitle,
} from '@akamai/cds-components/react';
import { Spacing } from '@akamai/cds-tokens';
import React from 'react';

import { useHasTableStripingEnabled } from 'src/features/IAM/hooks/useHasTableStripingEnabled';
import { CircleProgress } from 'src/features/IAM/Shared/CircleProgress/CircleProgress';
import globalStyles from 'src/features/IAM/Shared/global.module.css';

import { NexthopCell } from './NexthopCell';
import { RouteActionMenu } from './RouteActionMenu';
import {
  getRoutesTableCellStyle,
  useRoutesTableColumns,
} from './useRoutesTableColumns';
import { getFormattedNextHopType, getNexthopBadgeColor } from './utilities';

import type { APIError, Route } from '@linode/api-v4';

interface Props {
  error: APIError[] | null;
  hasNoCustomRoutes: boolean;
  hasNoMatchingRoutes: boolean;
  loading: boolean;
  onDeleteRoute: (route: Route) => void;
  routes: Route[];
}

export const RoutesTableBody = ({
  error,
  hasNoCustomRoutes,
  hasNoMatchingRoutes,
  loading,
  routes,
  onDeleteRoute,
}: Props) => {
  const { columnWidths, showDestination, showNexthop, showNexthopType } =
    useRoutesTableColumns();
  // TODO: Add this hook to VPC from IAM
  const hasTableStripingEnabled = useHasTableStripingEnabled();

  const handleEditRoute = (_route: Route) => {
    // Handle edit route
  };

  const handleDeleteRoute = (route: Route) => {
    onDeleteRoute(route);
  };

  const fullWidthCellStyle = getRoutesTableCellStyle('100%');

  if (loading) {
    return (
      <TableRow
        aria-label="Table content is loading"
        data-testid="table-row-loading"
      >
        <TableCell style={fullWidthCellStyle}>
          {/* TODO: Add this component to VPC from IAM */}
          <CircleProgress size="medium" />
        </TableCell>
      </TableRow>
    );
  }

  if (error) {
    return (
      <TableRow data-testid="table-row-error">
        <TableCell style={{ ...fullWidthCellStyle, textAlign: 'center' }}>
          <p style={{ width: '100%' }}>
            Unable to load the routes. Please try again.
          </p>
        </TableCell>
      </TableRow>
    );
  }

  if (hasNoMatchingRoutes) {
    return (
      <TableRow data-testid="table-row-no-matching-routes">
        <TableCell style={{ ...fullWidthCellStyle, textAlign: 'center' }}>
          <p style={{ width: '100%' }}>No routes match your filters.</p>
        </TableCell>
      </TableRow>
    );
  }

  if (hasNoCustomRoutes) {
    return (
      <TableRow data-testid="table-row-no-custom-routes">
        <TableCell style={{ ...fullWidthCellStyle, textAlign: 'center' }}>
          <ZeroErrorState style={{ width: '100%' }}>
            <ZeroErrorIcon icon="notif-zero-state" />
            <ZeroErrorTitle>No custom routes configured</ZeroErrorTitle>
            <ZeroErrorDescription>
              Add a static route to control how traffic flows within this VPC.
            </ZeroErrorDescription>
            <Button
              onClick={() => {
                // Handle add route click
              }}
              style={{ marginTop: Spacing.S24 }}
              variant="primary"
            >
              <Icon icon="add" size="s" />
              Add your first route
            </Button>
          </ZeroErrorState>
        </TableCell>
      </TableRow>
    );
  }

  return (
    <>
      {routes.map((route) => (
        <TableRow key={route.id} zebra={hasTableStripingEnabled}>
          <TableCell style={getRoutesTableCellStyle(columnWidths.label)}>
            {route.label}
          </TableCell>
          {showDestination && (
            <TableCell
              style={getRoutesTableCellStyle(columnWidths.destination)}
            >
              {route.destination}
            </TableCell>
          )}
          {showNexthopType && (
            <TableCell
              style={getRoutesTableCellStyle(columnWidths.nexthopType)}
            >
              <Badge
                color={getNexthopBadgeColor(route.nexthop_type)}
                variant="subtle"
              >
                {getFormattedNextHopType(route.nexthop_type)}
              </Badge>
            </TableCell>
          )}
          {showNexthop && (
            <TableCell style={getRoutesTableCellStyle(columnWidths.nexthop)}>
              <NexthopCell route={route} />
            </TableCell>
          )}
          {/* TODO: Add globalStyles to VPC from IAM */}
          <TableCell
            className={globalStyles.actionsCell}
            style={getRoutesTableCellStyle(columnWidths.actions)}
          >
            <RouteActionMenu
              handleDeleteRoute={handleDeleteRoute}
              handleEditRoute={handleEditRoute}
              route={route}
            />
          </TableCell>
        </TableRow>
      ))}
    </>
  );
};
