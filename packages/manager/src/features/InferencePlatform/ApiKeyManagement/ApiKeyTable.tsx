import {
  Button,
  LoadingSpinner,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  TextOverflow,
  ZeroErrorIcon,
  ZeroErrorState,
  ZeroErrorTitle,
} from '@akamai/cds-components/react';
import {
  useAllInferenceApiKeysQuery,
  useUpdateInferenceApiKeyMutation,
} from '@linode/queries';
import { Box, Select, Typography } from '@linode/ui';
import Pagination from '@mui/material/Pagination';
import PaginationItem from '@mui/material/PaginationItem';
import { useTheme } from '@mui/material/styles';
import React, { useMemo, useState } from 'react';

import { DateTimeDisplay } from 'src/components/DateTimeDisplay';
import { usePaginationV2 } from 'src/hooks/usePaginationV2';

import { useInferenceApiKeyEntityPermissions } from '../hooks/useInferenceApiKeyPermissions';
import { ApiKeyActions } from './ApiKeyActions';
import { ApiKeyDetailsDrawer } from './ApiKeyDetailsDrawer';
import { KeyTypeBadge } from './KeyTypeBadge';
import { ModelsPopover } from './ModelsPopover';
import { RevokeApiKeyDialog } from './RevokeApiKeyDialog';
import { StatusBadge } from './StatusBadge';

import type { ApiKey, ApiKeyStatus } from '@linode/api-v4';

type StatusFilterOption = 'all' | ApiKeyStatus;

const ExpiresDisplay = ({ expiry }: { expiry: null | string }) => {
  if (!expiry) {
    return <Typography>Never</Typography>;
  }

  return <DateTimeDisplay displayTime value={expiry} />;
};

interface ApiKeyTableProps {
  filter: string;
  showPlaygroundKeys?: boolean;
  statusFilter?: StatusFilterOption;
}

interface ApiKeyPaginationFooterProps {
  count: number;
  handlePageChange: (page: number) => void;
  handleSizeChange: (pageSize: number) => void;
  options: { label: string; value: number }[];
  page: number;
  pageSize: number;
}

// Local copy of src/components/PaginationFooter so the previous/next buttons and
// page-size options can carry Inference Pendo IDs without editing the shared
// component. Keep its behavior aligned with the shared footer, including hiding
// the footer when there are 10 or fewer keys.

const ApiKeyPaginationFooter = ({
  count,
  handlePageChange,
  handleSizeChange,
  options,
  page,
  pageSize,
}: ApiKeyPaginationFooterProps) => {
  const theme = useTheme();

  if (count <= 10) {
    return null;
  }

  const selectedOption =
    options.find((option) => option.value === pageSize) ?? options[0];

  return (
    <Box
      alignItems="center"
      data-qa-table-pagination
      display="flex"
      justifyContent="space-between"
      sx={{
        background: theme.bg.bgPaper,
        border: `1px solid ${theme.tokens.component.Table.Row.Border}`,
        borderTop: 0,
      }}
    >
      <Pagination
        count={Math.ceil(count / pageSize)}
        data-qa-pagination-controls
        onChange={(_, nextPage) => handlePageChange(nextPage)}
        page={page}
        renderItem={(item) => (
          <PaginationItem
            {...item}
            data-pendo-id={
              item.type === 'previous'
                ? 'inference-api-keys-previous-page'
                : item.type === 'next'
                  ? 'inference-api-keys-next-page'
                  : undefined
            }
          />
        )}
        shape="rounded"
      />
      <Box data-qa-pagination-page-size padding={0.5}>
        <Select
          hideLabel
          label="Number of items to show"
          listItemProps={(option) => ({
            dataAttributes: {
              'data-pendo-id': `inference-api-keys-show-number-of-rows-${option.value}`,
              'data-qa-pagination-page-size-option': String(option.value),
            },
          })}
          onChange={(_, option) => handleSizeChange(Number(option.value))}
          options={options}
          textFieldProps={{
            inputProps: {
              'data-pendo-id': `inference-api-keys-show-number-of-rows-${pageSize}`,
            },
          }}
          value={selectedOption}
        />
      </Box>
    </Box>
  );
};

const COLUMN_WIDTHS = {
  actions: '3%',
  allowedModels: '12%',
  expires: '14%',
  key: '12%',
  lastUsed: '14%',
  name: '30%',
  status: '10%',
};

const TABLE_CELL_BASE_STYLE = {
  boxSizing: 'border-box' as const,
};

/**
 * Generates consistent cell styles for table columns.
 * @param column - The column key from COLUMN_WIDTHS
 * @param options - Additional style options
 */
const getCellStyle = (
  column: keyof typeof COLUMN_WIDTHS,
  options?: {
    truncate?: boolean;
    whiteSpace?: 'normal' | 'nowrap';
  }
): React.CSSProperties => ({
  ...(options?.truncate && {
    maxWidth: COLUMN_WIDTHS[column],
    overflow: 'hidden',
  }),
  minWidth: COLUMN_WIDTHS[column],
  ...(options?.whiteSpace && { whiteSpace: options.whiteSpace }),
  ...TABLE_CELL_BASE_STYLE,
});

export const ApiKeyTable = ({
  filter,
  showPlaygroundKeys = true,
  statusFilter = 'all',
}: ApiKeyTableProps) => {
  const [orderBy, setOrderBy] = useState('label');
  const [order, setOrder] = useState<'asc' | 'desc'>('asc');
  const [detailsDrawerOpen, setDetailsDrawerOpen] = useState(false);
  const [revokeDialogOpen, setRevokeDialogOpen] = useState(false);
  const [selectedApiKey, setSelectedApiKey] = useState<ApiKey | null>(null);
  const entityPermissions = useInferenceApiKeyEntityPermissions(
    selectedApiKey?.id,
    detailsDrawerOpen
  );
  const canUpdateSelectedKey = entityPermissions.can(
    'update_inference_api_key'
  );

  // Use React Query for data fetching - provides caching, automatic refetching, and cross-component sync
  // Uses getAll utility to fetch all pages for client-side pagination
  const {
    data: apiKeys = [],
    error,
    isLoading,
    refetch,
  } = useAllInferenceApiKeysQuery({}, {}, true);

  const { mutateAsync: updateApiKey } = useUpdateInferenceApiKeyMutation();

  const handleOpenDetails = (apiKey: ApiKey) => {
    setSelectedApiKey(apiKey);
    setDetailsDrawerOpen(true);
  };

  const handleCloseDetails = () => {
    setDetailsDrawerOpen(false);
  };

  const handleOpenRevoke = (apiKey: ApiKey) => {
    setSelectedApiKey(apiKey);
    setRevokeDialogOpen(true);
  };

  const handleCloseRevoke = () => {
    setRevokeDialogOpen(false);
  };

  const handleSaveApiKey = async (
    keyId: number,
    updates: {
      allowedModels: string[];
      description: string;
      label: string;
    }
  ) => {
    if (keyId !== selectedApiKey?.id || !canUpdateSelectedKey) {
      throw new Error(entityPermissions.reason);
    }
    // Return the mutation promise so the drawer can await it, keep the drawer
    // open on error, and close only after a successful update.
    await updateApiKey({
      data: {
        allowed_models: updates.allowedModels,
        description: updates.description,
        label: updates.label,
      },
      keyId,
    });
  };

  // Pagination setup - must be called before any conditional returns
  const apiKeysUrl = '/inference-platform/api-key-management';
  const API_KEYS_TABLE_PREFERENCE_KEY = 'api-keys-table';

  const filteredKeys = useMemo(() => {
    if (!apiKeys || !Array.isArray(apiKeys)) {
      return [];
    }
    return apiKeys.filter((row) => {
      // Filter out playground keys if checkbox is unchecked
      if (!showPlaygroundKeys && row.key_type === 'playground') {
        return false;
      }

      // Filter by status
      if (statusFilter !== 'all' && row.status !== statusFilter) {
        return false;
      }

      if (!filter) return true;
      const lower = filter.toLowerCase();
      return (
        row.label.toLowerCase().includes(lower) ||
        row.key_prefix.toLowerCase().includes(lower) ||
        String(row.id).includes(lower) ||
        row.status.toLowerCase().includes(lower) ||
        row.allowed_models.some((model) => model.toLowerCase().includes(lower))
      );
    });
  }, [apiKeys, filter, showPlaygroundKeys, statusFilter]);

  // Sort the filtered array
  const sortedKeys = useMemo(() => {
    return [...filteredKeys].sort((a, b) => {
      // Expiry column: "Never" (null) represents the maximum possible date,
      // so it sorts last ascending / first descending.
      if (orderBy === 'expiry') {
        const toTime = (v: null | string) =>
          v ? new Date(v).getTime() : Number.MAX_SAFE_INTEGER;
        const diff = toTime(a.expiry) - toTime(b.expiry);
        if (diff === 0) return 0;
        return order === 'asc' ? diff : -diff;
      }

      const aValue = a[orderBy as keyof typeof a] ?? '';
      const bValue = b[orderBy as keyof typeof b] ?? '';
      if (aValue === bValue) return 0;
      if (order === 'asc') return aValue > bValue ? 1 : -1;
      return aValue < bValue ? 1 : -1;
    });
  }, [filteredKeys, orderBy, order]);

  // Generate dynamic page size options based on total count
  const pageSizeOptions = useMemo(() => {
    const count = sortedKeys.length;
    // Filter options to only show sizes smaller than total count
    const options = [10, 25, 50, 100, 250]
      .filter((size) => size < count)
      .map((size) => ({
        label: `Show ${size}`,
        value: size,
      }));

    // Always add an "All" option if there are items
    if (count > 0) {
      options.push({ label: `Show All (${count})`, value: count });
    }

    // Ensure we have at least the minimum option
    if (options.length === 0) {
      options.push({ label: 'Show 10', value: 10 });
    }

    return options;
  }, [sortedKeys.length]);

  const pagination = usePaginationV2({
    clientSidePaginationData: sortedKeys,
    currentRoute: apiKeysUrl,
    defaultPageSize: 10,
    preferenceKey: API_KEYS_TABLE_PREFERENCE_KEY,
  });

  const handleSort = (event: CustomEvent, key: string) => {
    setOrderBy(key);
    setOrder(event.detail as 'asc' | 'desc');
  };

  // Loading state
  if (isLoading) {
    return (
      <Box
        sx={{
          alignItems: 'center',
          display: 'flex',
          justifyContent: 'center',
          p: 4,
        }}
      >
        <LoadingSpinner data-testid="loading-spinner" />
      </Box>
    );
  }

  // Error state
  if (error) {
    let errorMessage = 'Failed to load API keys. Please try again.';
    if (Array.isArray(error) && error[0]?.reason) {
      errorMessage = error[0].reason;
    } else if (error instanceof Error) {
      errorMessage = error.message;
    }
    return (
      <ZeroErrorState>
        <ZeroErrorIcon icon="error-cloud" />
        <ZeroErrorTitle>{errorMessage}</ZeroErrorTitle>
        <Button onClick={() => refetch()} variant="secondary">
          Retry
        </Button>
      </ZeroErrorState>
    );
  }

  // Empty state
  if (apiKeys.length === 0) {
    return (
      <Box
        sx={{
          alignItems: 'center',
          display: 'flex',
          justifyContent: 'center',
          p: 4,
        }}
      >
        <Typography>No API keys found. Create one to get started.</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ width: '100%' }}>
      <Box
        sx={{
          // The CDS cell is a flex container, so the tallest child drives row
          // height. ActionMenu's IconButton ships `padding: 10px` around a
          // 24px kebab icon (44px), which pushed rows to ~64px. Scoped here so
          // the shared ActionMenu is unaffected elsewhere.
          '& cds-table-cell .MuiIconButton-root': {
            height: 'auto',
            paddingBottom: 0,
            paddingTop: 0,
          },
          overflowX: 'auto',
        }}
      >
        <Table
          aria-label="API Keys"
          style={{
            border: '1px solid var(--token-alias-border-normal)',
          }}
        >
          <TableHead>
            <TableRow headerborder>
              <TableHeaderCell
                data-pendo-id={`inference-api-keys-table-sort-label-${orderBy === 'label' && order === 'desc' ? 'Desc' : 'Asc'}`}
                onSort={(event) => handleSort(event, 'label')}
                sortable
                sorted={orderBy === 'label' ? order : undefined}
                style={getCellStyle('name')}
              >
                Name
              </TableHeaderCell>
              <TableHeaderCell style={getCellStyle('key')}>Key</TableHeaderCell>
              <TableHeaderCell
                style={getCellStyle('allowedModels', { whiteSpace: 'nowrap' })}
              >
                Allowed Models
              </TableHeaderCell>
              <TableHeaderCell
                data-pendo-id={`inference-api-keys-table-sort-last_used-${orderBy === 'last_used' && order === 'desc' ? 'Desc' : 'Asc'}`}
                onSort={(event) => handleSort(event, 'last_used')}
                sortable
                sorted={orderBy === 'last_used' ? order : undefined}
                style={getCellStyle('lastUsed', { whiteSpace: 'nowrap' })}
              >
                Last used
              </TableHeaderCell>
              <TableHeaderCell style={getCellStyle('status')}>
                Status
              </TableHeaderCell>
              <TableHeaderCell
                data-pendo-id={`inference-api-keys-table-sort-expiry-${orderBy === 'expiry' && order === 'desc' ? 'Desc' : 'Asc'}`}
                onSort={(event) => handleSort(event, 'expiry')}
                sortable
                sorted={orderBy === 'expiry' ? order : undefined}
                style={getCellStyle('expires')}
              >
                Expiry
              </TableHeaderCell>
              <TableHeaderCell style={getCellStyle('actions')} />
            </TableRow>
          </TableHead>
          <TableBody>
            {pagination.paginatedData.map((key) => (
              <TableRow hoverable key={key.id} rowborder zebra>
                <TableCell style={getCellStyle('name', { truncate: true })}>
                  <Box
                    sx={{
                      alignItems: 'center',
                      display: 'flex',
                      gap: 1,
                      overflow: 'hidden',
                    }}
                  >
                    <TextOverflow style={{ flex: 1, minWidth: 0 }}>
                      {key.label}
                    </TextOverflow>
                    {key.key_type === 'playground' && (
                      <KeyTypeBadge keyType={key.key_type} />
                    )}
                  </Box>
                </TableCell>
                <TableCell style={getCellStyle('key')}>
                  {key.key_prefix}...
                </TableCell>
                <TableCell style={getCellStyle('allowedModels')}>
                  <ModelsPopover models={key.allowed_models} />
                </TableCell>
                <TableCell style={getCellStyle('lastUsed')}>
                  {key.last_used ? (
                    <DateTimeDisplay
                      humanizeCutoff="month"
                      value={key.last_used}
                    />
                  ) : (
                    <Typography>Never Used</Typography>
                  )}
                </TableCell>
                <TableCell style={getCellStyle('status')}>
                  <StatusBadge status={key.status} />
                </TableCell>
                <TableCell style={getCellStyle('expires')}>
                  <ExpiresDisplay expiry={key.expiry} />
                </TableCell>
                <TableCell style={getCellStyle('actions')}>
                  <ApiKeyActions
                    apiKey={key}
                    onDetails={handleOpenDetails}
                    onRevoke={handleOpenRevoke}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Box>
      <ApiKeyPaginationFooter
        count={sortedKeys.length}
        handlePageChange={pagination.handlePageChange}
        handleSizeChange={pagination.handlePageSizeChange}
        options={pageSizeOptions}
        page={pagination.page}
        pageSize={pagination.pageSize}
      />
      <ApiKeyDetailsDrawer
        apiKey={selectedApiKey}
        onClose={handleCloseDetails}
        onSave={handleSaveApiKey}
        open={detailsDrawerOpen}
      />
      <RevokeApiKeyDialog
        apiKey={selectedApiKey}
        onClose={handleCloseRevoke}
        open={revokeDialogOpen}
      />
    </Box>
  );
};
