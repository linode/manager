import React from 'react';

import { widgetFactory } from 'src/factories';
import { renderWithTheme } from 'src/utilities/testHelpers';

import { CloudPulsePdfWrapperRenderer } from './CloudPulsePdfWrapperRenderer';

import type { CloudPulseGraphPdfProps } from './components/CloudPulseGraphPdfWrapper';
import type { CloudPulseNonTimedGraphPdfProps } from './components/CloudPulseNonTimedGraphPdfWrapper';

const widget = widgetFactory.build();

vi.mock('./components/CloudPulseGraphPdfWrapper', () => ({
  CloudPulseGraphPdfWrapper: (props: CloudPulseGraphPdfProps) => (
    <div
      aria-label="timed-pdf"
      data-unit={props.unit}
      data-variant={props.variant}
      data-zoom-left={props.zoomRange?.left}
    />
  ),
}));

vi.mock('./components/CloudPulseNonTimedGraphPdfWrapper', () => ({
  CloudPulseNonTimedGraphPdfWrapper: (
    props: CloudPulseNonTimedGraphPdfProps
  ) => (
    <div
      aria-label="non-timed-pdf"
      data-unit={props.unit}
      data-value={props.data[0]?.value}
      data-variant={props.variant}
    />
  ),
}));

describe('CloudPulsePdfWrapperRenderer', () => {
  const commonProps = {
    filterString: '',
    hiddenLegendRows: [],
    loading: false,
    timezone: 'UTC',
    widgetUnit: 'bytesps',
    xAxis: { tickFormat: 'HH:mm', tickGap: 60 },
    zoomRange: { left: 10, right: 20 },
  };

  it('renders the timed PDF wrapper with the zoom range', () => {
    const { getByLabelText, queryByLabelText } = renderWithTheme(
      <CloudPulsePdfWrapperRenderer
        {...commonProps}
        chartData={{
          areas: [],
          data: [],
          isTimed: true,
          legendRows: [],
          unit: 'MB',
        }}
        widget={{ ...widget, chart_type: 'line', label: 'Usage' }}
      />
    );

    const pdf = getByLabelText('timed-pdf');
    expect(pdf).toHaveAttribute('data-unit', 'MB/s');
    expect(pdf).toHaveAttribute('data-variant', 'line');
    expect(pdf).toHaveAttribute('data-zoom-left', '10');
    expect(queryByLabelText('non-timed-pdf')).not.toBeInTheDocument();
  });

  it('renders the non-timed PDF wrapper with its slices and variant', () => {
    const { getByLabelText, queryByLabelText } = renderWithTheme(
      <CloudPulsePdfWrapperRenderer
        {...commonProps}
        chartData={{
          data: [{ color: 'red', name: 'Requests', value: 42 }],
          isTimed: false,
          legendRows: [],
          unit: 'Count',
        }}
        widget={{ ...widget, chart_type: 'pie', label: 'Usage' }}
        widgetUnit="Count"
      />
    );

    const pdf = getByLabelText('non-timed-pdf');
    expect(pdf).toHaveAttribute('data-unit', 'Count');
    expect(pdf).toHaveAttribute('data-variant', 'pie');
    expect(pdf).toHaveAttribute('data-value', '42');
    expect(queryByLabelText('timed-pdf')).not.toBeInTheDocument();
  });
});
