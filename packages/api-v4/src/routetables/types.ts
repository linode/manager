/**
 * How traffic matching a route is forwarded.
 * - `interface_id`: forwarded to the Linode VPC interface identified by `nexthop`.
 * - `vpn_gateway_id`: forwarded to the VPN gateway identified by `nexthop`.
 * - `blackhole`: silently dropped.
 * - `internet_gateway`: forwarded to the internet gateway.
 * - `local`: delivered within the VPC via platform-managed host routes. Not customer-creatable.
 */
export type NexthopType =
  | 'blackhole'
  | 'interface_id'
  | 'internet_gateway'
  | 'local'
  | 'vpn_gateway_id';

export type CreatableNexthopType = Exclude<NexthopType, 'local'>;

export type EditableNexthopType = Exclude<
  CreatableNexthopType,
  'blackhole' | 'internet_gateway'
>;

export interface SubnetEntityEnvelope {
  id: number;
  label: string;
  type: 'subnet';
  url: string;
}

export interface RouteTableEntityEnvelope {
  id: number;
  label: string;
  type: 'routetable';
  url: string;
}

export interface RouteTable {
  created: string;
  id: number;
  label: string;
  subnets: SubnetEntityEnvelope[];
  updated: string;
  vpc_id: number;
}

export interface Route {
  created: string;
  description: string;
  destination: string;
  id: number;
  /**
   * Whether the destination is managed by the platform and not modifiable by the customer.
   */
  ip_prefix_is_managed: boolean;
  label: string;
  /**
   * Lower values take precedence. Supported range is [0, 3].
   */
  metric: number;
  /**
   * ID of the target Linode interface or VPN gateway, or `null` for `blackhole` and `local` routes.
   */
  nexthop: null | number;
  /**
   * Whether the nexthop is managed by the platform and not modifiable by the customer.
   */
  nexthop_is_managed: boolean;
  /**
   * Label of the target Linode or VPN gateway, or `null` when `nexthop` is `null`.
   */
  nexthop_label: null | string;
  nexthop_type: NexthopType;
  /**
   * Whether a fallback blackhole route takes over if the nexthop goes away.
   * Always `false` for `blackhole` routes.
   */
  protected: boolean;
  updated: string;
}

export interface CreateRoutePayload {
  description?: string;
  destination: string;
  label: string;
  nexthop?: null | number;
  nexthop_type: CreatableNexthopType;
  protected?: boolean;
}

export interface UpdateRoutePayload {
  description?: string;
  destination?: string;
  label?: string;
  nexthop?: null | number;
  nexthop_type?: NexthopType;
  protected?: boolean;
}
