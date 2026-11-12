import { sendEvent } from '@akamai/compute-ui-core/analytics';
import { useNavigate } from '@tanstack/react-router';
import * as React from 'react';

import NetworkIcon from 'src/assets/icons/entityIcons/networking.svg';
import { ResourcesSection } from 'src/components/EmptyLandingPageResources/ResourcesSection';
import { getRestrictedResourceText } from 'src/features/Account/utils';
import { useVPCPermissions } from 'src/features/VPCs/permissions/useVPCPermissions';
import { gettingStartedGuides } from 'src/features/VPCs/VPCLanding/VPCLandingEmptyStateData';

import { headers, linkAnalyticsEvent } from './VPCEmptyStateData';

export const VPCEmptyState = () => {
  const navigate = useNavigate();

  const { data: permissions, isLoading: isPermissionsLoading } =
    useVPCPermissions('account', ['create_vpc']);
  const showCreateDenied = !isPermissionsLoading && !permissions.create_vpc;

  return (
    <ResourcesSection
      buttonProps={[
        {
          children: 'Create VPC',
          disabled: isPermissionsLoading || !permissions.create_vpc,
          onClick: () => {
            sendEvent({
              action: 'Click:button',
              category: linkAnalyticsEvent.category,
              label: 'Create VPC',
            });
            navigate({ to: '/vpcs/create' });
          },
          tooltipText: showCreateDenied
            ? getRestrictedResourceText({
                action: 'create',
                isSingular: false,
                resourceType: 'VPCs',
              })
            : undefined,
        },
      ]}
      gettingStartedGuidesData={gettingStartedGuides}
      headers={headers}
      icon={NetworkIcon}
      linkAnalyticsEvent={linkAnalyticsEvent}
      wide
    />
  );
};
