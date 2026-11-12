import React from 'react';

import classes from './RadioCardSelect.module.css';

import type { RadioCardProps } from './RadioCard';

interface Props {
  children: React.ReactElement<RadioCardProps>[];
  onChange: (selected: string) => void;
  selected: string;
}

export const RadioCardGroup = ({ children, selected, onChange }: Props) => {
  return (
    <div className={classes.radioCardGroup}>
      {React.Children.map(children, (child) =>
        React.cloneElement(child, {
          checked: child.props.value === selected,
          onClick: () => {
            if (child.props.value !== selected) {
              onChange(child.props.value);
            }
          },
        })
      )}
    </div>
  );
};
