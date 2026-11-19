import {
  getActiveDataFilteredByHiddenLegendRows,
  toggleHiddenLegendRow,
} from './utils';

import type { PieOrDonutChartData, PieOrDonutChartLegendData } from './types';

const slices: PieOrDonutChartData[] = [
  { color: 'red', name: 'Requests', value: 10 },
  { color: 'blue', name: 'Errors', value: 5 },
];

describe('toggleHiddenLegendRow', () => {
  const requests: PieOrDonutChartLegendData = { sliceName: 'Requests' };

  it('adds a row when it is not already hidden', () => {
    const hiddenRows: PieOrDonutChartLegendData[] = [];

    expect(toggleHiddenLegendRow(hiddenRows, requests)).toEqual([requests]);
    expect(hiddenRows).toEqual([]);
  });

  it('removes a hidden row and preserves the other rows', () => {
    const errors = { sliceName: 'Errors' };
    const hiddenRows = [requests, errors];

    expect(toggleHiddenLegendRow(hiddenRows, requests)).toEqual([errors]);
    expect(hiddenRows).toEqual([requests, errors]);
  });

  it('removes all matching entries when the input contains duplicates', () => {
    const duplicateRows = [requests, requests];

    expect(toggleHiddenLegendRow(duplicateRows, requests)).toEqual([]);
  });
});

describe('getActiveDataFilteredByHiddenLegendRows', () => {
  it('returns all slices when no legend rows are hidden', () => {
    expect(getActiveDataFilteredByHiddenLegendRows(slices, [])).toEqual(slices);
  });

  it('filters slices matching hidden legend row names', () => {
    expect(
      getActiveDataFilteredByHiddenLegendRows(slices, [
        { sliceName: 'Requests' },
      ])
    ).toEqual([slices[1]]);
  });

  it('returns no slices when all rows are hidden', () => {
    expect(
      getActiveDataFilteredByHiddenLegendRows(slices, [
        { sliceName: 'Requests' },
        { sliceName: 'Errors' },
      ])
    ).toEqual([]);
  });
});
