import { describe, expect, it } from 'vitest';

import {
  getFormattedNextHopType,
  getNexthopBadgeColor,
  getNexthopField,
} from './utilities';

describe('getFormattedNextHopType', () => {
  it('returns a readable label for each nexthop type', () => {
    expect(getFormattedNextHopType('blackhole')).toBe('Blackhole');
    expect(getFormattedNextHopType('interface_id')).toBe('Linode Interface');
    expect(getFormattedNextHopType('internet_gateway')).toBe(
      'Internet Gateway'
    );
    expect(getFormattedNextHopType('local')).toBe('Local');
    expect(getFormattedNextHopType('vpn_gateway_id')).toBe('VPN Gateway');
  });
});

describe('getNexthopBadgeColor', () => {
  it('returns amber for blackhole', () => {
    expect(getNexthopBadgeColor('blackhole')).toBe('amber');
  });

  it('returns violet for internet_gateway', () => {
    expect(getNexthopBadgeColor('internet_gateway')).toBe('violet');
  });

  it('returns neutral for other types', () => {
    expect(getNexthopBadgeColor('interface_id')).toBe('neutral');
    expect(getNexthopBadgeColor('local')).toBe('neutral');
    expect(getNexthopBadgeColor('vpn_gateway_id')).toBe('neutral');
  });
});

describe('getNexthopField', () => {
  it('returns a Linode metrics link for interface_id', () => {
    expect(getNexthopField('interface_id', 123, 'my-linode')).toEqual({
      text: 'my-linode',
      url: '/linodes/123/metrics',
    });
  });

  it('returns a VPN gateway link for vpn_gateway_id', () => {
    expect(getNexthopField('vpn_gateway_id', 456, 'my-vpn')).toEqual({
      text: 'my-vpn',
      url: '/vpn-gateways/456',
    });
  });

  it('returns text without a link when nexthop is null', () => {
    expect(getNexthopField('interface_id', null, 'my-linode')).toEqual({
      text: 'Linode Interface',
    });
    expect(getNexthopField('vpn_gateway_id', null, 'my-vpn')).toEqual({
      text: 'VPN Gateway',
    });
  });

  it('returns text without a link for non-linkable types', () => {
    expect(getNexthopField('blackhole', null, '')).toEqual({
      text: 'Blackhole',
    });
    expect(getNexthopField('internet_gateway', null, '')).toEqual({
      text: 'Internet Gateway',
    });
    expect(getNexthopField('local', null, '')).toEqual({
      text: 'VPC local delivery',
    });
  });
});
