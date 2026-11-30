import { useInferenceModelDetailQuery } from '@linode/queries';
import { useTheme } from '@linode/ui';
import { useNavigate } from '@tanstack/react-router';
import React from 'react';

import { useFlags } from 'src/hooks/useFlags';

import { InferenceLogo } from '../../InferenceLogo';
import {
  hasAnyPrice,
  mergeInferenceModel,
} from '../../ModelLibrary/modelLibraryUtils';
import { Paper } from '../Paper/Paper';
import { Typography } from '../Typography/Typography';
import { ModelPricingRow } from './ModelPricingRow';
import styles from './ModelRow.module.css';
import { ResponsiveUseCaseChips } from './ResponsiveUseCaseChips';

import type { Model, SortKey } from '../../ModelLibrary/modelLibrary.types';

interface ModelRowProps {
  model: Model;
  /** Use-case labels selected in the filter; shown in preference to others. */
  selectedUseCaseTags?: string[];
}

interface SortableLabelProps {
  ascKey: SortKey;
  className: string;
  defaultDirection: 'asc' | 'desc';
  descKey: SortKey;
  label: string;
  onSortChange: (key: SortKey) => void;
  sortKey: SortKey;
}

/** Header label that sorts its column; shows ↓↑ until active, then the current direction. */
const SortableLabel = ({
  ascKey,
  className,
  defaultDirection,
  descKey,
  label,
  onSortChange,
  sortKey,
}: SortableLabelProps) => {
  const isActive = sortKey === ascKey || sortKey === descKey;
  const arrow = !isActive ? '↓↑' : sortKey === descKey ? '↓' : '↑';

  const handleClick = () => {
    if (!isActive) {
      onSortChange(defaultDirection === 'asc' ? ascKey : descKey);
      return;
    }
    onSortChange(sortKey === ascKey ? descKey : ascKey);
  };

  return (
    <button
      aria-label={`Sort by ${label}`}
      className={`${styles.headerLabel} ${styles.headerSortButton} ${className}`}
      onClick={handleClick}
      type="button"
    >
      {label}
      <span aria-hidden="true" className={styles.headerSortArrow}>
        {arrow}
      </span>
    </button>
  );
};

interface ModelRowHeaderProps {
  modelCount: number;
  onSortChange: (key: SortKey) => void;
  sortKey: SortKey;
}

/** Header shown above the rows in Row view; lines up with the row columns. */
export const ModelRowHeader = ({
  modelCount,
  onSortChange,
  sortKey,
}: ModelRowHeaderProps) => (
  <div className={styles.headerRow} role="presentation">
    <SortableLabel
      ascKey="title_asc"
      className={styles.headerModelLabel}
      defaultDirection="asc"
      descKey="title_desc"
      label={`Model (${modelCount})`}
      onSortChange={onSortChange}
      sortKey={sortKey}
    />
    <SortableLabel
      ascKey="priceCached_asc"
      className={styles.headerCachedLabel}
      defaultDirection="asc"
      descKey="priceCached_desc"
      label="Cached (/M)"
      onSortChange={onSortChange}
      sortKey={sortKey}
    />
    <SortableLabel
      ascKey="priceInput_asc"
      className={styles.headerInputLabel}
      defaultDirection="asc"
      descKey="priceInput_desc"
      label="Input (/M)"
      onSortChange={onSortChange}
      sortKey={sortKey}
    />
    <SortableLabel
      ascKey="priceOutput_asc"
      className={styles.headerOutputLabel}
      defaultDirection="asc"
      descKey="priceOutput_desc"
      label="Output (/M)"
      onSortChange={onSortChange}
      sortKey={sortKey}
    />
    <SortableLabel
      ascKey="parameters_asc"
      className={styles.headerParamsLabel}
      defaultDirection="desc"
      descKey="parameters_desc"
      label="Params"
      onSortChange={onSortChange}
      sortKey={sortKey}
    />
    <SortableLabel
      ascKey="contextLength_asc"
      className={styles.headerContextLabel}
      defaultDirection="desc"
      descKey="contextLength_desc"
      label="Context"
      onSortChange={onSortChange}
      sortKey={sortKey}
    />
    <span className={`${styles.headerLabel} ${styles.headerTagsLabel}`}>
      Use cases
    </span>
    <SortableLabel
      ascKey="releaseDate_asc"
      className={styles.headerReleasedLabel}
      defaultDirection="desc"
      descKey="releaseDate_desc"
      label="Released"
      onSortChange={onSortChange}
      sortKey={sortKey}
    />
  </div>
);

// Date-only strings parse as UTC midnight; render in UTC so the day doesn't shift.
const formatReleased = (iso: string): string => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleDateString('en-US', {
        day: 'numeric',
        month: 'short',
        timeZone: 'UTC',
        year: 'numeric',
      });
};

export const ModelRow = ({ model, selectedUseCaseTags }: ModelRowProps) => {
  const cmTheme = useTheme();
  const navigate = useNavigate();
  const flags = useFlags();

  // Model Details is gated behind the 2026 beta features flag. When the flag
  // is off, the row is not clickable and no navigation happens.
  const isDetailsEnabled = Boolean(flags.inferencePlatform2026Beta);

  // The list endpoint (`GET /inference/models`) does not return `prices`, so
  // pricing is missing when backed by the real API (mocks return it on both
  // endpoints). When pricing is absent, fetch the per-model detail endpoint
  // (which does include `prices`) to fill it in. Gated on the beta flag,
  // since the detail endpoint is beta-only.
  const hasListPricing = hasAnyPrice(model);

  const { data: detailModel } = useInferenceModelDetailQuery(
    model.id,
    isDetailsEnabled && !hasListPricing && Boolean(model.id)
  );

  const mergedDetail = React.useMemo(
    () => (detailModel ? mergeInferenceModel(detailModel) : undefined),
    [detailModel]
  );

  // Prefer list pricing; fall back to detail-endpoint pricing when available.
  const priceInputPerMillion = hasListPricing
    ? model.priceInputPerMillion
    : mergedDetail?.priceInputPerMillion;
  const priceOutputPerMillion = hasListPricing
    ? model.priceOutputPerMillion
    : mergedDetail?.priceOutputPerMillion;
  const priceInputCachedPerMillion = hasListPricing
    ? model.priceInputCachedPerMillion
    : mergedDetail?.priceInputCachedPerMillion;

  const navigateToModelDetails = () => {
    if (!isDetailsEnabled) {
      return;
    }
    navigate({
      params: { modelId: model.id },
      to: '/inference-platform/model-library/$modelId',
    });
  };

  return (
    <Paper
      aria-disabled={!isDetailsEnabled || undefined}
      aria-label={`View details for ${model.title}`}
      className={
        isDetailsEnabled ? styles.row : `${styles.row} ${styles.rowDisabled}`
      }
      onClick={isDetailsEnabled ? navigateToModelDetails : undefined}
      onKeyDown={
        isDetailsEnabled
          ? (event: React.KeyboardEvent<HTMLDivElement>) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                navigateToModelDetails();
              }
            }
          : undefined
      }
      role={isDetailsEnabled ? 'button' : undefined}
      tabIndex={isDetailsEnabled ? 0 : -1}
    >
      {/* Single row: logo, title, pricing, params, context, use-case tags, release date */}
      {/* data-provider lets the CSS module size logos per model provider */}
      <div className={styles.logoContainer} data-provider={model.providerName}>
        <InferenceLogo
          alt={model.title}
          className={styles.logo}
          kind="model"
          value={model.modelLogo || model.providerLogo}
        />
      </div>

      {/* color and font stay inline — they come from the MUI theme */}
      <div className={styles.titleBox}>
        {/* <Typography
          className={styles.providerText}
          style={{
            color: cmTheme.palette.primary.dark,
            fontFamily: cmTheme.font.semibold,
          }}
        >
          {`${model.providerName} / `}
        </Typography> */}
        <Typography
          className={styles.modelTitle}
          style={{
            fontFamily: cmTheme.font.bold,
            fontWeight: 700,
          }}
        >
          {model.title}
        </Typography>
      </div>

      {/* Always rendered: a missing price shows as — in its own column. */}
      <ModelPricingRow
        priceInputCachedPerMillion={priceInputCachedPerMillion}
        priceInputPerMillion={priceInputPerMillion}
        priceOutputPerMillion={priceOutputPerMillion}
      />

      <div className={styles.params}>{`${model.parametersB} B`}</div>
      <div className={styles.context}>{`${model.contextLengthK} K`}</div>

      {/* Always rendered so it takes up the free space between context and release date */}
      <ResponsiveUseCaseChips
        selectedLabels={selectedUseCaseTags}
        tags={model.useCaseTags}
      />

      <div className={styles.released}>{formatReleased(model.releasedAt)}</div>
    </Paper>
  );
};
