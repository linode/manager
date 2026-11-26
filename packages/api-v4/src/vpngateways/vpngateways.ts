import { updateVPNGatewaySchema } from '@linode/validation';

import { BETA_API_ROOT } from '../constants';
import Request, {
  setData,
  setMethod,
  setParams,
  setURL,
  setXFilter,
} from '../request';

import type { Filter, ResourcePage as Page, Params } from '../types';
import type { VPNGateway } from './types';

/**
 * Get a paginated list of VPN Gateways
 *
 * @param params - Pagination and filtering parameters
 * @param filter - Additional filtering options
 */
export const getVPNGateways = (params?: Params, filter?: Filter) =>
  Request<Page<VPNGateway>>(
    setURL(`${BETA_API_ROOT}/networking/vpngateways`),
    setMethod('GET'),
    setParams(params),
    setXFilter(filter),
  );

export const updateVPNGateway = (
  vpnGatewayId: number,
  payload: Partial<VPNGateway>,
) => {
  return Request<VPNGateway>(
    setURL(
      `${BETA_API_ROOT}/networking/vpngateways/${encodeURIComponent(vpnGatewayId)}`,
    ),
    setData(payload, updateVPNGatewaySchema),
    setMethod('PUT'),
  );
};
