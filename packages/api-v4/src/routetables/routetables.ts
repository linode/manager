import {
  createRouteSchema,
  updateRouteSchema,
} from '@linode/validation/lib/routetables.schema';

import { BETA_API_ROOT } from '../constants';
import Request, {
  setData,
  setMethod,
  setParams,
  setURL,
  setXFilter,
} from '../request';

import type { Filter, ResourcePage as Page, Params } from '../types';
import type {
  CreateRoutePayload,
  Route,
  RouteTable,
  UpdateRoutePayload,
} from './types';

// Route table methods
/**
 * getRouteTables
 *
 * Return a paginated list of route tables accessible to the user.
 * Can be filtered on `id`, `vpc_id`, and `label`.
 *
 */
export const getRouteTables = (params?: Params, filter?: Filter) =>
  Request<Page<RouteTable>>(
    setURL(`${BETA_API_ROOT}/networking/routetables`),
    setMethod('GET'),
    setParams(params),
    setXFilter(filter),
  );

/**
 * getRouteTable
 *
 * Return details for a single route table.
 *
 */
export const getRouteTable = (tableId: number) =>
  Request<RouteTable>(
    setURL(
      `${BETA_API_ROOT}/networking/routetables/${encodeURIComponent(tableId)}`,
    ),
    setMethod('GET'),
  );

// Route methods
/**
 * getRoutes
 *
 * Return a paginated list of routes (system-managed and custom) in a route table.
 * Can be filtered on `id`, `label`, and `destination`.
 *
 */
export const getRoutes = (tableId: number, params?: Params, filter?: Filter) =>
  Request<Page<Route>>(
    setURL(
      `${BETA_API_ROOT}/networking/routetables/${encodeURIComponent(tableId)}/routes`,
    ),
    setMethod('GET'),
    setParams(params),
    setXFilter(filter),
  );

/**
 * getRoute
 *
 * Return details for a single route in a route table.
 *
 */
export const getRoute = (tableId: number, routeId: number) =>
  Request<Route>(
    setURL(
      `${BETA_API_ROOT}/networking/routetables/${encodeURIComponent(
        tableId,
      )}/routes/${encodeURIComponent(routeId)}`,
    ),
    setMethod('GET'),
  );

/**
 * createRoute
 *
 * Create a custom route in a route table.
 *
 */
export const createRoute = (tableId: number, data: CreateRoutePayload) =>
  Request<Route>(
    setURL(
      `${BETA_API_ROOT}/networking/routetables/${encodeURIComponent(tableId)}/routes`,
    ),
    setMethod('POST'),
    setData(data, createRouteSchema),
  );

/**
 * updateRoute
 *
 * Update a custom route. Only provided fields are updated.
 *
 */
export const updateRoute = (
  tableId: number,
  routeId: number,
  data: UpdateRoutePayload,
) =>
  Request<Route>(
    setURL(
      `${BETA_API_ROOT}/networking/routetables/${encodeURIComponent(
        tableId,
      )}/routes/${encodeURIComponent(routeId)}`,
    ),
    setMethod('PUT'),
    setData(data, updateRouteSchema),
  );

/**
 * deleteRoute
 *
 * Delete a custom route. System-managed routes cannot be deleted.
 *
 */
export const deleteRoute = (tableId: number, routeId: number) =>
  Request<{}>(
    setURL(
      `${BETA_API_ROOT}/networking/routetables/${encodeURIComponent(
        tableId,
      )}/routes/${encodeURIComponent(routeId)}`,
    ),
    setMethod('DELETE'),
  );
