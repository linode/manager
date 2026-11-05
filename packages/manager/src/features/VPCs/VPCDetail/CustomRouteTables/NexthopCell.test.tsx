import { screen } from '@testing-library/react';
import * as React from 'react';

import { platformRouteFactory, routeFactory } from 'src/factories/routeTables';
import { renderWithTheme } from 'src/utilities/testHelpers';

import { NexthopCell } from './NexthopCell';

describe('NexthopCell', () => {
  it('links an interface nexthop to the Linode metrics page', () => {
    const route = routeFactory.build({
      nexthop: 123,
      nexthop_label: 'my-linode',
      nexthop_type: 'interface_id',
    });

    renderWithTheme(<NexthopCell route={route} />);

    expect(screen.getByRole('link', { name: 'my-linode' })).toHaveAttribute(
      'href',
      '/linodes/123/metrics'
    );
  });

  it('links a VPN gateway nexthop to the VPN gateway page', () => {
    const route = routeFactory.build({
      nexthop: 456,
      nexthop_label: 'my-vpn-gateway',
      nexthop_type: 'vpn_gateway_id',
    });

    renderWithTheme(<NexthopCell route={route} />);

    expect(
      screen.getByRole('link', { name: 'my-vpn-gateway' })
    ).toHaveAttribute('href', '/vpn-gateways/456');
  });

  it.each([
    ['blackhole', 'Blackhole'],
    ['internet_gateway', 'Internet Gateway'],
  ] as const)(
    'renders plain text without a link for a %s nexthop',
    (nexthopType, expectedText) => {
      const route = routeFactory.build({
        nexthop: null,
        nexthop_label: null,
        nexthop_type: nexthopType,
      });

      renderWithTheme(<NexthopCell route={route} />);

      expect(screen.getByText(expectedText)).toBeVisible();
      expect(screen.queryByRole('link')).not.toBeInTheDocument();
    }
  );

  it('renders plain text without a link for a local nexthop', () => {
    renderWithTheme(<NexthopCell route={platformRouteFactory.build()} />);

    expect(screen.getByText('VPC local delivery')).toBeVisible();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('falls back to the type name when an interface nexthop has no id', () => {
    const route = routeFactory.build({
      nexthop: null,
      nexthop_label: null,
      nexthop_type: 'interface_id',
    });

    renderWithTheme(<NexthopCell route={route} />);

    expect(screen.getByText('Linode Interface')).toBeVisible();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});
