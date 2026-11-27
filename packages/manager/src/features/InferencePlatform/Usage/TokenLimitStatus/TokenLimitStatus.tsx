import { LoadingSpinner } from '@akamai/cds-components/react/LoadingSpinner';
import { Paper } from '@linode/ui';
import React from 'react';

import { BarPercent } from 'src/components/BarPercent';
import { Link } from 'src/components/Link';
import { NoDataOverlay } from 'src/features/InferencePlatform/components/NoDataOverlay/NoDataOverlay';
import { useLoadingTimeout } from 'src/features/InferencePlatform/hooks/useLoadingTimeout';

import styles from './TokenLimitStatus.module.css';

import type { InferenceUsageCredits } from '@linode/api-v4';

interface TokenLimitStatusProps {
  /** Animate the bar from 0 to its value (500ms delay, 900ms strong ease-out) on mount. Defaults to true. */
  animateBar?: boolean;
  isLoading?: boolean;
  tokenLimit?: InferenceUsageCredits;
  /** When true, data is sourced from the new quota-usage API and the copy refers to "monthly IU allowance" instead of a generic "limit". */
  useQuotaApi?: boolean;
  /** `summary` is the compact "Usage Quota" card shown on the Serverless dashboard. */
  variant?: 'default' | 'summary';
}

// Map the tokens-used percentage to a risk tier class applied at the widget root.
const getRiskClassName = (percent: number): string => {
  if (percent >= 90) {
    return styles.HighRisk;
  }
  if (percent >= 75) {
    return styles.MediumRisk;
  }
  return styles.Nominal;
};

export const TokenLimitStatus = ({
  animateBar = true,
  isLoading,
  tokenLimit,
  variant = 'default',
  useQuotaApi,
}: TokenLimitStatusProps) => {
  const maxCredits = tokenLimit?.max_credits ?? 0;
  const usedCredits = tokenLimit?.used_credits ?? 0;
  const percentUsed =
    maxCredits > 0
      ? Math.min(100, Math.round((usedCredits / maxCredits) * 100))
      : 0;
  const percentRemaining = 100 - percentUsed;
  const hasData = Boolean(tokenLimit);
  const ready = !isLoading && hasData;
  const { hasTimedOut, showSpinner } = useLoadingTimeout(Boolean(isLoading));
  // A limit of 0 means no quota is provisioned, so there is no percentage to show.
  const hasUsableData = hasData && maxCredits > 0;
  const showNoData = hasTimedOut || (!isLoading && !hasUsableData);

  // Start the fill at 0 and animate to the value once data is ready, so the
  // bar eases in from empty each time the Usage tab mounts.
  const [barValue, setBarValue] = React.useState(0);

  React.useEffect(() => {
    if (!animateBar || !ready) {
      return;
    }
    const frame = requestAnimationFrame(() => setBarValue(percentUsed));
    return () => cancelAnimationFrame(frame);
  }, [animateBar, ready, percentUsed]);

  const bar = (
    <BarPercent
      customColors={[{ color: 'var(--bar-color)', percentage: 0 }]}
      max={100}
      sx={{
        '& .MuiLinearProgress-bar': {
          transition: animateBar
            ? 'transform 900ms cubic-bezier(0.16, 1, 0.3, 1) 500ms'
            : 'none',
        },
      }}
      value={hasData ? (animateBar ? barValue : percentUsed) : 0}
    />
  );

  if (variant === 'summary') {
    return (
      <Paper
        className={`${styles.paper} ${styles.summaryPaper} ${getRiskClassName(percentUsed)}`}
        variant="outlined"
      >
        <div
          className={
            showSpinner || showNoData
              ? `${styles.summaryContent} ${styles.summaryContentHidden}`
              : styles.summaryContent
          }
        >
          <div className={styles.summaryHeader}>
            <h3 className={styles.summaryTitle}>Usage Quota</h3>
            <span className={styles.summaryPercent}>
              {hasUsableData ? `${percentUsed}% used` : ''}
            </span>
          </div>

          <div className={`${styles.gauge} ${styles.summaryGauge}`}>{bar}</div>

          <p className={`${styles.description} ${styles.summaryDescription}`}>
            {hasUsableData
              ? `${100 - percentUsed}% of your monthly IU allowance remaining`
              : ''}
          </p>

          <Link
            className={styles.summaryLink}
            to="/quotas?service=serverlessInference"
          >
            Quota details
          </Link>
        </div>

        {showSpinner && (
          <div className={styles.summarySpinner}>
            <LoadingSpinner size="extra-large" />
          </div>
        )}

        <NoDataOverlay visible={showNoData} />
      </Paper>
    );
  }

  return (
    <Paper
      className={`${styles.paper} ${getRiskClassName(percentUsed)}`}
      variant="outlined"
    >
      <h3 className={styles.title}>Usage Quota</h3>

      <div className={styles.gaugeRow}>
        <div className={styles.gauge}>{bar}</div>
        <span className={styles.percent}>
          {hasData ? `${percentUsed}%` : '---%'}
        </span>
      </div>

      <div className={styles.footerRow}>
        <p className={styles.description}>
          {hasData ? (
            <>
              {useQuotaApi ? (
                <>
                  <span className={styles.descriptionPercent}>
                    {percentRemaining}%
                  </span>{' '}
                  of your monthly IU allowance remaining.
                </>
              ) : (
                <>
                  Your usage quota is at{' '}
                  <span className={styles.descriptionPercent}>
                    {percentUsed}%
                  </span>{' '}
                  of your limit.
                </>
              )}
              {percentUsed >= 75 &&
                ' Contact support to increase limit and ensure availability.'}
            </>
          ) : isLoading ? (
            'Loading your token usage limit\u2026'
          ) : (
            'Token usage limit data is currently unavailable.'
          )}
        </p>
      </div>
    </Paper>
  );
};
