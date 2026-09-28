import { Box, Chip, Tooltip, Typography } from '@linode/ui';
import React from 'react';

export interface ModelNameCellProps {
  /**
   * The list of model names associated with an inference API key.
   */
  models?: string[];
}

export const ModelNameCell = ({ models = [] }: ModelNameCellProps) => {
  if (models.length === 0) {
    return (
      <Typography
        sx={(theme) => ({
          font: theme.tokens.alias.Typography.Label.Regular.S,
        })}
      >
        -
      </Typography>
    );
  }

  const firstModel = models[0];
  const total = models.length - 1;
  if (models.length === 1) {
    return (
      <Typography
        sx={(theme) => ({
          font: theme.tokens.alias.Typography.Label.Regular.S,
        })}
      >
        {firstModel}
      </Typography>
    );
  }
  const rest = models.slice(1).join('\n');
  return (
    <Box alignItems="center" display="flex" gap={1.75}>
      <Typography
        sx={(theme) => ({
          font: theme.tokens.alias.Typography.Label.Regular.S,
        })}
      >
        {firstModel}
      </Typography>
      <Tooltip
        title={<Typography sx={{ whiteSpace: 'pre-line' }}>{rest}</Typography>}
      >
        <span>
          <Chip
            label={`+${total}`}
            sx={(theme) => ({
              backgroundColor: theme.color.tagButtonBg,
              color: theme.color.tagButtonText,
              px: 0.5,
              py: 1.5,
            })}
          />
        </span>
      </Tooltip>
    </Box>
  );
};
