import { Menu, MenuItem } from '@akamai/cds-components/react';
import { Box } from '@linode/ui';
import { useTheme } from '@mui/material/styles';
import React from 'react';

import { CloudPulseTooltip } from './CloudPulseTooltip';

interface CloudPulseActionMenuProps {
  /**
   * The action items rendered inside the menu
   */
  children: React.ReactNode;
  /**
   * The Pendo identifier attached to the menu trigger
   */
  dataPendoId: string;
  /**
   * The QA identifier attached to the menu trigger
   */
  dataQaId: string;
  /**
   * When true, the menu trigger icon uses the hover color to show that
   * something (group by or dimension filters) is applied.
   */
  isActive?: boolean;
}

export const CloudPulseActionMenu = (props: CloudPulseActionMenuProps) => {
  const { children, dataPendoId, dataQaId, isActive } = props;
  const theme = useTheme();
  const activeStyle: React.CSSProperties & { '--cds-icon-color': string } = {
    '--cds-icon-color': theme.tokens.alias.Content.Icon.Primary.Hover,
  };

  return (
    <Menu
      aria-label="Actions"
      data-pendo-id={dataPendoId}
      data-qa-id={dataQaId}
      icon="actions"
      position="bottom-right"
      style={isActive ? activeStyle : undefined}
    >
      {children}
    </Menu>
  );
};

interface CloudPulseActionMenuItemProps {
  /**
   * Optional content rendered after the label, such as a hidden CSV link
   */
  children?: React.ReactNode;
  /**
   * Whether the menu item is disabled
   */
  disabled?: boolean;
  /**
   * The tooltip text explaining why the menu item is disabled
   */
  disabledReason?: string;
  /**
   * The icon displayed before the label
   */
  icon: React.ReactNode;
  /**
   * The text displayed for the menu item
   */
  label: string;
  /**
   * Callback invoked when the menu item is selected
   */
  onSelect: () => void;
  /**
   * The Pendo identifier attached to the menu item
   */
  pendoId?: string;
  /**
   * Whether the menu item represents an applied or active state
   */
  selected?: boolean;
  /**
   * The number of applied selections, exposed through the QA attribute
   */
  selectedCount?: number;
  /**
   * The test identifier attached to the menu item
   */
  testId?: string;
}

/** A direct menu child so CDS can discover it for keyboard navigation. */
export const CloudPulseActionMenuItem = ({
  children,
  disabled = false,
  disabledReason,
  icon,
  label,
  onSelect,
  pendoId,
  selected = false,
  selectedCount,
  testId,
}: CloudPulseActionMenuItemProps) => {
  const content = (
    <Box
      component="span"
      sx={{ alignItems: 'center', display: 'flex', gap: 1, minWidth: 156 }}
    >
      <Box
        component="span"
        sx={(theme) => ({
          alignItems: 'center',
          color: selected ? theme.color.buttonPrimaryHover : 'inherit',
          display: 'inline-flex',
          flexShrink: 0,
        })}
      >
        {icon}
      </Box>
      {label}
    </Box>
  );

  return (
    <MenuItem
      data-pendo-id={pendoId}
      data-qa-selected={selectedCount ?? selected}
      data-testid={testId}
      disabled={disabled}
      onSelected={onSelect}
      value={label}
    >
      {disabled && disabledReason ? (
        <CloudPulseTooltip placement="left" title={disabledReason}>
          {content}
        </CloudPulseTooltip>
      ) : (
        content
      )}
      {children}
    </MenuItem>
  );
};
