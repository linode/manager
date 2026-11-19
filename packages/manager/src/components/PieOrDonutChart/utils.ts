// Pure helpers for PieOrDonutChart, extracted so the component stays focused on rendering.
import type { PieOrDonutChartData, PieOrDonutChartLegendData } from './types';

/**
 * Returns the next hiddenLegendRows list with `target` toggled in/out (pure — no state access).
 */
export const toggleHiddenLegendRow = (
  hiddenLegendRows: PieOrDonutChartLegendData[],
  target: PieOrDonutChartLegendData
): PieOrDonutChartLegendData[] => {
  const visibleLegendRows: PieOrDonutChartLegendData[] = [];
  let isRowHidden = false;

  for (const legend of hiddenLegendRows) {
    if (legend.sliceName !== target.sliceName) {
      visibleLegendRows.push(legend);
    } else {
      isRowHidden = true;
    }
  }

  return isRowHidden ? visibleLegendRows : [...visibleLegendRows, target];
};

/**
 * Filters out slices hidden via legend clicks.
 */
export const getActiveDataFilteredByHiddenLegendRows = (
  data: PieOrDonutChartData[],
  hiddenLegendRows: PieOrDonutChartLegendData[]
): PieOrDonutChartData[] =>
  data.filter(
    (slice) =>
      !hiddenLegendRows.some(({ sliceName }) => sliceName === slice.name)
  );
