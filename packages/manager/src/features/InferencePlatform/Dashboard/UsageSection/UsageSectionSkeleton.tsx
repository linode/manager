import React from 'react';

import { Skeleton } from 'src/components/Skeleton';

import { Paper, Stack, Typography } from '../../components';
import styles from './UsageSection.module.css';

/**
 * Height-matched placeholder for UsageSection, rendered while we determine
 * whether the account has engagement. Reserves the chart's space so the real
 * chart swaps in without a layout jump.
 */
export const UsageSectionSkeleton = () => {
  return (
    <Paper className={styles.usageSection}>
      <Paper className={styles.usageSectionContent}>
        <Stack className={styles.usageSectionHeader} direction="row">
          <Typography className={styles.headerText}>Token Usage</Typography>
          <Skeleton height={34} variant="rounded" width={220} />
        </Stack>

        <Skeleton
          height={190}
          sx={{ transform: 'none' }}
          variant="rounded"
          width="100%"
        />
      </Paper>
    </Paper>
  );
};
