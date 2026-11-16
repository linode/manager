import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@akamai/cds-components/react';
import { ExternalLink } from '@akamai/cds-icons/react';
import * as React from 'react';

import { Link } from 'src/components/Link';
import { getLinkOnClick } from 'src/utilities/emptyStateLandingUtils';

import styles from './EmptyLandingPagePlanCards.module.css';

import type { LandingPagePlanCardsData } from './EmptyLandingPageResourceTypes';
import type { LinkAnalyticsEvent } from './ResourcesLinksTypes';

interface EmptyLandingPagePlanCardsProps {
  getLinkOnClick?: typeof getLinkOnClick;
  linkAnalyticsEvent: LinkAnalyticsEvent;
  planCards: LandingPagePlanCardsData;
}

export const EmptyLandingPagePlanCards = (
  props: EmptyLandingPagePlanCardsProps
) => {
  const {
    getLinkOnClick: getLinkClickHandler,
    linkAnalyticsEvent,
    planCards,
  } = props;
  const { plans, pricingTo, title, pendoId } = planCards;

  return (
    <section>
      <header className={styles.sectionHeader}>
        <h5>{title}</h5>
        <Link
          className={styles.sectionLink}
          external
          hideIcon
          onClick={getLinkClickHandler?.(linkAnalyticsEvent, 'See Pricing')}
          pendoId={pendoId}
          to={pricingTo}
        >
          See Pricing
          <ExternalLink aria-hidden="true" />
        </Link>
      </header>
      <div className={styles.planGrid}>
        {plans.map((plan) => (
          <Card className={styles.planCard} key={plan.text} showDivider>
            <CardHeader className={styles.planCardHeader}>
              <CardTitle className={styles.planTitle}>{plan.text}</CardTitle>
              <Link
                className={styles.planLink}
                external={plan.external}
                hideIcon
                onClick={getLinkClickHandler?.(linkAnalyticsEvent, plan.text)}
                pendoId={plan.pendoId}
                to={plan.to}
              >
                Learn more
                {plan.external && <ExternalLink aria-hidden="true" />}
              </Link>
            </CardHeader>
            <CardContent className={styles.planCardContent}>
              <p>{plan.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
};
