import { sendEvent } from '@akamai/compute-ui-core/analytics';
import * as React from 'react';

import NetworkIcon from 'src/assets/icons/entityIcons/networking.svg';
import { ResourcesSection } from 'src/components/EmptyLandingPageResources/ResourcesSection';
import { getRestrictedResourceText } from 'src/features/Account/utils';
import { useFirewallPermissions } from 'src/features/Firewalls/permissions/useFirewallPermissions';

import {
  gettingStartedGuides,
  headers,
  linkAnalyticsEvent,
  youtubeLinkData,
} from './FirewallLandingEmptyResourcesData';

interface Props {
  openAddFirewallDrawer: () => void;
}

export const FirewallLandingEmptyState = (props: Props) => {
  const { openAddFirewallDrawer } = props;

  const { data: permissions, isLoading: isPermissionsLoading } =
    useFirewallPermissions('account', ['create_firewall']);
  const createDenied = !isPermissionsLoading && !permissions.create_firewall;

  return (
    <ResourcesSection
      buttonProps={[
        {
          children: 'Create Firewall',
          disabled: isPermissionsLoading || !permissions.create_firewall,
          onClick: () => {
            sendEvent({
              action: 'Click:button',
              category: linkAnalyticsEvent.category,
              label: 'Create Firewall',
            });
            openAddFirewallDrawer();
          },
          tooltipText: createDenied
            ? getRestrictedResourceText({
                action: 'create',
                isSingular: false,
                resourceType: 'Firewalls',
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
  );
};
