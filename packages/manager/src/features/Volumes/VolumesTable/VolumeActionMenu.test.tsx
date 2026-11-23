import { within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import * as React from 'react';

import { volumeFactory } from 'src/factories';
import { renderWithTheme } from 'src/utilities/testHelpers';

import { VolumeActionMenu } from './VolumeActionMenu';

import type { Props } from './VolumeActionMenu';

const volume = volumeFactory.build({ linode_id: null, linode_label: null });

const props: Props = {
  handlers: {
    handleAttach: vi.fn(),
    handleClone: vi.fn(),
    handleDelete: vi.fn(),
    handleDetach: vi.fn(),
    handleDetails: vi.fn(),
    handleEdit: vi.fn(),
    handleManageTags: vi.fn(),
    handleResize: vi.fn(),
    handleUpgrade: vi.fn(),
  },
  isVolumesLanding: true,
  volume,
};

const queryMocks = vi.hoisted(() => ({
  usePermissions: vi.fn(),
}));

vi.mock('src/features/Volumes/permissions/useVolumePermissions', () => ({
  useVolumePermissions: queryMocks.usePermissions,
}));

describe('Volume action menu', () => {
  beforeEach(() => {
    queryMocks.usePermissions.mockReturnValue({
      data: {
        is_account_admin: true,
        update_linode: true,
        update_volume: true,
        attach_volume: true,
        delete_volume: true,
        resize_volume: true,
        clone_volume: true,
        detach_volume: true,
      },
      isLoading: false,
    });
  });

  it('should include basic Volume actions', async () => {
    const { getByLabelText, getByText } = renderWithTheme(
      <VolumeActionMenu {...props} />
    );

    const actionMenuButton = getByLabelText(
      `Action menu for Volume ${volume.label}`
    );

    await userEvent.click(actionMenuButton);

    for (const action of ['Show Config', 'Edit']) {
      expect(getByText(action)).toBeVisible();
    }
  });

  it('should include Attach if the Volume is not attached', async () => {
    const { getByLabelText, getByText, queryByText } = renderWithTheme(
      <VolumeActionMenu {...props} isVolumesLanding={true} />
    );

    const actionMenuButton = getByLabelText(
      `Action menu for Volume ${volume.label}`
    );

    await userEvent.click(actionMenuButton);

    expect(getByText('Attach')).toBeVisible();
    expect(queryByText('Detach')).toBeNull();
  });

  it('should include Detach if the Volume is attached', async () => {
    const attachedVolune = volumeFactory.build({
      linode_id: 2,
      linode_label: 'linode-2',
    });

    const { getByLabelText, getByText, queryByText } = renderWithTheme(
      <VolumeActionMenu {...props} volume={attachedVolune} />
    );

    const actionMenuButton = getByLabelText(
      `Action menu for Volume ${attachedVolune.label}`
    );

    await userEvent.click(actionMenuButton);

    expect(getByText('Detach')).toBeVisible();
    expect(queryByText('Attach')).toBeNull();
  });

  describe('permissions loading', () => {
    const grantedPermissions = {
      attach_volume: true,
      clone_volume: true,
      delete_volume: true,
      detach_volume: true,
      is_account_admin: true,
      resize_volume: true,
      update_linode: true,
      update_volume: true,
    };

    it('shows a loading indicator on each permission-gated action', async () => {
      queryMocks.usePermissions.mockReturnValue({
        data: grantedPermissions,
        isLoading: true,
      });

      const { getAllByTestId, getByLabelText, getByTestId, getByText } =
        renderWithTheme(<VolumeActionMenu {...props} />);

      await userEvent.click(
        getByLabelText(`Action menu for Volume ${volume.label}`)
      );

      for (const action of [
        'Show Config',
        'Edit',
        'Manage Tags',
        'Resize',
        'Clone',
        'Attach',
        'Delete',
      ]) {
        expect(getByText(action)).toBeVisible();
      }

      expect(getAllByTestId('permissions-loading')).toHaveLength(6);
      expect(
        within(getByTestId('Show Config')).queryByTestId('permissions-loading')
      ).not.toBeInTheDocument();
    });

    it('keeps the Detach indicator until Linode permissions resolve', async () => {
      const attachedVolume = volumeFactory.build({
        linode_id: 2,
        linode_label: 'linode-2',
      });

      queryMocks.usePermissions.mockImplementation((accessType: string) => {
        if (accessType === 'linode') {
          return {
            data: { update_linode: false },
            isLoading: true,
          };
        }

        return {
          data: grantedPermissions,
          isLoading: false,
        };
      });

      const { getAllByTestId, getByLabelText, getByTestId } = renderWithTheme(
        <VolumeActionMenu {...props} volume={attachedVolume} />
      );

      await userEvent.click(
        getByLabelText(`Action menu for Volume ${attachedVolume.label}`)
      );

      expect(getAllByTestId('permissions-loading')).toHaveLength(1);
      expect(
        within(getByTestId('Detach')).getByTestId('permissions-loading')
      ).toBeInTheDocument();
      expect(
        within(getByTestId('Edit')).queryByTestId('permissions-loading')
      ).not.toBeInTheDocument();
    });
  });

  it('should include Delete', async () => {
    const { getByLabelText, getByText } = renderWithTheme(
      <VolumeActionMenu {...props} />
    );

    const actionMenuButton = getByLabelText(
      `Action menu for Volume ${volume.label}`
    );

    await userEvent.click(actionMenuButton);

    expect(getByText('Delete')).toBeVisible();
  });

  describe('Volume details version', () => {
    it('should display basic actions outside the elipsis', () => {
      const { getByText } = renderWithTheme(
        <VolumeActionMenu {...props} isVolumeDetails={true} />
      );

      for (const action of ['Show Config', 'Resize']) {
        expect(getByText(action)).toBeVisible();
      }
    });

    it('should not display basic actions inside the elipsis', () => {
      const { getByLabelText } = renderWithTheme(
        <VolumeActionMenu {...props} isVolumeDetails={true} />
      );

      const actionMenuButton = getByLabelText(
        `Action menu for Volume ${volume.label}`
      );

      const { queryByText } = within(actionMenuButton);

      for (const action of ['Show Config', 'Resize']) {
        expect(queryByText(action)).not.toBeInTheDocument();
      }
    });

    it('should not display Manage Tags action', async () => {
      const { getByLabelText, queryByText } = renderWithTheme(
        <VolumeActionMenu {...props} isVolumeDetails={true} />
      );

      const actionMenuButton = getByLabelText(
        `Action menu for Volume ${volume.label}`
      );

      await userEvent.click(actionMenuButton);

      expect(queryByText('Manage Tags')).not.toBeInTheDocument();
    });

    it('should enable Detach if user has delete_linode and detach_volume permission', async () => {
      const attachedVolume = volumeFactory.build({
        linode_id: 2,
        linode_label: 'linode-2',
      });

      const { getByLabelText, getByText, queryByText } = renderWithTheme(
        <VolumeActionMenu {...props} volume={attachedVolume} />
      );

      const actionMenuButton = getByLabelText(
        `Action menu for Volume ${attachedVolume.label}`
      );

      await userEvent.click(actionMenuButton);

      expect(getByText('Detach')).toBeVisible();
      expect(queryByText('Detach')).toBeEnabled();
    });

    it('should disable Detach if user does not have delete_linode and has detach_volume permission', async () => {
      const attachedVolume = volumeFactory.build({
        linode_id: 2,
        linode_label: 'linode-2',
      });

      queryMocks.usePermissions.mockReturnValue({
        data: {
          detach_volume: true,
          update_linode: false,
        },
        isLoading: false,
      });

      const { getByLabelText, getByTestId } = renderWithTheme(
        <VolumeActionMenu {...props} volume={attachedVolume} />
      );

      const actionMenuButton = getByLabelText(
        `Action menu for Volume ${attachedVolume.label}`
      );

      await userEvent.click(actionMenuButton);

      const detachBtn = getByTestId('Detach');
      expect(detachBtn).toHaveAttribute('aria-disabled', 'true');
    });

    it('should disable Detach if user does not have detach_volume and has delete_linode permission', async () => {
      const attachedVolume = volumeFactory.build({
        linode_id: 2,
        linode_label: 'linode-2',
      });

      queryMocks.usePermissions.mockReturnValue({
        data: {
          detach_volume: false,
          update_linode: true,
        },
        isLoading: false,
      });

      const { getByLabelText, getByTestId } = renderWithTheme(
        <VolumeActionMenu {...props} volume={attachedVolume} />
      );

      const actionMenuButton = getByLabelText(
        `Action menu for Volume ${attachedVolume.label}`
      );

      await userEvent.click(actionMenuButton);

      const detachBtn = getByTestId('Detach');
      expect(detachBtn).toHaveAttribute('aria-disabled', 'true');
    });
  });
});
