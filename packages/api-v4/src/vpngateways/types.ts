export interface VPNGateway {
  created: string;
  customer_id: null | number;
  description: null | string;
  ha: boolean;
  id: number;
  instances: VpnGatewayInstance[];
  ip_version: string;
  label: string;
  limits: null | VpnGatewayLimits;
  logs: {
    audit_enabled: boolean;
    bgp_enabled: boolean;
    ipsec_enabled: boolean;
  };
  region: string;
  remote_ranges: string[];
  status: string;
  updated: string;
}

interface VpnGatewayLimits {
  max_vpn_gateway_instance_tunnels: number;
  max_vpn_gateway_instances: number;
}

interface VpnGatewayInstance {
  id: number;
}
