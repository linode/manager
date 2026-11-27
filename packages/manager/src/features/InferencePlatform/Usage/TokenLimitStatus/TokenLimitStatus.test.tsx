import { act } from '@testing-library/react';
import * as React from 'react';

import { renderWithTheme } from 'src/utilities/testHelpers';

import { TokenLimitStatus } from './TokenLimitStatus';

import type { InferenceUsageCredits } from '@linode/api-v4';

const MAX_CREDITS = 10_000_000;

// Build a mock InferenceUsageCredits object from a target percent; the widget
// derives `percent_used` from `used_credits / max_credits`.
const makeTokenLimit = (percentUsed: number): InferenceUsageCredits => ({
  max_credits: MAX_CREDITS,
  used_credits: Math.round((percentUsed / 100) * MAX_CREDITS),
});

const SUPPORT_COPY = /Contact support to increase limit/;
const WIDGET_TITLE = 'Usage Quota';

describe('TokenLimitStatus', () => {
  it('shows a loading message while loading', () => {
    const { getByText } = renderWithTheme(
      <TokenLimitStatus animateBar={false} isLoading tokenLimit={undefined} />
    );

    expect(getByText(WIDGET_TITLE)).toBeVisible();
    expect(getByText('Loading your token usage limit\u2026')).toBeVisible();
  });

  it('shows an unavailable message when there is no token limit data', () => {
    const { getByText } = renderWithTheme(
      <TokenLimitStatus animateBar={false} tokenLimit={undefined} />
    );

    expect(getByText(WIDGET_TITLE)).toBeVisible();
    expect(
      getByText('Token usage limit data is currently unavailable.')
    ).toBeVisible();
  });

  it('renders the title and percentage once data is ready', () => {
    const { getAllByText, getByText } = renderWithTheme(
      <TokenLimitStatus animateBar={false} tokenLimit={makeTokenLimit(42)} />
    );

    expect(getByText(WIDGET_TITLE)).toBeVisible();
    // The percentage is shown in both the gauge and the description sentence.
    expect(getAllByText('42%').length).toBeGreaterThan(0);
  });

  it('applies the Nominal risk tier below 75%', () => {
    const { container } = renderWithTheme(
      <TokenLimitStatus animateBar={false} tokenLimit={makeTokenLimit(74)} />
    );

    expect((container.firstChild as HTMLElement).className).toMatch(/Nominal/);
  });

  it('applies the MediumRisk tier at exactly 75%', () => {
    const { container } = renderWithTheme(
      <TokenLimitStatus animateBar={false} tokenLimit={makeTokenLimit(75)} />
    );

    expect((container.firstChild as HTMLElement).className).toMatch(
      /MediumRisk/
    );
  });

  it('applies the HighRisk tier at exactly 90%', () => {
    const { container } = renderWithTheme(
      <TokenLimitStatus animateBar={false} tokenLimit={makeTokenLimit(90)} />
    );

    expect((container.firstChild as HTMLElement).className).toMatch(/HighRisk/);
  });

  it('hides the contact-support copy below 75%', () => {
    const { queryByText } = renderWithTheme(
      <TokenLimitStatus animateBar={false} tokenLimit={makeTokenLimit(74)} />
    );

    expect(queryByText(SUPPORT_COPY)).toBeNull();
  });

  it('shows the contact-support copy at exactly 75%', () => {
    const { getByText } = renderWithTheme(
      <TokenLimitStatus animateBar={false} tokenLimit={makeTokenLimit(75)} />
    );

    getByText(SUPPORT_COPY);
  });
});

describe('TokenLimitStatus summary variant', () => {
  it('shows the usage quota title, percent used, remaining allowance, and a quota details link', () => {
    const { getByRole, getByText } = renderWithTheme(
      <TokenLimitStatus
        animateBar={false}
        tokenLimit={makeTokenLimit(45)}
        variant="summary"
      />
    );

    expect(getByText('Usage Quota')).toBeVisible();
    expect(getByText('45% used')).toBeVisible();
    expect(
      getByText('55% of your monthly IU allowance remaining')
    ).toBeVisible();
    expect(getByRole('link', { name: 'Quota details' })).toHaveAttribute(
      'href',
      '/quotas?service=serverlessInference'
    );
  });

  it('applies the risk tier to the root', () => {
    const { container } = renderWithTheme(
      <TokenLimitStatus
        animateBar={false}
        tokenLimit={makeTokenLimit(90)}
        variant="summary"
      />
    );

    expect((container.firstChild as HTMLElement).className).toMatch(/HighRisk/);
  });

  it('shows a spinner while loading and removes it once data is ready', () => {
    const { container, rerender } = renderWithTheme(
      <TokenLimitStatus animateBar={false} isLoading variant="summary" />
    );

    // eslint-disable-next-line testing-library/no-container -- CDS web component
    expect(container.querySelector('cds-loading-spinner')).toBeInTheDocument();

    rerender(
      <TokenLimitStatus
        animateBar={false}
        tokenLimit={makeTokenLimit(45)}
        variant="summary"
      />
    );

    // eslint-disable-next-line testing-library/no-container -- CDS web component
    expect(container.querySelector('cds-loading-spinner')).toBeNull();
  });

  it('shows No Data when there is no quota data', () => {
    const { getByText, queryByText } = renderWithTheme(
      <TokenLimitStatus animateBar={false} variant="summary" />
    );

    expect(getByText('Usage Quota')).toBeVisible();
    expect(getByText('No Data')).toBeVisible();
    expect(queryByText(/% used/)).toBeNull();
  });

  it('shows No Data when no quota is provisioned', () => {
    const { getByText } = renderWithTheme(
      <TokenLimitStatus
        animateBar={false}
        tokenLimit={{ max_credits: 0, used_credits: 0 }}
        variant="summary"
      />
    );

    expect(getByText('No Data')).toBeVisible();
  });

  it('keeps the spinner for 15 seconds, then falls back to No Data', () => {
    vi.useFakeTimers();
    try {
      const { container, getByText } = renderWithTheme(
        <TokenLimitStatus animateBar={false} isLoading variant="summary" />
      );

      act(() => {
        vi.advanceTimersByTime(14_999);
      });

      expect(
        container.querySelector('cds-loading-spinner')
      ).toBeInTheDocument();

      act(() => {
        vi.advanceTimersByTime(1);
      });
      // eslint-disable-next-line testing-library/no-container -- CDS web component
      expect(container.querySelector('cds-loading-spinner')).toBeNull();
      expect(getByText('No Data')).toBeVisible();
    } finally {
      vi.useRealTimers();
    }
  });
});
