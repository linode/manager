import { screen } from '@testing-library/react';
import * as React from 'react';

import { promoFactory } from 'src/factories';
import { renderWithTheme, withMarkup } from 'src/utilities/testHelpers';

import {
  isPromoExpiringSoon,
  PROMO_TOOLTIP_TEXT,
  PromoDisplay,
} from './PromoDisplay';

const NOW = new Date('2026-11-17T12:00:00Z');

describe('isPromoExpiringSoon', () => {
  it('returns false when expire_dt is null', () => {
    expect(isPromoExpiringSoon(null, NOW)).toBe(false);
  });

  it('returns true when expiry is within 7 days', () => {
    expect(isPromoExpiringSoon('2026-11-20T12:00:00', NOW)).toBe(true);
    expect(isPromoExpiringSoon('2026-11-24T12:00:00', NOW)).toBe(true);
  });

  it('returns false when expiry is more than 7 days away', () => {
    expect(isPromoExpiringSoon('2026-11-24T12:00:01', NOW)).toBe(false);
  });
});

describe('PromoDisplay', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders title, available and original credit amounts', () => {
    renderWithTheme(
      <PromoDisplay
        {...promoFactory.build({
          credit_amount: '100.00',
          credit_remaining: '50.00',
          summary: 'MY_PROMO',
        })}
      />
    );
    const getByTextWithMarkup = withMarkup(screen.getByText);
    expect(screen.getByText('Promotional Credits')).toBeVisible();
    expect(screen.getByLabelText(PROMO_TOOLTIP_TEXT)).toBeInTheDocument();
    expect(screen.queryByText('MY_PROMO')).not.toBeInTheDocument();
    getByTextWithMarkup('$50.00 available');
    getByTextWithMarkup('of $100.00 original credit amount');
  });

  it('passes value and max to the progress bar', () => {
    renderWithTheme(
      <PromoDisplay
        {...promoFactory.build({
          credit_amount: '100.00',
          credit_remaining: '50.00',
        })}
      />
    );
    const progress = screen.getByTestId('promo-progress') as unknown as {
      max: number;
      value: number;
    };
    expect(progress.value).toBe(50);
    expect(progress.max).toBe(100);
  });

  it('shows "Expiring soon" when expiry is within 7 days', () => {
    renderWithTheme(
      <PromoDisplay
        {...promoFactory.build({ expire_dt: '2026-11-20T12:00:00' })}
      />
    );
    expect(screen.getByTestId('promo-status-badge')).toHaveTextContent(
      'Expiring soon'
    );
  });

  it('shows "Active" when expiry is more than 7 days away', () => {
    renderWithTheme(
      <PromoDisplay
        {...promoFactory.build({ expire_dt: '2026-12-30T12:00:00' })}
      />
    );
    expect(screen.getByTestId('promo-status-badge')).toHaveTextContent(
      'Active'
    );
  });

  it('shows "Active" and no expiry when expire_dt is null', () => {
    renderWithTheme(
      <PromoDisplay {...promoFactory.build({ expire_dt: null })} />
    );
    expect(screen.getByTestId('promo-status-badge')).toHaveTextContent(
      'Active'
    );
    expect(screen.queryByTestId('promo-expires')).not.toBeInTheDocument();
  });

  it('renders the expiry date as yyyy.MM.dd', () => {
    renderWithTheme(
      <PromoDisplay
        {...promoFactory.build({ expire_dt: '2026-12-30T12:00:00' })}
      />
    );
    expect(screen.getByTestId('promo-expires')).toHaveTextContent(
      'Expires: 2026.12.30'
    );
  });

  it('shows monthly limit only when the cap is greater than 0', () => {
    const { rerender } = renderWithTheme(
      <PromoDisplay {...promoFactory.build({ credit_monthly_cap: '50.00' })} />
    );
    expect(screen.getByTestId('promo-monthly-limit')).toHaveTextContent(
      'Monthly limit: $50.00'
    );
    rerender(
      <PromoDisplay {...promoFactory.build({ credit_monthly_cap: '0' })} />
    );
    expect(screen.queryByTestId('promo-monthly-limit')).not.toBeInTheDocument();
  });

  it('shows "Applies to" unless service type is all', () => {
    const { rerender } = renderWithTheme(
      <PromoDisplay {...promoFactory.build({ service_type: 'all' })} />
    );
    expect(screen.queryByText(/Applies to/)).not.toBeInTheDocument();
    rerender(
      <PromoDisplay {...promoFactory.build({ service_type: 'linode' })} />
    );
    expect(screen.getByText('Applies to: Linodes')).toBeVisible();
  });
});
