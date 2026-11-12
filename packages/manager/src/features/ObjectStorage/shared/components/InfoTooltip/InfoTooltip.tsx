import { Icon, Popover } from '@akamai/cds-components/react';
import React from 'react';

import classes from './InfoTooltip.module.css';

import type { PopoverPlacement } from '@akamai/cds-components';

interface InfoTooltipProps {
  children: React.ReactNode;
  placement?: PopoverPlacement;
}

export const InfoTooltip: React.FC<InfoTooltipProps> = ({
  children,
  placement = 'top-left',
}) => {
  return (
    <div className={classes.infoTooltip}>
      <Icon icon="info-outline" size="s" />
      <Popover
        placement={placement}
        showArrow={false}
        size="small"
        trigger="hover"
      >
        {children}
      </Popover>
    </div>
  );
};
