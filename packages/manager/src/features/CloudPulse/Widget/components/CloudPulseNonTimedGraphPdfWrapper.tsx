import { Box } from '@linode/ui';
import { useMediaQuery } from '@mui/material';
import { ThemeProvider, useTheme } from '@mui/material/styles';
import * as React from 'react';

import { themes } from 'src/utilities/theme';

import { useCloudPulseContext } from '../../Context/useCloudPulseContext';
import { svgToDataURL } from '../../Dashboard/pdf/utils/imageUtils';
import { CloudPulseNonTimedGraphPicker } from './CloudPulseNonTimedGraphPicker';

import type { CloudPulseNonTimedGraphPickerProps } from './chartTypes';
import type { CloudPulseGraphPdfProps } from './CloudPulseGraphPdfWrapper';
import type { MetricsDisplayRow } from 'src/components/LineGraph/MetricsDisplay';

export interface CloudPulseNonTimedGraphPdfProps
  extends CloudPulseNonTimedGraphPickerProps,
    Pick<
      CloudPulseGraphPdfProps,
      | 'errorText'
      | 'filterString'
      | 'hiddenLegendRows'
      | 'resourceLabels'
      | 'widgetLabelWithUnit'
    > {}

export const CloudPulseNonTimedGraphPdfWrapper = React.memo(
  (props: CloudPulseNonTimedGraphPdfProps) => {
    const {
      data,
      errorText,
      filterString,
      hiddenLegendRows,
      loading,
      resourceLabels,
      unit,
      valueFormatter,
      widgetLabel,
      widgetLabelWithUnit,
      legendRows,
    } = props;
    const { setDashboardPdfData } = useCloudPulseContext();
    const theme = useTheme();
    const isSmallScreen = useMediaQuery(theme.breakpoints.down('sm'));
    const innerRadius =
      props.variant === 'donut'
        ? (props.innerRadius ?? (isSmallScreen ? 90 : 140))
        : 0;
    const outerRadius = isSmallScreen ? 130 : 200;
    const containerRef = React.useRef<HTMLDivElement>(null);
    const visibleSlices = data.filter(
      ({ name }) => !hiddenLegendRows?.includes(name)
    );
    const metricLegendRows = React.useMemo<MetricsDisplayRow[]>(
      () =>
        legendRows.map(({ color, name, avg, last, max }) => ({
          data: {
            average: avg,
            last,
            length: 1,
            max,
            total: 0,
          },
          legendColor: color,
          legendTitle: name,
          format: (value) => `${valueFormatter?.(value) ?? value} ${unit}`,
        })),
      [legendRows, unit, valueFormatter]
    );

    React.useEffect(() => {
      const frame = requestAnimationFrame(async () => {
        const svg = containerRef.current?.querySelector('svg.recharts-surface');
        setDashboardPdfData({
          chartType: props.variant,
          errorText,
          filterString,
          graphSVG: svg instanceof SVGElement ? await svgToDataURL(svg) : null,
          hiddenLegendRows: hiddenLegendRows ?? [],
          legendRowData: metricLegendRows,
          loading: loading ?? false,
          resourceLabels,
          widgetLabel,
          widgetLabelWithUnit,
          allLegendRowsHidden:
            data.length > 0 && hiddenLegendRows?.length === legendRows.length,
        });
      });

      return () => cancelAnimationFrame(frame);
    }, [
      data,
      errorText,
      filterString,
      hiddenLegendRows,
      innerRadius,
      legendRows,
      loading,
      metricLegendRows,
      outerRadius,
      props.variant,
      resourceLabels,
      setDashboardPdfData,
      widgetLabel,
      widgetLabelWithUnit,
    ]);

    return (
      <ThemeProvider theme={themes.light}>
        <Box
          data-testid="cloud-pulse-non-timed-graph-pdf-wrapper"
          ref={containerRef}
        >
          <CloudPulseNonTimedGraphPicker
            {...props}
            ariaLabel={`${widgetLabel}-pdf`}
            data={visibleSlices}
            error={errorText}
            height={500}
            innerRadius={innerRadius}
            onHiddenDataPlotChanges={undefined}
            outerRadius={outerRadius}
            showLegendAsTable={false}
            variant="donut"
          />
        </Box>
      </ThemeProvider>
    );
  }
);
