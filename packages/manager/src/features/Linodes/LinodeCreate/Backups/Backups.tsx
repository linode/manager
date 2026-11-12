import { getLinodeBackupPrice } from '@akamai/compute-ui-core/api';
import {
  useAccountSettings,
  useRegionsQuery,
  useTypeQuery,
} from '@linode/queries';
import {
  Checkbox,
  Chip,
  FormControlLabel,
  Notice,
  Paper,
  Stack,
  Typography,
} from '@linode/ui';
import React, { useMemo } from 'react';
import { useController, useFormContext, useWatch } from 'react-hook-form';

import { Link } from 'src/components/Link';
import { usePermissions } from 'src/features/IAM/hooks/usePermissions';
import { useComputePricing } from 'src/utilities/pricing/useComputePricing';

import { getBackupsEnabledValue } from '../Addons/utilities';
import styles from './Backups.module.css';

import type { LinodeCreateFormValues } from '../utilities';

export const Backups = () => {
  const { control } = useFormContext<LinodeCreateFormValues>();
  const { field } = useController({
    control,
    name: 'backups_enabled',
  });

  const [regionId, typeId] = useWatch({
    control,
    name: ['region', 'type'],
  });

  const { data: permissions } = usePermissions('account', ['create_linode']);
  const { getPriceSubheading } = useComputePricing(typeId);

  const { data: type } = useTypeQuery(typeId, Boolean(typeId));
  const { data: regions } = useRegionsQuery();
  const { data: accountSettings } = useAccountSettings();

  const backupsPriceObj = getLinodeBackupPrice(type, regionId);

  const selectedRegion = useMemo(
    () => regions?.find((r) => r.id === regionId),
    [regions, regionId]
  );

  const isAccountBackupsEnabled = accountSettings?.backups_enabled ?? false;

  const isDistributedRegionSelected =
    selectedRegion?.site_type === 'distributed';

  const checked = getBackupsEnabledValue({
    accountBackupsEnabled: isAccountBackupsEnabled,
    isDistributedRegion: isDistributedRegionSelected,
    value: field.value,
  });

  const isBackupsDisabled =
    isDistributedRegionSelected ||
    !permissions.create_linode ||
    isAccountBackupsEnabled;

  return (
    <Paper data-qa-backups>
      {isDistributedRegionSelected && (
        <Notice
          text="Backups are not available for distributed regions."
          variant="warning"
        />
      )}
      <FormControlLabel
        checked={checked}
        control={
          <Checkbox sx={(theme) => ({ mt: `-${theme.tokens.spacing.S8}` })} />
        }
        data-testid="backups"
        disabled={isBackupsDisabled}
        label={
          <Stack gap="4px" sx={{ pl: 1 }}>
            <Stack
              alignItems="center"
              className={styles.backupsHeader}
              direction="row"
            >
              <Typography className={styles.backupsLabel} component="span">
                Automated VM Backups
              </Typography>
              <Chip
                className={styles.backupsChip}
                color="primary"
                label="Recommended"
                size="small"
              />
              {backupsPriceObj && (
                <Typography component="span">
                  {getPriceSubheading(backupsPriceObj, {
                    format: 'short',
                    minimumFractionDigits: 2,
                  })}
                </Typography>
              )}
            </Stack>
            {!checked && !isBackupsDisabled && (
              <Notice spacingBottom={16} spacingTop={16} variant="warning">
                <Typography className={styles.backupsWarning}>
                  <strong>Data Loss Risk:</strong> Linodes without backups
                  cannot be recovered if hardware fails or data is accidentally
                  overwritten.
                </Typography>
              </Notice>
            )}
            <Typography component="span" display="block" variant="body1">
              {isAccountBackupsEnabled ? (
                <React.Fragment>
                  Automatic backups are enabled for your account and will apply
                  to this Linode. You can{' '}
                  <Link to="/account/settings">manage backup preferences</Link>{' '}
                  in your account settings. Backups are not encrypted.
                </React.Fragment>
              ) : (
                <React.Fragment>
                  Protect your deployment against host failures, bad updates,
                  and accidental deletion. Backups execute automatically with
                  zero downtime using three rotating schedules: daily, weekly
                  (2-7 days), and biweekly (8-14 days). Backups are not
                  encrypted. Pricing varies by plan.
                </React.Fragment>
              )}
            </Typography>
          </Stack>
        }
        onChange={field.onChange}
        sx={{ alignItems: 'start', m: 0 }}
      />
    </Paper>
  );
};
