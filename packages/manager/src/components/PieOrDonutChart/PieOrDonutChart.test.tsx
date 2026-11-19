import userEvent from '@testing-library/user-event';
import React from 'react';
import { vi } from 'vitest';

import { renderWithTheme } from 'src/utilities/testHelpers';

import { PieOrDonutChart } from './PieOrDonutChart';
import { PieOrDonutChartTooltip } from './PieOrDonutChartTooltip';

const INNER_RADIUS = 'data-inner-radius';
const OUTER_RADIUS = 'data-outer-radius';
vi.mock('recharts', () => {
  const mockCell = () => null;

  const mockPie = ({
    innerRadius,
    outerRadius,
  }: {
    innerRadius: number;
    outerRadius: number;
  }) => (
    <div
      aria-label="pie"
      data-inner-radius={innerRadius}
      data-outer-radius={outerRadius}
    />
  );

  const mockPieChart = ({ children }: React.PropsWithChildren) => (
    <div aria-label="pie-chart">{children}</div>
  );

  const mockResponsiveContainer = ({ children }: React.PropsWithChildren) => (
    <div>{children}</div>
  );

  const mockTooltip = () => null;

  return {
    Cell: mockCell,
    Pie: mockPie,
    PieChart: mockPieChart,
    ResponsiveContainer: mockResponsiveContainer,
    Tooltip: mockTooltip,
  };
});

const data = [{ color: 'red', name: 'Requests', value: 10 }];
const legendRows = [
  { color: 'red', last: 10, max: 10, name: 'Requests', avg: 10 },
];

describe('PieOrDonutChart', () => {
  it('renders the tooltip value and percentage', () => {
    const { getByText } = renderWithTheme(
      <PieOrDonutChartTooltip
        active
        payload={[
          {
            graphicalItemId: 'requests',
            payload: { color: 'red', name: 'Requests' },
            value: 1200,
          },
        ]}
        total={2400}
      />
    );

    expect(getByText('Requests')).toBeVisible();
    expect(getByText('1,200')).toBeVisible();
    expect(getByText('(50.0%)')).toBeVisible();
  });

  it('defaults to a donut radius', () => {
    const { getByLabelText } = renderWithTheme(
      <PieOrDonutChart data={data} legendRows={legendRows} showLegend={false} />
    );

    const element = getByLabelText('pie');

    expect(element).toHaveAttribute(INNER_RADIUS, '50');
    expect(element).toHaveAttribute(OUTER_RADIUS, '110');
  });

  it('supports a larger outer radius for PDF export', () => {
    const { getByLabelText } = renderWithTheme(
      <PieOrDonutChart
        data={data}
        legendRows={legendRows}
        outerRadius={150}
        showLegend={false}
      />
    );

    const element = getByLabelText('pie');
    expect(element).toHaveAttribute(OUTER_RADIUS, '150');
    expect(element).toHaveAttribute(INNER_RADIUS, '50'); // default inner radius for donut
  });

  it('renders a pie when the inner radius is zero', () => {
    const { getByLabelText } = renderWithTheme(
      <PieOrDonutChart
        data={data}
        innerRadius={0}
        legendRows={legendRows}
        showLegend={false}
      />
    );

    expect(getByLabelText('pie')).toHaveAttribute(INNER_RADIUS, '0');
  });

  it('renders the inline legend by default, separately from the pie chart', () => {
    const { getByLabelText, getByText, queryByLabelText } = renderWithTheme(
      <PieOrDonutChart data={data} legendRows={legendRows} />
    );

    const legendItem = getByText(/Requests/);

    expect(getByLabelText('pie')).not.toContainElement(legendItem);
    expect(queryByLabelText('Stats and metrics')).toBeNull();
  });

  it('reuses the metrics table for the table legend', async () => {
    const onHiddenLegendRowsChange = vi.fn();
    const { getAllByText, getByRole, queryByLabelText } = renderWithTheme(
      <PieOrDonutChart
        data={data}
        legendRows={legendRows}
        onHiddenLegendRowsChange={onHiddenLegendRowsChange}
        showLegendAsTable
        unit="requests"
        valueFormatter={(value) => value.toFixed(1)}
      />
    );
    const table = queryByLabelText('Stats and metrics');

    expect(table).toBeInTheDocument();
    expect(queryByLabelText('pie')).not.toContainElement(table);
    expect(getAllByText('10.0 requests')).toHaveLength(3);

    await userEvent.setup().click(getByRole('button', { name: 'Requests' }));
    expect(onHiddenLegendRowsChange).toHaveBeenLastCalledWith([
      { sliceName: 'Requests' },
    ]);
  });
});
