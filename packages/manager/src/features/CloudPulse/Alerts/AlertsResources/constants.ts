import React from 'react';

import { engineTypeMap } from '../constants';
import { AlertsApiKeyFilter } from './AlertsApiKeyFilter';
import { AlertsEndpointFilter } from './AlertsEndpointFilter';
import { AlertsEngineTypeFilter } from './AlertsEngineTypeFilter';
import { AlertsModelFilter } from './AlertsModelFilter';
import { AlertsRegionFilter } from './AlertsRegionFilter';
import { AlertsTagFilter } from './AlertsTagsFilter';
import { ModelNameCell } from './ModelNameCell';
import { TextWithExtraInfo } from './TextWithExtraInfo';

import type { AlertInstance } from './DisplayAlertResources';
import type { ModelNameCellProps } from './ModelNameCell';
import type { TextWithInfoProp } from './TextWithExtraInfo';
import type {
  AlertAdditionalFilterKey,
  ServiceColumns,
  ServiceFilterConfig,
} from './types';
import type { CloudPulseServiceType, DatabaseTypeClass } from '@linode/api-v4';

export const serviceTypeBasedColumns: ServiceColumns<AlertInstance> = {
  '': [
    // Default fallback case when service type is empty, in the create flow, until we select a service type it will be empty
    {
      accessor: ({ label }) => label,
      label: 'Entity',
      sortingKey: 'label',
    },
    {
      accessor: ({ region }) => region,
      label: 'Region',
      sortingKey: 'region',
    },
  ],
  dbaas: [
    {
      accessor: ({ label }) => label,
      label: 'Entity',
      sortingKey: 'label',
    },
    {
      accessor: ({ engineType }) =>
        engineTypeMap[engineType ?? ''] ?? engineType,
      label: 'Database Engine',
      sortingKey: 'engineType',
    },
    {
      accessor: ({ region }) => region,
      label: 'Region',
      sortingKey: 'region',
    },
  ],
  linode: [
    {
      accessor: ({ label }) => label,
      label: 'Entity',
      sortingKey: 'label',
    },
    {
      accessor: ({ region }) => region,
      label: 'Region',
      sortingKey: 'region',
    },
  ],
  firewall: [
    {
      accessor: ({ label }) => label,
      label: 'Entity',
      sortingKey: 'label',
    },
  ],
  nodebalancer: [
    {
      accessor: ({ label }) => label,
      label: 'Entity',
      sortingKey: 'label',
    },
    {
      accessor: ({ region }) => region,
      label: 'Region',
      sortingKey: 'region',
    },
    {
      accessor: ({ tags }) =>
        React.createElement<Required<TextWithInfoProp>>(TextWithExtraInfo, {
          values: tags ?? [],
        }),
      label: 'Tags',
      sortingKey: 'tags',
    },
  ],
  objectstorage: [
    {
      accessor: ({ label }) => label,
      label: 'Entity',
      sortingKey: 'label',
    },
    {
      accessor: ({ region }) => region,
      label: 'Region',
      sortingKey: 'region',
    },
    {
      accessor: ({ endpoint }) => endpoint,
      label: 'Endpoint',
      sortingKey: 'endpoint',
    },
  ],
  blockstorage: [
    {
      accessor: ({ label }) => label,
      label: 'Entity',
      sortingKey: 'label',
    },
    {
      accessor: ({ region }) => region,
      label: 'Region',
      sortingKey: 'region',
    },
  ],
  logs: [
    {
      accessor: ({ label }) => label,
      label: 'Entity',
      sortingKey: 'label',
    },
  ],
  inference: [
    {
      accessor: ({ label }) => label,
      label: 'API Key',
      sortingKey: 'label',
    },
    {
      accessor: ({ model_name }) =>
        React.createElement<Required<ModelNameCellProps>>(ModelNameCell, {
          models: model_name ?? [],
        }),
      label: 'Model',
    },
  ],
};

export const serviceToFiltersMap: Partial<
  Record<Partial<CloudPulseServiceType>, ServiceFilterConfig[]>
> &
  Record<'', ServiceFilterConfig[]> = {
  '': [{ component: AlertsRegionFilter, filterKey: 'region' }], // Default to only region for better user experience in create alert flow
  dbaas: [
    { component: AlertsEngineTypeFilter, filterKey: 'engineType' },
    { component: AlertsRegionFilter, filterKey: 'region' },
  ],
  linode: [{ component: AlertsRegionFilter, filterKey: 'region' }],
  firewall: [],
  nodebalancer: [
    { component: AlertsRegionFilter, filterKey: 'region' },
    { component: AlertsTagFilter, filterKey: 'tags' },
  ],
  objectstorage: [
    { component: AlertsRegionFilter, filterKey: 'region' },
    { component: AlertsEndpointFilter, filterKey: 'endpoint' },
  ],
  blockstorage: [{ component: AlertsRegionFilter, filterKey: 'region' }],
  inference: [
    { component: AlertsApiKeyFilter, filterKey: 'apiKey' },
    { component: AlertsModelFilter, filterKey: 'model' },
  ],
  logs: [],
};
export const applicableAdditionalFilterKeys: AlertAdditionalFilterKey[] = [
  'apiKey',
  'engineType', // Extendable in future for filter keys like 'tags', 'plan', etc.
  'model',
  'tags',
  'endpoint',
];

export const alertAdditionalFilterKeyMap: Record<
  AlertAdditionalFilterKey,
  keyof AlertInstance
> = {
  apiKey: 'label',
  endpoint: 'endpoint',
  engineType: 'engineType', // engineType filter selected here, will map to engineType property on AlertInstance
  model: 'model_name',
  tags: 'tags',
};

export const databaseTypeClassMap: Record<DatabaseTypeClass, string> = {
  dedicated: 'dedicated',
  nanode: 'nanode',
  premium: 'premium',
  standard: 'standard',
};

export const getSearchPlaceholderText = (
  serviceType: CloudPulseServiceType | undefined
): string => {
  if (serviceType === 'inference') {
    return 'Search for API Key or Model';
  }

  const filters = serviceToFiltersMap[serviceType ?? ''] ?? [];

  const hasRegionFilter = filters.some(
    ({ filterKey }) => filterKey === 'region'
  );

  if (hasRegionFilter) {
    return 'Search for a Region or Entity';
  }

  return 'Search for an Entity';
};
