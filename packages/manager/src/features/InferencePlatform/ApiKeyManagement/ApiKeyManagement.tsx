import {
  Button,
  Checkbox,
  Icon,
  Select,
  TextField,
  Tooltip,
} from '@akamai/cds-components/react';
import { Stack } from '@linode/ui';
import React from 'react';

import { useInferenceAccountPermissions } from '../hooks/useInferenceApiKeyPermissions';
import { usePendoSearchActivity } from '../hooks/usePendoSearchActivity';
import { ApiKeyTable } from './ApiKeyTable';
import { CreateApiKeyDrawer } from './CreateApiKeyDrawer';

import type { ApiKeyStatus } from '@linode/api-v4';

type StatusFilterOption = 'all' | ApiKeyStatus;

interface StatusOption {
  label: string;
  value: StatusFilterOption;
}

const statusOptions: StatusOption[] = [
  { label: 'All', value: 'all' },
  { label: 'Active', value: 'active' },
  { label: 'Expired', value: 'expired' },
  { label: 'Revoked', value: 'revoked' },
];

export const ApiKeyManagement = () => {
  const { can, reason } = useInferenceAccountPermissions();
  const canCreate = can('create_inference_api_key');
  const [filter, setFilter] = React.useState('');
  const [statusFilter, setStatusFilter] =
    React.useState<StatusFilterOption>('all');
  usePendoSearchActivity(filter, 'inference-api-keys-filter-by-keyword');
  const [showPlaygroundKeys, setShowPlaygroundKeys] = React.useState(true);
  const [isCreateDrawerOpen, setIsCreateDrawerOpen] = React.useState(false);

  const selectedOption = statusOptions.find(
    (opt) => opt.value === statusFilter
  );

  return (
    <Stack direction="row" gap={3} sx={{ minHeight: 400 }}>
      <Stack sx={{ flex: 1, minWidth: 0 }}>
        <Stack direction="row" justifyContent="space-between" sx={{ mb: 2 }}>
          <Stack alignItems="center" direction="row" gap={2}>
            <TextField
              data-pendo-id="inference-api-keys-filter-by-keyword"
              onChange={(e) => setFilter(String(e.detail))}
              placeholder="Filter by name, key, models..."
              style={{ width: '300px' }}
              value={filter}
            />
            <Stack alignItems="center" direction="row" gap={1}>
              <span>Status</span>
              <Select<StatusOption>
                aria-label="Status"
                data-pendo-id={`inference-api-keys-filter-by-status-${selectedOption?.label ?? 'All'}`}
                items={statusOptions}
                onChange={(event) => {
                  const option = event.detail as unknown as null | StatusOption;
                  if (option) {
                    setStatusFilter(option.value);
                  }
                }}
                selected={selectedOption}
                style={{ minWidth: '120px' }}
                valueFn={(item) => (item as StatusOption).label}
              />
            </Stack>
            <Checkbox
              checked={showPlaygroundKeys}
              data-pendo-id={`inference-api-keys-show-playground-keys-${showPlaygroundKeys ? 'True' : 'False'}`}
              onChange={(e) =>
                setShowPlaygroundKeys((e as CustomEvent<boolean>).detail)
              }
            >
              Show playground keys
            </Checkbox>
          </Stack>
          <Tooltip disabled={canCreate} tooltipText={reason}>
            <span tabIndex={!canCreate ? 0 : undefined}>
              <Button
                data-pendo-id="inference-api-keys-create-api-key"
                disabled={!canCreate}
                onClick={() => {
                  if (canCreate) {
                    setIsCreateDrawerOpen(true);
                  }
                }}
                variant="primary"
              >
                <Icon icon="add" size="s" />
                Create API Key
              </Button>
            </span>
          </Tooltip>
        </Stack>
        <ApiKeyTable
          filter={filter}
          showPlaygroundKeys={showPlaygroundKeys}
          statusFilter={statusFilter}
        />
      </Stack>
      <CreateApiKeyDrawer
        onClose={() => setIsCreateDrawerOpen(false)}
        open={isCreateDrawerOpen}
      />
    </Stack>
  );
};
