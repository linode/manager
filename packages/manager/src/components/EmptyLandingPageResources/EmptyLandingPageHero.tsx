import {
  Button,
  HeroBanner,
  HeroBannerContent,
} from '@akamai/cds-components/react';
import { ExternalLink } from '@akamai/cds-icons/react';
import { useTheme } from '@mui/material/styles';
import { createLink } from '@tanstack/react-router';
import * as React from 'react';

import styles from './EmptyLandingPageHero.module.css';

const PrimaryButtonLink = createLink(Button);
const bannerBackgroundImages = {
  dark: new URL(
    '../../assets/banners/Linode_Product_Banner_Dark.svg',
    import.meta.url
  ).href,
  light: new URL(
    '../../assets/banners/Linode_Product_Banner.svg',
    import.meta.url
  ).href,
};

interface EmptyLandingPageHeroProps {
  icon: React.ComponentType<any>;
  onPrimaryButtonActivate: () => void;
  onSecondaryButtonClick?: () => void;
  primaryButtonDisabled?: boolean;
  primaryButtonText: string;
  primaryButtonTo: string;
  primaryButtonTooltip?: null | string;
  secondaryButtonIsExternal?: boolean;
  secondaryButtonText?: string;
  subtitle: string;
  title: string;
}

export const EmptyLandingPageHero = (props: EmptyLandingPageHeroProps) => {
  const {
    icon: Icon,
    onPrimaryButtonActivate,
    primaryButtonDisabled,
    primaryButtonText,
    primaryButtonTo,
    primaryButtonTooltip,
    onSecondaryButtonClick,
    secondaryButtonIsExternal,
    secondaryButtonText,
    subtitle,
    title,
  } = props;
  const theme = useTheme();
  const backgroundImage =
    theme.palette.mode === 'dark'
      ? bannerBackgroundImages.dark
      : bannerBackgroundImages.light;

  return (
    <HeroBanner backgroundImage={backgroundImage} variant="product">
      <Icon aria-hidden="true" className={styles.icon} />
      <HeroBannerContent className={styles.content}>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.subtitle}>{subtitle}</p>
        <div className={styles.actions}>
          <PrimaryButtonLink
            className={styles.primaryButton}
            disabled={primaryButtonDisabled}
            onClick={onPrimaryButtonActivate}
            preload={primaryButtonDisabled ? false : 'intent'}
            rounded
            to={primaryButtonTo}
            {...(primaryButtonTooltip ? { title: primaryButtonTooltip } : {})}
            type="button"
            variant="primary"
          >
            {primaryButtonText}
          </PrimaryButtonLink>
          {secondaryButtonText && onSecondaryButtonClick && (
            <Button
              className={styles.secondaryButton}
              onClick={onSecondaryButtonClick}
              rounded
              type="button"
              variant="secondary"
            >
              {secondaryButtonText}
              {secondaryButtonIsExternal && (
                <div aria-hidden="true" className={styles.buttonIcon}>
                  <ExternalLink />
                </div>
              )}
            </Button>
          )}
        </div>
      </HeroBannerContent>
    </HeroBanner>
  );
};
