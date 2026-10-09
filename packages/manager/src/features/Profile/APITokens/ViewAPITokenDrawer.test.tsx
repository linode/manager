import { profileFactory } from '@linode/utilities';
import * as React from 'react';

import { accountFactory, appTokenFactory } from 'src/factories';
import { renderWithTheme } from 'src/utilities/testHelpers';

import { basePerms } from './utils';
import { ViewAPITokenDrawer } from './ViewAPITokenDrawer';

import type { UserType } from '@linode/api-v4';

// Mock the useProfile and useAccount hooks to immediately return the expected data, circumventing the HTTP request and loading state.
const queryMocks = vi.hoisted(() => ({
  useAccount: vi.fn().mockReturnValue({}),
  useProfile: vi.fn().mockReturnValue({}),
}));

vi.mock('@linode/queries', async () => {
  const actual = await vi.importActual<any>('@linode/queries');
  return {
    ...actual,
    useAccount: queryMocks.useAccount,
    useProfile: queryMocks.useProfile,
  };
});

// The account factory includes the 'AI Inference' capability by default, which
// is required (along with the feature flag) for the Inference scope to render.
// We add the 'NAT Gateway' capability here so tests can enable the NAT Gateways
// scope via the feature flag alone.
beforeEach(() => {
  queryMocks.useAccount.mockReturnValue({
    data: accountFactory.build({
      capabilities: ['AI Inference', 'NAT Gateway'],
    }),
  });
});

// TODO: Parent/Child - add back after API code is in prod. Replace basePerms with nonParentPerms.
// const nonParentPerms = basePerms.filter((value) => value !== 'child_account');

const token = appTokenFactory.build({ label: 'my-token', scopes: '*' });
const limitedToken = appTokenFactory.build({
  label: 'my-limited-token',
  scopes: '',
});

const props = {
  onClose: vi.fn(),
  open: true,
  token,
};

const ariaLabel = 'aria-label';

describe('View API Token Drawer', () => {
  it('the token label should be visible', () => {
    const { getByText } = renderWithTheme(<ViewAPITokenDrawer {...props} />);

    expect(getByText(token.label)).toBeVisible();
  });

  it('should show all permissions as read/write with wildcard scopes', () => {
    // We want to show all perms for this test, even perms specific to Parent/Child accounts.
    queryMocks.useProfile.mockReturnValue({
      data: profileFactory.build({ user_type: 'parent' }),
    });

    const { getByTestId } = renderWithTheme(<ViewAPITokenDrawer {...props} />, {
      flags: {
        inferencePlatform: true,
        natgateway: { beta: false, enabled: true, ga: true },
      },
    });
    for (const permissionName of basePerms) {
      expect(getByTestId(`perm-${permissionName}`)).toHaveAttribute(
        ariaLabel,
        `This token has 2 access for ${permissionName}`
      );
    }
  });

  it('should show all permissions as No Access with no scopes', () => {
    // We want to show all perms for this test, even perms specific to Parent/Child accounts.
    queryMocks.useProfile.mockReturnValue({
      data: profileFactory.build({ user_type: 'parent' }),
    });

    const { getByTestId } = renderWithTheme(
      <ViewAPITokenDrawer {...props} token={limitedToken} />,
      {
        flags: {
          inferencePlatform: true,
          natgateway: { beta: false, enabled: true, ga: true },
        },
      }
    );
    for (const permissionName of basePerms) {
      expect(getByTestId(`perm-${permissionName}`)).toHaveAttribute(
        ariaLabel,
        `This token has 0 access for ${permissionName}`
      );
    }
  });

  it('only account has read/write, all others are no access', () => {
    // We want to show all perms for this test, even perms specific to Parent/Child accounts.
    queryMocks.useProfile.mockReturnValue({
      data: profileFactory.build({ user_type: 'parent' }),
    });

    const { getByTestId } = renderWithTheme(
      <ViewAPITokenDrawer
        {...props}
        token={appTokenFactory.build({ scopes: 'account:read_write' })}
      />,
      {
        flags: {
          inferencePlatform: true,
          natgateway: { beta: false, enabled: true, ga: true },
        },
      }
    );
    for (const permissionName of basePerms) {
      // We only expect account to have read/write for this test
      const expectedScopeLevel = permissionName === 'account' ? 2 : 0;
      expect(getByTestId(`perm-${permissionName}`)).toHaveAttribute(
        ariaLabel,
        `This token has ${expectedScopeLevel} access for ${permissionName}`
      );
    }
  });

  it('check table for more complex permissions', () => {
    // We want to show all perms for this test, even perms specific to Parent/Child accounts.
    queryMocks.useProfile.mockReturnValue({
      data: profileFactory.build({ user_type: 'parent' }),
    });

    const { getByTestId } = renderWithTheme(
      <ViewAPITokenDrawer
        {...props}
        token={appTokenFactory.build({
          scopes:
            'databases:read_only domains:read_write child_account:read_write events:read_write firewall:read_write images:read_write ips:read_write linodes:read_only lke:read_only longview:read_write monitor:read_only natgateways:read_write nodebalancers:read_write object_storage:read_only stackscripts:read_write volumes:read_only vpc:read_write',
        })}
      />,
      {
        flags: {
          inferencePlatform: true,
          natgateway: { beta: false, enabled: true, ga: true },
        },
      }
    );

    const expectedScopeLevels = {
      account: 0,
      child_account: 2,
      databases: 1,
      domains: 2,
      events: 2,
      firewall: 2,
      images: 2,
      inference: 0,
      ips: 2,
      linodes: 1,
      lke: 1,
      longview: 2,
      monitor: 1,
      natgateways: 2,
      nodebalancers: 2,
      object_storage: 1,
      stackscripts: 2,
      volumes: 1,
      vpc: 2,
    } as const;

    for (const permissionName of basePerms) {
      const expectedScopeLevel = expectedScopeLevels[permissionName];
      expect(getByTestId(`perm-${permissionName}`)).toHaveAttribute(
        ariaLabel,
        `This token has ${expectedScopeLevel} access for ${permissionName}`
      );
    }
  });

  describe('Parent/Child: User Roles', () => {
    const setupAndRender = (userType: UserType) => {
      queryMocks.useProfile.mockReturnValue({
        data: profileFactory.build({ user_type: userType }),
      });

      return renderWithTheme(<ViewAPITokenDrawer {...props} />);
    };

    const testChildScopeNotDisplayed = (userType: UserType) => {
      const { queryByText } = setupAndRender(userType);
      const childScope = queryByText('Child Account Access');
      expect(childScope).not.toBeInTheDocument();
    };

    it('should not display the Child Account Access scope for a user account without a parent user type', () => {
      testChildScopeNotDisplayed('default');
    });

    it('should not display the Child Account Access scope for "delegate" user type', () => {
      testChildScopeNotDisplayed('delegate');
    });

    it('should not display the Child Account Access scope for "child" user type', () => {
      testChildScopeNotDisplayed('child');
    });
  });

  describe('Inference scope visibility', () => {
    it('should show the Inference scope when Inference Platform is enabled', () => {
      const tokenWithInference = appTokenFactory.build({
        label: 'token-with-inference',
        scopes: 'inference:read_write',
      });

      const { getByText } = renderWithTheme(
        <ViewAPITokenDrawer {...props} token={tokenWithInference} />,
        { flags: { inferencePlatform: true } }
      );
      const inferenceScope = getByText('Inference');
      expect(inferenceScope).toBeInTheDocument();
    });

    it('should not show the Inference scope when Inference Platform is disabled', () => {
      const tokenWithInference = appTokenFactory.build({
        label: 'token-with-inference',
        scopes: 'inference:read_write',
      });

      const { queryByText } = renderWithTheme(
        <ViewAPITokenDrawer {...props} token={tokenWithInference} />,
        { flags: { inferencePlatform: false } }
      );
      const inferenceScope = queryByText('Inference');
      expect(inferenceScope).not.toBeInTheDocument();
    });
  });

  describe('NAT Gateways scope visibility', () => {
    const tokenWithNATGateways = appTokenFactory.build({
      label: 'token-with-natgateways',
      scopes: 'natgateways:read_write',
    });

    it('should show the NAT Gateways scope when the feature is enabled', () => {
      const { getByText } = renderWithTheme(
        <ViewAPITokenDrawer {...props} token={tokenWithNATGateways} />,
        { flags: { natgateway: { beta: false, enabled: true, ga: true } } }
      );
      const natGatewaysScope = getByText('NAT Gateways');
      expect(natGatewaysScope).toBeInTheDocument();
    });

    it('should not show the NAT Gateways scope when the feature flag is disabled', () => {
      const { queryByText } = renderWithTheme(
        <ViewAPITokenDrawer {...props} token={tokenWithNATGateways} />,
        { flags: { natgateway: { beta: false, enabled: false, ga: true } } }
      );
      const natGatewaysScope = queryByText('NAT Gateways');
      expect(natGatewaysScope).not.toBeInTheDocument();
    });

    it('should not show the NAT Gateways scope when the account lacks the capability', () => {
      queryMocks.useAccount.mockReturnValue({
        data: accountFactory.build({ capabilities: ['AI Inference'] }),
      });

      const { queryByText } = renderWithTheme(
        <ViewAPITokenDrawer {...props} token={tokenWithNATGateways} />,
        { flags: { natgateway: { beta: false, enabled: true, ga: true } } }
      );
      const natGatewaysScope = queryByText('NAT Gateways');
      expect(natGatewaysScope).not.toBeInTheDocument();
    });
  });
});
