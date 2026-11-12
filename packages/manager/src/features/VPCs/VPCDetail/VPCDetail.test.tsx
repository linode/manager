import { regionFactory } from '@linode/utilities';
import { fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as React from 'react';

import { subnetFactory } from 'src/factories';
import { vpcFactory } from 'src/factories/vpcs';
import { mockMatchMedia, renderWithTheme } from 'src/utilities/testHelpers';

import VPCDetail from './VPCDetail';

const queryMocks = vi.hoisted(() => ({
  useLocation: vi.fn().mockReturnValue({}),
  useMatchRoute: vi.fn(
    () =>
      (_opts: unknown): boolean =>
        false
  ),
  useNavigate: vi.fn(() => vi.fn()),
  useParams: vi.fn().mockReturnValue({}),
  useSearch: vi.fn().mockReturnValue({}),
  useIsCustomVPCIPv4RangesEnabled: vi.fn().mockReturnValue({
    isCustomVPCIPv4RangesEnabled: false,
  }),
  useIsVPCCustomRoutingEnabled: vi.fn().mockReturnValue({
    isLoading: false,
    isVPCCustomRoutingEnabled: false,
  }),
  useIsGpuRdmaPlanEnabled: vi.fn().mockReturnValue({
    isGpuRdmaPlanEnabled: false,
  }),
  useVPCQuery: vi.fn().mockReturnValue({}),
  useGetRoutesQuery: vi.fn().mockReturnValue({}),
  useFirewallSettingsQuery: vi.fn().mockReturnValue({}),
  useRegionsQuery: vi.fn().mockReturnValue({}),
  userPermissions: vi.fn(() => ({
    isLoading: false,
    data: {
      update_vpc: true,
      delete_vpc: true,
    },
  })),
}));

vi.mock('@linode/queries', async () => {
  const actual = await vi.importActual('@linode/queries');
  return {
    ...actual,
    useFirewallSettingsQuery: queryMocks.useFirewallSettingsQuery,
    useGetRoutesQuery: queryMocks.useGetRoutesQuery,
    useRegionsQuery: queryMocks.useRegionsQuery,
    useVPCQuery: queryMocks.useVPCQuery,
  };
});

vi.mock('@tanstack/react-router', async () => {
  const actual = await vi.importActual('@tanstack/react-router');
  return {
    ...actual,
    useLocation: queryMocks.useLocation,
    useMatchRoute: queryMocks.useMatchRoute,
    useNavigate: queryMocks.useNavigate,
    useParams: queryMocks.useParams,
    useSearch: queryMocks.useSearch,
  };
});

vi.mock('src/features/VPCs/permissions/useVPCPermissions', () => ({
  useVPCPermissions: queryMocks.userPermissions,
}));

vi.mock('src/hooks/useIsGpuRdmaPlanEnabled', () => ({
  useIsGpuRdmaPlanEnabled: queryMocks.useIsGpuRdmaPlanEnabled,
}));

vi.mock('src/features/VPCs/utils', async () => {
  const actual = await vi.importActual<
    typeof import('src/features/VPCs/utils')
  >('src/features/VPCs/utils');

  return {
    ...actual,
    useIsCustomVPCIPv4RangesEnabled: queryMocks.useIsCustomVPCIPv4RangesEnabled,
    useIsVPCCustomRoutingEnabled: queryMocks.useIsVPCCustomRoutingEnabled,
  };
});

beforeAll(() => mockMatchMedia());

describe.each([false, true])(
  'VPC Detail Summary section (Custom Routing: %s)',
  (isVPCCustomRoutingEnabled) => {
    beforeEach(() => {
      queryMocks.useLocation.mockReturnValue({
        pathname: '/vpcs/1',
      });
      queryMocks.useParams.mockReturnValue({
        vpcId: 1,
      });
      queryMocks.useMatchRoute.mockReturnValue(() => false);
      queryMocks.useNavigate.mockReturnValue(vi.fn());
      queryMocks.useIsVPCCustomRoutingEnabled.mockReturnValue({
        isLoading: false,
        isVPCCustomRoutingEnabled,
      });
      queryMocks.userPermissions.mockReturnValue({
        isLoading: false,
        data: { update_vpc: true, delete_vpc: true },
      });
      queryMocks.useVPCQuery.mockReturnValue({
        data: vpcFactory.build({ id: 42, label: 'test-vpc' }),
      });
      queryMocks.useRegionsQuery.mockReturnValue({
        data: [
          regionFactory.build({
            id: 'us-east',
            capabilities: ['VPCs'],
            label: 'US, Newark, NJ',
          }),
        ],
      });
      queryMocks.useIsGpuRdmaPlanEnabled.mockReturnValue({
        isGpuRdmaPlanEnabled: false,
      });
      queryMocks.useIsCustomVPCIPv4RangesEnabled.mockReturnValue({
        isCustomVPCIPv4RangesEnabled: false,
      });
    });

    it('should display number of subnets and resources, region, id, creation and update dates', async () => {
      const vpcFactory1 = vpcFactory.build({
        id: 42,
        subnets: [subnetFactory.build()],
        created: '2023-07-12T16:08:53',
        updated: '2023-07-12T16:08:54',
      });
      queryMocks.useVPCQuery.mockReturnValue({
        data: vpcFactory1,
      });

      const { getByText, queryByText } = renderWithTheme(<VPCDetail />, {
        flags: { nodebalancerVpc: true },
      });

      // there is 1 subnet with 11 resources (5 Linodes, 3 nbs, 3 dbs)
      expect(getByText('Subnets')).toBeVisible();
      expect(getByText('1')).toBeVisible();
      expect(getByText('Resources')).toBeVisible();
      expect(getByText('11')).toBeVisible();

      expect(getByText('Region')).toBeVisible();
      expect(getByText('US, Newark, NJ')).toBeVisible();

      expect(getByText('VPC ID')).toBeVisible();
      expect(getByText(vpcFactory1.id)).toBeVisible();

      expect(getByText('Created')).toBeVisible();
      expect(getByText(vpcFactory1.created)).toBeVisible();

      expect(getByText('Updated')).toBeVisible();
      expect(getByText(vpcFactory1.updated)).toBeVisible();

      expect(queryByText('VPC Type')).not.toBeInTheDocument();
      expect(queryByText('VPC IPv4 Ranges')).not.toBeInTheDocument();
    });

    it('falls back to the region ID when region metadata is unavailable', () => {
      queryMocks.useRegionsQuery.mockReturnValue({});

      const { getByText } = renderWithTheme(<VPCDetail />);

      expect(getByText('us-east')).toBeVisible();
    });

    it('should display VPC Type and IPv4 Ranges when the feature flags are enabled', async () => {
      const vpcFactory1 = vpcFactory.build({
        ipv4: [{ range: '10.0.0.0/24' }],
        vpc_type: 'rdma',
      });

      queryMocks.useVPCQuery.mockReturnValue({
        data: vpcFactory1,
      });
      queryMocks.useIsCustomVPCIPv4RangesEnabled.mockReturnValue({
        isCustomVPCIPv4RangesEnabled: true,
      });

      const { getByText } = renderWithTheme(<VPCDetail />, {
        flags: {
          nitro: {
            enabled: true,
          },
        },
      });

      expect(getByText('VPC Type')).toBeVisible();
      expect(getByText('RDMA')).toBeVisible();

      expect(getByText('VPC IPv4 Ranges')).toBeVisible();
      expect(getByText('10.0.0.0/24')).toBeVisible();
    });

    it('should display description if one is provided', async () => {
      const vpcFactory1 = vpcFactory.build({
        description: `VPC for webserver and database.`,
      });
      queryMocks.useVPCQuery.mockReturnValue({
        data: vpcFactory1,
      });

      const { getByText } = renderWithTheme(<VPCDetail />);

      expect(getByText('Description')).toBeVisible();
      expect(getByText(vpcFactory1.description)).toBeVisible();
    });

    it('should hide description if none is provided', async () => {
      queryMocks.useVPCQuery.mockReturnValue({
        data: vpcFactory.build(),
      });

      const { queryByText } = renderWithTheme(<VPCDetail />);

      expect(queryByText('Description')).not.toBeInTheDocument();
    });

    it.each([149, 150])(
      'does not truncate or offer expansion for a %s-character description',
      (length) => {
        const description = 'a'.repeat(length);
        queryMocks.useVPCQuery.mockReturnValue({
          data: vpcFactory.build({ description }),
        });

        const { getByText, queryByRole } = renderWithTheme(<VPCDetail />);

        expect(getByText(description)).toBeVisible();
        expect(
          queryByRole('button', { name: /Read (More|Less)/ })
        ).not.toBeInTheDocument();
      }
    );

    it('should display read more/less button in description if there are more than 150 characters', async () => {
      const user = userEvent.setup();
      const vpcFactory1 = vpcFactory.build({
        description: `VPC for webserver and database. VPC for webserver and database. VPC for webserver and database. VPC for webserver and database. VPC for webserver. VPC for webserver.`,
      });

      queryMocks.useVPCQuery.mockReturnValue({
        data: vpcFactory1,
      });
      queryMocks.useFirewallSettingsQuery.mockReturnValue({
        data: {
          default_firewall_ids: {
            vpc_interface: 1,
          },
        },
      });

      const { getByRole, getByText, queryByText } = renderWithTheme(
        <VPCDetail />
      );

      expect(queryByText(vpcFactory1.description)).not.toBeInTheDocument();
      await user.click(getByRole('button', { name: 'Read More' }));
      expect(getByText(vpcFactory1.description)).toBeVisible();
      await user.click(getByRole('button', { name: 'Read Less' }));
      expect(queryByText(vpcFactory1.description)).not.toBeInTheDocument();
      expect(getByRole('button', { name: 'Read More' })).toBeVisible();
    });

    it.each([undefined, []])(
      'displays the default IPv4 range for %s ranges when Nitro is enabled',
      (ipv4) => {
        queryMocks.useVPCQuery.mockReturnValue({
          data: vpcFactory.build({ ipv4 }),
        });

        const { getByText } = renderWithTheme(<VPCDetail />, {
          flags: { nitro: { enabled: true } },
        });

        expect(getByText('Regular')).toBeVisible();
        expect(getByText('RFC 1918 (default)')).toBeVisible();
      }
    );

    it('shows only two IPv4 ranges inline and reveals the rest in a popover', async () => {
      const user = userEvent.setup();
      queryMocks.useVPCQuery.mockReturnValue({
        data: vpcFactory.build({
          ipv4: [
            { range: '10.0.0.0/24' },
            { range: '10.0.1.0/24' },
            { range: '10.0.2.0/24' },
          ],
        }),
      });

      const { getByRole, getByText, queryByText } = renderWithTheme(
        <VPCDetail />,
        {
          flags: { nitro: { enabled: true } },
        }
      );

      expect(getByText('10.0.0.0/24, 10.0.1.0/24')).toBeVisible();
      expect(queryByText('10.0.2.0/24')).not.toBeInTheDocument();
      await user.click(getByRole('button', { name: '+1 tags' }));
      expect(
        within(getByRole('dialog', { name: '1 additional tags' })).getByText(
          '10.0.2.0/24'
        )
      ).toBeVisible();
    });

    it('should display a notice if the VPC was automatically generated for a LKE-E cluster', async () => {
      const vpcFactory1 = vpcFactory.build({
        description: `workload VPC for LKE Enterprise Cluster lke1234567.`,
        label: 'lke1234567',
      });
      queryMocks.useVPCQuery.mockReturnValue({
        data: vpcFactory1,
      });

      const { getByText } = renderWithTheme(<VPCDetail />);

      expect(
        getByText(
          'This VPC has been automatically generated for your LKE Enterprise cluster.'
        )
      ).toBeVisible();
    });
    it('should disable actions if user does not have "update_vpc" or "delete_vpc" permissions', async () => {
      queryMocks.userPermissions.mockReturnValue({
        isLoading: false,
        data: {
          update_vpc: false,
          delete_vpc: false,
        },
      });

      const { getByText } = renderWithTheme(<VPCDetail />);

      expect(getByText('Edit')).toBeDisabled();
      expect(getByText('Delete')).toBeDisabled();
    });

    it('should enable actions if user has "update_vpc" or "delete_vpc" permissions', async () => {
      queryMocks.userPermissions.mockReturnValue({
        isLoading: false,
        data: {
          update_vpc: true,
          delete_vpc: true,
        },
      });

      const { getByText } = renderWithTheme(<VPCDetail />);

      expect(getByText('Edit')).toBeEnabled();
      expect(getByText('Delete')).toBeEnabled();
    });

    it('disables actions while permissions are loading', () => {
      queryMocks.userPermissions.mockReturnValue({
        isLoading: true,
        data: { update_vpc: true, delete_vpc: true },
      });

      const { getByRole } = renderWithTheme(<VPCDetail />);

      expect(getByRole('button', { name: 'Edit' })).toBeDisabled();
      expect(getByRole('button', { name: 'Delete' })).toBeDisabled();
    });

    it('checks edit and delete permissions independently', () => {
      queryMocks.userPermissions.mockReturnValue({
        isLoading: false,
        data: { update_vpc: true, delete_vpc: false },
      });

      const { getByRole } = renderWithTheme(<VPCDetail />);

      expect(getByRole('button', { name: 'Edit' })).toBeEnabled();
      expect(getByRole('button', { name: 'Delete' })).toBeDisabled();
    });

    it.each(['Edit', 'Delete'])(
      'navigates to the %s action',
      async (action) => {
        const user = userEvent.setup();
        const navigate = vi.fn();
        queryMocks.useNavigate.mockReturnValue(navigate);

        const { getByRole } = renderWithTheme(<VPCDetail />);
        await user.click(getByRole('button', { name: action }));

        expect(navigate).toHaveBeenCalledWith({
          params: { action: action.toLowerCase(), vpcId: 42 },
          to: '/vpcs/$vpcId/detail/$action',
        });
      }
    );

    it.each([
      ['edit', 'Edit VPC'],
      ['delete', 'Delete VPC test-vpc'],
    ])(
      'opens and closes the %s drawer or dialog from the route',
      async (action, title) => {
        const user = userEvent.setup();
        const navigate = vi.fn();
        queryMocks.useNavigate.mockReturnValue(navigate);
        queryMocks.useParams.mockReturnValue({ vpcId: 42, action });

        const { getByRole, getByText } = renderWithTheme(<VPCDetail />);
        expect(getByText(title)).toBeVisible();

        await user.click(getByRole('button', { name: 'Cancel' }));

        expect(navigate).toHaveBeenCalledWith({
          params: { vpcId: 42 },
          to: '/vpcs/$vpcId',
        });
      }
    );
  }
);

describe('VPC Summary column layout', () => {
  beforeEach(() => {
    queryMocks.useParams.mockReturnValue({ vpcId: 1 });
    queryMocks.useMatchRoute.mockReturnValue(() => false);
    queryMocks.useIsVPCCustomRoutingEnabled.mockReturnValue({
      isLoading: false,
      isVPCCustomRoutingEnabled: true,
    });
  });

  it.each([
    { nitro: false, description: '' },
    { nitro: false, description: 'A VPC description' },
    { nitro: true, description: '' },
    { nitro: true, description: 'A VPC description' },
  ])('groups fields without empty columns: %o', ({ nitro, description }) => {
    queryMocks.useVPCQuery.mockReturnValue({
      data: vpcFactory.build({ description }),
    });

    const { container, queryByText } = renderWithTheme(<VPCDetail />, {
      flags: { nitro: { enabled: nitro } },
    });
    const columns = container.querySelectorAll<HTMLElement>(
      '[data-qa-vpc-summary] > div'
    );
    const expectedColumns = [
      ['Subnets', 'Resources', 'VPC ID'],
      ['Region', 'Created', 'Updated'],
      [
        ...(nitro ? ['VPC Type', 'VPC IPv4 Ranges'] : []),
        ...(description ? ['Description'] : []),
      ],
    ].filter((column) => column.length > 0);

    expect(columns).toHaveLength(expectedColumns.length);
    expectedColumns.forEach((labels, index) => {
      expect(
        Array.from(
          columns[index].children,
          (field) => field.firstElementChild?.textContent
        )
      ).toEqual(labels);
      labels.forEach((label) => {
        expect(within(columns[index]).getByText(label)).toBeVisible();
      });
    });
    expect(Boolean(queryByText('Description'))).toBe(Boolean(description));
    expect(Boolean(queryByText('VPC Type'))).toBe(nitro);
    expect(Boolean(queryByText('VPC IPv4 Ranges'))).toBe(nitro);
  });
});

describe('VPC Detail Routing Table tab', () => {
  beforeEach(() => {
    queryMocks.useParams.mockReturnValue({ vpcId: 1 });
    queryMocks.useMatchRoute.mockReturnValue(() => false);
    queryMocks.useVPCQuery.mockReturnValue({
      data: vpcFactory.build({ id: 1, subnets: subnetFactory.buildList(2) }),
    });
    queryMocks.useIsVPCCustomRoutingEnabled.mockReturnValue({
      isLoading: false,
      isVPCCustomRoutingEnabled: false,
    });
  });

  it('hides the Routing Table tab when the feature is disabled', () => {
    const { container, queryByText } = renderWithTheme(<VPCDetail />);

    expect(container.querySelector('cds-tabs')).not.toBeInTheDocument();
    expect(queryByText('VPC Route Table')).not.toBeInTheDocument();
  });

  it('shows the Subnets and Routing Table tabs when the feature is enabled', () => {
    queryMocks.useIsVPCCustomRoutingEnabled.mockReturnValue({
      isLoading: false,
      isVPCCustomRoutingEnabled: true,
    });

    const { container, getByText, queryByRole } = renderWithTheme(
      <VPCDetail />
    );

    const tabs = container.querySelectorAll('cds-tab');
    expect(tabs).toHaveLength(2);
    expect(tabs[0]).toContainElement(getByText('Subnets (2)'));
    expect(tabs[1]).toContainElement(getByText('VPC Route Table'));
    expect(
      queryByRole('heading', { name: 'Subnets (2)' })
    ).not.toBeInTheDocument();
  });

  it('navigates to the routing table route when the Routing Table tab is selected', () => {
    const navigate = vi.fn();
    queryMocks.useNavigate.mockReturnValue(navigate);
    queryMocks.useIsVPCCustomRoutingEnabled.mockReturnValue({
      isLoading: false,
      isVPCCustomRoutingEnabled: true,
    });

    const { container } = renderWithTheme(<VPCDetail />);

    fireEvent(
      container.querySelector('cds-tabs')!,
      new CustomEvent('tabs-change', { detail: { index: 1 } })
    );

    expect(navigate).toHaveBeenCalledWith({
      to: '/vpcs/$vpcId/routing-table',
    });
  });

  it('shows Not Found when /routing-table is deep-linked while disabled', () => {
    queryMocks.useMatchRoute.mockReturnValue(() => true);

    const { getByText, queryByTestId } = renderWithTheme(<VPCDetail />);

    expect(getByText('Not Found')).toBeVisible();
    expect(queryByTestId('vpc-routing-table-1')).not.toBeInTheDocument();
  });

  it('renders the Routing Table panel when /routing-table is deep-linked while enabled', () => {
    queryMocks.useMatchRoute.mockReturnValue(() => true);
    queryMocks.useIsVPCCustomRoutingEnabled.mockReturnValue({
      isLoading: false,
      isVPCCustomRoutingEnabled: true,
    });
    queryMocks.useVPCQuery.mockReturnValue({
      data: vpcFactory.build({
        id: 1,
        route_tables: [
          {
            id: 7,
            label: 'route-table-7',
            type: 'routetable',
            url: '/v4beta/networking/routetables/7',
          },
        ],
        subnets: subnetFactory.buildList(2),
      }),
    });

    const { getByTestId, queryByText } = renderWithTheme(<VPCDetail />);

    expect(getByTestId('vpc-routing-table-1')).toBeVisible();
    expect(queryByText('Not Found')).not.toBeInTheDocument();
  });

  it('waits for the feature flag before rendering a deep-linked Routing Table', () => {
    queryMocks.useMatchRoute.mockReturnValue(() => true);
    queryMocks.useIsVPCCustomRoutingEnabled.mockReturnValue({
      isLoading: true,
      isVPCCustomRoutingEnabled: false,
    });

    const { getByRole, queryByText } = renderWithTheme(<VPCDetail />);

    expect(getByRole('progressbar')).toBeVisible();
    expect(queryByText('Not Found')).not.toBeInTheDocument();
  });
});
