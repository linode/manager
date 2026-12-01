import userEvent from '@testing-library/user-event';
import * as React from 'react';

import { renderWithTheme } from 'src/utilities/testHelpers';

import { AutoEnroll } from './AutoEnroll';

const queryMocks = vi.hoisted(() => ({
  userPermissions: vi.fn(() => ({
    data: { update_account_settings: true },
    isLoading: false,
  })),
}));

vi.mock('src/features/Backups/permissions/useBackupsPermissions', () => ({
  useBackupsPermissions: queryMocks.userPermissions,
}));
describe('AutoEnroll display component', () => {
  it('should render', () => {
    const { getByText } = renderWithTheme(
      <AutoEnroll enabled={false} toggle={vi.fn()} />
    );
    expect(getByText('Auto Enroll All New Linodes in Backups')).toBeVisible();
  });
  it('enabled prop controls the toggle', () => {
    const { getByRole } = renderWithTheme(
      <AutoEnroll enabled={true} toggle={vi.fn()} />
    );
    expect(getByRole('switch')).toBeChecked();
  });
  it('the toggle props works', async () => {
    const toggle = vi.fn();
    const { getByRole } = renderWithTheme(
      <AutoEnroll enabled={true} toggle={toggle} />
    );
    await userEvent.click(getByRole('switch'));
    expect(toggle).toBeCalled();
  });
  it('should render its error prop', () => {
    const { getByText } = renderWithTheme(
      <AutoEnroll
        enabled={false}
        error="OMG! This is an error!"
        toggle={vi.fn()}
      />
    );
    expect(getByText('OMG! This is an error!')).toBeVisible();
  });

  it('should disable toggle when user does not have "update_account_settings" permission', () => {
    queryMocks.userPermissions.mockReturnValue({
      data: { update_account_settings: false },
      isLoading: false,
    });
    const { getByRole } = renderWithTheme(
      <AutoEnroll
        enabled={false}
        error="OMG! This is an error!"
        toggle={vi.fn()}
      />
    );
    expect(getByRole('switch')).toBeDisabled();
  });

  it('should disable toggle while permissions are loading', () => {
    queryMocks.userPermissions.mockReturnValue({
      data: { update_account_settings: true },
      isLoading: true,
    });
    const { getByRole } = renderWithTheme(
      <AutoEnroll enabled={false} toggle={vi.fn()} />
    );
    expect(getByRole('switch')).toBeDisabled();
  });
});
