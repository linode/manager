import { getAPIErrorOrDefault } from '@akamai/compute-ui-core/api';
import { useVolumesQuery } from '@linode/queries';
import { getAPIFilterFromQuery } from '@linode/search';
import { useNavigate, useSearch } from '@tanstack/react-router';
import React from 'react';

import './shared/layout.css';
import { DocumentTitleSegment } from 'src/components/DocumentTitle';
import { LandingHeader } from 'src/components/LandingHeader';
import { getRestrictedResourceText } from 'src/features/Account/utils';
import { useVolumePermissions } from 'src/features/Volumes/permissions/useVolumePermissions';
import { useOrderV2 } from 'src/hooks/useOrderV2';
import { usePaginationV2 } from 'src/hooks/usePaginationV2';
import {
  VOLUME_TABLE_DEFAULT_ORDER,
  VOLUME_TABLE_DEFAULT_ORDER_BY,
  VOLUME_TABLE_PREFERENCE_KEY,
} from 'src/routes/volumes/constants';

import { CircleProgress } from './shared/components/CircleProgress';
import { ErrorState } from './shared/components/ErrorState';
import { VolumeActionOverlays } from './VolumeActions/VolumeActionOverlays';
import { VolumesOnboarding } from './VolumesOnboarding/VolumesOnboarding';
import { VolumesSearchField } from './VolumesSearch/VolumesSearchField';
import { VolumesTable } from './VolumesTable/VolumesTable';

export const VolumesLanding = () => {
  const navigate = useNavigate();

  const search = useSearch({
    from: '/volumes/',
    shouldThrow: false,
  });
  const { data: permissions, isLoading: isPermissionsLoading } =
    useVolumePermissions('account', ['create_volume']);

  const canCreateVolume = permissions?.create_volume;

  const pagination = usePaginationV2({
    currentRoute: '/volumes',
    preferenceKey: VOLUME_TABLE_PREFERENCE_KEY,
    searchParams: (prev) => ({
      ...prev,
      query: search?.query,
    }),
  });

  const showCreateDenied = !isPermissionsLoading && !canCreateVolume;
  const { handleOrderChange, order, orderBy } = useOrderV2({
    initialRoute: {
      defaultOrder: {
        order: VOLUME_TABLE_DEFAULT_ORDER,
        orderBy: VOLUME_TABLE_DEFAULT_ORDER_BY,
      },
      from: '/volumes',
    },
    preferenceKey: VOLUME_TABLE_PREFERENCE_KEY,
  });

  const { filter: searchFilter, error: searchError } = getAPIFilterFromQuery(
    search?.query,
    {
      searchableFieldsWithoutOperator: ['label', 'tags'],
    }
  );

  const {
    data: volumes,
    error,
    isFetching,
    isLoading,
  } = useVolumesQuery(
    { page: pagination.page, page_size: pagination.pageSize },
    searchFilter
  );

  const onSearch = (query: string) => {
    navigate({
      search: (prev) => ({
        ...prev,
        page: undefined,
        query: query ? query : undefined,
      }),
      to: '/volumes',
    });
  };

  const navigateToVolumes = () => {
    navigate({
      search: (prev) => prev,
      to: '/volumes',
    });
  };

  if (isLoading) {
    return <CircleProgress />;
  }

  if (error && !search?.query) {
    return (
      <ErrorState
        errorText={
          getAPIErrorOrDefault(error, 'Error loading your volumes.')[0].reason
        }
        heightPx="300px"
      />
    );
  }

  if (volumes?.results === 0 && !search?.query) {
    return <VolumesOnboarding />;
  }

  return (
    <div className="stack">
      <DocumentTitleSegment segment="Volumes" />

      <LandingHeader
        breadcrumbProps={{
          pathname: 'Volumes',
          removeCrumbX: 1,
        }}
        buttonDataAttrs={
          showCreateDenied
            ? {
                tooltipText: getRestrictedResourceText({
                  action: 'create',
                  isSingular: false,
                  resourceType: 'Volumes',
                }),
              }
            : undefined
        }
        disabledCreateButton={isPermissionsLoading || !canCreateVolume}
        docsLink="https://techdocs.akamai.com/cloud-computing/docs/block-storage"
        entity="Volume"
        loading={isPermissionsLoading}
        onButtonClick={() => navigate({ to: '/volumes/create' })}
        spacingBottom={0}
        title="Volumes"
      />

      <VolumesSearchField
        errorText={searchError?.message}
        isLoading={isFetching}
        onSearch={onSearch}
        value={search?.query ?? ''}
      />

      <VolumesTable
        ordering={{
          handleOrderChange,
          order,
          orderBy,
        }}
        pagination={{
          handlePageChange: pagination.handlePageChange,
          handlePageSizeChange: pagination.handlePageSizeChange,
          page: pagination.page,
          pageSize: pagination.pageSize,
        }}
        searchQuery={search?.query}
      />

      <VolumeActionOverlays
        onCloseHandler={navigateToVolumes}
        onDeleteSuccessHandler={navigateToVolumes}
      />
    </div>
  );
};
