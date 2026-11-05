import { Compute } from '@akamai/cds-icons/react';
import { sendEvent } from '@akamai/compute-ui-core/analytics';
import * as React from 'react';

import { DocumentTitleSegment } from 'src/components/DocumentTitle';
import { EmptyLandingPageHero } from 'src/components/EmptyLandingPageResources/EmptyLandingPageHero';
import { EmptyLandingPagePlanCards } from 'src/components/EmptyLandingPageResources/EmptyLandingPagePlanCards';
import { EmptyLandingPageResourceSections } from 'src/components/EmptyLandingPageResources/EmptyLandingPageResourceSections';
import { getRestrictedResourceText } from 'src/features/Account/utils';
import { usePermissions } from 'src/features/IAM/hooks/usePermissions';
import { getLinkOnClick } from 'src/utilities/emptyStateLandingUtils';

import styles from './LinodesLandingEmptyState.module.css';
import {
  linkAnalyticsEvent,
  planCards,
  resourceSections,
} from './LinodesLandingEmptyStateData';

const sendButtonClickEvent = (label: string) => {
  sendEvent({
    action: 'Click:button',
    category: linkAnalyticsEvent.category,
    label,
  });
};

export const LinodesLandingEmptyState = () => {
  const { data: permissions } = usePermissions('account', ['create_linode']);
  const primaryButtonTooltip = permissions.create_linode
    ? null
    : getRestrictedResourceText({
        action: 'create',
        isSingular: false,
        resourceType: 'Linodes',
      });

  return (
    <React.Fragment>
      <DocumentTitleSegment segment="Linodes" />
      <main className={styles.emptyLandingRoot}>
        <EmptyLandingPageHero
          icon={Compute}
          onPrimaryButtonActivate={() => {
            sendButtonClickEvent('Create Linode');
          }}
          onSecondaryButtonClick={() => {
            window.open(
              'https://techdocs.akamai.com/linode-api/reference/api',
              '_blank',
              'noopener,noreferrer'
            );
            sendButtonClickEvent('View API docs');
          }}
          primaryButtonDisabled={!permissions.create_linode}
          primaryButtonText="Create Linode"
          primaryButtonTo="/linodes/create"
          primaryButtonTooltip={primaryButtonTooltip}
          primaryPendoId="linodes-landing-create-linode"
          secondaryButtonIsExternal
          secondaryButtonText="View API docs"
          secondaryPendoId="linodes-landing-view-api-docs"
          subtitle="Cloud-based virtual machines."
          title="Linodes"
        />
        <EmptyLandingPagePlanCards
          getLinkOnClick={getLinkOnClick}
          linkAnalyticsEvent={linkAnalyticsEvent}
          planCards={planCards}
        />
        <EmptyLandingPageResourceSections
          getLinkOnClick={getLinkOnClick}
          linkAnalyticsEvent={linkAnalyticsEvent}
          sections={resourceSections}
        />
      </main>
    </React.Fragment>
  );
};
