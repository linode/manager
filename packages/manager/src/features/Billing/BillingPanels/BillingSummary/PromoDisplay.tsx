import {
  Badge,
  Icon,
  ProgressBar,
  Tooltip,
} from '@akamai/cds-components/react';
import { Box, Divider, Typography } from '@linode/ui';
import { useTheme } from '@mui/material/styles';
import * as React from 'react';

import { Currency } from 'src/components/Currency';
import { DateTimeDisplay } from 'src/components/DateTimeDisplay';

import type {
  ActivePromotion,
  PromotionServiceType,
} from '@linode/api-v4/lib/account/types';

type PromoDisplayProps = ActivePromotion;

export const SERVICE_TYPES: Partial<Record<PromotionServiceType, string>> = {
  all: 'All',
  backup: 'Backups',
  blockstorage: 'Volumes',
  db_mysql: 'DBaaS',
  ip_v4: 'IPv4',
  linode: 'Linodes',
  linode_disk: 'Storage',
  linode_memory: 'Memory',
  longview: 'Longview',
  managed: 'Managed',
  nodebalancer: 'NodeBalancers',
  objectstorage: 'Object Storage',
  transfer_tx: 'Transfer Overages',
};

export const PROMO_TOOLTIP_TEXT =
  'Credits apply automatically to your next invoice.';

export const EXPIRING_SOON_THRESHOLD_DAYS = 7;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Returns true when the promotion expires within the threshold (in days) from now.
 * A null expire_dt means there is no expiry, so the promotion is never "expiring soon".
 */
export const isPromoExpiringSoon = (
  expireDt: null | string,
  now: Date = new Date()
): boolean => {
  if (!expireDt) {
    return false;
  }
  // API datetimes are UTC without a timezone suffix.
  const normalized = /(?:Z|[+-]\d{2}:?\d{2})$/.test(expireDt)
    ? expireDt
    : `${expireDt}Z`;
  const expiresAt = new Date(normalized).getTime();
  if (Number.isNaN(expiresAt)) {
    return false;
  }
  const diff = expiresAt - now.getTime();
  return diff <= EXPIRING_SOON_THRESHOLD_DAYS * MS_PER_DAY;
};

const PromoDisplay = React.memo(
  ({
    credit_amount,
    credit_monthly_cap,
    credit_remaining,
    expire_dt,
    service_type,
  }: PromoDisplayProps) => {
    const theme = useTheme();
    const parsedCreditRemaining = Number.parseFloat(credit_remaining);
    const parsedCreditAmount = Number.parseFloat(credit_amount);
    const parsedCreditMonthlyCap = Number.parseFloat(credit_monthly_cap);

    const expiringSoon = isPromoExpiringSoon(expire_dt);

    return (
      <Box>
        <Box
          alignItems="center"
          display="flex"
          flexWrap="wrap"
          justifyContent="space-between"
        >
          <Box alignItems="center" display="flex">
            <Typography variant="h3">Promotional Credits</Typography>
            <Tooltip tooltipText={PROMO_TOOLTIP_TEXT}>
              <Box
                aria-label={PROMO_TOOLTIP_TEXT}
                component="span"
                sx={{
                  alignItems: 'center',
                  display: 'flex',
                  padding: '0px 4px',
                }}
              >
                <Icon icon="info-outline" size="s" />
              </Box>
            </Tooltip>
          </Box>
          <Badge
            color={expiringSoon ? 'amber' : 'green'}
            data-testid="promo-status-badge"
            variant="subtle"
          >
            {expiringSoon ? 'Expiring soon' : 'Active'}
          </Badge>
        </Box>
        <Divider />
        {!Number.isNaN(parsedCreditRemaining) && (
          <Typography
            data-testid="promo-available"
            sx={{ marginTop: theme.spacingFunction(12) }}
            variant="h3"
          >
            <Currency quantity={parsedCreditRemaining} /> available
          </Typography>
        )}
        {!Number.isNaN(parsedCreditAmount) && (
          <Typography
            data-testid="promo-original-amount"
            sx={{ color: theme.palette.text.secondary }}
          >
            of <Currency quantity={parsedCreditAmount} /> original credit amount
          </Typography>
        )}
        {!Number.isNaN(parsedCreditRemaining) &&
          !Number.isNaN(parsedCreditAmount) &&
          parsedCreditAmount > 0 && (
            <Box
              sx={{
                marginBottom: theme.spacingFunction(12),
                marginTop: theme.spacingFunction(12),
              }}
            >
              <ProgressBar
                aria-label="Promotional credit remaining"
                data-testid="promo-progress"
                max={parsedCreditAmount}
                size="small"
                value={Math.min(
                  Math.max(parsedCreditRemaining, 0),
                  parsedCreditAmount
                )}
              />
            </Box>
          )}
        <Box
          alignItems="center"
          display="flex"
          flexWrap="wrap"
          justifyContent="space-between"
        >
          {expire_dt && (
            <Typography
              data-testid="promo-expires"
              sx={{ color: theme.palette.text.secondary }}
            >
              Expires:{' '}
              <DateTimeDisplay
                displayTime={false}
                format="yyyy.MM.dd"
                sx={{
                  font: theme.font.semibold,
                  color: theme.palette.text.secondary,
                }}
                value={expire_dt}
              />
            </Typography>
          )}
          {parsedCreditMonthlyCap > 0 && (
            <Typography
              data-testid="promo-monthly-limit"
              sx={{ color: theme.palette.text.secondary }}
            >
              Monthly limit:{' '}
              <Box component="span" sx={{ font: theme.font.semibold }}>
                <Currency quantity={parsedCreditMonthlyCap} />
              </Box>
            </Typography>
          )}
        </Box>
        {service_type !== 'all' && SERVICE_TYPES[service_type] && (
          <Typography>Applies to: {SERVICE_TYPES[service_type]}</Typography>
        )}
      </Box>
    );
  }
);

export { PromoDisplay };
