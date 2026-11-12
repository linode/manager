import { RadioButton } from '@akamai/cds-components/react';
import React from 'react';

import classes from './RadioCardSelect.module.css';

export interface RadioCardProps {
  checked?: boolean;
  children?: React.ReactNode;
  label: string;
  onClick?: (value: string) => void;
  tag?: React.ReactElement;
  value: string;
}

export const RadioCard = ({
  children,
  label,
  tag,
  value,
  onClick,
  checked,
}: RadioCardProps) => {
  return (
    <button
      className={`${classes.radioCard} ${checked ? classes.radioCardSelected : ''}`}
      onClick={() => onClick?.(value)}
      type="button"
    >
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <RadioButton
          checked={checked}
          style={{ margin: 0, width: '100%' }}
          value={value}
        >
          <b>{label}</b>
        </RadioButton>
        {tag}
      </div>

      <div>{children}</div>
    </button>
  );
};
