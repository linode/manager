import { getErrorMap } from '@akamai/compute-ui-core/api';
import {
  useNodeBalancerQuery,
  useNodebalancerUpdateMutation,
} from '@linode/queries';
import { getFeatureChip } from '@linode/shared';
import { CircleProgress, ErrorState, Notice } from '@linode/ui';
import { useParams } from '@tanstack/react-router';
import React from 'react';

import { LandingHeader } from 'src/components/LandingHeader';
import { SuspenseLoader } from 'src/components/SuspenseLoader';
import { SafeTabPanel } from 'src/components/Tabs/SafeTabPanel';
import { TabPanels } from 'src/components/Tabs/TabPanels';
import { Tabs } from 'src/components/Tabs/Tabs';
import { TanStackTabLinkList } from 'src/components/Tabs/TanStackTabLinkList';
import { useNodeBalancerPermissions } from 'src/features/NodeBalancers/permissions/useNodeBalancerPermissions';
import { useFlags } from 'src/hooks/useFlags';
import { useTabs } from 'src/hooks/useTabs';

import { NodeBalancerConfigurationsWrapper } from './NodeBalancerConfigurationsWrapper';
import { NodeBalancerMetrics } from './NodeBalancerMetrics';
import { NodeBalancerSettings } from './NodeBalancerSettings';
import { NodeBalancerSummary } from './NodeBalancerSummary/NodeBalancerSummary';
import { NodeBalancerSummaryV2 } from './NodeBalancerSummaryV2/NodeBalancerSummaryV2';

export const NodeBalancerDetail = () => {
  const { id } = useParams({
    strict: false,
  });

  const {
    error: updateError,
    mutateAsync: updateNodeBalancer,
    reset,
  } = useNodebalancerUpdateMutation(Number(id));

  const { aclp, aclpNbMetricsIntegration } = useFlags();

  const {
    data: nodebalancer,
    error,
    isLoading,
  } = useNodeBalancerQuery(Number(id), Boolean(id));

  const { data: permissions, isLoading: isPermissionsLoading } =
    useNodeBalancerPermissions(
      'nodebalancer',
      ['update_nodebalancer'],
      nodebalancer?.id
    );

  const { getTabIndex, handleTabChange, tabIndex, tabs } = useTabs([
    {
      title: 'Summary',
      to: '/nodebalancers/$id/summary',
      pendoId: 'NodeBalancers Details-Summary',
    },
    {
      title: 'Configurations',
      to: '/nodebalancers/$id/configurations',
      pendoId: 'NodeBalancers Details-Configurations',
    },
    {
      title: 'Metrics',
      to: '/nodebalancers/$id/metrics',
      hide: !aclpNbMetricsIntegration,
      chip: getFeatureChip(aclp ?? {}),
      pendoId: 'NodeBalancers Details-Metrics',
    },
    {
      title: 'Settings',
      to: '/nodebalancers/$id/settings',
      pendoId: 'NodeBalancers Details-Settings',
    },
  ]);

  if (isLoading) {
    return <CircleProgress />;
  }

  if (error) {
    return (
      <ErrorState errorText="There was an error retrieving your NodeBalancer. Please reload and try again." />
    );
  }

  if (!nodebalancer) {
    return null;
  }

  const errorMap = getErrorMap(['label'], updateError);
  const labelError = errorMap.label;

  const metricsTabIndex = getTabIndex('/nodebalancers/$id/metrics');
  const settingsTabIndex = getTabIndex('/nodebalancers/$id/settings');

  return (
    <React.Fragment>
      <LandingHeader
        breadcrumbProps={{
          crumbOverrides: [{ label: 'NodeBalancers', position: 1 }],
          firstAndLastOnly: true,
          onEditHandlers: {
            editableTextTitle: nodebalancer.label,
            errorText: labelError,
            onCancel: () => reset(),
            onEdit: (label) => updateNodeBalancer({ label }),
          },
          pathname: `/nodebalancers/${nodebalancer.label}`,
        }}
        disabledBreadcrumbEditButton={
          isPermissionsLoading || !permissions.update_nodebalancer
        }
        docsLabel="Docs"
        docsLink="https://techdocs.akamai.com/cloud-computing/docs/getting-started-with-nodebalancers"
        docsPendoId="NodeBalancers Details-Docs"
        spacingBottom={4}
        title={nodebalancer.label}
      />
      {errorMap.none && <Notice text={errorMap.none} variant="error" />}
      <Tabs index={tabIndex} onChange={handleTabChange}>
        <TanStackTabLinkList tabs={tabs} />
        <React.Suspense fallback={<SuspenseLoader />}>
          <TabPanels>
            <SafeTabPanel index={0}>
              {!aclpNbMetricsIntegration ? (
                <NodeBalancerSummary />
              ) : (
                <NodeBalancerSummaryV2 />
              )}
            </SafeTabPanel>
            <SafeTabPanel index={1}>
              <NodeBalancerConfigurationsWrapper />
            </SafeTabPanel>
            {metricsTabIndex !== null && (
              <SafeTabPanel index={metricsTabIndex}>
                <NodeBalancerMetrics />
              </SafeTabPanel>
            )}

            {settingsTabIndex !== null && (
              <SafeTabPanel index={settingsTabIndex}>
                <NodeBalancerSettings />
              </SafeTabPanel>
            )}
          </TabPanels>
        </React.Suspense>
      </Tabs>
    </React.Fragment>
  );
};
