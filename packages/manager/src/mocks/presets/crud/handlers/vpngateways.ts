import { http, type StrictResponse } from 'msw';

import { vpnGatewayFactory } from 'src/factories/vpngateways';
import {
  makePaginatedResponse,
  makeResponse,
} from 'src/mocks/utilities/response';

import type { VPNGateway } from '@linode/api-v4';
import type {
  APIErrorResponse,
  APIPaginatedResponse,
} from 'src/mocks/utilities/response';

export const getVpnGateways = () => [
  http.get(
    '*/v4beta/networking/vpngateways',
    async ({
      request,
    }): Promise<
      StrictResponse<APIErrorResponse | APIPaginatedResponse<VPNGateway>>
    > => {
      return makePaginatedResponse({
        data: vpnGatewayFactory.buildList(10),
        request,
      });
    }
  ),
];

export const updateVpnGateway = () => [
  http.put(
    '*/v4beta/networking/vpngateways/:id',
    async ({
      params,
      request,
    }): Promise<StrictResponse<APIErrorResponse | VPNGateway>> => {
      const id = Number(params.id);

      const payload = await request.clone().json();
      const updatedStream = vpnGatewayFactory.build({
        id,
        ...payload,
      });

      return makeResponse(updatedStream);
    }
  ),
];
