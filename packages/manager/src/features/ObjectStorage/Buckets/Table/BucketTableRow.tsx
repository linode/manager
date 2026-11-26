import { readableBytes } from '@akamai/compute-ui-core/api';
import { Stack, Typography } from '@linode/ui';
import { Hidden } from '@linode/ui';
import * as React from 'react';

import { DateTimeDisplay } from 'src/components/DateTimeDisplay';
import { Link } from 'src/components/Link';
import { MaskableText } from 'src/components/MaskableText/MaskableText';
import { TableCell } from 'src/components/TableCell';
import { TableRow } from 'src/components/TableRow';
import { useRegionLabelLookup } from 'src/features/ObjectStorage/shared/hooks/useRegionLabelLookup';
import { getEndpointLabel } from 'src/features/ObjectStorage/shared/utils/utilities';

import { BucketActionMenu } from './BucketActionMenu';
import {
  StyledBucketObjectsCell,
  StyledBucketRegionCell,
  StyledBucketSizeCell,
} from './BucketTableRow.styles';

import type { ObjectStorageBucket } from '@linode/api-v4';

export interface BucketTableRowProps extends ObjectStorageBucket {
  onDetails: () => void;
  onRemove: () => void;
}

export const BucketTableRow = (props: BucketTableRowProps) => {
  const {
    created,
    endpoint_type,
    hostname,
    label,
    objects,
    onDetails,
    onRemove,
    region,
    size,
  } = props;

  const { regionLabelLookup } = useRegionLabelLookup();

  return (
    <TableRow data-qa-bucket-cell={label} key={label}>
      <TableCell>
        <MaskableText isToggleable text={hostname}>
          <Stack>
            <Link to={`/object-storage/buckets/${region}/${label}`}>
              {label}
            </Link>
            {hostname}
          </Stack>
        </MaskableText>
      </TableCell>
      <Hidden smDown>
        <StyledBucketRegionCell>
          <Typography data-qa-region variant="body1">
            {regionLabelLookup.get(region)}
          </Typography>
        </StyledBucketRegionCell>
      </Hidden>
      <Hidden lgDown>
        <TableCell noWrap={true}>
          <Typography data-qa-size variant="body1">
            {getEndpointLabel(endpoint_type)}
          </Typography>
        </TableCell>
      </Hidden>
      <Hidden lgDown>
        <TableCell>
          <DateTimeDisplay data-qa-created value={created} />
        </TableCell>
      </Hidden>
      <StyledBucketSizeCell noWrap>
        <Typography data-qa-size variant="body1">
          {Number.isFinite(size) ? readableBytes(size!).formatted : 'n/a'}
        </Typography>
      </StyledBucketSizeCell>

      <Hidden smDown>
        <StyledBucketObjectsCell>
          <Typography data-qa-size variant="body1">
            {Number.isFinite(objects) ? objects : 'n/a'}
          </Typography>
        </StyledBucketObjectsCell>
      </Hidden>

      <TableCell sx={{ paddingRight: 0 }}>
        <BucketActionMenu
          data-qa-action-menu
          label={label}
          onDetails={onDetails}
          onRemove={onRemove}
        />
      </TableCell>
    </TableRow>
  );
};
