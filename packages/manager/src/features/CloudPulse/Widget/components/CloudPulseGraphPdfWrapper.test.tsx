import { useMediaQuery } from '@mui/material';
import React from 'react';

import { renderWithTheme } from 'src/utilities/testHelpers';

import { CloudPulseGraphPdfWrapper } from './CloudPulseGraphPdfWrapper';
import { CloudPulseNonTimedGraphPdfWrapper } from './CloudPulseNonTimedGraphPdfWrapper';

import type { PieOrDonutChartProps } from 'src/components/PieOrDonutChart/types';

vi.mock('@mui/material', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@mui/material')>()),
  useMediaQuery: vi.fn(),
}));

vi.mock('src/components/PieOrDonutChart/PieOrDonutChart', () => ({
  PieOrDonutChart: ({
    height,
    innerRadius,
    outerRadius,
  }: PieOrDonutChartProps) => (
    <div
      aria-label="pdf-pie"
      data-inner-radius={innerRadius}
      data-outer-radius={outerRadius}
      style={{ height }}
    />
  ),
}));

// 1. Define a mock method prefixed with the word "mock" so Vitest allows hoisting
const mockSetDashboardPdfData = vi.fn();

// 2. Mock the context hook at the top level
vi.mock('../../Context/useCloudPulseContext', () => ({
  useCloudPulseContext: () => ({
    setDashboardPdfData: mockSetDashboardPdfData,
  }),
}));

// Mock requestAnimationFrame to run immediately
vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) =>
  callback(0)
);

const mockData = {
  areas: [
    {
      color: 'theme.color.green',
      dataKey: 'system_cpu_utilization_percent',
    },
  ],
  ariaLabel: 'CPU Utilization',
  data: [
    { system_cpu_utilization_percent: 10, timestamp: 1672531200000 },
    { system_cpu_utilization_percent: 20, timestamp: 1672617600000 },
    { system_cpu_utilization_percent: 30, timestamp: 1672704000000 },
  ],
  loading: false,
  timezone: 'UTC',
  unit: '%',
  xAxis: {
    tickFormat: 'HH:mm',
    tickGap: 50,
  },
};

const zoomResetKey = 'test-zoom';

describe('CloudPulseNonTimedGraphPdfWrapper', () => {
  it.each([
    {
      variant: 'pie',
      isSmallScreen: false,
      expectedInner: 0,
      expectedOuter: 200,
    },
    {
      variant: 'donut',
      isSmallScreen: false,
      expectedInner: 140,
      expectedOuter: 200,
    },
    {
      variant: 'donut',
      isSmallScreen: true,
      expectedInner: 90,
      expectedOuter: 130,
    },
    {
      variant: 'donut',
      isSmallScreen: false,
      innerRadius: 120,
      expectedInner: 120,
      expectedOuter: 200,
    },
    {
      variant: 'donut',
      isSmallScreen: false,
      innerRadius: 0,
      expectedInner: 0,
      expectedOuter: 200,
    },
  ] as const)(
    'renders $variant PDF radii with small screen $isSmallScreen and override $innerRadius',
    ({ variant, isSmallScreen, innerRadius, expectedInner, expectedOuter }) => {
      vi.mocked(useMediaQuery).mockReturnValue(isSmallScreen);
      const { getByLabelText } = renderWithTheme(
        <CloudPulseNonTimedGraphPdfWrapper
          ariaLabel="Usage"
          data={[{ color: 'red', name: 'Requests', value: 10 }]}
          filterString=""
          height={424}
          innerRadius={innerRadius}
          legendRows={[]}
          unit="Count"
          variant={variant}
          widgetLabel="Usage"
          widgetLabelWithUnit="Usage (Count)"
        />
      );

      expect(getByLabelText('pdf-pie')).toHaveStyle({ height: '500px' });
      expect(getByLabelText('pdf-pie')).toHaveAttribute(
        'data-outer-radius',
        String(expectedOuter)
      );
      expect(getByLabelText('pdf-pie')).toHaveAttribute(
        'data-inner-radius',
        String(expectedInner)
      );
      expect(mockSetDashboardPdfData).toHaveBeenLastCalledWith(
        expect.objectContaining({ chartType: variant })
      );
    }
  );

  it('exports slice totals and hidden legend rows without timed chart inputs', () => {
    renderWithTheme(
      <CloudPulseNonTimedGraphPdfWrapper
        ariaLabel="Usage"
        data={[
          { color: '#ff0000', name: 'm1', value: 178 },
          { color: '#00ff00', name: 'm2', value: 200 },
        ]}
        filterString="Group By: Model"
        hiddenLegendRows={['m2']}
        legendRows={[
          { color: '#ff0000', last: 178, max: 178, name: 'm1', avg: 178 },
          { color: '#00ff00', last: 200, max: 200, name: 'm2', avg: 200 },
        ]}
        loading
        unit="Count"
        variant="pie"
        widgetLabel="Usage"
        widgetLabelWithUnit="Usage (Count)"
      />
    );

    expect(mockSetDashboardPdfData).toHaveBeenLastCalledWith(
      expect.objectContaining({
        filterString: 'Group By: Model',
        hiddenLegendRows: ['m2'],
        legendRowData: [
          expect.objectContaining({
            data: expect.objectContaining({ total: 0 }),
            legendTitle: 'm1',
          }),
          expect.objectContaining({
            data: expect.objectContaining({ total: 0 }),
            legendTitle: 'm2',
          }),
        ],
        widgetLabel: 'Usage',
      })
    );
  });
});

describe('CloudPulseGraphPdfWrapper', () => {
  const widgetLabel = 'CPU Utilization';

  it('should render the chart and call the set dashboard pdf data with correct values', () => {
    const { getByTestId } = renderWithTheme(
      <CloudPulseGraphPdfWrapper
        {...mockData}
        data={mockData.data}
        filterString="some-filter-string"
        hiddenLegendRows={['system_cpu_utilization_percent']}
        legendRows={[
          {
            legendTitle: 'CPU Utilization (%)',
            legendColor: 'red',
            data: {
              average: 15,
              max: 20,
              last: 10,
              length: 30,
              total: 300,
            },
            format: (value: number) => `${value} %`,
          },
        ]}
        loading={true}
        widgetLabel={widgetLabel}
        widgetLabelWithUnit="CPU Utilization (%)"
        zoomRange={{ left: 1672531200000, right: 1672617600000 }}
        zoomResetKey={zoomResetKey}
      />
    );
    const graph = getByTestId('cloud-pulse-graph-pdf-wrapper');
    expect(graph).toBeInTheDocument();

    expect(mockSetDashboardPdfData).toHaveBeenCalledWith(
      expect.objectContaining({
        hiddenLegendRows: ['system_cpu_utilization_percent'],
        widgetLabelWithUnit: 'CPU Utilization (%)',
        loading: true,
      })
    );
  });
  it('should handle false/undefined loading states and default to empty hiddenLegendRows array', () => {
    const { getByTestId } = renderWithTheme(
      <CloudPulseGraphPdfWrapper
        {...mockData}
        filterString="default-filter-string"
        // Intentionally leaving out hiddenLegendRows and loading to test fallback logic
        widgetLabel={widgetLabel}
        widgetLabelWithUnit="CPU Utilization (%)"
        zoomResetKey={zoomResetKey}
      />
    );

    const graph = getByTestId('cloud-pulse-graph-pdf-wrapper');
    expect(graph).toBeInTheDocument();

    expect(mockSetDashboardPdfData).toHaveBeenCalledWith(
      expect.objectContaining({
        filterString: 'default-filter-string',
        widgetLabel: 'CPU Utilization',
        loading: false, // Verifies fallback mapping works (loading ?? false)
        hiddenLegendRows: [], // Verifies fallback mapping works (hiddenLegendRows ?? [])
      })
    );
  });
});
