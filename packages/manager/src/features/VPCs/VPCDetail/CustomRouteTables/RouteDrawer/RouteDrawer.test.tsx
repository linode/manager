import { toast } from '@akamai/cds-components/notification-toast';
import { getRoutes, getVPC } from '@linode/api-v4';
import { useGetRoutesQuery } from '@linode/queries';
import { act, fireEvent, waitFor } from '@testing-library/react';
import * as React from 'react';

import { platformRouteFactory, routeFactory, vpcFactory } from 'src/factories';
import {
  ECMP_DIFFERENT_NEXTHOP_TYPES,
  ECMP_UNSUPPORTED_EXISTING_TYPE,
  ECMP_UNSUPPORTED_INTERFACE,
  OVERLAP_WARNING_PRECEDENCE,
} from 'src/features/VPCs/constants';
import { http, HttpResponse, server } from 'src/mocks/testServer';
import { renderWithTheme } from 'src/utilities/testHelpers';

import { RouteDrawer } from './RouteDrawer';

import type { EditableRoute } from '../utilities';
import type { Route } from '@linode/api-v4';

const mocks = vi.hoisted(() => ({
  error: null as null | { reason: string }[],
  isInterfacesLoading: false,
  isVPCIPsError: false,
  isLinodesError: false,
  isRoutesError: false,
  isRoutesPending: false,
  mutate: vi.fn(),
  routes: [] as Route[],
  useAllRoutesQuery: vi.fn(),
  reset: vi.fn(),
  useCreateRouteMutation: vi.fn(),
  vpcIPs: [
    {
      active: true,
      address: '10.0.0.2',
      config_id: null,
      interface_id: 100,
      linode_id: 1,
    },
    {
      active: true,
      address: '10.0.0.5',
      config_id: null,
      interface_id: 101,
      linode_id: 1,
    },
    {
      active: true,
      address: '10.0.0.3',
      config_id: null,
      interface_id: 200,
      linode_id: 2,
    },
    {
      active: false,
      address: '10.0.0.4',
      config_id: null,
      interface_id: 300,
      linode_id: 2,
    },
    {
      active: true,
      address: '10.0.0.6',
      config_id: 456,
      interface_id: 400,
      linode_id: 1,
    },
  ],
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
    isError: mocks.isLinodesError,
  }),
  useAllRoutesQuery: mocks.useAllRoutesQuery,
  useCreateRouteMutation: mocks.useCreateRouteMutation,
  useUpdateRouteMutation: () => ({
    error: mocks.error,
    isPending: false,
    mutateAsync: mocks.mutate,
    reset: mocks.reset,
  }),
  useVPCIPsQuery: () => ({
    data: mocks.vpcIPs,
    isLoading: mocks.isInterfacesLoading,
    isError: mocks.isVPCIPsError,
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
  vpc: vpcFactory.build({ id: 1, ipv6: [] }),
};

type CdsHost = HTMLElement & { disabled?: boolean; open?: boolean };
type CdsSelect = CdsHost & {
  items: { label: string; value: number | string }[];
  noItemsLabel: string;
  selected: null | { label: string; value: number | string };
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

const fillValidForm = async () => {
  await fillForm('Linode Interface');
  await selectItem('data-qa-route-nexthop', 'linode-db-01 (200)');
};

const submit = async () => {
  await act(async () => {
    fireEvent.submit(document.querySelector('cds-drawer form')!);
  });
};

/**
 * Renders the drawer with a `refresh` that re-renders it in place, so a test
 * can change `mocks` and see the result without losing the form state.
 * (`rerender` from `renderWithTheme` remounts with new providers.)
 */
const renderRefreshableDrawer = () => {
  let forceRender = () => {};
  const Drawer = () => {
    const [, increment] = React.useReducer((value: number) => value + 1, 0);
    forceRender = increment;
    return <RouteDrawer {...props} />;
  };
  const utils = renderWithTheme(<Drawer />);
  return {
    ...utils,
    refresh: () =>
      act(async () => {
        forceRender();
      }),
  };
};

const errors = () =>
  Array.from(
    document.querySelectorAll('cds-form-error'),
    (error) => error.textContent ?? ''
  );

const submitButton = () => getHost('data-testid="create-route-drawer-button"');
const fieldError = (attribute: string) =>
  getHost(attribute).parentElement?.querySelector('cds-form-error')
    ?.textContent;
const banner = () =>
  document.querySelector<HTMLElement & { text: string; type: string }>(
    'cds-notification-banner'
  );
const genericQueryError = 'Something went wrong. Please try again later.';

const conflictRoutes = [
  routeFactory.build({
    destination: '11.0.0.0/8',
    nexthop: 100,
    nexthop_type: 'interface_id',
  }),
  ...[3215, 3216].map((nexthop, index) =>
    routeFactory.build({
      destination: '12.0.0.0/8',
      nexthop,
      nexthop_label: `vpn-gateway-${index + 1}`,
      nexthop_type: 'vpn_gateway_id',
    })
  ),
  routeFactory.build({
    destination: '14.1.0.0/16',
    nexthop: 200,
    nexthop_type: 'interface_id',
  }),
];

describe('RouteDrawer', () => {
  beforeEach(() => {
    mocks.error = null;
    mocks.isInterfacesLoading = false;
    mocks.isVPCIPsError = false;
    mocks.isLinodesError = false;
    mocks.isRoutesError = false;
    mocks.isRoutesPending = false;
    mocks.routes = routes;
    mocks.useAllRoutesQuery.mockReset();
    mocks.useAllRoutesQuery.mockImplementation(() => ({
      data: mocks.routes,
      isError: mocks.isRoutesError,
      isPending: mocks.isRoutesPending,
    }));
    mocks.useCreateRouteMutation.mockReset();
    mocks.useCreateRouteMutation.mockReturnValue({
      error: mocks.error,
      isPending: false,
      mutateAsync: mocks.mutate,
      reset: mocks.reset,
    });
    vi.mocked(toast.open).mockClear();
    mocks.mutate.mockReset();
    mocks.mutate.mockResolvedValue({});
    mocks.reset.mockClear();
    onClose.mockClear();
  });

  it('starts with disabled nexthop and submit', () => {
    renderWithTheme(<RouteDrawer {...props} />);

    expect(getHost('data-qa-route-nexthop').disabled).toBe(true);
    expect(submitButton().disabled).toBe(true);

    const typeSelect = getHost('data-qa-route-nexthop-type') as CdsSelect;
    expect(typeSelect.items.map((item) => item.value)).toEqual([
      'interface_id',
      'vpn_gateway_id',
    ]);
  });

  it('shows supported Linode Interfaces with distinct interface IDs and excludes legacy config interfaces', async () => {
    renderWithTheme(<RouteDrawer {...props} />);
    await selectItem('data-qa-route-nexthop-type', 'Linode Interface');

    const nexthopSelect = getHost('data-qa-route-nexthop') as CdsSelect;
    expect(nexthopSelect.items).toEqual([
      { label: 'linode-web-01 (100)', value: 100 },
      { label: 'linode-web-01 (101)', value: 101 },
      { label: 'linode-db-01 (200)', value: 200 },
    ]);
  });

  it.each([
    ['VPC IPs', 'isVPCIPsError'],
    ['Linodes', 'isLinodesError'],
    ['routes', 'isRoutesError'],
  ] as const)(
    'replaces the form with a generic error when the %s query fails',
    (_query, errorFlag) => {
      mocks[errorFlag] = true;
      renderWithTheme(<RouteDrawer {...props} />);

      expect(banner()?.text).toBe(genericQueryError);
      expect(banner()?.type).toBe('error');
      expect(banner()?.closest('[slot="body"]')).not.toBeNull();
      expect(document.querySelector('cds-drawer form')).toBeNull();
      expect(getHost('data-testid="create-route-drawer"').open).toBe(true);
      expect(
        document.querySelector('cds-drawer [slot="body"] button')
      ).toBeNull();
      expect(onClose).not.toHaveBeenCalled();
    }
  );

  it.each([400, 409, 500])(
    'preserves the form after HTTP %s and allows retry without changing values',
    async (status) => {
      const actualQueries =
        await vi.importActual<typeof import('@linode/queries')>(
          '@linode/queries'
        );
      mocks.useCreateRouteMutation.mockImplementation(
        actualQueries.useCreateRouteMutation
      );
      const reason = `Unable to create route (${status}).`;
      const post = vi.fn();
      server.use(
        http.post('*/networking/routetables/5/routes', async ({ request }) => {
          post(await request.json());
          return post.mock.calls.length === 1
            ? HttpResponse.json({ errors: [{ reason }] }, { status })
            : HttpResponse.json(routeFactory.build());
        })
      );
      renderWithTheme(<RouteDrawer {...props} />);
      await fillValidForm();
      await typeInto('data-qa-route-description', 'Keep this description');
      await waitFor(() => expect(submitButton().disabled).toBe(false));
      await submit();

      await waitFor(() => expect(banner()?.text).toBe(reason));
      expect(banner()?.type).toBe('error');
      expect(banner()?.closest('[slot="body"]')).not.toBeNull();
      expect(getHost('data-testid="create-route-drawer"').open).toBe(true);
      expect(onClose).not.toHaveBeenCalled();
      expect(toast.open).not.toHaveBeenCalled();
      for (const [field, value] of [
        ['label', 'rt-web-01'],
        ['description', 'Keep this description'],
        ['destination', '192.0.2.0/24'],
      ]) {
        expect(
          (getHost(`data-qa-route-${field}`) as CdsHost & { value: string })
            .value
        ).toBe(value);
      }
      expect(
        (getHost('data-qa-route-nexthop-type') as CdsSelect).selected?.value
      ).toBe('interface_id');
      expect(
        (getHost('data-qa-route-nexthop') as CdsSelect).selected?.value
      ).toBe(200);
      await waitFor(() => expect(submitButton().disabled).toBe(false));
      await submit();

      await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
      expect(post).toHaveBeenCalledTimes(2);
      expect(post.mock.calls[1]).toEqual(post.mock.calls[0]);
      expect(banner()).toBeNull();
      expect(
        (getHost('data-qa-route-label') as CdsHost & { value: string }).value
      ).toBe('');
    }
  );

  it('maps HTTP 400 field errors to inputs and resubmits corrected values', async () => {
    const actualQueries =
      await vi.importActual<typeof import('@linode/queries')>(
        '@linode/queries'
      );
    mocks.useCreateRouteMutation.mockImplementation(
      actualQueries.useCreateRouteMutation
    );

    const apiErrors = [
      { field: 'label', reason: 'Label already exists.' },
      { field: 'description', reason: 'Description is not allowed.' },
      { field: 'destination', reason: 'Destination is unavailable.' },
      { field: 'nexthop_type', reason: 'Nexthop type is unavailable.' },
      { field: 'nexthop', reason: 'Interface is unavailable.' },
    ];
    const post = vi.fn();
    server.use(
      http.post('*/networking/routetables/5/routes', async ({ request }) => {
        post(await request.json());
        return post.mock.calls.length === 1
          ? HttpResponse.json({ errors: apiErrors }, { status: 400 })
          : HttpResponse.json(routeFactory.build());
      })
    );

    renderWithTheme(<RouteDrawer {...props} />);
    await fillValidForm();
    await waitFor(() => expect(submitButton().disabled).toBe(false));
    await submit();

    await waitFor(() =>
      expect(banner()?.text).toBe(
        apiErrors.map(({ reason }) => reason).join(' ')
      )
    );
    expect(banner()?.closest('[slot="body"]')).not.toBeNull();
    for (const { field, reason } of apiErrors) {
      expect(fieldError(`data-qa-route-${field.replace('_', '-')}`)).toBe(
        reason
      );
    }
    expect(onClose).not.toHaveBeenCalled();
    expect(toast.open).not.toHaveBeenCalled();

    await typeInto('data-qa-route-label', 'rt-corrected');
    await typeInto('data-qa-route-description', 'Corrected description');
    await typeInto('data-qa-route-destination', '198.51.100.0/24');
    await selectItem('data-qa-route-nexthop-type', 'Linode Interface');
    await selectItem('data-qa-route-nexthop', 'linode-db-01 (200)');
    await waitFor(() => expect(errors()).toEqual([]));
    await submit();

    await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
    expect(post).toHaveBeenCalledTimes(2);
    expect(post).toHaveBeenLastCalledWith({
      description: 'Corrected description',
      destination: '198.51.100.0/24',
      label: 'rt-corrected',
      nexthop: 200,
      nexthop_type: 'interface_id',
    });
    expect(banner()).toBeNull();
  });

  it('keeps API nexthop errors visible ahead of local errors and with no options', async () => {
    mocks.mutate.mockRejectedValueOnce([
      { field: 'nexthop', reason: 'API nexthop error.' },
      { field: 'nexthop_type', reason: 'API type error.' },
    ]);
    const { refresh } = renderRefreshableDrawer();
    await fillValidForm();
    await waitFor(() => expect(submitButton().disabled).toBe(false));
    await submit();

    // A conflicting route appears after the API rejected the submit.
    mocks.routes = [
      routeFactory.build({
        destination: '192.0.2.0/24',
        nexthop: 3215,
        nexthop_type: 'vpn_gateway_id',
      }),
    ];
    await refresh();
    expect(fieldError('data-qa-route-nexthop-type')).toBe('API type error.');
    expect(fieldError('data-qa-route-nexthop')).toBe('API nexthop error.');

    const originalIPs = mocks.vpcIPs;
    try {
      // The interfaces disappear, leaving no Nexthop options.
      mocks.vpcIPs = [];
      await refresh();
      expect(getHost('data-qa-route-nexthop').disabled).toBe(true);
      expect(fieldError('data-qa-route-nexthop')).toBe('API nexthop error.');

      await selectItem('data-qa-route-nexthop-type', 'VPN Gateway');
      expect(errors()).toEqual([]);
    } finally {
      mocks.vpcIPs = originalIPs;
    }
  });

  it('shows unknown-field errors in the body and clears them after cancel', async () => {
    const reason = 'Route table is unavailable.';
    mocks.mutate.mockRejectedValueOnce([{ field: 'route_table_id', reason }]);
    const Drawer = () => {
      const [open, setOpen] = React.useState(true);
      return (
        <>
          <button onClick={() => setOpen(true)}>Open route drawer</button>
          <RouteDrawer
            {...props}
            onClose={() => {
              onClose();
              setOpen(false);
            }}
            open={open}
          />
        </>
      );
    };
    const { getByText } = renderWithTheme(<Drawer />);
    await fillValidForm();
    await waitFor(() => expect(submitButton().disabled).toBe(false));
    await submit();

    expect(banner()?.text).toBe(reason);
    expect(errors()).toEqual([]);
    await dispatch(
      getHost('data-testid="create-route-cancel-button"'),
      'click'
    );
    expect(onClose).toHaveBeenCalledOnce();
    expect(mocks.reset).toHaveBeenCalledOnce();
    expect(getHost('data-testid="create-route-drawer"').open).toBe(false);
    fireEvent.click(getByText('Open route drawer'));
    expect(getHost('data-testid="create-route-drawer"').open).toBe(true);
    expect(banner()).toBeNull();
    expect(errors()).toEqual([]);
    expect(
      (getHost('data-qa-route-label') as CdsHost & { value: string }).value
    ).toBe('');
  });

  it('preserves edits on update failure and retries successfully', async () => {
    const route: EditableRoute = {
      ...routeFactory.build({
        destination: '192.0.2.0/24',
        label: 'rt-existing',
        nexthop: 200,
        nexthop_type: 'interface_id',
      }),
      nexthop_is_managed: false,
      nexthop_type: 'interface_id',
    };
    mocks.mutate.mockRejectedValueOnce([{ reason: 'Unable to save edits.' }]);
    renderWithTheme(<RouteDrawer {...props} mode="edit" route={route} />);
    await typeInto('data-qa-route-description', 'Edited description');
    await submit();

    expect(banner()?.text).toBe('Unable to save edits.');
    expect(getHost('data-testid="edit-route-drawer"').open).toBe(true);
    expect(onClose).not.toHaveBeenCalled();
    expect(mocks.reset).not.toHaveBeenCalled();
    expect(toast.open).not.toHaveBeenCalled();
    await waitFor(() => expect(submitButton().disabled).toBe(false));
    await submit();

    expect(mocks.mutate).toHaveBeenCalledTimes(2);
    expect(mocks.mutate).toHaveBeenLastCalledWith({
      description: 'Edited description',
      destination: '192.0.2.0/24',
      label: 'rt-existing',
      nexthop: 200,
      nexthop_type: 'interface_id',
    });
    expect(onClose).toHaveBeenCalledOnce();
    expect(toast.open).toHaveBeenCalledWith({
      text: 'Route updated successfully.',
      type: 'success',
    });
    expect(banner()).toBeNull();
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

  it('disables the interface select and submit while interfaces are loading', async () => {
    mocks.isInterfacesLoading = true;
    renderWithTheme(<RouteDrawer {...props} />);
    await fillForm('Linode Interface');
    expect(getHost('data-qa-route-nexthop').disabled).toBe(true);
    expect(submitButton().disabled).toBe(true);
    expect(fieldError('data-qa-route-nexthop')).toBeUndefined();
    await submit();
    expect(mocks.mutate).not.toHaveBeenCalled();
  });

  it('updates submit validity while typing without exposing untouched nexthop errors', async () => {
    renderWithTheme(<RouteDrawer {...props} />);
    await fillValidForm();
    await waitFor(() => expect(submitButton().disabled).toBe(false));
    await dispatch(getHost('data-qa-route-label'), 'change', '');
    await waitFor(() => expect(submitButton().disabled).toBe(true));
    await submit();
    expect(mocks.mutate).not.toHaveBeenCalled();
    await typeInto('data-qa-route-label', 'rt-web-01');
    await selectItem('data-qa-route-nexthop-type', 'VPN Gateway');
    expect(submitButton().disabled).toBe(true);
  });

  it('disables submit and prevents another mutation while a request is pending', async () => {
    mocks.useCreateRouteMutation.mockReturnValue({
      isPending: true,
      mutateAsync: mocks.mutate,
      reset: mocks.reset,
    });
    renderWithTheme(<RouteDrawer {...props} />);
    await fillValidForm();
    expect(submitButton().disabled).toBe(true);
    await submit();
    expect(mocks.mutate).not.toHaveBeenCalled();
  });

  it('clears the nexthop type error when a type is selected after clearing', async () => {
    renderWithTheme(<RouteDrawer {...props} />);

    await selectItem('data-qa-route-nexthop-type', 'Linode Interface');
    await dispatch(getHost('data-qa-route-nexthop-type'), 'change');
    await dispatch(getHost('data-qa-route-nexthop-type'), 'blur');

    await waitFor(() =>
      expect(errors()).toContain('Nexthop type is required.')
    );

    await selectItem('data-qa-route-nexthop-type', 'Linode Interface');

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

  it('rejects IPv6 destinations in IPv4-only VPCs', async () => {
    renderWithTheme(<RouteDrawer {...props} />);
    await fillValidForm();
    await typeInto('data-qa-route-destination', '2001:db8::/32');

    expect(fieldError('data-qa-route-destination')).toBe(
      "IPv6 destinations aren't accepted in this VPC."
    );
    expect(banner()).toBeNull();
    expect(submitButton().disabled).toBe(true);
    await submit();
    expect(mocks.mutate).not.toHaveBeenCalled();
  });

  it('accepts IPv6 destinations in dual-stack VPCs', async () => {
    const dualStackVPC = vpcFactory.build({
      id: 1,
      ipv6: [{ range: 'fd00:1234::/48' }],
    });
    renderWithTheme(<RouteDrawer {...props} vpc={dualStackVPC} />);
    await fillValidForm();
    await typeInto('data-qa-route-destination', '2001:db8::/32');

    expect(fieldError('data-qa-route-destination')).toBeUndefined();
    await waitFor(() => expect(submitButton().disabled).toBe(false));
    await submit();
    expect(mocks.mutate).toHaveBeenCalledWith(
      expect.objectContaining({ destination: '2001:db8::/32' })
    );
  });

  it('keeps submit disabled until all routes are loaded', async () => {
    mocks.isRoutesPending = true;
    const { refresh } = renderRefreshableDrawer();
    await fillValidForm();
    expect(submitButton().disabled).toBe(true);

    mocks.isRoutesPending = false;
    await refresh();
    await waitFor(() => expect(submitButton().disabled).toBe(false));
  });

  it('blocks an interface that already has 10 routes', async () => {
    renderWithTheme(<RouteDrawer {...props} />);

    await fillForm('Linode Interface');
    await selectItem('data-qa-route-nexthop', 'linode-web-01 (100)');

    await waitFor(() => expect(submitButton().disabled).toBe(true));
    expect(
      errors().some((error) => error.includes('Next-hop limit reached'))
    ).toBe(true);
    await submit();
    expect(mocks.mutate).not.toHaveBeenCalled();

    await selectItem('data-qa-route-nexthop', 'linode-db-01 (200)');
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

    await selectItem('data-qa-route-nexthop', 'linode-db-01 (200)');
    await waitFor(() => expect(submitButton().disabled).toBe(false));
  });

  it('does not detect ECMP or overlap conflicts with the route being edited', async () => {
    const route: EditableRoute = {
      ...routeFactory.build({
        destination: '14.1.0.0/16',
        label: 'rt-existing',
        nexthop: 200,
        nexthop_type: 'interface_id',
        ip_prefix_is_managed: false,
      }),
      nexthop_is_managed: false,
      nexthop_type: 'interface_id',
    };

    mocks.routes = [route];
    renderWithTheme(<RouteDrawer {...props} mode="edit" route={route} />);

    // The current route must not conflict with its own original destination.
    expect(fieldError('data-qa-route-destination')).toBeUndefined();
    expect(banner()).toBeNull();

    // Changing its destination to a subnet of the original route must not
    // produce an overlap warning about the route being edited, either.
    await typeInto('data-qa-route-destination', '14.1.1.0/24');
    expect(fieldError('data-qa-route-destination')).toBeUndefined();
    expect(banner()).toBeNull();
    await waitFor(() => expect(submitButton().disabled).toBe(false));

    await submit();
    await waitFor(() =>
      expect(mocks.mutate).toHaveBeenCalledWith(
        expect.objectContaining({ destination: '14.1.1.0/24' })
      )
    );
  });

  it('clears the original nexthop when changing types in edit mode', async () => {
    const route: EditableRoute = {
      ...routeFactory.build({
        destination: '16.0.0.0/8',
        label: 'rt-existing',
        nexthop: 200,
        nexthop_type: 'interface_id',
        ip_prefix_is_managed: false,
      }),
      nexthop_is_managed: false,
      nexthop_type: 'interface_id',
    };

    renderWithTheme(<RouteDrawer {...props} mode="edit" route={route} />);

    const nexthopSelect = getHost('data-qa-route-nexthop') as CdsSelect;
    expect(nexthopSelect.selected?.value).toBe(200);

    await selectItem('data-qa-route-nexthop-type', 'VPN Gateway');
    expect(nexthopSelect.selected).toBeNull();

    await selectItem('data-qa-route-nexthop-type', 'Linode Interface');
    expect(nexthopSelect.selected).toBeNull();
    expect(nexthopSelect.disabled).toBe(false);
    expect(submitButton().disabled).toBe(true);

    await submit();
    expect(mocks.mutate).not.toHaveBeenCalled();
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
    await selectItem('data-qa-route-nexthop', 'linode-db-01 (200)');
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

  it('shows ECMP information for an existing VPN Gateway destination', async () => {
    mocks.routes = conflictRoutes;
    renderWithTheme(<RouteDrawer {...props} />);
    await typeInto('data-qa-route-destination', '12.0.0.0/8');

    expect(banner()?.type).toBe('info');
    expect(banner()?.text).toContain(
      '2 routes using VPN Gateway (vpn-gateway-1, vpn-gateway-2)'
    );
    expect(errors()).toEqual([]);
    expect(getHost('data-qa-route-nexthop').disabled).toBe(true);
  });

  it('shows a destination ECMP error before a nexthop type is selected', async () => {
    mocks.routes = conflictRoutes;
    renderWithTheme(<RouteDrawer {...props} />);
    await typeInto('data-qa-route-destination', '11.0.0.0/8');

    expect(fieldError('data-qa-route-destination')).toBe(
      ECMP_UNSUPPORTED_INTERFACE
    );
    expect(banner()).toBeNull();
    expect(submitButton().disabled).toBe(true);
  });

  it('blocks a destination already routed through a Linode Interface', async () => {
    mocks.routes = conflictRoutes;
    renderWithTheme(<RouteDrawer {...props} />);
    await fillForm('Linode Interface');
    await typeInto('data-qa-route-destination', '11.0.0.0/8');

    expect(fieldError('data-qa-route-destination')).toBe(
      ECMP_UNSUPPORTED_INTERFACE
    );
    expect(banner()).toBeNull();
    expect(submitButton().disabled).toBe(true);

    await selectItem('data-qa-route-nexthop', 'linode-db-01 (200)');
    expect(fieldError('data-qa-route-destination')).toBe(
      ECMP_UNSUPPORTED_INTERFACE
    );
    await submit();
    expect(mocks.mutate).not.toHaveBeenCalled();
  });

  it('keeps type incompatibility visible and resets the instance on type changes', async () => {
    mocks.routes = conflictRoutes;
    renderWithTheme(<RouteDrawer {...props} />);
    await fillValidForm();
    await typeInto('data-qa-route-destination', '12.0.0.0/8');
    expect(fieldError('data-qa-route-nexthop-type')).toBe(
      ECMP_DIFFERENT_NEXTHOP_TYPES
    );
    expect(fieldError('data-qa-route-nexthop')).toBeUndefined();
    expect(submitButton().disabled).toBe(true);
    await submit();
    expect(mocks.mutate).not.toHaveBeenCalled();

    await typeInto('data-qa-route-destination', '15.0.0.0/8');
    expect(errors()).toEqual([]);
    await selectItem('data-qa-route-nexthop-type', 'VPN Gateway');
    await selectItem('data-qa-route-nexthop-type', 'Linode Interface');
    const nexthopSelect = getHost('data-qa-route-nexthop') as CdsSelect;
    expect(nexthopSelect.selected).toBeNull();
    expect(nexthopSelect.disabled).toBe(false);
    expect(errors()).toEqual([]);
    await submit();
    expect(fieldError('data-qa-route-nexthop')).toBe(
      'Nexthop is required for this nexthop type.'
    );
    expect(mocks.mutate).not.toHaveBeenCalled();
  });

  it('clears an incompatible type error and explains unavailable VPN gateways', async () => {
    mocks.routes = conflictRoutes;
    renderWithTheme(<RouteDrawer {...props} />);
    await fillForm('Linode Interface');
    await typeInto('data-qa-route-destination', '12.0.0.0/8');
    expect(fieldError('data-qa-route-nexthop-type')).toBe(
      ECMP_DIFFERENT_NEXTHOP_TYPES
    );

    await selectItem('data-qa-route-nexthop-type', 'VPN Gateway');
    expect(errors()).toEqual([]);
    const nexthopSelect = getHost('data-qa-route-nexthop') as CdsSelect;
    expect(nexthopSelect.disabled).toBe(true);
    expect(nexthopSelect.items).toEqual([]);
    expect(
      (
        nexthopSelect.closest('cds-form-field') as HTMLElement & {
          annotation?: string;
        }
      ).annotation
    ).toBe('No VPN Gateways available.');
    expect(submitButton().disabled).toBe(true);
    await submit();
    expect(fieldError('data-qa-route-nexthop')).toBeUndefined();
    expect(mocks.mutate).not.toHaveBeenCalled();
  });

  // TODO: UIE-13588 - Test VPN instance selection, ECMP, and quotas when available.
  it('resets the interface when switching to VPN Gateway and back', async () => {
    renderWithTheme(<RouteDrawer {...props} />);
    await fillValidForm();
    await waitFor(() => expect(submitButton().disabled).toBe(false));

    await selectItem('data-qa-route-nexthop-type', 'VPN Gateway');
    const nexthopSelect = getHost('data-qa-route-nexthop') as CdsSelect;
    expect(nexthopSelect.selected).toBeNull();
    expect(nexthopSelect.disabled).toBe(true);
    expect(submitButton().disabled).toBe(true);

    await selectItem('data-qa-route-nexthop-type', 'Linode Interface');
    expect(nexthopSelect.selected).toBeNull();
    expect(nexthopSelect.disabled).toBe(false);
    expect(submitButton().disabled).toBe(true);
    await submit();
    expect(fieldError('data-qa-route-nexthop')).toBe(
      'Nexthop is required for this nexthop type.'
    );
    expect(mocks.mutate).not.toHaveBeenCalled();
  });

  it.each([
    ['14.0.0.0/8', 'broader than 1 existing route'],
    ['14.1.1.0/24', 'narrower than 1 existing route'],
  ])(
    'shows non-blocking overlap information for %s',
    async (destination, relation) => {
      mocks.routes = conflictRoutes;
      renderWithTheme(<RouteDrawer {...props} />);
      await fillValidForm();
      await typeInto('data-qa-route-destination', destination);
      expect(banner()?.text).toBe(
        `This destination is ${relation} already in the table. ${OVERLAP_WARNING_PRECEDENCE}`
      );
      expect(banner()?.type).toBe('info');
      expect(errors()).toEqual([]);
      await waitFor(() => expect(submitButton().disabled).toBe(false));
      await submit();
      expect(mocks.mutate).toHaveBeenCalledOnce();
    }
  );

  it('does not warn for invalid CIDRs and never submits them', async () => {
    mocks.routes = conflictRoutes;
    renderWithTheme(<RouteDrawer {...props} />);
    await fillValidForm();
    await typeInto('data-qa-route-destination', '11.0.0.1/8');
    expect(banner()).toBeNull();
    expect(fieldError('data-qa-route-destination')).toContain(
      'no host bits set'
    );
    await submit();
    expect(mocks.mutate).not.toHaveBeenCalled();
  });

  it('rejects abbreviated IPv4 CIDRs', async () => {
    mocks.routes = conflictRoutes;
    renderWithTheme(<RouteDrawer {...props} />);
    await fillValidForm();
    await typeInto('data-qa-route-destination', '10.0/8');
    expect(banner()).toBeNull();
    expect(fieldError('data-qa-route-destination')).toBe(
      'Destination must be a valid IPv4 or IPv6 CIDR (e.g., 10.0.0.0/8).'
    );
    await submit();
    expect(mocks.mutate).not.toHaveBeenCalled();
  });

  it.each(['0x0b.0.0.0/8', '011.0.0.0/8'])(
    'rejects unusual IPv4 CIDR format %s',
    async (destination) => {
      mocks.routes = conflictRoutes;
      renderWithTheme(<RouteDrawer {...props} />);
      await fillValidForm();
      await typeInto('data-qa-route-destination', destination);
      expect(banner()).toBeNull();
      expect(fieldError('data-qa-route-destination')).toBe(
        'Destination must be a valid IPv4 or IPv6 CIDR (e.g., 10.0.0.0/8).'
      );
      await submit();
      expect(mocks.mutate).not.toHaveBeenCalled();
    }
  );

  it('only warns about conflicts for destinations that pass validation', async () => {
    mocks.routes = [
      platformRouteFactory.build({ destination: '10.0.0.0/16' }),
      ...['10.0.0.0/8', '127.0.0.0/16'].map((destination) =>
        routeFactory.build({ destination })
      ),
      routeFactory.build({
        destination: '0.0.0.0/0',
        nexthop: null,
        nexthop_type: 'internet_gateway',
      }),
    ];
    renderWithTheme(<RouteDrawer {...props} />);

    for (const [destination, error] of [
      ['10.0.1.0/24', 'VPC top-level prefix'],
      ['127.0.0.0/8', 'reserved system range'],
    ]) {
      await typeInto('data-qa-route-destination', destination);
      expect(fieldError('data-qa-route-destination')).toContain(error);
      expect(banner()).toBeNull();
    }

    // The default route contains every address, so it isn't reported as an overlap.
    await typeInto('data-qa-route-destination', '15.0.0.0/8');
    expect(errors()).toEqual([]);
    expect(banner()).toBeNull();

    await typeInto('data-qa-route-destination', '0.0.0.0/0');
    expect(fieldError('data-qa-route-destination')).toBe(
      ECMP_UNSUPPORTED_EXISTING_TYPE('Internet Gateway')
    );
    expect(banner()).toBeNull();
  });

  it('clears a blurred required-instance error as soon as an instance is selected', async () => {
    renderWithTheme(<RouteDrawer {...props} />);
    await fillForm('Linode Interface');
    await dispatch(getHost('data-qa-route-nexthop'), 'blur');
    expect(fieldError('data-qa-route-nexthop')).toBe(
      'Nexthop is required for this nexthop type.'
    );
    await selectItem('data-qa-route-nexthop', 'linode-db-01 (200)');
    expect(fieldError('data-qa-route-nexthop')).toBeUndefined();
    expect(submitButton().disabled).toBe(false);
    await selectItem('data-qa-route-nexthop-type', 'VPN Gateway');
    await selectItem('data-qa-route-nexthop-type', 'Linode Interface');
    await dispatch(getHost('data-qa-route-nexthop-type'), 'blur');
    expect(fieldError('data-qa-route-nexthop')).toBeUndefined();
    expect(submitButton().disabled).toBe(true);
    await dispatch(getHost('data-qa-route-nexthop'), 'blur');
    expect(fieldError('data-qa-route-nexthop')).toBe(
      'Nexthop is required for this nexthop type.'
    );
  });

  it('explains an empty nexthop list instead of showing a required error', async () => {
    const vpcIPs = mocks.vpcIPs;
    mocks.vpcIPs = [];
    try {
      renderWithTheme(<RouteDrawer {...props} />);
      await fillForm('Linode Interface');
      const nexthopSelect = getHost('data-qa-route-nexthop');
      expect(nexthopSelect.disabled).toBe(true);
      await dispatch(nexthopSelect, 'blur');
      await submit();
      expect(fieldError('data-qa-route-nexthop')).toBeUndefined();
      expect(
        (
          nexthopSelect.closest('cds-form-field') as HTMLElement & {
            annotation?: string;
          }
        ).annotation
      ).toBe('No active Linode interfaces in this VPC.');
      expect(submitButton().disabled).toBe(true);
      expect(mocks.mutate).not.toHaveBeenCalled();
    } finally {
      mocks.vpcIPs = vpcIPs;
    }
  });

  it('updates conflict feedback while typing without waiting for blur', async () => {
    mocks.routes = conflictRoutes;
    renderWithTheme(<RouteDrawer {...props} />);
    await dispatch(
      getHost('data-qa-route-destination'),
      'change',
      '11.0.0.0/8'
    );
    expect(fieldError('data-qa-route-destination')).toBe(
      ECMP_UNSUPPORTED_INTERFACE
    );
    expect(banner()).toBeNull();

    await dispatch(
      getHost('data-qa-route-destination'),
      'change',
      '12.0.0.0/8'
    );
    expect(fieldError('data-qa-route-destination')).toBeUndefined();
    expect(banner()?.text).toContain('VPN Gateway');

    await dispatch(
      getHost('data-qa-route-destination'),
      'change',
      '11.0.0.1/8'
    );
    expect(banner()).toBeNull();
    await dispatch(
      getHost('data-qa-route-destination'),
      'change',
      '15.0.0.0/8'
    );
    expect(banner()).toBeNull();
  });

  it('uses the existing MSW routes and refreshes the routes query after a valid POST', async () => {
    const mockedVPC = await getVPC(props.vpc.id);
    const actualQueries =
      await vi.importActual<typeof import('@linode/queries')>(
        '@linode/queries'
      );
    mocks.useCreateRouteMutation.mockImplementation(
      actualQueries.useCreateRouteMutation
    );
    mocks.useAllRoutesQuery.mockImplementation(actualQueries.useAllRoutesQuery);
    const postRequests = vi.fn();
    const onRequest = ({ request }: { request: Request }) => {
      if (request.method === 'POST' && request.url.includes('/routes')) {
        postRequests();
      }
    };
    server.events.on('request:start', onRequest);

    const Routes = () => {
      const { data } = useGetRoutesQuery(props.routeTableId);
      return (
        <>
          <output>{data?.data.map((route) => route.label).join(',')}</output>
          <RouteDrawer {...props} vpc={mockedVPC} />
        </>
      );
    };
    try {
      const existing = await getRoutes(props.routeTableId);
      expect(
        existing.data.filter((route) => route.destination === '12.0.0.0/8')
      ).toHaveLength(2);
      expect(
        existing.data
          .filter((route) => route.destination === '12.0.0.0/8')
          .map(({ nexthop }) => nexthop)
      ).toEqual([3215, 3216]);
      const { getByText } = renderWithTheme(<Routes />);
      await waitFor(() =>
        expect(getByText(/ecmp-interface-test/)).toBeVisible()
      );
      await waitFor(() =>
        expect(mocks.useAllRoutesQuery).toHaveLastReturnedWith(
          expect.objectContaining({ isPending: false })
        )
      );
      await fillForm('Linode Interface');
      await typeInto('data-qa-route-destination', '12.0.0.0/8');
      await submit();
      expect(postRequests).not.toHaveBeenCalled();

      await typeInto('data-qa-route-destination', '11.0.0.1/8');
      await submit();
      expect(postRequests).not.toHaveBeenCalled();

      await typeInto('data-qa-route-destination', '12.0.0.0/8');
      await selectItem('data-qa-route-nexthop-type', 'VPN Gateway');
      expect(submitButton().disabled).toBe(true);
      await submit();
      expect(postRequests).not.toHaveBeenCalled();

      await typeInto('data-qa-route-destination', '15.0.0.0/8');
      await selectItem('data-qa-route-nexthop-type', 'Linode Interface');
      await selectItem('data-qa-route-nexthop', 'linode-db-01 (200)');
      await waitFor(() => expect(submitButton().disabled).toBe(false));
      await submit();
      await waitFor(() => expect(getByText(/rt-web-01/)).toBeVisible());
      const updated = await getRoutes(props.routeTableId);
      expect(updated.data).toContainEqual(
        expect.objectContaining({
          destination: '15.0.0.0/8',
          nexthop: 200,
          nexthop_type: 'interface_id',
        })
      );
      expect(postRequests).toHaveBeenCalledOnce();
      expect(onClose).toHaveBeenCalledOnce();
    } finally {
      server.events.removeListener('request:start', onRequest);
    }
  });
});
