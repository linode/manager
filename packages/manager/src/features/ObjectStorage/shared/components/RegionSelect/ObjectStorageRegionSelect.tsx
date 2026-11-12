import { useIsGeckoEnabled } from '@linode/shared';
import * as React from 'react';

import { RegionSelect } from 'src/components/RegionSelect/RegionSelect';
import { useObjectStorageRegions } from 'src/features/ObjectStorage/shared/hooks/useObjectStorageRegions';
import { useFlags } from 'src/hooks/useFlags';

import type { ObjectStorageKeyClass } from '@linode/api-v4';
import type { TextFieldProps } from '@linode/ui';
import type { SxProps, Theme } from '@mui/material';

interface Props {
  disabled?: boolean;
  error?: string;
  onBlur: (e: any) => void;
  onChange: (value: string) => void;
  required?: boolean;
  selectedRegion: string | undefined;
  supportedKeyClass?: null | ObjectStorageKeyClass;
  sx?: SxProps<Theme>;
  textFieldProps?: Partial<TextFieldProps>;
}

export const ObjectStorageRegionSelect = (props: Props) => {
  const {
    disabled,
    error,
    onBlur,
    onChange,
    required,
    selectedRegion,
    supportedKeyClass,
  } = props;

  const { errors: regionsErrors, objectStorageRegions } =
    useObjectStorageRegions({ supportedKeyClass });

  const flags = useFlags();
  const { isGeckoLAEnabled } = useIsGeckoEnabled(
    flags.gecko2?.enabled,
    flags.gecko2?.la
  );

  // Error could be: 1. General Regions error, 2. Field error, 3. Nothing
  const errorText = error || regionsErrors?.[0]?.reason;

  return (
    <RegionSelect
      currentCapability="Object Storage"
      disableClearable
      disabled={disabled}
      errorText={errorText}
      isGeckoLAEnabled={isGeckoLAEnabled}
      label="Region"
      onBlur={onBlur}
      onChange={(e, region) => onChange(region.id)}
      placeholder="Select a region"
      regions={objectStorageRegions ?? []}
      required={required}
      sx={props.sx}
      textFieldProps={props?.textFieldProps}
      value={selectedRegion ?? null}
    />
  );
};
