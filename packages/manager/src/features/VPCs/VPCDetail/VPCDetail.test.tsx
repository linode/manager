import { regionFactory } from '@linode/utilities';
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
  useFirewallSettingsQuery: vi.fn().mockReturnValue({}),
  useRegionsQuery: vi.fn().mockReturnValue({}),
  userPermissions: vi.fn(() => ({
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

describe('VPC Detail Summary section', () => {
  beforeEach(() => {
    queryMocks.useLocation.mockReturnValue({
      pathname: '/vpcs/1',
    });
    queryMocks.useParams.mockReturnValue({
      vpcId: 1,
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
    expect(queryByText('IPv4 Ranges')).not.toBeInTheDocument();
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

  it('should display read more/less button in description if there are more than 150 characters', async () => {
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

    const { getByTestId } = renderWithTheme(<VPCDetail />);

    const readMoreButton = getByTestId('show-description-button');
    expect(readMoreButton.innerHTML).toBe('Read More');

    await userEvent.click(readMoreButton);
    expect(readMoreButton.innerHTML).toBe('Read Less');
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
      data: {
        update_vpc: true,
        delete_vpc: true,
      },
    });

    const { getByText } = renderWithTheme(<VPCDetail />);

    expect(getByText('Edit')).toBeEnabled();
    expect(getByText('Delete')).toBeEnabled();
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
    const { queryByText } = renderWithTheme(<VPCDetail />);

    expect(queryByText('VPC Route Table')).not.toBeInTheDocument();
  });

  it('shows the Subnets and Routing Table tabs when the feature is enabled', () => {
    queryMocks.useIsVPCCustomRoutingEnabled.mockReturnValue({
      isLoading: false,
      isVPCCustomRoutingEnabled: true,
    });

    const { getByRole, getByTestId, queryByRole } = renderWithTheme(
      <VPCDetail />
    );

    expect(getByRole('tab', { name: 'Subnets (2)' })).toBeVisible();
    const routeTableTab = getByRole('tab', { name: /VPC Route Table/ });
    expect(routeTableTab).toBeVisible();
    expect(routeTableTab).toContainElement(getByTestId('newFeatureChip'));
    expect(
      queryByRole('heading', { name: 'Subnets (2)' })
    ).not.toBeInTheDocument();
  });

  it('renders Not Found when /routing-table is deep-linked while disabled', () => {
    queryMocks.useMatchRoute.mockReturnValue(() => true);

    const { getByText, queryByText } = renderWithTheme(<VPCDetail />);

    expect(getByText('Not Found')).toBeVisible();
    expect(queryByText('Summary')).not.toBeInTheDocument();
  });

  it('renders the Routing Table panel when /routing-table is deep-linked while enabled', () => {
    queryMocks.useMatchRoute.mockReturnValue(() => true);
    queryMocks.useIsVPCCustomRoutingEnabled.mockReturnValue({
      isLoading: false,
      isVPCCustomRoutingEnabled: true,
    });

    const { getByTestId, queryByText } = renderWithTheme(<VPCDetail />);

    expect(getByTestId('vpc-routing-table-1')).toBeVisible();
    expect(queryByText('Not Found')).not.toBeInTheDocument();
  });
});
