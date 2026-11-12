import { platformRouteFactory, routeFactory } from 'src/factories';

import {
  getCreateRoutePayload,
  getInterfaceOptions,
  getRouteCount,
  getVPCLocalPrefixes,
  NEXTHOP_TYPE_OPTIONS,
} from './utilities';

import type { Linode, VPC, VPCIP } from '@linode/api-v4';

describe('NEXTHOP_TYPE_OPTIONS', () => {
  it('excludes VPN Gateway until the service is available', () => {
    expect(NEXTHOP_TYPE_OPTIONS.map(({ value }) => value)).toEqual([
      'blackhole',
      'interface_id',
      'internet_gateway',
    ]);
  });
});

describe('getVPCLocalPrefixes', () => {
  it('collects system-managed routes and VPC ranges', () => {
    const routes = [
      platformRouteFactory.build({ destination: '10.0.0.0/16' }),
      routeFactory.build({
        destination: '10.200.0.0/16',
        ip_prefix_is_managed: true,
      }),
      routeFactory.build({ destination: '192.0.2.0/24' }),
    ];

    expect(
      getVPCLocalPrefixes(routes, { ipv4: [{ range: '10.100.0.0/16' }] } as VPC)
    ).toEqual(['10.0.0.0/16', '10.200.0.0/16', '10.100.0.0/16']);
  });
});

describe('getRouteCount', () => {
  it('counts custom routes for the selected nexthop type and ID', () => {
    const routes = [
      platformRouteFactory.build(),
      ...routeFactory.buildList(3, {
        nexthop: 7,
        nexthop_type: 'interface_id',
      }),
      routeFactory.build({
        nexthop: 8,
        nexthop_type: 'interface_id',
      }),
      routeFactory.build({
        nexthop: 7,
        nexthop_type: 'vpn_gateway_id',
      }),
      routeFactory.build({
        nexthop: null,
        nexthop_type: 'blackhole',
      }),
    ];

    expect(getRouteCount(routes, 'interface_id', 7)).toBe(3);
    expect(getRouteCount(routes, 'interface_id', 8)).toBe(1);
    expect(getRouteCount(routes, 'vpn_gateway_id', 7)).toBe(1);
    expect(getRouteCount(routes, 'interface_id', 9)).toBe(0);
  });
});

describe('getInterfaceOptions', () => {
  it('returns one option per active Linode interface', () => {
    const ips = [
      { active: true, address: '10.0.0.2', interface_id: 1, linode_id: 10 },
      { active: true, address: null, interface_id: 1, linode_id: 10 },
      { active: true, address: null, interface_id: 2, linode_id: 20 },
      { active: false, address: '10.0.0.4', interface_id: 3, linode_id: 10 },
      { active: true, address: '10.0.0.5', interface_id: 4, linode_id: null },
    ] as VPCIP[];

    const linodes = [{ id: 10, label: 'web-01' }] as Linode[];

    expect(getInterfaceOptions(ips, linodes)).toEqual([
      { label: 'web-01 (10.0.0.2)', value: 1 },
      { label: 'Linode 20 (interface 2)', value: 2 },
    ]);
  });
});

describe('getCreateRoutePayload', () => {
  const validValues = {
    description: '',
    destination: '192.0.2.0/24',
    label: 'rt-web-01',
    nexthop: 1,
    nexthop_type: 'interface_id' as const,
  };

  it('trims destination and omits empty description', () => {
    expect(
      getCreateRoutePayload({
        ...validValues,
        destination: ' 192.0.2.0/24 ',
      })
    ).toEqual({
      destination: '192.0.2.0/24',
      label: 'rt-web-01',
      nexthop: 1,
      nexthop_type: 'interface_id',
    });
  });

  it.each(['blackhole', 'internet_gateway'] as const)(
    'omits nexthop for %s routes',
    (nexthopType) => {
      expect(
        getCreateRoutePayload({
          ...validValues,
          nexthop_type: nexthopType,
        })
      ).toEqual({
        destination: '192.0.2.0/24',
        label: 'rt-web-01',
        nexthop_type: nexthopType,
      });
    }
  );

  it('includes nexthop for VPN Gateway routes', () => {
    expect(
      getCreateRoutePayload({
        ...validValues,
        nexthop_type: 'vpn_gateway_id',
      })
    ).toMatchObject({
      nexthop: 1,
      nexthop_type: 'vpn_gateway_id',
    });
  });
});
