import { fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as React from 'react';

import { apiKeyFactory } from 'src/factories/inferencePlatform';
import { renderWithTheme } from 'src/utilities/testHelpers';

import { ApiKeyActions } from './ApiKeyActions';
import { ApiKeyDetailsDrawer } from './ApiKeyDetailsDrawer';
import { ApiKeyManagement } from './ApiKeyManagement';
import { CreateApiKeyDrawer } from './CreateApiKeyDrawer';
import { RevokeApiKeyDialog } from './RevokeApiKeyDialog';

import type * as LinodeQueries from '@linode/queries';

const mocks = vi.hoisted(() => ({
  account: {
    can: vi.fn(),
    isChecking: false,
    isError: false,
    reason: 'Permission denied.',
    refetch: vi.fn(),
  },
  entity: {
    can: vi.fn(),
    isChecking: false,
    isError: false,
    reason: 'Permission denied.',
    refetch: vi.fn(),
  },
  list: vi.fn(),
  create: vi.fn(),
  revoke: vi.fn(),
  revokeMutation: vi.fn(),
  usage: vi.fn(),
}));

vi.mock('../hooks/useInferenceApiKeyPermissions', () => ({
  useInferenceAccountPermissions: () => mocks.account,
  useInferenceApiKeyEntityPermissions: () => mocks.entity,
}));

vi.mock('@linode/queries', async (importOriginal) => ({
  ...(await importOriginal<typeof LinodeQueries>()),
  useAllInferenceApiKeysQuery: mocks.list,
  useCreateInferenceApiKeyMutation: () => ({
    mutateAsync: mocks.create,
    isPending: false,
    reset: vi.fn(),
  }),
  useInferenceUsageQuery: mocks.usage,
  useRevokeInferenceApiKeyMutation: mocks.revokeMutation,
}));

const apiKey = apiKeyFactory.build({
  description: 'Private description',
  key_type: 'user',
  label: 'Private key',
  status: 'active',
});

const cdsButton = (text: string) => {
  const button = Array.from(document.getElementsByTagName('cds-button')).find(
    (element) => element.textContent?.trim() === text
  );
  expect(button).toBeDefined();
  return button as HTMLElement & { disabled: boolean };
};

describe('API key permission wiring', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.account.can.mockReturnValue(true);
    mocks.entity.can.mockReturnValue(true);
    Object.assign(mocks.account, {
      isChecking: false,
      isError: false,
      reason: 'Permission denied.',
    });
    Object.assign(mocks.entity, {
      isChecking: false,
      isError: false,
      reason: 'Permission denied.',
    });
    mocks.list.mockReturnValue({ data: [apiKey], isLoading: false });
    mocks.create.mockResolvedValue({ ...apiKey, key: 'once-only-secret' });
    mocks.usage.mockReturnValue({});
    mocks.revoke.mockResolvedValue(undefined);
    mocks.revokeMutation.mockReturnValue({
      mutateAsync: mocks.revoke,
      reset: vi.fn(),
      isPending: false,
    });
  });

  it.each(['denied', 'checking', 'error'])(
    'enables listing and filters when account view is %s',
    async (state) => {
      mocks.account.can.mockReturnValue(false);
      mocks.account.isChecking = state === 'checking';
      mocks.account.isError = state === 'error';
      const { getByText } = renderWithTheme(<ApiKeyManagement />);

      expect(mocks.list).toHaveBeenLastCalledWith({}, {}, true);
      expect(getByText(apiKey.label)).toBeVisible();
      expect(cdsButton('Create API Key').disabled).toBe(true);
      for (const tag of ['cds-text-field', 'cds-select', 'cds-checkbox']) {
        expect(document.getElementsByTagName(tag)[0]).not.toHaveAttribute(
          'disabled'
        );
      }
    }
  );

  it.each([true, false])(
    'disables permission tooltips when access is allowed: %s',
    async (allowed) => {
      mocks.account.can.mockReturnValue(allowed);
      mocks.entity.can.mockImplementation(
        (permission: string) =>
          permission === 'view_inference_api_key' || allowed
      );
      renderWithTheme(
        <>
          <ApiKeyManagement />
          <CreateApiKeyDrawer onClose={vi.fn()} open />
          <ApiKeyDetailsDrawer apiKey={apiKey} onClose={vi.fn()} open />
          <RevokeApiKeyDialog apiKey={apiKey} onClose={vi.fn()} open />
        </>
      );

      await waitFor(() => {
        const tooltips = Array.from(
          document.getElementsByTagName('cds-tooltip')
        ).filter(
          (element) =>
            (element as HTMLElement & { tooltipText: string }).tooltipText ===
            'Permission denied.'
        );
        expect(tooltips.length).toBeGreaterThanOrEqual(6);
        for (const tooltip of tooltips) {
          expect(
            (tooltip as HTMLElement & { disabled: boolean }).disabled
          ).toBe(allowed);
        }
      });
    }
  );

  it('keeps cached details and editing available after a permission refresh fails', () => {
    const onClose = vi.fn();
    const view = renderWithTheme(
      <ApiKeyDetailsDrawer apiKey={apiKey} onClose={onClose} open />
    );
    mocks.entity.isError = true;
    view.rerender(
      <ApiKeyDetailsDrawer apiKey={apiKey} onClose={onClose} open />
    );
    expect(view.getByText(apiKey.description)).toBeVisible();
    expect(view.getByLabelText('Edit Name')).not.toHaveAttribute('disabled');
    expect(view.queryByText('Retry')).not.toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it.each(['checking', 'error', 'denied'])(
    'closes an open drawer without cached view access while %s',
    (state) => {
      mocks.entity.can.mockReturnValue(false);
      mocks.entity.isChecking = state === 'checking';
      mocks.entity.isError = state === 'error';
      const onClose = vi.fn();
      const view = renderWithTheme(
        <ApiKeyDetailsDrawer apiKey={apiKey} onClose={onClose} open />
      );
      expect(onClose).toHaveBeenCalledOnce();
      expect(view.queryByText(apiKey.description)).not.toBeInTheDocument();
      view.rerender(
        <ApiKeyDetailsDrawer apiKey={apiKey} onClose={onClose} open={false} />
      );
      expect(onClose).toHaveBeenCalledOnce();
    }
  );

  it('disables per-key actions independently of account grants', async () => {
    const user = userEvent.setup();
    mocks.entity.can.mockReturnValue(false);
    const onDetails = vi.fn();
    const onRevoke = vi.fn();
    const { getByLabelText, getByRole, queryByRole } = renderWithTheme(
      <ApiKeyActions
        apiKey={apiKey}
        onDetails={onDetails}
        onRevoke={onRevoke}
      />
    );

    await user.click(getByLabelText(apiKey.label));
    expect(getByRole('menuitem', { name: /Details/ })).toHaveAttribute(
      'aria-disabled',
      'true'
    );
    expect(getByRole('menuitem', { name: /Revoke key/ })).toHaveAttribute(
      'aria-disabled',
      'true'
    );
    expect(onDetails).not.toHaveBeenCalled();
    expect(onRevoke).not.toHaveBeenCalled();
    expect(queryByRole('menuitem', { name: /Delete key/ })).toBeNull();
  });

  it.each(['active', 'expired', 'revoked'] as const)(
    'offers revoke only for non-revoked keys and never deletion for a %s key',
    async (status) => {
      const user = userEvent.setup();
      const { getByLabelText, getByRole, queryByRole } = renderWithTheme(
        <ApiKeyActions
          apiKey={{ ...apiKey, status }}
          onDetails={vi.fn()}
          onRevoke={vi.fn()}
        />
      );
      await user.click(getByLabelText(apiKey.label));
      expect(getByRole('menuitem', { name: 'Details' })).toBeEnabled();
      expect(queryByRole('menuitem', { name: 'Delete key' })).toBeNull();
      if (status === 'revoked') {
        expect(queryByRole('menuitem', { name: 'Revoke key' })).toBeNull();
      } else {
        expect(getByRole('menuitem', { name: 'Revoke key' })).toBeEnabled();
      }
    }
  );

  it('keeps revoked keys listed with details but no destructive actions', async () => {
    const user = userEvent.setup();
    const revokedKey = { ...apiKey, status: 'revoked' as const };
    mocks.list.mockReturnValue({ data: [revokedKey], isLoading: false });
    const { getByLabelText, getByRole, getByText, queryByRole } =
      renderWithTheme(<ApiKeyManagement />);

    expect(getByText(apiKey.label)).toBeVisible();
    await user.click(getByLabelText(apiKey.label));
    expect(queryByRole('menuitem', { name: /Revoke key/ })).toBeNull();
    expect(queryByRole('menuitem', { name: /Delete key/ })).toBeNull();
    expect(getByRole('menuitem', { name: 'Details' })).toBeEnabled();
  });

  it('does not submit another revocation while pending', async () => {
    const user = userEvent.setup();
    mocks.revokeMutation.mockReturnValue({
      mutateAsync: mocks.revoke,
      reset: vi.fn(),
      isPending: true,
    });
    const view = renderWithTheme(
      <RevokeApiKeyDialog apiKey={apiKey} onClose={vi.fn()} open />
    );
    await user.type(view.getByRole('textbox'), apiKey.label);
    fireEvent.click(cdsButton('Revoke API key'));
    expect(mocks.revoke).not.toHaveBeenCalled();
  });

  it('keeps the confirmation open and displays revocation errors', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const error = [{ reason: 'Unable to revoke this key.' }];
    mocks.revoke.mockRejectedValue(error);
    const view = renderWithTheme(
      <RevokeApiKeyDialog apiKey={apiKey} onClose={onClose} open />
    );
    await user.type(view.getByRole('textbox'), apiKey.label);
    fireEvent.click(cdsButton('Revoke API key'));
    await waitFor(() => expect(mocks.revoke).toHaveBeenCalledWith(apiKey.id));
    mocks.revokeMutation.mockReturnValue({
      mutateAsync: mocks.revoke,
      reset: vi.fn(),
      isPending: false,
      error,
    });
    view.rerender(
      <RevokeApiKeyDialog apiKey={apiKey} onClose={onClose} open />
    );
    expect(view.getByText(error[0].reason)).toBeVisible();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('cancels revocation without sending a request', () => {
    const onClose = vi.fn();
    renderWithTheme(
      <RevokeApiKeyDialog apiKey={apiKey} onClose={onClose} open />
    );
    fireEvent.click(cdsButton('Cancel'));
    expect(onClose).toHaveBeenCalledOnce();
    expect(mocks.revokeMutation().reset).toHaveBeenCalledOnce();
    expect(mocks.revoke).not.toHaveBeenCalled();
  });

  it('disables an active edit and conceals details immediately when view is lost', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    const onClose = vi.fn();
    const Harness = () => {
      const [, refresh] = React.useState(0);
      return (
        <>
          <button onClick={() => refresh((value) => value + 1)}>Refresh</button>
          <ApiKeyDetailsDrawer
            apiKey={apiKey}
            onClose={onClose}
            onSave={onSave}
            open
          />
        </>
      );
    };
    const { getByLabelText, getByText, queryByText } = renderWithTheme(
      <Harness />
    );

    await user.click(getByLabelText('Edit Name'));
    const field = document.getElementsByTagName('cds-text-field')[0];
    fireEvent(field, new CustomEvent('change', { detail: 'Changed key' }));
    mocks.entity.can.mockImplementation(
      (permission: string) => permission === 'view_inference_api_key'
    );
    await user.click(getByText('Refresh'));
    expect(cdsButton('Save Changes').disabled).toBe(true);
    fireEvent.click(cdsButton('Save Changes'));
    expect(onSave).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();

    mocks.entity.can.mockReturnValue(false);
    await user.click(getByText('Refresh'));
    expect(queryByText(apiKey.description)).not.toBeInTheDocument();
    expect(queryByText(apiKey.label)).not.toBeInTheDocument();
    expect(mocks.usage).toHaveBeenLastCalledWith(expect.anything(), false);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('rechecks revoke permission after the confirmation has been entered', async () => {
    const user = userEvent.setup();
    const Harness = () => {
      const [, refresh] = React.useState(0);
      return (
        <>
          <button onClick={() => refresh((value) => value + 1)}>Refresh</button>
          <RevokeApiKeyDialog apiKey={apiKey} onClose={vi.fn()} open />
        </>
      );
    };
    const { getByRole, getByText } = renderWithTheme(<Harness />);
    await user.type(getByRole('textbox'), apiKey.label);
    expect(cdsButton('Revoke API key').disabled).toBe(false);
    mocks.entity.can.mockReturnValue(false);
    await user.click(getByText('Refresh'));
    expect(cdsButton('Revoke API key').disabled).toBe(true);
    fireEvent.click(cdsButton('Revoke API key'));
    expect(mocks.revoke).not.toHaveBeenCalled();
  });

  it('guards a denied create handler even when its host receives a click', () => {
    mocks.account.can.mockReturnValue(false);
    renderWithTheme(<CreateApiKeyDrawer onClose={vi.fn()} open />);
    const field = document.getElementsByTagName('cds-text-field')[0];
    fireEvent(field, new CustomEvent('change', { detail: 'New key' }));
    expect(cdsButton('Create API key').disabled).toBe(true);
    fireEvent.click(cdsButton('Create API key'));
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it('allows creation and the once-only secret without account list access', async () => {
    const user = userEvent.setup();
    mocks.account.can.mockImplementation(
      (permission: string) => permission === 'create_inference_api_key'
    );
    const { getByText } = renderWithTheme(<ApiKeyManagement />);
    await user.click(cdsButton('Create API Key'));
    const field = document.getElementsByTagName('cds-text-field')[1];
    fireEvent(field, new CustomEvent('change', { detail: 'New key' }));
    await user.click(cdsButton('Create API key'));
    await waitFor(() =>
      expect(getByText('I Have Saved My API Key')).toBeVisible()
    );
    expect(mocks.create).toHaveBeenCalledOnce();
    expect(getByText(apiKey.label)).toBeVisible();
    expect(mocks.list).toHaveBeenLastCalledWith({}, {}, true);
  });
});
