import { sendEvent } from '@akamai/compute-ui-core/analytics';
import { useNavigate } from '@tanstack/react-router';
import * as React from 'react';

import NetworkIcon from 'src/assets/icons/entityIcons/networking.svg';
import { DocumentTitleSegment } from 'src/components/DocumentTitle';
import { ResourcesSection } from 'src/components/EmptyLandingPageResources/ResourcesSection';
import { getRestrictedResourceText } from 'src/features/Account/utils';
import { useNodeBalancerPermissions } from 'src/features/NodeBalancers/permissions/useNodeBalancerPermissions';

import {
  gettingStartedGuides,
  headers,
  linkAnalyticsEvent,
  youtubeLinkData,
} from './NodeBalancersLandingEmptyStateData';

export const NodeBalancerLandingEmptyState = () => {
  const navigate = useNavigate();

  const { data: permissions, isLoading: isPermissionsLoading } =
    useNodeBalancerPermissions('account', ['create_nodebalancer']);
  const createDenied =
    !isPermissionsLoading && !permissions.create_nodebalancer;

  return (
    <React.Fragment>
      <DocumentTitleSegment segment="NodeBalancers" />
      <ResourcesSection
        buttonProps={[
          {
            children: 'Create NodeBalancer',
            disabled: isPermissionsLoading || !permissions.create_nodebalancer,
            'data-pendo-id':
              'NodeBalancers Landing Empty-Create NodeBalancer Start Flow',
            onClick: () => {
              sendEvent({
                action: 'Click:button',
                category: linkAnalyticsEvent.category,
                label: 'Create NodeBalancer',
              });
              navigate({
                to: '/nodebalancers/create',
              });
            },
            tooltipText: createDenied
              ? getRestrictedResourceText({
                  action: 'create',
                  isSingular: false,
                  resourceType: 'NodeBalancers',
                })
              : undefined,
          },
        ]}
        gettingStartedGuidesData={gettingStartedGuides}
        headers={headers}
        icon={NetworkIcon}
        linkAnalyticsEvent={linkAnalyticsEvent}
        youtubeLinkData={youtubeLinkData}
      />
    </React.Fragment>
  );
};
