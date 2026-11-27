import { Select } from '@akamai/cds-components/react';
import { Icon } from '@akamai/cds-components/react/Icon';
import { useInferenceModelDetailQuery } from '@linode/queries';
import { CircleProgress, useTheme } from '@linode/ui';
import React from 'react';

import { Link } from 'src/components/Link';
import { renderModelSelectItem } from 'src/features/InferencePlatform/components/renderModelSelectItem';
import { INFERENCE_BILLING_DOCS_URL } from 'src/features/InferencePlatform/constants';
import { useInferencePlatform } from 'src/features/InferencePlatform/InferencePlatformContext';
import { mergeInferenceModel } from 'src/features/InferencePlatform/ModelLibrary/modelLibraryUtils';

import styles from './IUExampleDialog.module.css';

import type { SelectElement } from '@akamai/cds-components';
import type { Model } from 'src/features/InferencePlatform/ModelLibrary/modelLibrary.types';

interface ModelOption {
  label: string;
  logo?: string;
  value: string;
}

const DEFAULT_MODEL_ID = 'kimi-k3';
const DOLLARS_PER_IU = 0.01;
const NOT_AVAILABLE = '--';

type CategoryKey = 'cached' | 'input' | 'output';

const CATEGORIES = [
  {
    getPrice: (model: Model) => model.priceInputCachedPerMillion,
    key: 'cached' as CategoryKey,
    label: 'Cached',
  },
  {
    getPrice: (model: Model) => model.priceInputPerMillion,
    key: 'input' as CategoryKey,
    label: 'Input',
  },
  {
    getPrice: (model: Model) => model.priceOutputPerMillion,
    key: 'output' as CategoryKey,
    label: 'Output',
  },
] as const;

const DEFAULT_TOKENS: Record<CategoryKey, number> = {
  cached: 800_000_000,
  input: 150_000_000,
  output: 50_000_000,
};

const integerFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 0,
});
const currencyFormatter = new Intl.NumberFormat('en-US', {
  currency: 'USD',
  style: 'currency',
});

const formatCents = (dollarsPerMillion: number) =>
  `${Number((dollarsPerMillion * 100).toFixed(2))}c`;

// Select width beyond its text: 16px logo, 8px gap, and the select's padding and arrow.
const SELECT_CHROME_WIDTH = 80;
// The model name is 15% wider than the longest label's text.
const SELECT_TEXT_SCALE = 1.15;

interface IUExampleDialogProps {
  onClose: () => void;
  open: boolean;
}

export const IUExampleDialog = ({ onClose, open }: IUExampleDialogProps) => {
  const { isModelsLoading, models } = useInferencePlatform();
  const theme = useTheme();
  const [selectedId, setSelectedId] = React.useState<string>();
  const [tokens, setTokens] =
    React.useState<Record<CategoryKey, number>>(DEFAULT_TOKENS);
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const titleId = React.useId();

  // The native modal dialog provides the backdrop, focus trapping and Escape handling.
  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    if (open && !dialog.open) {
      dialog.showModal?.();
    } else if (!open && dialog.open) {
      dialog.close?.();
    }
  }, [open]);

  const modelOptions = React.useMemo<ModelOption[]>(
    () =>
      models.map((model) => {
        const merged = mergeInferenceModel(model);
        return {
          label: merged.title || model.label || model.id,
          logo: merged.modelLogo || merged.providerLogo,
          value: model.id,
        };
      }),
    [models]
  );
  const selectedModel =
    models.find((model) => model.id === selectedId) ??
    models.find((model) => model.id === DEFAULT_MODEL_ID) ??
    models[0];

  const selectWrapperRef = React.useRef<HTMLDivElement>(null);
  const [selectWidth, setSelectWidth] = React.useState<number>();
  // Measured with the same bold, 2px-larger font the select items render in.
  React.useLayoutEffect(() => {
    const wrapper = selectWrapperRef.current;
    const context = wrapper
      ? document.createElement('canvas').getContext('2d')
      : null;
    if (!wrapper || !context) {
      return;
    }
    const { fontFamily, fontSize } = getComputedStyle(wrapper);
    context.font = `700 ${parseFloat(fontSize)}px ${fontFamily}`;
    const widest = Math.max(
      0,
      ...modelOptions.map((option) => context.measureText(option.label).width)
    );
    setSelectWidth(Math.ceil(widest * SELECT_TEXT_SCALE) + SELECT_CHROME_WIDTH);
  }, [modelOptions, open, selectedModel?.id]);

  // The models list endpoint doesn't return prices on the real API; the per-model details endpoint does.
  const { data: detailModel, isLoading: isDetailLoading } =
    useInferenceModelDetailQuery(
      selectedModel?.id ?? '',
      open && Boolean(selectedModel)
    );
  const example = React.useMemo(() => {
    const apiModel = detailModel ?? selectedModel;
    return apiModel ? mergeInferenceModel(apiModel) : undefined;
  }, [detailModel, selectedModel]);

  const hasPrices =
    example?.priceInputPerMillion !== undefined &&
    example?.priceOutputPerMillion !== undefined;
  // One entry per category; prices (and so IUs) are undefined until available.
  const rows = CATEGORIES.map(({ getPrice, key, label }) => {
    const price = example && hasPrices ? getPrice(example) : undefined;
    const ius =
      price === undefined ? undefined : (tokens[key] * price * 100) / 1_000_000;
    return { ius, key, label, price };
  });
  const totalIUs = rows.reduce((sum, row) => sum + (row.ius ?? 0), 0);

  const handleTokensChange =
    (key: CategoryKey) => (event: React.ChangeEvent<HTMLInputElement>) => {
      const digits = event.target.value.replace(/\D/g, '');
      setTokens((prev) => ({ ...prev, [key]: digits ? Number(digits) : 0 }));
    };

  const renderCalculator = () => {
    if (isDetailLoading) {
      return (
        <div className={styles.loading}>
          <CircleProgress size="md" />
        </div>
      );
    }
    if (!example || !hasPrices) {
      return <p>List prices aren&apos;t available for this model.</p>;
    }
    return (
      <>
        <div className={styles.body}>
          <div className={styles.rows}>
            {rows.map(({ ius, key, label, price }) => (
              <div key={label}>
                <span className={styles.fieldLabel}>{label} tokens</span>
                <div className={styles.tokenRow}>
                  <input
                    aria-label={`${label} tokens`}
                    className={styles.tokenInput}
                    inputMode="numeric"
                    onChange={handleTokensChange(key)}
                    value={integerFormatter.format(tokens[key])}
                  />
                  <span className={styles.calc}>
                    {price === undefined || ius === undefined
                      ? `${label} rate not available`
                      : `${label.toLowerCase()} x ${formatCents(price)} / 1M = ${integerFormatter.format(ius)} IUs`}
                  </span>
                  <span className={styles.rowCost}>
                    {ius === undefined
                      ? NOT_AVAILABLE
                      : currencyFormatter.format(ius * DOLLARS_PER_IU)}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className={styles.totalCard}>
            <div className={styles.totalLabel}>Total cost</div>
            <div className={styles.totalValue}>
              {currencyFormatter.format(totalIUs * DOLLARS_PER_IU)}
            </div>
            <div className={styles.totalIUs}>
              {integerFormatter.format(totalIUs)} IUs
            </div>
          </div>
        </div>

        <p className={styles.footnote}>
          * All prices shown here are for illustrative purposes only and are
          based on list prices.
        </p>
      </>
    );
  };

  const renderContent = () => {
    if (!selectedModel) {
      return isModelsLoading ? (
        <div className={styles.loading}>
          <CircleProgress size="md" />
        </div>
      ) : (
        <p>No models are available yet.</p>
      );
    }
    return (
      <>
        <p className={styles.intro}>
          Here you can explore how Tokens convert into Inference Units and in
          turn Dollars. You can read about this in more depth in{' '}
          <Link external hideIcon to={INFERENCE_BILLING_DOCS_URL}>
            this doc
          </Link>
          .
        </p>

        <div className={styles.topRow}>
          <div className={styles.modelColumn}>
            <span className={styles.fieldLabel}>Example model</span>
            <div
              className={styles.modelSelect}
              ref={selectWrapperRef}
              style={selectWidth ? { width: selectWidth } : undefined}
            >
              <Select<ModelOption>
                items={modelOptions}
                itemTemplateFn={(item) =>
                  renderModelSelectItem(item, {
                    bold: item.value === selectedModel.id,
                    theme,
                  })
                }
                onChange={(event: Event) => {
                  const { selected } =
                    event.target as SelectElement<ModelOption>;
                  if (selected) {
                    setSelectedId(selected.value);
                  }
                }}
                selected={
                  modelOptions.find(
                    (option) => option.value === selectedModel.id
                  ) ?? null
                }
                selectedItemTemplateFn={(item) =>
                  renderModelSelectItem(item, { bold: true, theme })
                }
                valueFn={(item: ModelOption) => item.value}
              />
            </div>
          </div>

          <div className={styles.pricesColumn}>
            <span className={styles.fieldLabel}>List price per 1M tokens</span>
            <div className={styles.priceChips}>
              {rows.map(({ label, price }) => (
                <div className={styles.priceChip} key={label}>
                  <span className={styles.priceChipLabel}>{label}</span>
                  <span className={styles.priceChipValue}>
                    {price === undefined
                      ? NOT_AVAILABLE
                      : currencyFormatter.format(price)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className={styles.formulaBox}>
          <p className={styles.formulaLead}>1 Inference Unit (IU) = $0.01</p>
          <p>IUs = tokens × model rate (¢ per 1M tokens) ÷ 1,000,000</p>
        </div>

        {renderCalculator()}
      </>
    );
  };

  return (
    <dialog
      aria-labelledby={titleId}
      className={styles.dialog}
      onClose={onClose}
      ref={dialogRef}
    >
      <div className={styles.header}>
        <h2 className={styles.title} id={titleId}>
          IU example calculation
        </h2>
        <button
          aria-label="Close"
          className={styles.closeButton}
          onClick={onClose}
          type="button"
        >
          <Icon icon="close" size="m" />
        </button>
      </div>
      <div className={styles.content}>{open && renderContent()}</div>
    </dialog>
  );
};
