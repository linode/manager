import {
  getVpnGateways,
  updateVpnGateway,
} from 'src/mocks/presets/crud/handlers/vpngateways';

import type { MockPresetCrud } from 'src/mocks/types';

export const vpnGatewayCrudPreset: MockPresetCrud = {
  group: { id: 'VPN Gateways' },
  handlers: [getVpnGateways, updateVpnGateway],
  id: 'vpngateways:crud',
  label: 'VPN Gateways CRUD',
};
