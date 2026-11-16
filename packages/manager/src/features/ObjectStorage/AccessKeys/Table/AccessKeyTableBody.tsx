import React from 'react';

import { TableRowEmpty } from 'src/components/TableRowEmpty/TableRowEmpty';
import { TableRowError } from 'src/components/TableRowError/TableRowError';
import { TableRowLoading } from 'src/components/TableRowLoading/TableRowLoading';
import { useRegionLabelLookup } from 'src/features/ObjectStorage/shared/hooks/useRegionLabelLookup';

import { AccessKeyTableRow } from './AccessKeyTableRow';

import type {
  APIError,
  ObjectStorageKey,
  ObjectStorageKeyRegions,
} from '@linode/api-v4';

interface Props {
  data: ObjectStorageKey[] | undefined;
  error: APIError[] | null | undefined;
  isLoading: boolean;
  isRestrictedUser: boolean;
  openRevokeDialog: (objectStorageKey: ObjectStorageKey) => void;
}

export const AccessKeyTableBody = (props: Props) => {
  const { data, error, isLoading, isRestrictedUser, openRevokeDialog } = props;

  const cols = 4;

  const { regionLabelLookup, isLoading: isRegionsLookupLoading } =
    useRegionLabelLookup();

  const formatEndpoint = (region: ObjectStorageKeyRegions) => {
    const regionLabel = regionLabelLookup.get(region.id);
    return `${regionLabel} (${region.endpoint_type}): ${region.s3_endpoint}`;
  };

  if (isRestrictedUser) {
    return <TableRowEmpty colSpan={cols} />;
  }

  if (isLoading || isRegionsLookupLoading) {
    return (
      <TableRowLoading columns={cols} responsive={{ 2: { smDown: true } }} />
    );
  }

  if (error) {
    return (
      <TableRowError
        colSpan={cols}
        message="We were unable to load your Access Keys."
      />
    );
  }

  if (data?.length === 0) {
    return <TableRowEmpty colSpan={cols} />;
  }

  return data?.map((key) => (
    <AccessKeyTableRow
      formatEndpoint={formatEndpoint}
      key={key.id}
      openRevokeDialog={openRevokeDialog}
      storageKeyData={key}
    />
  ));
};
