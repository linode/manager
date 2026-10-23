import { Button, CircleProgress, ErrorState } from '@linode/ui';
import { GridLegacy, useTheme } from '@mui/material';
import * as React from 'react';

import KeyboardCaretDownIcon from 'src/assets/icons/caret_down.svg';
import InfoIcon from 'src/assets/icons/info.svg';
import NullComponent from 'src/components/NullComponent';
import { useFlags } from 'src/hooks/useFlags';
import { storage } from 'src/utilities/storage';

import RenderComponent from '../shared/CloudPulseComponentRenderer';
import {
  DASHBOARD_ID,
  ENDPOINT,
  FIREWALL,
  INTERFACE_ID,
  LOADING_DELAYS,
  MODEL_ID,
  NODE_TYPE,
  NODEBALANCER_ID,
  PARENT_ENTITY_REGION,
  PORT,
  REGION,
  RESOURCE_ID,
  RESOURCES,
  STATUS_CODE,
  TAGS,
} from '../Utils/constants';
import {
  getCustomSelectProperties,
  getEndpointsProperties,
  getFilters,
  getFirewallNodebalancersProperties,
  getNodeTypeProperties,
  getRegionProperties,
  getResourcesProperties,
  getTagsProperties,
  getTextFilterProperties,
} from '../Utils/FilterBuilder';
import { FILTER_CONFIG } from '../Utils/FilterConfig';
import { type CloudPulseServiceTypeFilters } from '../Utils/models';
import { useDelayedLoadingIndicator } from '../Utils/useDelayedLoadingIndicator';
import { clearChildPreferences } from '../Utils/UserPreference';
import { CloudPulseTooltip } from './CloudPulseTooltip';
import { DelayedLoadingMessage } from './DelayedLoadingMessage';

import type {
  CloudPulseMetricsFilter,
  FilterValueType,
} from '../Dashboard/CloudPulseDashboardLanding';
import type { CloudPulseNodebalancers } from './CloudPulseFirewallNodebalancersSelect';
import type { CloudPulseResources } from './CloudPulseResourcesSelect';
import type { CloudPulseTags } from './CloudPulseTagsFilter';
import type { AclpConfig, Dashboard } from '@linode/api-v4';

const EMPTY_DASHBOARD = {} as Dashboard;

export interface CloudPulseDashboardFilterBuilderProps {
  /**
   * Applied filter values rendered alongside the collapsed toggle.
   */
  appliedFilters?: React.ReactNode;

  /**
   * We need the dashboard here, as we can infer serviceType and other required properties from it.
   * Since it is going to integrated after a dashboard selection component, it is easily available to pass.
   */
  dashboard?: Dashboard;

  /**
   * Error message from dashboard service discovery.
   */
  dashboardErrorText?: string;

  /**
   * Loading state from dashboard service discovery.
   */
  dashboardLoading?: boolean;

  /**
   * all the selection changes in the filter goes through this method
   */
  emitFilterChange: (
    filterKey: string,
    value: FilterValueType,
    labels: string[],
    savePref?: boolean,
    updatePreferenceData?: {}
  ) => void;

  handleToggleAppliedFilter: (isVisible: boolean) => void;

  /**
   * Is cluster Call
   */
  isError?: boolean;

  /**
   * Property to disable filters
   */
  isLoading?: boolean;

  /**
   * this will handle the restrictions, if the parent of the component is going to be integrated in service analytics page
   */
  isServiceAnalyticsIntegration: boolean;

  /**
   * Last selected values from user preferences
   */
  preferences?: AclpConfig;

  /**
   * selected resource ids
   */
  resource_ids?: number[];
}

export const CloudPulseDashboardFilterBuilder = React.memo(
  (props: CloudPulseDashboardFilterBuilderProps) => {
    const {
      appliedFilters,
      dashboard = EMPTY_DASHBOARD,
      dashboardErrorText,
      dashboardLoading = false,
      emitFilterChange,
      handleToggleAppliedFilter,
      isServiceAnalyticsIntegration,
      preferences,
      resource_ids,
      isError = false,
      isLoading = false,
    } = props;

    const [, setDependentFilters] = React.useState<CloudPulseMetricsFilter>({});

    const [showFilter, setShowFilter] = React.useState<boolean>(true);

    const theme = useTheme();

    const flags = useFlags();

    const dependentFilterReference: React.MutableRefObject<CloudPulseMetricsFilter> =
      React.useRef({});

    // Show loading indicator only if loading continues for more than 10 seconds
    const showLoadingIndicator = useDelayedLoadingIndicator(
      isLoading,
      LOADING_DELAYS.LARGE_DATASET
    );

    const isImpersonatedUser =
      storage.authentication.token.get()?.toLowerCase().startsWith('admin') ??
      false;

    const checkAndUpdateDependentFilters = React.useCallback(
      (filterKey: string, value: FilterValueType) => {
        if (dashboard && dashboard.service_type) {
          const serviceTypeConfig = FILTER_CONFIG.get(dashboard.id);
          const filters = serviceTypeConfig?.filters ?? [];

          for (const filter of filters) {
            if (
              Boolean(filter?.configuration.dependency?.length) &&
              filter?.configuration.dependency?.includes(filterKey) &&
              dependentFilterReference.current[filterKey] !== value
            ) {
              dependentFilterReference.current[filterKey] = value;
              setDependentFilters(() => ({
                ...dependentFilterReference.current,
              }));
              break;
            }
          }
        }
      },
      [dashboard]
    );

    const emitFilterChangeByFilterKey = React.useCallback(
      (
        filterKey: string,
        filterValue: FilterValueType,
        labels: string[],
        savePref: boolean = false,
        updatedPreferenceData: AclpConfig = {}
      ) => {
        emitFilterChange(
          filterKey,
          filterValue,
          labels,
          savePref,
          updatedPreferenceData
        );
        checkAndUpdateDependentFilters(filterKey, filterValue);
      },
      [emitFilterChange, checkAndUpdateDependentFilters]
    );

    const handleTextFilterChange = React.useCallback(
      (
        port: string,
        label: string[],
        filterKey: string,
        savePref: boolean = false
      ) => {
        const portList = port
          .replace(/,$/, '')
          .split(',')
          .filter((p) => p !== '');
        emitFilterChangeByFilterKey(
          filterKey,
          portList,
          label.filter((l) => l !== ''),
          savePref,
          {
            ...clearChildPreferences(dashboard.id, filterKey),
            [filterKey]: port,
          }
        );
      },
      [dashboard?.id, emitFilterChangeByFilterKey]
    );

    const handleNodeTypeChange = React.useCallback(
      (
        nodeTypeId: string | undefined,
        label: string[],
        savePref: boolean = false
      ) => {
        emitFilterChangeByFilterKey(NODE_TYPE, nodeTypeId, label, savePref, {
          ...clearChildPreferences(dashboard.id, NODE_TYPE),
          [NODE_TYPE]: nodeTypeId,
        });
      },
      [dashboard?.id, emitFilterChangeByFilterKey]
    );

    const handleTagsChange = React.useCallback(
      (tags: CloudPulseTags[], savePref: boolean = false) => {
        const selectedTags = tags.map((tag) => tag.label);
        emitFilterChangeByFilterKey(
          TAGS,
          selectedTags,
          selectedTags,
          savePref,
          {
            ...clearChildPreferences(dashboard.id, TAGS),
            [TAGS]: selectedTags,
          }
        );
      },
      [dashboard?.id, emitFilterChangeByFilterKey]
    );

    const handleResourceChange = React.useCallback(
      (resourceId: CloudPulseResources[], savePref: boolean = false) => {
        emitFilterChangeByFilterKey(
          RESOURCE_ID,
          resourceId.map((resource) => resource.id),
          resourceId.map((resource) => resource.label),
          savePref,
          {
            ...clearChildPreferences(dashboard.id, RESOURCE_ID),
            [RESOURCES]: resourceId.map((resource: { id: string }) =>
              String(resource.id)
            ),
          }
        );
      },
      [dashboard?.id, emitFilterChangeByFilterKey]
    );

    const handleRegionChange = React.useCallback(
      (
        filterKey: string,
        region: string | undefined,
        labels: string[],
        savePref: boolean = false
      ) => {
        const updatedPreferenceData: AclpConfig = {
          ...clearChildPreferences(dashboard.id, filterKey),
          [filterKey]: region,
        };
        emitFilterChangeByFilterKey(
          filterKey,
          region,
          labels,
          savePref,
          updatedPreferenceData
        );
      },
      [dashboard?.id, emitFilterChangeByFilterKey]
    );

    const handleEndpointsChange = React.useCallback(
      (endpoints: string[], savePref: boolean = false) => {
        emitFilterChangeByFilterKey(ENDPOINT, endpoints, endpoints, savePref, {
          ...clearChildPreferences(dashboard.id, ENDPOINT),
          [ENDPOINT]: endpoints,
        });
      },
      [dashboard?.id, emitFilterChangeByFilterKey]
    );

    const handleFirewallNodebalancersChange = React.useCallback(
      (nodebalancers: CloudPulseNodebalancers[], savePref: boolean = false) => {
        emitFilterChangeByFilterKey(
          NODEBALANCER_ID,
          nodebalancers.map((nodebalancer) => nodebalancer.id),
          nodebalancers.map((nodebalancer) => nodebalancer.label),
          savePref,
          {
            ...clearChildPreferences(dashboard.id, NODEBALANCER_ID),
            [NODEBALANCER_ID]: nodebalancers.map(
              (nodebalancer) => nodebalancer.id
            ),
          }
        );
      },
      [dashboard?.id, emitFilterChangeByFilterKey]
    );

    const handleCustomSelectChange = React.useCallback(
      (
        filterKey: string,
        value: FilterValueType,
        labels: string[],
        savePref: boolean = false,
        updatedPreferenceData: {} = {}
      ) => {
        emitFilterChangeByFilterKey(
          filterKey,
          value,
          labels,
          savePref,
          updatedPreferenceData
        );
      },
      [emitFilterChangeByFilterKey]
    );

    const getProps = React.useCallback(
      (config: CloudPulseServiceTypeFilters) => {
        if (config.configuration.filterKey === TAGS) {
          return getTagsProperties(
            {
              config,
              dashboard,
              dependentFilters: dependentFilterReference.current,
              isServiceAnalyticsIntegration,
              isImpersonatedUser,
              preferences,
              shouldDisable: isError || isLoading,
            },
            handleTagsChange
          );
        } else if (config.configuration.filterKey === REGION) {
          return getRegionProperties(
            {
              config,
              dashboard,
              isServiceAnalyticsIntegration,
              preferences,
              dependentFilters: dependentFilterReference.current,
              shouldDisable: isError || isLoading,
              isImpersonatedUser,
            },
            handleRegionChange
          );
        } else if (config.configuration.filterKey === PARENT_ENTITY_REGION) {
          return getRegionProperties(
            {
              config,
              dashboard,
              isServiceAnalyticsIntegration,
              preferences,
              dependentFilters: resource_ids?.length
                ? { [RESOURCE_ID]: resource_ids.map(String) }
                : dependentFilterReference.current,
              shouldDisable: isError || isLoading,
              isImpersonatedUser,
            },
            handleRegionChange
          );
        } else if (
          config.configuration.filterKey === RESOURCE_ID &&
          config.configuration.name !== FIREWALL
        ) {
          return getResourcesProperties(
            {
              config,
              dashboard,
              dependentFilters: dependentFilterReference.current,
              isServiceAnalyticsIntegration,
              preferences,
              shouldDisable: isError || isLoading,
              isImpersonatedUser,
            },
            handleResourceChange
          );
        } else if (config.configuration.filterKey === NODE_TYPE) {
          return getNodeTypeProperties(
            {
              config,
              dashboard,
              dependentFilters: resource_ids?.length
                ? { [RESOURCE_ID]: resource_ids }
                : dependentFilterReference.current,
              isServiceAnalyticsIntegration,
              preferences,
              resource_ids: resource_ids?.length
                ? resource_ids
                : Array.isArray(dependentFilterReference.current[RESOURCE_ID])
                  ? dependentFilterReference.current[RESOURCE_ID].map(
                      Number
                    ).filter((id) => !Number.isNaN(id))
                  : [],
              shouldDisable: isError || isLoading,
              isImpersonatedUser,
            },
            handleNodeTypeChange
          );
        } else if (
          config.configuration.filterKey === PORT ||
          config.configuration.filterKey === INTERFACE_ID ||
          config.configuration.filterKey === STATUS_CODE
        ) {
          return getTextFilterProperties(
            {
              config,
              dashboard,
              isServiceAnalyticsIntegration,
              preferences,
              dependentFilters: dependentFilterReference.current,
              shouldDisable: isError || isLoading,
              isImpersonatedUser,
            },
            handleTextFilterChange
          );
        } else if (config.configuration.filterKey === ENDPOINT) {
          return getEndpointsProperties(
            {
              config,
              dashboard,
              dependentFilters: dependentFilterReference.current,
              isServiceAnalyticsIntegration,
              preferences,
              shouldDisable: isError || isLoading,
              isImpersonatedUser,
            },
            handleEndpointsChange
          );
        } else if (config.configuration.filterKey === NODEBALANCER_ID) {
          return getFirewallNodebalancersProperties(
            {
              config,
              dashboard,
              dependentFilters: resource_ids?.length
                ? {
                    ...dependentFilterReference.current,
                    [RESOURCE_ID]: resource_ids.map(String),
                  }
                : dependentFilterReference.current,
              isServiceAnalyticsIntegration,
              preferences,
              shouldDisable: isError || isLoading,
              isImpersonatedUser,
            },
            handleFirewallNodebalancersChange
          );
        } else {
          const baseProps = getCustomSelectProperties(
            {
              config,
              dashboard,
              dependentFilters: dependentFilterReference.current,
              isServiceAnalyticsIntegration,
              preferences,
              shouldDisable: isError || isLoading,
              isImpersonatedUser,
            },
            handleCustomSelectChange
          );

          // Model names limit is driven by LD (maxModelSelections) for inference.
          if (
            dashboard.service_type === 'inference' &&
            config.configuration.filterKey === MODEL_ID
          ) {
            baseProps.maxSelections =
              flags.aclpResourceTypeMap?.find(
                (item) => item.serviceType === 'inference'
              )?.maxModelSelections ?? 10;
          }

          return baseProps;
        }
      },
      [
        dashboard,
        flags.aclpResourceTypeMap,
        handleNodeTypeChange,
        handleTagsChange,
        handleRegionChange,
        handleTextFilterChange,
        handleResourceChange,
        handleEndpointsChange,
        handleCustomSelectChange,
        handleFirewallNodebalancersChange,
        isServiceAnalyticsIntegration,
        preferences,
        isError,
        isLoading,
      ]
    );

    const toggleShowFilter = () => {
      handleToggleAppliedFilter(showFilter);
      setShowFilter((showFilterPrev) => !showFilterPrev);
    };

    const RenderFilters = React.useCallback(() => {
      const filters = getFilters(dashboard, isServiceAnalyticsIntegration);

      if (!filters || filters.length === 0) {
        // if the filters are not defined , print an error state
        return (
          <ErrorState
            CustomIcon={InfoIcon}
            CustomIconStyles={{ height: '40px', width: '40px' }}
            errorText={'Please configure filters to continue'}
          />
        );
      }

      return filters.map((filter, index) => (
        <GridLegacy
          item
          key={filter.configuration.filterKey}
          md={4}
          sm={6}
          sx={{
            maxWidth: { lg: 369 },
            minHeight: { lg: 58 },
            width: { lg: 369 },
          }}
          xs={12}
        >
          {RenderComponent({
            componentKey:
              filter.configuration.type !== undefined ||
              filter.configuration.name === FIREWALL
                ? 'customSelect'
                : filter.configuration.filterKey,
            componentProps: { ...getProps(filter) },
            key: index + filter.configuration.filterKey,
          })}
        </GridLegacy>
      ));
    }, [dashboard, getProps, isServiceAnalyticsIntegration]);

    if (
      (!dashboard.service_type || !FILTER_CONFIG.has(dashboard.id)) &&
      !dashboardLoading &&
      !dashboardErrorText
    ) {
      return <NullComponent />; // in this we don't want to show the filters at all
    }

    return (
      <GridLegacy
        container
        item
        sx={{
          boxSizing: 'border-box',
          flexWrap: 'nowrap',
          gap: theme.spacingFunction(16),
          height: 'auto',
          p: 2,
        }}
        xs={12}
      >
        {dashboardErrorText || dashboardLoading || isLoading ? (
          <GridLegacy
            alignItems="center"
            container
            direction="column"
            display="flex"
            justifyContent="center"
            sx={{ height: 160 }}
            xs={12}
          >
            {dashboardErrorText ? (
              <ErrorState compact errorText={dashboardErrorText} />
            ) : (
              <>
                <CircleProgress size="md" />
                {isLoading && showLoadingIndicator && <DelayedLoadingMessage />}
              </>
            )}
          </GridLegacy>
        ) : (
          <>
            <GridLegacy
              item
              key="toggleFilter"
              sx={{
                alignSelf: 'flex-start',
                flexShrink: 0,
                m: 0,
                p: 0,
              }}
            >
              <CloudPulseTooltip
                placement="bottom-start"
                title={showFilter ? 'Collapse filters' : 'Expand filters'}
              >
                <Button
                  aria-expanded={showFilter}
                  aria-label={
                    showFilter ? 'Collapse filters' : 'Expand filters'
                  }
                  onClick={toggleShowFilter}
                  startIcon={
                    <KeyboardCaretDownIcon
                      style={{
                        transform: showFilter ? 'rotate(180deg)' : undefined,
                      }}
                    />
                  }
                  sx={{
                    '&:hover svg': {
                      color: theme.tokens.alias.Content.Text.Link.Default,
                    },
                    justifyContent: 'start',
                    m: theme.spacingFunction(0),
                    p: theme.spacingFunction(0),
                    svg: {
                      color: theme.color.grey4,
                    },
                  }}
                />
              </CloudPulseTooltip>
            </GridLegacy>
            <GridLegacy
              item
              sx={{
                alignItems: 'center',
                display: !showFilter ? 'flex' : 'none',
                flex: 1,
                minWidth: 0,
              }}
              xs={12}
            >
              {appliedFilters}
            </GridLegacy>
            <GridLegacy
              columnSpacing={theme.spacingFunction(16)}
              container
              item
              sx={{
                display: showFilter ? 'flex' : 'none',
                flex: 1,
                minWidth: 0,
                pr: { sm: 0, xs: 2 },
                rowGap: theme.spacingFunction(12),
              }}
              xs={12}
            >
              <RenderFilters />
            </GridLegacy>
          </>
        )}
      </GridLegacy>
    );
  },
  compareProps
);

function compareProps(
  oldProps: CloudPulseDashboardFilterBuilderProps,
  newProps: CloudPulseDashboardFilterBuilderProps
) {
  return (
    oldProps.appliedFilters === newProps.appliedFilters &&
    oldProps.dashboard?.id === newProps.dashboard?.id &&
    oldProps.dashboardErrorText === newProps.dashboardErrorText &&
    oldProps.dashboardLoading === newProps.dashboardLoading &&
    oldProps.preferences?.[DASHBOARD_ID] ===
      newProps.preferences?.[DASHBOARD_ID] &&
    oldProps.isLoading === newProps.isLoading &&
    oldProps.isError === newProps.isError
  );
}
