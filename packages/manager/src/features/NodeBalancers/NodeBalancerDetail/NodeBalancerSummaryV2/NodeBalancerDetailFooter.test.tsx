import { nodeBalancerFactory } from '@linode/utilities';
import { fireEvent, waitFor } from '@testing-library/react';
import React from 'react';

import { renderWithTheme } from 'src/utilities/testHelpers';

import { NodeBalancerDetailFooter } from './NodeBalancerDetailFooter';

type MockTagCellProps = {
  disabled?: boolean;
  entity?: string;
  tags: string[];
  updateTags: (tags: string[]) => Promise<unknown>;
  view: 'inline' | 'panel';
};

const queryMocks = vi.hoisted(() => ({
  mockTagCell: vi.fn(),
  updateNodeBalancer: vi.fn().mockResolvedValue({}),
  useNodebalancerUpdateMutation: vi.fn(),
  usePermissions: vi.fn(),
}));

// Mirrors the real TagCell: the "Add a tag" button is gated by the account-wide
// is_account_admin permission, while `disabled` (tag editing/deleting) is
// whatever the consumer passes in.
vi.mock('src/components/TagCell/TagCell', () => ({
  TagCell: (props: MockTagCellProps) => {
    queryMocks.mockTagCell(props);

    const { data: accountPermissions } = queryMocks.usePermissions('account', [
      'is_account_admin',
    ]);

    return (
      <div>
        <div>{props.entity}</div>
        <button
          aria-disabled={
            !accountPermissions?.is_account_admin ? 'true' : undefined
          }
        >
          Add a tag
        </button>
        <button
          aria-disabled={props.disabled ? 'true' : undefined}
          onClick={() => void props.updateTags(['updated-tag'])}
        >
          Save tags
        </button>
        <div>{props.tags.join(', ')}</div>
        <div>{props.view}</div>
      </div>
    );
  },
}));

vi.mock('src/features/IAM/hooks/usePermissions', () => ({
  usePermissions: queryMocks.usePermissions,
}));

vi.mock('@linode/queries', async () => {
  const actual = await vi.importActual('@linode/queries');
  return {
    ...actual,
    useNodebalancerUpdateMutation: queryMocks.useNodebalancerUpdateMutation,
  };
});

describe('NodeBalancerDetailFooter', () => {
  const nodebalancer = nodeBalancerFactory.build({
    id: 1,
    tags: ['very-long-tag'],
  });

  const mockPermissions = (permissions: {
    is_account_admin?: boolean;
    update_nodebalancer?: boolean;
  }) => {
    queryMocks.usePermissions.mockImplementation((resource: string) =>
      resource === 'account'
        ? { data: { is_account_admin: permissions.is_account_admin ?? false } }
        : {
            data: {
              update_nodebalancer: permissions.update_nodebalancer ?? false,
            },
          }
    );
  };

  beforeEach(() => {
    queryMocks.mockTagCell.mockReset();
    queryMocks.updateNodeBalancer.mockReset();
    queryMocks.updateNodeBalancer.mockResolvedValue({});
    queryMocks.useNodebalancerUpdateMutation.mockReturnValue({
      mutateAsync: queryMocks.updateNodeBalancer,
    });
    mockPermissions({});
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  it('disables Add a tag when the user is not an account admin', () => {
    mockPermissions({ is_account_admin: false, update_nodebalancer: true });

    const { getByText } = renderWithTheme(
      <NodeBalancerDetailFooter nodebalancer={nodebalancer} />
    );

    expect(getByText('Add a tag')).toHaveAttribute('aria-disabled', 'true');
    expect(getByText('Save tags')).not.toHaveAttribute('aria-disabled');
  });

  it('disables tag editing when the user lacks nodebalancer update permission', () => {
    mockPermissions({ is_account_admin: false, update_nodebalancer: false });

    const { getByText } = renderWithTheme(
      <NodeBalancerDetailFooter nodebalancer={nodebalancer} />
    );

    expect(getByText('Add a tag')).toHaveAttribute('aria-disabled', 'true');
    expect(getByText('Save tags')).toHaveAttribute('aria-disabled', 'true');
    expect(queryMocks.mockTagCell).toHaveBeenCalledWith(
      expect.objectContaining({
        disabled: true,
        entity: 'NodeBalancer',
        tags: nodebalancer.tags,
        view: 'inline',
      })
    );
  });

  it('updates nodebalancer tags when the user has update permission', async () => {
    mockPermissions({ is_account_admin: true, update_nodebalancer: true });

    const { getByText } = renderWithTheme(
      <NodeBalancerDetailFooter nodebalancer={nodebalancer} />
    );

    fireEvent.click(getByText('Save tags'));

    await waitFor(() => {
      expect(queryMocks.updateNodeBalancer).toHaveBeenCalledWith({
        tags: ['updated-tag'],
      });
    });
  });
});
