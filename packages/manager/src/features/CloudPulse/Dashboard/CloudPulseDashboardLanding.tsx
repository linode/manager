import { useProfile } from '@linode/queries';
import { Box, NewFeatureChip, Paper } from '@linode/ui';
import { GridLegacy } from '@mui/material';
import { DateTime } from 'luxon';
import * as React from 'react';

import { DocumentTitleSegment } from 'src/components/DocumentTitle';
import { LandingHeader } from 'src/components/LandingHeader';
import { SuspenseLoader } from 'src/components/SuspenseLoader';
import { useFlags } from 'src/hooks/useFlags';

import { useCloudPulseContext } from '../Context/useCloudPulseContext';
import { GlobalFilters } from '../Overview/GlobalFilters';
import { CloudPulseAppliedFilterRenderer } from '../shared/CloudPulseAppliedFilterRenderer';
import { defaultTimeDuration } from '../Utils/CloudPulseDateTimePickerUtils';
import { checkIfAllMandatoryFiltersAreSelected } from '../Utils/FilterBuilder';
import { CloudPulseDashboardRenderer } from './CloudPulseDashboardRenderer';
import { usePdfExport } from './pdf/utils/usePdfExport';

import type { Dashboard, DateTimeWithPreset } from '@linode/api-v4';

export type FilterValueType = number | number[] | string | string[] | undefined;

export interface FilterData {
  id: { [filterKey: string]: FilterValueType };
  label: { [filterKey: string]: string[] };
}
export interface CloudPulseMetricsFilter {
  [key: string]: FilterValueType;
}
export interface DashboardProp {
  dashboard?: Dashboard;
  filterValue: CloudPulseMetricsFilter;
  groupBy: string[];
  timeDuration?: DateTimeWithPreset;
}

export const CloudPulseDashboardLanding = () => {
  const { data: profile } = useProfile();
  const flags = useFlags();
  const { setGlobalSelectedDashboard, setGlobalFilterData } =
    useCloudPulseContext();
  const [filterData, setFilterData] = React.useState<FilterData>({
    id: {},
    label: {},
  });

  const [groupBy, setGroupBy] = React.useState<string[]>([]);

  const [timeDuration, setTimeDuration] = React.useState<
    DateTimeWithPreset | undefined
  >();

  const [dashboard, setDashboard] = React.useState<Dashboard>();

  const [showAppliedFilters, setShowAppliedFilters] =
    React.useState<boolean>(false);

  const timezone =
    profile?.timezone === 'GMT'
      ? 'Etc/GMT' // this is present in timezone list for GMT
      : (profile?.timezone ?? DateTime.local().zoneName);

  const toggleAppliedFilter = (isVisible: boolean) => {
    setShowAppliedFilters(isVisible);
  };

  const onGroupByChange = React.useCallback((selectedValues: string[]) => {
    setGroupBy(selectedValues);
  }, []);

  const onFilterChange = React.useCallback(
    (filterKey: string, filterValue: FilterValueType, labels: string[]) => {
      setFilterData((prev: FilterData) => {
        return {
          id: {
            ...prev.id,
            [filterKey]: filterValue,
          },
          label: {
            ...prev.label,
            [filterKey]: labels,
          },
        };
      });
    },
    []
  );

  const onDashboardChange = React.useCallback(
    (dashboardObj: Dashboard, skipReset: boolean = false) => {
      setDashboard(dashboardObj);
      setGlobalSelectedDashboard(dashboardObj);
      if (!skipReset) {
        setFilterData({
          id: {},
          label: {},
        }); // clear the filter values on dashboard change

        // before setting the time duration to default, check if the dashboard has a default time duration preset defined in the feature flags
        const serviceType = dashboardObj?.service_type;
        const defaultTimeDurationPreset =
          flags.aclpServices?.[serviceType]?.metrics?.defaultPreset;

        setTimeDuration(
          defaultTimeDuration(timezone, defaultTimeDurationPreset)
        ); // clear time duration on dashboard change
      }
    },
    [setGlobalSelectedDashboard, flags.aclpServices, timezone]
  );
  const onTimeDurationChange = React.useCallback(
    (timeDurationObj: DateTimeWithPreset) => {
      setTimeDuration(timeDurationObj);
    },
    []
  );

  const { handleDownloadPDF, isDownloadingPdf } = usePdfExport({
    dashboard,
    filterData,
    timeDuration,
  });
  React.useEffect(() => {
    setGlobalFilterData(filterData);
  }, [filterData, setGlobalFilterData]);

  const isMandatoryFiltersSelected =
    (dashboard &&
      checkIfAllMandatoryFiltersAreSelected({
        dashboard,
        filterValue: filterData.id,
        timeDuration,
      })) ||
    !timeDuration;
  return (
    <React.Suspense fallback={<SuspenseLoader />}>
      <DocumentTitleSegment segment="Dashboards" />
      <LandingHeader
        breadcrumbProps={{
          pathname: '/metrics',
          labelOptions: {
            suffixComponent: flags.aclp?.new ? <NewFeatureChip /> : undefined,
          },
        }}
        docsLabel="Docs"
        docsLink="https://techdocs.akamai.com/cloud-computing/docs/akamai-cloud-pulse"
      />
      <GridLegacy container spacing={3} sx={{ width: 'inherit !important' }}>
        <GridLegacy item xs={12}>
          <Paper sx={{ padding: 0 }}>
            <Box display="flex" flexDirection="column">
              <GlobalFilters
                appliedFilters={
                  dashboard?.service_type && showAppliedFilters ? (
                    <CloudPulseAppliedFilterRenderer
                      dashboardId={dashboard.id}
                      filters={filterData.label}
                    />
                  ) : undefined
                }
                handleAnyFilterChange={onFilterChange}
                handleDashboardChange={onDashboardChange}
                handleDownloadPDF={handleDownloadPDF}
                handleGroupByChange={onGroupByChange}
                handleTimeDurationChange={onTimeDurationChange}
                handleToggleAppliedFilter={toggleAppliedFilter}
                isDownloadingPdf={isDownloadingPdf}
                isMandatoryFiltersSelected={isMandatoryFiltersSelected}
              />
            </Box>
          </Paper>
        </GridLegacy>
        <GridLegacy item xs={12}>
          <CloudPulseDashboardRenderer
            dashboard={dashboard}
            filterValue={filterData.id}
            groupBy={groupBy}
            timeDuration={timeDuration}
          />
        </GridLegacy>
      </GridLegacy>
    </React.Suspense>
  );
};
