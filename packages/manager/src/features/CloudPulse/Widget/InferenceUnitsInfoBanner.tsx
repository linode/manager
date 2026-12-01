import { Alias, Spacing } from '@akamai/cds-tokens';
import { Box, Notice, Typography } from '@linode/ui';
import React from 'react';

import { Link } from 'src/components/Link';

import {
  INFERENCE_UNITS_BANNER_LEARN_MORE_TEXT,
  INFERENCE_UNITS_BANNER_LEARN_MORE_URL,
  INFERENCE_UNITS_BANNER_TEXT,
} from '../Utils/constants';

export const InferenceUnitsInfoBanner = () => {
  return (
    <Notice
      forceImportantIconVerticalCenter
      height={`calc(${Spacing.S20} + ${Spacing.S24})`}
      spacingBottom={0}
      spacingTop={16}
      variant="info"
    >
      <Box
        sx={{
          alignItems: 'center',
          display: 'flex',
          justifyContent: 'space-between',
          width: '100%',
        }}
      >
        <Typography
          style={{
            font: Alias.Typography.Body.Semibold,
          }}
        >
          {INFERENCE_UNITS_BANNER_TEXT}
        </Typography>
        <Link
          style={{
            flexShrink: 0,
            whiteSpace: 'nowrap',
          }}
          to={INFERENCE_UNITS_BANNER_LEARN_MORE_URL}
        >
          {INFERENCE_UNITS_BANNER_LEARN_MORE_TEXT}
        </Link>
      </Box>
    </Notice>
  );
};
