import { useAllTypes } from '@linode/queries';
import { useIsGeckoEnabled } from '@linode/shared';
import { Box, IconButton, Paper, Tooltip, Typography } from '@linode/ui';
import { groupByTags, sortGroups } from '@linode/utilities';
import Grid from '@mui/material/Grid';
import * as React from 'react';

import GridView from 'src/assets/icons/grid-view.svg';
import GroupByTag from 'src/assets/icons/group-by-tag.svg';
import Paginate from 'src/components/Paginate';
import { PaginationFooter } from 'src/components/PaginationFooter/PaginationFooter';
import { MIN_PAGE_SIZE } from 'src/components/PaginationFooter/PaginationFooter.constants';
import { TableBody } from 'src/components/TableBody';
import { TableCell } from 'src/components/TableCell';
import { TableRow } from 'src/components/TableRow';
import { TableRowEmpty } from 'src/components/TableRowEmpty/TableRowEmpty';
import { TableRowLoading } from 'src/components/TableRowLoading/TableRowLoading';
import { useFlags } from 'src/hooks/useFlags';
import { useInfinitePageSize } from 'src/hooks/useInfinitePageSize';

import {
  StyledControlHeader,
  StyledTagHeader,
  StyledTagHeaderRow,
} from './DisplayLinodes.styles';
import { getLinodesLandingPageSize } from './getLinodesLandingPageSize';
import { RegionTypeFilter } from './RegionTypeFilter';
import TableWrapper from './TableWrapper';

import type { RenderLinodesProps } from './DisplayLinodes';
import type { RegionFilter } from '@akamai/compute-ui-core/browser';
import type { Config, LockType } from '@linode/api-v4/lib/linodes';
import type { OrderByProps } from 'src/components/OrderBy';
import type { Action } from 'src/features/Linodes/PowerActionsDialogOrDrawer';
import type { DialogType } from 'src/features/Linodes/types';
import type { LinodeWithMaintenance } from 'src/utilities/linodes';

interface DisplayGroupedLinodesProps
  extends OrderByProps<LinodeWithMaintenance> {
  component: React.ComponentType<RenderLinodesProps>;
  data: LinodeWithMaintenance[];
  display: 'grid' | 'list';
  filteredLinodesLoading: boolean;
  handleRegionFilter: (regionFilter: RegionFilter) => void;
  linodesAreGrouped: boolean;
  linodeViewPreference: 'grid' | 'list';
  openDialog: (type: DialogType, linodeID: number, linodeLabel: string) => void;
  openPowerActionDialog: (
    bootAction: Action,
    linodeID: number,
    linodeLabel: string,
    linodeConfigs: Config[]
  ) => void;
  openRemoveLockDialog: (
    linodeID: number,
    linodeLabel: string,
    linodeLocks: LockType[]
  ) => void;
  regionFilter: RegionFilter;
  someLinodesHaveMaintenance: boolean;
  toggleGroupLinodes: () => boolean;
  toggleLinodeView: () => 'grid' | 'list';
}

export const DisplayGroupedLinodes = (props: DisplayGroupedLinodesProps) => {
  const {
    component: Component,
    data,
    display,
    filteredLinodesLoading,
    handleOrderChange,
    handleRegionFilter,
    linodeViewPreference,
    linodesAreGrouped,
    order,
    orderBy,
    regionFilter,
    toggleGroupLinodes,
    toggleLinodeView,
    ...rest
  } = props;

  const displayViewDescriptionId = React.useId();
  const groupByDescriptionId = React.useId();

  const [readyForDisplay, setReadyForDisplay] = React.useState<
    'grid' | 'list' | null
  >(null);
  const isGroupedLayoutReady = readyForDisplay === display;

  React.useEffect(() => {
    const frameId = requestAnimationFrame(() => {
      React.startTransition(() => {
        setReadyForDisplay(display);
      });
    });
    return () => cancelAnimationFrame(frameId);
  }, [display]);

  const { infinitePageSize, setInfinitePageSize } = useInfinitePageSize();
  // Seed GET /linode/types before mounting rows so useTypeQuery hydrates from
  // cache instead of bursting GET /linode/types/{id} for every visible Linode.
  const { isFetched: isLinodeTypesFetched } = useAllTypes();
  const isGroupedRowsLoading =
    filteredLinodesLoading || !isLinodeTypesFetched || !isGroupedLayoutReady;

  const dataLength = data.length;
  const orderedGroupedLinodes = React.useMemo(
    () => (isGroupedRowsLoading ? [] : sortGroups(groupByTags(data))),
    [data, isGroupedRowsLoading]
  );
  // Flatten so grouped grid can share one pager. Per-group paginators mount
  // pageSize cards in *every* tag section at once and crash the tab.
  const flattenedGroupedLinodes = React.useMemo(
    () =>
      orderedGroupedLinodes.flatMap(([tag, linodes]) =>
        linodes.map((linode) => ({ linode, tag }))
      ),
    [orderedGroupedLinodes]
  );

  const tabGroupRefs = React.useRef([]);

  // avoids recreating the refs array unless the no. of linodes have changed
  if (tabGroupRefs.current.length !== orderedGroupedLinodes.length) {
    tabGroupRefs.current = orderedGroupedLinodes.map(
      (_, i) => tabGroupRefs.current[i] || React.createRef()
    );
  }

  const tableWrapperProps = {
    dataLength,
    handleOrderChange,
    order,
    orderBy,
    someLinodesHaveMaintenance: props.someLinodesHaveMaintenance,
  };

  const numberOfLinodesWithMaintenance = data.reduce((acc, thisLinode) => {
    if (thisLinode.maintenance) {
      acc++;
    }
    return acc;
  }, 0);
  const pageSize = getLinodesLandingPageSize(
    numberOfLinodesWithMaintenance,
    infinitePageSize
  );

  const flags = useFlags();

  const { isGeckoLAEnabled } = useIsGeckoEnabled(
    flags.gecko2?.enabled,
    flags.gecko2?.la
  );

  if (display === 'grid') {
    return (
      <>
        <Grid className={'px0'} size={12}>
          {isGeckoLAEnabled && (
            <Paper sx={{ padding: 1 }}>
              <RegionTypeFilter
                handleRegionFilter={handleRegionFilter}
                regionFilter={regionFilter}
              />
            </Paper>
          )}
          <StyledControlHeader>
            <div className="visually-hidden" id={displayViewDescriptionId}>
              Currently in {linodeViewPreference} view
            </div>
            <Box>
              <Tooltip placement="top" title="List view">
                <IconButton
                  aria-describedby={displayViewDescriptionId}
                  aria-label="Toggle display"
                  className={linodesAreGrouped ? 'MuiIconButton-isActive' : ''}
                  disableRipple
                  onClick={toggleLinodeView}
                >
                  <GridView />
                </IconButton>
              </Tooltip>

              <div className="visually-hidden" id={groupByDescriptionId}>
                {linodesAreGrouped
                  ? 'group by tag is currently enabled'
                  : 'group by tag is currently disabled'}
              </div>
              <Tooltip placement="top-end" title="Ungroup by tag">
                <IconButton
                  aria-describedby={groupByDescriptionId}
                  aria-label="Toggle group by tag"
                  className={linodesAreGrouped ? 'MuiIconButton-isActive' : ''}
                  disableRipple
                  onClick={toggleGroupLinodes}
                  sx={(theme) => ({
                    ':hover, :focus': {
                      color:
                        theme.tokens.component.Table.HeaderNested.Icon.Hover,
                    },
                    color:
                      theme.tokens.component.Table.HeaderNested.Icon.Default,
                  })}
                >
                  <GroupByTag />
                </IconButton>
              </Tooltip>
            </Box>
          </StyledControlHeader>
        </Grid>
        {isGroupedRowsLoading ? (
          <TableWrapper
            {...tableWrapperProps}
            linodesAreGrouped={true}
            linodeViewPreference="grid"
            toggleGroupLinodes={toggleGroupLinodes}
            toggleLinodeView={toggleLinodeView}
          >
            <TableBody>
              <TableRowLoading columns={7} />
            </TableBody>
          </TableWrapper>
        ) : flattenedGroupedLinodes.length === 0 ? (
          <Typography style={{ textAlign: 'center' }}>
            No items to display.
          </Typography>
        ) : (
          <Paginate
            data={flattenedGroupedLinodes}
            pageSize={pageSize}
            pageSizeSetter={setInfinitePageSize}
          >
            {({
              count,
              data: paginatedData,
              handlePageChange,
              handlePageSizeChange,
              page,
              pageSize,
            }) => {
              const groupsOnPage: [string, LinodeWithMaintenance[]][] = [];
              paginatedData.forEach(({ linode, tag }) => {
                const lastGroup = groupsOnPage[groupsOnPage.length - 1];
                if (lastGroup && lastGroup[0] === tag) {
                  lastGroup[1].push(linode);
                } else {
                  groupsOnPage.push([tag, [linode]]);
                }
              });

              return (
                <>
                  {groupsOnPage.map(([tag, linodes]) => {
                    const finalProps = {
                      ...rest,
                      count,
                      data: linodes,
                      handleOrderChange,
                      handlePageChange,
                      handlePageSizeChange,
                      order,
                      orderBy,
                      page,
                      pageSize,
                    };
                    return (
                      <Box
                        data-qa-tag-header={tag}
                        key={tag}
                        sx={{ marginBottom: 2 }}
                      >
                        <Grid container>
                          <Grid size={12}>
                            <StyledTagHeader variant="h2">
                              {tag}
                            </StyledTagHeader>
                          </Grid>
                        </Grid>
                        <Component {...finalProps} />
                      </Box>
                    );
                  })}
                  <Grid size={12}>
                    <PaginationFooter
                      count={count}
                      eventCategory={'linodes landing'}
                      handlePageChange={handlePageChange}
                      handleSizeChange={handlePageSizeChange}
                      page={page}
                      pageSize={pageSize}
                      // Disabling showAll as it is impacting page performance.
                      showAll={false}
                      sx={{
                        border: 0,
                      }}
                    />
                  </Grid>
                </>
              );
            }}
          </Paginate>
        )}
      </>
    );
  }

  if (display === 'list') {
    return (
      <>
        {isGeckoLAEnabled && (
          <Paper sx={{ padding: 1 }}>
            <RegionTypeFilter
              handleRegionFilter={handleRegionFilter}
              regionFilter={regionFilter}
            />
          </Paper>
        )}
        <TableWrapper
          {...tableWrapperProps}
          linodesAreGrouped={true}
          linodeViewPreference="list"
          toggleGroupLinodes={toggleGroupLinodes}
          toggleLinodeView={toggleLinodeView}
        >
          {isGroupedRowsLoading ? (
            <TableRowLoading columns={7} />
          ) : orderedGroupedLinodes.length === 0 ? (
            <TableBody>
              <TableRowEmpty colSpan={12} />
            </TableBody>
          ) : (
            orderedGroupedLinodes.map(([tag, linodes], index) => {
              return (
                <React.Fragment key={tag}>
                  <Paginate
                    data={linodes}
                    pageSize={infinitePageSize}
                    pageSizeSetter={setInfinitePageSize}
                    scrollToRef={tabGroupRefs.current[index]}
                  >
                    {({
                      count,
                      data: paginatedData,
                      handlePageChange,
                      handlePageSizeChange,
                      page,
                      pageSize,
                    }) => {
                      const finalProps = {
                        ...rest,
                        count,
                        data: paginatedData,
                        handleOrderChange,
                        handlePageChange,
                        handlePageSizeChange,
                        order,
                        orderBy,
                        page,
                        pageSize,
                      };
                      return (
                        <TableBody
                          data-qa-tag-header={tag}
                          ref={tabGroupRefs.current[index]}
                        >
                          <StyledTagHeaderRow>
                            <TableCell colSpan={7}>
                              <StyledTagHeader variant="h2">
                                {tag}
                              </StyledTagHeader>
                            </TableCell>
                          </StyledTagHeaderRow>
                          <Component {...finalProps} />
                          {count > MIN_PAGE_SIZE && (
                            <TableRow>
                              <TableCell colSpan={7} sx={{ padding: 0 }}>
                                <PaginationFooter
                                  count={count}
                                  eventCategory={'linodes landing'}
                                  handlePageChange={handlePageChange}
                                  handleSizeChange={handlePageSizeChange}
                                  page={page}
                                  pageSize={pageSize}
                                  // Disabling showAll as it is impacting page performance.
                                  showAll={false}
                                  sx={{
                                    borderLeft: 0,
                                    borderRight: 0,
                                  }}
                                />
                              </TableCell>
                            </TableRow>
                          )}
                        </TableBody>
                      );
                    }}
                  </Paginate>
                </React.Fragment>
              );
            })
          )}
        </TableWrapper>
      </>
    );
  }

  return null;
};
