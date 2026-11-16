import { useRegionsQuery } from '@linode/queries';
import { Notice, Paper, Stack, Typography } from '@linode/ui';
import React, { useMemo } from 'react';
import { useWatch } from 'react-hook-form';

import { PrivateIP } from './PrivateIP';

import type { CreateLinodeRequest } from '@linode/api-v4';

export const Addons = () => {
  const [regionId, interfaceGeneration] = useWatch<
    CreateLinodeRequest,
    ['region', 'interface_generation']
  >({ name: ['region', 'interface_generation'] });

  const { data: regions } = useRegionsQuery();

  const selectedRegion = useMemo(
    () => regions?.find((r) => r.id === regionId),
    [regions, regionId]
  );

  const isDistributedRegionSelected =
    selectedRegion?.site_type === 'distributed';

  const shouldShowPrivateIP = interfaceGeneration !== 'linode';

  if (!shouldShowPrivateIP) {
    return null;
  }

  return (
    <Paper data-qa-add-ons>
      <Stack spacing={2}>
        <Typography variant="h2">Add-ons</Typography>
        {isDistributedRegionSelected && (
          <Notice
            text="Private IP is not available for distributed regions."
            variant="warning"
          />
        )}
        <PrivateIP />
      </Stack>
    </Paper>
  );
};
