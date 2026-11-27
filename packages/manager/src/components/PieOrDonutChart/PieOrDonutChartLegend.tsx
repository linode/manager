import { Alias, Spacing } from '@akamai/cds-tokens';
import React from 'react';

import { legendItemSorter } from '../AreaChart/utils';

import type { PieOrDonutChartLegendProps } from './types';

export const PieOrDonutChartLegend = React.memo(
  (props: PieOrDonutChartLegendProps) => {
    const { data, onClick, hiddenLegendRows = [] } = props;
    const hiddenSlices = React.useMemo(
      () => new Set(hiddenLegendRows.map(({ sliceName }) => sliceName)),
      [hiddenLegendRows]
    );
    const legendItems = [...data].sort(
      (first, second) =>
        legendItemSorter(first.name) - legendItemSorter(second.name)
    );

    return (
      <div
        style={{
          alignItems: 'center',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: Spacing.S16,
          width: '100%',
        }}
      >
        {legendItems.map((slice, index) => (
          <button
            key={`legend-item-${index}`}
            onClick={() => onClick?.({ sliceName: slice.name })}
            style={{
              alignItems: 'center',
              background: 'none',
              border: 0,
              cursor: 'pointer',
              display: 'flex',
              font: 'inherit',
              gap: Spacing.S8,
              padding: 0,
              textAlign: 'left',
              marginTop: `calc(-${Spacing.S16})`,
            }}
            type="button"
          >
            {slice.color && (
              <div
                style={{
                  backgroundColor: slice.color,
                  flexShrink: 0,
                  height: 14,
                  width: 14,
                }}
              />
            )}
            <p
              style={{
                color: hiddenSlices.has(slice.name)
                  ? `var(--token-alias-content-text-primary-disabled, ${Alias.Content.Text.Primary.Disabled})`
                  : `var(--token-alias-content-text-primary-default, ${Alias.Content.Text.Primary.Default})`,
                font: `var(--token-alias-typography-body-regular, ${Alias.Typography.Body.Regular})`,
                marginTop: Spacing.S16,
                marginLeft: `calc(-${Spacing.S4})`,
              }}
            >
              {slice.name}
            </p>
          </button>
        ))}
      </div>
    );
  }
);
