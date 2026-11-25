import {
  SegmentedButton,
  SegmentedButtonGroup,
} from '@akamai/cds-components/react/SegmentedButton';
import React from 'react';

import RowViewIcon from 'src/assets/icons/grid-view.svg';
import GridViewIcon from 'src/features/InferencePlatform/assets/icons/cardview.svg';

import { Box } from '../components/Box/Box';
import styles from './ListDisplayStyleToggle.module.css';

type ViewMode = 'grid' | 'list';

interface ListDisplayStyleToggleProps {
  onChange: (mode: ViewMode) => void;
  value: ViewMode;
}

export const ListDisplayStyleToggle = ({
  onChange,
  value,
}: ListDisplayStyleToggleProps) => (
  <SegmentedButtonGroup
    className={styles.mainContainer}
    onChange={(event) => {
      const { value: next } = (event as CustomEvent<{ value: string }>).detail;
      onChange(next as ViewMode);
    }}
    size="small"
    value={value}
  >
    <SegmentedButton
      aria-label="Grid view"
      className={styles.button}
      data-pendo-id="inference-model-library-list-display-mode-Grid"
      value="grid"
    >
      <Box className={styles.gridViewIcon} component={GridViewIcon} />
    </SegmentedButton>
    <SegmentedButton
      aria-label="List view"
      className={styles.button}
      data-pendo-id="inference-model-library-list-display-mode-Row"
      value="list"
    >
      <Box className={styles.rowViewIcon} component={RowViewIcon} />
    </SegmentedButton>
  </SegmentedButtonGroup>
);
