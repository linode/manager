import { type APIError, type Filter } from '@linode/api-v4';
import { createQueryKeys } from '@lukemorales/query-key-factory';
import { useQuery } from '@tanstack/react-query';

import { getAllVPNGatewaysRequest } from './requests';

import type { VPNGateway } from '@linode/api-v4/lib/vpngateways/types';

export const vpngatewayQueries = createQueryKeys('vpngateways', {
  all: (filter: Filter = {}) => ({
    queryFn: () => getAllVPNGatewaysRequest(filter),
    queryKey: [filter],
  }),
});

interface AllVPNGatewaysOptions {
  enabled?: boolean;
  filter?: Filter;
}

export const useAllVPNGatewaysQuery = (options: AllVPNGatewaysOptions = {}) =>
  useQuery<VPNGateway[], APIError[]>({
    ...vpngatewayQueries.all(options.filter),
    enabled: options.enabled ?? true,
  });
