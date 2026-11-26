import { pluralize } from '@akamai/compute-ui-core/formatting';
import {
  createRouteSchema,
  isCIDRContainedIn,
  NEXTHOP_TYPES_REQUIRING_NEXTHOP,
} from '@linode/validation';

import {
  ECMP_DIFFERENT_NEXTHOP_TYPES,
  ECMP_DUPLICATE_NEXTHOP,
  ECMP_UNSUPPORTED_EXISTING_TYPE,
  ECMP_UNSUPPORTED_INTERFACE,
  OVERLAP_WARNING_PRECEDENCE,
} from 'src/features/VPCs/constants';

import { getFormattedNextHopType } from '../utilities';

import type { EditableRoute } from '../utilities';
import type { NexthopOption } from './NexthopFields';
import type { CreateRouteFormValues } from './types';
import type {
  CreatableNexthopType,
  CreateRoutePayload,
  Linode,
  NexthopType,
  Route,
  VPC,
  VPCIP,
} from '@linode/api-v4';

/**
 * Nexthop types supported when creating routes in v1.
 * TODO: v1.1 - Include Blackhole and Internet Gateway.
 */
const SUPPORTED_NEXTHOP_TYPES = [
  'interface_id',
  'vpn_gateway_id',
] as const satisfies readonly CreatableNexthopType[];

export const NEXTHOP_TYPE_OPTIONS = SUPPORTED_NEXTHOP_TYPES.map((value) => ({
  label: getFormattedNextHopType(value),
  value,
}));

export const EDIT_NEXTHOP_TYPE_OPTIONS = (
  ['interface_id', 'vpn_gateway_id'] satisfies CreatableNexthopType[]
).map((value) => ({
  label: getFormattedNextHopType(value),
  value,
}));

export const isSupportedNexthopType = (type: NexthopType) =>
  (SUPPORTED_NEXTHOP_TYPES as readonly NexthopType[]).includes(type);

const ROUTE_FORM_FIELDS = [
  'description',
  'destination',
  'label',
  'nexthop',
  'nexthop_type',
] as const satisfies readonly (keyof CreateRouteFormValues)[];

export const isRouteFormField = (
  field: string | undefined
): field is keyof CreateRouteFormValues =>
  (ROUTE_FORM_FIELDS as readonly (string | undefined)[]).includes(field);

/**
 * The form's starting values: the route's values when editing, empty otherwise.
 */
export const getInitialValues = (
  route?: EditableRoute
): CreateRouteFormValues =>
  route
    ? {
        description: route.description,
        destination: route.destination,
        label: route.label,
        nexthop: route.nexthop,
        nexthop_type: route.nexthop_type,
      }
    : {
        description: '',
        destination: '',
        label: '',
        nexthop: null,
        nexthop_type: null,
      };

const isSameCIDR = (a: string, b: string): boolean =>
  isCIDRContainedIn(a, b) && isCIDRContainedIn(b, a);

const isSystemRoute = (route: Route) => route.ip_prefix_is_managed;

// Other managed routes (e.g. the Internet Gateway default route) aren't VPC prefixes.
const isLocalPrefixRoute = (route: Route) =>
  route.ip_prefix_is_managed && route.nexthop_type === 'local';

const destinationSchema = createRouteSchema.pick(['destination']);

/**
 * The VPC's top-level prefixes, taken from its managed local routes and its own ranges.
 */
export const getVPCLocalPrefixes = (routes: Route[], vpc?: VPC) => {
  const prefixes = new Set<string>();
  for (const route of routes) {
    if (isLocalPrefixRoute(route)) {
      prefixes.add(route.destination);
    }
  }
  for (const range of [...(vpc?.ipv4 ?? []), ...(vpc?.ipv6 ?? [])]) {
    if (range.range) {
      prefixes.add(range.range);
    }
  }
  return [...prefixes];
};

/**
 * Whether the nexthop type requires a target (interface or VPN gateway).
 */
export const isTargetedType = (
  type: CreatableNexthopType | null | undefined
): boolean => !!type && NEXTHOP_TYPES_REQUIRING_NEXTHOP.includes(type);

/**
 * Whether the selected targeted nexthop already has the maximum number of custom routes.
 * Always `false` until both a targeted nexthop type and a nexthop are selected.
 */
export const hasReachedNexthopQuota = (
  routes: Route[],
  nexthopType: CreatableNexthopType | null,
  nexthop: null | number,
  maxRoutes: number
): boolean =>
  isTargetedType(nexthopType) &&
  nexthop !== null &&
  routes.filter(
    (route) =>
      !isSystemRoute(route) &&
      route.nexthop_type === nexthopType &&
      route.nexthop === nexthop
  ).length >= maxRoutes;

/**
 * Nexthop options for active Linode interfaces in the VPC, one per interface.
 */
export const getInterfaceOptions = (
  vpcIPs: VPCIP[],
  linodes: Linode[] = []
): NexthopOption[] => {
  const interfaceIds = new Set<number>();
  const options: NexthopOption[] = [];
  for (const ip of vpcIPs) {
    if (
      !ip.active ||
      ip.config_id !== null ||
      ip.linode_id === null ||
      interfaceIds.has(ip.interface_id)
    ) {
      continue;
    }
    interfaceIds.add(ip.interface_id);
    const linodeLabel =
      linodes.find((linode) => linode.id === ip.linode_id)?.label ??
      `Linode ${ip.linode_id}`;
    options.push({
      label: `${linodeLabel} (${ip.interface_id})`,
      value: ip.interface_id,
    });
  }
  return options;
};

/**
 * Builds the API payload from the form values, omitting an empty description
 * and the nexthop for types without a target.
 */
export const getCreateRoutePayload = (
  values: CreateRouteFormValues & { nexthop_type: CreatableNexthopType }
): CreateRoutePayload => ({
  destination: values.destination.trim(),
  label: values.label,
  nexthop_type: values.nexthop_type,
  ...(values.description ? { description: values.description } : {}),
  ...(isTargetedType(values.nexthop_type) && {
    nexthop: values.nexthop,
  }),
});

/**
 * Finds existing custom routes with the same valid, canonical destination CIDR.
 *
 * @param routes - Existing routes in the route table.
 * @param destination - Destination CIDR to check.
 * @param currentRouteId - ID of the route being edited (if any).
 * @returns Custom routes with a matching destination.
 */
export const getECMPRoutes = (
  routes: Route[],
  destination: string,
  currentRouteId?: number
): Route[] =>
  !destinationSchema.isValidSync({ destination: destination.trim() })
    ? []
    : routes.filter(
        (route) =>
          !isSystemRoute(route) &&
          // Exclude the current route to avoid detecting a conflict with itself.
          route.id !== currentRouteId &&
          isSameCIDR(route.destination, destination.trim())
      );

// A default route contains every address, so overlapping it is always expected.
const isDefaultRoute = (cidr: string) => cidr.endsWith('/0');

/**
 * Finds existing custom routes with overlapping destination CIDRs.
 *
 * Checks whether either destination contains the other.
 * Excludes invalid input, identical destinations, default routes, and the route being edited.
 */
export const getOverlappingRoutes = (
  routes: Route[],
  destination: string,
  currentRouteId?: number
): Route[] => {
  const trimmedDestination = destination.trim();

  if (
    !destinationSchema.isValidSync({ destination: trimmedDestination }) ||
    isDefaultRoute(trimmedDestination)
  ) {
    return [];
  }

  return routes.filter((route) => {
    if (
      isSystemRoute(route) ||
      route.id === currentRouteId ||
      isSameCIDR(route.destination, trimmedDestination) ||
      isDefaultRoute(route.destination)
    ) {
      return false;
    }

    return (
      isCIDRContainedIn(trimmedDestination, route.destination) ||
      isCIDRContainedIn(route.destination, trimmedDestination)
    );
  });
};

/**
 * Builds the non-blocking overlap note, describing whether the destination is
 * broader and/or narrower than the overlapping routes.
 *
 * @param overlappingRoutes - Result of `getOverlappingRoutes` for the destination.
 */
export const getOverlapWarningMessage = (
  overlappingRoutes: Route[],
  destination: string
): null | string => {
  if (!overlappingRoutes.length) {
    return null;
  }

  const trimmedDestination = destination.trim();
  const broaderThan = overlappingRoutes.filter((route) =>
    isCIDRContainedIn(route.destination, trimmedDestination)
  ).length;
  const narrowerThan = overlappingRoutes.length - broaderThan;

  const relations = (
    [
      [broaderThan, 'broader'],
      [narrowerThan, 'narrower'],
    ] as const
  )
    .filter(([count]) => count > 0)
    .map(
      ([count, relation]) =>
        `${relation} than ${pluralize('existing route', 'existing routes', count)}`
    );

  return `This destination is ${relations.join(' and ')} already in the table. ${OVERLAP_WARNING_PRECEDENCE}`;
};

/**
 * Validates ECMP conflicts.
 * Only VPN Gateways support ECMP; other types return a destination error.
 */
export const getECMPValidationError = (
  ecmpRoutes: Route[],
  nexthopType: CreatableNexthopType | null,
  nexthop: null | number
):
  | undefined
  | {
      field: 'destination' | 'nexthop' | 'nexthop_type';
      message: string;
    } => {
  if (!ecmpRoutes.length) {
    return undefined;
  }

  // Only VPN Gateways support ECMP in v1.0.
  const unsupportedRoute = ecmpRoutes.find(
    (route) => route.nexthop_type !== 'vpn_gateway_id'
  );

  if (unsupportedRoute) {
    return {
      field: 'destination',
      message:
        unsupportedRoute.nexthop_type === 'interface_id'
          ? ECMP_UNSUPPORTED_INTERFACE
          : ECMP_UNSUPPORTED_EXISTING_TYPE(
              getFormattedNextHopType(unsupportedRoute.nexthop_type)
            ),
    };
  }

  if (!nexthopType) {
    return undefined;
  }

  if (nexthopType !== 'vpn_gateway_id') {
    return {
      field: 'nexthop_type',
      message: ECMP_DIFFERENT_NEXTHOP_TYPES,
    };
  }

  if (nexthop === null) {
    return undefined;
  }

  if (ecmpRoutes.some((route) => route.nexthop === nexthop)) {
    return {
      field: 'nexthop',
      message: ECMP_DUPLICATE_NEXTHOP,
    };
  }

  return undefined;
};

/**
 * Describes an existing VPN Gateway ECMP group.
 * Other nexthop types don't support ECMP in v1.0.
 */
export const getECMPWarningMessage = (ecmpRoutes: Route[]): null | string => {
  if (
    !ecmpRoutes.length ||
    ecmpRoutes.some((route) => route.nexthop_type !== 'vpn_gateway_id')
  ) {
    return null;
  }

  const gatewayNames = ecmpRoutes
    .map((route) => route.nexthop_label ?? `VPN Gateway ${route.nexthop}`)
    .join(', ');

  return `This destination already has ${pluralize('route', 'routes', ecmpRoutes.length)} using VPN Gateway (${gatewayNames}). Select Nexthop Type as VPN Gateway to add another to this ECMP group, using a different instance. Any other Nexthop Type won't be accepted.`;
};
