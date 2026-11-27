import { DateTime } from 'luxon';

import type { InferenceUsageRequest } from '@linode/api-v4';

export const TIME_RANGE_PRESETS = [
  { hours: 6, id: 'last-6-hours', label: 'Last 6 hours' },
  { hours: 12, id: 'last-12-hours', label: 'Last 12 hours' },
  { hours: 24, id: 'last-24-hours', label: 'Last 24 hours' },
  { days: 7, id: 'last-7-days', label: 'Last 7 days' },
  { days: 30, id: 'last-30-days', label: 'Last 30 days' },
  { days: 90, id: 'last-90-days', label: 'Last 90 days' },
] as const;

export type TimeRangePresetId = (typeof TIME_RANGE_PRESETS)[number]['id'];

/** A preset relative to now, or an inclusive range of calendar days (yyyy-MM-dd). */
export type UsageTimeRange =
  | { end: string; start: string }
  | { preset: TimeRangePresetId };

export const DEFAULT_TIME_RANGE: UsageTimeRange = { preset: 'last-24-hours' };

const getPreset = (id: string) =>
  TIME_RANGE_PRESETS.find((preset) => preset.id === id) ??
  TIME_RANGE_PRESETS[2];

const toApiDate = (date: DateTime) =>
  date.toUTC().toISO({ suppressMilliseconds: true }) ?? '';

/** Calendar days to highlight in the picker for a preset. */
export const getPresetCalendarRange = (id: string, timeZone?: string) => {
  const now = DateTime.now().setZone(timeZone);
  const preset = getPreset(id);
  // Hour presets start N hours ago; N-day presets include today.
  const start =
    'hours' in preset
      ? now.minus({ hours: preset.hours })
      : now.minus({ days: preset.days - 1 });
  return {
    end: now.toISODate() ?? '',
    start: start.toISODate() ?? '',
  };
};

/** Maps a picker selection to a time range; manual calendar picks win over a stale preset. */
export const toUsageTimeRange = (
  value: { end?: null | string; preset?: null | string; start?: null | string },
  timeZone?: string
): undefined | UsageTimeRange => {
  const start = value.start ? DateTime.fromISO(value.start).toISODate() : null;
  const end = value.end ? DateTime.fromISO(value.end).toISODate() : null;
  const preset = value.preset
    ? TIME_RANGE_PRESETS.find(({ id }) => id === value.preset)
    : undefined;

  if (preset) {
    const presetRange = getPresetCalendarRange(preset.id, timeZone);
    if (start === presetRange.start && end === presetRange.end) {
      return { preset: preset.id };
    }
  }

  return start && end ? { end, start } : undefined;
};

/**
 * The request dates and granularity for a time range, relative to `now`.
 * Calendar days are interpreted in `timeZone` (the user's profile timezone,
 * falling back to the browser's zone) so the requested boundaries match the
 * days shown in the picker.
 */
export const getUsageTimeRangeRequest = (
  range: UsageTimeRange,
  now: Date,
  timeZone?: string
): Pick<InferenceUsageRequest, 'end_date' | 'granularity' | 'start_date'> => {
  const nowTz = DateTime.fromJSDate(now).setZone(timeZone);

  if ('preset' in range) {
    const preset = getPreset(range.preset);

    if ('hours' in preset) {
      return {
        end_date: toApiDate(nowTz),
        granularity: 'hour',
        start_date: toApiDate(nowTz.minus({ hours: preset.hours })),
      };
    }

    // Day presets start at midnight in the user's timezone, matching the
    // calendar days the picker highlights.
    return {
      end_date: toApiDate(nowTz),
      granularity: 'day',
      start_date: toApiDate(
        nowTz.startOf('day').minus({ days: preset.days - 1 })
      ),
    };
  }

  const start = DateTime.fromISO(range.start, { zone: timeZone }).startOf(
    'day'
  );
  const endOfRange = DateTime.fromISO(range.end, { zone: timeZone })
    .plus({ days: 1 })
    .startOf('day');
  // Cap at now, but never report an end before the start, so the range
  // cannot invert (e.g. the user's "today" just after local midnight).
  const end = DateTime.max(DateTime.min(endOfRange, nowTz), start);

  return {
    end_date: toApiDate(end),
    granularity: range.start === range.end ? 'hour' : 'day',
    start_date: toApiDate(start),
  };
};

const formatDay = (isoDate: string) =>
  DateTime.fromISO(isoDate).toFormat('MMM d, yyyy');

export const getUsageTimeRangeLabel = (range: UsageTimeRange) => {
  if ('preset' in range) {
    return getPreset(range.preset).label;
  }
  return range.start === range.end
    ? formatDay(range.start)
    : `${formatDay(range.start)} – ${formatDay(range.end)}`;
};
