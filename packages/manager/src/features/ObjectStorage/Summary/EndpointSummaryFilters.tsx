import React from 'react';

import { EndpointMultiSelect } from '../shared/components/EndpointSelect/EndpointMultiSelect';
import { Link } from '../shared/components/Link/Link';

import type { EndpointMultiselectValue } from '../shared/components/EndpointSelect/EndpointMultiSelect';
import type { ObjectStorageKeyClass } from '@linode/api-v4';

interface Props {
  keyClass: ObjectStorageKeyClass;
  selectedEndpoints: EndpointMultiselectValue[];
  setSelectedEndpoints: (value: EndpointMultiselectValue[]) => void;
}

export const EndpointSummaryFilters = ({
  selectedEndpoints,
  setSelectedEndpoints,
  keyClass,
}: Props) => {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--token-global-spacing-s12)',
      }}
    >
      <p
        style={{
          color: 'var(--token-alias-content-text-primary-default)',
        }}
      >
        Select one or more endpoints to view usage summary information. View
        quotas and request increases on the {''}
        <Link to="/quotas?service=object-storage">Quotas page</Link>.
      </p>

      <div style={{ maxWidth: '630px' }}>
        <EndpointMultiSelect
          onChange={setSelectedEndpoints}
          supportedKeyClass={keyClass}
          values={selectedEndpoints}
        />
      </div>
    </div>
  );
};
