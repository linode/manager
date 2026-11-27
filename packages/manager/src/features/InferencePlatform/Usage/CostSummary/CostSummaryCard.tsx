import { Alias } from '@linode/design-language-system';
import { CircleProgress } from '@linode/ui';
import React from 'react';
import { Area, AreaChart, ResponsiveContainer, Tooltip } from 'recharts';

import {
  Box,
  Paper,
  Stack,
  Typography,
} from 'src/features/InferencePlatform/components';
import { StackedBarChartTooltip } from 'src/features/InferencePlatform/components/StackedBarChart/StackedBarChartTooltip';

import styles from './CostSummaryCard.module.css';

const SPARKLINE_COLOR = Object.values(Alias.Chart.Categorical)[0].Primary;

interface CostSummaryCardProps {
  /** Short facts under the value, separated by dividers, e.g. tokens and IUs */
  details?: string[];
  isLoading?: boolean;
  label: string;
  /** Values per time bucket, oldest first, drawn as a sparkline under the details */
  series?: number[];
  /** Time labels per bucket for the sparkline tooltip, aligned with `series` */
  seriesLabels?: string[];
  /** Name of the series row in the sparkline tooltip */
  seriesName?: string;
  /** Formats a sparkline point's value in the tooltip */
  seriesValueFormatter?: (value: number) => string;
  value: string;
  /** Short secondary text shown on the same line as the value, e.g. "62% cached" */
  valueSuffix?: string;
}

export const CostSummaryCard = ({
  details,
  isLoading = false,
  label,
  series,
  seriesLabels,
  seriesName = 'Value',
  seriesValueFormatter,
  value,
  valueSuffix,
}: CostSummaryCardProps) => (
  <Paper className={styles.card}>
    <Stack className={styles.content}>
      <Typography className={styles.label} component="h3" title={label}>
        {label}
      </Typography>

      {isLoading ? (
        <Box className={styles.loading}>
          <CircleProgress size="md" />
        </Box>
      ) : (
        <>
          <div className={styles.valueRow}>
            <Typography className={styles.value}>{value}</Typography>
            {valueSuffix && (
              <Typography className={styles.valueSuffix}>
                {valueSuffix}
              </Typography>
            )}
          </div>
          {details && (
            <div className={styles.details}>
              {details.map((detail, index) => (
                <React.Fragment key={detail}>
                  {index > 0 && <span aria-hidden className={styles.divider} />}
                  <Typography className={styles.detail}>{detail}</Typography>
                </React.Fragment>
              ))}
            </div>
          )}
          <div aria-hidden className={styles.sparkline}>
            {series && series.length > 1 && (
              <ResponsiveContainer height="100%" width="100%">
                <AreaChart
                  data={series.map((point, index) => ({
                    point,
                    // Picked up by StackedBarChartTooltip as the subtitle.
                    tooltipLabel: seriesLabels?.[index] ?? '',
                  }))}
                  margin={{ bottom: 0, left: 0, right: 0, top: 4 }}
                >
                  {/* The sparkline is only 40px tall, so recharts would pin the
                      tooltip over the cursor; let it escape the chart and lift
                      it above and to the right of the pointer. */}
                  <Tooltip
                    allowEscapeViewBox={{ x: true, y: true }}
                    animationDuration={100}
                    content={(props) => (
                      <div
                        style={{
                          pointerEvents: 'none',
                          transform: 'translate(12px, calc(-100% - 22px))',
                        }}
                      >
                        <StackedBarChartTooltip
                          active={props.active}
                          label={props.label}
                          payload={props.payload}
                          tooltipTitle={label}
                          valueFormatter={seriesValueFormatter}
                        />
                      </div>
                    )}
                    offset={0}
                    wrapperStyle={{ zIndex: 1000 }}
                  />
                  <Area
                    activeDot={{ r: 3 }}
                    dataKey="point"
                    fill={SPARKLINE_COLOR}
                    fillOpacity={0.1}
                    isAnimationActive={false}
                    name={seriesName}
                    stroke={SPARKLINE_COLOR}
                    strokeWidth={2}
                    type="linear"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </>
      )}
    </Stack>
  </Paper>
);
