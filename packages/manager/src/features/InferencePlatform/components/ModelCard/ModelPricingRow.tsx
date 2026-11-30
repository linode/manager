import React from 'react';

import { formatTokenPrice } from './formatTokenPrice';
import styles from './ModelPricingRow.module.css';

interface ModelPricingRowLabelProps {
  priceInputCachedPerMillion?: number;
  priceInputPerMillion?: number;
  priceOutputPerMillion?: number;
}

/** Three cells (Cached, Input, Output) in the row's price columns, per million tokens. */
export const ModelPricingRow = ({
  priceInputPerMillion,
  priceInputCachedPerMillion,
  priceOutputPerMillion,
}: ModelPricingRowLabelProps) => {
  const format = (price?: number) =>
    price === undefined ? '—' : formatTokenPrice(price);

  return (
    <>
      <div className={`${styles.priceCell} ${styles.cachedCell}`}>
        {format(priceInputCachedPerMillion)}
      </div>
      <div className={`${styles.priceCell} ${styles.inputCell}`}>
        {format(priceInputPerMillion)}
      </div>
      <div className={`${styles.priceCell} ${styles.outputCell}`}>
        {format(priceOutputPerMillion)}
      </div>
    </>
  );
};
