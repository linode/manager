import { Box, Typography } from '@linode/ui';
import React from 'react';

import { CONTEXT_LENGTH_MIN_FLOOR } from '../modelLibraryUtils';
import { FilterSlider } from './FilterSlider';

import type { ModelFilterState } from '../modelLibrary.types';

// Static fallback ticks used before model data is available; also backs the
// exported CTX_MIN/CTX_MAX constants consumed elsewhere.
const CTX_FALLBACK_VALUES = [8, 32, 128, 200, 256];

export const CTX_MIN = CTX_FALLBACK_VALUES[0];
export const CTX_MAX = CTX_FALLBACK_VALUES[CTX_FALLBACK_VALUES.length - 1];

/** Format a context tick (K tokens) as e.g. "128K" or "1.5M". */
const formatContextTick = (v: number): string =>
  v >= 1000 ? `${(v / 1000).toFixed(1).replace(/\.0$/, '')}M` : `${v}K`;

export function formatContextLabel(min: number, max: number): string {
  if (min === CTX_MIN && max === CTX_MAX) return 'All sizes';
  return `${formatContextTick(min)} – ${formatContextTick(max)}`;
}

interface MaxContextFilterProps {
  /** Log-spaced, data-driven tick values (ascending K tokens). */
  contextValues?: number[];
  maxContextLengthK: null | number;
  minContextLengthK: number;
  onFilterChange: (next: Partial<ModelFilterState>) => void;
  sliderWidthRef: React.RefObject<HTMLDivElement | null>;
}

export const MaxContextFilter = ({
  contextValues,
  maxContextLengthK,
  minContextLengthK,
  onFilterChange,
  sliderWidthRef,
}: MaxContextFilterProps) => {
  const values =
    contextValues && contextValues.length > 1
      ? contextValues
      : CTX_FALLBACK_VALUES;
  const idxMax = values.length - 1;
  const rangeMin = values[0];

  const marks = values.map((v, i) => ({
    label: formatContextTick(v),
    value: i,
  }));

  // Index of the tick whose value is closest to the given K value.
  const nearestIndex = (val: number): number => {
    let best = 0;
    let bestDiff = Infinity;
    values.forEach((v, i) => {
      const diff = Math.abs(v - val);
      if (diff < bestDiff) {
        bestDiff = diff;
        best = i;
      }
    });
    return best;
  };

  const sliderIndices: [number, number] = [
    minContextLengthK <= rangeMin ? 0 : nearestIndex(minContextLengthK),
    maxContextLengthK === null ? idxMax : nearestIndex(maxContextLengthK),
  ];

  const handleSliderChange = (
    _: Event,
    value: number | number[],
    activeThumb: number
  ) => {
    const MIN_DISTANCE = 1;
    let [minIdx, maxIdx] = value as [number, number];

    if (activeThumb === 0) {
      minIdx = Math.min(minIdx, maxIdx - MIN_DISTANCE);
    } else {
      maxIdx = Math.max(maxIdx, minIdx + MIN_DISTANCE);
    }

    onFilterChange({
      maxContextLengthK: maxIdx === idxMax ? null : values[maxIdx],
      minContextLengthK:
        minIdx === 0 ? CONTEXT_LENGTH_MIN_FLOOR : values[minIdx],
    });
  };

  return (
    <Box
      ref={sliderWidthRef}
      sx={{
        flex: '1 1 37.3%',
        minWidth: 0,
        paddingLeft: 1,
        paddingRight: '18px',
      }}
    >
      <Typography
        sx={{
          display: 'block',
          fontSize: 14,
          fontWeight: 700,
          mb: 1.4,
          textTransform: 'none',
        }}
        variant="caption"
      >
        Max Context
      </Typography>

      <FilterSlider
        marks={marks}
        max={idxMax}
        min={0}
        onChange={handleSliderChange}
        pendoId={`inference-model-library-context-range-${values[sliderIndices[0]]},${values[sliderIndices[1]]}`}
        scale={(idx) => values[Math.round(idx)] ?? values[idxMax]}
        type="context"
        value={sliderIndices}
      />
    </Box>
  );
};
