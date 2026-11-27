import {
  getPresetCalendarRange,
  getUsageTimeRangeLabel,
  getUsageTimeRangeRequest,
  toUsageTimeRange,
} from './timeRange';

const NOW = new Date('2026-11-13T15:30:00Z');

describe('getUsageTimeRangeRequest', () => {
  it('requests the last 24 hours hourly', () => {
    expect(getUsageTimeRangeRequest({ preset: 'last-24-hours' }, NOW)).toEqual({
      end_date: '2026-11-13T15:30:00Z',
      granularity: 'hour',
      start_date: '2026-11-12T15:30:00Z',
    });
  });

  it('requests the last 6 hours hourly', () => {
    expect(getUsageTimeRangeRequest({ preset: 'last-6-hours' }, NOW)).toEqual({
      end_date: '2026-11-13T15:30:00Z',
      granularity: 'hour',
      start_date: '2026-11-13T09:30:00Z',
    });
  });

  it('requests multi-day presets daily from midnight in the given timezone', () => {
    expect(
      getUsageTimeRangeRequest({ preset: 'last-7-days' }, NOW, 'utc')
    ).toEqual({
      end_date: '2026-11-13T15:30:00Z',
      granularity: 'day',
      start_date: '2026-11-07T00:00:00Z',
    });

    // UTC+14: local "today" is Nov 14, so the 7-day window starts Nov 8 local.
    expect(
      getUsageTimeRangeRequest(
        { preset: 'last-7-days' },
        NOW,
        'Pacific/Kiritimati'
      )
    ).toEqual({
      end_date: '2026-11-13T15:30:00Z',
      granularity: 'day',
      start_date: '2026-11-07T10:00:00Z',
    });
  });

  it('covers whole days for a custom range, ending no later than now', () => {
    expect(
      getUsageTimeRangeRequest(
        { end: '2026-11-13', start: '2026-11-01' },
        NOW,
        'utc'
      )
    ).toEqual({
      end_date: '2026-11-13T15:30:00Z',
      granularity: 'day',
      start_date: '2026-11-01T00:00:00Z',
    });
    expect(
      getUsageTimeRangeRequest(
        { end: '2026-11-05', start: '2026-11-05' },
        NOW,
        'utc'
      )
    ).toEqual({
      end_date: '2026-11-06T00:00:00Z',
      granularity: 'hour',
      start_date: '2026-11-05T00:00:00Z',
    });
  });

  it('never inverts the range when the local "today" is ahead of UTC', () => {
    // At Nov 13 15:30 UTC a UTC+14 user is already on Nov 14; selecting
    // their local today must end at now, after the local-midnight start.
    expect(
      getUsageTimeRangeRequest(
        { end: '2026-11-14', start: '2026-11-14' },
        NOW,
        'Pacific/Kiritimati'
      )
    ).toEqual({
      end_date: '2026-11-13T15:30:00Z',
      granularity: 'hour',
      start_date: '2026-11-13T10:00:00Z',
    });
  });
});

describe('toUsageTimeRange', () => {
  it('keeps a preset when the dates match it', () => {
    const presetRange = getPresetCalendarRange('last-30-days');

    expect(
      toUsageTimeRange({ ...presetRange, preset: 'last-30-days' })
    ).toEqual({ preset: 'last-30-days' });
  });

  it('treats dates picked after a preset as a custom range', () => {
    expect(
      toUsageTimeRange({
        end: '2020-01-10',
        preset: 'last-7-days',
        start: '2020-01-01',
      })
    ).toEqual({ end: '2020-01-10', start: '2020-01-01' });
  });

  it('ignores an incomplete range', () => {
    expect(toUsageTimeRange({ end: null, start: '2020-01-01' })).toBe(
      undefined
    );
  });
});

describe('getUsageTimeRangeLabel', () => {
  it('labels presets and custom ranges', () => {
    expect(getUsageTimeRangeLabel({ preset: 'last-7-days' })).toBe(
      'Last 7 days'
    );
    expect(
      getUsageTimeRangeLabel({ end: '2026-11-05', start: '2026-11-01' })
    ).toBe('Nov 1, 2026 – Nov 5, 2026');
  });
});
