import {
  Card,
  CardContent,
  CardHeader,
  CardInteractiveArea,
  CardTitle,
} from '@akamai/cds-components/react';
import { ArrowRight, ExternalLink } from '@akamai/cds-icons/react';
import { useNavigate } from '@tanstack/react-router';
import * as React from 'react';

import { Link } from 'src/components/Link';
import { getLinkOnClick } from 'src/utilities/emptyStateLandingUtils';

import styles from './EmptyLandingPageResourceSections.module.css';

import type { LandingPageResourceSectionData } from './EmptyLandingPageResourceTypes';
import type { LinkAnalyticsEvent } from './ResourcesLinksTypes';
import type { RegisteredRouter } from '@tanstack/react-router';

interface EmptyLandingPageResourceSectionsProps {
  getLinkOnClick?: typeof getLinkOnClick;
  linkAnalyticsEvent: LinkAnalyticsEvent;
  sections: LandingPageResourceSectionData[];
}

export const EmptyLandingPageResourceSections = (
  props: EmptyLandingPageResourceSectionsProps
) => {
  const navigate = useNavigate();
  const {
    getLinkOnClick: getLinkClickHandler,
    linkAnalyticsEvent,
    sections,
  } = props;

  return (
    <div className={styles.resourceSections}>
      {sections.map((section) => (
        <section className={styles.resourceSection} key={section.title}>
          <header className={styles.sectionHeader}>
            <h5 className={styles.sectionTitle}>{section.title}</h5>
            {section.moreLink && (
              <Link
                className={styles.sectionLink}
                external={section.moreLink.external}
                hideIcon
                onClick={getLinkClickHandler?.(
                  linkAnalyticsEvent,
                  section.moreLink.text
                )}
                pendoId={section.moreLink.pendoId}
                to={section.moreLink.to}
              >
                {section.moreLink.text}
                <ArrowRight aria-hidden="true" height={16} width={16} />
              </Link>
            )}
          </header>
          <div className={styles.resourceList}>
            {section.links.map((resource) => (
              <Card
                border={false}
                className={styles.resourceCard}
                data-pendo-id={resource.pendoId}
                key={resource.text}
                showDivider={false}
              >
                <CardInteractiveArea
                  className={styles.resourceLink}
                  onClick={() => {
                    getLinkClickHandler?.(
                      linkAnalyticsEvent,
                      resource.text
                    )?.();

                    if (resource.external) {
                      window.open(resource.to, '_blank', 'noopener,noreferrer');
                    } else {
                      navigate<RegisteredRouter, string, string>({
                        to: resource.to,
                      });
                    }
                  }}
                >
                  <CardHeader className={styles.resourceCardHeader}>
                    <CardTitle className={styles.resourceTitle}>
                      {resource.text}
                    </CardTitle>
                    {resource.external && (
                      <ExternalLink
                        aria-hidden="true"
                        className={styles.resourceIcon}
                      />
                    )}
                  </CardHeader>
                  {resource.description && (
                    <CardContent className={styles.resourceCardContent}>
                      <p className={styles.resourceDescription}>
                        {resource.description}
                      </p>
                    </CardContent>
                  )}
                </CardInteractiveArea>
              </Card>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
};
