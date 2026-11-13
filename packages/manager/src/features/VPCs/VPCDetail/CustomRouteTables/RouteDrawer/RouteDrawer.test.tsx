import { toast } from '@akamai/cds-components/notification-toast';
import { act, fireEvent, waitFor } from '@testing-library/react';
import * as React from 'react';

import { platformRouteFactory, routeFactory, vpcFactory } from 'src/factories';
import { http, HttpResponse, server } from 'src/mocks/testServer';
import { renderWithTheme } from 'src/utilities/testHelpers';

import { RouteDrawer } from './RouteDrawer';

import type { EditableRoute } from '../utilities';

const mocks = vi.hoisted(() => ({
  error: null as null | { reason: string }[],
  mutate: vi.fn(),
  reset: vi.fn(),
}));

vi.mock('@akamai/cds-components/notification-toast', () => ({
  toast: { open: vi.fn() },
}));

vi.mock('@linode/queries', async () => ({
  ...(await vi.importActual('@linode/queries')),
  useAllLinodesQuery: () => ({
    data: [
      { id: 1, label: 'linode-web-01' },
      { id: 2, label: 'linode-db-01' },
    ],
    isLoading: false,
  }),
  useCreateRouteMutation: () => ({
    error: mocks.error,
    isPending: false,
    mutateAsync: mocks.mutate,
    reset: mocks.reset,
  }),
  useUpdateRouteMutation: () => ({
    error: mocks.error,
    isPending: false,
    mutateAsync: mocks.mutate,
    reset: mocks.reset,
  }),
  useVPCIPsQuery: () => ({
    data: [
      { active: true, address: '10.0.0.2', interface_id: 100, linode_id: 1 },
      { active: true, address: '10.0.0.3', interface_id: 200, linode_id: 2 },
      { active: false, address: '10.0.0.4', interface_id: 300, linode_id: 2 },
    ],
    isLoading: false,
  }),
}));

const onClose = vi.fn();
const routes = [
  platformRouteFactory.build({ destination: '10.0.0.0/16' }),
  ...routeFactory.buildList(10, {
    nexthop: 100,
    nexthop_type: 'interface_id',
  }),
];
const props = {
  onClose,
  open: true,
  routeTableId: 5,
  routes,
  vpc: vpcFactory.build({ id: 1 }),
};

type CdsHost = HTMLElement & { disabled?: boolean; open?: boolean };
type CdsSelect = CdsHost & {
  items: { label: string; value: number | string }[];
};

const getHost = (attribute: string) => {
  const host = document.querySelector<CdsHost>(`[${attribute}]`);
  if (!host) throw new Error(`${attribute} not found`);
  return host;
};

const dispatch = async (host: HTMLElement, type: string, detail?: unknown) => {
  await act(async () => {
    host.dispatchEvent(
      new CustomEvent(type, { bubbles: true, composed: true, detail })
    );
  });
};

const typeInto = async (attribute: string, value: string) => {
  await dispatch(getHost(attribute), 'change', value);
  await dispatch(getHost(attribute), 'blurred');
};

const selectItem = async (attribute: string, label: string) => {
  const host = getHost(attribute) as CdsSelect;
  const item = host.items.find((option) => option.label === label);
  if (!item) throw new Error(`Option "${label}" not found`);
  await dispatch(host, 'change', item);
};

const fillForm = async (nexthopType: string) => {
  await typeInto('data-qa-route-label', 'rt-web-01');
  await typeInto('data-qa-route-destination', '192.0.2.0/24');
  await selectItem('data-qa-route-nexthop-type', nexthopType);
};

const submit = async () => {
  await act(async () => {
    fireEvent.submit(document.querySelector('cds-drawer form')!);
  });
};

const errors = () =>
  Array.from(
    document.querySelectorAll('cds-form-error'),
    (error) => error.textContent ?? ''
  );

const submitButton = () => getHost('data-testid="create-route-drawer-button"');

describe('RouteDrawer', () => {
  beforeEach(() => {
    server.use(
      http.get('*/networking/routetables/5/routes', () =>
        HttpResponse.json({
          data: routes.slice(1),
          page: 1,
          pages: 1,
          results: 10,
        })
      )
    );
    mocks.error = null;
    vi.mocked(toast.open).mockClear();
    mocks.mutate.mockReset();
    mocks.mutate.mockResolvedValue(undefined);
    mocks.reset.mockClear();
    onClose.mockClear();
  });

  it('starts with disabled nexthop and submit', () => {
    renderWithTheme(<RouteDrawer {...props} />);

    expect(getHost('data-qa-route-nexthop').disabled).toBe(true);
    expect(submitButton().disabled).toBe(true);

    const typeSelect = getHost('data-qa-route-nexthop-type') as CdsSelect;
    expect(typeSelect.items.map((item) => item.value)).toEqual([
      'blackhole',
      'interface_id',
      'internet_gateway',
    ]);
  });

  it('validates required fields', async () => {
    renderWithTheme(<RouteDrawer {...props} />);

    await typeInto('data-qa-route-label', 'rt-web-01');
    await submit();

    await waitFor(() => {
      expect(errors()).toContain('Destination is required.');
    });
    expect(errors()).toContain('Nexthop type is required.');
    expect(mocks.mutate).not.toHaveBeenCalled();
  });

  it('clears the nexthop type error when a type is selected after clearing', async () => {
    renderWithTheme(<RouteDrawer {...props} />);

    await selectItem('data-qa-route-nexthop-type', 'Blackhole');
    await dispatch(getHost('data-qa-route-nexthop-type'), 'change');
    await dispatch(getHost('data-qa-route-nexthop-type'), 'blur');

    await waitFor(() =>
      expect(errors()).toContain('Nexthop type is required.')
    );

    await selectItem('data-qa-route-nexthop-type', 'Blackhole');

    await waitFor(() =>
      expect(errors()).not.toContain('Nexthop type is required.')
    );
  });

  it('rejects destinations inside the VPC prefix', async () => {
    renderWithTheme(<RouteDrawer {...props} />);

    await typeInto('data-qa-route-destination', '10.0.1.0/24');

    await waitFor(() =>
      expect(
        errors().some((error) => error.includes('VPC top-level prefix'))
      ).toBe(true)
    );
  });

  it('blocks an interface that already has 10 routes', async () => {
    renderWithTheme(<RouteDrawer {...props} />);

    await fillForm('Linode Interface');
    await selectItem('data-qa-route-nexthop', 'linode-web-01 (10.0.0.2)');

    await waitFor(() => expect(submitButton().disabled).toBe(true));
    expect(
      errors().some((error) => error.includes('Next-hop limit reached'))
    ).toBe(true);

    await selectItem('data-qa-route-nexthop', 'linode-db-01 (10.0.0.3)');
    await waitFor(() => expect(submitButton().disabled).toBe(false));
  });

  it('does not block editing a route that already uses a full interface', async () => {
    const route: EditableRoute = {
      ...routeFactory.build({ nexthop: 100, nexthop_type: 'interface_id' }),
      nexthop_is_managed: false,
      nexthop_type: 'interface_id',
    };
    renderWithTheme(<RouteDrawer {...props} mode="edit" route={route} />);

    await waitFor(() =>
      expect(getHost('data-qa-route-nexthop').disabled).toBe(false)
    );
    expect(
      errors().some((error) => error.includes('Next-hop limit reached'))
    ).toBe(false);

    await selectItem('data-qa-route-nexthop', 'linode-db-01 (10.0.0.3)');
    await waitFor(() => expect(submitButton().disabled).toBe(false));
  });

  it('sends an empty description when clearing it in edit mode', async () => {
    const route: EditableRoute = {
      ...routeFactory.build({
        description: 'old description',
        nexthop: 100,
        nexthop_type: 'interface_id',
      }),
      nexthop_is_managed: false,
      nexthop_type: 'interface_id',
    };
    renderWithTheme(<RouteDrawer {...props} mode="edit" route={route} />);

    await typeInto('data-qa-route-description', '');
    await waitFor(() => expect(submitButton().disabled).toBe(false));
    await submit();

    await waitFor(() =>
      expect(mocks.mutate).toHaveBeenCalledWith(
        expect.objectContaining({ description: '' })
      )
    );
  });

  it('creates an interface route, shows a success toast, and resets and closes the drawer', async () => {
    const Drawer = () => {
      const [open, setOpen] = React.useState(true);

      return (
        <RouteDrawer
          {...props}
          onClose={() => {
            onClose();
            setOpen(false);
          }}
          open={open}
        />
      );
    };
    renderWithTheme(<Drawer />);

    await fillForm('Linode Interface');
    await selectItem('data-qa-route-nexthop', 'linode-db-01 (10.0.0.3)');
    await waitFor(() => expect(submitButton().disabled).toBe(false));
    await submit();

    await waitFor(() =>
      expect(mocks.mutate).toHaveBeenCalledWith({
        destination: '192.0.2.0/24',
        label: 'rt-web-01',
        nexthop: 200,
        nexthop_type: 'interface_id',
      })
    );
    expect(onClose).toHaveBeenCalledOnce();
    expect(getHost('data-testid="create-route-drawer"').open).toBe(false);
    expect(toast.open).toHaveBeenCalledWith({
      text: 'Route added successfully.',
      type: 'success',
    });
    expect(mocks.reset).toHaveBeenCalledOnce();
    expect(
      (getHost('data-qa-route-label') as CdsHost & { value: string }).value
    ).toBe('');
  });

  it.each([
    ['Blackhole', 'blackhole'],
    ['Internet Gateway', 'internet_gateway'],
  ])('creates a %s route without nexthop', async (label, type) => {
    renderWithTheme(<RouteDrawer {...props} />);

    await fillForm(label);
    expect(getHost('data-qa-route-nexthop').disabled).toBe(true);
    await submit();

    await waitFor(() =>
      expect(mocks.mutate).toHaveBeenCalledWith({
        destination: '192.0.2.0/24',
        label: 'rt-web-01',
        nexthop_type: type,
      })
    );
  });
});
