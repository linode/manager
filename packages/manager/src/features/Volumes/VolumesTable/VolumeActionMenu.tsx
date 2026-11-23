import {
  Icon,
  LoadingSpinner,
  Menu,
  MenuItem,
  Tooltip,
} from '@akamai/cds-components/react';
import { Spacing } from '@linode/design-language-system';
import * as React from 'react';

import { InlineMenuAction } from 'src/components/InlineMenuAction/InlineMenuAction';
import { getRestrictedResourceText } from 'src/features/Account/utils';
import { useVolumePermissions } from 'src/features/Volumes/permissions/useVolumePermissions';

import type { Volume } from '@linode/api-v4';

interface Action {
  disabled?: boolean;
  hidden?: boolean;
  id?: string;
  loading?: boolean;
  onClick: () => void;
  pendoId?: string;
  title: string;
  tooltip?: string;
}

export interface ActionHandlers {
  handleAttach: () => void;
  handleClone: () => void;
  handleDelete: () => void;
  handleDetach: () => void;
  handleDetails: () => void;
  handleEdit: () => void;
  handleManageTags: () => void;
  handleResize: () => void;
  handleUpgrade: () => void;
}

export interface Props {
  handlers: ActionHandlers;
  isVolumeDetails?: boolean;
  isVolumesLanding: boolean;
  volume: Volume;
}

export const VolumeActionMenu = (props: Props) => {
  const { handlers, isVolumesLanding, isVolumeDetails, volume } = props;
  const [isOpen, setIsOpen] = React.useState<boolean>(false);

  const isAttached = volume.linode_id !== null;

  const { data: volumePermissions, isLoading: isVolumePermissionsLoading } =
    useVolumePermissions(
      'volume',
      [
        'delete_volume',
        'view_volume',
        'resize_volume',
        'clone_volume',
        'attach_volume',
        'detach_volume',
        'update_volume',
      ],
      volume.id,
      Boolean(isVolumeDetails) || isOpen
    );

  const { data: linodePermissions, isLoading: isLinodePermissionsLoading } =
    useVolumePermissions(
      'linode',
      ['update_linode'],
      volume.linode_id ?? undefined,
      isOpen && isAttached
    );

  const volumeDeniedTooltip = (denied: boolean, text: string) =>
    !isVolumePermissionsLoading && denied ? text : undefined;

  const canDetach =
    volumePermissions.detach_volume && linodePermissions.update_linode;
  const detachCheckLoading =
    isVolumePermissionsLoading || (isAttached && isLinodePermissionsLoading);

  const ACTIONS = {
    SHOW_CONFIG: {
      onClick: handlers.handleDetails,
      title: 'Show Config',
    },
    EDIT: {
      disabled: !volumePermissions.update_volume,
      loading: isVolumePermissionsLoading,
      onClick: handlers.handleEdit,
      title: 'Edit',
      tooltip: volumeDeniedTooltip(
        !volumePermissions.update_volume,
        getRestrictedResourceText({
          action: 'edit',
          isSingular: true,
          resourceType: 'Volumes',
        })
      ),
    },
    MANAGE_TAGS: {
      disabled: !volumePermissions.update_volume,
      loading: isVolumePermissionsLoading,
      onClick: handlers.handleManageTags,
      title: 'Manage Tags',
      tooltip: !volumePermissions.update_volume
        ? "You don't have permissions to manage tags. Please contact an account administrator for details."
        : undefined,
    },
    RESIZE: {
      disabled: !volumePermissions.resize_volume,
      loading: isVolumePermissionsLoading,
      onClick: handlers.handleResize,
      title: 'Resize',
      tooltip: volumeDeniedTooltip(
        !volumePermissions.resize_volume,
        getRestrictedResourceText({
          action: 'resize',
          isSingular: true,
          resourceType: 'Volumes',
        })
      ),
    },
    CLONE: {
      disabled: !volumePermissions.clone_volume,
      loading: isVolumePermissionsLoading,
      onClick: handlers.handleClone,
      title: 'Clone',
      tooltip: volumeDeniedTooltip(
        !volumePermissions.clone_volume,
        getRestrictedResourceText({
          action: 'clone',
          isSingular: true,
          resourceType: 'Volumes',
        })
      ),
    },
    ATTACH: {
      disabled: !volumePermissions.attach_volume,
      loading: isVolumePermissionsLoading,
      onClick: handlers.handleAttach,
      title: 'Attach',
      tooltip: volumeDeniedTooltip(
        !volumePermissions.attach_volume,
        getRestrictedResourceText({
          action: 'attach',
          isSingular: true,
          resourceType: 'Volumes',
        })
      ),
    },
    DETACH: {
      disabled: !canDetach,
      loading: detachCheckLoading,
      onClick: handlers.handleDetach,
      title: 'Detach',
      tooltip:
        !detachCheckLoading && !canDetach
          ? getRestrictedResourceText({
              action: 'detach',
              isSingular: true,
              resourceType: 'Volumes',
            })
          : undefined,
    },
    DELETE: {
      disabled: !volumePermissions.delete_volume || isAttached,
      loading: isVolumePermissionsLoading,
      onClick: handlers.handleDelete,
      title: 'Delete',
      tooltip: !volumePermissions.delete_volume
        ? volumeDeniedTooltip(
            true,
            getRestrictedResourceText({
              action: 'delete',
              isSingular: true,
              resourceType: 'Volumes',
            })
          )
        : isAttached
          ? 'Your volume must be detached before it can be deleted.'
          : undefined,
    },
  };

  const actions: Action[] = [];

  if (!isVolumeDetails) {
    actions.push(
      ACTIONS.SHOW_CONFIG,
      ACTIONS.EDIT,
      ACTIONS.MANAGE_TAGS,
      ACTIONS.RESIZE
    );
  }

  actions.push(ACTIONS.CLONE);

  const inlineActions: Action[] = [ACTIONS.SHOW_CONFIG, ACTIONS.RESIZE];

  if (!isAttached && isVolumesLanding) {
    actions.push(ACTIONS.ATTACH);
  } else {
    actions.push(ACTIONS.DETACH);
  }

  actions.push(ACTIONS.DELETE);

  return (
    <div>
      {isVolumeDetails &&
        inlineActions.map((action) => {
          return (
            <InlineMenuAction
              actionText={action.title}
              disabled={action.disabled}
              key={action.title}
              loading={action.loading}
              onClick={action.onClick}
              tooltip={action.tooltip}
            />
          );
        })}

      <Menu
        aria-label={`Action menu for Volume ${volume.label}`}
        icon={'actions'}
        onClick={() => setIsOpen(!isOpen)}
        position="bottom-right"
      >
        {actions.map((action) => (
          <MenuItem
            data-testid={action.title}
            disabled={action.disabled || action.loading}
            key={`action-${action.title}`}
            onSelected={action.onClick}
            style={{
              minWidth: '210px',
              paddingRight: Spacing.S4,
            }}
            title={action.title}
            value={action.title}
          >
            <span
              style={{
                alignItems: 'center',
                display: 'flex',
                justifyContent: 'space-between',
                minWidth: '210px',
              }}
            >
              {action.title}
              {action.loading ? (
                <LoadingSpinner
                  data-testid="permissions-loading"
                  size="small"
                  style={{ height: '26px' }}
                />
              ) : action.disabled && action.tooltip ? (
                <Tooltip
                  disabled={!action.disabled}
                  key={action.title}
                  noArrow={true}
                  style={{ textAlign: 'left', whiteSpace: 'normal' }}
                  tooltipPlacement="left"
                  tooltipText={action.tooltip}
                >
                  <Icon icon="info-outline" size="m" />
                </Tooltip>
              ) : null}
            </span>
          </MenuItem>
        ))}
      </Menu>
    </div>
  );
};
