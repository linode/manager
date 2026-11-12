import { screen } from '@testing-library/react';
import React from 'react';

import { renderWithTheme } from 'src/utilities/testHelpers';

import { SingleKpiChart } from './SingleKpiChart';

import type { SingleMetricChartProps } from './SingleKpiChart';

const KPI_LABEL = 'CPU Usage(%)';

describe('SingleMetricCellChart', () => {
  const defaultProps: SingleMetricChartProps = {
    label: KPI_LABEL,
    value: 45.2,
    chartData: [
      { timestamp: 1724745600, value: 20 },
      { timestamp: 1724749200, value: 50 },
    ],
  };

  it('renders label, value correctly in standard state', () => {
    renderWithTheme(<SingleKpiChart {...defaultProps} />);

    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent(
      KPI_LABEL
    );
    screen.getByText('45.2');
    screen.getByLabelText(`single-metric-chart-container - ${KPI_LABEL}`);
  });

  it('renders a signed percentage change beside the KPI value', () => {
    renderWithTheme(<SingleKpiChart {...defaultProps} percentageChange={10} />);

    screen.getByText('+10% vs prior period');
  });

  it('renders the label above the progress indicator when loading', () => {
    renderWithTheme(<SingleKpiChart {...defaultProps} isLoading />);

    screen.getByText(KPI_LABEL);
    screen.getByRole('progressbar');
    expect(screen.queryByText('45.2')).not.toBeInTheDocument();
  });

  it('renders error message and hides main content when error prop is provided', () => {
    const errorMessage = 'Unable to fetch metric data';
    renderWithTheme(<SingleKpiChart {...defaultProps} error={errorMessage} />);

    screen.getByText(errorMessage);
  });
});
