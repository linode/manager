import { useInferenceUsageCreditsSummaryQuery } from '@linode/queries';
import React from 'react';

import { TokenLimitStatus } from 'src/features/InferencePlatform/Usage/TokenLimitStatus/TokenLimitStatus';
import { useFlags } from 'src/hooks/useFlags';

import styles from './QuotaSpendSection.module.css';
import { SpendCard } from './SpendCard';

const USAGE_QUOTA_REFETCH_INTERVAL_MS = 11 * 60 * 1000;

/** Usage quota and Spend cards shown under the Token Usage chart. */
export const QuotaSpendSection = () => {
  const { inferenceUsageCostLA } = useFlags();
  const { data: tokenLimit, isLoading } = useInferenceUsageCreditsSummaryQuery(
    true,
    USAGE_QUOTA_REFETCH_INTERVAL_MS
  );

  return (
    <div className={styles.row}>
      <div className={styles.cell}>
        <TokenLimitStatus
          isLoading={isLoading}
          tokenLimit={tokenLimit}
          variant="summary"
        />
      </div>
      {inferenceUsageCostLA && (
        <div className={styles.cell}>
          <SpendCard />
        </div>
      )}
    </div>
  );
};
