import { useIsGeckoEnabled } from '@linode/shared';
import { CircleProgress, ErrorState, Paper } from '@linode/ui';
import * as React from 'react';
import type { JSX } from 'react';

import { DocumentTitleSegment } from 'src/components/DocumentTitle';
import { LandingHeader } from 'src/components/LandingHeader';
import { Link } from 'src/components/Link';
import { MaintenanceBanner } from 'src/components/MaintenanceBanner/MaintenanceBanner';
import { MaintenanceBannerV2 } from 'src/components/MaintenanceBanner/MaintenanceBannerV2';
import { PlatformMaintenanceBanner } from 'src/components/PlatformMaintenanceBanner/PlatformMaintenanceBanner';
import { PreferenceToggle } from 'src/components/PreferenceToggle/PreferenceToggle';
import { ProductInformationBanner } from 'src/components/ProductInformationBanner/ProductInformationBanner';
import { TableBody } from 'src/components/TableBody';
import { TableRowLoading } from 'src/components/TableRowLoading/TableRowLoading';
import { TransferDisplay } from 'src/components/TransferDisplay/TransferDisplay';
import { withFeatureFlags } from 'src/containers/flags.container';
import { withProfile } from 'src/containers/profile.container';
import { getRestrictedResourceText } from 'src/features/Account/utils';
import { BackupsCTA } from 'src/features/Backups/BackupsCTA';
import { MigrateLinode } from 'src/features/Linodes/MigrateLinode/MigrateLinode';
import { useFlags } from 'src/hooks/useFlags';
import {
  sendGroupByTagEnabledEvent,
  sendLinodesViewEvent,
} from 'src/utilities/analytics/customEventAnalytics';

import { EnableBackupsDialog } from '../LinodesDetail/LinodeBackup/EnableBackupsDialog';
import { AddLockDialog } from '../LinodesDetail/LinodeLock/AddLockDialog';
import { RemoveLockDialog } from '../LinodesDetail/LinodeLock/RemoveLockDialog';
import { LinodeRebuildDialog } from '../LinodesDetail/LinodeRebuild/LinodeRebuildDialog';
import { RescueDialog } from '../LinodesDetail/LinodeRescue/RescueDialog';
import { LinodeResize } from '../LinodesDetail/LinodeResize/LinodeResize';
import { PowerActionsDialog } from '../PowerActionsDialogOrDrawer';
import { CardView } from './CardView';
import { DeleteLinodeDialog } from './DeleteLinodeDialog';
import { DisplayGroupedLinodes } from './DisplayGroupedLinodes';
import { DisplayLinodes } from './DisplayLinodes';
import {
  StyledLinkContainerGrid,
  StyledWrapperGrid,
} from './LinodesLanding.styles';
import { LinodesLandingCSVDownload } from './LinodesLandingCSVDownload';
import { LinodesLandingEmptyState } from './LinodesLandingEmptyState';
import { ListView } from './ListView';
import { RegionTypeFilter } from './RegionTypeFilter';
import TableWrapper from './TableWrapper';

import type { Action } from '../PowerActionsDialogOrDrawer';
import type { RegionFilter } from '@akamai/compute-ui-core/browser';
import type {
  Config,
  LockType,
  PermissionType,
} from '@linode/api-v4/lib/linodes/types';
import type { APIError } from '@linode/api-v4/lib/types';
import type {
  AnyRouter,
  SearchParamOptions,
  UseNavigateResult,
} from '@tanstack/react-router';
import type { WithFeatureFlagProps } from 'src/containers/flags.container';
import type { WithProfileProps } from 'src/containers/profile.container';
import type { DialogType } from 'src/features/Linodes/types';
import type { Order } from 'src/hooks/useOrderV2';
import type { LinodeWithMaintenance } from 'src/utilities/linodes';

interface State {
  addLockDialogOpen: boolean;
  deleteDialogOpen: boolean;
  enableBackupsDialogOpen: boolean;
  groupByTag: boolean;
  linodeMigrateOpen: boolean;
  linodeResizeOpen: boolean;
  powerDialogAction?: Action;
  powerDialogOpen: boolean;
  rebuildDialogOpen: boolean;
  removeLockDialogOpen: boolean;
  rescueDialogOpen: boolean;
  selectedLinodeConfigs?: Config[];
  selectedLinodeID?: number;
  selectedLinodeLabel?: string;
  selectedLinodeLocks?: LockType[];
}

export interface LinodeHandlers {
  onOpenAddLockDialog: () => void;
  onOpenDeleteDialog: () => void;
  onOpenMigrateDialog: () => void;
  onOpenPowerDialog: (action: Action) => void;
  onOpenRebuildDialog: () => void;
  onOpenRemoveLockDialog: () => void;
  onOpenRescueDialog: () => void;
  onOpenResizeDialog: () => void;
}

type PermissionsSubset<T extends PermissionType> = T;
type LinodesPermissions = PermissionsSubset<'create_linode'>;

export interface LinodesLandingProps {
  filteredLinodesLoading: boolean;
  handleRegionFilter: (regionFilter: RegionFilter) => void;
  LandingHeader?: React.ReactElement<any>;
  linodesData: LinodeWithMaintenance[];
  linodesInTransition: Set<number>;
  linodesRequestError?: APIError[];
  linodesRequestLoading: boolean;
  navigate: UseNavigateResult<'/linodes'>;
  orderBy: {
    handleOrderChange: (newOrderBy: string, newOrder: Order) => void;
    order: Order;
    orderBy: string;
    sortedData: LinodeWithMaintenance[] | null;
  };
  permissions: Record<LinodesPermissions, boolean>;
  regionFilter: RegionFilter;
  search: SearchParamOptions<AnyRouter, '/linodes', '/linodes'>['search'];
  someLinodesHaveScheduledMaintenance: boolean;
  /** Keep track of total number of linodes for filtering and empty state landing page logic */
  totalNumLinodes: number;
}

type CombinedProps = LinodesLandingProps &
  WithFeatureFlagProps &
  WithProfileProps;

class ListLinodes extends React.Component<CombinedProps, State> {
  state: State = {
    addLockDialogOpen: false,
    deleteDialogOpen: false,
    enableBackupsDialogOpen: false,
    groupByTag: false,
    linodeMigrateOpen: false,
    linodeResizeOpen: false,
    powerDialogOpen: false,
    rebuildDialogOpen: false,
    removeLockDialogOpen: false,
    rescueDialogOpen: false,
  };

  changeView = (style: 'grid' | 'list') => {
    sendLinodesViewEvent(eventCategory, style);
    const { navigate } = this.props;
    navigate({
      to: '/linodes',
      search: (prev) => ({
        ...prev,
        view: style,
      }),
    });
  };

  closeDialogs = () => {
    this.setState({
      addLockDialogOpen: false,
      deleteDialogOpen: false,
      enableBackupsDialogOpen: false,
      linodeMigrateOpen: false,
      linodeResizeOpen: false,
      powerDialogOpen: false,
      rebuildDialogOpen: false,
      removeLockDialogOpen: false,
      rescueDialogOpen: false,
    });
  };

  openAddLockDialog = (linodeID: number, linodeLabel: string) => {
    this.setState({
      addLockDialogOpen: true,
      selectedLinodeID: linodeID,
      selectedLinodeLabel: linodeLabel,
    });
  };

  openDialog = (type: DialogType, linodeID: number, linodeLabel?: string) => {
    switch (type) {
      case 'add_lock':
        this.setState({
          addLockDialogOpen: true,
        });
        break;
      case 'delete':
        this.setState({
          deleteDialogOpen: true,
        });
        break;
      case 'enable_backups':
        this.setState({
          enableBackupsDialogOpen: true,
        });
        break;
      case 'migrate':
        this.setState({
          linodeMigrateOpen: true,
        });
        break;
      case 'rebuild':
        this.setState({
          rebuildDialogOpen: true,
        });
        break;
      case 'rescue':
        this.setState({
          rescueDialogOpen: true,
        });
        break;
      case 'resize':
        this.setState({
          linodeResizeOpen: true,
        });
        break;
    }
    this.setState({
      selectedLinodeID: linodeID,
      selectedLinodeLabel: linodeLabel,
    });
  };

  openPowerDialog = (
    bootAction: Action,
    linodeID: number,
    linodeLabel: string,
    linodeConfigs: Config[]
  ) => {
    this.setState({
      powerDialogAction: bootAction,
      powerDialogOpen: true,
      selectedLinodeConfigs: linodeConfigs,
      selectedLinodeID: linodeID,
      selectedLinodeLabel: linodeLabel,
    });
  };

  openRemoveLockDialog = (
    linodeID: number,
    linodeLabel: string,
    linodeLocks: LockType[]
  ) => {
    this.setState({
      removeLockDialogOpen: true,
      selectedLinodeID: linodeID,
      selectedLinodeLabel: linodeLabel,
      selectedLinodeLocks: linodeLocks,
    });
  };

  render() {
    const {
      filteredLinodesLoading,
      handleRegionFilter,
      linodesData,
      linodesRequestError,
      linodesRequestLoading,
      navigate,
      regionFilter,
      search,
      totalNumLinodes,
      permissions,
    } = this.props;

    const view =
      search.view && ['grid', 'list'].includes(search.view)
        ? (search.view as 'grid' | 'list')
        : undefined;

    const componentProps = {
      openAddLockDialog: this.openAddLockDialog,
      openDialog: this.openDialog,
      openPowerActionDialog: this.openPowerDialog,
      openRemoveLockDialog: this.openRemoveLockDialog,
      someLinodesHaveMaintenance:
        this.props.someLinodesHaveScheduledMaintenance,
    };

    if (linodesRequestError) {
      let errorText: JSX.Element | string =
        linodesRequestError?.[0]?.reason ?? 'Error loading Linodes';

      if (
        typeof errorText === 'string' &&
        errorText.toLowerCase() === 'this linode has been suspended'
      ) {
        errorText = (
          <React.Fragment>
            One or more of your Linodes is suspended. Please{' '}
            <Link to="/support/tickets">open a support ticket </Link>
            if you have questions.
          </React.Fragment>
        );
      }

      return (
        <React.Fragment>
          <DocumentTitleSegment segment="Linodes" />
          <ErrorState errorText={errorText} />
        </React.Fragment>
      );
    }

    if (linodesRequestLoading) {
      return <CircleProgress />;
    }

    if (totalNumLinodes === 0 && linodesData.length === 0) {
      return (
        <>
          <ProductInformationBanner bannerLocation="Linodes" />
          <LinodesLandingEmptyState />
        </>
      );
    }

    const { sortedData, handleOrderChange, order, orderBy } =
      this.props.orderBy;

    const finalProps = {
      ...componentProps,
      data: sortedData ?? [],
      handleOrderChange,
      order,
      orderBy,
    };

    return (
      <React.Fragment>
        <LinodeResize
          linodeId={this.state.selectedLinodeID}
          linodeLabel={this.state.selectedLinodeLabel}
          onClose={this.closeDialogs}
          open={this.state.linodeResizeOpen}
        />
        <MigrateLinode
          linodeId={this.state.selectedLinodeID ?? -1}
          onClose={this.closeDialogs}
          open={this.state.linodeMigrateOpen}
        />
        <LinodeRebuildDialog
          linodeId={this.state.selectedLinodeID}
          linodeLabel={this.state.selectedLinodeLabel}
          onClose={this.closeDialogs}
          open={this.state.rebuildDialogOpen}
        />
        <RescueDialog
          linodeId={this.state.selectedLinodeID ?? -1}
          linodeLabel={this.state.selectedLinodeLabel}
          onClose={this.closeDialogs}
          open={this.state.rescueDialogOpen}
        />
        <EnableBackupsDialog
          linodeId={this.state.selectedLinodeID ?? -1}
          onClose={this.closeDialogs}
          open={this.state.enableBackupsDialogOpen}
        />
        {!!this.state.selectedLinodeID && !!this.state.selectedLinodeLabel && (
          <React.Fragment>
            <PowerActionsDialog
              action={this.state.powerDialogAction ?? 'Power On'}
              isOpen={this.state.powerDialogOpen}
              linodeId={this.state.selectedLinodeID}
              linodeLabel={this.state.selectedLinodeLabel}
              onClose={this.closeDialogs}
            />
            <DeleteLinodeDialog
              linodeId={this.state.selectedLinodeID}
              linodeLabel={this.state.selectedLinodeLabel}
              onClose={this.closeDialogs}
              open={this.state.deleteDialogOpen}
            />
            <AddLockDialog
              linodeId={this.state.selectedLinodeID}
              linodeLabel={this.state.selectedLinodeLabel}
              onClose={this.closeDialogs}
              open={this.state.addLockDialogOpen}
            />
            <RemoveLockDialog
              linodeId={this.state.selectedLinodeID}
              linodeLabel={this.state.selectedLinodeLabel}
              linodeLocks={this.state.selectedLinodeLocks ?? []}
              onClose={this.closeDialogs}
              open={this.state.removeLockDialogOpen}
            />
          </React.Fragment>
        )}
        <PlatformMaintenanceBanner />
        {this.props.flags.vmHostMaintenance?.enabled ? (
          <MaintenanceBannerV2 />
        ) : (
          this.props.someLinodesHaveScheduledMaintenance && (
            <MaintenanceBanner />
          )
        )}
        <DocumentTitleSegment segment="Linodes" />
        <ProductInformationBanner bannerLocation="Linodes" />
        <PreferenceToggle
          preferenceKey="linodes_group_by_tag"
          preferenceOptions={[false, true]}
          toggleCallbackFn={sendGroupByAnalytic}
        >
          {({
            preference: linodesAreGrouped,
            togglePreference: toggleGroupLinodes,
          }) => {
            return (
              <PreferenceToggle
                preferenceKey="linodes_view_style"
                preferenceOptions={['list', 'grid']}
                toggleCallbackFn={this.changeView}
                /**
                 * we want the URL query param to take priority here, but if it's
                 * undefined, just use the user preference
                 */
                value={view}
              >
                {({
                  preference: linodeViewPreference,
                  togglePreference: toggleLinodeView,
                }) => {
                  return (
                    <React.Fragment>
                      <React.Fragment>
                        <BackupsCTA />
                        {this.props.LandingHeader ? (
                          this.props.LandingHeader
                        ) : (
                          <LandingHeader
                            buttonDataAttrs={{
                              tooltipText: getRestrictedResourceText({
                                action: 'create',
                                isSingular: false,
                                resourceType: 'Linodes',
                              }),
                            }}
                            disabledCreateButton={!permissions.create_linode}
                            docsLink="https://techdocs.akamai.com/cloud-computing/docs/faqs-for-compute-instances"
                            entity="Linode"
                            onButtonClick={() =>
                              navigate({ to: '/linodes/create' })
                            }
                            title="Linodes"
                          />
                        )}
                      </React.Fragment>
                      <DeferredLinodesLayout
                        grouped={linodesAreGrouped}
                        skeleton={
                          <LinodesLandingSwitchSkeleton
                            handleOrderChange={handleOrderChange}
                            handleRegionFilter={handleRegionFilter}
                            linodesAreGrouped={linodesAreGrouped}
                            linodeViewPreference={linodeViewPreference}
                            order={order}
                            orderBy={orderBy}
                            regionFilter={regionFilter}
                            toggleGroupLinodes={toggleGroupLinodes}
                            toggleLinodeView={toggleLinodeView}
                          />
                        }
                        view={linodeViewPreference}
                      >
                        {({ grouped, view }) =>
                          grouped ? (
                            <DisplayGroupedLinodes
                              {...finalProps}
                              component={view === 'grid' ? CardView : ListView}
                              display={view}
                              filteredLinodesLoading={filteredLinodesLoading}
                              handleRegionFilter={handleRegionFilter}
                              linodesAreGrouped={true}
                              linodeViewPreference={view}
                              regionFilter={regionFilter}
                              toggleGroupLinodes={toggleGroupLinodes}
                              toggleLinodeView={toggleLinodeView}
                            />
                          ) : (
                            <DisplayLinodes
                              {...finalProps}
                              component={view === 'grid' ? CardView : ListView}
                              display={view}
                              filteredLinodesLoading={filteredLinodesLoading}
                              handleRegionFilter={handleRegionFilter}
                              linodesAreGrouped={false}
                              linodeViewPreference={view}
                              regionFilter={regionFilter}
                              toggleGroupLinodes={toggleGroupLinodes}
                              toggleLinodeView={toggleLinodeView}
                              updatePageUrl={this.updatePageUrl}
                            />
                          )
                        }
                      </DeferredLinodesLayout>
                      <StyledWrapperGrid container justifyContent="flex-end">
                        <StyledLinkContainerGrid>
                          <LinodesLandingCSVDownload />
                        </StyledLinkContainerGrid>
                      </StyledWrapperGrid>
                    </React.Fragment>
                  );
                }}
              </PreferenceToggle>
            );
          }}
        </PreferenceToggle>
        <TransferDisplay />
      </React.Fragment>
    );
  }

  updatePageUrl = (page: number) => {
    this.props.navigate({
      search: (prev) => ({
        ...prev,
        page,
      }),
    });
  };
}

const eventCategory = 'linodes landing';

const sendGroupByAnalytic = (value: boolean) => {
  sendGroupByTagEnabledEvent(eventCategory, value);
};

type LinodesLandingView = 'grid' | 'list';

const LinodesLandingSwitchSkeleton = ({
  handleOrderChange,
  handleRegionFilter,
  linodesAreGrouped,
  linodeViewPreference,
  order,
  orderBy,
  regionFilter,
  toggleGroupLinodes,
  toggleLinodeView,
}: {
  handleOrderChange: (newOrderBy: string, newOrder: Order) => void;
  handleRegionFilter: (regionFilter: RegionFilter) => void;
  linodesAreGrouped: boolean;
  linodeViewPreference: LinodesLandingView;
  order: Order;
  orderBy: string;
  regionFilter: RegionFilter;
  toggleGroupLinodes: () => boolean;
  toggleLinodeView: () => LinodesLandingView;
}) => {
  const flags = useFlags();
  const { isGeckoLAEnabled } = useIsGeckoEnabled(
    flags.gecko2?.enabled,
    flags.gecko2?.la
  );

  return (
    <>
      {isGeckoLAEnabled && (
        <Paper sx={{ borderBottom: 0, padding: 1 }} variant="outlined">
          <RegionTypeFilter
            handleRegionFilter={handleRegionFilter}
            regionFilter={regionFilter}
          />
        </Paper>
      )}
      <TableWrapper
        dataLength={0}
        handleOrderChange={handleOrderChange}
        linodesAreGrouped={linodesAreGrouped}
        linodeViewPreference={linodeViewPreference}
        order={order}
        orderBy={orderBy}
        toggleGroupLinodes={toggleGroupLinodes}
        toggleLinodeView={toggleLinodeView}
      >
        <TableBody>
          <TableRowLoading columns={7} />
        </TableBody>
      </TableWrapper>
    </>
  );
};

interface DeferredLinodesLayoutProps {
  children: (committed: {
    grouped: boolean;
    view: LinodesLandingView;
  }) => React.ReactNode;
  grouped: boolean;
  skeleton: React.ReactNode;
  view: LinodesLandingView;
}

/**
 * Skips re-rendering the current landing tree while a view switch is pending,
 * paints the table skeleton, then swaps after a frame so ungroup/summary
 * don't freeze before a loader is visible.
 */
class FrozenSubtree extends React.Component<{
  children: React.ReactNode;
  freeze: boolean;
}> {
  public render() {
    return this.props.children;
  }

  public shouldComponentUpdate(nextProps: { freeze: boolean }) {
    return !nextProps.freeze;
  }
}

const DeferredLinodesLayout = ({
  children,
  grouped: desiredGrouped,
  skeleton,
  view: desiredView,
}: DeferredLinodesLayoutProps) => {
  const [committed, setCommitted] = React.useState({
    grouped: desiredGrouped,
    view: desiredView,
  });
  const isPending =
    committed.grouped !== desiredGrouped || committed.view !== desiredView;

  React.useEffect(() => {
    if (!isPending) {
      return;
    }

    let innerFrameId = 0;
    const outerFrameId = requestAnimationFrame(() => {
      innerFrameId = requestAnimationFrame(() => {
        React.startTransition(() => {
          setCommitted({ grouped: desiredGrouped, view: desiredView });
        });
      });
    });

    return () => {
      cancelAnimationFrame(outerFrameId);
      cancelAnimationFrame(innerFrameId);
    };
  }, [desiredGrouped, desiredView, isPending]);

  return (
    <>
      {isPending && skeleton}
      <div
        aria-hidden={isPending}
        style={
          isPending
            ? {
                height: 0,
                overflow: 'hidden',
                pointerEvents: 'none',
                visibility: 'hidden',
              }
            : undefined
        }
      >
        <FrozenSubtree freeze={isPending}>
          {children({ grouped: committed.grouped, view: committed.view })}
        </FrozenSubtree>
      </div>
    </>
  );
};

export default withProfile(withFeatureFlags(ListLinodes));
