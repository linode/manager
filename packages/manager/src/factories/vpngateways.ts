import { Factory } from '@linode/utilities';

import type { VPNGateway } from '@linode/api-v4';

export const vpnGatewayFactory = Factory.Sync.makeFactory<VPNGateway>({
  created: '2026-11-02T16:08:53',
  description: '',
  id: Factory.each((i) => i),
  label: Factory.each((i) => `vpn-gateway-${i}`),
  region: 'pl-labkrk-2',
  updated: '2026-11-02T16:08:53',
  logs: {
    ipsec_enabled: true,
    bgp_enabled: true,
    audit_enabled: true,
  },
  customer_id: null,
  ha: false,
  instances: [],
  ip_version: '',
  limits: null,
  remote_ranges: [],
  status: '',
});
