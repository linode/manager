import {
  createRoute,
  deleteRoute,
  getRoutes,
  getRouteTables,
  updateRoute,
} from '@linode/api-v4';
import { getAll } from '@linode/utilities';
import { createQueryKeys } from '@lukemorales/query-key-factory';
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import type {
  APIError,
  CreateRoutePayload,
  Filter,
  Params,
  ResourcePage,
  Route,
  RouteTable,
  UpdateRoutePayload,
} from '@linode/api-v4';
import type { UseQueryResult } from '@tanstack/react-query';

export const routeTableQueries = createQueryKeys('routetables', {
  paginated: (params: Params = {}, filter: Filter = {}) => ({
    queryFn: () => getRouteTables(params, filter),
    queryKey: [params, filter],
  }),
  table: (tableId: number) => ({
    contextQueries: {
      allRoutes: (filter: Filter = {}) => ({
        queryFn: () =>
          getAll<Route>((params) => getRoutes(tableId, params, filter))().then(
            (data) => data.data,
          ),
        queryKey: [filter],
      }),
      routes: (params: Params = {}, filter: Filter = {}) => ({
        queryFn: () => getRoutes(tableId, params, filter),
        queryKey: [params, filter],
      }),
    },
    queryKey: [tableId],
  }),
});

/**
 * Fetches the route tables of a VPC. Each VPC currently has exactly one ("main") route table.
 */
export const useGetRouteTablesQuery = (
  vpcId: number,
  params: Params = {},
  filter: Filter = {},
  enabled: boolean = true,
) =>
  useQuery<ResourcePage<RouteTable>, APIError[]>({
    ...routeTableQueries.paginated(params, { ...filter, vpc_id: vpcId }),
    enabled,
    placeholderData: keepPreviousData,
  });

/**
 * Fetches the routes (system-managed and custom) of a route table.
 */
export const useGetRoutesQuery = (
  tableId: number,
  params: Params = {},
  filter: Filter = {},
  enabled: boolean = true,
) =>
  useQuery<ResourcePage<Route>, APIError[]>({
    ...routeTableQueries.table(tableId)._ctx.routes(params, filter),
    enabled,
    placeholderData: keepPreviousData,
  });

/**
 * Fetches every page of routes matching the filter in a route table.
 */
export const useAllRoutesQuery = (
  tableId: number,
  filter: Filter = {},
  enabled: boolean = true,
): UseQueryResult<Route[], APIError[]> =>
  useQuery<Route[], APIError[]>({
    ...routeTableQueries.table(tableId)._ctx.allRoutes(filter),
    enabled,
  });

export const useCreateRouteMutation = (tableId: number) => {
  const queryClient = useQueryClient();
  return useMutation<Route, APIError[], CreateRoutePayload>({
    mutationFn: (data) => createRoute(tableId, data),
    onSuccess() {
      queryClient.invalidateQueries({
        queryKey: routeTableQueries.table(tableId).queryKey,
      });
    },
  });
};

export const useUpdateRouteMutation = (tableId: number, routeId: number) => {
  const queryClient = useQueryClient();
  return useMutation<Route, APIError[], UpdateRoutePayload>({
    mutationFn: (data) => updateRoute(tableId, routeId, data),
    onSuccess() {
      queryClient.invalidateQueries({
        queryKey: routeTableQueries.table(tableId).queryKey,
      });
    },
  });
};

export const useDeleteRouteMutation = (tableId: number, routeId: number) => {
  const queryClient = useQueryClient();
  return useMutation<{}, APIError[]>({
    mutationFn: () => deleteRoute(tableId, routeId),
    onSuccess() {
      queryClient.invalidateQueries({
        queryKey: routeTableQueries.table(tableId).queryKey,
      });
    },
  });
};
