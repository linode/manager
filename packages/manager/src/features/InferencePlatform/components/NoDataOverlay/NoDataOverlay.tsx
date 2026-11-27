import React from 'react';

import styles from './NoDataOverlay.module.css';

interface NoDataOverlayProps {
  visible: boolean;
}

/**
 * "No Data" badge centred over its positioned parent, shared by the Inference
 * charts and cards so their empty states look the same.
 */
export const NoDataOverlay = ({ visible }: NoDataOverlayProps) => (
  <div
    className={visible ? `${styles.overlay} ${styles.visible}` : styles.overlay}
  >
    <div className={styles.badge}>
      <span className={styles.text}>No Data</span>
    </div>
  </div>
);
