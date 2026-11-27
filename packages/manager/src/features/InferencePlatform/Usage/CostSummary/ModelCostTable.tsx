import {
  LoadingSpinner,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@akamai/cds-components/react';
import { Tooltip } from '@akamai/cds-components/react/Tooltip';
import { Box, Typography } from '@linode/ui';
import React from 'react';

import { PaginationFooter } from 'src/components/PaginationFooter/PaginationFooter';
import { ChartCard } from 'src/features/InferencePlatform/Usage/ChartCard/ChartCard';
import { storage } from 'src/utilities/storage';

import {
  filterUsageToGroups,
  formatCost,
  formatIUs,
  formatTableTokens,
  getModelCostRows,
  hasCachedData,
} from './costSummaryUtils';
import styles from './ModelCostTable.module.css';
import { useCoherentUsagePair } from './useCoherentUsagePair';

import type { InferenceUsageRequest } from '@linode/api-v4';

const NOT_AVAILABLE = '--';
const DEFAULT_PAGE_SIZE = 5;
const PAGE_SIZE_OPTIONS = [5, 10, 25, 50, 100].map((size) => ({
  label: `Show ${size}`,
  value: size,
}));

const groupStartStyle: React.CSSProperties = {
  borderLeft: '1px solid var(--token-alias-border-normal)',
};
const totalStyle: React.CSSProperties = { fontWeight: 700 };
// CDS table cells size their text from this token.
const tableStyle = {
  '--token-global-font-font-size-xs': '0.775rem',
  border: '1px solid var(--token-alias-border-normal)',
} as React.CSSProperties;
// CDS cells only use this token for the first column's left padding.
const modelCellStyle = {
  '--token-global-spacing-s24': '12px',
} as React.CSSProperties;
const modelLabelStyle: React.CSSProperties = {
  display: 'block',
  maxWidth: 85,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
};

interface ModelCostTableProps {
  /** The grouping the page's filter bar is in */
  metricsBy: 'api-key' | 'model';
  /** Selected models or API keys; empty means all */
  selectedIds: string[];
  /** The page's usage request (time range and grouping) */
  usageRequest: InferenceUsageRequest;
}

const CostCard = ({
  children,
  groupLabel,
}: {
  children: React.ReactNode;
  groupLabel: string;
}) => (
  <ChartCard
    padding={2}
    title={`Cost by ${groupLabel}`}
    tooltipText={`Tokens, inference units and estimated cost for each ${groupLabel === 'Model' ? 'model' : 'API key'} over the selected time range.`}
  >
    {children}
  </ChartCard>
);

export const ModelCostTable = ({
  metricsBy,
  selectedIds,
  usageRequest,
}: ModelCostTableProps) => {
  const groupLabel = metricsBy === 'model' ? 'Model' : 'API Key';
  // Token and IU usage are only paired when both match the current request,
  // so a grouping/date change can't mix new token rows with stale IUs.
  const {
    isError: isUsageError,
    isLoading: isUsageLoading,
    iuUsage,
    tokenUsage,
  } = useCoherentUsagePair(usageRequest);

  const rows = React.useMemo(
    () =>
      getModelCostRows(
        filterUsageToGroups(iuUsage, selectedIds),
        filterUsageToGroups(tokenUsage, selectedIds)
      ),
    [iuUsage, selectedIds, tokenUsage]
  );

  // The legacy `*_tokens` schema has no `cached_tokens` field, so when the
  // token-side query isn't using the new `resource_metric` fields, "cached
  // tokens" isn't zero - it's not available - and should render as such
  // rather than a misleading 0.
  const tokenHasCached = hasCachedData(tokenUsage);

  const totals = React.useMemo(() => {
    const sum = {
      cachedIUs: 0,
      cachedTokens: 0,
      inputIUs: 0,
      inputTokens: 0,
      outputIUs: 0,
      outputTokens: 0,
      totalIUs: 0,
    };
    for (const row of rows) {
      sum.cachedIUs += row.ius.cached;
      sum.cachedTokens += row.tokens.cached;
      sum.inputIUs += row.ius.input;
      sum.inputTokens += row.tokens.input;
      sum.outputIUs += row.ius.output;
      sum.outputTokens += row.tokens.output;
      sum.totalIUs += row.ius.total;
    }
    return sum;
  }, [rows]);

  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(() => {
    const stored = storage.aiCostTablePageSize.get();
    return PAGE_SIZE_OPTIONS.some((option) => option.value === stored)
      ? (stored as number)
      : DEFAULT_PAGE_SIZE;
  });
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageRows = rows.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  if (isUsageLoading) {
    return (
      <CostCard groupLabel={groupLabel}>
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
          <LoadingSpinner />
        </Box>
      </CostCard>
    );
  }

  // Without both sources the rows would show misleading zero IUs/costs.
  if (isUsageError) {
    return (
      <CostCard groupLabel={groupLabel}>
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
          <Typography>Usage data is currently unavailable.</Typography>
        </Box>
      </CostCard>
    );
  }

  if (rows.length === 0) {
    return (
      <CostCard groupLabel={groupLabel}>
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
          <Typography>
            No {metricsBy === 'model' ? 'model' : 'API key'} usage in this
            period.
          </Typography>
        </Box>
      </CostCard>
    );
  }

  return (
    <CostCard groupLabel={groupLabel}>
      {/* Negative margins cancel the card's side and bottom padding; only the header keeps its padding. */}
      <Box sx={{ mb: -2, mx: -2 }}>
        <Box sx={{ overflowX: 'auto' }}>
          <Table aria-label={`Cost by ${groupLabel}`} style={tableStyle}>
            <TableHead>
              <TableRow headerborder>
                <TableHeaderCell
                  className={styles.beforeDivider}
                  style={modelCellStyle}
                >
                  {groupLabel}
                </TableHeaderCell>
                <TableHeaderCell
                  className={styles.groupStart}
                  style={groupStartStyle}
                >
                  Cached tokens
                </TableHeaderCell>
                <TableHeaderCell className={styles.groupMiddle}>
                  Cached IUs
                </TableHeaderCell>
                <TableHeaderCell className={styles.groupEnd}>
                  Cached cost
                </TableHeaderCell>
                <TableHeaderCell
                  className={styles.groupStart}
                  style={groupStartStyle}
                >
                  Input tokens
                </TableHeaderCell>
                <TableHeaderCell className={styles.groupMiddle}>
                  Input IUs
                </TableHeaderCell>
                <TableHeaderCell className={styles.groupEnd}>
                  Input cost
                </TableHeaderCell>
                <TableHeaderCell
                  className={styles.groupStart}
                  style={groupStartStyle}
                >
                  Output tokens
                </TableHeaderCell>
                <TableHeaderCell className={styles.groupMiddle}>
                  Output IUs
                </TableHeaderCell>
                <TableHeaderCell className={styles.groupEnd}>
                  Output cost
                </TableHeaderCell>
                <TableHeaderCell
                  className={styles.groupStart}
                  style={groupStartStyle}
                >
                  Total IUs
                </TableHeaderCell>
                <TableHeaderCell className={styles.lastGroupEnd}>
                  Est. Cost
                </TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {pageRows.map((row) => (
                <TableRow key={row.id} rowborder zebra>
                  <TableCell
                    className={styles.beforeDivider}
                    style={modelCellStyle}
                  >
                    <Tooltip tooltipText={row.label}>
                      <span style={modelLabelStyle}>{row.label}</span>
                    </Tooltip>
                  </TableCell>
                  <TableCell
                    className={styles.groupStart}
                    style={groupStartStyle}
                  >
                    {tokenHasCached
                      ? formatTableTokens(row.tokens.cached)
                      : NOT_AVAILABLE}
                  </TableCell>
                  <TableCell className={styles.groupMiddle}>
                    {formatIUs(row.ius.cached)}
                  </TableCell>
                  <TableCell className={styles.groupEnd}>
                    {formatCost(row.ius.cached)}
                  </TableCell>
                  <TableCell
                    className={styles.groupStart}
                    style={groupStartStyle}
                  >
                    {formatTableTokens(row.tokens.input)}
                  </TableCell>
                  <TableCell className={styles.groupMiddle}>
                    {formatIUs(row.ius.input)}
                  </TableCell>
                  <TableCell className={styles.groupEnd}>
                    {formatCost(row.ius.input)}
                  </TableCell>
                  <TableCell
                    className={styles.groupStart}
                    style={groupStartStyle}
                  >
                    {formatTableTokens(row.tokens.output)}
                  </TableCell>
                  <TableCell className={styles.groupMiddle}>
                    {formatIUs(row.ius.output)}
                  </TableCell>
                  <TableCell className={styles.groupEnd}>
                    {formatCost(row.ius.output)}
                  </TableCell>
                  <TableCell
                    className={styles.groupStart}
                    style={{ ...groupStartStyle, ...totalStyle }}
                  >
                    {formatIUs(row.ius.total)}
                  </TableCell>
                  <TableCell className={styles.lastGroupEnd} style={totalStyle}>
                    {formatCost(row.ius.total)}
                  </TableCell>
                </TableRow>
              ))}
              <TableRow rowborder>
                <TableCell
                  className={`${styles.beforeDivider} ${styles.totalCell}`}
                  style={modelCellStyle}
                >
                  Total
                </TableCell>
                <TableCell
                  className={`${styles.groupStart} ${styles.totalCell}`}
                  style={groupStartStyle}
                >
                  {tokenHasCached
                    ? formatTableTokens(totals.cachedTokens)
                    : NOT_AVAILABLE}
                </TableCell>
                <TableCell
                  className={`${styles.groupMiddle} ${styles.totalCell}`}
                >
                  {formatIUs(totals.cachedIUs)}
                </TableCell>
                <TableCell className={`${styles.groupEnd} ${styles.totalCell}`}>
                  {formatCost(totals.cachedIUs)}
                </TableCell>
                <TableCell
                  className={`${styles.groupStart} ${styles.totalCell}`}
                  style={groupStartStyle}
                >
                  {formatTableTokens(totals.inputTokens)}
                </TableCell>
                <TableCell
                  className={`${styles.groupMiddle} ${styles.totalCell}`}
                >
                  {formatIUs(totals.inputIUs)}
                </TableCell>
                <TableCell className={`${styles.groupEnd} ${styles.totalCell}`}>
                  {formatCost(totals.inputIUs)}
                </TableCell>
                <TableCell
                  className={`${styles.groupStart} ${styles.totalCell}`}
                  style={groupStartStyle}
                >
                  {formatTableTokens(totals.outputTokens)}
                </TableCell>
                <TableCell
                  className={`${styles.groupMiddle} ${styles.totalCell}`}
                >
                  {formatIUs(totals.outputIUs)}
                </TableCell>
                <TableCell className={`${styles.groupEnd} ${styles.totalCell}`}>
                  {formatCost(totals.outputIUs)}
                </TableCell>
                <TableCell
                  className={`${styles.groupStart} ${styles.totalCell}`}
                  style={groupStartStyle}
                >
                  {formatIUs(totals.totalIUs)}
                </TableCell>
                <TableCell
                  className={`${styles.lastGroupEnd} ${styles.totalCell}`}
                >
                  {formatCost(totals.totalIUs)}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </Box>
        <PaginationFooter
          count={rows.length}
          customOptions={PAGE_SIZE_OPTIONS}
          handlePageChange={setPage}
          handleSizeChange={(size) => {
            setPageSize(size);
            storage.aiCostTablePageSize.set(size);
            setPage(1);
          }}
          minPageSize={DEFAULT_PAGE_SIZE}
          page={currentPage}
          pageSize={pageSize}
          sx={{
            '& [data-qa-pagination-page-size] .MuiAutocomplete-root': {
              mr: '33px',
              width: 92,
            },
            '& [data-qa-pagination-page-size] .MuiInputBase-root': {
              fontSize: '0.775rem',
              height: 28,
            },
          }}
        />
      </Box>
    </CostCard>
  );
};
