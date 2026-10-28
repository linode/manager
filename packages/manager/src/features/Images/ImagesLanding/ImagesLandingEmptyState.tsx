import { sendEvent } from '@akamai/compute-ui-core/analytics';
import { useNavigate } from '@tanstack/react-router';
import * as React from 'react';

import ComputeIcon from 'src/assets/icons/entityIcons/compute.svg';
import { ResourcesSection } from 'src/components/EmptyLandingPageResources/ResourcesSection';
import { useImagePermissions } from 'src/features/Images/permissions/useImagePermissions';

import {
  gettingStartedGuides,
  headers,
  linkAnalyticsEvent,
  youtubeLinkData,
} from './ImagesLandingEmptyStateData';

export const ImagesLandingEmptyState = () => {
  const navigate = useNavigate();
  const { data: permissions, isLoading: isPermissionsLoading } =
    useImagePermissions('account', ['create_image']);
  const canCreateImage = permissions?.create_image;

  return (
    <ResourcesSection
      buttonProps={[
        {
          children: 'Create Image',
          disabled: isPermissionsLoading || !canCreateImage,
          onClick: () => {
            sendEvent({
              action: 'Click:button',
              category: linkAnalyticsEvent.category,
              label: 'Create Image',
            });
            navigate({
              to: '/images/create',
            });
          },
          tooltipText:
            canCreateImage || isPermissionsLoading
              ? undefined
              : "You don't have permissions to create Images. Please contact your account administrator to request the necessary permissions.",
        },
      ]}
      gettingStartedGuidesData={gettingStartedGuides}
      headers={headers}
      icon={ComputeIcon}
      linkAnalyticsEvent={linkAnalyticsEvent}
      youtubeLinkData={youtubeLinkData}
    />
  );
};
