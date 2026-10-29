import * as React from 'react';

import { subnetFactory } from 'src/factories';
import { renderWithTheme } from 'src/utilities/testHelpers';

import { SubnetDeleteDialog } from './SubnetDeleteDialog';

vi.mock('src/features/VPCs/permissions/useVPCPermissions', () => ({
  useVPCPermissions: () => ({
    data: { update_vpc: true },
    isLoading: false,
  }),
}));

import type { ManagerPreferences } from '@linode/utilities';

const props = {
  isFetching: false,
  onClose: vi.fn(),
  open: true,
  subnet: subnetFactory.build({ label: 'some subnet' }),
  vpcId: 1,
};

const preference: ManagerPreferences['type_to_confirm'] = true;

const queryMocks = vi.hoisted(() => ({
  usePreferences: vi.fn().mockReturnValue({}),
}));

vi.mock('@linode/queries', async () => {
  const actual = await vi.importActual('@linode/queries');
  return {
    ...actual,
    usePreferences: queryMocks.usePreferences,
  };
});

queryMocks.usePreferences.mockReturnValue({
  data: preference,
});

describe('Delete Subnet dialog', () => {
  it('should render a SubnetDeleteDialog', () => {
    queryMocks.usePreferences.mockReturnValue({
      data: preference,
    });

    const { getByText } = renderWithTheme(<SubnetDeleteDialog {...props} />);

    expect(getByText('Delete Subnet some subnet')).toBeVisible();
    expect(getByText('Subnet Label')).toBeVisible();
    expect(getByText('Cancel')).toBeVisible();
    expect(getByText('Delete')).toBeVisible();
  });
});
