import { capitalize } from '@akamai/compute-ui-core/formatting';

import type { BadgeColor } from '@akamai/cds-components/react';
import type { EditableNexthopType, NexthopType, Route } from '@linode/api-v4';

export type EditableRoute = Omit<Route, 'nexthop_type'> & {
  nexthop_is_managed: false;
  nexthop_type: EditableNexthopType;
};

// Unmanaged routes always have an interface or VPN gateway nexthop.
export const isEditableRoute = (route: Route): route is EditableRoute =>
  !route.nexthop_is_managed;

export const getFormattedNextHopType = (nexthopType: NexthopType): string => {
  const overrideCapitalization: Record<string, string> = {
    blackhole: 'Blackhole',
    interface_id: 'Linode Interface',
    internet_gateway: 'Internet Gateway',
    local: 'Local',
    vpn_gateway_id: 'VPN Gateway',
  };

  // Return the overridden capitalization if it exists, otherwise capitalize normally
  return overrideCapitalization[nexthopType] || capitalize(nexthopType);
};

export const getNexthopBadgeColor = (nexthopType: NexthopType): BadgeColor => {
  if (nexthopType === 'blackhole') {
    return 'amber';
  }

  if (nexthopType === 'internet_gateway') {
    return 'violet';
  }

  return 'neutral'; // Default badge color for other types
};

export const getNexthopField = (
  nexthopType: NexthopType,
  nexthop: null | number,
  label: string
): { text: string; url?: string } => {
  if (nexthopType === 'interface_id' && nexthop !== null) {
    const url = `/linodes/${nexthop}/metrics`;
    return { text: label, url };
  }

  // TODO: UIE-13588 - verify VPN gateway link
  if (nexthopType === 'vpn_gateway_id' && nexthop !== null) {
    const url = `/vpn-gateways/${nexthop}`;
    return { text: label, url };
  }

  const overrideFields: Record<string, string> = {
    blackhole: 'Blackhole',
    interface_id: 'Linode Interface',
    internet_gateway: 'Internet Gateway',
    local: 'VPC local delivery',
    vpn_gateway_id: 'VPN Gateway',
  };

  return { text: overrideFields[nexthopType] || '' };
};
