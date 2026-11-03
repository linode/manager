import { regionFactory } from '@linode/utilities';
import { within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as React from 'react';

import { subnetFactory } from 'src/factories';
import { vpcFactory } from 'src/factories/vpcs';
import { renderWithTheme } from 'src/utilities/testHelpers';

import { VPCSummary } from './VPCSummary';

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  useRegionsQuery: vi.fn(),
  useVPCPermissions: vi.fn(),
}));

vi.mock('@linode/queries', async () => {
  const actual =
    await vi.importActual<typeof import('@linode/queries')>('@linode/queries');
  return {
    ...actual,
    useRegionsQuery: mocks.useRegionsQuery,
  };
});

vi.mock('@tanstack/react-router', async () => {
  const actual = await vi.importActual<typeof import('@tanstack/react-router')>(
    '@tanstack/react-router'
  );
  return {
    ...actual,
    useNavigate: () => mocks.navigate,
  };
});

vi.mock('../permissions/useVPCPermissions', () => ({
  useVPCPermissions: mocks.useVPCPermissions,
}));

describe('VPCSummary', () => {
  beforeEach(() => {
    mocks.navigate.mockReset();
    mocks.useRegionsQuery.mockReturnValue({
      data: [
        regionFactory.build({
          id: 'us-east',
          label: 'US, Newark, NJ',
        }),
      ],
    });
    mocks.useVPCPermissions.mockReturnValue({
      data: { delete_vpc: true, update_vpc: true },
      isLoading: false,
    });
  });

  it('renders the legacy summary fields and resolves the region label', () => {
    const vpc = vpcFactory.build({
      created: '2023-07-12T16:08:53',
      id: 42,
      subnets: [subnetFactory.build()],
      updated: '2023-07-12T16:08:54',
    });

    const { getByText } = renderWithTheme(
      <VPCSummary isVPCCustomRoutingEnabled={false} vpc={vpc} />
    );

    expect(getByText('Subnets')).toBeVisible();
    expect(getByText('1')).toBeVisible();
    expect(getByText('Resources')).toBeVisible();
    expect(getByText('11')).toBeVisible();
    expect(getByText('US, Newark, NJ')).toBeVisible();
    expect(getByText('42')).toBeVisible();
    expect(getByText(vpc.created)).toBeVisible();
    expect(getByText(vpc.updated)).toBeVisible();
  });

  it('shows Nitro-specific VPC fields and the default IPv4 range', () => {
    const vpc = vpcFactory.build({ vpc_type: 'rdma' });

    const { getByText } = renderWithTheme(
      <VPCSummary isVPCCustomRoutingEnabled={false} vpc={vpc} />,
      { flags: { nitro: { enabled: true } } }
    );

    expect(getByText('VPC Type')).toBeVisible();
    expect(getByText('RDMA')).toBeVisible();
    expect(getByText('VPC IPv4 Ranges')).toBeVisible();
    expect(getByText('RFC 1918 (default)')).toBeVisible();
  });

  it('groups the Custom Routing summary into the intended columns', () => {
    const vpc = vpcFactory.build({
      description: 'Private network for web services',
      ipv4: [{ range: '10.0.0.0/24' }],
      vpc_type: 'rdma',
    });

    const { container } = renderWithTheme(
      <VPCSummary isVPCCustomRoutingEnabled vpc={vpc} />,
      { flags: { nitro: { enabled: true } } }
    );
    const summary = container.querySelector('[data-qa-vpc-summary]');
    const columns = Array.from(summary?.children ?? []);

    expect(columns).toHaveLength(3);
    [
      ['Subnets', 'Resources', 'VPC ID'],
      ['Region', 'Created', 'Updated'],
      ['VPC Type', 'VPC IPv4 Ranges', 'Description'],
    ].forEach((labels, index) => {
      labels.forEach((label) => {
        expect(
          within(columns![index] as HTMLElement).getByText(label)
        ).toBeVisible();
      });
    });
    expect(within(columns![2] as HTMLElement).getByText('RDMA')).toBeVisible();
    expect(
      within(columns![2] as HTMLElement).getByText('10.0.0.0/24')
    ).toBeVisible();
    expect(
      within(columns![2] as HTMLElement).getByText(vpc.description)
    ).toBeVisible();
  });

  it('disables actions based on permissions and navigates to the selected action', async () => {
    const user = userEvent.setup();
    mocks.useVPCPermissions.mockReturnValue({
      data: { delete_vpc: false, update_vpc: true },
      isLoading: false,
    });

    const { getByRole } = renderWithTheme(
      <VPCSummary
        isVPCCustomRoutingEnabled={false}
        vpc={vpcFactory.build({ id: 42 })}
      />
    );

    expect(getByRole('button', { name: 'Edit' })).toBeEnabled();
    expect(getByRole('button', { name: 'Delete' })).toBeDisabled();
    await user.click(getByRole('button', { name: 'Edit' }));
    expect(mocks.navigate).toHaveBeenCalledWith({
      params: { action: 'edit', vpcId: 42 },
      to: '/vpcs/$vpcId/detail/$action',
    });
  });

  it('disables both actions while permissions are loading', () => {
    mocks.useVPCPermissions.mockReturnValue({
      data: { delete_vpc: true, update_vpc: true },
      isLoading: true,
    });

    const { getByRole } = renderWithTheme(
      <VPCSummary isVPCCustomRoutingEnabled={false} vpc={vpcFactory.build()} />
    );

    expect(getByRole('button', { name: 'Edit' })).toBeDisabled();
    expect(getByRole('button', { name: 'Delete' })).toBeDisabled();
  });
});
