import { act, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as React from 'react';

import { http, HttpResponse, server } from 'src/mocks/testServer';
import { storage } from 'src/utilities/storage';
import { renderWithTheme } from 'src/utilities/testHelpers';

import { SpendCard } from './SpendCard';
import { getLastSevenDaysRange } from './spendUtils';

import type { InferenceUsage } from '@linode/api-v4';

const USAGE_ENDPOINT = '*/v4beta/inference/usage';

const buildUsage = (
  totalTokens: number,
  timeSeries: InferenceUsage['time_series'] = []
): InferenceUsage => ({
  breakdown: [],
  summary: {
    avg_latency_ms: 200,
    failed_requests: 0,
    input_tokens: 0,
    output_tokens: 0,
    successful_requests: 10,
    total_requests: 10,
    total_tokens: totalTokens,
  },
  time_series: timeSeries,
});

const mockUsage = buildUsage(5_000_000_000, [
  {
    bucket: '2026-08-01T00:00:00Z',
    group_id: 'model-a',
    group_label: 'Model A',
    input_tokens: 0,
    output_tokens: 0,
    request_count: 5,
    total_tokens: 2_000_000_000,
  },
  {
    bucket: '2026-08-02T00:00:00Z',
    group_id: 'model-a',
    group_label: 'Model A',
    input_tokens: 0,
    output_tokens: 0,
    request_count: 5,
    total_tokens: 3_000_000_000,
  },
]);

// Serves `current` for the current period's request and `previous` for the other.
const mockUsagePeriods = (
  current: InferenceUsage,
  previous: InferenceUsage,
  requestBodies: Array<Record<string, unknown>> = []
) => {
  const currentStart = getLastSevenDaysRange().start_date;
  server.use(
    http.post(USAGE_ENDPOINT, async ({ request }) => {
      const body = (await request.json()) as Record<string, unknown>;
      requestBodies.push(body);
      return HttpResponse.json(
        body.start_date === currentStart ? current : previous
      );
    })
  );
};

describe('SpendCard', () => {
  beforeEach(() => {
    storage.aiSpendUnit.set('iu');
  });

  it('requests daily usage in inference units for both periods and switches the total between IU and $', async () => {
    const requestBodies: Array<Record<string, unknown>> = [];
    mockUsagePeriods(mockUsage, buildUsage(1), requestBodies);

    const { getByTestId, getByText } = renderWithTheme(<SpendCard />);

    expect(getByText('Spend')).toBeVisible();
    await waitFor(() => {
      expect(getByTestId('spend-total')).toHaveTextContent('500,000 IUs');
    });

    await userEvent.click(getByText('$'));
    expect(getByTestId('spend-total')).toHaveTextContent('$5,000');

    await userEvent.click(getByText('IU'));
    expect(getByTestId('spend-total')).toHaveTextContent('500,000 IUs');

    // Current and previous period, fetched once each regardless of the toggle.
    expect(requestBodies).toHaveLength(2);
    for (const body of requestBodies) {
      expect(body).toMatchObject({
        granularity: 'day',
        resource_metric: 'inference unit',
      });
    }
    expect(new Set(requestBodies.map((body) => body.start_date)).size).toBe(2);
  });

  it('shows a decrease versus the previous period', async () => {
    mockUsagePeriods(mockUsage, buildUsage(6_250_000_000));

    const { findByTestId } = renderWithTheme(<SpendCard />);

    const change = await findByTestId('spend-change');
    expect(change).toHaveTextContent('Down');
    expect(change).toHaveTextContent('20% vs last 7 days');
  });

  it('shows an increase versus the previous period', async () => {
    mockUsagePeriods(mockUsage, buildUsage(4_000_000_000));

    const { findByTestId } = renderWithTheme(<SpendCard />);

    const change = await findByTestId('spend-change');
    expect(change).toHaveTextContent('Up');
    expect(change).toHaveTextContent('25% vs last 7 days');
  });

  it('keeps the same percentage when toggling the unit', async () => {
    mockUsagePeriods(mockUsage, buildUsage(6_250_000_000));

    const { findByTestId, getByText } = renderWithTheme(<SpendCard />);

    await findByTestId('spend-change');
    await userEvent.click(getByText('$'));

    expect(await findByTestId('spend-change')).toHaveTextContent(
      '20% vs last 7 days'
    );
  });

  it('remembers the selected unit across renders', async () => {
    mockUsagePeriods(mockUsage, buildUsage(1));

    const first = renderWithTheme(<SpendCard />);
    await waitFor(() => {
      expect(first.getByTestId('spend-total')).toHaveTextContent('500,000 IUs');
    });
    await userEvent.click(first.getByText('$'));
    expect(first.getByTestId('spend-total')).toHaveTextContent('$5,000');
    first.unmount();

    const second = renderWithTheme(<SpendCard />);
    await waitFor(() => {
      expect(second.getByTestId('spend-total')).toHaveTextContent('$5,000');
    });
  });

  it('shows No Data on the chart only when there is no usage', async () => {
    mockUsagePeriods(mockUsage, buildUsage(1));

    const withData = renderWithTheme(<SpendCard />);
    await waitFor(() => {
      expect(withData.getByTestId('spend-total')).toHaveTextContent(
        '500,000 IUs'
      );
    });
    // CSS module class: the No Data overlay is only made visible when empty.
    // eslint-disable-next-line testing-library/no-container, testing-library/no-node-access -- CSS module class
    expect(withData.container.querySelector('[class*="visible"]')).toBeNull();
    withData.unmount();

    mockUsagePeriods(buildUsage(0), buildUsage(0));
    const empty = renderWithTheme(<SpendCard />);
    await waitFor(() => {
      expect(
        empty.container.querySelector('[class*="visible"]')
      ).not.toBeNull();
    });
  });

  it('moves both date ranges forward to the current time on each poll', async () => {
    vi.useFakeTimers({
      shouldAdvanceTime: true,
      toFake: ['Date', 'setInterval', 'clearInterval'],
    });
    try {
      const requestBodies: Array<Record<string, unknown>> = [];
      mockUsagePeriods(mockUsage, buildUsage(1), requestBodies);

      renderWithTheme(<SpendCard />);
      await waitFor(() => {
        expect(requestBodies).toHaveLength(2);
      });

      await act(async () => {
        vi.advanceTimersByTime(12 * 60 * 1000);
      });
      await waitFor(() => {
        expect(requestBodies).toHaveLength(4);
      });

      const endDates = requestBodies.map((body) =>
        Date.parse(String(body.end_date))
      );
      // Each poll's ranges end 12 minutes later than the first fetch's.
      expect(endDates[2] - endDates[0]).toBeGreaterThanOrEqual(12 * 60 * 1000);
      expect(endDates[3] - endDates[1]).toBeGreaterThanOrEqual(12 * 60 * 1000);
    } finally {
      vi.useRealTimers();
    }
  });

  it('hides the change when there was no previous spend', async () => {
    mockUsagePeriods(mockUsage, buildUsage(0));

    const { getByTestId, queryByTestId } = renderWithTheme(<SpendCard />);

    await waitFor(() => {
      expect(getByTestId('spend-total')).toHaveTextContent('500,000 IUs');
    });
    expect(queryByTestId('spend-change')).not.toBeInTheDocument();
  });
});
