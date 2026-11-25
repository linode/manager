import { useNavigate } from '@tanstack/react-router';
import React from 'react';

import { Box, Paper, Typography } from '../../components';
import { HIGHLIGHT_QUICKSTART_EVENT } from '../QuickstartSection/constants';
import styles from './SpeedrunSection.module.css';
import { SpeedrunSectionCard } from './SpeedrunSectionCard';

import type { SpeedrunStep } from './SpeedrunSectionCard';

const API_KEYS_TAB_PATH = '/inference-platform/api-key-management';
const DEVELOPER_QUICKSTART_ANCHOR = 'developer-quickstart';

const steps: SpeedrunStep[] = [
  {
    description: 'Store the key in an environment variable.',
    pendoId: 'inference-serverless-quickstart-create-an-api-key',
    title: 'Create an API Key',
  },
  {
    description: 'Paste the snippet into your application code.',
    pendoId: 'inference-serverless-quickstart-copy-the-code-snippet',
    title: 'Copy the code snippet',
  },
  {
    description:
      'Start your application to send the prompt and get a response.',
    title: 'Run inference',
  },
];

export const SpeedrunSection = () => {
  const navigate = useNavigate();

  const handleApiKeyClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    navigate({ to: API_KEYS_TAB_PATH });
  };

  const handleQuickstartClick = (
    event: React.MouseEvent<HTMLAnchorElement>
  ) => {
    event.preventDefault();
    document
      .getElementById(DEVELOPER_QUICKSTART_ANCHOR)
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.dispatchEvent(new CustomEvent(HIGHLIGHT_QUICKSTART_EVENT));
  };

  const stepLinkProps: Partial<
    React.ComponentProps<typeof SpeedrunSectionCard>
  >[] = [
    { href: API_KEYS_TAB_PATH, isLink: true, onClick: handleApiKeyClick },
    {
      href: `#${DEVELOPER_QUICKSTART_ANCHOR}`,
      isLink: true,
      onClick: handleQuickstartClick,
    },
    {},
  ];

  return (
    <Paper className={styles.speedrunSection}>
      <Typography className={styles.inferenceSpeedrun}>Get Started</Typography>

      <Box className={styles.speedrunSteps}>
        {steps.map((step, index) => (
          <SpeedrunSectionCard
            key={step.title}
            step={step}
            stepNumber={index + 1}
            {...stepLinkProps[index]}
          />
        ))}
      </Box>
    </Paper>
  );
};
