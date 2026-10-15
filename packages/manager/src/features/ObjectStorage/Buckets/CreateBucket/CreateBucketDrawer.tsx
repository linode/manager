import {
  FormError,
  FormField,
  FormLabel,
  Icon,
  Popover,
  Select,
} from '@akamai/cds-components/react';
import { getGDPRDetails } from '@akamai/compute-ui-core/api';
import { yupResolver } from '@hookform/resolvers/yup';
import {
  useAccountAgreements,
  useAccountSettings,
  useMutateAccountAgreements,
  useNetworkTransferPricesQuery,
  useProfile,
} from '@linode/queries';
import { ActionsPanel, Drawer, Notice, TextField } from '@linode/ui';
import { CreateBucketSchema } from '@linode/validation';
import * as React from 'react';
import { Controller, useForm } from 'react-hook-form';

import { Link } from 'src/components/Link';
import { useFlags } from 'src/hooks/useFlags';
import {
  useCreateBucketMutation,
  useObjectStorageEndpointsQuery,
  useObjectStorageTypesQuery,
} from 'src/queries/object-storage/queries';
import { sendCreateBucketEvent } from 'src/utilities/analytics/customEventAnalytics';
import { PRICES_RELOAD_ERROR_NOTICE_TEXT } from 'src/utilities/pricing/constants';
import { reportAgreementSigningError } from 'src/utilities/reportAgreementSigningError';

import { CircleProgress } from '../../shared/components/CircleProgress/CircleProgress';
import { EnableObjectStorageModal } from '../../shared/components/Modal/EnableObjectStorageModal';
import { QuotasInfoNotice } from '../../shared/components/Notice/QuotasInfoNotice';
import { ObjectStorageRegionSelect } from '../../shared/components/RegionSelect/ObjectStorageRegionSelect';
import { getEndpointCapabilities } from '../../shared/endpointCapabilities';
import { useObjectStorageRegions } from '../../shared/hooks/useObjectStorageRegions';
import { useObjectStorageBuckets } from '../hooks/useObjectStorageBuckets';
import { BucketRateLimitTable } from './BucketRateLimitTable';
import { StyledEUAgreementCheckbox } from './CreateBucketDrawer.styles';
import { OveragePricing } from './OveragePricing';
import { StorageTypeSelector } from './StorageTypeSelector';

import type {
  CreateObjectStorageBucketPayload,
  ObjectStorageEndpoint,
  ObjectStorageEndpointTypes,
} from '@linode/api-v4';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

interface EndpointCount {
  [key: string]: number;
}

interface EndpointOption {
  /**
   * The type of endpoint.
   */
  endpoint_type: ObjectStorageEndpointTypes;
  /**
   * The label to display in the dropdown.
   */
  label: string;
  /**
   * The hostname of the endpoint. This is only necessary when multiple endpoints of the same type are assigned to a region.
   */
  s3_endpoint?: string;
}

export const CreateBucketDrawer = (props: Props) => {
  const { data: profile } = useProfile();
  const { isOpen, onClose } = props;
  const isRestrictedUser = profile?.restricted;
  const { objectStorageBucketTypeSelector } = useFlags();

  const { objectStorageRegions, isLoading: isLoadingObjectStorageRegions } =
    useObjectStorageRegions();
  const {
    data: objectStorageEndpoints,
    isLoading: isLoadingObjectStorageEndpoints,
  } = useObjectStorageEndpointsQuery();
  const { data: buckets, isLoading: isLoadingBuckets } =
    useObjectStorageBuckets();
  const { data: agreements, isLoading: isLoadingAgreements } =
    useAccountAgreements();
  const { data: accountSettings, isLoading: isLoadingAccountSettings } =
    useAccountSettings();
  const {
    data: objTypes,
    isError: isErrorObjTypes,
    isInitialLoading: isLoadingObjTypes,
  } = useObjectStorageTypesQuery(isOpen);

  const {
    data: transferTypes,
    isError: isErrorTransferTypes,
    isInitialLoading: isLoadingTransferTypes,
  } = useNetworkTransferPricesQuery(isOpen);

  const isDataLoading =
    isLoadingObjectStorageRegions ||
    isLoadingObjectStorageEndpoints ||
    isLoadingBuckets ||
    isLoadingAgreements ||
    isLoadingAccountSettings ||
    isLoadingObjTypes ||
    isLoadingTransferTypes;

  const { isPending, mutateAsync: createBucket } = useCreateBucketMutation();
  const { mutateAsync: updateAccountAgreements } = useMutateAccountAgreements();

  const isErrorTypes = isErrorTransferTypes || isErrorObjTypes;
  const isLoadingTypes = isLoadingTransferTypes || isLoadingObjTypes;
  const isInvalidPrice =
    !objTypes || !transferTypes || isErrorTypes || isErrorTransferTypes;

  const [state, setState] = React.useState({
    hasSignedAgreement: false,
    isEnableObjDialogOpen: false,
  });

  const [storageType, setStorageType] = React.useState<string>('E');

  const {
    control,
    formState: { errors },
    getValues,
    handleSubmit,
    reset,
    resetField,
    setError,
    setValue,
    watch,
  } = useForm<CreateObjectStorageBucketPayload>({
    context: { buckets: buckets ?? [] },
    defaultValues: {
      cors_enabled: true,
      endpoint_type: undefined,
      label: '',
      region: '',
      s3_endpoint: undefined,
    },
    mode: 'onBlur',
    resolver: yupResolver(CreateBucketSchema),
  });

  const watchRegion = watch('region');

  const onSubmit = async (data: CreateObjectStorageBucketPayload) => {
    try {
      await createBucket(data);

      if (data.region) {
        sendCreateBucketEvent(data.region);
      }

      if (state.hasSignedAgreement) {
        try {
          await updateAccountAgreements({ eu_model: true });
        } catch (error) {
          reportAgreementSigningError(error);
        }
      }

      handleClose();
    } catch (errors) {
      for (const error of errors) {
        setError(error?.field ?? 'root', { message: error.reason });
      }
    }
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleBucketFormSubmit = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    const formValues = getValues();

    // Custom validation in the handleBucketFormSubmit function
    // to catch missing endpoint_type values before form submission
    // since this is optional in the schema.
    if (Boolean(objectStorageEndpoints) && !formValues.endpoint_type) {
      setError('endpoint_type', {
        message: 'Endpoint Type is required.',
        type: 'manual',
      });
      return;
    }

    if (accountSettings?.object_storage !== 'active') {
      setState((prev) => ({ ...prev, isEnableObjDialogOpen: true }));
    } else {
      await handleSubmit(onSubmit)(e);
    }
  };

  const selectedRegion = watchRegion
    ? objectStorageRegions?.find((region) => watchRegion === region.id)
    : undefined;

  const filteredEndpoints = objectStorageEndpoints?.filter(
    (endpoint) => selectedRegion?.id === endpoint.region
  );

  // In rare cases, the dropdown must display a specific endpoint hostname (s3_endpoint) along with
  // the endpoint type to distinguish between two assigned endpoints of the same type.
  // This is necessary for multiple gen1 (E1) assignments in the same region.
  const endpointCounts = filteredEndpoints?.reduce(
    (acc: EndpointCount, { endpoint_type }) => {
      acc[endpoint_type] = (acc[endpoint_type] || 0) + 1;
      return acc;
    },
    {}
  );

  const createEndpointOption = (
    endpoint: ObjectStorageEndpoint
  ): EndpointOption => {
    const { endpoint_type, s3_endpoint } = endpoint;
    const isLegacy = endpoint_type === 'E0';
    const typeLabel = isLegacy ? 'Legacy' : 'Standard';
    const shouldShowHostname =
      endpointCounts && endpointCounts[endpoint_type] > 1;
    const label =
      shouldShowHostname && s3_endpoint !== null
        ? `${typeLabel} (${endpoint_type}) ${s3_endpoint}`
        : `${typeLabel} (${endpoint_type})`;

    return {
      endpoint_type,
      label,
      s3_endpoint: s3_endpoint ?? undefined,
    };
  };

  const filteredEndpointOptions: EndpointOption[] | undefined =
    filteredEndpoints?.map(createEndpointOption);

  const hasSingleEndpointType = filteredEndpointOptions?.length === 1;

  const selectedEndpointOption = React.useMemo(() => {
    const currentEndpointType = watch('endpoint_type');
    const currentS3Endpoint = watch('s3_endpoint');
    return (
      filteredEndpointOptions?.find(
        (endpoint) =>
          endpoint.endpoint_type === currentEndpointType &&
          endpoint.s3_endpoint === currentS3Endpoint
      ) || null
    );
  }, [filteredEndpointOptions, watch]);

  const { showGDPRCheckbox } = getGDPRDetails({
    agreements,
    profile,
    regions: objectStorageRegions,
    selectedRegionId: selectedRegion?.id ?? '',
  });

  const resetSpecificFormFields = () => {
    resetField('endpoint_type');
    setValue('s3_endpoint', undefined);
    setValue('cors_enabled', true);
  };

  const updateEndpointType = (endpointOption: EndpointOption | null) => {
    if (endpointOption) {
      const { endpoint_type, s3_endpoint } = endpointOption;
      const endpointCapabilities = getEndpointCapabilities(endpoint_type);

      if (!endpointCapabilities.cors) {
        setValue('cors_enabled', false);
      }

      setValue('endpoint_type', endpoint_type, { shouldValidate: true });
      setValue('s3_endpoint', s3_endpoint);
    } else {
      resetSpecificFormFields();
    }
  };

  // Both of these are side effects that should only run when the region changes
  React.useEffect(() => {
    // Auto-select an endpoint option if there's only one
    if (filteredEndpointOptions && filteredEndpointOptions.length === 1) {
      updateEndpointType(filteredEndpointOptions[0]);
    } else {
      // When region changes, reset values
      resetSpecificFormFields();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watchRegion]);

  const renderForm = () => {
    return (
      <form onSubmit={handleBucketFormSubmit}>
        <QuotasInfoNotice action="creating a bucket" />

        {isRestrictedUser && (
          <Notice
            data-qa-permissions-notice
            text="You don't have permissions to create a Bucket. Please contact an account administrator for details."
            variant="error"
          />
        )}

        {errors.root?.message && (
          <Notice text={errors.root?.message} variant="error" />
        )}

        {objectStorageBucketTypeSelector && (
          <StorageTypeSelector
            onChange={(value) => {
              setStorageType(value);
            }}
            value={storageType}
          />
        )}

        <Controller
          control={control}
          name="label"
          render={({ field }) => (
            <TextField
              data-qa-bucket-label
              data-testid="label"
              disabled={isRestrictedUser}
              errorText={errors.label?.message}
              expand={true}
              label="Bucket Name"
              onBlur={field.onBlur}
              onChange={field.onChange}
              required
              value={field.value ?? ''}
            />
          )}
        />

        <Controller
          control={control}
          name="region"
          render={({ field }) => (
            <ObjectStorageRegionSelect
              disabled={isRestrictedUser}
              error={errors.region?.message}
              onBlur={field.onBlur}
              onChange={(value) => {
                field.onChange(value);
              }}
              required
              selectedRegion={field.value}
              sx={{
                maxWidth: '100% !important',
                width: '100% !important',
              }}
              textFieldProps={{ expand: true }}
            />
          )}
        />

        {selectedRegion?.id && <OveragePricing regionId={selectedRegion.id} />}

        {Boolean(objectStorageEndpoints) && selectedRegion && (
          <Controller
            control={control}
            name="endpoint_type"
            render={({ field }) => (
              <FormField
                error={!!errors.endpoint_type?.message}
                labelPosition="top"
                style={{
                  padding: 0,
                  marginTop: 'var(--token-global-spacing-s16)',
                }}
              >
                <FormLabel>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 'var(--token-global-spacing-s4)',
                    }}
                  >
                    Endpoint Type
                    <Icon
                      icon="info-outline"
                      id="endpoint-type-info"
                      size="s"
                    />
                    <Popover
                      for="endpoint-type-info"
                      placement="bottom-left"
                      showArrow={false}
                      size="small"
                    >
                      Endpoint types impact the performance, capacity, and rate
                      limits for your bucket. Understand{' '}
                      <Link to="https://techdocs.akamai.com/cloud-computing/docs/object-storage">
                        endpoint types
                      </Link>
                      .
                    </Popover>
                  </div>
                </FormLabel>

                {hasSingleEndpointType ? (
                  <p>{selectedEndpointOption?.label ?? 'n/a'}</p>
                ) : (
                  <Select
                    clearable={!hasSingleEndpointType}
                    items={filteredEndpointOptions ?? []}
                    onBlur={field.onBlur}
                    onChange={(event) => updateEndpointType(event.detail)}
                    placeholder="Endpoint Type"
                    selected={selectedEndpointOption}
                    valueFn={(item) => item.label}
                  />
                )}

                <FormError>{errors.endpoint_type?.message}</FormError>
              </FormField>
            )}
          />
        )}

        {Boolean(objectStorageEndpoints) && selectedEndpointOption && (
          <BucketRateLimitTable
            endpointType={selectedEndpointOption?.endpoint_type}
            typographyProps={{
              marginTop: 1,
              variant: 'inherit',
            }}
          />
        )}

        {showGDPRCheckbox ? (
          <StyledEUAgreementCheckbox
            checked={state.hasSignedAgreement}
            onChange={(e) =>
              setState((prev) => ({
                ...prev,
                hasSignedAgreement: e.target.checked,
              }))
            }
          />
        ) : null}

        <ActionsPanel
          primaryButtonProps={{
            'data-testid': 'create-bucket-button',
            disabled:
              (showGDPRCheckbox && !state.hasSignedAgreement) ||
              isErrorTypes ||
              isRestrictedUser,
            label: 'Create Bucket',
            loading: isPending || Boolean(selectedRegion?.id && isLoadingTypes),
            tooltipText:
              !isLoadingTypes && isInvalidPrice
                ? PRICES_RELOAD_ERROR_NOTICE_TEXT
                : '',
            type: 'submit',
          }}
          secondaryButtonProps={{ label: 'Cancel', onClick: handleClose }}
        />

        <EnableObjectStorageModal
          handleSubmit={handleSubmit(onSubmit)}
          onClose={() =>
            setState((prev) => ({
              ...prev,
              isEnableObjDialogOpen: false,
            }))
          }
          open={state.isEnableObjDialogOpen}
          regionId={selectedRegion?.id}
        />
      </form>
    );
  };

  return (
    <Drawer
      onClose={handleClose}
      open={isOpen}
      title="Create Bucket"
      wide={objectStorageBucketTypeSelector}
    >
      {isDataLoading ? <CircleProgress /> : renderForm()}
    </Drawer>
  );
};
