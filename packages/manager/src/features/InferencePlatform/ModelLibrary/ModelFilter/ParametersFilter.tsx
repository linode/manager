import { Box, Typography } from '@linode/ui';
import React from 'react';

import { PARAMETERS_MIN_FLOOR } from '../modelLibraryUtils';
import { FilterSlider } from './FilterSlider';

import type { ModelFilterState } from '../modelLibrary.types';

// Static fallback ticks used before model data is available; also backs the
// exported PARAM_MIN/PARAM_MAX constants consumed elsewhere.
const PARAM_FALLBACK_VALUES = [1, 6, 25, 50, 75, 100, 1000];

export const PARAM_MIN = PARAM_FALLBACK_VALUES[0];
export const PARAM_MAX =
  PARAM_FALLBACK_VALUES[PARAM_FALLBACK_VALUES.length - 1];

/** Format a parameter tick (billions) as e.g. "128B" or "2.8T". */
const formatParamTick = (v: number): string =>
  v >= 1000 ? `${(v / 1000).toFixed(1).replace(/\.0$/, '')}T` : `${v}B`;

export function formatParamLabel(min: number, max: number): string {
  if (min === PARAM_MIN && max === PARAM_MAX) return 'All sizes';
  return `${formatParamTick(min)} – ${formatParamTick(max)}`;
}

interface ParametersFilterProps {
  maxParametersB: null | number;
  minParametersB: number;
  onFilterChange: (next: Partial<ModelFilterState>) => void;
  /** Log-spaced, data-driven tick values (ascending billions). */
  parameterValues?: number[];
}

export const ParametersFilter = ({
  maxParametersB,
  minParametersB,
  onFilterChange,
  parameterValues,
}: ParametersFilterProps) => {
  const values =
    parameterValues && parameterValues.length > 1
      ? parameterValues
      : PARAM_FALLBACK_VALUES;
  const idxMax = values.length - 1;
  const rangeMin = values[0];

  const marks = values.map((v, i) => ({
    label: formatParamTick(v),
    value: i,
  }));

  // Index of the tick whose value is closest to the given B value.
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
    minParametersB <= rangeMin ? 0 : nearestIndex(minParametersB),
    maxParametersB === null ? idxMax : nearestIndex(maxParametersB),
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
      maxParametersB: maxIdx === idxMax ? null : values[maxIdx],
      minParametersB: minIdx === 0 ? PARAMETERS_MIN_FLOOR : values[minIdx],
    });
  };

  return (
    <Box
      sx={{
        flex: '1 1 37.3%',
        minWidth: 0,
        paddingRight: 1,
      }}
    >
      <Typography
        sx={(theme) => ({
          display: 'block',
          fontSize: 14,
          fontFamily: theme.font.semibold,
          mb: 1.4,
          textTransform: 'none',
        })}
        variant="caption"
      >
        Parameters
      </Typography>

      <FilterSlider
        marks={marks}
        max={idxMax}
        min={0}
        onChange={handleSliderChange}
        pendoId={`Inference-model-library-parameter-range-${values[sliderIndices[0]]},${values[sliderIndices[1]]}`}
        scale={(idx) => values[Math.round(idx)] ?? values[idxMax]}
        type="parameters"
        value={sliderIndices}
      />
    </Box>
  );
};
