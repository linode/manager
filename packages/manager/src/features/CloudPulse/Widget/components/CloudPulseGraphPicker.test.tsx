import userEvent from '@testing-library/user-event';
import React from 'react';
import { vi } from 'vitest';

import { humanizeLargeData } from 'src/components/AreaChart/utils';
import { PieOrDonutChartTableLegend } from 'src/components/PieOrDonutChart/PieOrDonutChartTableLegend';
import { PieOrDonutChartTooltip } from 'src/components/PieOrDonutChart/PieOrDonutChartTooltip';
import { renderWithTheme } from 'src/utilities/testHelpers';

import { CloudPulseGraphPicker } from './CloudPulseGraphPicker';
import { CloudPulseNonTimedGraphPicker } from './CloudPulseNonTimedGraphPicker';

import type {
  CloudPulseGraphPickerProps,
  CloudPulseNonTimedGraphPickerProps,
} from './chartTypes';
import type { PieOrDonutChartProps } from 'src/components/PieOrDonutChart/types';

vi.mock('src/components/PieOrDonutChart/PieOrDonutChart', () => ({
  PieOrDonutChart: ({
    ariaLabel,
    data,
    innerRadius,
    legendRows,
    onHiddenLegendRowsChange,
    showLegend,
    valueFormatter,
  }: PieOrDonutChartProps) => (
    <div
      aria-label={ariaLabel}
      data-inner-radius={innerRadius}
      data-legend-row-count={legendRows.length}
      data-show-legend={showLegend}
      data-slice-count={data.length}
      role="img"
    >
      {data.map(({ color, name, value }) => (
        <button
          data-color={color}
          key={name}
          onClick={() => onHiddenLegendRowsChange?.([{ sliceName: name }])}
        >
          {name}: {valueFormatter?.(value) ?? value}
        </button>
      ))}
    </div>
  ),
}));

vi.mock('./CloudPulseBarChart', () => ({
  CloudPulseBarChart: (props: CloudPulseGraphPickerProps) => (
    <div
      aria-label="CloudPulse bar chart"
      data-variant={props.variant}
      data-widget-label={props.widgetLabel}
      data-zoom-reset-key={props.zoomResetKey}
      role="img"
    />
  ),
}));

vi.mock('./CloudPulseLineGraph', () => ({
  CloudPulseLineGraph: (props: CloudPulseGraphPickerProps) => (
    <div
      aria-label="CloudPulse line graph"
      data-variant={props.variant}
      data-widget-label={props.widgetLabel}
      data-zoom-reset-key={props.zoomResetKey}
      role="img"
    />
  ),
}));

const mockProps: CloudPulseGraphPickerProps = {
  areas: [
    {
      color: 'theme.color.green',
      dataKey: 'system_cpu_utilization_percent',
    },
  ],
  ariaLabel: 'CPU Utilization',
  data: [{ system_cpu_utilization_percent: 10, timestamp: 1672531200000 }],
  timezone: 'UTC',
  unit: '%',
  widgetLabel: 'CPU Utilization',
  xAxis: {
    tickFormat: 'HH:mm',
    tickGap: 50,
  },
  zoomResetKey: 'test-zoom',
};

const nonTimedProps: CloudPulseNonTimedGraphPickerProps = {
  ariaLabel: mockProps.ariaLabel,
  data: [
    { color: '#ff0000', name: 'metric1', value: 178 },
    { color: '#00ff00', name: 'metric2', value: 200 },
  ],
  legendRows: [
    { color: '#ff0000', last: 178, max: 178, name: 'metric1', avg: 178 },
    { color: '#00ff00', last: 200, max: 200, name: 'metric2', avg: 200 },
  ],
  unit: '%',
  variant: 'pie',
  widgetLabel: mockProps.widgetLabel,
};

describe('CloudPulseNonTimedGraphPicker', () => {
  it.each([
    { variant: 'donut', expected: 75 },
    { variant: 'donut', innerRadius: 190, expected: 190 },
    { variant: 'donut', innerRadius: 0, expected: 0 },
  ] as const)(
    'uses inner radius $expected for $variant with override $innerRadius',
    ({ variant, innerRadius, expected }) => {
      const { getByRole } = renderWithTheme(
        <CloudPulseNonTimedGraphPicker
          {...nonTimedProps}
          innerRadius={innerRadius}
          variant={variant}
        />
      );

      expect(getByRole('img')).toHaveAttribute(
        'data-inner-radius',
        String(expected)
      );
    }
  );

  it('passes the formatter to the pie without modifying numeric slice data', () => {
    const valueFormatter = vi.fn(humanizeLargeData);
    const { getByRole } = renderWithTheme(
      <CloudPulseNonTimedGraphPicker
        {...nonTimedProps}
        data={[{ color: '#ff0000', name: 'm1', value: 1200 }]}
        valueFormatter={valueFormatter}
      />
    );

    getByRole('button', { name: 'm1: 1.2K' });
    expect(valueFormatter).toHaveBeenCalledWith(1200);
  });

  it('renders a single pie using the supplied slice values and colors', () => {
    const { getByRole } = renderWithTheme(
      <CloudPulseNonTimedGraphPicker {...nonTimedProps} />
    );

    const pie = getByRole('img', { name: mockProps.ariaLabel });
    expect(pie).toHaveAttribute('data-slice-count', '2');
    expect(pie).toHaveAttribute('data-legend-row-count', '2');
    expect(getByRole('button', { name: 'metric1: 178' })).toHaveAttribute(
      'data-color',
      '#ff0000'
    );
    expect(getByRole('button', { name: 'metric2: 200' })).toHaveAttribute(
      'data-color',
      '#00ff00'
    );
  });

  it('reports hidden pie slices for PDF export and respects showLegend', async () => {
    const user = userEvent.setup();
    const onHiddenDataPlotChanges = vi.fn();
    const { getByRole } = renderWithTheme(
      <CloudPulseNonTimedGraphPicker
        {...nonTimedProps}
        onHiddenDataPlotChanges={onHiddenDataPlotChanges}
        showLegendAsTable={false}
        variant="pie"
      />
    );
    await user.click(getByRole('button', { name: 'metric1: 178' }));
    expect(onHiddenDataPlotChanges).toHaveBeenCalledWith(['metric1']);
  });

  it('does not render a pie while loading', () => {
    const { queryByRole } = renderWithTheme(
      <CloudPulseNonTimedGraphPicker {...nonTimedProps} loading />
    );

    expect(queryByRole('img')).not.toBeInTheDocument();
  });

  it('shows the metrics error instead of a pie', () => {
    const { getByText, queryByRole } = renderWithTheme(
      <CloudPulseNonTimedGraphPicker
        {...nonTimedProps}
        error="Unable to load metrics"
        variant="pie"
      />
    );

    getByText('Unable to load metrics');
    expect(queryByRole('img')).not.toBeInTheDocument();
  });
});

describe('pie slice value formatting', () => {
  it('reuses the AreaChart metrics table for pie legends', () => {
    const { getAllByRole, getByRole } = renderWithTheme(
      <PieOrDonutChartTableLegend
        legendRows={[
          { color: 'red', last: 10, max: 10, name: 'Requests', avg: 10 },
        ]}
      />
    );
    const table = getByRole('table', { name: 'Stats and metrics' });
    const [header, row] = getAllByRole('row');

    expect(table).toBeInTheDocument();
    expect(header).toHaveTextContent('MaxAvgLast');
    expect(row).toHaveAttribute('data-qa-metric-row');
  });

  it('renders a sortable data table and preserves legend click targets', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const data = [
      { color: 'gray', name: 'Others', value: 1 },
      { color: 'red', name: 'Alpha', value: 2 },
      { color: 'gray', name: 'OTHERS', value: 3 },
      { color: 'blue', name: 'Beta', value: 4 },
    ];
    const legendRows = data.map(({ color, name, value }) => ({
      color,
      last: value,
      max: value,
      name,
      avg: value,
    }));
    const { findByRole, getAllByTestId, getByText } = renderWithTheme(
      <PieOrDonutChartTableLegend legendRows={legendRows} onClick={onClick} />
    );

    expect(
      getAllByTestId('legend-title').map((item) => item.textContent?.trim())
    ).toEqual(['Beta', 'Alpha', 'Others', 'OTHERS']);
    await findByRole('table', { name: 'Stats and metrics' });
    getByText('Avg');
    getByText('Last');
    getByText('Max');
    await user.click(getByText('OTHERS'));
    expect(onClick).toHaveBeenCalledWith({
      sliceName: 'OTHERS',
    });
    expect(data[0].name).toBe('Others');
  });

  const slice = { color: '#ff0000', name: 'Requests', value: 1200 };

  it('uses the formatter for legend values, retaining raw values by default', () => {
    const legendRows = [
      {
        color: slice.color,
        last: slice.value,
        max: slice.value,
        name: slice.name,
        avg: slice.value,
      },
    ];
    const { getAllByText, getByText, rerender } = renderWithTheme(
      <PieOrDonutChartTableLegend
        legendRows={legendRows}
        valueFormatter={humanizeLargeData}
      />
    );

    getByText('Requests');
    expect(getAllByText('1.2K')).toHaveLength(3);
    rerender(<PieOrDonutChartTableLegend legendRows={legendRows} />);
    getByText('Requests');
    expect(getAllByText('1200')).toHaveLength(3);
  });

  it('humanizes tooltip values without changing the slice percentage', () => {
    const { getByLabelText } = renderWithTheme(
      <PieOrDonutChartTooltip
        active
        payload={[
          {
            graphicalItemId: 'requests',
            value: slice.value,
            payload: slice,
          },
        ]}
        total={2400}
        valueFormatter={humanizeLargeData}
      />
    );

    expect(getByLabelText('pie-tooltip')).toHaveTextContent('1.2K (50.0%)');
  });
});

describe('CloudPulseGraphPicker', () => {
  it.each(['area', 'line'] as const)(
    'renders CloudPulseLineGraph for the %s variant',
    (variant) => {
      const { getByRole, queryByRole } = renderWithTheme(
        <CloudPulseGraphPicker {...mockProps} variant={variant} />
      );
      const lineGraph = getByRole('img', { name: 'CloudPulse line graph' });

      expect(lineGraph).toHaveAttribute('data-variant', variant);
      expect(lineGraph).toHaveAttribute(
        'data-widget-label',
        mockProps.widgetLabel
      );
      expect(lineGraph).toHaveAttribute(
        'data-zoom-reset-key',
        mockProps.zoomResetKey
      );
      expect(
        queryByRole('img', { name: 'CloudPulse bar chart' })
      ).not.toBeInTheDocument();
    }
  );

  it.each(['bar', 'stacked-bar'] as const)(
    'renders CloudPulseBarChart for the %s variant',
    (variant) => {
      const { getByRole, queryByRole } = renderWithTheme(
        <CloudPulseGraphPicker {...mockProps} variant={variant} />
      );
      const barChart = getByRole('img', { name: 'CloudPulse bar chart' });

      expect(barChart).toHaveAttribute('data-variant', variant);
      expect(barChart).toHaveAttribute(
        'data-widget-label',
        mockProps.widgetLabel
      );
      expect(barChart).toHaveAttribute(
        'data-zoom-reset-key',
        mockProps.zoomResetKey
      );
      expect(
        queryByRole('img', { name: 'CloudPulse line graph' })
      ).not.toBeInTheDocument();
    }
  );

  it('renders nothing for an unsupported variant', () => {
    const { container } = renderWithTheme(
      <CloudPulseGraphPicker
        {...mockProps}
        variant={'unsupported' as CloudPulseGraphPickerProps['variant']}
      />
    );

    expect(container).toBeEmptyDOMElement();
  });
});
