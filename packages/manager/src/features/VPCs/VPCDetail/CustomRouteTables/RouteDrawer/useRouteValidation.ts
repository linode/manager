import * as React from 'react';

import {
  getECMPRoutes,
  getECMPValidationError,
  getECMPWarningMessage,
  getOverlappingRoutes,
  getOverlapWarningMessage,
  hasReachedNexthopQuota,
} from './utilities';

import type { CreateRouteFormValues } from './types';
import type { Route } from '@linode/api-v4';
import type { getCreateRouteFormSchema } from '@linode/validation';

/**
 * Max custom routes that may target a single nexthop.
 */
const MAX_ROUTES_PER_NEXTHOP = 10;

interface Options {
  /**
   * ID of the route being edited, excluded from conflict checks.
   */
  currentRouteId?: number;
  initialValues: CreateRouteFormValues;
  /**
   * Every route in the route table.
   */
  routes: Route[];
  schema: ReturnType<typeof getCreateRouteFormSchema>;
  values: CreateRouteFormValues;
}

/**
 * Route checks that go beyond the form schema:
 * ECMP conflicts, overlapping destinations and the per-Nexthop route quota.
 */
export const useRouteValidation = ({
  currentRouteId,
  initialValues,
  routes,
  schema,
  values,
}: Options) => {
  const { destination, nexthop, nexthop_type: nexthopType } = values;

  // --- ECMP and overlapping destinations ---

  const destinationSchema = React.useMemo(
    () => schema.pick(['destination']),
    [schema]
  );
  // Only compare valid destinations, so the banner never competes with a field error.
  const isDestinationValid = destinationSchema.isValidSync({ destination });

  const ecmpRoutes = React.useMemo(
    () =>
      isDestinationValid
        ? getECMPRoutes(routes, destination, currentRouteId)
        : [],
    [isDestinationValid, routes, destination, currentRouteId]
  );
  const overlappingRoutes = React.useMemo(
    () =>
      isDestinationValid
        ? getOverlappingRoutes(routes, destination, currentRouteId)
        : [],
    [isDestinationValid, routes, destination, currentRouteId]
  );

  const ecmpError = getECMPValidationError(ecmpRoutes, nexthopType, nexthop);

  const warningMessage = ecmpRoutes.length
    ? getECMPWarningMessage(ecmpRoutes)
    : getOverlapWarningMessage(overlappingRoutes, destination);

  // --- Nexthop quota ---

  // Keeping the route's current Nexthop doesn't add a route to that interface,
  // so it shouldn't count against the quota. Compare against initialValues
  // (the form's starting state) rather than `route`, so the check follows the
  // form's own values and stays correct in create mode.
  const isNexthopUnchanged =
    nexthopType === initialValues.nexthop_type &&
    nexthop === initialValues.nexthop;
  // TODO: UIE-13588 - Include VPN Gateways in quota validation.
  const isNexthopAtQuota =
    nexthopType === 'interface_id' &&
    !isNexthopUnchanged &&
    hasReachedNexthopQuota(
      routes,
      nexthopType,
      nexthop,
      MAX_ROUTES_PER_NEXTHOP
    );

  const quotaTarget =
    nexthopType === 'vpn_gateway_id' ? 'VPN Gateway instance' : 'interface';
  const quotaErrorMessage = `Next-hop limit reached for this ${quotaTarget} (max ${MAX_ROUTES_PER_NEXTHOP} routes per ${quotaTarget}).`;

  // --- Result ---

  const getECMPError = (field: NonNullable<typeof ecmpError>['field']) =>
    ecmpError?.field === field ? ecmpError.message : undefined;

  return {
    fieldErrors: {
      destination: getECMPError('destination'),
      nexthop: isNexthopAtQuota ? quotaErrorMessage : getECMPError('nexthop'),
      nexthop_type: getECMPError('nexthop_type'),
    },
    isBlocked: isNexthopAtQuota || Boolean(ecmpError),
    warningMessage,
  };
};
