import { useImagesQuery } from '@linode/queries';
import { getAPIFilterFromQuery } from '@linode/search';
import { CircleProgress, ErrorState } from '@linode/ui';
import { useNavigate, useSearch } from '@tanstack/react-router';
import * as React from 'react';

import { DebouncedSearchTextField } from 'src/components/DebouncedSearchTextField';
import { DocumentTitleSegment } from 'src/components/DocumentTitle';
import { useImagePermissions } from 'src/features/Images/permissions/useImagePermissions';
import { useOrderV2 } from 'src/hooks/useOrderV2';
import { usePaginationV2 } from 'src/hooks/usePaginationV2';
import {
  isEventImageUpload,
  isEventInProgressDiskImagize,
} from 'src/queries/events/event.helpers';
import { useEventsInfiniteQuery } from 'src/queries/events/events';

import { getEventsForImages } from '../../../utils';
import { IMAGES_CONFIG } from './imageLibraryTabsConfig';
import { ImagesTable } from './ImagesTable';

import type { ImageLibraryType } from '../../../utils';
import type { Handlers as ImageHandlers } from '../../ImagesActionMenu';
import type { Filter } from '@linode/api-v4';

interface Props {
  handlers: ImageHandlers;
  type: ImageLibraryType;
}

export const ImagesView = (props: Props) => {
  const { handlers, type } = props;

  const config = IMAGES_CONFIG[type];

  const navigate = useNavigate();
  const search = useSearch({ from: '/images' });

  const { data: permissions, isLoading: isPermissionsLoading } =
    useImagePermissions('account', ['create_image']);
  const canCreateImage = permissions?.create_image;

  /**
   * At the time of writing: `label`, `tags`, `size`, `status`, `region` are filterable.
   *
   * Some fields like `status` and `region` can't be used in complex filters using '+or' / '+and'
   *
   * Using `tags` in a '+or' is currently broken. See ARB-5792
   */
  const { error: searchParseError, filter } = getAPIFilterFromQuery(
    search.query,
    {
      // Because Images have an array of region objects, we need to transform
      // search queries like "region: us-east" to { regions: { region: "us-east" } }
      // rather than the default behavior which is { region: { '+contains': "us-east" } }
      filterShapeOverrides: {
        '+contains': {
          field: 'region',
          filter: (value) => ({ regions: { region: value } }),
        },
        '+eq': {
          field: 'region',
          filter: (value) => ({ regions: { region: value } }),
        },
      },
      searchableFieldsWithoutOperator: ['label', 'tags'],
    }
  );

  const pagination = usePaginationV2({
    currentRoute: '/images/image-library/$imageType',
    preferenceKey: config.preferenceKey,
    searchParams: (prev) => ({
      ...prev,
      query: search.query,
    }),
  });

  const {
    handleOrderChange: handleImagesOrderChange,
    order: imagesOrder,
    orderBy: imagesOrderBy,
  } = useOrderV2({
    initialRoute: {
      defaultOrder: {
        order: config.orderDefault,
        orderBy: config.orderByDefault,
      },
      from: '/images/image-library/$imageType',
    },
    preferenceKey: config.preferenceKey,
    prefix: config.type,
  });

  const imagesFilter: Filter = {
    ['+order']: imagesOrder,
    ['+order_by']: imagesOrderBy,
    ...filter,
  };

  const {
    data: images,
    error: imagesError,
    isFetching: imagesIsFetching,
    isLoading: imagesLoading,
  } = useImagesQuery(
    {
      page: pagination.page,
      page_size: pagination.pageSize,
    },
    {
      ...imagesFilter,
      is_public: false,
      type: config.type,
    },
    {
      enabled: config.isEnabled(type),
      // Refetch custom (manual) images every 30 seconds.
      // We do this because we have no /v4/account/events we can use
      // to update Image region statuses. We should make the API
      // team and Images team implement events for this.
      refetchInterval: config.type === 'manual' ? 30_000 : undefined,
      // If we have a search query, disable retries to keep the UI
      // snappy if the user inputs an invalid X-Filter. Otherwise,
      // pass undefined to use the default retry behavior.
      retry: search.query ? false : undefined,
    }
  );

  const { events } = useEventsInfiniteQuery();

  const imageEvents =
    events?.filter(
      (event) =>
        isEventInProgressDiskImagize(event) || isEventImageUpload(event)
    ) ?? [];

  // Private images with the associated events tied in.
  const imagesEvents = getEventsForImages(images?.data ?? [], imageEvents);

  const onSearch = (query: string) => {
    navigate({
      search: (prev) => ({
        ...prev,
        page: undefined,
        query: query || undefined,
      }),
      to: '/images/image-library/$imageType',
      params: { imageType: type },
    });
  };

  if (imagesLoading) {
    return <CircleProgress />;
  }

  if (!search.query && imagesError) {
    return (
      <React.Fragment>
        <DocumentTitleSegment segment="Images" />
        <ErrorState errorText="There was an error retrieving your images. Please reload and try again." />
      </React.Fragment>
    );
  }

  return (
    <>
      <DebouncedSearchTextField
        clearable
        containerProps={{
          sx: {
            mb: 2,
          },
        }}
        errorText={searchParseError?.message}
        hideLabel
        isSearching={imagesIsFetching}
        label="Search"
        onSearch={onSearch}
        pendoId={config.searchBarPendoId}
        placeholder="Search Images"
        value={search.query ?? ''}
      />
      <ImagesTable
        columns={config.columns}
        emptyMessage={config.emptyMessage}
        error={imagesError}
        eventCategory={config.eventCategory}
        events={imagesEvents}
        handleOrderChange={handleImagesOrderChange}
        handlers={handlers}
        headerProps={{
          title: config.title,
          buttonProps: config.buttonProps
            ? {
                buttonText: config.buttonProps.buttonText,
                onButtonClick: () =>
                  navigate({
                    search: () => ({}),
                    to: config.buttonProps?.navigateTo ?? '/',
                  }),
                disabled: isPermissionsLoading || !canCreateImage,
                tooltipText:
                  !isPermissionsLoading && !canCreateImage
                    ? config.buttonProps.disabledToolTipText
                    : undefined,
                pendoId: config.buttonProps.pendoId,
              }
            : undefined,
          docsLink: config.docsLink,
          description: config.description,
          isBeta: config.isBeta,
        }}
        images={images?.data ?? []}
        order={imagesOrder}
        orderBy={imagesOrderBy}
        pagination={{
          page: pagination.page,
          pageSize: pagination.pageSize,
          count: images?.results ?? 0,
          handlePageChange: pagination.handlePageChange,
          handlePageSizeChange: pagination.handlePageSizeChange,
        }}
        query={search.query}
      />
    </>
  );
};
