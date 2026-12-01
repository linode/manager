import { Tab, Tabs } from '@akamai/cds-components/react';
import { Spacing } from '@akamai/cds-tokens';
import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { useFlags } from 'src/hooks/useFlags';

import { useCloudPulseContext } from '../Context/useCloudPulseContext';
import { useAclpPreference } from '../Utils/UserPreference';
import { CloudPulseWidgetGroupToggles } from './CloudPulseWidgetGroupToggles';
import { RenderWidgets } from './CloudPulseWidgetRenderer';
import { InferenceUnitsInfoBanner } from './InferenceUnitsInfoBanner';

import type { WidgetProps } from './CloudPulseWidgetRenderer';
import './CloudPulseWidgetGroupToggles.css';

import type { WidgetGroup, Widgets } from '@linode/api-v4';

export const CloudPulseWidgetGroups = React.memo((props: WidgetProps) => {
  const { dashboard, preferences, savePref } = props;
  const flags = useFlags();
  const { setActiveWidgetGroup } = useCloudPulseContext();
  const { updateGlobalFilterPreference } = useAclpPreference();
  const showInferenceUnitsBanner = Boolean(
    flags.aclp?.inferenceUnitsCostBanner
  );

  // Single-pass processing: Sort widgets, build grouping Map, and derive names list
  const { sortedDashboard, widgetGroupNames, widgetGroups } = useMemo(() => {
    if (!dashboard.widgets?.length) {
      return {
        sortedDashboard: dashboard,
        widgetGroupNames: [],
        widgetGroups: undefined,
      };
    }

    const sortedWidgets = [...dashboard.widgets].sort(
      (widgetA, widgetB) =>
        (widgetA.widget_order ?? 0) - (widgetB.widget_order ?? 0)
    );

    let groups: Map<string, Widgets[]> | undefined;

    for (const widget of sortedWidgets) {
      const groupName = widget.widget_grouping;
      if (!groupName) {
        continue;
      }

      groups ??= new Map<string, Widgets[]>();
      const currentGroup = groups.get(groupName);
      if (currentGroup) {
        currentGroup.push(widget);
      } else {
        groups.set(groupName, [widget]);
      }
    }

    return {
      sortedDashboard: { ...dashboard, widgets: sortedWidgets },
      widgetGroupNames: groups ? Array.from(groups.keys()) : [],
      widgetGroups: groups,
    };
  }, [dashboard]);

  const widgetGroupMaps = useMemo(
    () =>
      new Map<string, WidgetGroup>(
        (dashboard.widget_groups ?? []).map((group) => [group.name, group])
      ),
    [dashboard.widget_groups]
  );

  const [activeWidgetGroupName, setActiveWidgetGroupName] = useState(
    savePref ? (preferences?.widgetGroup?.name ?? '') : ''
  );
  const [visitedWidgetGroups, setVisitedWidgetGroups] = useState<Set<string>>(
    () => new Set()
  );

  const resolvedActiveWidgetGroupName = widgetGroupNames.includes(
    activeWidgetGroupName
  )
    ? activeWidgetGroupName
    : widgetGroupNames[0];

  useEffect(() => {
    if (savePref) {
      setActiveWidgetGroupName(preferences?.widgetGroup?.name ?? '');
    }
  }, [preferences?.widgetGroup?.name, savePref]);

  useEffect(() => {
    if (!resolvedActiveWidgetGroupName) {
      return;
    }

    setVisitedWidgetGroups((previousGroups) =>
      previousGroups.has(resolvedActiveWidgetGroupName)
        ? previousGroups
        : new Set(previousGroups).add(resolvedActiveWidgetGroupName)
    );
  }, [resolvedActiveWidgetGroupName]);

  // Sync tab change and visited status in a single state pass
  const handleTabsChange = useCallback(
    (event: CustomEvent<{ index: number }>) => {
      const selectedWidgetGroupName = widgetGroupNames[event.detail.index];
      if (!selectedWidgetGroupName) {
        return;
      }

      setActiveWidgetGroupName(selectedWidgetGroupName);
      setVisitedWidgetGroups((previousGroups) =>
        previousGroups.has(selectedWidgetGroupName)
          ? previousGroups
          : new Set(previousGroups).add(selectedWidgetGroupName)
      );

      if (savePref) {
        updateGlobalFilterPreference({
          widgetGroup: { name: selectedWidgetGroupName },
        });
      }
    },
    [savePref, updateGlobalFilterPreference, widgetGroupNames]
  );

  // Sync active group to Context
  useEffect(() => {
    setActiveWidgetGroup(
      widgetGroups ? resolvedActiveWidgetGroupName : undefined
    );
  }, [resolvedActiveWidgetGroupName, setActiveWidgetGroup, widgetGroups]);

  if (!widgetGroups) {
    return <RenderWidgets {...props} dashboard={sortedDashboard} />;
  }

  return (
    <Tabs
      border={false}
      onTabsChange={handleTabsChange}
      style={{ width: '100%' }}
      tabMaxWidth={420}
    >
      {widgetGroupNames.map((groupName) => {
        const isActive = resolvedActiveWidgetGroupName === groupName;
        const isVisited = isActive || visitedWidgetGroups.has(groupName);

        return (
          <Tab
            active={isActive}
            data-pendo-id={`tab-${groupName}`}
            data-qa-id={`tab-${groupName}`}
            key={groupName}
            label={groupName}
            style={{ marginTop: `-${Spacing.S24}` }}
          >
            <span data-pendo-id={`tab-${groupName}`} slot="tab-header">
              {groupName}
            </span>
            {isVisited && (
              <div style={{ display: isActive ? undefined : 'none' }}>
                {showInferenceUnitsBanner &&
                  dashboard.service_type === 'inference' &&
                  groupName.toLowerCase() === 'inference units' && (
                    <InferenceUnitsInfoBanner />
                  )}
                <CloudPulseWidgetGroupToggles
                  {...props}
                  isActiveGroup={isActive}
                  savePref={savePref}
                  toggles={widgetGroupMaps.get(groupName)?.options?.toggles}
                  widgetGroup={groupName}
                  widgetGroups={widgetGroups}
                />
              </div>
            )}
          </Tab>
        );
      })}
    </Tabs>
  );
});
