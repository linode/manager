import { getCreateRouteFormSchema } from '@linode/validation';

import { platformRouteFactory, routeFactory } from 'src/factories';
import {
  ECMP_DIFFERENT_NEXTHOP_TYPES,
  ECMP_DUPLICATE_NEXTHOP,
  ECMP_UNSUPPORTED_EXISTING_TYPE,
  ECMP_UNSUPPORTED_INTERFACE,
  OVERLAP_WARNING_PRECEDENCE,
} from 'src/features/VPCs/constants';

import {
  getCreateRoutePayload,
  getECMPRoutes,
  getECMPValidationError,
  getECMPWarningMessage,
  getInterfaceOptions,
  getOverlappingRoutes,
  getOverlapWarningMessage,
  getVPCLocalPrefixes,
  hasReachedNexthopQuota,
  NEXTHOP_TYPE_OPTIONS,
} from './utilities';

import type { Linode, VPC, VPCIP } from '@linode/api-v4';

describe('Create Route form schema', () => {
  const schema = getCreateRouteFormSchema({
    localPrefixes: [],
    supportsIPv6: true,
  });
  const values = {
    description: '',
    destination: '192.0.2.0/24',
    label: 'rt-web-01',
  };

  it.each([
    ['0.0.0.0/8', '0.0.0.0/8'],
    ['0.1.0.0/16', '0.0.0.0/8'],
    ['127.0.0.0/8', '127.0.0.0/8'],
    ['169.254.169.254/32', '169.254.0.0/16'],
    ['255.255.255.255/32', '255.255.255.255/32'],
    ['fd00:a9fe:a9fe::1/128', 'fd00:a9fe:a9fe::1/128'],
  ])('rejects %s inside the reserved range %s', (destination, range) => {
    expect(() => schema.validateSyncAt('destination', { destination })).toThrow(
      `Destination is within a reserved system range (${range}) and cannot be routed.`
    );
  });

  it.each(['::/0', '::1/128', 'fe80::/10', 'ff00::/8', '64:ff9b:2::/48'])(
    'rejects IPv6 destination %s outside the allowed ranges',
    (destination) => {
      expect(() =>
        schema.validateSyncAt('destination', { destination })
      ).toThrow(
        'IPv6 destination must be within one of: 2000::/3, fc00::/7, 64:ff9b::/96, 64:ff9b:1::/48.'
      );
    }
  );

  it.each([
    ['10.0.0.0/16', '10.0.0.0/16'],
    ['10.0.1.0/24', '10.0.0.0/16'],
    ['fd00:1234::/48', 'fd00:1234::/48'],
    ['fd00:1234:0:1::/64', 'fd00:1234::/48'],
  ])('rejects %s inside the VPC prefix %s', (destination, prefix) => {
    const vpcSchema = getCreateRouteFormSchema({
      localPrefixes: ['10.0.0.0/16', 'fd00:1234::/48'],
      supportsIPv6: true,
    });

    expect(() =>
      vpcSchema.validateSyncAt('destination', { destination })
    ).toThrow(`Destination overlaps the VPC top-level prefix (${prefix}).`);
  });

  describe('IPv4-only VPC', () => {
    const ipv4OnlySchema = getCreateRouteFormSchema({
      localPrefixes: [],
      supportsIPv6: false,
    });

    it.each(['2001:db8::/32', 'fd00::/8', '64:ff9b::/96'])(
      'rejects IPv6 destination %s',
      (destination) => {
        expect(() =>
          ipv4OnlySchema.validateSyncAt('destination', { destination })
        ).toThrow("IPv6 destinations aren't accepted in this VPC.");
      }
    );

    it('accepts IPv4 destinations', () => {
      expect(
        ipv4OnlySchema.isValidSync({
          ...values,
          destination: '1.0.0.0/8',
          nexthop: 123,
          nexthop_type: 'interface_id',
        })
      ).toBe(true);
    });
  });

  it.each([
    '0.0.0.0/0',
    '1.0.0.0/8',
    '2001:db8::/32',
    'fd00::/8',
    'fd00:a9fe:a9fe::2/128',
    '64:ff9b::/96',
    '64:ff9b:1::/48',
  ])('accepts destination %s', (destination) => {
    expect(
      schema.isValidSync({
        ...values,
        destination,
        nexthop: 123,
        nexthop_type: 'interface_id',
      })
    ).toBe(true);
  });

  it.each(['interface_id', 'vpn_gateway_id'])(
    'rejects null and omitted nexthops for %s',
    (nexthopType) => {
      for (const nexthop of [null, undefined]) {
        expect(() =>
          schema.validateSync({ ...values, nexthop, nexthop_type: nexthopType })
        ).toThrow('Nexthop is required for this nexthop type.');
      }
      expect(
        schema.isValidSync({
          ...values,
          nexthop: 123,
          nexthop_type: nexthopType,
        })
      ).toBe(true);
    }
  );

  it.each(['blackhole', 'internet_gateway'])(
    'accepts an empty nexthop for %s but rejects a stale target',
    (nexthopType) => {
      expect(
        schema.isValidSync({
          ...values,
          nexthop: null,
          nexthop_type: nexthopType,
        })
      ).toBe(true);
      expect(
        schema.isValidSync({
          ...values,
          nexthop: 123,
          nexthop_type: nexthopType,
        })
      ).toBe(false);
    }
  );
});

describe('NEXTHOP_TYPE_OPTIONS', () => {
  it('includes only the nexthop types supported in v1.0', () => {
    // TODO: v1.1 - Expect 'blackhole' and 'internet_gateway' as well.
    expect(NEXTHOP_TYPE_OPTIONS.map(({ value }) => value)).toEqual([
      'interface_id',
      'vpn_gateway_id',
    ]);
  });
});
describe('getVPCLocalPrefixes', () => {
  it('collects managed local routes and VPC ranges', () => {
    const routes = [
      platformRouteFactory.build({ destination: '10.0.0.0/16' }),
      routeFactory.build({ destination: '192.0.2.0/24' }),
    ];

    expect(
      getVPCLocalPrefixes(routes, { ipv4: [{ range: '10.100.0.0/16' }] } as VPC)
    ).toEqual(['10.0.0.0/16', '10.100.0.0/16']);
  });

  it('ignores managed routes that are not local, such as the Internet Gateway default route', () => {
    const routes = [
      platformRouteFactory.build({
        destination: '0.0.0.0/0',
        nexthop_type: 'internet_gateway',
      }),
    ];

    expect(getVPCLocalPrefixes(routes)).toEqual([]);
  });

  it('includes IPv6 ranges from a dual-stack VPC', () => {
    expect(
      getVPCLocalPrefixes([], {
        ipv4: [{ range: '10.0.0.0/16' }],
        ipv6: [{ range: 'fd00:1234::/48' }],
      } as VPC)
    ).toEqual(['10.0.0.0/16', 'fd00:1234::/48']);
  });
});

describe('hasReachedNexthopQuota', () => {
  const routes = [
    platformRouteFactory.build({ nexthop: 7, nexthop_type: 'vpn_gateway_id' }),
    ...routeFactory.buildList(2, {
      nexthop: 7,
      nexthop_type: 'vpn_gateway_id',
    }),
    routeFactory.build({ nexthop: 8, nexthop_type: 'vpn_gateway_id' }),
    routeFactory.build({ nexthop: 7, nexthop_type: 'interface_id' }),
  ];

  it('counts only custom routes for the selected nexthop type and ID', () => {
    expect(hasReachedNexthopQuota(routes, 'vpn_gateway_id', 7, 2)).toBe(true);
    expect(hasReachedNexthopQuota(routes, 'vpn_gateway_id', 7, 3)).toBe(false);
    expect(hasReachedNexthopQuota(routes, 'vpn_gateway_id', 8, 2)).toBe(false);
    expect(hasReachedNexthopQuota(routes, 'interface_id', 7, 1)).toBe(true);
    expect(hasReachedNexthopQuota(routes, 'interface_id', 7, 2)).toBe(false);
  });

  it('returns false without a targeted nexthop type and a nexthop', () => {
    expect(hasReachedNexthopQuota(routes, null, 7, 1)).toBe(false);
    expect(hasReachedNexthopQuota(routes, 'vpn_gateway_id', null, 1)).toBe(
      false
    );
    expect(hasReachedNexthopQuota(routes, 'blackhole', 7, 0)).toBe(false);
  });
});

describe('getInterfaceOptions', () => {
  it('returns one option per active Linode interface', () => {
    const ips = [
      {
        active: true,
        address: '10.0.0.2',
        config_id: null,
        interface_id: 1,
        linode_id: 10,
      },
      {
        active: true,
        address: null,
        config_id: null,
        interface_id: 1,
        linode_id: 10,
      },
      {
        active: true,
        address: null,
        config_id: null,
        interface_id: 2,
        linode_id: 20,
      },
      {
        active: false,
        address: '10.0.0.4',
        config_id: null,
        interface_id: 3,
        linode_id: 10,
      },
      {
        active: true,
        address: '10.0.0.5',
        config_id: null,
        interface_id: 4,
        linode_id: null,
      },
    ] as VPCIP[];

    const linodes = [{ id: 10, label: 'web-01' }] as Linode[];

    expect(getInterfaceOptions(ips, linodes)).toEqual([
      { label: 'web-01 (1)', value: 1 },
      { label: 'Linode 20 (2)', value: 2 },
    ]);
  });

  it('excludes legacy config interfaces', () => {
    const ips = [
      {
        active: true,
        address: '10.0.0.2',
        config_id: null,
        interface_id: 1,
        linode_id: 10,
      },
      {
        active: true,
        address: '10.0.0.3',
        config_id: 123,
        interface_id: 2,
        linode_id: 20,
      },
    ] as VPCIP[];

    const linodes = [
      { id: 10, label: 'web-01' },
      { id: 20, label: 'legacy-01' },
    ] as Linode[];

    expect(getInterfaceOptions(ips, linodes)).toEqual([
      { label: 'web-01 (1)', value: 1 },
    ]);
  });

  it('distinguishes multiple interfaces on the same Linode by interface ID', () => {
    const ips = [
      {
        active: true,
        address: '10.0.0.2',
        config_id: null,
        interface_id: 1,
        linode_id: 10,
      },
      {
        active: true,
        address: '10.0.0.3',
        config_id: null,
        interface_id: 2,
        linode_id: 10,
      },
    ] as VPCIP[];

    const linodes = [{ id: 10, label: 'web-01' }] as Linode[];

    expect(getInterfaceOptions(ips, linodes)).toEqual([
      { label: 'web-01 (1)', value: 1 },
      { label: 'web-01 (2)', value: 2 },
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

describe('getECMPRoutes', () => {
  it('returns routes with the same destination', () => {
    const routes = [
      routeFactory.build({
        id: 1,
        destination: '11.0.0.0/8',
        nexthop: 123,
        nexthop_type: 'interface_id',
      }),
      routeFactory.build({
        id: 2,
        destination: '12.0.0.0/8',
      }),
    ];

    expect(getECMPRoutes(routes, '11.0.0.0/8')).toHaveLength(1);
  });

  it('excludes the route being edited', () => {
    const routes = [
      routeFactory.build({
        id: 1,
        destination: '11.0.0.0/8',
        nexthop_type: 'interface_id',
      }),
    ];

    expect(getECMPRoutes(routes, '11.0.0.0/8', 1)).toEqual([]);
  });

  it('detects an existing Linode Interface route before selecting a nexthop', () => {
    const routes = [
      routeFactory.build({
        destination: '11.0.0.0/8',
        ip_prefix_is_managed: false,
        nexthop: 123,
        nexthop_type: 'interface_id',
      }),
    ];
    const ecmpRoutes = getECMPRoutes(routes, '11.0.0.0/8');

    expect(ecmpRoutes).toHaveLength(1);
    expect(getECMPValidationError(ecmpRoutes, null, null)).toEqual({
      field: 'destination',
      message: ECMP_UNSUPPORTED_INTERFACE,
    });
    expect(getECMPWarningMessage(ecmpRoutes)).toBeNull();
  });

  it('includes an existing default route', () => {
    const route = routeFactory.build({ destination: '0.0.0.0/0' });

    expect(getECMPRoutes([route], '0.0.0.0/0')).toEqual([route]);
  });
});

describe('getOverlappingRoutes', () => {
  it.each([
    ['11.0.0.0/8', '11.1.0.0/16'],
    ['11.1.0.0/16', '11.0.0.0/8'],
  ])('detects overlap between %s and %s', (existing, destination) => {
    const routes = [
      routeFactory.build({
        destination: existing,
        nexthop_type: 'interface_id',
      }),
    ];

    expect(getOverlappingRoutes(routes, destination)).toHaveLength(1);
  });

  it('ignores identical destinations', () => {
    const routes = [
      routeFactory.build({
        destination: '11.0.0.0/8',
      }),
    ];

    expect(getOverlappingRoutes(routes, '11.0.0.0/8')).toEqual([]);
  });

  it('ignores non-overlapping destinations', () => {
    const routes = [
      routeFactory.build({
        destination: '11.0.0.0/8',
      }),
    ];

    expect(getOverlappingRoutes(routes, '12.0.0.0/8')).toEqual([]);
  });

  it('ignores default routes, which contain every address', () => {
    const defaultRoute = routeFactory.build({ destination: '0.0.0.0/0' });
    const route = routeFactory.build({ destination: '14.1.0.0/16' });

    expect(getOverlappingRoutes([defaultRoute, route], '14.0.0.0/8')).toEqual([
      route,
    ]);
    expect(getOverlappingRoutes([defaultRoute, route], '0.0.0.0/0')).toEqual(
      []
    );
  });
});

describe('getOverlapWarningMessage', () => {
  const routes = [
    '172.20.1.0/24',
    '172.20.2.0/24',
    '172.21.0.0/16',
    '172.0.0.0/6',
  ].map((destination) => routeFactory.build({ destination }));

  const getMessage = (destination: string) =>
    getOverlapWarningMessage(
      getOverlappingRoutes(routes, destination),
      destination
    );

  it('returns null without overlapping routes', () => {
    expect(getOverlapWarningMessage([], '172.20.0.0/8')).toBeNull();
  });

  it('describes a destination that is both broader and narrower than existing routes', () => {
    expect(getMessage('172.20.0.0/16')).toBe(
      `This destination is broader than 2 existing routes and narrower than 1 existing route already in the table. ${OVERLAP_WARNING_PRECEDENCE}`
    );
  });

  it('counts every narrower route contained in the destination', () => {
    expect(getOverlapWarningMessage(routes.slice(0, 3), ' 172.0.0.0/8 ')).toBe(
      `This destination is broader than 3 existing routes already in the table. ${OVERLAP_WARNING_PRECEDENCE}`
    );
  });

  it('describes a destination narrower than an existing route', () => {
    expect(getMessage('172.20.1.128/25')).toBe(
      `This destination is narrower than 2 existing routes already in the table. ${OVERLAP_WARNING_PRECEDENCE}`
    );
  });
});

describe('getECMPValidationError', () => {
  const interfaceRoute = routeFactory.build({
    destination: '11.0.0.0/8',
    ip_prefix_is_managed: false,
    nexthop: 123,
    nexthop_type: 'interface_id',
  });

  const vpnRoute = routeFactory.build({
    destination: '12.0.0.0/8',
    nexthop: 456,
    nexthop_type: 'vpn_gateway_id',
  });

  it('returns no error when there are no matching routes', () => {
    expect(getECMPValidationError([], 'interface_id', 124)).toBeUndefined();
  });

  it.each([
    ['interface_id', 123],
    ['interface_id', 124],
    ['vpn_gateway_id', 456],
    [null, null],
  ] as const)(
    'rejects existing Linode Interface ECMP regardless of selected type (%s) and nexthop (%s)',
    (nexthopType, nexthop) => {
      expect(
        getECMPValidationError([interfaceRoute], nexthopType, nexthop)
      ).toEqual({
        field: 'destination',
        message: ECMP_UNSUPPORTED_INTERFACE,
      });
    }
  );

  it.each([
    ['blackhole', 'Blackhole'],
    ['internet_gateway', 'Internet Gateway'],
  ] as const)(
    'rejects ECMP for a destination with an existing %s route',
    (nexthopType, label) => {
      const route = routeFactory.build({
        nexthop: null,
        nexthop_type: nexthopType,
      });

      expect(getECMPValidationError([route], null, null)).toEqual({
        field: 'destination',
        message: ECMP_UNSUPPORTED_EXISTING_TYPE(label),
      });
      expect(getECMPValidationError([route], 'interface_id', 124)).toEqual({
        field: 'destination',
        message: ECMP_UNSUPPORTED_EXISTING_TYPE(label),
      });
    }
  );

  it('rejects incompatible nexthop types for an existing VPN Gateway route', () => {
    expect(getECMPValidationError([vpnRoute], 'interface_id', null)).toEqual({
      field: 'nexthop_type',
      message: ECMP_DIFFERENT_NEXTHOP_TYPES,
    });
  });

  it('waits for a VPN Gateway type and instance to be selected', () => {
    expect(getECMPValidationError([vpnRoute], null, null)).toBeUndefined();
    expect(
      getECMPValidationError([vpnRoute], 'vpn_gateway_id', null)
    ).toBeUndefined();
  });

  it('rejects duplicate VPN Gateway instances', () => {
    expect(getECMPValidationError([vpnRoute], 'vpn_gateway_id', 456)).toEqual({
      field: 'nexthop',
      message: ECMP_DUPLICATE_NEXTHOP,
    });
  });

  it('allows ECMP across different VPN Gateway instances', () => {
    expect(
      getECMPValidationError([vpnRoute], 'vpn_gateway_id', 457)
    ).toBeUndefined();
  });
});

describe('conflict detection', () => {
  it.each(['', '11.', 'not-a-cidr', '11.0.0.1/8', '2001:db8::1/32'])(
    'does not detect ECMP or overlap for invalid destination %s',
    (destination) => {
      const routes = [
        routeFactory.build({ destination }),
        routeFactory.build({ destination: '11.0.0.0/8' }),
        routeFactory.build({ destination: '2001:db8::/32' }),
      ];
      expect(getECMPRoutes(routes, destination)).toEqual([]);
      expect(getOverlappingRoutes(routes, destination)).toEqual([]);
    }
  );

  it('ignores system routes for ECMP and overlap', () => {
    const routes = [
      platformRouteFactory.build({ destination: '11.0.0.0/8' }),
      routeFactory.build({
        destination: '12.0.0.0/8',
        ip_prefix_is_managed: true,
      }),
    ];
    for (const destination of ['11.0.0.0/8', '12.0.0.0/8', '11.1.0.0/16']) {
      expect(getECMPRoutes(routes, destination)).toEqual([]);
      expect(getOverlappingRoutes(routes, destination)).toEqual([]);
    }
  });

  it('trims destinations and excludes the edited route from overlap', () => {
    const route = routeFactory.build({ destination: '14.1.0.0/16' });
    expect(getECMPRoutes([route], ' 14.1.0.0/16 ')).toEqual([route]);
    expect(getOverlappingRoutes([route], ' 14.0.0.0/8 ')).toEqual([route]);
    expect(getOverlappingRoutes([route], '14.0.0.0/8', route.id)).toEqual([]);
  });

  it.each([
    ['2001:db8::/32', '2001:db8:1::/48'],
    ['2001:db8:1::/48', '2001:db8::/32'],
  ])('detects IPv6 overlap between %s and %s', (existing, destination) => {
    expect(
      getOverlappingRoutes(
        [routeFactory.build({ destination: existing })],
        destination
      )
    ).toHaveLength(1);
  });

  it('treats equivalent IPv6 CIDR spellings as ECMP, not overlap', () => {
    const route = routeFactory.build({ destination: '2001:db8::/32' });

    expect(getECMPRoutes([route], '2001:0db8::/32')).toEqual([route]);
    expect(getOverlappingRoutes([route], '2001:0db8::/32')).toEqual([]);
  });
});

describe('getECMPWarningMessage', () => {
  it('includes the route count and VPN gateway names', () => {
    expect(
      getECMPWarningMessage(
        [456, 457].map((nexthop, index) =>
          routeFactory.build({
            nexthop,
            nexthop_label: `vpn-gateway-${index + 1}`,
            nexthop_type: 'vpn_gateway_id',
          })
        )
      )
    ).toBe(
      "This destination already has 2 routes using VPN Gateway (vpn-gateway-1, vpn-gateway-2). Select Nexthop Type as VPN Gateway to add another to this ECMP group, using a different instance. Any other Nexthop Type won't be accepted."
    );
  });

  it('handles a single unnamed VPN gateway and no matching routes', () => {
    expect(getECMPWarningMessage([])).toBeNull();
    expect(
      getECMPWarningMessage([
        routeFactory.build({
          nexthop: 456,
          nexthop_label: null,
          nexthop_type: 'vpn_gateway_id',
        }),
      ])
    ).toContain('1 route using VPN Gateway (VPN Gateway 456)');
  });

  it.each(['interface_id', 'blackhole', 'internet_gateway'] as const)(
    'does not show an ECMP banner for existing %s routes',
    (nexthopType) => {
      expect(
        getECMPWarningMessage([
          routeFactory.build({ nexthop_type: nexthopType }),
        ])
      ).toBeNull();
    }
  );

  it('does not show an ECMP banner for mixed nexthop types', () => {
    expect(
      getECMPWarningMessage([
        routeFactory.build({ nexthop_type: 'vpn_gateway_id' }),
        routeFactory.build({ nexthop_type: 'interface_id' }),
      ])
    ).toBeNull();
  });
});
