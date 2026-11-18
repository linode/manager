import {
  Button,
  Icon,
  Menu,
  MenuItem,
  Tooltip,
} from '@akamai/cds-components/react';
import { Spacing } from '@akamai/cds-tokens';
import React from 'react';

import { Box } from 'src/features/VPCs/components/Box/Box';
import { useBreakpoint } from 'src/features/VPCs/hooks/useBreakpoint';

import styles from './RouteActionMenu.module.css';
import { isEditableRoute } from './utilities';

import type { EditableRoute } from './utilities';
import type { Route } from '@linode/api-v4';

interface Props {
  onDeleteRoute: (route: EditableRoute) => void;
  onEditRoute: (route: EditableRoute) => void;
  route: Route;
}

interface Action {
  disabled?: boolean;
  hidden?: boolean;
  icon: React.ComponentProps<typeof Icon>['icon'];
  id?: string;
  onClick: () => void;
  pendoId?: string;
  title: string;
  tooltip?: string;
}

export const RouteActionMenu = ({
  onDeleteRoute,
  onEditRoute,
  route,
}: Props) => {
  const isSMUp = useBreakpoint('up', 'sm');

  if (!isEditableRoute(route)) {
    return (
      <Tooltip
        tooltipPlacement="left"
        tooltipText={
          "This route is managed by the platform and can't be edited or deleted."
        }
      >
        <Icon disabled icon="lock" size="m" />
      </Tooltip>
    );
  }

  const actions: Action[] = [
    {
      icon: 'edit',
      onClick: () => onEditRoute(route),
      title: 'Edit Route',
    },
    {
      icon: 'delete',
      onClick: () => onDeleteRoute(route),
      title: 'Delete Route',
    },
  ];

  if (isSMUp) {
    return (
      <Box
        aria-label={`Action menu for route ${route.label}`}
        data-testid="route-action-menu"
        direction="row"
        spacing={2}
        style={{ height: 20 }}
        wrap="nowrap"
      >
        {actions.map((action) => (
          <Button
            aria-label={action.title}
            className={styles.iconButton}
            disabled={action.disabled}
            key={action.title}
            onClick={action.onClick}
            variant="icon"
          >
            <Icon icon={action.icon} size="m" />
          </Button>
        ))}
      </Box>
    );
  }

  return (
    <Menu
      aria-label={`Action menu for route ${route.label}`}
      data-testid="route-action-menu"
      icon="actions"
      position="bottom-right"
    >
      {actions.map((action) => (
        <MenuItem
          data-testid={action.title}
          disabled={Boolean(action.disabled)}
          key={action.title}
          onSelected={action.onClick}
          style={{
            minWidth: '210px',
            paddingRight: Spacing.S4,
          }}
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
            {action.disabled ? (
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
  );
};
