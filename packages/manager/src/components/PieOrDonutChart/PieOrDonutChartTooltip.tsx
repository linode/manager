import { Alias, Font, Spacing } from '@akamai/cds-tokens';
import React from 'react';

import type { TooltipContentProps } from 'recharts';

type PieOrDonutChartTooltipProps = Pick<
  TooltipContentProps,
  'active' | 'payload'
> & {
  total: number;
  valueFormatter?: (value: number) => string;
};

const defaultValueFormatter = (value: number) =>
  new Intl.NumberFormat('en-US').format(value);

export const PieOrDonutChartTooltip = ({
  active,
  payload,
  total,
  valueFormatter = defaultValueFormatter,
}: PieOrDonutChartTooltipProps) => {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const item = payload[0];
  const sliceValue = Number(item?.value ?? 0);
  const sliceData = item?.payload;
  const percentage = total > 0 ? (sliceValue / total) * 100 : 0;
  const sliceName = sliceData?.name ?? String(item?.name ?? '');
  const color = sliceData?.color ?? item?.color ?? '';

  return (
    <div
      style={{
        backgroundColor: `var(--token-alias-background-normal, ${Alias.Background.Normal})`,
        color: `var(--token-alias-content-text-primary-default, ${Alias.Content.Text.Primary.Default})`,
        maxWidth: '400px',
        minWidth: '190px',
        paddingLeft: Spacing.S16,
        paddingRight: Spacing.S16,
        paddingTop: Spacing.S0,
        paddingBottom: Spacing.S0,
        boxShadow: `var(--token-alias-elevation-l, ${Alias.Elevation.L})`,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: Spacing.S8,
        }}
      >
        <div
          style={{
            backgroundColor: color,
            flex: '0 0 auto',
            height: 6,
            width: 6,
          }}
        />
        <p
          style={{
            font: Alias.Typography.Body.Regular,
            flex: '1 1 0',
            minWidth: 0,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            fontSize: Font.FontSize.Xs,
            marginTop: Spacing.S16,
          }}
        >
          {sliceName}
        </p>
        <p
          aria-label="pie-tooltip"
          style={{
            font: Alias.Typography.Body.Bold,
            flex: '0 0 auto',
            whiteSpace: 'nowrap',
            textAlign: 'right',
            fontSize: Font.FontSize.Xs,
            marginLeft: Spacing.S16,
            marginTop: Spacing.S16,
          }}
        >
          {valueFormatter(sliceValue)}{' '}
          <span style={{ font: Alias.Typography.Body.Regular }}>
            ({percentage.toFixed(1)}%)
          </span>
        </p>
      </div>
    </div>
  );
};
