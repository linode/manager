import { Button } from '@akamai/cds-components/react/Button';
import { Close } from '@akamai/cds-icons/react';
import { Box, Divider, Stack } from '@linode/ui';
import React from 'react';

import FilterOutline from 'src/assets/icons/filter.svg';

import { ModelFeatureChip as ActiveFilterChip } from '../../components/ModelFeatureChip';
import { CTX_MAX, CTX_MIN, formatContextLabel } from './MaxContextFilter';
import { formatParamLabel, PARAM_MAX, PARAM_MIN } from './ParametersFilter';

import type { ModelFilterState } from '../modelLibrary.types';

interface ActiveFiltersProps {
  contextValues: number[];
  dividerXPadding?: number;
  inputModes: string[];
  isServerless: boolean;
  languages: string[];
  maxContextLengthK: null | number;
  maxParametersB: null | number;
  minContextLengthK: number;
  minParametersB: number;
  onFilterChange: (next: Partial<ModelFilterState>) => void;
  outputModes: string[];
  parameterValues: number[];
  providerLabel: null | string;
  searchQuery: string;
  useCaseTags: string[];
}

export const ActiveFilters = ({
  contextValues,
  dividerXPadding = 1.5,
  inputModes,
  isServerless,
  languages,
  maxContextLengthK,
  maxParametersB,
  minContextLengthK,
  minParametersB,
  onFilterChange,
  outputModes,
  parameterValues,
  providerLabel,
  searchQuery,
  useCaseTags,
}: ActiveFiltersProps) => {
  // Data-driven slider bounds (fall back to the static constants when empty).
  const paramMin = parameterValues[0] ?? PARAM_MIN;
  const paramMax = parameterValues[parameterValues.length - 1] ?? PARAM_MAX;
  const ctxMin = contextValues[0] ?? CTX_MIN;
  const ctxMax = contextValues[contextValues.length - 1] ?? CTX_MAX;

  const hasActiveFilters =
    isServerless ||
    !!providerLabel ||
    languages.length > 0 ||
    useCaseTags.length > 0 ||
    inputModes.length > 0 ||
    outputModes.length > 0 ||
    minParametersB > paramMin ||
    maxParametersB !== null ||
    minContextLengthK > ctxMin ||
    maxContextLengthK !== null ||
    !!searchQuery;

  const [isFlashing, setIsFlashing] = React.useState(false);
  const prevHasActiveFilters = React.useRef(false);

  React.useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (!prevHasActiveFilters.current && hasActiveFilters) {
      setIsFlashing(true);
      timer = setTimeout(() => setIsFlashing(false), 700);
    }
    prevHasActiveFilters.current = hasActiveFilters;
    return () => clearTimeout(timer);
  }, [hasActiveFilters]);

  return (
    <Box>
      <Divider
        sx={{ mx: dividerXPadding, paddingTop: 0.3, paddingBottom: 1 }}
      />

      <Stack
        alignItems="center"
        direction="row"
        flexWrap="wrap"
        gap={1}
        sx={{ mt: 2 }}
      >
        <Box
          sx={{
            alignItems: 'center',
            display: 'flex',
            flexShrink: 0,
            gap: 1.5,
          }}
        >
          <Box
            component={FilterOutline}
            height={26}
            sx={(theme) => ({
              animation: isFlashing ? 'filterIconFlash 0.7s ease-out' : 'none',
              color: theme.palette.text.secondary,
              flexShrink: 0,
              opacity: hasActiveFilters ? 1 : 0.4,
              transition: 'opacity 0.2s ease',
              '@keyframes filterIconFlash': {
                '0%': { color: theme.palette.text.secondary },
                '50%': { color: theme.palette.common.white },
                '100%': { color: theme.palette.text.secondary },
              },
            })}
            width={16}
          />
          <Button
            aria-label="Clear all filters"
            disabled={!hasActiveFilters}
            onClick={() =>
              onFilterChange({
                inputModes: [],
                isServerless: false,
                languages: [],
                maxContextLengthK: null,
                maxParametersB: null,
                minContextLengthK: CTX_MIN,
                minParametersB: PARAM_MIN,
                outputModes: [],
                providerLabel: null,
                searchQuery: '',
                useCaseTags: [],
              })
            }
            size="small"
            variant="icon"
          >
            <Close height={14} width={14} />
          </Button>
        </Box>

        <Divider flexItem orientation="vertical" sx={{ mx: 0.5 }} />
        {searchQuery && (
          <ActiveFilterChip
            label={`Search: ${searchQuery}`}
            onDelete={() => onFilterChange({ searchQuery: '' })}
            type="search"
          />
        )}

        {minParametersB > paramMin || maxParametersB !== null ? (
          <ActiveFilterChip
            label={`Parameters: ${formatParamLabel(
              Math.max(minParametersB, paramMin),
              maxParametersB ?? paramMax
            )}`}
            onDelete={() =>
              onFilterChange({
                maxParametersB: null,
                minParametersB: PARAM_MIN,
              })
            }
            type="parameters"
          />
        ) : null}

        {minContextLengthK > ctxMin || maxContextLengthK !== null ? (
          <ActiveFilterChip
            label={`Max Context: ${formatContextLabel(
              Math.max(minContextLengthK, ctxMin),
              maxContextLengthK ?? ctxMax
            )}`}
            onDelete={() =>
              onFilterChange({
                maxContextLengthK: null,
                minContextLengthK: CTX_MIN,
              })
            }
            type="maxContext"
          />
        ) : null}

        {isServerless && (
          <ActiveFilterChip
            label="is: Serverless"
            onDelete={() => onFilterChange({ isServerless: false })}
            type="serverless"
          />
        )}

        {providerLabel && (
          <ActiveFilterChip
            label={`Provider: ${providerLabel}`}
            onDelete={() => onFilterChange({ providerLabel: null })}
            type="provider"
          />
        )}

        {languages.map((lang) => (
          <ActiveFilterChip
            key={lang}
            label={`Language: ${lang}`}
            onDelete={() =>
              onFilterChange({ languages: languages.filter((l) => l !== lang) })
            }
            type="language"
          />
        ))}

        {inputModes.map((mode) => (
          <ActiveFilterChip
            key={mode}
            label={mode}
            onDelete={() =>
              onFilterChange({
                inputModes: inputModes.filter((m) => m !== mode),
              })
            }
            type="inputModes"
          />
        ))}

        {outputModes.map((mode) => (
          <ActiveFilterChip
            key={mode}
            label={mode}
            onDelete={() =>
              onFilterChange({
                outputModes: outputModes.filter((m) => m !== mode),
              })
            }
            type="outputModes"
          />
        ))}

        {useCaseTags.map((tag) => (
          <ActiveFilterChip
            key={tag}
            label={tag}
            onDelete={() =>
              onFilterChange({
                useCaseTags: useCaseTags.filter((t) => t !== tag),
              })
            }
            type="useCaseTags"
          />
        ))}
      </Stack>
    </Box>
  );
};
