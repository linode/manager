import { fireEvent, screen } from '@testing-library/react';
import * as React from 'react';

import { platformRouteFactory, routeFactory } from 'src/factories/routeTables';
import { renderWithTheme } from 'src/utilities/testHelpers';

import { RouteActionMenu } from './RouteActionMenu';

const queryMocks = vi.hoisted(() => ({
  useBreakpoint: vi.fn().mockReturnValue(true),
}));

vi.mock('src/features/VPCs/hooks/useBreakpoint', async () => ({
  ...(await vi.importActual('src/features/VPCs/hooks/useBreakpoint')),
  useBreakpoint: queryMocks.useBreakpoint,
}));

const handleDeleteRoute = vi.fn();
const handleEditRoute = vi.fn();

const renderMenu = (route = routeFactory.build({ label: 'custom-route' })) =>
  renderWithTheme(
    <RouteActionMenu
      handleDeleteRoute={handleDeleteRoute}
      handleEditRoute={handleEditRoute}
      route={route}
    />
  );

describe('RouteActionMenu', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    queryMocks.useBreakpoint.mockReturnValue(true);
  });

  it('shows a lock icon instead of actions for platform-managed routes', () => {
    const { container } = renderMenu(platformRouteFactory.build());

    expect(container.querySelector('cds-tooltip')).toBeInTheDocument();
    expect(container.querySelector('cds-button')).not.toBeInTheDocument();
    expect(screen.queryByTestId('route-action-menu')).not.toBeInTheDocument();
  });

  it('shows a lock for managed routes even with an interface nexthop', () => {
    renderMenu(routeFactory.build({ nexthop_is_managed: true }));

    expect(screen.queryByTestId('route-action-menu')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Edit Route')).not.toBeInTheDocument();
  });

  it('allows actions for an unmanaged VPN Gateway route', () => {
    const route = routeFactory.build({ nexthop_type: 'vpn_gateway_id' });
    renderMenu(route);

    fireEvent.click(screen.getByLabelText('Edit Route'));
    fireEvent.click(screen.getByLabelText('Delete Route'));
    expect(handleEditRoute).toHaveBeenCalledWith(route);
    expect(handleDeleteRoute).toHaveBeenCalledWith(route);
  });

  it('renders edit and delete buttons on larger screens', () => {
    renderMenu();

    expect(screen.getByLabelText('Edit Route')).toBeInTheDocument();
    expect(screen.getByLabelText('Delete Route')).toBeInTheDocument();
    expect(screen.getByTestId('route-action-menu')).toBeInTheDocument();
  });

  it('calls the handlers with the route when buttons are clicked', () => {
    const route = routeFactory.build({ label: 'custom-route' });
    renderMenu(route);

    fireEvent.click(screen.getByLabelText('Edit Route'));
    fireEvent.click(screen.getByLabelText('Delete Route'));

    expect(handleEditRoute).toHaveBeenCalledWith(route);
    expect(handleDeleteRoute).toHaveBeenCalledWith(route);
  });

  it('renders an action menu on small screens', () => {
    queryMocks.useBreakpoint.mockReturnValue(false);

    renderMenu();

    const menu = screen.getByTestId('route-action-menu');
    expect(menu).toHaveAttribute(
      'aria-label',
      'Action menu for route custom-route'
    );
    expect(screen.getByTestId('Edit Route')).toBeInTheDocument();
    expect(screen.getByTestId('Delete Route')).toBeInTheDocument();
    expect(screen.queryByLabelText('Edit Route')).not.toBeInTheDocument();
  });

  it('calls the handlers with the route when menu items are selected', () => {
    queryMocks.useBreakpoint.mockReturnValue(false);
    const route = routeFactory.build({ label: 'custom-route' });
    renderMenu(route);

    fireEvent(screen.getByTestId('Edit Route'), new CustomEvent('selected'));
    fireEvent(screen.getByTestId('Delete Route'), new CustomEvent('selected'));

    expect(handleEditRoute).toHaveBeenCalledWith(route);
    expect(handleDeleteRoute).toHaveBeenCalledWith(route);
  });
});
