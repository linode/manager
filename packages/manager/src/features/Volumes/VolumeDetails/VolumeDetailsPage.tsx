import { Badge } from '@akamai/cds-components/react';
import { useRegionQuery, useVolumeQuery } from '@linode/queries';
import { Outlet, useNavigate, useParams } from '@tanstack/react-router';
import * as React from 'react';

import { SuspenseLoader } from 'src/components/SuspenseLoader';
import { TabPanels } from 'src/components/Tabs/TabPanels';
import { Tabs } from 'src/components/Tabs/Tabs';
import { TanStackTabLinkList } from 'src/components/Tabs/TanStackTabLinkList';
import { VolumeActionOverlays } from 'src/features/Volumes/VolumeActions/VolumeActionOverlays';
import { useFlags } from 'src/hooks/useFlags';
import { useTabs } from 'src/hooks/useTabs';
import { useCloudPulseServiceByServiceType } from 'src/queries/cloudpulse/services';

import { CircleProgress } from '../shared/components/CircleProgress';
import { ErrorState } from '../shared/components/ErrorState';
import { BLOCK_STORAGE_METRICS_KEY } from '../shared/constants';
import { VolumeDetailsHeader } from './VolumeDetailsHeader';

export const VolumeDetailsPage = () => {
  const navigate = useNavigate();

  const { aclpServices, blockStorageContextualMetrics } = useFlags();
  const { isError: aclpServiceError, isLoading: aclServiceLoading } =
    useCloudPulseServiceByServiceType('blockstorage', true);

  const { volumeId } = useParams({ from: '/volumes/$volumeId' });
  const {
    data: volume,
    isLoading: volumeLoading,
    error: volumeError,
  } = useVolumeQuery(volumeId);
  const {
    data: region,
    isLoading: regionLoading,
    error: regionError,
  } = useRegionQuery(volume?.region || '');

  const regionSupportsMetrics = region?.monitors?.metrics?.includes(
    BLOCK_STORAGE_METRICS_KEY
  );

  const isVolumeMetricsTabHidden =
    aclpServiceError ||
    !blockStorageContextualMetrics ||
    !aclpServices?.blockstorage?.metrics?.enabled ||
    !regionSupportsMetrics ||
    !!regionError;

  const { tabs, handleTabChange, tabIndex } = useTabs([
    {
      to: '/volumes/$volumeId/summary',
      title: 'Summary',
    },
    {
      to: '/volumes/$volumeId/metrics',
      title: 'Metrics',
      hide: isVolumeMetricsTabHidden,
      chip: aclpServices?.blockstorage?.metrics?.beta ? (
        <Badge
          style={{ marginLeft: 'var(--token-global-spacing-s8)' }}
          type="beta"
        />
      ) : null,
    },
  ]);

  if (volumeError) {
    return <ErrorState errorText={volumeError?.[0].reason} heightPx="300px" />;
  }

  if (volumeLoading || regionLoading || aclServiceLoading || !volume) {
    return <CircleProgress />;
  }

  const navigateToVolumes = () => {
    navigate({
      search: (prev) => prev,
      to: '/volumes',
    });
  };

  const navigateToVolumeSummary = (replace: boolean = false) => {
    navigate({
      search: (prev) => prev,
      to: `/volumes/${volume.id}/summary`,
      replace,
    });
  };

  if (location.pathname === `/volumes/${volumeId}`) {
    navigateToVolumeSummary(true);
  }

  return (
    <>
      <VolumeDetailsHeader volume={volume} />

      <Tabs index={tabIndex} onChange={handleTabChange}>
        <TanStackTabLinkList tabs={tabs} />
        <React.Suspense fallback={<SuspenseLoader />}>
          <TabPanels>
            <Outlet />
          </TabPanels>
        </React.Suspense>
      </Tabs>

      <VolumeActionOverlays
        onCloseHandler={navigateToVolumeSummary}
        onDeleteSuccessHandler={navigateToVolumes}
      />
    </>
  );
};
