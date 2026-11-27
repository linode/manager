import { DateRangePicker } from '@akamai/cds-components/react/DateRangePicker';
import { Icon } from '@akamai/cds-components/react/Icon';
import { Tooltip } from '@akamai/cds-components/react/Tooltip';
import { useProfile } from '@linode/queries';
import { IconButton, Stack, Typography } from '@linode/ui';
import { DateTime } from 'luxon';
import React from 'react';

import {
  getPresetCalendarRange,
  getUsageTimeRangeLabel,
  TIME_RANGE_PRESETS,
  toUsageTimeRange,
} from './timeRange';

import type { UsageTimeRange } from './timeRange';

const PICKER_PRESETS = TIME_RANGE_PRESETS.map(({ id, label }) => ({
  id,
  label,
}));

export interface MetricsHeaderProps {
  onRefresh: () => void;
  onTimeRangeChange: (range: UsageTimeRange) => void;
  timeRange: UsageTimeRange;
}

export const MetricsHeader = ({
  onRefresh,
  onTimeRangeChange,
  timeRange,
}: MetricsHeaderProps) => {
  // Calendar days in the picker are the user's profile-timezone days.
  const { data: profile } = useProfile();
  const timezone = profile?.timezone;
  const pickerValue = React.useMemo(
    () =>
      'preset' in timeRange
        ? {
            ...getPresetCalendarRange(timeRange.preset, timezone),
            preset: timeRange.preset,
          }
        : { end: timeRange.end, start: timeRange.start },
    [timeRange, timezone]
  );

  return (
    <Stack
      alignItems="center"
      direction="row"
      justifyContent="space-between"
      sx={{
        borderBottom: '1px solid var(--token-alias-border-normal)',
        minWidth: 0,
        pl: 0,
        pr: 3,
        py: 1.5,
        width: '100%',
      }}
    >
      <Typography sx={(theme) => ({ font: theme.font.bold })} variant="h2">
        Inference Metrics - Serverless
      </Typography>

      <Stack alignItems="center" direction="row" gap={1.5}>
        <DateRangePicker
          displayTimeZone={false}
          max={DateTime.now().setZone(timezone).toISODate()}
          onChange={(event) => {
            const range = toUsageTimeRange(event.detail.value, timezone);
            if (range) {
              onTimeRangeChange(range);
            }
          }}
          placement="bottom-right"
          presetFn={(preset) => getPresetCalendarRange(preset.id, timezone)}
          presets={PICKER_PRESETS}
          value={pickerValue}
        >
          <span
            slot="trigger"
            style={{ alignItems: 'center', display: 'flex', gap: 8 }}
          >
            <Typography
              component="span"
              sx={{ color: 'var(--token-alias-content-text-link-default)' }}
              variant="body1"
            >
              {getUsageTimeRangeLabel(timeRange)}
            </Typography>
            <Icon icon="calendar" size="m" />
          </span>
        </DateRangePicker>
        <Tooltip tooltipText="Refresh the metrics with the latest data for the selected time range">
          <IconButton
            aria-label="Refresh metrics"
            onClick={onRefresh}
            size="small"
          >
            <Icon icon="reload" size="m" />
          </IconButton>
        </Tooltip>
      </Stack>
    </Stack>
  );
};
