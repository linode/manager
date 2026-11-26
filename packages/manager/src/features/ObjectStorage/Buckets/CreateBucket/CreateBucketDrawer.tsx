import {
  FormError,
  FormField,
  FormLabel,
  TextField,
} from '@akamai/cds-components/react';
import { Billing, InfoOutline } from '@akamai/cds-icons/react';
import { getGDPRDetails } from '@akamai/compute-ui-core/api';
import { yupResolver } from '@hookform/resolvers/yup';
import {
  useAccountAgreements,
  useAccountSettings,
  useMutateAccountAgreements,
  useNetworkTransferPricesQuery,
  useProfile,
} from '@linode/queries';
import { ActionsPanel, Drawer, Notice } from '@linode/ui';
import { CreateBucketFormSchema } from '@linode/validation';
import * as React from 'react';
import type { SubmitEvent } from 'react';
import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { useIsInfrequentAccessStorageSupported } from 'src/features/ObjectStorage/shared/hooks/useIsInfrequentAccessStorageSupported';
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
import { ObjectStorageRegionSelect } from '../../shared/components/RegionSelect/ObjectStorageRegionSelect';
import { useObjectStorageRegions } from '../../shared/hooks/useObjectStorageRegions';
import { useObjectStorageBuckets } from '../hooks/useObjectStorageBuckets';
import { BucketRateLimitTable } from './BucketRateLimitTable';
import classes from './CreateBucketDrawer.module.css';
import { StyledEUAgreementCheckbox } from './CreateBucketDrawer.styles';
import { EndpointTypeSelect } from './EndpointTypeSelect';
import { StorageTypeSelector } from './StorageTypeSelector';

import type {
  CreateObjectStorageBucketPayload,
  ObjectStorageEndpoint,
  ObjectStorageEndpointTypes,
  ObjectStorageKeyClass,
} from '@linode/api-v4';

type CreateBucketFormValues = Omit<
  CreateObjectStorageBucketPayload,
  'acl' | 'cors_enabled' | 'endpoint_type'
> & {
  endpoint_type: ObjectStorageEndpointTypes;
};

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onCreate: () => void;
}

export const CreateBucketDrawer = (props: Props) => {
  const { data: profile } = useProfile();
  const { isOpen, onClose, onCreate } = props;
  const isRestrictedUser = profile?.restricted;

  const {
    isInfrequentAccessStorageSupported,
    isLoading: isLoadingInfrequentAccessFlag,
  } = useIsInfrequentAccessStorageSupported();
  const [supportedKeyClass, setSupportedKeyClass] =
    React.useState<null | ObjectStorageKeyClass>(null);

  useEffect(() => {
    if (isInfrequentAccessStorageSupported) {
      setSupportedKeyClass('E');
    }
  }, [isInfrequentAccessStorageSupported]);

  const { objectStorageRegions, isLoading: isLoadingObjectStorageRegions } =
    useObjectStorageRegions({ supportedKeyClass });

  const {
    data: objectStorageEndpoints,
    isLoading: isLoadingObjectStorageEndpoints,
  } = useObjectStorageEndpointsQuery();
  const { data: agreements, isLoading: isLoadingAgreements } =
    useAccountAgreements();
  const { data: accountSettings, isLoading: isLoadingAccountSettings } =
    useAccountSettings();
  const {
    data: objTypes,
    isError: isErrorObjTypes,
    isLoading: isLoadingObjTypes,
  } = useObjectStorageTypesQuery(isOpen);

  const {
    data: transferTypes,
    isError: isErrorTransferTypes,
    isLoading: isLoadingTransferTypes,
  } = useNetworkTransferPricesQuery(isOpen);

  const isDataLoading =
    isLoadingInfrequentAccessFlag ||
    isLoadingObjectStorageRegions ||
    isLoadingObjectStorageEndpoints ||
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

  const {
    control,
    formState: { errors },
    handleSubmit,
    reset,
    resetField,
    setError,
    setValue,
    watch,
  } = useForm<CreateBucketFormValues>({
    defaultValues: {
      endpoint_type: undefined,
      label: '',
      region: '',
      s3_endpoint: undefined,
    },
    mode: 'onBlur',
    resolver: (values, context, options) =>
      yupResolver(CreateBucketFormSchema)(
        values,
        { ...context, buckets: buckets ?? [] },
        options
      ),
  });

  const selectedRegionId = watch('region');

  const regionIds = React.useMemo(
    () => new Set(selectedRegionId ? [selectedRegionId] : []),
    [selectedRegionId]
  );

  const { data: buckets, isLoading: isLoadingBuckets } =
    useObjectStorageBuckets({
      enabled: Boolean(selectedRegionId),
      regionIds,
    });

  const onSubmit = async (data: CreateBucketFormValues) => {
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

      handleClose('create');
    } catch (errors) {
      for (const error of errors) {
        setError(error?.field ?? 'root', { message: error.reason });
      }
    }
  };

  const handleClose = (action: 'close' | 'create') => {
    reset();
    if (action === 'close') {
      onClose();
    } else {
      onCreate();
    }
  };

  const handleBucketFormSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (accountSettings?.object_storage !== 'active') {
      setState((prev) => ({ ...prev, isEnableObjDialogOpen: true }));
    } else {
      await handleSubmit(onSubmit)(e);
    }
  };

  const filteredEndpoints = objectStorageEndpoints?.filter(
    (endpoint) => selectedRegionId === endpoint.region
  );

  const selectedEndpointType = watch('endpoint_type');
  const selectedS3Endpoint = watch('s3_endpoint');
  const selectedEndpoint = filteredEndpoints?.find(
    (endpoint) =>
      endpoint.endpoint_type === selectedEndpointType &&
      (endpoint.s3_endpoint ?? undefined) === selectedS3Endpoint
  );

  const { showGDPRCheckbox } = getGDPRDetails({
    agreements,
    profile,
    regions: objectStorageRegions,
    selectedRegionId: selectedRegionId ?? '',
  });

  const resetEndpointTypeDependentFields = () => {
    resetField('endpoint_type');
    resetField('s3_endpoint');
    resetField('label');
  };

  const updateEndpointType = (endpointOption: null | ObjectStorageEndpoint) => {
    if (endpointOption) {
      const { endpoint_type, s3_endpoint } = endpointOption;

      setValue('endpoint_type', endpoint_type, { shouldValidate: true });
      setValue('s3_endpoint', s3_endpoint ?? undefined);
    } else {
      resetEndpointTypeDependentFields();
    }
  };

  const renderForm = () => {
    return (
      <form onSubmit={handleBucketFormSubmit}>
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

        {isInfrequentAccessStorageSupported && (
          <StorageTypeSelector
            onChange={(value) => {
              setSupportedKeyClass(value);
              resetField('region');
            }}
            value={supportedKeyClass ?? 'E'}
          />
        )}

        <div className={classes.storageLinks}>
          <a
            className={classes.storageLink}
            href="https://www.akamai.com/cloud/pricing/object-storage"
            rel="noopener noreferrer"
            target="_blank"
          >
            <Billing aria-hidden height={16} width={16} />
            Pricing information
          </a>
          {isInfrequentAccessStorageSupported && (
            <a
              className={classes.storageLink}
              href="https://techdocs.akamai.com/cloud-computing/docs/endpoint-types"
              rel="noopener noreferrer"
              target="_blank"
            >
              <InfoOutline aria-hidden height={16} width={16} />
              About storage types
            </a>
          )}
        </div>

        <Controller
          control={control}
          name="region"
          render={({ field }) => (
            <ObjectStorageRegionSelect
              disabled={isRestrictedUser}
              error={errors.region?.message}
              onBlur={field.onBlur}
              onChange={(value) => {
                resetEndpointTypeDependentFields();
                field.onChange(value);
              }}
              selectedRegion={field.value}
              supportedKeyClass={supportedKeyClass}
              sx={{
                maxWidth: '100% !important',
                width: '100% !important',
                marginBottom: 'var(--token-global-spacing-s12)',
              }}
              textFieldProps={{ expand: true }}
            />
          )}
        />

        {selectedRegionId && (
          <>
            <Controller
              control={control}
              name="endpoint_type"
              render={({ field }) => (
                <EndpointTypeSelect
                  error={errors.endpoint_type?.message}
                  onBlur={field.onBlur}
                  onChange={updateEndpointType}
                  options={filteredEndpoints ?? []}
                  selected={selectedEndpoint}
                />
              )}
            />
            <div className={classes.quotaInfoLinks}>
              Understand{' '}
              <a
                href="https://techdocs.akamai.com/cloud-computing/docs/object-storage-product-limits"
                rel="noopener noreferrer"
                target="_blank"
              >
                limits and quotas
              </a>
              . Check your{' '}
              <a
                href="/quotas?service=object-storage"
                rel="noopener noreferrer"
                target="_blank"
              >
                usage and quotas
              </a>
              .
            </div>
          </>
        )}

        {selectedEndpoint && (
          <>
            <BucketRateLimitTable
              endpointType={selectedEndpoint.endpoint_type}
            />
            <Controller
              control={control}
              name="label"
              render={({ field, fieldState }) => (
                <FormField
                  disabled={isRestrictedUser}
                  error={!!fieldState.error}
                  labelPosition="top"
                >
                  <FormLabel>Bucket Name</FormLabel>
                  <TextField
                    data-qa-bucket-label
                    data-testid="label"
                    disabled={isRestrictedUser}
                    onBlurred={field.onBlur}
                    onChange={(event) => field.onChange(event.detail)}
                    ref={field.ref}
                    style={{ width: '100%' }}
                    value={field.value ?? ''}
                  />
                  <FormError>{fieldState.error?.message}</FormError>
                </FormField>
              )}
            />
          </>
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
            label: 'Create bucket',
            loading:
              isPending ||
              isLoadingBuckets ||
              Boolean(selectedRegionId && isLoadingTypes),
            tooltipText:
              !isLoadingTypes && isInvalidPrice
                ? PRICES_RELOAD_ERROR_NOTICE_TEXT
                : '',
            type: 'submit',
          }}
          secondaryButtonProps={{
            label: 'Cancel',
            onClick: () => handleClose('close'),
          }}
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
          regionId={selectedRegionId}
        />
      </form>
    );
  };

  return (
    <Drawer
      onClose={() => handleClose('close')}
      open={isOpen}
      title="Create bucket"
      wide={true}
    >
      {isDataLoading ? <CircleProgress /> : renderForm()}
    </Drawer>
  );
};
