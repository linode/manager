import { useAllLinodesQuery, useVPCIPsQuery } from '@linode/queries';
import * as React from 'react';

import { getInterfaceOptions } from './utilities';

import type { NexthopOption } from './NexthopFields';
import type { CreatableNexthopType } from '@linode/api-v4';

interface Options {
  enabled: boolean;
  nexthopType: CreatableNexthopType | null;
  vpcId: number;
}

// TODO: UIE-13588 - Add VPN Gateway options when the service becomes available.
const VPN_GATEWAY_OPTIONS: NexthopOption[] = [];

/**
 * Loads the Nexthop options for the selected Nexthop Type.
 * Interface options are the active Linode interfaces in the VPC.
 */
export const useNexthopOptions = ({ enabled, nexthopType, vpcId }: Options) => {
  const {
    data: vpcIPs,
    isLoading: isVPCIPsLoading,
    isError: isVPCIPsError,
  } = useVPCIPsQuery(vpcId, {}, enabled);

  const linodeIds = React.useMemo(
    () => [
      ...new Set<number>(
        (vpcIPs ?? [])
          .filter((ip) => ip.active)
          .map((ip) => ip.linode_id)
          .filter((id): id is number => id !== null)
      ),
    ],
    [vpcIPs]
  );

  const {
    data: linodes,
    isLoading: isLinodesLoading,
    isError: isLinodesError,
  } = useAllLinodesQuery(
    {},
    { '+or': linodeIds.map((id) => ({ id })) },
    enabled && linodeIds.length > 0
  );

  const interfaceOptions = React.useMemo(
    () => getInterfaceOptions(vpcIPs ?? [], linodes),
    [vpcIPs, linodes]
  );

  const nexthopOptionsByType: Partial<
    Record<CreatableNexthopType, NexthopOption[]>
  > = {
    interface_id: interfaceOptions,
    vpn_gateway_id: VPN_GATEWAY_OPTIONS,
  };

  return {
    isError: isVPCIPsError || (linodeIds.length > 0 && isLinodesError),
    // TODO: UIE-13588 - Handle VPN Gateway loading states.
    isNexthopLoading:
      nexthopType === 'interface_id' && (isVPCIPsLoading || isLinodesLoading),
    nexthopOptions: (nexthopType && nexthopOptionsByType[nexthopType]) ?? [],
  };
};
