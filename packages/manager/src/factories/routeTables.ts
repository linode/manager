import { Factory } from '@linode/utilities';

import type {
  Route,
  RouteTable,
  RouteTableEntityEnvelope,
  SubnetEntityEnvelope,
} from '@linode/api-v4';

export const subnetEntityEnvelopeFactory =
  Factory.Sync.makeFactory<SubnetEntityEnvelope>({
    id: Factory.each((i) => i),
    label: Factory.each((i) => `subnet-${i}`),
    type: 'subnet',
    url: Factory.each((i) => `/vpcs/1/subnets/${i}`),
  });

export const routeTableEntityEnvelopeFactory =
  Factory.Sync.makeFactory<RouteTableEntityEnvelope>({
    id: Factory.each((i) => i),
    label: 'main',
    type: 'routetable',
    url: Factory.each((i) => `/networking/routetables/${i}`),
  });

export const routeTableFactory = Factory.Sync.makeFactory<RouteTable>({
  created: '2026-04-14T12:00:00',
  id: Factory.each((i) => i),
  label: 'main',
  subnets: [],
  updated: '2026-04-14T12:00:00',
  vpc_id: Factory.each((i) => i),
});

/**
 * A customer-created route targeting a Linode interface.
 */
export const routeFactory = Factory.Sync.makeFactory<Route>({
  created: '2026-04-14T12:00:00',
  description: '',
  destination: Factory.each((i) => `172.16.${i % 256}.0/24`),
  id: Factory.each((i) => i),
  ip_prefix_is_managed: false,
  label: Factory.each((i) => `route-${i}`),
  metric: 0,
  nexthop: Factory.each((i) => i),
  nexthop_is_managed: false,
  nexthop_label: Factory.each((i) => `linode-${i}`),
  nexthop_type: 'interface_id',
  protected: false,
  updated: '2026-04-14T12:00:00',
});

/**
 * A system-managed route for a VPC top-level prefix.
 */
export const platformRouteFactory = routeFactory.extend({
  description: 'System-managed VPC top-level prefix route',
  destination: '10.0.0.0/8',
  ip_prefix_is_managed: true,
  label: 'platform',
  nexthop: null,
  nexthop_is_managed: true,
  nexthop_label: null,
  nexthop_type: 'local',
});
