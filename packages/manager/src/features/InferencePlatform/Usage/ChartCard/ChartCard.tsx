import { Tooltip } from '@akamai/cds-components/react/Tooltip';
import { HelpCircleOutline } from '@akamai/cds-icons/react';
import { Box, Paper, Typography } from '@linode/ui';
import React from 'react';

export interface ChartCardProps {
  /** Shown at the right of the header row */
  action?: React.ReactNode;
  children: React.ReactNode;
  padding?: number | string;
  /** Overrides the bottom padding only */
  paddingBottom?: number | string;
  /** Overrides the right padding only; applied after paddingX */
  paddingRight?: number | string;
  /** Overrides the left and right padding only */
  paddingX?: number | string;
  title: string;
  tooltipText?: string;
}

export const ChartCard = ({
  action,
  children,
  padding,
  paddingBottom,
  paddingRight,
  paddingX,
  title,
  tooltipText,
}: ChartCardProps) => (
  <Paper
    sx={{
      borderWidth: 0,
      p: padding ?? 2,
      ...(paddingX !== undefined && { px: paddingX }),
      ...(paddingRight !== undefined && { pr: paddingRight }),
      ...(paddingBottom !== undefined && { pb: paddingBottom }),
    }}
    variant="outlined"
  >
    <Box
      sx={{
        alignItems: 'center',
        display: 'flex',
        gap: 0.5,
        mb: 1,
      }}
    >
      <Typography sx={(theme) => ({ font: theme.font.bold })} variant="h3">
        {title}
      </Typography>

      {tooltipText && (
        <Tooltip tooltipPlacement="right" tooltipText={tooltipText}>
          <span
            style={{
              alignItems: 'center',
              cursor: 'help',
              display: 'flex',
            }}
          >
            <HelpCircleOutline height={15} width={15} />
          </span>
        </Tooltip>
      )}

      {action && <Box sx={{ ml: 'auto' }}>{action}</Box>}
    </Box>
    {children}
  </Paper>
);
