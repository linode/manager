import { Stack, Typography } from '@linode/ui';
import { Hidden } from '@linode/ui';
import { styled } from '@mui/material/styles';
import React from 'react';

import { CopyTooltip } from 'src/components/CopyTooltip/CopyTooltip';
import { MaskableText } from 'src/components/MaskableText/MaskableText';
import { TableCell } from 'src/components/TableCell';
import { TableRow } from 'src/components/TableRow';

import { EndpointHostnameTableCell } from '../EndpointHostnames/EndpointHostnameTableCell';
import { AccessKeyActionMenu } from './AccessKeyActionMenu';

import type { ObjectStorageKey, ObjectStorageKeyRegions } from '@linode/api-v4';

interface Props {
  formatEndpoint: (region: ObjectStorageKeyRegions) => string;
  openRevokeDialog: (storageKeyData: ObjectStorageKey) => void;
  storageKeyData: ObjectStorageKey;
}

export const AccessKeyTableRow = (props: Props) => {
  const { openRevokeDialog, storageKeyData, formatEndpoint } = props;

  return (
    <TableRow data-qa-table-row={storageKeyData.label} key={storageKeyData.id}>
      <TableCell>{storageKeyData.label}</TableCell>
      <TableCell>
        <Stack direction="row">
          <MaskableText isToggleable text={storageKeyData.access_key}>
            <Typography variant="body1">{storageKeyData.access_key}</Typography>
          </MaskableText>
          <StyledCopyIcon text={storageKeyData.access_key} />
        </Stack>
      </TableCell>
      <Hidden smDown>
        <EndpointHostnameTableCell
          formatEndpoint={formatEndpoint}
          storageKeyData={storageKeyData}
        />
      </Hidden>
      <TableCell actionCell>
        <AccessKeyActionMenu
          label={storageKeyData.label}
          objectStorageKey={storageKeyData}
          openRevokeDialog={openRevokeDialog}
        />
      </TableCell>
    </TableRow>
  );
};

const StyledCopyIcon = styled(CopyTooltip)(({ theme }) => ({
  '& svg': {
    height: 12,
    top: 1,
    width: 12,
  },
  marginLeft: theme.spacing(),
}));
