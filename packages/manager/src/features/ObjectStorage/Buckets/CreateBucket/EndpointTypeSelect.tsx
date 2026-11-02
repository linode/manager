import {
  FormError,
  FormField,
  FormLabel,
  Select,
} from '@akamai/cds-components/react';
import * as React from 'react';

import { InfoTooltip } from '../../shared/components/InfoTooltip/InfoTooltip';

import type { ObjectStorageEndpoint } from '@linode/api-v4';

interface EndpointOption {
  endpoint: ObjectStorageEndpoint;
  label: string;
}

interface Props {
  error?: string;
  onBlur?: () => void;
  onChange: (selection: null | ObjectStorageEndpoint) => void;
  options: ObjectStorageEndpoint[];
  selected: ObjectStorageEndpoint | undefined;
}

function getEndpointLabel(
  endpoint: ObjectStorageEndpoint,
  includeHostname: boolean
): string {
  const { endpoint_type, s3_endpoint } = endpoint;
  let typeLabel: string;
  if (endpoint_type === 'E0') {
    typeLabel = 'Legacy';
  } else if (endpoint_type === 'IA0') {
    typeLabel = 'Infrequent Access';
  } else {
    typeLabel = 'Standard';
  }
  typeLabel += ` (${endpoint_type})`;
  if (includeHostname && s3_endpoint) {
    typeLabel += ` ${s3_endpoint}`;
  }
  return typeLabel;
}

export const EndpointTypeSelect = ({
  error,
  onBlur,
  onChange,
  options,
  selected,
}: Props) => {
  const singleEndpoint = options.length === 1 ? options[0] : undefined;
  const selectedEndpointType = selected?.endpoint_type;
  const selectedS3Endpoint = selected?.s3_endpoint;

  React.useEffect(() => {
    if (
      singleEndpoint &&
      (singleEndpoint.endpoint_type !== selectedEndpointType ||
        singleEndpoint.s3_endpoint !== selectedS3Endpoint)
    ) {
      onChange(singleEndpoint);
    }
  }, [onChange, selectedEndpointType, selectedS3Endpoint, singleEndpoint]);

  const endpointCounts = options.reduce<Record<string, number>>(
    (counts, { endpoint_type }) => {
      counts[endpoint_type] = (counts[endpoint_type] || 0) + 1;
      return counts;
    },
    {}
  );

  const endpointOptions: EndpointOption[] = options.map((endpoint) => {
    const { endpoint_type } = endpoint;
    const label = getEndpointLabel(endpoint, endpointCounts[endpoint_type] > 1);

    return {
      endpoint,
      label,
    };
  });
  const selectedOption =
    endpointOptions.find(
      ({ endpoint }) =>
        endpoint.endpoint_type === selected?.endpoint_type &&
        endpoint.s3_endpoint === selected?.s3_endpoint
    ) ?? null;

  return (
    <FormField
      error={!!error}
      labelPosition="top"
      style={{
        padding: 0,
        paddingTop: 'var(--token-global-spacing-s12)',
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
          <InfoTooltip>
            Endpoint types impact the performance, capacity, and rate limits for
            your bucket. Understand{' '}
            <a
              href="https://techdocs.akamai.com/cloud-computing/docs/object-storage"
              rel="noopener noreferrer"
              target={'_blank'}
            >
              endpoint types
            </a>
            .
          </InfoTooltip>
        </div>
      </FormLabel>

      {singleEndpoint ? (
        <p>{getEndpointLabel(singleEndpoint, false)}</p>
      ) : (
        <Select
          clearable
          items={endpointOptions}
          onBlur={onBlur}
          onChange={(event) => onChange(event.detail?.endpoint ?? null)}
          placeholder="Endpoint Type"
          selected={selectedOption}
          valueFn={(item) => item.label}
        />
      )}

      <FormError>{error}</FormError>
    </FormField>
  );
};
