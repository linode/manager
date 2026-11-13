import {
  CREATABLE_NEXTHOP_TYPES,
  NEXTHOP_TYPES_REQUIRING_NEXTHOP,
} from '@linode/validation';

import { getFormattedNextHopType } from '../utilities';

import type { NexthopOption } from './NexthopFields';
import type { CreateRouteFormValues } from './types';
import type {
  CreatableNexthopType,
  CreateRoutePayload,
  Linode,
  Route,
  VPC,
  VPCIP,
} from '@linode/api-v4';

// TODO: Enable vpn_gateway_id when the VPN Gateway service is available.
export const NEXTHOP_TYPE_OPTIONS = CREATABLE_NEXTHOP_TYPES.filter(
  (type) => type !== 'vpn_gateway_id'
).map((value) => ({
  label: getFormattedNextHopType(value),
  value,
}));

export const EDIT_NEXTHOP_TYPE_OPTIONS = (
  ['interface_id', 'vpn_gateway_id'] satisfies CreatableNexthopType[]
).map((value) => ({
  label: getFormattedNextHopType(value),
  value,
}));

const isSystemRoute = (route: Route) => route.ip_prefix_is_managed;

/**
 * The VPC's top-level prefixes, taken from its system-managed routes and its own ranges.
 */
export const getVPCLocalPrefixes = (routes: Route[], vpc?: VPC) => {
  const prefixes = new Set<string>();
  for (const route of routes) {
    if (isSystemRoute(route)) {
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
 * Counts custom routes referencing a specific nexthop.
 * TODO: Use this for VPN Gateway quota validation when the service is available.
 */
export const getRouteCount = (
  routes: Route[],
  nexthopType: 'interface_id' | 'vpn_gateway_id',
  nexthopId: number
): number =>
  routes.filter(
    (route) =>
      !isSystemRoute(route) &&
      route.nexthop_type === nexthopType &&
      route.nexthop === nexthopId
  ).length;

/**
 * Whether the nexthop type requires a target (interface or VPN gateway).
 */
export const isTargetedType = (
  type: CreatableNexthopType | null | undefined
): boolean => !!type && NEXTHOP_TYPES_REQUIRING_NEXTHOP.includes(type);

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
      label: ip.address
        ? `${linodeLabel} (${ip.address})`
        : `${linodeLabel} (interface ${ip.interface_id})`,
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
  ...(NEXTHOP_TYPES_REQUIRING_NEXTHOP.includes(values.nexthop_type)
    ? { nexthop: values.nexthop }
    : {}),
});
