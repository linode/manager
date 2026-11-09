import {
  Button,
  Icon,
  Menu,
  MenuItem,
  Tooltip,
} from '@akamai/cds-components/react';
import { Spacing } from '@akamai/cds-tokens';
import React from 'react';

import { useBreakpoint } from 'src/features/IAM/hooks/useBreakpoint';
import { Box } from 'src/features/IAM/Shared/Box/Box';

import type { Route } from '@linode/api-v4';

interface Props {
  handleDeleteRoute: (route: Route) => void;
  handleEditRoute: (route: Route) => void;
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
  handleDeleteRoute,
  handleEditRoute,
  route,
}: Props) => {
  const isSMUp = useBreakpoint('up', 'sm');

  const actions: Action[] = [
    {
      icon: 'edit',
      onClick: () => handleEditRoute(route),
      title: 'Edit Route',
    },
    {
      icon: 'delete',
      onClick: () => handleDeleteRoute(route),
      title: 'Delete Route',
    },
  ];

  if (route.nexthop_is_managed) {
    return (
      <Tooltip
        tooltipPlacement="left"
        tooltipText={
          "This route is managed by the platform and can't be edited or deleted."
        }
      >
        <Icon disabled icon="lock" size="s" />
      </Tooltip>
    );
  }

  if (isSMUp) {
    return (
      // TODO: Add to VPC Box component aria-label and data-testid for better accessibility and testing
      <Box
        aria-label={`Action menu for route ${route.label}`}
        data-testid="route-action-menu"
        direction="row"
        spacing={2}
        wrap="nowrap"
      >
        {actions.map((action) => (
          <Button
            aria-label={action.title}
            disabled={action.disabled}
            key={action.title}
            onClick={action.onClick}
            variant="icon"
          >
            <Icon icon={action.icon} size="s" />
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
