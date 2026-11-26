import { updateVPNGateway } from '@linode/api-v4';
import { getAll } from '@linode/utilities';
import { useMutation } from '@tanstack/react-query';

import type { APIError, Filter, Params, VPNGateway } from '@linode/api-v4';

/**
 * Get all VPN Gateways using getAll utility to handle pagination
 */
export const getAllVPNGatewaysRequest = (filter: Filter = {}) =>
  getAll<VPNGateway>((params: Params) =>
    import('@linode/api-v4').then((api) => api.getVPNGateways(params, filter)),
  )().then((data) => data.data);

export const useUpdateVPNGatewayMutation = (vpngatewayId: number) => {
  return useMutation<VPNGateway, APIError[], Partial<VPNGateway>>({
    mutationFn: (data) => updateVPNGateway(vpngatewayId, data),
  });
};
