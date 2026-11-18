import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import * as React from 'react';

import { platformRouteFactory, routeFactory, vpcFactory } from 'src/factories';
import { mockMatchMedia, renderWithTheme } from 'src/utilities/testHelpers';

import { RoutesTable } from './RoutesTable';

import type { Route } from '@linode/api-v4';

const ROUTE_TABLE_ID = 7;
const VPC_ID = 1;

const ORDER_FILTER = { '+order': 'asc', '+order_by': 'label' };

const queryMocks = vi.hoisted(() => ({
  handleOrderChange: vi.fn(),
  handlePageChange: vi.fn(),
  useGetRoutesQuery: vi.fn().mockReturnValue({}),
  useVPCQuery: vi.fn(),
}));

vi.mock('@linode/queries', async () => {
  const actual = await vi.importActual('@linode/queries');
  return {
    ...actual,
    useGetRoutesQuery: queryMocks.useGetRoutesQuery,
    useVPCQuery: queryMocks.useVPCQuery,
  };
});

vi.mock('src/hooks/usePaginationV2', () => ({
  usePaginationV2: () => ({
    handlePageChange: queryMocks.handlePageChange,
    handlePageSizeChange: vi.fn(),
    page: 1,
    pageSize: 25,
  }),
}));

vi.mock('src/hooks/useOrderV2', () => ({
  useOrderV2: () => ({
    handleOrderChange: queryMocks.handleOrderChange,
    order: 'asc',
    orderBy: 'label',
  }),
}));

vi.mock('./RouteDrawer/RouteDrawer', () => ({
  RouteDrawer: ({
    mode = 'create',
    open,
  }: {
    mode?: 'create' | 'edit';
    open: boolean;
  }) => (open ? <div data-testid={`route-drawer-${mode}`} /> : null),
}));

beforeAll(() => mockMatchMedia());

const mockRoutesResponse = (routes: Route[]) =>
  queryMocks.useGetRoutesQuery.mockReturnValue({
    data: { data: routes, page: 1, pages: 1, results: routes.length },
    error: null,
    isLoading: false,
  });

const getLastRoutesFilter = () =>
  queryMocks.useGetRoutesQuery.mock.lastCall?.[2];

const dispatchChange = (element: Element | null, detail: unknown) =>
  act(() => {
    element!.dispatchEvent(
      new CustomEvent('change', { bubbles: true, detail })
    );
  });

describe('RoutesTable', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRoutesResponse([]);
    queryMocks.useVPCQuery.mockReturnValue({
      data: vpcFactory.build({ id: VPC_ID }),
    });
  });

  it('renders the routes returned by the API', () => {
    mockRoutesResponse([
      platformRouteFactory.build({ id: 1, label: 'vpc-top-level' }),
      routeFactory.build({
        destination: '172.16.0.0/24',
        id: 2,
        label: 'custom',
      }),
    ]);

    renderWithTheme(
      <RoutesTable routeTableId={ROUTE_TABLE_ID} vpcId={VPC_ID} />
    );

    expect(screen.getByText('vpc-top-level')).toBeVisible();
    expect(screen.getByText('custom')).toBeVisible();
    expect(screen.getByText('172.16.0.0/24')).toBeVisible();
  });

  it('fetches routes for the route table with pagination and order params', () => {
    renderWithTheme(
      <RoutesTable routeTableId={ROUTE_TABLE_ID} vpcId={VPC_ID} />
    );

    expect(queryMocks.useGetRoutesQuery).toHaveBeenLastCalledWith(
      ROUTE_TABLE_ID,
      { page: 1, page_size: 25 },
      ORDER_FILTER
    );
  });

  it('toggles the label sort order when the Label header is clicked', () => {
    const { container } = renderWithTheme(
      <RoutesTable routeTableId={ROUTE_TABLE_ID} vpcId={VPC_ID} />
    );

    act(() => {
      container
        .querySelector('cds-table-header-cell')!
        .dispatchEvent(new CustomEvent('sort', { bubbles: true }));
    });

    expect(queryMocks.handleOrderChange).toHaveBeenCalledWith('label', 'desc');
  });

  it('shows a loading row while routes are loading', () => {
    queryMocks.useGetRoutesQuery.mockReturnValue({
      data: undefined,
      error: null,
      isLoading: true,
    });

    renderWithTheme(
      <RoutesTable routeTableId={ROUTE_TABLE_ID} vpcId={VPC_ID} />
    );

    expect(screen.getByTestId('table-row-loading')).toBeInTheDocument();
  });

  it('shows the error state when routes fail to load', () => {
    queryMocks.useGetRoutesQuery.mockReturnValue({
      data: undefined,
      error: [{ reason: 'Something went wrong' }],
      isLoading: false,
    });

    const { container } = renderWithTheme(
      <RoutesTable routeTableId={ROUTE_TABLE_ID} vpcId={VPC_ID} />
    );

    expect(screen.getByTestId('table-row-error')).toBeInTheDocument();
    expect(container.querySelector('cds-search-field')).toBeInTheDocument();
    expect(container.querySelector('cds-select')).toBeInTheDocument();
    expect(container.querySelector('cds-switch')).toBeInTheDocument();
  });

  it('filters out platform-managed routes when the switch is turned on', async () => {
    const { container } = renderWithTheme(
      <RoutesTable routeTableId={ROUTE_TABLE_ID} vpcId={VPC_ID} />
    );

    await dispatchChange(container.querySelector('cds-switch'), true);

    expect(getLastRoutesFilter()).toEqual({
      ...ORDER_FILTER,
      nexthop_is_managed: false,
    });
    expect(queryMocks.handlePageChange).toHaveBeenCalledWith(1);
  });

  it('shows the custom routes zero state and hides pagination when no custom routes exist', async () => {
    const { container } = renderWithTheme(
      <RoutesTable routeTableId={ROUTE_TABLE_ID} vpcId={VPC_ID} />
    );

    await dispatchChange(container.querySelector('cds-switch'), true);

    expect(
      screen.getByTestId('table-row-no-custom-routes')
    ).toBeInTheDocument();
    expect(container.querySelector('cds-pagination')).not.toBeInTheDocument();

    fireEvent.click(screen.getByText('Add your first route'));

    await waitFor(() =>
      expect(screen.getByTestId('route-drawer-create')).toBeVisible()
    );
  });

  it('does not show the custom routes zero state when the switch is off', () => {
    const { container } = renderWithTheme(
      <RoutesTable routeTableId={ROUTE_TABLE_ID} vpcId={VPC_ID} />
    );

    expect(
      screen.queryByTestId('table-row-no-custom-routes')
    ).not.toBeInTheDocument();
    expect(container.querySelector('cds-pagination')).toBeInTheDocument();
  });

  it('filters by the selected nexthop type', async () => {
    const { container } = renderWithTheme(
      <RoutesTable routeTableId={ROUTE_TABLE_ID} vpcId={VPC_ID} />
    );

    await dispatchChange(container.querySelector('cds-select'), {
      label: 'VPN Gateway',
      value: 'vpn_gateway_id',
    });

    expect(getLastRoutesFilter()).toEqual({
      ...ORDER_FILTER,
      nexthop_type: 'vpn_gateway_id',
    });
    expect(queryMocks.handlePageChange).toHaveBeenCalledWith(1);
  });

  it('falls back to all nexthop types when the select is cleared', async () => {
    const { container } = renderWithTheme(
      <RoutesTable routeTableId={ROUTE_TABLE_ID} vpcId={VPC_ID} />
    );
    const select = container.querySelector('cds-select');

    await dispatchChange(select, {
      label: 'Blackhole',
      value: 'blackhole',
    });
    await dispatchChange(select, null);

    expect(getLastRoutesFilter()).toEqual(ORDER_FILTER);
  });

  it('shows a no-match message when the selected type has no routes', async () => {
    const { container } = renderWithTheme(
      <RoutesTable routeTableId={ROUTE_TABLE_ID} vpcId={VPC_ID} />
    );

    await dispatchChange(container.querySelector('cds-select'), {
      label: 'Blackhole',
      value: 'blackhole',
    });

    expect(screen.getByText('No routes match your filters.')).toBeVisible();
  });

  it('prefers the no-match message over the custom routes zero state', async () => {
    const { container } = renderWithTheme(
      <RoutesTable routeTableId={ROUTE_TABLE_ID} vpcId={VPC_ID} />
    );

    await dispatchChange(container.querySelector('cds-switch'), true);
    await dispatchChange(container.querySelector('cds-select'), {
      label: 'Blackhole',
      value: 'blackhole',
    });

    expect(screen.getByText('No routes match your filters.')).toBeVisible();
    expect(
      screen.queryByTestId('table-row-no-custom-routes')
    ).not.toBeInTheDocument();
  });

  it('searches by label, destination and matching nexthop types', async () => {
    const { container } = renderWithTheme(
      <RoutesTable routeTableId={ROUTE_TABLE_ID} vpcId={VPC_ID} />
    );

    await dispatchChange(container.querySelector('cds-search-field'), {
      value: ' vpn ',
    });

    await waitFor(() =>
      expect(getLastRoutesFilter()).toEqual({
        ...ORDER_FILTER,
        '+or': [
          { label: { '+contains': 'vpn' } },
          { destination: { '+contains': 'vpn' } },
          { nexthop_type: 'vpn_gateway_id' },
        ],
      })
    );
    expect(queryMocks.handlePageChange).toHaveBeenCalledWith(1);
  });

  it('combines search, type and platform route filters', async () => {
    const { container } = renderWithTheme(
      <RoutesTable routeTableId={ROUTE_TABLE_ID} vpcId={VPC_ID} />
    );

    await dispatchChange(container.querySelector('cds-switch'), true);
    await dispatchChange(container.querySelector('cds-select'), {
      label: 'Linode Interface',
      value: 'interface_id',
    });
    await dispatchChange(container.querySelector('cds-search-field'), {
      value: '10.0',
    });

    await waitFor(() =>
      expect(getLastRoutesFilter()).toEqual({
        ...ORDER_FILTER,
        '+or': [
          { label: { '+contains': '10.0' } },
          { destination: { '+contains': '10.0' } },
        ],
        nexthop_is_managed: false,
        nexthop_type: 'interface_id',
      })
    );
  });
});
