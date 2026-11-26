import { useRegionsQuery } from '@linode/queries';
import { useIsGeckoEnabled } from '@linode/shared';
import {
  Autocomplete,
  Box,
  Divider,
  Radio,
  RadioGroup,
  TextField,
  Typography,
} from '@linode/ui';
import { FormControlLabel } from '@mui/material';
import React, { useState } from 'react';
import { Controller, useFormContext, useWatch } from 'react-hook-form';

import { HideShowText } from 'src/components/PasswordInput/HideShowText';
import { RegionSelect } from 'src/components/RegionSelect/RegionSelect';
import { getDestinationFormPendoId } from 'src/features/Delivery/deliveryUtils';
import { PathSample } from 'src/features/Delivery/Shared/PathSample';
import { useObjectStorageBuckets } from 'src/features/ObjectStorage/Buckets/hooks/useObjectStorageBuckets';
import { useFlags } from 'src/hooks/useFlags';

import type { FormMode, FormType } from 'src/features/Delivery/Shared/types';

interface DestinationLinodeObjectStorageDetailsFormProps {
  controlPaths?: {
    accessKeyId: string;
    accessKeySecret: string;
    bucketName: string;
    host: string;
    path: string;
  };
  entity: FormType;
  mode: FormMode;
}

const defaultPaths = {
  accessKeyId: 'details.access_key_id',
  accessKeySecret: 'details.access_key_secret',
  bucketName: 'details.bucket_name',
  host: 'details.host',
  path: 'details.path',
};

export const DestinationAkamaiObjectStorageDetailsForm = ({
  controlPaths = defaultPaths,
  entity,
  mode,
}: DestinationLinodeObjectStorageDetailsFormProps) => {
  const { gecko2 } = useFlags();
  const { isGeckoLAEnabled } = useIsGeckoEnabled(gecko2?.enabled, gecko2?.la);

  const { data: regions, isPending: areRegionsLoading } = useRegionsQuery();
  const { data: objectStorageBuckets = [], isLoading: areBucketsLoading } =
    useObjectStorageBuckets();

  const { control, setValue } = useFormContext();

  const path = useWatch({
    control,
    name: controlPaths?.path,
  });

  const pendoIdPrefix = `${getDestinationFormPendoId(entity, mode)}-`;

  const [selectedBucketConfiguration, setSelectedBucketConfiguration] =
    useState(
      mode === 'edit' ? 'bucket_entered_manually' : 'bucket_from_account'
    );
  const [selectedRegion, setSelectedRegion] = useState<null | string>(null);

  const getBucketsForRegion = (regionId: null | string) =>
    regionId
      ? objectStorageBuckets.filter(({ region }) => region === regionId)
      : objectStorageBuckets;

  const buckets = getBucketsForRegion(selectedRegion);

  const clearBucketFields = () => {
    setValue(controlPaths.bucketName, '');
    setValue(controlPaths.host, '');
  };

  const handleRegionChange = (regionId: string | undefined) => {
    const newRegion = regionId || null;
    setSelectedRegion(newRegion);

    if (getBucketsForRegion(newRegion).length === 0) {
      clearBucketFields();
    }
  };

  const handleBucketConfigurationChange = (value: string) => {
    setSelectedBucketConfiguration(value);
    if (value === 'bucket_from_account') {
      clearBucketFields();
      setSelectedRegion(null);
    }
  };

  return (
    <>
      <Typography sx={{ mt: 2 }} variant="h3">
        Bucket
      </Typography>
      <Typography
        sx={{
          mt: 2,
          maxWidth: 440,
          whiteSpace: 'preserve-spaces',
        }}
      >
        Choose how to provide bucket details. Selecting a bucket associated with
        your account will auto-fill the required settings. Entering a bucket
        manually requires you to provide all connection details.
      </Typography>
      <RadioGroup
        onChange={(_, value) => handleBucketConfigurationChange(value)}
        sx={{ '&[role="radiogroup"]': { mb: 0 } }}
        value={selectedBucketConfiguration}
      >
        <FormControlLabel
          control={<Radio data-pendo-id={`${pendoIdPrefix}Select Bucket`} />}
          label="Select Bucket associated with the account"
          sx={{ width: 'fit-content' }}
          value="bucket_from_account"
        />
        <FormControlLabel
          control={<Radio data-pendo-id={`${pendoIdPrefix}Manual Bucket`} />}
          label="Enter Bucket details manually"
          sx={{ width: 'fit-content' }}
          value="bucket_entered_manually"
        />
      </RadioGroup>
      {selectedBucketConfiguration === 'bucket_from_account' ? (
        <>
          <RegionSelect
            currentCapability="Object Storage"
            disabled={areRegionsLoading}
            isGeckoLAEnabled={isGeckoLAEnabled}
            label="Region"
            loading={areRegionsLoading}
            onChange={(_, region) => handleRegionChange(region?.id)}
            regionFilter="core"
            regions={regions ?? []}
            textFieldProps={{
              optional: true,
              inputProps: {
                'data-pendo-id': `${pendoIdPrefix}Region`,
              },
            }}
            value={selectedRegion}
          />
          <Controller
            control={control}
            name={controlPaths.bucketName}
            render={({ field, fieldState }) => (
              <Autocomplete
                aria-required
                disabled={areBucketsLoading}
                errorText={fieldState.error?.message}
                label="Bucket"
                loading={areBucketsLoading}
                onBlur={field.onBlur}
                onChange={(_, bucket) => {
                  field.onChange(bucket?.label || '');
                  setValue(
                    controlPaths?.host,
                    bucket?.s3_endpoint || bucket?.hostname || '',
                    { shouldValidate: true }
                  );
                }}
                options={buckets}
                placeholder="Select a Bucket"
                textFieldProps={{
                  inputProps: {
                    'data-pendo-id': `${pendoIdPrefix}Bucket`,
                  },
                }}
                value={
                  buckets.find(({ label }) => label === field.value) ?? null
                }
              />
            )}
          />
        </>
      ) : (
        <Controller
          control={control}
          name={controlPaths.bucketName}
          render={({ field, fieldState }) => (
            <TextField
              aria-required
              errorText={fieldState.error?.message}
              inputProps={{
                'data-pendo-id': `${pendoIdPrefix}Bucket Name`,
              }}
              label="Bucket"
              onBlur={field.onBlur}
              onChange={(value) => {
                field.onChange(value);
              }}
              value={field.value}
            />
          )}
        />
      )}
      <Controller
        control={control}
        name={controlPaths.host}
        render={({ field, fieldState }) => (
          <TextField
            aria-required
            disabled={selectedBucketConfiguration === 'bucket_from_account'}
            errorText={fieldState.error?.message}
            inputProps={{
              'data-pendo-id': `${pendoIdPrefix}Endpoint`,
            }}
            label="Endpoint"
            labelTooltipText="The Object Storage service endpoint associated with your bucket's region"
            onBlur={field.onBlur}
            onChange={(value) => {
              field.onChange(value);
            }}
            placeholder="https://us-ord-1.linodeobjects.com"
            value={field.value}
          />
        )}
      />
      <Controller
        control={control}
        name={controlPaths.accessKeyId}
        render={({ field, fieldState }) => (
          <HideShowText
            aria-required
            errorText={fieldState.error?.message}
            inputProps={{
              'data-pendo-id': `${pendoIdPrefix}Access Key ID`,
            }}
            label="Access Key"
            labelTooltipText="The access key identifier used for authentication"
            onBlur={field.onBlur}
            onChange={(value) => field.onChange(value)}
            value={field.value}
          />
        )}
      />
      <Controller
        control={control}
        name={controlPaths.accessKeySecret}
        render={({ field, fieldState }) => (
          <HideShowText
            aria-required
            errorText={fieldState.error?.message}
            inputProps={{
              'data-pendo-id': `${pendoIdPrefix}Secret Access Key`,
            }}
            label="Secret Key"
            labelTooltipText="The confidential security credential used with Access Key to access Object Storage"
            onBlur={field.onBlur}
            onChange={(value) => field.onChange(value)}
            value={field.value}
          />
        )}
      />
      <Divider sx={{ my: 3 }} />
      <Typography variant="h2">Path</Typography>
      <Box
        alignItems="baseline"
        display="flex"
        flexWrap="wrap"
        gap="16px"
        sx={{ '> *': { width: '100%' } }}
      >
        <Controller
          control={control}
          name={controlPaths.path}
          render={({ field, fieldState }) => (
            <TextField
              aria-required
              errorText={fieldState.error?.message}
              inputProps={{
                'data-pendo-id': `${pendoIdPrefix}Log Path Prefix`,
              }}
              label="Log Path Prefix"
              labelTooltipText="The path prefix used for organizing uploaded objects"
              onBlur={field.onBlur}
              onChange={(value) => field.onChange(value)}
              optional
              placeholder="Prefix for log storage path"
              sx={{ maxWidth: 416 }}
              value={field.value}
            />
          )}
        />
        <PathSample value={path} />
      </Box>
    </>
  );
};
