import React from 'react';

import { Box, Chip, Paper, Stack, Typography } from '../../components';
import styles from './SpeedrunSectionCard.module.css';

export interface SpeedrunStep {
  description: string;
  pendoId?: string;
  title: string;
}

interface SpeedrunSectionCardProps {
  /** Anchor target for the clickable card (only used when `isLink`). */
  href?: string;
  /** Renders the card as a clickable link that highlights with the step's accent colour on hover. */
  isLink?: boolean;
  onClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
  step: SpeedrunStep;
  stepNumber: number;
}

const stepColorClasses = [styles.stepOne, styles.stepTwo, styles.stepThree];

export const SpeedrunSectionCard = ({
  href,
  isLink = false,
  onClick,
  step,
  stepNumber,
}: SpeedrunSectionCardProps) => {
  const colorClass =
    stepColorClasses[(stepNumber - 1) % stepColorClasses.length];

  const wrapperClassName = [
    styles.speedrunSectionCardWrapper,
    colorClass,
    isLink ? styles.isLink : undefined,
  ]
    .filter(Boolean)
    .join(' ');

  const content = (
    <>
      <Box className={styles.speedrunSectionCardTab} />
      <Paper className={styles.speedrunSectionCard}>
        <Stack className={styles.speedrunSectionCardContent}>
          <Stack
            className={styles.speedrunSectionCardContentHeader}
            direction="row"
          >
            <Chip className={styles.speedrunSectionCardStepNumber}>
              {stepNumber}
            </Chip>

            <Stack
              className={styles.speedrunSectionCardText}
              direction="column"
            >
              <Typography className={styles.speedrunSectionCardTitle}>
                {step.title}
              </Typography>

              <Typography className={styles.speedrunSectionCardDescription}>
                {step.description}
              </Typography>
            </Stack>
          </Stack>
        </Stack>
      </Paper>
    </>
  );

  if (isLink) {
    return (
      <a
        aria-label={step.title}
        className={wrapperClassName}
        data-pendo-id={step.pendoId}
        href={href}
        onClick={onClick}
      >
        {content}
      </a>
    );
  }

  return <Box className={wrapperClassName}>{content}</Box>;
};
