import { Button } from '@akamai/cds-components/react';
import React, { useContext } from 'react';

import { Stack, Typography } from '../components';
import { ModelPlaygroundAccessContext } from './ModelPlaygroundContext';

export const PlaygroundAccessNotice = () => {
  const { canUsePlayground, credentialError, isChecking, isError, retry } =
    useContext(ModelPlaygroundAccessContext);

  if (canUsePlayground && !credentialError) return null;

  const message = isChecking
    ? 'Checking Playground permissions...'
    : isError
      ? 'Unable to check Playground permissions. Retry the lookup to continue.'
      : !canUsePlayground
        ? 'You do not have permission to use the Playground. Ask an account administrator for permission to create Playground API keys.'
        : credentialError;

  return (
    <Stack
      role={isError || credentialError ? 'alert' : 'status'}
      spacing="12px"
    >
      <Typography>{message}</Typography>
      {isError && (
        <Button onClick={retry} variant="secondary">
          Retry permissions
        </Button>
      )}
    </Stack>
  );
};
