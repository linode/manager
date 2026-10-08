import React from 'react';

import { Box, Paper, Typography } from '../../components';
import styles from './SpeedrunSection.module.css';
import { SpeedrunSectionCard } from './SpeedrunSectionCard';

import type { SpeedrunStep } from './SpeedrunSectionCard';

const steps: SpeedrunStep[] = [
  {
    description: 'Store the key in an environment variable.',
    title: 'Create an API Key',
  },
  {
    description: 'Paste the snippet into your application code.',
    title: 'Copy the code snippet',
  },
  {
    description:
      'Start your application to send the prompt and get a response.',
    title: 'Run inference',
  },
];

export const SpeedrunSection = () => {
  return (
    <Paper className={styles.speedrunSection}>
      <Typography className={styles.inferenceSpeedrun}>Get Started</Typography>

      <Box className={styles.speedrunSteps}>
        {steps.map((step, index) => (
          <SpeedrunSectionCard
            key={step.title}
            step={step}
            stepNumber={index + 1}
          />
        ))}
      </Box>
    </Paper>
  );
};
