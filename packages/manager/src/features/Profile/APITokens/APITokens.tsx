import { Box, Stack } from '@linode/ui';
import * as React from 'react';

import { DocsLink } from 'src/components/DocsLink/DocsLink';
import { DocumentTitleSegment } from 'src/components/DocumentTitle';

import { APITokenTable } from './APITokenTable';

export const APITokens = () => {
  return (
    <Stack spacing={2}>
      <DocumentTitleSegment segment="API Tokens" />
      <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
        <DocsLink
          href="https://techdocs.akamai.com/linode-api/reference/get-started"
          label="Getting started with Linode API"
        />
      </Box>
      <APITokenTable
        title="Personal Access Tokens"
        type="Personal Access Token"
      />
      <APITokenTable
        title="Third Party Access Tokens"
        type="OAuth Client Token"
      />
    </Stack>
  );
};
