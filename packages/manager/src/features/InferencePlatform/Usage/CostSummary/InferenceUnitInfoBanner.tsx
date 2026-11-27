import { NotificationBanner } from '@akamai/cds-components/react';
import { Box, Typography } from '@linode/ui';
import React from 'react';

import { Link } from 'src/components/Link';
import { INFERENCE_BILLING_DOCS_URL } from 'src/features/InferencePlatform/constants';

import styles from './InferenceUnitInfoBanner.module.css';
import { IUExampleDialog } from './IUExampleDialog';

export const InferenceUnitInfoBanner = () => {
  const [isExampleOpen, setIsExampleOpen] = React.useState(false);

  return (
    <>
      <NotificationBanner type="info">
        <Box
          sx={{
            alignItems: 'center',
            display: 'flex',
            flexWrap: 'wrap',
            gap: 2,
            justifyContent: 'space-between',
          }}
        >
          <Box>
            <Typography variant="body1">
              <strong>1 Inference Unit (IU) is $0.01</strong> of inference at
              retail price
            </Typography>
            <Typography variant="body1">
              IUs = tokens × model rate (¢ per 1M tokens) ÷ 1,000,000
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: 2, mr: 2 }}>
            <button
              className={styles.linkButton}
              onClick={() => setIsExampleOpen(true)}
              type="button"
            >
              IU example calculation
            </button>
            <Link
              className={styles.docsLink}
              external
              to={INFERENCE_BILLING_DOCS_URL}
            >
              How IUs work
            </Link>
          </Box>
        </Box>
      </NotificationBanner>
      <IUExampleDialog
        onClose={() => setIsExampleOpen(false)}
        open={isExampleOpen}
      />
    </>
  );
};
