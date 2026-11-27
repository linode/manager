import React from 'react';

import { TokensUsedChart } from 'src/features/InferencePlatform/Usage/TokensUsedChart/TokensUsedChart';
import { useUsageData } from 'src/features/InferencePlatform/Usage/UsageDataContext';
import { getUncachedInputPayload } from 'src/features/InferencePlatform/Usage/usageUtils';

type TokensChartVariantProps = {
  isLoading?: boolean;
  selectedSeriesId: string;
  xAxisInterval?: number;
};

export const InputTokensChartDynamic = ({
  isLoading = false,
  selectedSeriesId,
  xAxisInterval = 4,
}: TokensChartVariantProps) => {
  const dynamicData = useUsageData();

  return (
    <TokensUsedChart
      chartData={dynamicData.input}
      isLoading={isLoading}
      selectedSeriesId={selectedSeriesId}
      showChartCard={false}
      xAxisInterval={xAxisInterval}
    />
  );
};

export const CachedTokensChartDynamic = ({
  isLoading = false,
  selectedSeriesId,
  xAxisInterval = 4,
}: TokensChartVariantProps) => {
  const dynamicData = useUsageData();

  return (
    <TokensUsedChart
      chartData={dynamicData.cached}
      isLoading={isLoading}
      selectedSeriesId={selectedSeriesId}
      showChartCard={false}
      xAxisInterval={xAxisInterval}
    />
  );
};

export const UncachedInputTokensChartDynamic = ({
  isLoading = false,
  selectedSeriesId,
  xAxisInterval = 4,
}: TokensChartVariantProps) => {
  const dynamicData = useUsageData();
  const chartData = React.useMemo(
    () => getUncachedInputPayload(dynamicData.input, dynamicData.cached),
    [dynamicData.input, dynamicData.cached]
  );

  return (
    <TokensUsedChart
      chartData={chartData}
      isLoading={isLoading}
      selectedSeriesId={selectedSeriesId}
      showChartCard={false}
      xAxisInterval={xAxisInterval}
    />
  );
};

export const OutputTokensChartDynamic = ({
  isLoading = false,
  selectedSeriesId,
  xAxisInterval = 4,
}: TokensChartVariantProps) => {
  const dynamicData = useUsageData();

  return (
    <TokensUsedChart
      chartData={dynamicData.output}
      isLoading={isLoading}
      selectedSeriesId={selectedSeriesId}
      showChartCard={false}
      xAxisInterval={xAxisInterval}
    />
  );
};
