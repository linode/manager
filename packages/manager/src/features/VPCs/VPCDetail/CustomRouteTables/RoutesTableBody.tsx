import { Badge, TableCell, TableRow } from '@akamai/cds-components/react';
import React from 'react';

import { useHasTableStripingEnabled } from 'src/features/IAM/hooks/useHasTableStripingEnabled';
import { CircleProgress } from 'src/features/IAM/Shared/CircleProgress/CircleProgress';
import globalStyles from 'src/features/IAM/Shared/global.module.css';

import { NexthopCell } from './NexthopCell';
import { RouteActionMenu } from './RouteActionMenu';
import { getFormattedNextHopType, getNexthopBadgeColor } from './utilities';

import type { APIError, Route } from '@linode/api-v4';

interface Props {
  error: APIError[] | null;
  loading: boolean;
  routes: Route[];
}

export const RoutesTableBody = ({ error, loading, routes }: Props) => {
  // TODO: Add this hook to VPC from IAM
  const hasTableStripingEnabled = useHasTableStripingEnabled();

  const handleEditRoute = (_route: Route) => {
    // Handle edit route
  };

  const handleDeleteRoute = (_route: Route) => {
    // Handle delete route
  };

  if (loading) {
    return (
      <TableRow
        aria-label="Table content is loading"
        data-testid="table-row-loading"
      >
        <TableCell>
          {/* TODO: Add this component to VPC from IAM */}
          <CircleProgress size="medium" />
        </TableCell>
      </TableRow>
    );
  }

  if (error) {
    return (
      <TableRow data-testid="table-row-error">
        <TableCell style={{ textAlign: 'center', width: '100%' }}>
          <p style={{ width: '100%' }}>
            Unable to load the routes. Please try again.
          </p>
        </TableCell>
      </TableRow>
    );
  }

  return (
    <>
      {routes.map((route) => (
        <TableRow key={route.id} zebra={hasTableStripingEnabled}>
          <TableCell>{route.label}</TableCell>
          <TableCell>{route.destination}</TableCell>
          <TableCell>
            <Badge
              color={getNexthopBadgeColor(route.nexthop_type)}
              variant="subtle"
            >
              {getFormattedNextHopType(route.nexthop_type)}
            </Badge>
          </TableCell>
          <TableCell>
            <NexthopCell route={route} />
          </TableCell>
          <TableCell className={globalStyles.actionsCell}>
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
